'use strict';
const assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const {once}=require('node:events');
const {pathToFileURL}=require('node:url');
const {companion}=require('../fflogs');
const url=file=>pathToFileURL(process.cwd()+'/'+file+'.html').href;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  const helper=companion();
  try{
    const context=await browser.newContext({viewport:{width:480,height:690}});
    const p=await context.newPage();
    const errors=[];
    p.context().setDefaultTimeout(6000);
    p.context().on('weberror',e=>errors.push(e.error().message));
    const settings=async()=>{await p.click('#prefs');await p.click('#styleTab')};
    const count=()=>p.locator('#list .job[data-border]').count();
    const playing=()=>p.locator('#borderGallery .job').evaluateAll(nodes=>
      nodes.filter(n=>n.getAnimations({subtree:true}).some(a=>a.playState==='running')).length);
    await p.goto(url('Demo'));
    await p.click('#pause');
    assert.equal(await count(),1);
    const width=await p.locator('#list .self .fill').evaluate(n=>n.style.width);
    await settings();
    assert.equal(await playing(),11);
    const patterns=await p.locator('#borderGallery .rim').evaluateAll(nodes=>nodes.map(n=>{
      const particles=[...n.querySelectorAll('.mote')];
      return {
        count:particles.length,
        animations:[...new Set(particles.flatMap(el=>el.getAnimations().map(a=>a.animationName)))].sort().join(','),
        active:particles.every(el=>el.getAnimations().some(a=>a.playState==='running'))
      };
    }));
    assert(patterns.every(v=>v.active && v.count>=4 && v.animations));
    assert.equal(new Set(patterns.map(v=>v.animations)).size,11);
    const snow=p.locator('[data-rim=snow] .rim');
    assert.equal(await snow.locator(':scope > path').count(),0, 'No static snow banks');
    assert.equal(await snow.locator('rect').count(),0);
    assert(await snow.evaluate(g=>{
      const ring=g.querySelector(':scope > circle[fill="none"]');
      return ring && ring.cx.baseVal.value===16 && ring.cy.baseVal.value===16 &&
        ring.r.baseVal.value===18 && getComputedStyle(ring).filter.includes('drop-shadow') &&
        getComputedStyle(ring).stroke===getComputedStyle(g.querySelector('.snowFlake path')).stroke;
    }));
    assert.equal(await snow.locator('.snowFlake').count(),6);
    assert.equal(await snow.locator('.snowDust').count(),10);
    assert.equal(await snow.locator('.snowGust').count(),5);
    assert.equal(await p.locator('[data-rim=rime] .snowFlake').count(),0);
    const keys=await p.locator('#borderGallery button:not([data-rim=off])').evaluateAll(nodes=>nodes.map(n=>n.dataset.rim));
    assert.equal(new Set(keys).size,11);
    await p.click('[data-theme=standard]');
    for(const key of keys){
      await p.click('[data-rim="'+key+'"]');
      assert.equal(await p.locator('#sample .row:first-child .job').getAttribute('data-border'),key);
      assert.equal(await p.locator('#sample .fill .rim').count(),0);
    }
    await p.click('[data-rim=snow]');
    await p.uncheck('#motion');
    assert.equal(await playing(),0);
    await p.check('#motion');
    await p.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await playing(),0);
    await p.emulateMedia({reducedMotion:'no-preference'});
    await p.click('#back');
    assert.equal(await p.locator('#list .self .fill').evaluate(n=>n.style.width),width);
    await p.reload();
    await p.click('#pause');
    await p.click('[data-metric=hps]');
    assert.equal(await p.locator('#list .self .job').getAttribute('data-border'),'snow');
    assert.equal(await p.locator('.barArt').count(),0);
    await settings();
    await p.selectOption('#borderScope','all');
    await p.check('#compact');
    await p.click('#back');
    assert.equal(await count(),8);
    const phases=await p.locator('#list .row .snowFlake:first-child').evaluateAll(ns=>ns.map(n=>n.style.animationDelay));
    assert(new Set(phases).size>=8);
    assert(await p.locator('#list .row').evaluateAll(rows=>rows.every(row=>
      row.querySelector('.job').getBoundingClientRect().right<=row.querySelector('.identity').getBoundingClientRect().left)));
    await p.selectOption('#demoRoster','24+');
    await p.setViewportSize({width:320,height:480});
    await p.waitForTimeout(150);
    assert.equal(await count(),24);
    assert(await p.evaluate(()=>$('list').scrollHeight<=$('list').clientHeight+1));
    await p.click('#prefs');
    await p.click('#combatTab');
    await p.uncheck('#icons');
    await p.click('#back');
    assert.equal(await count(),0);
    await p.click('#prefs');
    await p.check('#icons');
    await p.click('#styleTab');
    await p.click('[data-rim=off]');
    await p.click('#back');
    assert.equal(await count(),0);
    assert.equal(await p.locator('#list .job:visible').count(),26);
    console.log('PASS eleven distinct particle animations, staggered Snowfall, sample, saved style, motion preferences, separate fills, sorting, compact, 24 players and two NPCs, hidden icons and Off');

    await p.goto(url('Borders'));
    // Every theme adds only its own effects to the exact same bare job path.
    const verified=await p.evaluate(()=>{
      let count=0;
      for(const job of Object.keys(colors)){
        for(const style of Object.keys(borders.names)){
          const svg=borders.create(job,style);
          const visible=[...svg.children].filter(n=>n.localName!=='defs');
          const off=style==='off';
          if(visible.length!==(off?1:2) || visible[0].getAttribute('d')!==crests[job] ||
             (!off && !visible[1].classList.contains('rim')))throw Error(job+' '+style);
          count++;
        }
      }
      return count;
    });
    assert.equal(verified,22*12);
    console.log('PASS bare crests for 22 jobs with Off and all 11 effects, glowing white Snowfall circle');
    await p.selectOption('#job','PLD');
    assert.equal(await p.locator('figure .rim').count(),11);
    assert.equal(await p.locator('figure').count(),12);
    const visibleWidth=()=>p.locator('figure .job[data-border=snow]').evaluate(n=>n.getBoundingClientRect().width);
    assert(await visibleWidth()>50);
    await p.click('#actual');
    assert.equal(await visibleWidth(),34);
    await p.click('#actual');
    await p.setViewportSize({width:320,height:480});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=320));
    await p.click('#day');
    await p.selectOption('#look','clear');
    assert(await p.isVisible('.frameless.transparent #recordCard'));
    helper.listen(0,'127.0.0.1');
    await once(helper,'listening');
    const base='http://127.0.0.1:'+helper.address().port;
    await p.setViewportSize({width:460,height:620});
    await p.goto(base+'/Aetherglass.html');
    assert.equal(await p.evaluate(()=>opts.iconBorder),'off');
    const r=await p.context().newPage();
    await r.setViewportSize({width:380,height:250});
    await r.goto(base+'/Records.html');
    await r.evaluate(()=>document.dispatchEvent(new CustomEvent('onOverlayStateUpdate',{detail:{isLocked:true}})));
    async function open(){
      await p.click('#prefs');
      await p.waitForFunction(()=>document.querySelector('#windowHelp').textContent.includes('connected'));
    }
    async function check(minimal,border,clear){
      await p.click('#tryRecord');
      await r.waitForSelector('#recordWindow:not(.guide)');
      const result=await r.evaluate(()=>{
        const card=getComputedStyle(document.querySelector('#recordCard'));
        return [document.querySelector('.commendMark').offsetHeight>0,
          card.borderColor!=='rgba(0, 0, 0, 0)',
          card.backgroundImage==='none' && card.backgroundColor==='rgba(0, 0, 0, 0)' && card.boxShadow==='none'];
      });
      assert.deepEqual(result,[minimal,border,clear]);
      assert.equal(await r.innerText('#recordGain'),'+6.36%');
      assert(!await p.isVisible('#recordWindow'));
      await r.keyboard.press('Escape');
      await p.waitForSelector('#celebration',{state:'hidden'});
    }
    await open();
    await check(false,true,false);
    await open();
    await p.uncheck('#recordBorder');
    await check(false,false,false);
    await open();
    await p.check('#recordClear');
    await check(false,false,true);
    await open();
    await p.check('#recordBorder');
    await check(false,true,true);
    await open();
    await p.selectOption('#recordStyle','commendation');
    assert(!await p.isVisible('#classicOptions'));
    await p.reload();
    await open();
    assert.equal(await p.inputValue('#recordStyle'),'commendation');
    await r.setViewportSize({width:320,height:156});
    await check(true,false,true);
    await open();
    await p.selectOption('#recordStyle','classic');
    assert(await p.isChecked('#recordBorder'));
    assert(await p.isChecked('#recordClear'));
    assert.deepEqual(errors,[]);
    console.log('PASS gallery and ACT receiver, independent Classic border and background, Commendation, persistence and dismissal');
  }finally{helper.close();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
