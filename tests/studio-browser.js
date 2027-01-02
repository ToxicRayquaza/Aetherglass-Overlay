const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await browser.newPage({viewport:{width:480,height:830}});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.goto(pathToFileURL(process.cwd()+'/Demo.html').href);
  const open=async()=>{
    await p.click('#prefs');await p.click('#presetTab');
  };
  await p.click('#pause');await open();
  assert.equal(await p.locator('#mixJob option').count(),22);
  await p.fill('#lookTitle','Moonlit');
  await p.click('#styleTab');await p.fill('#aliasText','Stargazer');
  for(const [id,value] of Object.entries({myMark:'star',nameStyle:'brief',mixJob:'DRG',barSurface:'prism',barOrigin:'right',panelArt:'aurora',titleTrim:'astral',partyPalette:'night'}))
    await p.selectOption('#'+id,value);
  await p.locator('#mixTint').evaluate(n=>{n.value='#39daca';n.dispatchEvent(new Event('input',{bubbles:true}))});
  await p.click('#presetTab');await p.click('#saveLook');
  assert.match(await p.innerText('#lookNote'),/Saved/);
  await p.click('#back');
  assert.equal(await p.innerText('#list .self .name span'),'Stargazer');
  assert.equal(await p.innerText('#list .self em'),'✦');
  assert.match(await p.innerText('#list'),/Lyra V\./);
  assert.equal(await p.evaluate(()=>getComputedStyle($('list').firstChild).getPropertyValue('--bar').trim()),'57,218,202');
  assert(await p.evaluate(()=>getComputedStyle($('list').firstChild.querySelector('.fill'),'::before').backgroundImage.includes('conic-gradient')));
  if(process.env.STUDIO_PREVIEW)await p.screenshot({path:'Moonlit.png'});
  await p.reload();await open();
  assert.equal(await p.inputValue('#lookTitle'),'Moonlit');
  await p.click('#styleTab');await p.fill('#aliasText','<b>Hello</b>');
  await p.click('#resetTint');await p.click('#presetTab');await p.selectOption('#lookSlot','1');
  await p.click('#presetTab');await p.click('#saveLook');
  await p.click('#back');
  assert.equal(await p.innerText('#list .self .name span'),'<b>Hello</b>');
  await p.evaluate(()=>{opts.private=true;opts.popVolume=8;opts.burstClock=true;applySettings(true)});
  await open();
  await p.selectOption('#lookSlot','0');await p.click('#loadLook');
  assert(await p.evaluate(()=>opts.private && opts.popVolume===8 && opts.burstClock && opts.jobTints.DRG==='#39daca' && opts.aliasText==='Stargazer'));
  assert(await p.evaluate(()=>!('private' in JSON.parse(localStorage.getItem(storageKey+'-look-0')).values)));
  await p.click('#clearLook');await p.click('#clearLook');
  assert(await p.isDisabled('#loadLook'));
  await p.click('#back');
  assert.doesNotMatch(await p.innerText('#list'),/Lyra/);
  await p.setViewportSize({width:320,height:480});
  await p.selectOption('#demoRoster','24+');
  assert.equal(await p.locator('#list .row').count(),26);
  assert(await p.evaluate(()=>$('list').scrollWidth<=$('list').clientWidth+1));
  await open();
  assert(await p.evaluate(()=>$('studio').scrollWidth<=$('studio').clientWidth+1));
  assert(await p.evaluate(()=>Array.from($('partyPalette').options).every(o=>celebrationColors(o.value,opts.accent).length>=4)));
  for(let i=0;i<3;i++){
    await p.locator('#starterLooks button').nth(i).click();
    assert.equal(await p.inputValue('#barOrigin'),['right','middle','left'][i]);
  }
  assert(await p.isDisabled('#loadLook'));
  await p.click('#logsTab');
  await p.click('#ffGuide summary');
  for(const text of ['Forget sign-in','Enable auto-launch','DPAPI','AetherglassHelper.exe','Remember this meter','Link encounter'])
    assert((await p.innerText('#ffGuide')).includes(text));
  await p.click('#styleTab');
  assert.equal(await p.locator('input[type=color]').count(),0);
  for(const id of ['mixTint','barColor','ink','accent','baseColor']){
    const chip=p.locator('#'+id);
    await chip.evaluate(el=>el.scrollIntoView({block:'center'}));
    await chip.click();
    const before=await chip.evaluate(el=>el.value);
    await p.click('#colorSamples button:nth-child(5)');
    await p.locator('#colorEditor input[type=range]').first().press('Home');
    assert.equal(await p.inputValue('#colorHex'),'#007282');
    await p.keyboard.press('Escape');
    assert.equal(await chip.evaluate(el=>el.value),before);
    await chip.click();
    await p.fill('#colorHex','invalid');
    assert(await p.isDisabled('#colorApply'));
    await p.fill('#colorHex','39DACA');
    await p.evaluate(()=>render());
    await p.click('#colorApply');
    assert.equal(await chip.evaluate(el=>el.value),'#39daca');
  }
  await p.reload();
  assert(await p.evaluate(()=>opts.accent==='#39daca'&&opts.barMode==='solid'&&opts.jobTints[$('mixJob').value]==='#39daca'));
  assert.deepEqual(errors,[]);
  console.log('PASS Style studio, profiles, safe alias, job colors, privacy, 26 tiles and small screen');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
