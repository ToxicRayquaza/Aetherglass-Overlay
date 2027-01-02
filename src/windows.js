// Shared renderer. This part also runs by itself in Records.html.
function recordDisplay(doc) {
  const get=id=>doc.getElementById(id);
  const box=get('recordWindow');
  const win=doc.defaultView;
  let frame,timer;
  function hide(){
    win.cancelAnimationFrame(frame);
    win.clearTimeout(timer);
    box.hidden=true;
  }
  function show({previous,current,label,motion,cardMs=6200,countMs=1150,guide=false,style,border,clear}) {
    hide();
    const minimal=!guide && style==='commendation';
    const transparent=minimal || (!guide && clear===true);
    box.classList.toggle('commendation',minimal);
    box.classList.toggle('transparent',transparent);
    box.classList.toggle('frameless',minimal || (!guide && border===false));
    if(doc.body.classList.contains('detached')) doc.body.classList.toggle('transparent',transparent);
    box.classList.toggle('still',!motion);
    box.classList.toggle('guide',guide);
    box.hidden=false;
    get('recordTitle').textContent=guide?'Record window':'New personal best!';
    get('recordFight').textContent=label;
    for(const id of ['recordScore','recordResult','dismissRecord']) get(id).hidden=guide;
    if(guide) return;
    const gain=previous===0?null:(current-previous)/previous*100;
    const text=gain===null?'+'+current.toLocaleString('en-US')+' rDPS':
      gain<.01?'<0.01% higher':'+'+gain.toFixed(2)+'%';
    const format=n=>n.toLocaleString('en-US',{maximumFractionDigits:current-previous<.01?6:2});
    get('recordOld').textContent='Previous best  '+format(previous);
    get('recordGain').textContent=text;
    get('recordResult').setAttribute('aria-label','New personal best! '+format(current)+' rDPS, up from '+format(previous)+', '+text);
    get('recordValue').textContent=format(motion?previous:current);
    if(motion) {
      const began=win.performance.now();
      function count(now) {
        const t=Math.min(1,Math.max(0,(now-began-180)/Math.max(250,Math.min(2500,countMs))));
        get('recordValue').textContent=format(t===1?current:previous+(current-previous)*(1-(1-t)**3));
        if(t<1) frame=win.requestAnimationFrame(count);
      }
      frame=win.requestAnimationFrame(count);
    }
    timer=win.setTimeout(hide,Math.max(3000,Math.min(15000,cardMs)));
  }
  return {show,hide};
}
function receiveRecords() {
  document.body.classList.add('recipient');
  const display=recordDisplay(document);
  const channel=new BroadcastChannel('aetherglass-records-v1');
  let locked=false,active=false,timeout;
  const ready=()=>channel.postMessage({type:'ready'});
  function idle(){
    clearTimeout(timeout);
    active=false;
    if(locked) display.hide();
    else display.show({guide:true,label:'Drag to place, then lock this overlay in ACT.'});
  }
  document.addEventListener('onOverlayStateUpdate',event=>{
    locked=!!event.detail.isLocked;
    if(!active) idle();
  });
  function dismiss(){
    if(active) channel.postMessage({type:'dismiss'});
    idle();
  }
  document.getElementById('dismissRecord').onclick=dismiss;
  document.addEventListener('keydown',e=>{if(e.key==='Escape') dismiss()});
  channel.onmessage=({data})=>{
    if(data?.type==='ping') ready();
    if(data?.type==='hide') idle();
    if(data?.type!=='record'||!Number.isFinite(data.previous)||!Number.isFinite(data.current)||
        data.previous<0||data.current<=data.previous||typeof data.label!=='string') return;
    clearTimeout(timeout);
    active=true;
    display.show({...data,guide:false});
    timeout=setTimeout(idle,Math.max(3000,Math.min(15000,data.cardMs??6200))+50);
  };
  idle();
  ready();
  setInterval(ready,2000);
  window.addEventListener('pagehide',()=>channel.postMessage({type:'closed'}));
}

