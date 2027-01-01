const {setupUpdates,syncUpdates,updateNotice}=(()=>{
// Public metadata only. Never follow an API-provided URL or render release HTML.
const installedTag='v1.4.4-beta';
const releasesHome='https://github.com/ToxicRayquaza/Aetherglass-Overlay/releases';
const releasesAPI='https://api.github.com/repos/ToxicRayquaza/Aetherglass-Overlay/releases?per_page=100';
const updatePeriod=6*3600000;
function releaseNumber(tag){
  if(typeof tag!=='string'||!/^v(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})\.(0|[1-9]\d{0,5})(-beta)?$/.test(tag))return null;
  return [...tag.slice(1).split('-')[0].split('.').map(Number),Number(!tag.endsWith('-beta'))];
}
function newerTag(a,b){
  const x=releaseNumber(a),y=releaseNumber(b);
  if(!x||!y)return false;
  const i=x.findIndex((v,i)=>v!==y[i]);
  return i>=0 && x[i]>y[i];
}
function releaseCandidate(items,track){
  if(!Array.isArray(items))throw Error('Invalid catalog');
  let best=installedTag;
  for(const item of items){
    if(item?.draft!==false || !releaseNumber(item.tag_name))continue;
    if(item.prerelease!==item.tag_name.endsWith('-beta') || (track==='stable' && item.prerelease))continue;
    if(newerTag(item.tag_name,best))best=item.tag_name;
  }
  return best===installedTag?'':best;
}
let candidate='',updateMode='',checking=null,nextCheck=0,skipTag='',laterUntil=0;
function saveDismissal(){
  try{localStorage.setItem(storageKey+'-updates',JSON.stringify({skipTag,laterUntil}))}catch{}
}
let installing=false,done=false;
function updateNotice(){
  $('installUpdate').hidden=!candidate || location.origin!=='http://127.0.0.1:17362' || done;
  $('installUpdate').disabled=installing || !!checking || !!data.current?.active;
  $('installUpdate').textContent=installing?'Installing…':data.current?.active?'Wait for combat to end':'Install '+candidate;
  $('updateNotice').hidden=!candidate || candidate===skipTag || Date.now()<laterUntil ||
    !!data.current?.active || !!panel || !!pinned || folded || !$('celebration').hidden;
}
async function checkReleases(){
  if(checking||DEMO||installing||done)return;
  const controller=new AbortController();
  checking=controller;
  const timer=setTimeout(()=>controller.abort(),10000);
  $('checkNow').disabled=true;
  $('checkResult').textContent='Checking GitHub…';
  nextCheck=Date.now()+updatePeriod;
  try{
    const response=await fetch(releasesAPI,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal:controller.signal});
    if(!response.ok)throw Error();
    const items=await response.json();
    if(controller.signal.aborted)return;
    candidate=releaseCandidate(items,opts.releaseTrack);
    $('releaseLink').href=releasesHome+(candidate?'/tag/'+candidate:'');
    $('newVersion').textContent='Update · '+candidate;
    $('checkResult').textContent=candidate?'Available · '+candidate:'No newer matching release found.';
    updateNotice();
  }catch{
    if(checking===controller)$('checkResult').textContent='Check unavailable. Try again later or open GitHub.';
  }finally{
    clearTimeout(timer);
    if(checking===controller){checking=null;$('checkNow').disabled=false}
  }
}
function syncUpdates(){
  const mode=opts.releaseTrack+opts.autoUpdates;
  if(updateMode===mode||done)return;
  updateMode=mode;
  checking?.abort();
  checking=null;
  candidate='';
  $('releaseLink').href=releasesHome;
  $('checkNow').disabled=DEMO;
  $('autoUpdates').disabled=DEMO;
  $('checkResult').textContent=DEMO?'Offline demo · checks disabled.':'Ready to check.';
  nextCheck=Date.now()+5000;
  updateNotice();
}
function setupUpdates(){
  $('installed').textContent='Aetherglass 1.44 Beta · '+installedTag;
  try{
    const state=JSON.parse(localStorage.getItem(storageKey+'-updates'));
    if(releaseNumber(state?.skipTag))skipTag=state.skipTag;
    if(Number.isFinite(state?.laterUntil))laterUntil=state.laterUntil;
  }catch{}
  $('installInfo').textContent=DEMO?'':location.origin==='http://127.0.0.1:17362'
    ?'Install downloads the meter and helper from GitHub, backs up current files and keeps settings. Restart the helper and reload both overlays afterward.'
    :'For file overlays, run Update.cmd in your meter folder with Node.js 22+. Confirm the version and reload both overlays. Keep the same URL for saved settings.';
  $('installUpdate').onclick=async()=>{
    if(!candidate||installing||done||checking||data.current?.active||DEMO||location.origin!=='http://127.0.0.1:17362')return;
    const tag=candidate;
    installing=true;
    $('checkNow').disabled=true;
    $('installStatus').textContent='Downloading and verifying '+tag+'…';
    updateNotice();
    try{
      const response=await fetch('/install-update',{method:'POST',credentials:'omit',redirect:'error',
        headers:{'Content-Type':'application/json','X-Aetherglass':'install'},body:JSON.stringify({tag})});
      const result=await response.json();
      if(!response.ok||result.installed!==tag)throw Error();
      done=true;
      candidate='';
      $('checkResult').textContent='Installed '+tag+'. Settings retained.';
      $('installStatus').textContent='Restart the helper and reload both overlays when ready. Backup: '+result.backup;
    }catch{
      $('installStatus').textContent='Installation unconfirmed. Check the installed version and backup before retrying. The GitHub ZIP is available for recovery.';
    }finally{
      installing=false;
      $('checkNow').disabled=done;
      updateNotice();
    }
  };
  $('showUpdate').onclick=()=>{openPanel('settings');selectTab($('updateTab'))};
  $('skipUpdate').onclick=()=>{skipTag=candidate;saveDismissal();updateNotice()};
  $('laterUpdate').onclick=()=>{laterUntil=Date.now()+86400000;saveDismissal();updateNotice()};
  $('restoreNotice').onclick=()=>{skipTag='';laterUntil=0;saveDismissal();$('checkResult').textContent='Notifications restored.'};
  $('checkNow').onclick=checkReleases;
  $('copyRelease').onclick=async()=>{
    const link=$('releaseLink').href;
    try{await navigator.clipboard.writeText(link);$('checkResult').textContent='Link copied.'}
    catch{$('checkResult').textContent=link}
  };
  if(!DEMO)setInterval(()=>{
    if(!data.current?.active && opts.autoUpdates && Date.now()>=nextCheck)checkReleases();
    updateNotice();
  },5000);
}
if(typeof module!=='undefined')module.exports={installedTag,releaseNumber,newerTag,releaseCandidate};

return {setupUpdates,syncUpdates,updateNotice};
})();
