'use strict';
// Both public APIs return encounter-specific lists. Dates are absolute fight
// starts, never report start times, upload times or leaderboard positions.
function timestamp(value) {
  const n=Number(value);
  if(n>=1e9 && n<1e10) return n*1000;
  return n>=1e12 && n<1e13?n:null;
}
function compareHistory(rows,{start,seconds,code,fight}) {
  const tolerance=15000;
  const matches=[];
  let previous=null;
  for(const row of rows) {
    if(row.hidden || row.private || row.estimated || row.invalid || row.deleted ||
       row.kill===false || row.isKill===false || row.wipe) continue;
    const at=timestamp(row.startTime??row.start_time??row.start);
    const value=row.rDPS??row.amount??row.total;
    // Missing history can conceal a higher best. Never treat it as zero.
    if(!at || !Number.isFinite(value) || value<0) return {unavailable:true};
    const exact=code && (row.reportID??row.report?.code)===code &&
      Number(row.fightID??row.report?.fightID)===fight;
    const near=Math.abs(at-start)<=tolerance;
    if(exact && !near) return {unavailable:true};
    if(near) {
      const duration=Number(row.duration)/1000;
      if((!code || exact) && ((duration>0 && Math.abs(duration-seconds)<=10) ||
          (exact && row.duration==null))) matches.push(value);
      else if(!code) return {unavailable:true};
    } else if(at<start && (previous===null || value>previous)) previous=value;
  }
  if(matches.length>1 || (code && matches.length!==1)) return {unavailable:true};
  return {previous,current:matches[0]??null};
}
module.exports={compareHistory};
