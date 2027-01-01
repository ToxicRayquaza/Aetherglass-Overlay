'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {once}=require('node:events');
const {companion}=require('../fflogs');
const trust=require('../trust');
const {installedTag}=require('../src/updates');
const url='https://toxicrayquaza.github.io/Aetherglass-Overlay/versions/'+installedTag+'/Aetherglass.html';
(async()=>{
 let approved='',allow=false,server,b,requests=0;
 const code='abcdefghijklmnop';
 async function boot(){
   if(server){server.closeAllConnections();await new Promise(r=>server.close(r))}
   const devices=trust(approved,async key=>{requests++;if(allow)approved=key;return allow});
   const lookup=async()=>({worldData:{zones:[{id:1,name:'Example',difficulties:[],encounters:[{id:1,name:'Example'}]}]}});
   server=companion(lookup,code,devices);
   server.listen(17362,'127.0.0.1');await once(server,'listening');
 }
 try{
   await boot();
   b=await chromium.launch({executablePath:process.env.CHROME_PATH});
   const p=await b.newPage({viewport:{width:480,height:670},serviceWorkers:'block'});
   p.setDefaultTimeout(6000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));
   await p.route('https://toxicrayquaza.github.io/**',r=>r.request().url()===url?r.fulfill({path:'Aetherglass.html'}):r.abort());
   await p.addInitScript(()=>window.OverlayPluginApi={ready:true,callHandler(){},sendMessage(t,c){if(c==='loaded'){window.started=true;window.aetherglassLaunch('enabled')}}});
   async function open(address){
     await p.goto(address);await p.waitForFunction(()=>window.started);
     await p.click('#prefs');await p.click('#logsTab');
   }
   async function pair(){
     await p.fill('#pairCode',code);await p.check('#trustDevice');await p.click('#pairButton');
   }
   const connected=()=>p.waitForFunction(()=>$('apiLight').dataset.ok==='yes'&&$('deviceLight').dataset.ok==='yes'&&!checking);
   await open(url);
   await pair();
   await p.waitForFunction(()=>$('deviceState').innerText.includes('not saved'));
   assert.equal(approved,'');
   allow=true;
   await pair();await connected();
   assert(await p.evaluate(()=>!device.privateKey.extractable&&!JSON.stringify(localStorage).includes(pairing)&&!JSON.stringify(localStorage).includes('abcdefghijklmnop')));
   require('node:fs').mkdirSync('shots',{recursive:true});
   await p.screenshot({path:'shots/Meter.png'});
   await p.reload();await connected();
   await boot();
   await p.evaluate(async()=>{await refreshConnection();await refreshConnection()});
   await connected(); assert.equal(requests,2);
   await p.click('#prefs');await p.click('#logsTab');
   await p.uncheck('#resumeDevice');
   await p.waitForFunction(async()=>!(await deviceStore()).auto);
   await p.reload();await p.waitForFunction(()=>device&&!device.auto);
   assert.equal(await p.evaluate(()=>pairing),'');
   await p.click('#prefs');await p.click('#logsTab');await p.click('#resumeNow');await connected();
   await p.click('#forgetDevice');await p.waitForFunction(()=>!device&&!pairing);
   await open('http://127.0.0.1:17362/Aetherglass.html?pair=1');
   await pair();await connected();
   await p.reload();await connected();
   approved='';await boot();
   await p.evaluate(async()=>{await refreshConnection();await refreshConnection()});
   assert.equal(await p.evaluate(()=>pairing),'');
   assert.deepEqual(errors,[]);
   console.log('PASS hosted rejection, enrollment, automatic reconnect, restart, opt-out, forget, preview and revocation');
 }finally{if(b)await b.close();if(server)server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
