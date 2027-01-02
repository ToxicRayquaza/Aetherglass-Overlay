const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await browser.newPage({viewport:{width:480,height:820}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.goto(pathToFileURL(process.cwd()+'/Demo.html').href);
  const box=()=>p.locator('#meter').boundingBox();
  const initial=await box();
  await p.hover('#prefs');
  await p.waitForSelector('.hintBox');
  await p.click('#prefs');
  assert.deepEqual(await box(),initial);
  await p.click('#updateTab');
  await p.click('#releaseTrack');
  await p.waitForTimeout(1100);
  await p.click('.choices button:nth-child(2)');
  assert.equal(await p.inputValue('#releaseTrack'),'stable');
  await p.press('#releaseTrack','Enter');
  await p.keyboard.press('Home');
  await p.keyboard.press('Enter');
  assert.equal(await p.inputValue('#releaseTrack'),'beta');
  await p.click('#combatTab');
  await p.click('#prefs');
  const grip=await p.locator('.resizeGrip[data-corner=se]').boundingBox();
  await p.mouse.move(grip.x+11,grip.y+11);
  await p.mouse.down();
  await p.mouse.move(grip.x-39,grip.y-89,{steps:5});
  await p.mouse.up();
  const resized=await box();
  assert(resized.width<initial.width && resized.height<initial.height);
  await p.reload();
  assert.deepEqual(await box(),resized);
  await p.click('#prefs');
  assert.deepEqual(await box(),resized);
  await p.dblclick('.resizeGrip[data-corner=se]',{position:{x:11,y:11}});
  assert.deepEqual(await box(),initial);
  await p.click('#prefs');
  await p.click('#pause');
  await p.click('#prefs');
  await p.fill('#customTitle','Midnight Company');
  for(const id of ['movement','downed','peakFlash','autoFade','hideFoot','hideClock','hideMetrics','economy'])await p.check('#'+id);
  await p.selectOption('#numbers','precise');
  await p.evaluate(()=>{
    for(const [key,v] of Object.entries({idleTime:1,hoverAlpha:65,cardMs:3000,sprayMs:900,countMs:500})){
      $(key).value=v;
      $(key).dispatchEvent(new Event('input',{bubbles:true}));
    }
  });
  await p.reload();
  await p.mouse.move(700,700);
  assert.equal(await p.textContent('#title'),'Midnight Company');
  assert.equal(await p.locator('.downNow').count(),1);
  assert.equal(await p.isVisible('footer'),false);
  await p.hover('#title');
  assert(await p.isVisible('footer'));
  assert(!await p.isVisible('#metrics'));
  assert(!await p.isVisible('#timer'));
  assert.equal(await p.evaluate(()=>getComputedStyle($('meter')).opacity),'0.65');
  assert.deepEqual(await p.evaluate(()=>[format(36490),format(null),$('meter').classList.contains('noMotion')]),['36.49K','N/A',true]);
  await p.click('#pause');
  await p.evaluate(()=>{
    opts.economy=false;opts.hideHead=true;opts.numbers='whole';applySettings();
    window.step=(t,n,active=true)=>receive({type:'CombatData',isActive:active,Encounter:{DURATION:t},Combatant:{
      YOU:{Job:'SAM',encdps:n,maxhit:'Slash-'+n},Other:{Job:'DRG',encdps:34000,deaths:2}}});
    step(1,30000);step(2,36490);
  });
  assert(!await p.isVisible('#heading'));
  assert.equal(await p.locator('.downNow').count(),0);
  assert.equal(await p.innerText('#list .self .signal'),'▲1');
  assert.equal(await p.innerText('#list .self .score span'),'36K');
  assert.equal(await p.locator('.peakNow').count(),1);
  await p.evaluate(()=>step(3,36490,false));
  assert.equal(await p.locator('.peakNow').count(),0);
  await p.mouse.move(700,700);
  await p.waitForFunction(()=>getComputedStyle($('meter')).opacity==='0');
  await p.evaluate(()=>step(1,30000));
  assert.equal(await p.evaluate(()=>getComputedStyle($('meter')).opacity),'1');
  await p.evaluate(()=>$('tryRecord').click());
  assert(await p.isVisible('#recordWindow'));
  await p.waitForTimeout(1100);
  assert.equal(await p.innerText('#recordValue'),'31,484');
  await p.waitForSelector('#recordWindow',{state:'hidden',timeout:2600});
  await p.evaluate(()=>localStorage.removeItem(storageKey));
  await p.reload();
  await p.click('#prefs');
  for(const tab of ['combatTab','styleTab']){
    await p.click('#'+tab);
    for(const input of await p.locator('#settings input[type=range]:visible').all()){
      const id=await input.getAttribute('id');
      await input.evaluate(n=>n.scrollIntoView({block:'center'}));
      const rect=await input.boundingBox(), frame=await box();
      const prev=await p.evaluate(id=>opts[id],id);
      const y=rect.y+rect.height/2;
      await p.mouse.move(rect.x+2,y);
      await p.mouse.down();
      for(const position of [.9,.15,.75,.3]){
        await p.mouse.move(rect.x+rect.width*position,y,{steps:4});
        await p.evaluate(()=>render());
        assert.deepEqual(await input.boundingBox(),rect,id+' track moved');
        assert.deepEqual(await box(),frame,id+' frame moved');
        assert.equal(await p.evaluate(id=>opts[id],id),prev,id);
        assert(await input.evaluate(n=>n.previousElementSibling.textContent.startsWith(n.value)));
      }
      await p.mouse.up();
      const value=Number(await input.inputValue());
      assert.equal(await p.evaluate(id=>JSON.parse(localStorage.getItem(storageKey))[id],id),value,id);
    }
  }
  await p.press('#scale','End');
  assert.equal(await p.evaluate(()=>opts.scale),145);
  await p.click('#font');
  await p.waitForSelector('.choices');
  await p.evaluate(()=>$('settings').scrollTop=0);
  await p.waitForSelector('.choices',{state:'hidden'});
  await p.evaluate(()=>{
    $('meter').style.setProperty('--frameHeight','345px');
    localStorage.setItem(storageKey+'-height','345');
    $('defaults').click();
  });
  assert.equal((await box()).height,initial.height);
  assert.equal(await p.evaluate(()=>localStorage.getItem(storageKey+'-height')),null);
  assert.deepEqual(errors,[]);
  console.log('PASS 1.3 combat controls, persistence, indicators, visibility and timing');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
