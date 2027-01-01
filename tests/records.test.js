const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {compareHistory}=require('../personal');
const {companion}=require('../fflogs');
const start=Date.now()-120000;
const request={start,seconds:120,name:'Local Player',world:'Odin',job:'SGE',zone:44,boss:78,difficulty:101};
const old={startTime:start-86000000,amount:15000,rank:1,percentile:100};
const now={startTime:start+500,duration:120012,amount:16500,report:{code:'abcdefgh12345678',fightID:3}};
const exact={...request,code:now.report.code,fight:now.report.fightID};
test('a new FFLogs best already in history stays out of its own baseline',()=>{
  const history=[now,{...old,amount:12000},old,{...old,amount:50000,startTime:start+86400000}];
  assert.deepEqual(compareHistory(history,request),{previous:15000,current:16500});
  assert.deepEqual(compareHistory(history,exact),{previous:15000,current:16500});
  assert.deepEqual(compareHistory([now],request),{previous:null,current:16500});
  assert.deepEqual(compareHistory([old],request),{previous:15000,current:null});
  assert.deepEqual(compareHistory([{...old,amount:0},now],request),{previous:0,current:16500});
});
test('missing scores, ambiguous fights and mismatched reports cannot produce a record',()=>{
  for(const history of [[old,now,now],[old,{...now,duration:80000}],[old,{...now,startTime:null}],
    [{...old,amount:undefined},now],[{...old,amount:-1},now]])
    assert.deepEqual(compareHistory(history,request),{unavailable:true});
  for(const patch of [{fight:5},{code:'otherreport'},{start:start+900000}])
    assert.deepEqual(compareHistory([old,now],{...exact,...patch}),{unavailable:true});
  for(const flag of [{private:true},{hidden:true},{estimated:true},{kill:false},{invalid:true}])
    assert.deepEqual(compareHistory([old,{...now,...flag}],request),{previous:15000,current:null});
});
async function local(t,server) {
  server.listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  return async(body=request,path='personal-best')=>fetch(origin+'/'+path,
    {method:'POST',body:JSON.stringify(body),headers:{origin,'content-type':'application/json'}});
}
test('V2 comparison uses matching public rDPS and never substitutes placement',async t=>{
  const post=await local(t,companion(async(q,v)=>{
    assert.match(q,/metric:rdps/);
    const ranks=[{spec:'Sage',amount:15000,startTime:old.startTime},
      {spec:'Bard',amount:90000,startTime:old.startTime},
      {spec:'Sage',rDPS:16500,startTime:start,duration:120000,report:{code:exact.code,fightID:3}}];
    return {characterData:{character:{id:2,name:'Local Player',server:{slug:'odin'},hidden:false,
      encounterRankings:{metric:'rdps',difficulty:101,ranks}}}};
  }));
  assert.deepEqual(await (await post(exact)).json(),{previous:15000,current:16500});
  for(const patch of [{name:'Other Player'},{world:'Lich'},{difficulty:100},{job:'DNC'}])
    assert.deepEqual(await (await post({...request,...patch})).json(),{previous:null,current:null});
});
