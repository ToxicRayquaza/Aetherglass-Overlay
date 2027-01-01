// Raid tools use displayed pull snapshots only. No FFLogs queries or additional storage.
function raidRole(p,ctx){
  if(classify(p,ctx)!=='player') return '';
  if(['MRD','GLA','PLD','GNB','WAR','DRK','1','3','19','21','32','37'].includes(p.job)) return 'Tank';
  if(['CNJ','AST','WHM','SGE','SCH','6','24','28','33','40'].includes(p.job)) return 'Healer';
  return combatJobs.has(p.job)||/^(2|4|5|7|20|22|23|25|26|27|29|30|31|34|35|36|38|39|41|42)$/.test(p.job)?'DPS':'';
}
function matchingRuns(fight){
  const key=personalKey(fight), me=fight.rows.find(p=>p.key===key);
  if(!me || !me.job || me.job==='—' || (!fight.context.identity && me.name==='YOU')) return [];
  return data.history.flatMap(run=>{
    if(run.title!==fight.title || (run.zone||run.context.zone)!==(fight.zone||fight.context.zone) || run.context.identity!==fight.context.identity ||
       personalKey(run)!==key) return [];
    const p=run.rows.find(row=>row.key===key);
    return p && p.job===me.job && String(p.world||'')===String(me.world||'')?[{run,p}]:[];
  });
}
function raidGraph(values){
  const graph=el('canvas');
  graph.width=168; graph.height=32;
  const pen=graph.getContext('2d');
  const lo=Math.min(...values), hi=Math.max(...values);
  graph.title='Raw DPS · '+integer(lo)+' – '+integer(hi);
  graph.setAttribute('aria-label',graph.title);
  pen.strokeStyle=getComputedStyle($('meter')).getPropertyValue('--ice').trim()||'#8ae3e3';
  pen.lineWidth=3; pen.lineJoin='round';
  values.forEach((v,i)=>pen.lineTo(2+164*i/(values.length-1),hi===lo?16:29-26*(v-lo)/(hi-lo)));
  pen.stroke();
  return graph;
}
function raidHud(fight,ranked){
  const hud=$('raidHud');
  hud.replaceChildren();
  hud.hidden=true;
  if(!fight || folded || panel) return;
  const me=ranked.rows.find(isSelf), rate=me?.dps, metric=opts.metric;
  const add=(label,value,tone='')=>{
    const cell=el('span',tone,label+' ');
    cell.append(typeof value==='string'?el('b','',value):value);
    hud.append(cell);
    return cell;
  };
  if(opts.myStat) add('Me · '+stats[metric].label,format(me?.[metric]));
  if(opts.myTrend){
    const values=fight.series.get(me?.key)||[];
    add('DPS',rate!=null && values.length>1?raidGraph(values):'N/A');
  }
  if(opts.myGoal){
    const ratio=rate/opts.goalRate;
    const cell=add('Goal '+short(opts.goalRate),rate==null?'N/A':(100*ratio).toFixed(1)+'%',ratio>=1?'good':'');
    cell.style.setProperty('--progress',(rate==null?0:Math.min(100,ratio*100))+'%');
    cell.classList.add('goal');
  }
  if(opts.myDelta){
    const runs=matchingRuns(fight);
    const index=fight.active?0:runs.findIndex(x=>x.run===fight)+1;
    const prev=fight.active||index>0?runs[index]?.p:null;
    const delta=rate!=null && prev?.dps>0?
      100*(rate-prev.dps)/prev.dps:null;
    add('vs last DPS',delta==null?'N/A':(delta>0?'+':'')+delta.toFixed(1)+'%',delta>0?'good':delta<0?'warn':'');
  }
  if(opts.leaderGap){
    const gap=me?.[metric]==null?null:ranked.rows[0][metric]-me[metric];
    add('Gap · '+stats[metric].label,gap===0?'Leading':integer(gap));
  }
  if(opts.burstClock && fight.active){
    const left=120-Math.floor(fight.duration)%120;
    add('2 min',left===120 && fight.duration>=120?'Now':timeText(left),left<=10 || left===120?'good':'');
  }
  if(opts.paceCheck && fight.active){
    const seconds=opts.enrage-fight.duration;
    const need=seconds>0 && liveTarget?liveTarget.hp/seconds:null;
    const group=displayedRanking(fight,'dps',opts.hideNpcs).value;
    add('Need DPS',!opts.enrage?'Set enrage':seconds<=0?'Time up':need==null?'N/A':short(Math.ceil(need)),
      need==null?'':group>=need?'good':'warn').title='Selected enemy HP ÷ time remaining. Group DPS can include adds.';
  }
  hud.hidden=!hud.childElementCount;
}
function raidHistory(root,fight){
  if(!fight) return;
  if(opts.sessionStats){
    const runs=matchingRuns(fight);
    const rates=runs.map(x=>x.p.dps).filter(v=>v!=null);
    const section=el('div','raidReview');
    section.append(el('strong','',fight.title+' · Completed on my job'),
      el('div','',runs.length+(runs.length===1?' pull':' pulls')+'  ·  '+timeText(runs.reduce((n,x)=>n+x.run.duration,0))+
      '  ·  Best DPS '+(rates.length?integer(Math.max(...rates)):'N/A')));
    root.append(section);
  }
  if(opts.deathLog){
    const section=el('div','raidReview');
    section.append(el('strong','','Deaths observed · '+fight.title+' · '+timeText(fight.duration)));
    const rows=displayedRanking(fight,'dps',opts.hideNpcs).rows;
    for(const loss of fight.losses){
      const p=rows.find(row=>row.key===loss.key);
      if(!p) continue;
      const line=el('div','',timeText(loss.time)+'   ·   '+(p.key===personalKey(fight)?'Me':opts.private?p.job:p.name));
      if(loss.count>1) line.append(' ×'+loss.count);
      section.append(line);
    }
    if(section.childElementCount===1) section.append(el('div','','No deaths reported'));
    root.append(section);
  }
}
