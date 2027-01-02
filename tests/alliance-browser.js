// Run from the project root after node build.js.
const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const pageURL=name=>pathToFileURL(process.cwd()+'/'+name+'.html').href;
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
  try{
    const page=await browser.newPage({viewport:{width:460,height:560}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(5000);
    const grid=async(count,players)=>{
      await page.waitForFunction(n=>document.querySelectorAll('#list .row').length===n,count);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      const result=await page.evaluate(()=>{
        const list=$('list'), content=$('content'), b=list.getBoundingClientRect();
        const rows=[...list.children];
        const inside=node=>{
          const r=node.getBoundingClientRect();
          return r.width>0 && r.height>0 && r.left>=b.left-.5 && r.right<=b.right+.5 &&
            r.top>=b.top-.5 && r.bottom<=b.bottom+.5 && r.bottom<=innerHeight;
        };
        return {alliance:$('meter').classList.contains('alliance'),
          count:document.querySelector('.allianceCount b')?.textContent,
          overflow:[list,content].some(n=>n.scrollHeight>n.clientHeight+1 || n.scrollWidth>n.clientWidth+1),
          boxes:rows.every(row=>inside(row)&&inside(row.querySelector('.name span'))&&inside(row.querySelector('.score span'))),
          columns:new Set(rows.map(row=>row.offsetLeft)).size,
          fill:getComputedStyle(rows[0].querySelector('.fill')).display};
      });
      assert.equal(result.alliance,players>10);
      if(players>10){
        assert.equal(result.count,String(players));
        assert.equal(result.overflow,false);
        assert.equal(result.boxes,true);
        assert.ok(result.columns>1);
        assert.equal(result.fill,'none');
      } else assert.equal(result.columns,1);
    };
    await page.goto(pageURL('Demo'));
    await page.click('#pause');
    const roster=v=>page.selectOption('#demoRoster',v);
    await grid(8,8);
    assert.equal(await page.isChecked('#hideNpcs'),false);
    await roster('10+');
    await grid(12,10);
    await page.evaluate(()=>{opts.rows=2;applySettings(true)});
    await roster('11+');
    await grid(13,11);
    await roster('24+');
    for(const [width,height] of [[320,480],[460,560],[480,640],[700,410]]){
      await page.setViewportSize({width,height});
      await grid(26,24);
    }
    await page.setViewportSize({width:480,height:640});
    assert.match(await page.innerText('#list'),/Biscuit/);
    await page.click('#list .row:last-child');
    assert.match(await page.innerText('#panelTitle'),/Biscuit/);
    await page.click('#back');
    await page.click('#prefs');
    await page.check('#hideNpcs');
    await page.click('#back');
    await grid(24,24);
    assert.doesNotMatch(await page.evaluate(()=>summaryText(data.current)),/Duty Ally|Biscuit/);
    await page.click('[data-metric=hps]');
    assert.equal(await page.locator('#list .row:first-child .name span').innerText(),'Eira Sol');
    await page.click('#recent');
    await page.click('.past');
    await grid(8,8);
    await page.click('#return');
    await grid(24,24);
    await roster('10+');
    await grid(10,10);
    assert.ok(await page.evaluate(()=>$('list').scrollHeight<=$('list').clientHeight+1));
    await page.evaluate(()=>{opts.fitBars=false;applySettings(true)});
    assert.ok(await page.evaluate(()=>$('list').scrollHeight>$('list').clientHeight));
    await page.reload();
    await roster('24+');
    await grid(24,24);
    assert.equal(await page.isChecked('#hideNpcs'),true);
    console.log('PASS demo thresholds, mixed rosters, responsive sizing, filter persistence, details, sorting, replay, bar limit and copy');
    await page.addInitScript(()=>{window.OverlayPluginApi={ready:true,callHandler:()=>{}}});
    await page.goto(pageURL('Aetherglass'));
    const frame=(count,active=true)=>page.evaluate(({count,active})=>{
      const Combatant=Object.fromEntries(Array.from({length:count},(_,i)=>['Member '+i,{Job:'SAM',encdps:i*100}]));
      Combatant.Mascot={Job:'DRG',Type:2,encdps:1010};
      Combatant.Chocobo={Job:'CHO',encdps:35};
      window.__OverlayCallback({type:'CombatData',isActive:active,Encounter:{DURATION:30},Combatant});
    },{count,active});
    await frame(10);
    await grid(12,10);
    await frame(11);
    await grid(13,11);
    await frame(24);
    await grid(26,24);
    const values=await page.locator('#list .row .score>span:first-child').allTextContents();
    assert.deepEqual(values.slice(0,3),['2.30K','2.20K','2.10K']);
    assert.deepEqual(values.slice(-2),['35','0']);
    await page.click('#prefs');
    await page.check('#private');
    await page.check('#hideNpcs');
    await page.click('#back');
    await grid(24,24);
    assert.doesNotMatch(await page.innerText('#list'),/Member|Mascot|Chocobo/);
    assert.equal(await page.innerText('#summary span:last-child b'),'27.6K');
    await frame(24,false);
    await frame(10);
    await grid(10,10);
    await page.click('#recent');
    await page.click('.past');
    await grid(24,24);
    assert.deepEqual(errors,[]);
    console.log('PASS simulated ACT, descending DPS, privacy, group total, completed alliance replay and smaller next pull');
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
