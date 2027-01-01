const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {createHash}=require('node:crypto');
const {runtime,decode,replace,install}=require('../installer');
const {installedTag}=require('../src/updates');
const tag='v9.9.9-beta';
const files=Object.fromEntries(runtime.map(name=>[name,"const installedTag='"+tag+"';"]));
function verify(payload,corrupt=false){
  const b=Buffer.from(JSON.stringify(payload));
  const asset={size:b.length,digest:'sha256:'+createHash('sha256').update(b).digest('hex')};
  if(corrupt)b[0]=0;
  return decode(b,asset,tag);
}
test('require correct digest, version and exact runtime files',()=>{
  const payload={format:1,version:tag,files};
  assert.deepEqual(verify(payload),files);
  assert.throws(()=>verify(payload,true));
  assert.throws(()=>verify({...payload,version:installedTag}));
  assert.throws(()=>verify({...payload,files:{...files,'../bad':'x'}}));
  assert.throws(()=>verify({...payload,files:{...files,'Records.html':null}}));
});
test('reject existing, older and malformed versions before download',async()=>{
  for(const bad of [installedTag,'v1.0.0','v1.4.2/evil'])await assert.rejects(install(bad));
});
test('interrupted writes roll back, successful updates keep backup and unrelated files',t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'meter-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
  const at=name=>path.join(root,name);
  fs.mkdirSync(at('src'));
  for(const name of [...runtime,'preferences'])fs.writeFileSync(at(name),'old');
  let i=0;
  assert.throws(()=>replace(root,files,(a,b)=>{
    if(++i===6)throw Error('locked');
    fs.renameSync(a,b);
  }),/locked/);
  for(const name of runtime)assert.equal(fs.readFileSync(at(name),'utf8'),'old');
  const backup=replace(root,files);
  for(const name of runtime){
    assert.equal(fs.readFileSync(at(name),'utf8'),files[name]);
    assert.equal(fs.readFileSync(path.join(root,backup,name),'utf8'),'old');
  }
  assert.equal(fs.readFileSync(at('preferences'),'utf8'),'old');
});
