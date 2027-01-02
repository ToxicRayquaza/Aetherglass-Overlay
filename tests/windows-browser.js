'use strict';
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {once}=require('node:events');
const {companion}=require('../fflogs');
function wav(){
  const b=Buffer.alloc(44+1600);
  b.write('RIFF'); b.writeUInt32LE(b.length-8,4); b.write('WAVEfmt ',8);
  b.writeUInt32LE(16,16); b.writeUInt16LE(1,20); b.writeUInt16LE(1,22);
  b.writeUInt32LE(8000,24); b.writeUInt32LE(16000,28);
  b.writeUInt16LE(2,32); b.writeUInt16LE(16,34); b.write('data',36);
  b.writeUInt32LE(1600,40);
  for(let i=0;i<800;i++) b.writeInt16LE(Math.round(4096*Math.sin(i*.39)),44+2*i);
  return b;
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  const server=companion();
  try {
    const ctx=await browser.newContext({viewport:{width:1300,height:900}});
    const p=await ctx.newPage();
    const errors=[];
    const watch=page=>{page.on('pageerror',err=>errors.push(err.message));page.setDefaultTimeout(4500)};
    watch(p);
    await p.addInitScript(()=>{
      window.clips=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        clips.push(this.buffer.duration);
        return start.apply(this,args);
      };
    });
    await p.goto(pathToFileURL(process.cwd()+'/Demo.html').href);
    const drag=async (selector,dx,dy)=>{
      const r=await p.locator(selector).boundingBox();
      await p.mouse.move(r.x+23,r.y+15);
      await p.mouse.down();
      await p.mouse.move(r.x+23+dx,r.y+15+dy,{steps:6});
      await p.mouse.up();
    };
    const left=async id=>(await p.locator(id).boundingBox()).x;
    const initial=await left('#meter');
    await p.click('#lock');
    await drag('#heading',65,0);
    assert.equal(await left('#meter'),initial);
    await p.click('#lock');
    await drag('#heading',-80,0);
    assert.equal(await left('#meter'),initial-80);
    await p.click('#pass');
    assert.equal(await p.getAttribute('#pass','aria-pressed'),'true');
    assert(await p.evaluate(()=>{const b=document.querySelector('#prefs').getBoundingClientRect();
      return !document.elementFromPoint(b.x+5,b.y+6).closest('#meter')}));
    await p.click('#pass');
    await p.click('#prefs');await p.check('#showRank');await p.click('#back');
    const rank=p.locator('#list .row .rank').first();
    assert.match(await rank.getAttribute('title'),/86.4%/);
    assert.equal(await rank.evaluate(n=>n.style.color),'rgb(185, 105, 255)');
    assert((await rank.boundingBox()).width<50);
    await p.click('#finishDemo');
    await p.waitForTimeout(450);
    const start=await left('#recordWindow');
    assert(start>await left('#meter')+480);
    await drag('#recordCard',40,60);
    assert.equal(await left('#recordWindow'),start+40);
    await p.click('#dismissRecord');
    await p.click('#prefs');
    await p.setInputFiles('#soundFile',{name:'Bell.wav',mimeType:'audio/wav',buffer:wav()});
    await p.waitForFunction(()=>document.querySelector('#soundName').textContent==='Bell.wav' &&
      !document.querySelector('#resetSound').disabled);
    await p.evaluate(()=>localStorage.removeItem('aetherglass-v1-demo-audio-preset'));
    await p.reload();
    await p.click('#prefs');
    await p.waitForFunction(()=>document.querySelector('#soundName').textContent==='Bell.wav');
    await p.setInputFiles('#soundFile',{name:'bad.wav',mimeType:'audio/wav',buffer:Buffer.from('bad')});
    await p.waitForFunction(()=>document.querySelector('#soundNote').textContent.includes('Cannot decode'));
    assert.equal(await p.textContent('#soundName'),'Bell.wav');
    await p.click('#tryRecord');
    assert(Math.abs(await p.evaluate(()=>clips[0])-.1)<.002);
    assert.equal(await left('#recordWindow'),start+40);
    await p.keyboard.press('Escape');
    await p.click('#prefs');
    await p.selectOption('#soundPreset','bells');
    await p.reload();
    await p.waitForFunction(()=>document.querySelector('#soundName').title==='Bell.wav');
    await p.click('#prefs');
    assert.equal(await p.inputValue('#soundPreset'),'bells');
    await p.selectOption('#soundPreset','custom');
    assert.equal(await p.textContent('#soundName'),'Bell.wav');
    await p.click('#resetSound');
    assert.equal(await p.inputValue('#soundPreset'),'pop');
    const upcoming=p.waitForEvent('popup');
    await p.click('#openWindow');
    const win=await upcoming;
    watch(win);
    await p.click('#tryRecord');
    await win.waitForFunction(()=>document.querySelector('#recordValue').textContent==='31,484');
    assert.equal(await win.innerText('#recordGain'),'+6.36%');
    assert(!await p.isVisible('#recordCard'));
    assert(await p.isVisible('#confetti'));
    assert(Math.abs(await p.evaluate(()=>clips[0])-.85)<.002);
    await win.click('#dismissRecord');
    assert(!await p.isVisible('#confetti'));
    await win.close();
    await p.reload();
    await p.click('#prefs');
    await p.waitForTimeout(150);
    assert.equal(await p.textContent('#soundName'),'Party popper');
    console.log('PASS browser controls, color, drag position, WAV storage and playback, reset, invalid replacement, pop-out and dismissal');
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const base='http://127.0.0.1:'+server.address().port;
    await p.goto(base+'/Aetherglass.html');
    await p.evaluate(()=>{
      window.actions=[];
      window.OverlayPluginApi={ready:true,callHandler:()=>{},sendMessage:(target,action)=>{
        actions.push([target,action]);
        window.aetherglassState(action==='lock',action==='pass');
      }};
    });
    for(const id of ['lock','lock','pass','pass']) await p.click('#'+id);
    assert.deepEqual(await p.evaluate(()=>actions),['lock','unlock','pass','interact'].map(v=>['Aetherglass.Controls.v1',v]));
    const r=await p.context().newPage();
    watch(r);
    await r.goto(base+'/Records.html');
    for(const page of [p,r]){
      assert.doesNotMatch(await page.content(),/app-region\s*:/i);
      for(let i=0;i<20;i++){
        const locked=i%2===1;
        await page.evaluate(isLocked=>document.dispatchEvent(new CustomEvent('onOverlayStateUpdate',{detail:{isLocked}})),locked);
        if(page===r) assert.equal(await r.isVisible('#recordWindow'),!locked);
        else assert.equal(await p.getAttribute('#lock','aria-pressed'),String(locked));
      }
    }
    assert(!await r.isVisible('#recordWindow'));
    await p.click('#prefs');
    await p.waitForFunction(()=>document.querySelector('#windowHelp').textContent.includes('connected'));
    await p.click('#tryRecord');
    await r.waitForFunction(()=>document.querySelector('#recordValue').textContent==='31,484');
    assert.equal(await r.innerText('#recordGain'),'+6.36%');
    assert(!await p.isVisible('#recordWindow'));
    assert.equal(await p.evaluate(()=>clips.length),1);
    await r.click('#dismissRecord');
    await p.waitForSelector('#celebration',{state:'hidden'});
    assert(!await r.isVisible('#recordWindow'));
    await p.click('#prefs');
    await p.click('#tryRecord');
    await r.waitForSelector('#recordCard');
    await p.click('#prefs');
    await p.uncheck('#celebrate');
    await r.waitForSelector('#recordCard',{state:'hidden'});
    assert.deepEqual(errors,[]);
    console.log('PASS native commands, independent helper window, lock state, single playback, dismissal and disable');
  } finally {server.close();await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
