'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {installedTag,releaseCandidate,newerTag}=require('./src/updates');
const repo='ToxicRayquaza/Aetherglass-Overlay';
const api='https://api.github.com/repos/'+repo+'/releases';
const runtime=['Records.html','Borders.html','Demo.html','fflogs.js','personal.js','v1.js',
  'src/percentile.js','installer.js','src/updates.js','Aetherglass.html'];

function requireValid(ok){if(!ok)throw Error('Invalid update')}
async function read(url,limit,asset=false){
  const options={redirect:'manual',credentials:'omit',signal:AbortSignal.timeout(30000)};
  let res=await fetch(url,options);
  if(asset && res.status===302){
    const dest=new URL(res.headers.get('location'));
    requireValid(dest.origin==='https://release-assets.githubusercontent.com');
    res=await fetch(dest,options);
  }
  requireValid(res.status===200);
  const chunks=[];
  let bytes=0;
  for await(const chunk of res.body){
    bytes+=chunk.length;
    requireValid(bytes<=limit);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}
function decode(bytes,asset,tag){
  requireValid(bytes.length===asset.size && asset.digest==='sha256:'+createHash('sha256').update(bytes).digest('hex'));
  const data=JSON.parse(bytes);
  requireValid(data.version===tag && data.format===1 && Object.keys(data.files).length===runtime.length);
  for(const name of runtime)requireValid(typeof data.files[name]==='string' && data.files[name].length>0);
  for(const name of ['Aetherglass.html','src/updates.js'])
    requireValid(data.files[name].includes("const installedTag='"+tag+"';"));
  return data.files;
}
async function download(tag){
  requireValid(newerTag(tag,installedTag));
  const release=JSON.parse(await read(api+'/tags/'+tag,512000));
  requireValid(releaseCandidate([release],'beta')===tag);
  const name='Aetherglass-'+tag+'.json';
  const asset=release.assets.find(a=>a.name===name && a.state==='uploaded');
  requireValid(asset && asset.size<=5000000);
  return decode(await read('https://github.com/'+repo+'/releases/download/'+tag+'/'+name,5000000,true),asset,tag);
}

// Only fixed runtime paths. Keep the original files in a private local backup.
function replace(root,files,move=fs.renameSync){
  const at=name=>path.join(root,name);
  requireValid(fs.lstatSync(at('src')).isDirectory());
  for(const name of runtime)requireValid(fs.lstatSync(at(name)).isFile());
  const backup=fs.mkdtempSync(at('.aetherglass-backup-'));
  const stage=fs.mkdtempSync(at('.aetherglass-stage-'));
  const changed=[];
  try{
    for(const dir of [backup,stage])fs.mkdirSync(path.join(dir,'src'));
    for(const name of runtime){
      fs.copyFileSync(at(name),path.join(backup,name),fs.constants.COPYFILE_EXCL);
      fs.writeFileSync(path.join(stage,name),files[name],{flag:'wx',flush:true});
    }
    for(const name of runtime){
      move(path.join(stage,name),at(name));
      changed.push(name);
    }
  }catch(error){
    let failed=false;
    for(const name of changed.reverse()){
      try{fs.copyFileSync(path.join(backup,name),at(name))}catch{failed=true}
    }
    if(failed)throw Error('Restore backup');
    throw error;
  }finally{
    try{fs.rmSync(stage,{recursive:true,force:true})}catch{}
  }
  return path.basename(backup);
}
async function install(tag){
  const files=await download(tag);
  const lock=path.join(__dirname,'.aetherglass-update.lock');
  fs.closeSync(fs.openSync(lock,'wx'));
  try{
    for(const name of ['src/updates.js','Aetherglass.html'])
      requireValid(fs.readFileSync(path.join(__dirname,name),'utf8').includes("const installedTag='"+installedTag+"';"));
    return replace(__dirname,files);
  }finally{fs.unlinkSync(lock)}
}
async function main(){
  const list=JSON.parse(await read(api+'?per_page=100',8000000));
  const input=require('node:readline/promises').createInterface({input:process.stdin,output:process.stdout});
  try{
    const channel=await input.question('Include betas? [y/N] ');
    const tag=releaseCandidate(list,/^y$/i.test(channel.trim())?'beta':'stable');
    if(!tag)return console.log('No newer release available.');
    if(!/^y$/i.test((await input.question('Install '+tag+' from GitHub in this folder and keep settings? [y/N] ')).trim()))return;
    console.log('Installed. Local backup:',await install(tag));
    console.log('Reload the meter and Records in ACT. Restart any running helper.');
  }finally{input.close()}
}
if(require.main===module)main().catch(()=>{console.error('Update failed. Check your version and local backup. Use the official ZIP to recover.');process.exitCode=1});
module.exports={install,replace,decode,runtime};
