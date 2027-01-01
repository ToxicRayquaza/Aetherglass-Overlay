'use strict';
// V2 returns encounter-specific lists. Dates are absolute fight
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
    const at=timestamp(row.startTime);
    const value=row.rDPS??row.amount;
    // Missing history can conceal a higher best. Never treat it as zero.
    if(!at || !Number.isFinite(value) || value<0) return {unavailable:true};
    const exact=code && (row.report?.code)===code &&
      Number(row.report?.fightID)===fight;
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
// A placement or a previous best cannot identify the pull ACT just recorded.
function findUpload(rows,{start,seconds}) {
  const matches=rows.filter(row=>{
    if(row.hidden || row.private || row.estimated || row.invalid || row.deleted ||
       row.kill===false || row.isKill===false || row.wipe) return false;
    const at=timestamp(row.startTime);
    const duration=Number(row.duration)/1000;
    return at && duration>0 && Math.abs(at-start)<=15000 &&
      Math.abs(duration-seconds)<=10 && Math.abs(at+duration*1000-start-seconds*1000)<=15000;
  });
  if(matches.length!==1) return {match:null,ambiguous:matches.length>1};
  const row=matches[0],code=row.report?.code,fight=Number(row.report?.fightID);
  if(typeof code!=='string'||!/^[A-Za-z0-9]{8,32}$/.test(code)||!Number.isSafeInteger(fight)||fight<1)
    return {match:null};
  return {match:{code,fight}};
}
module.exports={compareHistory,findUpload};
