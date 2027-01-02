document.body.classList.add('demo');
// Fictional placements for the offline preview only.
function demoPlace(fight,p) {
  const places=fight.title===boss ? [146,12,null,1927,73,510,8,254] : [39,null,384,127,1090,17,225,81];
  const extra=allianceParty.findIndex(([name])=>name===p.name);
  if(extra>=0) {
    const rank=[43,261,903,114,51,729,18,2453,65,172,868,351,274,null,93,367][extra];
    return {rank,percentile:rank?Math.max(1,100-rank/22):null};
  }
  const i=party.findIndex(([name])=>name===p.name),rank=places[i]??null;
  const scores=fight.title===boss?[86.4,99.2,null,19,96.1,38,100,67]:[97,null,71,85,22,99,48,91];
  return {rank,percentile:rank?scores[i]:null};
}
const party=[
  ['Lyra Voss','DRG',36490,0,2590,34,'Stardiver'],
  ['Kaito Ren','SAM',35120,0,2030,38,'Midare Setsugekka'],
  ['Mira Vale','PCT',32950,0,2070,31,'Star Prism'],
  ['Tavi Lune','DNC',29620,460,2240,29,'Technical Finish'],
  ['Rei Aster','GNB',22850,1850,7680,28,'Double Down'],
  ['Arden Frost','PLD',21200,2010,6160,25,'Blade of Honor'],
  ['Eira Sol','SGE',16310,15830,1960,27,'Pneuma'],
  ['Nora Wren','WHM',14720,13490,1850,23,'Afflatus Misery']
];
const allianceParty=[
  ['Sela Wynn','VPR',34620],['Ori Dawn','RDM',30880],['Juno Ash','MCH',30120],
  ['Nox Arden','DRK',21610,530],['Sora Rue','AST',13950,14980],
  ['Lumi Frost','SCH',14820,12110],['Nami Star','BRD',27650],['Vivi Vale','BLM',33980],
  ['Tala Skye','MNK',32700],['Rin Sol','NIN',32670],['Ciel Dawn','SMN',31710],
  ['Finn Yew','WAR',22080,1870],['May Reed','WHM',16130,13900],
  ['Pia Moss','SGE',15950,13500],['Haru Tide','RPR',33300],['Emi Briar','DNC',28360]
];
const companions=[['Duty Ally','NPC',8030],['Biscuit','CHO',3800]];
const boss='The Minstrel’s Echo';
const length=265;
function sample(title,t,end,active=true) {
  let total=0, healed=0;
  const Combatant={};
  const choice=$('demoRoster').value;
  const members=choice==="1"?[party[1]]:parseInt(choice,10)<8?party.slice(0,parseInt(choice,10)):party.concat(allianceParty.slice(0,parseInt(choice,10)-8),choice.endsWith('+')?companions:[]);
  if(choice==='8lb') members.push(['Limit Break','LB',7210]);
  members.forEach(([name,Job,base,hps=0,taken=2020,crit=28,ability='Burst'],i)=>{
    const wave=1+(.044*Math.sin(t/6+i*2.5)+.016*Math.cos(t/10-i))*Math.min(1,102/t);
    const rate=Math.round(base*wave);
    const actualHps=hps?Math.round(hps*(1+.055*Math.cos(t/10+i)*Math.min(1,150/t))):0;
    total+=rate;
    healed+=actualHps;
    // Simulated attribution in DPS units. The party gives exactly what it receives.
    const buffDPS=i>=party.length?{received:0,given:0,singleTarget:0}:{received:[2200,4100,2100,1500,1100,950,850,700][i],
      given:[3450,0,2350,7700,0,0,0,0][i],singleTarget:[0,2700,0,0,0,0,0,0][i]};
    Combatant[name]={name,Job,buffDPS,damage:String(rate*t),encdps:String(rate),dps:String(Math.round(rate*1.052)),
      healed:String(actualHps*t),enchps:String(actualHps),damagetaken:String(taken*t),
      isDead:i===3 && t>88 && t<135,
      deaths:i===3&&t>88?'1':'0',hits:String(Math.round(t*.82)),
      'crithit%':crit+'%',DirectHitPct:(23-(i%8)*2)+'%',OverHealPct:hps?(8+i*2)+'%':'—',
      maxhit:ability+' · '+integer(Math.round(base*5.8))};
  });
  // Leave one player's HPS unavailable alongside two measured zeroes.
  if(title===boss && Combatant['Mira Vale']) {
    delete Combatant['Mira Vale'].enchps;
    delete Combatant['Mira Vale'].healed;
  }
  receive({type:'EnmityTargetData',Target:{Type:2,Name:title,MaxHP:55000000,CurrentHP:Math.round(55000000*(1-t/end))}});
  receive({type:'CombatData',isActive:String(active),
    Encounter:{title,DURATION:String(t),encdps:String(total),enchps:String(healed)},Combatant});
}
receive({type:'ChangePrimaryPlayer',charName:'Kaito Ren'});
sample('Cloud of Darkness',176,245,false);
sample('The Minstrel’s Echo',1,length);
let tick=124;
for(let t=tick-35;t<=tick;t++) sample(boss,t,length);
function pauseButton(){
  $('pause').hidden=false;
  $('pause').replaceChildren(icon(paused?'play':'pause'));
  $('pause').title=paused?'Resume demo':'Pause demo';
  $('pause').setAttribute('aria-label',$('pause').title);
}
pauseButton();
$('demoRoster').onchange=()=>sample(boss,tick,length);
$('pause').onclick=()=>{paused=!paused;pauseButton();connectionStatus()};
$('finishDemo').onclick=()=>{
  if(pinned) return;
  tick=length;
  sample(boss,tick,length,false);
  paused=true;
  pauseButton();
  connectionStatus();
};
setInterval(()=>{
  if(paused || (tick>=length && !$('celebration').hidden))return;
  if(tick>=length) tick=0;
  tick++;
  sample(boss,tick,length,tick<length);
},1000);
