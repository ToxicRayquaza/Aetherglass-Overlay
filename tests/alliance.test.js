const {test}=require('node:test');
const assert=require('node:assert/strict');
const {normalize,displayedRanking,session}=require('../src/model');
const build=n=>Object.fromEntries(Array.from({length:n},(_,i)=>['Player '+i,{Job:'drg',encdps:String(100+i),damage:(100+i)*10}]));
const frame=n=>({Encounter:{DURATION:10,encdps:12000},Combatant:{...build(n),
  'Duty Ally':{Job:'PLD',Type:2,encdps:750},
  Biscuit:{Job:'CHO',encdps:0},
  'Eos (Player One)':{Job:'SCH',encdps:50},
  'Limit Break':{encdps:55},
  Unknown:{encdps:20}
}});
test('10 players stay in bars. 11 switch regardless of NPC filter or selected stat',()=>{
  for(const count of [8,10,11,24]){
    for(const hide of [false,true]){
      const fight=normalize(frame(count));
      const ranked=displayedRanking(fight,'hps',hide);
      assert.equal(ranked.playerCount,count);
      assert.equal(ranked.alliance,count>10);
      assert.equal(ranked.rows.length,count+(hide?1:5));
      assert.equal(fight.rows.length,count+5);
    }
  }
});
test('filtered results keep Limit Break and recompute group DPS and shares without changing the source',()=>{
  const fight=normalize(frame(10));
  const rank=displayedRanking(fight,'dps',true);
  assert.equal(rank.value,1100);
  assert.equal(rank.rows.at(-1).name,'Limit Break');
  assert.equal(rank.rows.at(-1).share,5);
  assert.equal(displayedRanking(fight,'dps').value,12000);
  assert.equal(displayedRanking(fight,'dps').rows[0].name,'Duty Ally');
});
test('party and actor evidence identify jobless players and NPCs with combat jobs',()=>{
  const fight=normalize({Combatant:{
    YOU:{},'Someone Else':{Job:'ROG'},'New Friend@Odin':{},'Companion':{Job:'GNB'},
    'Chocobo':{Job:'WAR'},'Buddy':{Job:'WHM',IsChocobo:true},
    'Named NPC':{Job:'PLD',ID:0x40001232},'Friendly Healer':{Job:'AST',isPlayer:'false'},
    'Trust Ally':{Job:'DNC',IsNPC:'1'},'Named Pet':{Job:'SMN',OwnerID:'10A456AA'},
    'Other Player':{actorId:'10FFAA11'},'Duplicate':{actorId:'10FFAA11'},
    'Jobless':{type:'PC'},'Another':{WorldID:63}
  }});
  fight.context={roster:[{name:'Absent Player',worldId:62},{name:'New Friend',id:'10203040'},
    {name:'Companion',id:'40001000',inParty:true}]};
  const ranked=displayedRanking(fight,'dps',true);
  assert.equal(ranked.playerCount,6);
  assert.deepEqual(ranked.rows.map(p=>p.name).sort(),
    ['YOU','Someone Else','New Friend@Odin','Other Player','Duplicate','Jobless','Another'].sort());
});
test('a roster by itself cannot trigger the grid and replays retain their own classifications',()=>{
  const s=session(),roster=Array.from({length:24},(_,i)=>({name:'Player '+i,inParty:true}));
  s.push({...frame(10),isActive:true},null,{roster});
  assert.equal(displayedRanking(s.current,'dps').alliance,false);
  s.push({...frame(11),isActive:false},null,{roster});
  s.push(frame(8),null,{roster:[]});
  assert.equal(displayedRanking(s.current,'dps').alliance,false);
  assert.equal(displayedRanking(s.history[0],'dps').alliance,true);
});
