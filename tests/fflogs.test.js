const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {lookup,api,position,companion}=require('../fflogs');
const vars={name:'Local Player',slug:'odin',region:'EU',spec:'Sage',boss:12,difficulty:101};
const kill={spec:'Sage',rankPercent:99.3,rDPS:300,report:{code:'abcdefgh12345678',fightID:7}};
const character={id:25,name:vars.name,server:{slug:'odin'},hidden:false,
  encounterRankings:{difficulty:101,metric:'rdps',ranks:[{spec:'Bard',rank:1},kill]}};
const report=player=>({reportData:{report:{rankings:{data:[{roles:{healers:{characters:[player]}}}]}}}});
test('uses the best matching public encounter report and absolute placement',async()=>{
  const char={...character,encounterRankings:{difficulty:101,ranks:[{...kill,rDPS:2,rank:5},kill]}};
  const queries=[];
  const rank=await lookup(async(q,v)=>{
    queries.push(v);
    if(q.includes('query CharacterRank')) return {characterData:{character:char}};
    return report({id:25,class:'Sage',rank:'1,034',best:8,rankPercent:92});
  },vars);
  assert.equal(rank,1034);
  assert.deepEqual(queries[1],{boss:12,code:kill.report.code,fight:7});
});
test('rejects unrelated, hidden and missing data, including percentile-only results',async()=>{
  for(const raw of [0,-3,1.1,'90%','--','N/A',null,undefined]) assert.equal(position(raw),null);
  for(const patch of [{hidden:true},{name:'Different Player'},{server:{slug:'lich'}},
    {encounterRankings:null},{encounterRankings:{difficulty:101,ranks:[]}},
    {encounterRankings:{difficulty:100,ranks:[kill]}}]){
    assert.equal(await lookup(async()=>({characterData:{character:{...character,...patch}}}),vars),null);
  }
  for(const p of [{id:25,class:'Sage',rankPercent:89},{id:24,class:'Sage',rank:5},
    {id:25,class:'WhiteMage',rank:5},{id:25,id_2:50,class:'Sage',rank:5}]){
    assert.equal(await lookup(async q=>q.includes('query BestLog')?report(p):{characterData:{character}},vars),null);
  }
});
test('token stays in helper and simultaneous identical lookups coalesce',async t=>{
  const calls=[];
  const request=async(url,init)=>{
    calls.push(url);
    if(url.endsWith('/oauth/token')){
      assert.equal(init.body.get('grant_type'),'client_credentials');
      return Response.json({access_token:'test-token',expires_in:3600});
    }
    assert.equal(init.headers.Authorization,'Bearer test-token');
    assert.equal(url,'https://www.fflogs.com/api/v2/client');
    const {query,variables}=JSON.parse(init.body);
    assert.deepEqual(variables,vars);
    assert.match(query,/specName:\$spec/);
    assert.match(query,/metric:rdps,compare:Rankings,timeframe:Today/);
    return Response.json({data:{characterData:{character:{...character,
      encounterRankings:{difficulty:101,ranks:[{...kill,rank:601}]}}}}});
  };
  const s=companion(api('test-id','test-secret',request)).listen(0,'127.0.0.1');
  await once(s,'listening');
  t.after(()=>s.close());
  const base='http://127.0.0.1:'+s.address().port;
  const post=(world,origin=base)=>fetch(base+'/rank',{method:'POST',headers:{origin,'Content-Type':'application/json'},
    body:JSON.stringify({world,name:vars.name,boss:12,difficulty:101,job:'SGE'})});
  assert.equal((await post(66,'https://example.org')).status,403);
  assert.equal((await (await post(9999)).json()).rank,null);
  const answers=await Promise.all([post(66),post('Odin')]);
  for(const a of answers) assert.deepEqual(await a.json(),{rank:601,percentile:99.3});
  assert.equal(calls.length,2);
  assert.equal((await fetch(base+'/fflogs.js')).status,403);
});

