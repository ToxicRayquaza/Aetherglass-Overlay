// Local implementation of OverlayPlugin's subscription protocol. No hosted script required.
const subscribe=JSON.stringify({call:'subscribe',events:['CombatData','ChangePrimaryPlayer','EnmityTargetData','PartyChanged','ChangeZone']});
function setLink(state,message) {
  link=state;
  hint=message;
  render();
}
function attach() {
  const api=window.OverlayPluginApi;
  if(!api?.ready) {setTimeout(attach,300);return}
  window.__OverlayCallback=receive;
  document.body.classList.remove('browserMeter');
  try {
    api.callHandler(subscribe,()=>{});
    if(api.sendMessage){
      try{Promise.resolve(api.sendMessage('Aetherglass.Controls.v1','corners')).catch(()=>{})}catch{}
    }
    if((pagesMode||location.origin==='http://127.0.0.1:17362') && api.sendMessage){
      let attempts=0,ack=false;
      window.aetherglassLaunch=state=>{
        ack=true;
        if(state==='off')return;
        $('autoHint').textContent=state==='failed'?'Auto-launch failed. Check the launcher in ACT.':
          'Auto-launch enabled. Manage it in ACT → Plugins → AetherglassControls.';
        if(state==='starting')setTimeout(refreshConnection,1800);
      };
      function loaded(){
        if(ack || ++attempts>8)return;
        try{Promise.resolve(api.sendMessage('Aetherglass.Controls.v1','loaded')).catch(()=>{})}catch{}
        setTimeout(loaded,1500);
      }
      loaded();
    }
    setLink('Ready','Connected to OverlayPlugin. Start a fight to see the rankings.');
  } catch {
    setLink('Offline','Could not subscribe. Reload the overlay in ACT.');
  }
}
function connect(url) {
  let socket;
  try {
    const endpoint=new URL(url);
    if(!['ws:','wss:'].includes(endpoint.protocol) || !['localhost','127.0.0.1','[::1]'].includes(endpoint.hostname))
      throw new Error('Expected local endpoint');
    socket=new WebSocket(endpoint);
  } catch {
    setLink('Offline','Use a local OverlayPlugin WebSocket URL such as ws://127.0.0.1:10501/ws.');
    return;
  }
  socket.onopen=()=>{
    socket.send(subscribe);
    setLink('Ready','Connected to the local WebSocket. Start a fight to see the rankings.');
  };
  socket.onmessage=event=>{
    let packet;
    try{packet=JSON.parse(event.data)}catch{return}
    receive(packet);
  };
  socket.onclose=()=>{
    liveTarget=null;
    setLink('Offline','Check the OverlayPlugin WebSocket server. Retrying every 3 seconds.');
    setTimeout(()=>connect(url),3000);
  };
}
const endpoint=new URLSearchParams(location.search).get('OVERLAY_WS');
if(endpoint) connect(endpoint);
else attach();
setInterval(connectionStatus,1500);
