// Record checks run from combat transitions and imports, never from rendering.
const records=(()=>{
  let start=null, latest=null, checkTimer, revision=0, enabledBefore;
  let audio, output, frame, hideTimer, demoBest=29600;
  let sound,windows,playing;
  function context(){return audio??=new AudioContext()}
  const status=message=>{$('recordState').textContent=message};
  const waiting=()=>status(DEMO?'Use Finish pull to try a simulated record.':
    'Link a boss and difficulty in FFLogs. Public results can take a few minutes.');
  function unlock() {
    if(!opts.celebrate || !opts.popVolume) return;
    try {
      context();
      if(audio.state==='suspended') audio.resume().catch(()=>{});
    } catch {} // Audio may be disabled by the host.
  }
  function pop() {
    unlock();
    if(!audio || !opts.popVolume) return;
    const ctx=audio;
    const play=()=>{
      if(ctx.state!=='running' || $('celebration').hidden || !opts.celebrate || !opts.popVolume) return;
      output=ctx.createGain();
      output.gain.value=opts.popVolume/100;
      output.connect(ctx.destination);
      // Party popper: a low thump, a short noise burst and paper crackles.
      let buffer=sound.get(ctx);
      if(!buffer){
        buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.85),ctx.sampleRate);
        const samples=buffer.getChannelData(0);
        for(let i=0;i<samples.length;i++) {
          const t=i/ctx.sampleRate;
          samples[i]=.54*Math.sin(2*Math.PI*(105*t+7*(1-Math.exp(-55*t))))*Math.exp(-32*t)
            +(.48*Math.exp(-28*t)+.075*Math.exp(-4*t))*(Math.random()*2-1);
        }
        for(let j=0;j<100;j++) {
          const delay=.045+Math.random()**1.8*.74;
          const offset=Math.floor(delay*ctx.sampleRate);
          for(let i=0;i<ctx.sampleRate*.018;i++)
            samples[offset+i]+=(Math.random()*2-1)*.14*(1-delay)*Math.exp(-270*i/ctx.sampleRate);
        }
      }
      const source=ctx.createBufferSource(), gain=output;
      playing=source;
      source.buffer=buffer;
      source.connect(gain);
      source.onended=()=>{gain.disconnect();if(output===gain){output=null;playing=null}};
      source.start();
    };
    if(ctx.state==='running') play();
    else {
      const started=performance.now();
      ctx.resume().then(()=>{if(performance.now()-started<350) play()}).catch(()=>{});
    }
  }
  function dismiss() {
    cancelAnimationFrame(frame);
    clearTimeout(hideTimer);
    windows.hide();
    if(playing) {playing.stop();playing=null}
    if(output) output.disconnect();
    output=null;
    $('celebration').hidden=true;
    $('confetti').width=0;
  }
  function spray() {
    const canvas=$('confetti'), ctx=canvas.getContext('2d');
    if(!ctx) return ()=>{};
    const w=canvas.clientWidth,h=canvas.clientHeight,ratio=Math.min(devicePixelRatio||1,2);
    canvas.width=w*ratio;
    canvas.height=h*ratio;
    ctx.scale(ratio,ratio);
    const colors=celebrationColors(opts.partyPalette,opts.accent);
    const paper=Array.from({length:opts.economy?36:148},(_,i)=>({
      side:i%2,delay:Math.random()*.23,u:.12+Math.random()*1.32,
      v:.59+Math.random()*1.46,spin:5+Math.random()*15,
      phase:Math.random()*6.28,size:3+Math.random()*4,color:colors[Math.floor(Math.random()*colors.length)]
    }));
    return time=>{
      ctx.clearRect(0,0,w,h);
      for(const p of paper) {
        const t=time-p.delay;
        if(t<0) continue;
        const across=w*(.02+p.u*(1-Math.exp(-1.45*t))*.78);
        const x=(p.side?w-across:across)+12*Math.sin(p.phase+t*5);
        const y=h*(.82-p.v*t+.72*t*t);
        if(y>h+10 || y< -10) continue;
        ctx.save();
        ctx.translate(x,y);
        ctx.rotate(p.phase+t*p.spin*.37);
        ctx.fillStyle=p.color;
        ctx.globalAlpha=Math.min(1,Math.max(0,3-time));
        const width=p.size*Math.cos(t*p.spin);
        ctx.fillRect(-width/2,-p.size*.88,width,p.size*1.76);
        ctx.restore();
      }
    };
  }
  function celebrate(previous,current,label) {
    if(!opts.celebrate) return;
    dismiss();
    $('celebration').hidden=false;
    const motion=opts.motion && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const {cardMs,countMs,sprayMs}=opts;
    windows.show({cardMs,countMs,previous,current,label,motion,style:opts.recordStyle,
      border:opts.recordBorder,clear:opts.recordClear});
    if(motion) {
      const paint=spray(), began=performance.now();
      function animate(now) {
        const t=Math.max(0,(now-began)/1000);
        paint(t*3000/sprayMs);
        if(t*1000<sprayMs) frame=requestAnimationFrame(animate);
      }
      frame=requestAnimationFrame(animate);
    }
    hideTimer=setTimeout(dismiss,Math.max(cardMs,motion?sprayMs:0));
    try {pop()} catch {}
  }
  function observe(last,fight,event) {
    if(!fight || last===fight) return;
    if(fight.active) {
      if(last?.series!==fight.series) {
        start=Math.round(Date.now()-fight.duration*1000);
        latest=null;
        refresh();
        dismiss();
      }
      return;
    }
    // Skip initial inactive snapshots, resets and replays. An empty end packet
    // can start an upload check, but its last active row is not a final score.
    if(!last?.active || last.series!==fight.series || !start || fight.duration<=0 ||
       String(event.isActive).toLowerCase()!=='false') return;
    if(!opts.celebrate) return;
    const enc=event.Encounter||{};
    if([event,enc].some(e=>String(e.kill).toLowerCase()==='false' ||
        String(e.wipe).toLowerCase()==='true' || String(e.isKill).toLowerCase()==='false'))
      return status('No record check for a wipe.');
    latest={fight,start,final:Object.values(event.Combatant||{}).some(p=>p && typeof p==='object')};
    refresh();
  }
  function refresh() {
    const ticket=++revision;
    clearTimeout(checkTimer);
    if(!opts.celebrate) return;
    if(!latest) return waiting();
    const {fight,start,final}=latest;
    if(latest.done || fight!==data.current) return;
    const name=fight.context.identity;
    const rows=fight.rows.filter(p=>p.name==='YOU' || p.key==='YOU' ||
      (name && [p.name,p.key].some(n=>n===name || n.split(/\s*[@(]/)[0]===name)));
    if(rows.length!==1) return status('Cannot identify your row in the last pull.');
    const self=rows[0];
    const conclude=(previous,current,source)=>{
      if(ticket!==revision || !opts.celebrate || fight!==data.current || latest.done) return;
      if(!Number.isFinite(previous) || previous<0) return status('No earlier public best available for this fight.');
      if(!Number.isFinite(current) || current<0) return status('No final rDPS available.');
      latest.done=true;
      const label=source+' · '+self.job+' · '+fight.title;
      status('Last pull · '+current.toLocaleString('en-US')+' rDPS · Previous best '+previous.toLocaleString('en-US'));
      if(current>previous) celebrate(previous,current,label);
    };
    if(DEMO) {
      if(final && Number.isFinite(self.rdps)) {
        conclude(demoBest,self.rdps,'Demo');
        demoBest=Math.max(demoBest,self.rdps);
      }
      return;
    }
    const choice=linked(fight),player=actor(fight,self),report=reportFor(fight);
    if(!hosted || connection.mode==='none' || !choice?.difficulty) return waiting();
    if(!player || (name && player.name!==name.split(/\s*[@(]/)[0])) return status('Missing character, job or home world.');
    if(report?.busy) return status('Waiting for the FFLogs import…');
    const request={...player,boss:choice.boss,zone:choice.zone,difficulty:choice.difficulty,
      start,seconds:Math.round(fight.duration)};
    if(report) Object.assign(request,{code:report.code,fight:report.fight});
    const delays=[9000,20000,30000,60000,60000];
    const valid=()=>ticket===revision && opts.celebrate && fight===data.current &&
      linked(fight)===choice && reportFor(fight)===report;
    async function check() {
      if(!valid()) return;
      try {
        const result=await localRequest('personal-best',request);
        if(!valid()) return;
        if(result.unavailable || result.unknownWorld) return status('Could not verify this pull against FFLogs.');
        if(result.current!=null) return conclude(result.previous,result.current,'FFLogs');
        if(!report && final && self.rdps!=null && result.previous!=null)
          return conclude(result.previous,self.rdps,'Live feed');
      } catch {
        if(!valid()) return;
        if(!delays.length) return status('FFLogs unavailable. Try importing the fight later.');
      }
      if(!delays.length) return status('No public match yet. Load this pull in FFLogs settings after upload.');
      status('Waiting for the latest public FFLogs result…');
      checkTimer=setTimeout(check,delays.shift());
    }
    status('Checking your FFLogs best…');
    checkTimer=setTimeout(check,report?0:1000);
  }
  function settings() {
    sound.controls();
    $('openWindow').disabled=$('popVolume').disabled=$('tryRecord').disabled=!opts.celebrate;
    $('recordState').hidden=!opts.celebrate;
    $('finishDemo').hidden=!DEMO || !opts.celebrate;
    if(output) output.gain.value=opts.popVolume/100;
    if(enabledBefore!==opts.celebrate) {
      enabledBefore=opts.celebrate;
      if(!opts.celebrate) {
        latest=null;
        dismiss();
      }
      refresh();
    }
  }
  function setup() {
    if(DEMO) $('recordHelp').textContent='Compare your final rDPS with a simulated best.';
    windows=recordWindows(dismiss);
    sound=customSound(context);
    $('tryRecord').onclick=()=>{
      openPanel('');
      celebrate(29600,31484,'Preview · SAM · The Minstrel’s Echo');
    };
    document.addEventListener('pointerdown',unlock);
    document.addEventListener('keydown',unlock);
  }
  return {setup,settings,observe,refresh,dismiss};
})();