test('matched V2 report percentile wins, missing colors stay neutral and zero is valid',async()=>{
  const {placement}=require('../fflogs');
  const resolve=player=>placement(async q=>q.includes('BestLog')?
    report({id:25,class:'Sage',rank:'1,034',...player}):{characterData:{character}},vars);
  assert.deepEqual(await resolve({rankPercent:92}),{rank:1034,percentile:92});
  assert.deepEqual(await resolve({todayPercent:0,rankPercent:92}),{rank:1034,percentile:0});
  assert.deepEqual(await resolve({}),{rank:1034,percentile:99.3});
  assert.equal(await resolve({rank:null,rankPercent:98}),null);
});
test('color boundaries are inclusive at the lower edge and never round up',()=>{
  const {parsePercent,parseColor}=require('../src/percentile');
  for(const x of ['',null,undefined,'-1',-1,NaN,100.1,true,' ','20%']) {
    assert.equal(parsePercent(x),null);
    assert.equal(parseColor(x),'');
  }
  assert.equal(parsePercent('0'),0);
  const tiers=[[0,'#a7a7a7'],[25,'#1eff00'],[50,'#409cff'],[75,'#b969ff'],[90,'#ce86ff'],
    [95,'#ff8000'],[99,'#e268a8'],[100,'#e5cc80']];
  for(const [n,color] of tiers) {
    assert.equal(parseColor(n),color);
    assert.notEqual(parseColor(n-.001),color);
  }
});

test('Pages pairing allows data queries only for the exact origin and session',async t=>{
 const code='test-session';
 const app=companion(null,code).listen(0,'127.0.0.1');
 await once(app,'listening');t.after(()=>app.close());
 const site='https://toxicrayquaza.github.io';
 const send=(path,origin=site,key=code,method='POST')=>fetch('http://127.0.0.1:'+app.address().port+'/'+path,
  {method,headers:{origin,'Content-Type':'application/json','X-AG-Pair':key}});
 assert.equal((await send('connection')).status,200);
 assert.equal((await send('connection',site,'','OPTIONS')).status,204);
 assert.equal((await send('connection',site,'wrong')).status,403);
 assert.equal((await send('connection',site+'.example.org')).status,403);
 for(const path of ['forget','test','install-update'])assert.equal((await send(path)).status,403);
});

test('Current job per-boss All Stars across partitions',async()=>{
  const {profilePlace}=require('../fflogs');
  const row={encounter:{id:12},spec:'Sage',rankPercent:97,bestRank:5,allStars:{rank:'7,847',points:104.37}};
  const zone={difficulty:101,metric:'rdps',allStars:[{rank:2829}],rankings:[{encounter:{id:13},allStars:{rank:3}},row]};
  const read=(z={},c={})=>profilePlace(async(q,v)=>{
    assert.match(q,/partition:-1/);
    assert.match(q,/specName:\$spec/);
    assert.equal(v.spec,vars.spec);
    assert.equal(v.zone,44);
    return {characterData:{character:{...character,zoneRankings:{...zone,...z},...c}}};
  },{...vars,zone:44});
  assert.deepEqual(await read(),{rank:7847,percentile:97});
  for(const z of [{rankings:[{...row,spec:'Bard'}]},{rankings:[{...row,bestSpec:'Bard'}]},{difficulty:100},{metric:'ndps'},{rankings:[row,row]},{rankings:[{...row,allStars:null}]},
    {rankings:[{...row,private:true}]},{rankings:[zone.rankings[0]]}])assert.equal((await read(z)).rank,null);
  for(const c of [{hidden:true},{server:{slug:'lich'}},{name:'Different Player'}])assert.equal((await read({},c)).rank,null);
});

test('same player and boss cache separate All Stars results by job',async t=>{
  const calls=[];
  const s=companion(async(q,{spec})=>{
    calls.push(spec);
    const row={encounter:{id:12},spec,allStars:{rank:spec==='Sage'?45:92}};
    return {characterData:{character:{...character,zoneRankings:{rankings:spec==='Bard'?[]:[row]}}}};
  }).listen(0,'127.0.0.1');
  await once(s,'listening');
  t.after(()=>s.close());
  const origin='http://127.0.0.1:'+s.address().port;
  for(const [job,rank] of [['SGE',45],['WHM',92],['BRD',null],['SGE',45]]){
    const res=await fetch(origin+'/rank',{method:'POST',headers:{origin,'Content-Type':'application/json'},
      body:JSON.stringify({world:66,name:vars.name,boss:12,difficulty:101,zone:44,job})});
    assert.equal((await res.json()).rank,rank);
  }
  assert.deepEqual(calls,['Sage','WhiteMage','Bard']);
});

test('V2 verifies live, rejects removed credential routes and retains session on failure',async t=>{
  let fail=false;
  const server=companion(async()=>{
    if(fail)throw Error('private error');
    return {worldData:{zones:[{encounters:[{id:1}]}]}};
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const post=path=>fetch(origin+'/'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:'{}'});
  const first=await (await post('verify')).json();
  assert.equal(first.mode,'v2');
  fail=true;
  const result=await post('verify');
  assert.equal(result.status,502);
  assert.deepEqual(await result.json(),{reason:'service'});
  assert.deepEqual(await (await post('connection')).json(),first);
  for(const path of ['test','forget'])assert.equal((await post(path)).status,404);
});
