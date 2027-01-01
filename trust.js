'use strict';
const crypto=require('node:crypto');
const random=()=>crypto.randomBytes(32).toString('base64url');
// Only a public key is persisted by the desktop app. Sessions die with this process.
function trust(stored,approve,now=Date.now){
  let key=stored, pending=false;
  const challenges=new Map(), sessions=new Map();
  function issue(map,ttl){
    for(const [id,end] of map) if(end<=now())map.delete(id);
    if(map.size>=16)map.delete(map.keys().next().value);
    const id=random();map.set(id,now()+ttl);return id;
  }
  function decode(value){
    if(typeof value!=='string'||value.length>160||Buffer.from(value,'base64').toString('base64')!==value)throw Error();
    const k=crypto.createPublicKey({key:Buffer.from(value,'base64'),format:'der',type:'spki'});
    if(k.asymmetricKeyType!=='ec'||k.asymmetricKeyDetails.namedCurve!=='prime256v1')throw Error();
    return k;
  }
  return {
    valid:id=>sessions.get(id)>now(),
    async handle(route,data,manual){
      try{
        if(route==='/enroll' && manual && !pending){
          decode(data.key);
          pending=true;
          try{
            if(!await approve(data.key))return;
            key=data.key;challenges.clear();sessions.clear();
          }finally{pending=false}
        }else if(route==='/enroll'||!key || data.key!==key)return;
        if(route==='/challenge')return {nonce:issue(challenges,30000)};
        if(route==='/session'){
          const expires=challenges.get(data.nonce);challenges.delete(data.nonce);
          if(!(expires>now())||!crypto.verify('sha256',Buffer.from('Aetherglass:'+data.nonce),
            {key:decode(key),dsaEncoding:'ieee-p1363'},Buffer.from(data.signature,'base64')))return;
        }else if(route!=='/enroll'||!manual)return;
        return {token:issue(sessions,15*60000)};
      }catch{return}
    }
  };
}
module.exports=trust;
