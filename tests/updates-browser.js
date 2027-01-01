const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const p=await b.newPage({viewport:{width:320,height:480}});
  p.setDefaultTimeout(4500);
  const hits=[],errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('https://api.github.com/**',route=>{
    hits.push(route.request());
    return route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:[
      {draft:false,prerelease:true,tag_name:'v1.10.0-beta',html_url:'https://example.invalid/'}
    ]});
  });
  await p.goto(pathToFileURL(process.cwd()+'/Aetherglass.html').href);
  await p.click('#prefs');await p.click('#updateTab');
  assert.equal(hits.length,0);
  assert.equal(await p.isChecked('#autoUpdates'),false);
  await p.click('#checkNow');
  await p.waitForFunction(()=>$('checkResult').textContent.includes('v1.10'));
  assert.equal(hits.length,1);
  assert.equal(hits[0].url(),'https://api.github.com/repos/ToxicRayquaza/Aetherglass-Overlay/releases?per_page=100');
  assert.equal(hits[0].headers().referer,undefined);
  assert.equal(hits[0].headers().authorization,undefined);
  assert.equal(await p.getAttribute('#releaseLink','href'),'https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases/tag/v1.10.0-beta');
  const push=active=>p.evaluate(isActive=>receive({type:'CombatData',isActive,Encounter:{DURATION:10},Combatant:{YOU:{Job:'SAM',encdps:1000}}}),active);
  await push(true);await p.click('#back');
  assert(!await p.isVisible('#updateNotice'));
  await push(false);await p.click('#skipUpdate');
  assert(!await p.isVisible('#updateNotice'));
  await p.reload();await p.click('#prefs');await p.click('#updateTab');await p.click('#checkNow');
  await p.waitForFunction(()=>$('checkResult').textContent.includes('v1.10'));
  await p.click('#back');assert(!await p.isVisible('#updateNotice'));
  assert(!await p.isVisible('#installUpdate'));
  const local='http://127.0.0.1:17362';
  let installs=0;
  await p.route(local+'/**',route=>{
    const req=route.request();
    if(req.url()===local+'/Aetherglass.html')return route.fulfill({path:'Aetherglass.html'});
    if(req.url()===local+'/install-update'){
      installs++;
      assert.deepEqual(req.postDataJSON(),{tag:'v1.10.0-beta'});
      assert.equal(req.headers()['x-aetherglass'],'install');
      return route.fulfill({json:{installed:'v1.10.0-beta',backup:'test-backup'}});
    }
    return route.fulfill({json:{}});
  });
  await p.addInitScript(()=>{
    window.starts=0;
    window.OverlayPluginApi={ready:true,callHandler(){},sendMessage(target,command){
      if(target==='Aetherglass.Controls.v1'&&command==='loaded'){
        window.starts++;
        window.aetherglassLaunch('enabled');
      }
    }};
  });
  await p.goto(local+'/Aetherglass.html');
  await p.waitForFunction(()=>window.starts===1);
  assert.match(await p.textContent('#autoHint'),/enabled/);
  await p.click('#prefs');await p.click('#updateTab');
  await p.check('#autoUpdates');
  await p.click('#checkNow');await p.waitForSelector('#installUpdate');
  await push(true);
  assert(await p.isDisabled('#installUpdate'));
  assert.equal(installs,0);
  await push(false);
  await p.click('#installUpdate');
  await p.waitForFunction(()=>$('installStatus').textContent.includes('test-backup'));
  assert.equal(installs,1);
  await p.reload();await p.click('#prefs');await p.click('#updateTab');
  assert(await p.isChecked('#autoUpdates'));
  assert.deepEqual(errors,[]);
  console.log('PASS opt-in, fixed link, combat suppression, persistent skip');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
