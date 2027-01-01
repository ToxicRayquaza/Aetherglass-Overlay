const {test}=require('node:test');
const assert=require('node:assert/strict');
const {once}=require('node:events');
const {companion}=require('../fflogs');
const {rest}=require('../v1');
const zones=[{id:44,name:'Asphodelos',encounters:[{id:78,name:'Erichthonios'}]}];
const vars={name:"Test O'neil",slug:'odin',spec:'WhiteMage',region:'EU',boss:78,difficulty:101};
const row={characterName:vars.name,server:'Odin',spec:'White Mage',encounterID:78,
  difficulty:101,rank:57,outOf:901,percentile:94};
async function serve(t,request,query) {
  const server=companion(query,request).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>server.close());
  const base='http://127.0.0.1:'+server.address().port;
  return (route,body={},origin=base)=>fetch(base+'/'+route,{method:'POST',
    headers:{origin,'Content-Type':'application/json'},body:JSON.stringify(body)});
}
test('V1 verifies the key with a fresh catalog, filters rankings and clears the cache on change',async t=>{
  const calls=[];
  const post=await serve(t,async(address,init)=>{
    assert.equal(init.redirect,'error');
    assert.equal(init.method,'GET');
    const url=new URL(address);
    assert.equal(url.origin,'https://www.fflogs.com');
    const key=url.searchParams.get('api_key');
    calls.push(key);
    if(url.pathname==='/v1/zones'){
      if(key==='broken') return Response.json({error:key},{status:401});
      return Response.json(zones);
    }
    assert.equal(decodeURIComponent(url.pathname),"/v1/rankings/character/Test O'neil/odin/EU");
    assert.deepEqual(Object.fromEntries(url.searchParams),{zone:'44',encounter:'78',
      metric:'rdps',timeframe:'today',api_key:key});
    return Response.json([{...row,spec:'Sage',rank:1},{...row,difficulty:100,rank:3},
      {...row,rank:key==='replacement'?7:57}]);
  });
  assert.equal((await post('test',{key:'foreign'},'https://example.com')).status,403);
  assert.equal((await post('test',{key:'bad value'})).status,400);
  assert.equal((await post('test')).status,400);
  const key='sample+value&123';
  const first=await (await post('test',{key})).json();
  assert.deepEqual(Object.keys(first).sort(),['mode','version']);
  assert.equal(first.mode,'v1');
  const rank=async()=> (await post('rank',{name:vars.name,job:'WHM',world:66,boss:78,difficulty:101})).json();
  assert.equal((await (await post('catalog')).json())[0].encounters[0].id,78);
  assert.deepEqual(await rank(),{rank:57,percentile:94});
  assert.deepEqual(await rank(),{rank:57,percentile:94});
  assert.deepEqual(await (await post('test',{key:'broken'})).json(),{reason:'denied'});
  assert.deepEqual(await (await post('connection')).json(),first);
  assert.equal((await post('test')).status,200);
  assert.deepEqual(calls,[key,key,'broken',key]);
  await post('test',{key:'replacement'});
  assert.deepEqual(await rank(),{rank:7,percentile:94});
  assert.equal((await (await post('forget')).json()).mode,'none');
  assert.equal((await post('rank')).status,409);
  assert.equal((await post('test')).status,400);
});
test('V1 rejects mismatches, estimates, percentiles and ambiguous results',async()=>{
  let rows;
  const client=rest('example',async url=>Response.json(url.includes('/zones')?zones:rows));
  await client.test();
  for(const patch of [{characterName:'Other Player'},{server:'Lich'},{serverRegion:'NA'},
    {encounterID:79},{difficulty:100},{metric:'dps'},{hidden:true},{estimated:true},
    {spec:'Sage'},{rank:0},{rank:undefined},{rank:1.5},{rank:1000}]) {
    rows=[{...row,...patch}];
    assert.equal(await client.rank(vars),null);
  }
  rows=[row,row];
  assert.equal(await client.rank(vars),null);
  rows=[row];
  assert.equal(await client.rank({...vars,zone:43}),null);
  assert.equal(await client.rank(vars),57);
});
test('V1 accepts an ID-based spec only through matching class metadata',async()=>{
  const client=rest('example',async url=>Response.json(url.includes('/zones')?zones:
    url.includes('/classes')?[{id:1,specs:[{id:7,name:'WhiteMage'}]}]:[{...row,class:1,spec:7}]));
  await client.test();
  assert.equal(await client.rank(vars),57);
});
test('connection failures have safe messages and leave V2 active',async t=>{
  const post=await serve(t,async url=>{
    const key=new URL(url).searchParams.get('api_key');
    if(key==='network') throw Error('private request '+url);
    if(key==='catalog') return Response.json([]);
    if(key==='limited') return new Response(url,{status:429});
    if(key==='service') return new Response(url,{status:200});
    return Response.json(zones);
  },async()=>({worldData:{zones}}));
  for(const reason of ['network','catalog','limited','service']) {
    const response=await post('test',{key:reason});
    assert.equal(response.status,502);
    assert.deepEqual(await response.json(),{reason});
    assert.equal((await (await post('connection')).json()).mode,'v2');
  }
  assert.equal((await (await post('test',{key:'ok'})).json()).mode,'v1');
  assert.equal((await (await post('forget')).json()).mode,'v2');
  assert.deepEqual(await (await post('catalog')).json(),zones);
});

test('fresh connection checks preserve V2, V1 and cached encounter links',async t=>{
  let v1=0,v2=0,down=false;
  const post=await serve(t,async()=>{v1++;return Response.json(zones)},async()=>{
    v2++;
    if(down)throw Error('Do not return this error');
    return {worldData:{zones}};
  });
  const state=async()=> (await post('connection')).json();
  const original=await state();
  assert.equal((await post('verify',{},'https://example.org')).status,403);
  for(let i=0;i<2;i++)assert.deepEqual(await (await post('verify')).json(),original);
  assert.equal(v2,2);
  down=true;
  assert.deepEqual(await (await post('verify')).json(),{reason:'service'});
  assert.deepEqual(await state(),original);
  const first=await (await post('test',{key:'mock'})).json();
  assert.equal(first.mode,'v1');
  assert.deepEqual(await (await post('verify')).json(),first);
  assert.equal(v1,2);
  assert.equal(v2,3);
});
test('a listening helper with no credentials cannot verify FFLogs',async t=>{
  const post=await serve(t,async()=>{throw Error('unexpected request')});
  assert.equal((await post('verify')).status,409);
  const empty=await serve(t,null,async()=>({worldData:{zones:[]}}));
  assert.deepEqual(await (await empty('verify')).json(),{reason:'catalog'});
});
