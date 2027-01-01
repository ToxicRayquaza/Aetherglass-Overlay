const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
const {once}=require('node:events');
(async()=>{
  let lookups=0;
  const start=Date.now()-120000;
  const helper=require('../fflogs').companion(async(q,v)=>{
    if(q.includes('query Catalog'))return {worldData:{zones:[{id:5,name:'Trials III (Extreme)',encounters:[{id:37,name:'Golbez'}],difficulties:[{id:100,name:'Standard'}]}]}};
    const metric=q.match(/metric:(\w+)/)[1];
    const amount={rdps:890,ndps:560,dps:640}[metric]+(v.spec==='Sage'?0:100);
    const row={spec:v.spec,amount,startTime:start,duration:120000,report:{code:'ExampleReport123',fightID:8}};
    return {characterData:{character:{id:45,name:v.name,hidden:false,server:{slug:v.slug},
      encounterRankings:{difficulty:100,metric,ranks:++lookups===1?[]:[row]}}}};
  });
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH});
  try{
    helper.listen(0,'127.0.0.1');
    await once(helper,'listening');
    const p=await b.newPage({viewport:{width:480,height:640}});
    p.on('pageerror',e=>console.error(e));
    await p.addInitScript(()=>{
      localStorage.setItem('aetherglass-v1-act',JSON.stringify({showRank:false,autoRanks:false,celebrate:false,
        showRdps:true,showNdps:true,showAdps:true,metric:'rdps'}));
      window.OverlayPluginApi={ready:true,callHandler:()=>{}};
    });
    await p.goto('http://127.0.0.1:'+helper.address().port+'/Aetherglass.html');
    const send=e=>p.evaluate(e=>window.__OverlayCallback(e),e);
    await send({type:'ChangePrimaryPlayer',charName:'Local Player'});
    await send({type:'ChangeZone',zoneID:1141,zoneName:'The Voidcast Dais'});
    const active={type:'CombatData',isActive:'true',Encounter:{title:'Golbez',duration:'02:00',CurrentZoneName:'The Voidcast Dais'},
      Combatant:{YOU:{Job:'SGE',worldId:63,encdps:1000},Other:{name:'Another Player',Job:'NIN',worldId:63,encdps:1100}}};
    await send(active);
    const status=t=>p.waitForFunction(t=>document.querySelector('#source').textContent.includes(t),t,{timeout:16000});
    await status('after combat');
    assert.equal(lookups,0);
    await send({...active,isActive:'false'});
    await status('Retrying');
    await send({...active,Encounter:{...active.Encounter,duration:'00:02'}});
    await p.click('#recent');
    await p.click('.past');
    await status('6 imported');
    for(const [metric,values] of Object.entries({rdps:['990','890'],ndps:['660','560'],adps:['740','640']})){
      await p.click('[data-metric='+metric+']');
      assert.deepEqual(await p.locator('#list .row .score span:first-child').allTextContents(),values);
    }
    await p.click('#return');
    assert.deepEqual(await p.locator('#list .row .score span:first-child').allTextContents(),['N/A','N/A']);
    const before=lookups;
    await send({...active,isActive:'false',wipe:true});
    await p.waitForTimeout(250);
    assert.equal(lookups,before);
    console.log('PASS delayed public upload, two jobs, all adjusted metrics, replay isolation and wipe');
  } finally {await b.close();helper.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
