'use strict';
// Parent owns the tray, private stdin and Windows credential store.
const {api,companion}=require('./fflogs');
const lines=require('node:readline').createInterface({input:process.stdin});
lines.on('close',()=>process.exit(0));
lines.once('line',line=>{
  const [id,secret,key]=line.split('|').map(x=>Buffer.from(x,'base64').toString());
  const devices=require('./trust')(key,publicKey=>new Promise(resolve=>{
    const request=require('node:crypto').randomUUID();
    const reply=value=>{
      if(!value.startsWith(request+' '))return;
      finish(value===request+' yes');
    };
    function finish(ok){clearTimeout(timer);lines.off('line',reply);resolve(ok)}
    const timer=setTimeout(()=>finish(false),38000);
    lines.on('line',reply);
    console.log('approve '+request+' '+publicKey);
  }));
  const code=require('node:crypto').randomBytes(12).toString('base64url');
  const server=companion(id&&secret?api(id,secret):null,code,devices);
  server.on('error',()=>{console.log('busy');process.exitCode=1;lines.close()});
  server.listen(17362,'127.0.0.1',async()=>{
    console.log('ready '+code);
    if(!id||!secret)return;
    try{
      const res=await fetch('http://127.0.0.1:17362/verify',{method:'POST',headers:{
        Origin:'http://127.0.0.1:17362','Content-Type':'application/json'},body:'{}'});
      console.log(res.ok?'verified':'failed');
    }catch{console.log('failed')}
  });
});
