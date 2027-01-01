// Shared by the helper and the overlay. Never infer a percentile from place.
function parsePercent(...values) {
  for(let n of values) {
    if(typeof n==='string' && /^\d+(?:\.\d+)?$/.test(n)) n=Number(n);
    if(Number.isFinite(n) && n>=0 && n<=100) return n;
  }
  return null;
}
function parseColor(n) {
  n=parsePercent(n);
  if(n===null) return '';
  return n===100?'#e5cc80':n>=99?'#e268a8':n>=95?'#ff8000':
    n>=90?'#ce86ff':n>=75?'#b969ff':n>=50?'#409cff':n>=25?'#1eff00':'#a7a7a7';
}
if(typeof module!=='undefined' && module.exports) module.exports={parsePercent,parseColor};
