'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),trust=require('../trust');
const {companion}=require('../fflogs'),{once}=require('node:events');
function meter(){
 const {privateKey,publicKey}=crypto.generateKeyPairSync('ec',{namedCurve:'prime256v1'});
 return {key:publicKey.export({format:'der',type:'spki'}).toString('base64'),sign:nonce=>crypto.sign('sha256',Buffer.from('Aetherglass:'+nonce),{key:privateKey,dsaEncoding:'ieee-p1363'}).toString('base64')};
}
test('desktop enrollment requires a code and approval and replacement revokes the old session',async()=>{
 const a=meter(),b=meter();
 let approved=false;
 const d=trust('',async()=>approved);
 assert(!await d.handle('/enroll',a,true));
 approved=true;
 assert(!await d.handle('/enroll',a,false));
 assert(!await d.handle('/enroll',{key:a.key+'\n'},true));
 const old=await d.handle('/enroll',a,true);
 assert(d.valid(old.token));
 await d.handle('/enroll',b,true);
 assert(!d.valid(old.token));
 assert(!await d.handle('/challenge',a));
});
test('one-time challenge, session expiry and restart',async()=>{
 let now=1;
 const a=meter(),d=trust(a.key,()=>false,()=>now);
 async function signed(){
   const {nonce}=await d.handle('/challenge',a);
   return {key:a.key,nonce,signature:a.sign(nonce)};
 }
 const expired=await signed();
 now+=30001;
 assert(!await d.handle('/session',expired));
 const fresh=await signed(),s=await d.handle('/session',fresh);
 assert(d.valid(s.token));assert(!await d.handle('/session',fresh));
 assert(!trust(a.key,()=>false).valid(s.token));
 now+=900001;assert(!d.valid(s.token));
});
test('desktop hosted origin and loopback block installation and reject other websites',async()=>{
 const code='abcdefghijklmnop',host='https://toxicrayquaza.github.io';
 const server=companion(null,code,trust('',()=>true));
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
   const local='http://127.0.0.1:'+server.address().port;
   const post=async(origin,path,body={})=>(await fetch(local+path,{method:'POST',headers:{origin,'Content-Type':'application/json','X-AG-Pair':code,'X-Aetherglass':'install'},body:JSON.stringify(body)})).status;
   assert.equal(await post(host,'/connection'),200);
   assert.equal(await post(host+'.example.org','/connection'),403);
   assert.equal(await post('https://example.org','/enroll',{key:meter().key}),403);
   assert.equal(await post(host,'/install-update'),403);
   assert.equal(await post(local,'/install-update'),403);
 }finally{server.close()}
});
