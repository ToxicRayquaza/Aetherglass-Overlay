const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {once}=require('node:events');
const {companion}=require('../fflogs');
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  let helper;
  try {
    const p=await browser.newPage({viewport:{width:320,height:410}});
    const errors=[];
    p.setDefaultTimeout(5500);
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>{
      window.bursts=[];
      const start=AudioBufferSourceNode.prototype.start;
      const connect=AudioNode.prototype.connect;
      AudioNode.prototype.connect=function(dest,...args) {
        if(this instanceof AudioBufferSourceNode) this.out=dest;
        return connect.call(this,dest,...args);
      };
      AudioBufferSourceNode.prototype.start=function(...args){
        bursts.push({volume:this.out.gain.value,duration:this.buffer.duration,peak:this.buffer.getChannelData(0).reduce((a,b)=>Math.max(a,Math.abs(b)),0)});
        return start.apply(this,args);
      };
    });
    const visible=()=>p.isVisible('#celebration');
    const wait=ms=>p.waitForTimeout(ms);
    const value=()=>p.innerText('#recordValue');
    const changeVolume=v=>p.locator('#popVolume').evaluate((el,v)=>{
      el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
    },v);
    await p.goto(pathToFileURL(process.cwd()+'/Demo.html').href);
    for(const [id,duration] of Object.entries({pop:.85,brass:1.6,bells:1.95,arcade:1.05,nova:2.1,yule:3.6,sleigh:3.2,noel:4.5,globe:4.8,globeFast:3.8,globeSlow:5.8,summit:5.6})){
      await p.click('#prefs');
      await p.selectOption('#soundPreset',id);
      await p.reload();
      await p.click('#prefs');
      assert.equal(await p.inputValue('#soundPreset'),id);
      await p.click('#tryRecord');
      await p.waitForFunction(()=>bursts.length===1);
      const [clip]=await p.evaluate(()=>bursts);
      assert(Math.abs(clip.duration-duration)<.001 && Math.abs(clip.volume-.35)<.001);
      if(id!=='pop') assert(Math.abs(clip.peak-.68)<.001);
      await p.keyboard.press('Escape');
    }
    await p.click('#prefs');
    await p.click('#resetSound');
    await p.reload();
    assert(!await visible());
    await p.click('#finishDemo');
    assert(await visible());
    await wait(390);
    const mid=Number((await value()).replaceAll(',',''));
    assert(mid>29600 && mid<31484);
    assert(await p.evaluate(()=>document.querySelector('#confetti').getContext('2d')
      .getImageData(0,0,300,300).data.some(x=>x>0)));
    await p.waitForFunction(()=>document.querySelector('#recordValue').textContent==='31,484');
    assert.equal(await p.innerText('#recordGain'),'+6.36%');
    const sounds=await p.evaluate(()=>bursts);
    assert.equal(sounds.length,1);
    assert(Math.abs(sounds[0].volume-.35)<.001 && sounds[0].peak>.3);
    await p.keyboard.press('Escape');
    assert(!await visible());
    await p.click('#prefs');
    await changeVolume(0);
    await p.click('#tryRecord');
    assert(await visible());
    await wait(150);
    assert.equal(await p.evaluate(()=>bursts.length),1);
    await p.click('#dismissRecord');
    await p.click('#prefs');
    await p.uncheck('#celebrate');
    await p.reload();
    await p.click('#prefs');
    assert(!await p.isChecked('#celebrate'));
    assert(await p.isDisabled('#tryRecord'));
    assert.equal(await p.inputValue('#popVolume'),'0');
    await p.check('#celebrate');
    await changeVolume(73);
    await p.emulateMedia({reducedMotion:'reduce'});
    await p.click('#tryRecord');
    assert.equal(await value(),'31,484');
    await p.waitForFunction(()=>bursts.length===1);
    assert(Math.abs(await p.evaluate(()=>bursts[0].volume)-.73)<.001);
    await p.click('#dismissRecord');
    console.log('PASS end transition, count-up, percentage, canvas, Web Audio, volume, mute, toggle, storage and reduced motion');
    let queries=0,uploaded=false;
    const query=async (q,v)=>{
      if(q.includes('Catalog')) return {worldData:{zones:[{id:44,name:'Raid',encounters:[{id:78,name:'Trial'}],
        difficulties:[{id:101,name:'Savage'}]}]}};
      queries++;
      const ranks=[{spec:'Sage',amount:10000,startTime:Date.now()-86400000}];
      if(uploaded) ranks.push({spec:'Sage',amount:10500,startTime:Date.now()-120000,duration:120000,
        report:{code:'abcdefgh12345678',fightID:3}});
      return {characterData:{character:{id:1,name:v.name,server:{slug:v.slug},hidden:false,
        encounterRankings:{difficulty:101,metric:'rdps',ranks}}}};
    };
    helper=companion(query);
    helper.listen(0,'127.0.0.1');
    await once(helper,'listening');
    await p.goto('http://127.0.0.1:'+helper.address().port+'/Aetherglass.html');
    await p.evaluate(()=>{
      window.OverlayPluginApi={ready:true,callHandler:()=>{}};
      window.testPull=(active,score,world='Odin')=>window.__OverlayCallback({type:'CombatData',isActive:active,
        Encounter:{DURATION:120,title:'Trial'},Combatant:{
          YOU:{name:'YOU',world,Job:'SGE',encdps:20000,rDPS:score},
          Other:{name:'Other Player',world:'Lich',Job:'BRD',encdps:85000,rDPS:70000}
        }});
    });
    await p.waitForFunction(()=>!!window.__OverlayCallback);
    await p.evaluate(()=>{
      window.__OverlayCallback({type:'ChangePrimaryPlayer',charName:'Local Player'});
      testPull(true,50000);
    });
    await p.click('#prefs');
    await p.uncheck('#showRank');
    await p.click('#logsTab');
    await p.selectOption('#ffBoss','0');
    await p.click('#ffLink');
    await p.click('#back');
    for(const score of [10000,9999,11000]) {
      await p.evaluate(score=>{testPull(true,50000);testPull(false,score);testPull(false,score)},score);
      await p.waitForFunction(()=>document.querySelector('#recordState').textContent.startsWith('Last pull'));
      assert.equal(await visible(),score>10000);
    }
    assert.equal(await value(),'11,000');
    assert.equal(await p.innerText('#recordGain'),'+10.00%');
    await p.click('#dismissRecord');
    await p.click('#recent');
    await p.click('.past:nth-last-child(2)');
    await p.click('#return');
    await p.evaluate(()=>testPull(false,60000));
    assert(!await visible());
    assert.equal(await p.evaluate(()=>bursts.length),1);
    console.log('PASS live self-only comparison independent of rank and metric visibility, ties, regressions, duplicate frames and replays');
    await wait(3200);
    queries=0;
    await p.evaluate(()=>{testPull(true);testPull(false)});
    await wait(1700);
    assert.equal(queries,1);
    assert(!await visible());
    uploaded=true;
    await p.waitForSelector('#celebration',{timeout:12000});
    assert.equal(queries,2);
    assert.equal(await value(),'10,500');
    assert.equal(await p.innerText('#recordGain'),'+5.00%');
    await p.click('#dismissRecord');
    await p.click('#prefs');
    await p.fill('#reportUrl','https://www.fflogs.com/reports/abcdefgh12345678?fight=3');
    await p.click('#loadRates');
    await p.waitForFunction(()=>document.querySelector('#importStatus').textContent.includes('loaded'));
    assert(!await visible());
    await p.click('#combatTab');
    await p.uncheck('#celebrate');
    const before=queries;
    await p.evaluate(()=>{testPull(true);testPull(false,50000)});
    await wait(1300);
    assert.equal(queries,before);
    assert(!await visible());
    await p.check('#celebrate');
    await wait(1200);
    assert.equal(queries,before);
    // A delayed response cannot play once the user disables celebrations.
    let allow,started;
    const gate=new Promise(resolve=>{allow=resolve});
    const pending=new Promise(resolve=>{started=resolve});
    await p.route('**/personal-best',async route=>{
      started();
      await gate;
      await route.fulfill({json:{current:13000,previous:10000}});
    });
    await p.evaluate(()=>{testPull(true);testPull(false)});
    await Promise.race([pending,wait(3000).then(()=>{throw Error('check did not start')})]);
    await p.uncheck('#celebrate');
    allow();
    await wait(300);
    assert(!await visible());
    assert.equal(await p.evaluate(()=>bursts.length),2);
    await p.unroute('**/personal-best');
    await p.check('#celebrate');
    await p.evaluate(()=>{testPull(true);testPull(false)});
    await p.click('#logsTab');
    await p.fill('#reportUrl','https://www.fflogs.com/reports/abcdefgh12345678?fight=3');
    await p.click('#loadRates');
    await p.waitForSelector('#celebration');
    assert.equal(await value(),'10,500');
    assert.match(await p.innerText('#recordFight'),/FFLogs/);
    assert.deepEqual(errors,[]);
    console.log('PASS delayed FFLogs upload, no duplicate on import, no record requests when off');
  } finally {
    helper?.close();
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
