const {test}=require('node:test');
const assert=require('node:assert/strict');
const {normalize,ranking,adjustedRates}=require('../src/model');
const {parseV2}=require('../fflogs');
test('buff credits follow FFLogs definitions without treating ACT active DPS as aDPS',()=>{
  assert.deepEqual(adjustedRates({dps:1800},1000),{rdps:null,ndps:null,adps:null});
  assert.deepEqual(adjustedRates({buffDPS:{received:120,given:200,singleTarget:35}},1000),
    {rdps:1080,ndps:880,adps:965});
  assert.deepEqual(adjustedRates({buffDPS:{received:0}},1000),
    {rdps:null,ndps:1000,adps:null});
  assert.deepEqual(adjustedRates({rDPS:'0',ndps:'1,234',ADPS:950},null),
    {rdps:0,ndps:1234,adps:950});
  assert.deepEqual(adjustedRates({rDPS:'98%',nDPS:-1,aDPS:'---'},1000),
    {rdps:null,ndps:null,adps:null});
});
test('independent ordering, group totals, bars and measured zeroes',()=>{
  const f=normalize({Encounter:{DURATION:10},Combatant:{
    A:{encdps:1200,rDPS:850,nDPS:850,aDPS:1000},
    B:{encdps:1100,rDPS:1450,nDPS:950,aDPS:950},
    C:{encdps:0,rDPS:0,nDPS:0}
  }});
  for(const [metric,first,value] of [['dps','A',2300],['rdps','B',2300],['ndps','B',1800],['adps','A',null]]) {
    const rank=ranking(f,metric);
    assert.equal(rank.value,value);
    assert.equal(rank.rows[0].key,first);
    assert.equal(rank.rows[0].width,100);
    assert.equal(rank.rows[2].width,0);
    if(value==null) assert.equal(rank.rows[0].share,null);
    else assert.equal(rank.rows[2].share,0);
  }
});
const vars={name:'Local Player',slug:'odin',region:'EU',spec:'Sage',boss:78,zone:44,difficulty:101};
const report={code:'AbcdEFgH12345678',fight:8,seconds:120};
test('V2 checks report, world and difficulty independently of public placement',async()=>{
  const kill={spec:'Sage',report:{code:report.code,fightID:8},duration:120500,amount:8765,rank:72};
  const c={id:23,name:vars.name,server:{slug:'odin'},hidden:false,
    encounterRankings:{difficulty:101,metric:'ndps',ranks:[kill]}};
  const query=async q=>{
    assert.match(q,/metric:ndps/);
    return {characterData:{character:c}};
  };
  assert.equal(await parseV2(query,vars,'ndps',report),8765);
  assert.equal(await parseV2(query,vars,'ndps',{...report,fight:7}),null);
  assert.equal(await parseV2(query,{...vars,slug:'lich'},'ndps',report),null);
  assert.equal(await parseV2(query,{...vars,difficulty:100},'ndps',report),null);
  delete kill.amount;
  assert.equal(await parseV2(query,vars,'ndps',report),null);
});

test('automatic upload discovery rejects stale, private and ambiguous records',()=>{
  const {findUpload}=require('../personal');
  const pull={start:Date.now(),seconds:120};
  const row={startTime:pull.start,duration:120000,report:{code:report.code,fightID:8}};
  const match={code:report.code,fight:8};
  assert.deepEqual(findUpload([row],pull).match,match);
  assert.equal(findUpload([{...row,report:null,rank:8}],pull).match,null);
  for(const patch of [{private:true},{hidden:true},{wipe:true},{estimated:true},{duration:1},
    {startTime:pull.start-180000},{report:null},{kill:false}])
    assert.equal(findUpload([{...row,...patch}],pull).match,null);
  assert.equal(findUpload([row,row],pull).ambiguous,true);
});
