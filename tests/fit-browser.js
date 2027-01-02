const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await b.newPage({viewport:{width:783,height:685}});
  await p.addInitScript(()=>{
    window.OverlayPluginApi={ready:true,callHandler(){}};
    localStorage.setItem('aetherglass-v1-act',JSON.stringify({width:430,fitBars:true}));
  });
  await p.goto(pathToFileURL(process.cwd()+'/Aetherglass.html').href);
  await p.evaluate(()=>{
    for(const sheet of document.styleSheets) for(const rule of [...sheet.cssRules].reverse())
      if(rule.cssText.includes(':has('))sheet.deleteRule([...sheet.cssRules].indexOf(rule));
    document.dispatchEvent(new CustomEvent('onOverlayStateUpdate',{detail:{isLocked:true}}));
    window.__OverlayCallback({type:'CombatData',isActive:'false',Encounter:{title:'Valigarmanda',duration:'08:40',encdps:'68100'},
      Combatant:Object.fromEntries(Array.from({length:9},(_,i)=>['Player '+i,{Job:'SGE',encdps:String(11000-i*800)}]))});
  });
  await p.waitForTimeout(200);
  const box=()=>p.locator('#meter').boundingBox();
  const rows=await p.locator('#list .row').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
  const list=await p.locator('#list').boundingBox();
  console.log({rows,list,frame:await box()});
  assert.equal(rows.length,9);
  assert(Math.min(...rows)>54&&Math.max(...rows)-Math.min(...rows)<1);
  assert.equal((await box()).width,783);
  assert.equal(await p.locator('#width').count(),0);
  await p.setViewportSize({width:1360,height:910});
  assert.equal((await box()).width,1360);
  for(const c of ['nw','se','sw','ne']){
    const before=await box(),h=await p.locator('[data-corner='+c+']').boundingBox();
    const x=c.endsWith('e')?1:-1,y=c.startsWith('s')?1:-1;
    const a=h.x+x*4+h.width/2,d=h.y+y*4+h.height/2;
    await p.mouse.move(a,d);await p.mouse.down();
    await p.mouse.move(a-50*x,d-40*y,{steps:3});await p.mouse.up();
    const t=await box();
    assert.equal(t.width,before.width-50);
    assert.equal(t.height,before.height-40);
    assert.equal(t.x,before.x+(x<0?50:0));
    assert.equal(t.y,before.y+(y<0?40:0));
  }
  const saved=await box();
  await p.reload();
  assert.deepEqual(await box(),saved);
  await p.dblclick('[data-corner=se]',{position:{x:14,y:14}});
  assert.deepEqual(await box(),{x:0,y:0,width:1360,height:910});
  console.log('PASS locked ACT simulation, full-height rows without :has(), all four corners above 900px');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
