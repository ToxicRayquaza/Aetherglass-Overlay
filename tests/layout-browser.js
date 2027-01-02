const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await b.newPage({viewport:{width:920,height:830}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  await p.goto(pathToFileURL(process.cwd()+'/Demo.html').href);
  await p.click('#pause');
  assert.equal(await p.locator('#list .lossCount').innerText(),'1');
  await p.selectOption('#demoRoster','8lb');
  assert.equal(await p.locator('#list .row:last-child .job stop').nth(1).getAttribute('stop-color'),'#ffdc29');
  await p.evaluate(()=>{sample(boss,length,length,false);sample(boss,1,length)});
  assert.equal(await p.locator('#list .lossCount').count(),0);
  await p.reload();
  const box=()=>p.locator('#meter').boundingBox();
  for(const c of ['se','nw','ne','sw','se','nw','ne','sw']){
    const r=await box(),h=await p.locator('[data-corner='+c+']').boundingBox();
    const x=c.endsWith('e')?1:-1,y=c.startsWith('s')?1:-1;
    const a=h.x+x*4+h.width/2,d=h.y+y*4+h.height/2;
    await p.mouse.move(a,d);await p.mouse.down();
    for(const n of [10,-45,5,-17])await p.mouse.move(a+x*n,d+y*n);
    await p.mouse.up();
    const t=await box();
    assert(Math.abs(r.width-17-t.width)<1 && Math.abs(r.height-17-t.height)<1,c+JSON.stringify({r,t}));
    assert(Math.abs(r.x+(x<0?17:0)-t.x)<1&&Math.abs(r.y+(y<0?17:0)-t.y)<1);
  }
  await p.dblclick('[data-corner=se]',{position:{x:12,y:12}});
  await p.selectOption('#demoRoster','10+');
  for(const [width,height] of [[480,640],[320,480],[320,330],[780,850]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(130);
    const state=await p.evaluate(()=>{
      const rows=[...$('list').children],rect=$('list').getBoundingClientRect();
      return [rows.length,rect.height,rows.every(row=>{
        const a=row.getBoundingClientRect(),n=row.querySelector('.name').getBoundingClientRect();
        return a.top>=rect.top-1&&a.bottom<=rect.bottom+1&&n.top>=a.top-1&&n.bottom<=a.bottom+1;
      })];
    });
    console.log(width,height,state);
    assert(state[0]===12&&state[1]>0&&state[2]);
    await p.click('#prefs');
    for(const id of ['combatTab','logsTab','raidTab','updateTab','presetTab','styleTab']){
      await p.click('#'+id);
      assert.equal(await p.locator('#sample .row:visible').count(),4);
      assert(await p.evaluate(()=>$('tabs').clientWidth+1>=$('tabs').scrollWidth && $('settings').clientHeight>$('tabs').offsetHeight+20));
    }
    await p.selectOption('#myMark','snowflake');
    assert(await p.isVisible('#sample .flake svg'));
    await p.click('#back');
    assert(await p.isVisible('#list .flake svg'));
  }
  assert.deepEqual(errors,[]);
  console.log('PASS corner anchoring, fit, preview, badge, limit break, pull reset');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
