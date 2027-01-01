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
  assert.deepEqual(errors,[]);
  console.log('PASS 1.3 combat controls, persistence, indicators, visibility and timing');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
