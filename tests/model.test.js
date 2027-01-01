const {test}=require('node:test');
const assert=require('node:assert/strict');
const {number,seconds,normalize,ranking,session,enemy,timeText,short}=require('../src/model.js');
const event=(t,active='true')=>({Encounter:{DURATION:String(t),title:'Trial'},
  Combatant:{YOU:{Job:'pld',damage:1000,healed:2000,damagetaken:'1,200'},
    Other:{name:'Other',Job:'RPR',damage:3000,encdps:300,damagetaken:'75'}},isActive:active});
test('ACT strings, numeric fallbacks and time',()=>{
  assert.equal(number('1,205.70'),1205.7);
  assert.equal(number('1.205,70'),1205.7);
  assert.equal(number('23 456,8'),23456.8);
  for(const v of ['---','NaN',null,'∞','Infinity',undefined]) assert.equal(number(v),0);
  assert.equal(seconds('1:20:45'),4845);
  assert.equal(timeText(4845),'80:45');
  assert.equal(short(3600150),'3.60M');
});
test('encounter rates, metric totals, shares and sorting',()=>{
  const f=normalize(event(10));
  const d=ranking(f,'dps'), h=ranking(f,'hps'), t=ranking(f,'taken');
  assert.equal(d.value,400);
  assert.equal(d.rows[0].name,'Other');
  assert.equal(d.rows[0].share,75);
  assert.equal(d.rows[1].job,'PLD');
  assert.equal(d.rows[0].width,100);
  assert.equal(h.value,200);
  assert.equal(h.rows[0].name,'YOU');
  assert.equal(t.value,1275);
  assert.equal(t.rows[0].taken,1200);
});
test('missing, empty, and alternate exports',()=>{
  const f=normalize({Encounter:{duration:'01:03',ENCDPS:'300'},Combatant:{A:{ENCDPS:'250',ENCHPS:'50'},B:{}}});
  assert.equal(f.rows[0].damage,15750);
  assert.equal(f.rows[0].hps,50);
  assert.equal(ranking(f,'dps').value,300);
  assert.equal(ranking(f,'taken').rows[0].share,0);
  assert.equal(normalize({}).rows.length,0);
});
test('target HP follows monsters only and clamps overheal',()=>{
  assert.equal(enemy(null),null);
  assert.equal(enemy({Type:1,MaxHP:100}),null);
  assert.equal(enemy({Type:2,MaxHP:0}),null);
  assert.deepEqual(enemy({Type:2,Name:'Test',MaxHP:50,CurrentHP:52}),{name:'Test',max:50,hp:50});
});
test('end frames are deduplicated, previous pull is stable, duration resets split fights',()=>{
  const s=session();
  s.push(event(10));
  s.push(event(11,false));
  s.push(event(11,'false'));
  assert.equal(s.history.length,1);
  const prior=s.history[0];
  s.push(event(15,true));
  s.push(event(1,true));
  assert.equal(s.history.length,2);
  assert.equal(s.history[0].duration,15);
  assert.equal(prior.duration,11);
  assert.equal(prior.series.get('YOU').length,2);
  s.push({isActive:false});
  assert.equal(s.history.length,3);
});
test('sample and pull history limits',()=>{
  const s=session();
  for(let t=1;t<=105;t++)s.push(event(t));
  assert.equal(s.current.series.get('Other').length,90);
  for(let i=0;i<25;i++){s.push(event(1));s.push(event(2,'false'))}
  assert.equal(s.history.length,20);
});

test('ACT sorts independently without assigning leaderboard ranks',()=>{
  const f=normalize({Encounter:{DURATION:10}, Combatant:{
    A:{Job:'SGE',encdps:'---',enchps:'50',damagetaken:0},
    B:{encdps:0,healed:'0'},
    C:{damage:'500',damagetaken:'12'},
    D:{encdps:'NaN',ENCDPS:'50',enchps:'',ENCHPS:0},
    E:{encdps:'20',damagetaken:'N/A'}
  }});
  const order=metric=>ranking(f,metric).rows.map(p=>p.key).join('');
  assert.equal(order('dps'),'CDEBA');
  assert.equal(order('hps'),'ABDCE');
  assert.equal(order('taken'),'CABDE');
  assert(!ranking(f,'dps').rows.some(p=>'rank' in p));
  assert.equal(ranking(f,'dps').rows.at(-1).width,0);
  assert.equal(ranking(f,'dps').value,120);
});
test('unknown rates require a valid total and positive duration, even on repeat pulls',()=>{
  const s=session();
  s.push(event(10,false));
  s.push({isActive:true,Combatant:{YOU:{damage:200},Other:{encdps:'',enchps:'Infinity'}}});
  assert.deepEqual(ranking(s.current,'dps').rows.map(p=>p.dps),[null,null]);
  assert.equal(ranking(s.current,'hps').rows[0].hps,null);
  assert.equal(ranking(s.history[0],'dps').rows[1].dps,100);
  s.push({isActive:true,Encounter:{DURATION:2},Combatant:{YOU:{damage:200}}});
  assert.equal(ranking(s.current,'dps').rows[0].dps,100);
  assert.deepEqual(s.current.series.get('YOU'),[100]);
});