// Meter controls
function draggable(handle,box,key,blocked) {
  let point,drag;
  try {point=JSON.parse(localStorage.getItem(key))} catch {}
  if(box.id==='meter'&&point)box.classList.add('placed');
  function move(x,y) {
    const left=Math.min(Math.max(0,innerWidth-box.offsetWidth),Math.max(0,x));
    const top=Math.min(Math.max(0,innerHeight-box.offsetHeight),Math.max(0,y));
    Object.assign(box.style,{position:'fixed',margin:'0',left:left+'px',top:top+'px'});
  }
  function restore(){
    if(!box.classList.contains("sizing") && !box.hidden && Number.isFinite(point?.x)&&Number.isFinite(point?.y)) {
      move(point.x,point.y);
      return true;
    }
  }
  box.addEventListener('framePosition',e=>{
    point=e.detail;
    if(!point)for(const name of ['position','margin','left','top'])box.style.removeProperty(name);
    else restore();
    try{if(point)localStorage.setItem(key,JSON.stringify(point));else localStorage.removeItem(key)}catch{}
  });
  handle.addEventListener('pointerdown',e=>{
    if(e.button!==0 || e.target.closest('button') || blocked()) return;
    const r=box.getBoundingClientRect();
    drag={dx:e.clientX-r.left,dy:e.clientY-r.top};
    handle.setPointerCapture(e.pointerId);
    e.preventDefault();
  });
  handle.addEventListener('pointermove',e=>{
    if(!drag || !handle.hasPointerCapture(e.pointerId) || blocked()) return;
    if(box.id==='meter')box.classList.add('placed');
    point={x:e.clientX-drag.dx,y:e.clientY-drag.dy};
    restore();
  });
  handle.addEventListener('lostpointercapture',()=>{
    drag=null;
    if(point) try{localStorage.setItem(key,JSON.stringify(point))}catch{}
  });
  window.addEventListener('resize',restore);
  return {restore,move};
}
function windowControls(){
  const meter=$('meter'),lock=$('lock'),pass=$('pass');
  const native=()=>!!window.OverlayPluginApi&&!DEMO;
  const preview=DEMO||new URLSearchParams(location.search).has('OVERLAY_WS');
  const key=storageKey+'-locked';
  let locked=false,through=false,timeout,noteTimer;
  function note(message){
    clearTimeout(noteTimer);
    $('windowNote').textContent=message;
    $('windowNote').hidden=!message;
    if(message) noteTimer=setTimeout(()=>note(''),7500);
  }
  function paint(){
    lock.setAttribute('aria-pressed',locked);
    pass.setAttribute('aria-pressed',through);
    lock.replaceChildren(icon(locked?'lock':'unlock'));
    pass.replaceChildren(icon('pass'));
    lock.title=locked?'Unlock position':'Lock position';
    pass.title=through?'Restore clicks':'Click-through · Hold Ctrl+Shift to interact in ACT';
    meter.classList.toggle('fixed',locked);
    if(locked)meter.dispatchEvent(new Event('lockSizing'));
    meter.classList.toggle('passing',through&&!native());
    // Keep the escape control reachable in the browser preview.
    for(const n of meter.querySelectorAll(':scope > :not(footer), footer button:not(#pass)'))
      n.inert=through&&!native();
  }
  const fallback='Load AetherglassControls.cs in ACT after OverlayPlugin, or use OverlayPlugin’s window settings.';
  function command(action){
    const api=window.OverlayPluginApi;
    if(!api?.ready||!api.sendMessage) return note(fallback);
    clearTimeout(timeout);
    timeout=setTimeout(()=>note(fallback),1600);
    try {Promise.resolve(api.sendMessage('Aetherglass.Controls.v1',action)).catch(()=>note(fallback))}
    catch {note(fallback)}
  }
  window.aetherglassState=(lockState,passState)=>{
    clearTimeout(timeout);
    locked=!!lockState;
    through=!!passState;
    note(through?'Hold Ctrl+Shift and click the pointer again, or restore clicks in ACT.':'');
    paint();
  };
  document.addEventListener('onOverlayStateUpdate',e=>{
    if(typeof e.detail?.isLocked==='boolean') {locked=e.detail.isLocked;paint()}
  });
  lock.onclick=()=>{
    if(native()||!preview) return command(locked?'unlock':'lock');
    locked=!locked;
    try{localStorage.setItem(key,String(locked))}catch{}
    paint();
  };
  pass.onclick=()=>{
    if(native()||!preview) return command(through?'interact':'pass');
    through=!through;
    paint();
    note(through?'Browser preview · Click the pointer again to interact. Desktop click-through requires ACT.':'');
  };
  if(preview){
    document.body.classList.add('browserMeter');
    try{locked=localStorage.getItem(key)==='true'}catch{}
    const drag=draggable($('heading'),meter,storageKey+'-meter',()=>locked||through||native());
    new ResizeObserver(()=>drag.restore()).observe(meter);
  }
  paint();
}
function recordWindows(dismiss){
  const box=$('recordWindow'),meter=$('meter'),local=recordDisplay(document);
  const drag=draggable($('recordCard'),box,storageKey+'-record',()=>false);
  let receiver,seen=0,popup,remote,usingFallback=false;
  const connected=()=>seen && Date.now()-seen<6500;
  function opened(){
    try {return popup && !popup.closed && popup.document.body.classList.contains('detached')}
    catch {return false}
  }
  const act=()=>!DEMO && !!window.OverlayPluginApi;
  function help(){
    $('openWindow').hidden=act()||!!connected();
    $('windowHelp').textContent=connected()?'Records overlay connected. Unlock it in ACT to move it.':
      opened()?'Record window open. Drag its title bar to move it.':
      act()?'Add Records.html as a second MiniParse overlay using the same helper or folder. Drag it into place and lock it.':
      'Drag the separate window by its title bar. Keep it open for automatic records.';
  }
  if(!DEMO && typeof BroadcastChannel!=='undefined'){
    receiver=new BroadcastChannel('aetherglass-records-v1');
    receiver.onmessage=({data})=>{
      if(data?.type==='ready') seen=Date.now();
      if(data?.type==='closed') seen=0;
      if(data?.type==='dismiss') dismiss();
      help();
    };
    receiver.postMessage({type:'ping'});
  }
  function open(){
    if(act()||connected()) return;
    if(opened()) {popup.focus();return}
    const rect=meter.getBoundingClientRect();
    const left=window.screenX+(rect.right+390<innerWidth?rect.right+16:20);
    popup=window.open('','_blank','popup,width=370,height=240,left='+Math.round(left)+',top='+Math.round(window.screenY+80));
    if(!popup) {
      $('windowHelp').textContent='Allow pop-ups for the separate window. A draggable card is available on this page.';
      return;
    }
    const doc=popup.document;
    doc.title='Aetherglass · Personal best';
    doc.head.append(doc.importNode(document.querySelector('style'),true));
    doc.body.className='recipient detached';
    const copy=doc.importNode(box,true);
    copy.removeAttribute('style');
    doc.body.append(copy);
    doc.getElementById('dismissRecord').onclick=dismiss;
    doc.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
    remote=recordDisplay(doc);
    remote.show({guide:true,label:'Drag the title bar. Leave this window open.'});
    help();
  }
  function layout(){
    if(!usingFallback) return;
    meter.classList.remove('reserve');
    const rect=meter.getBoundingClientRect(),w=box.offsetWidth,h=box.offsetHeight;
    const gap=6;
    let x=(innerWidth-w)/2,y=rect.bottom+gap;
    if(rect.right+w+gap<=innerWidth){x=rect.right+gap;y=rect.top}
    else if(rect.left>=w+gap){x=rect.left-w-gap;y=rect.top}
    else if(rect.top>=h+gap){y=rect.top-h-gap}
    else if(y+h>innerHeight){
      meter.style.setProperty('--reserve',h+gap+'px');
      meter.classList.add('reserve');
      y=innerHeight-h;
    }
    if(drag.restore()){
      // A saved card location can become occupied after changing window size.
      const a=box.getBoundingClientRect(),b=meter.getBoundingClientRect();
      if(a.right<=b.left||a.left>=b.right||a.bottom<=b.top||a.top>=b.bottom) return;
    }
    drag.move(x,y);
  }
  function show(message){
    if(connected()) receiver.postMessage({...message,type:'record'});
    else if(opened()) remote.show(message);
    else {
      usingFallback=true;
      local.show(message);
      layout();
    }
  }
  function hide(){
    if(receiver && !$('celebration').hidden) receiver.postMessage({type:'hide'});
    if(opened()) remote.show({guide:true,label:'Waiting for the next personal best.'});
    local.hide();
    usingFallback=false;
    meter.classList.remove('reserve');
  }
  $('dismissRecord').onclick=dismiss;
  $('openWindow').onclick=open;
  window.addEventListener('resize',layout);
  window.addEventListener('pagehide',()=>{if(opened())popup.close()});
  help();
  setInterval(help,2500);
  return {show,hide,open};
}
