// Render a short cue at the host sample rate. All cues share the record volume and stop controls.
function celebrationCue(ctx,id) {
  const rate=ctx.sampleRate;
  const duration={brass:1.6,bells:1.95,arcade:1.05,nova:2.1,yule:3.6,sleigh:3.2,noel:4.5,globe:4.8,globeFast:3.8,globeSlow:5.8,summit:5.6}[id];
  const clip=ctx.createBuffer(1,Math.ceil(rate*duration),rate);
  const mix=clip.getChannelData(0);
  function note(start,hz,length,level,partials,attack,decay,sweep=0) {
    const offset=Math.round(start*rate);
    for(let i=0;i<length*rate && offset+i<mix.length;i++){
      const t=i/rate;
      const phase=2*Math.PI*(hz*t+sweep*(1-Math.exp(-22*t)));
      const env=Math.min(1,t/attack,(length-t)/.075)*Math.exp(-decay*t);
      let wave=0;
      for(const [ratio,weight] of partials) wave+=weight*Math.sin(phase*ratio);
      mix[offset+i]+=level*env*wave;
    }
  }
  const sine=[[1,1]];
  if(id==='brass'){
    const horns=[[1,1],[2,.52],[3,.33],[4,.16],[5,.1]];
    for(const [i,hz] of [392,523.25,659.25].entries())
      note(i*.145,hz,.19,.75,horns,.018,2,-.35);
    for(const hz of [261.63,392,659.25,784]) note(.45,hz,1.14,.42,horns,.035,1.9,-.4);
  } else if(id==='summit'){
    // Summit Victory: open fifths, a minor horn call and a bright D major cadence.
    const pitch=n=>440*2**((n-69)/12);
    const frenchHorn=[[1,1],[2,.59],[3,.35],[4,.16],[5,.085],[6,.04]];
    const trumpet=[[1,.87],[2,.72],[3,.55],[4,.32],[5,.19],[6,.11],[7,.06]];
    const strings=[[1,1],[2,.33],[3,.23],[4,.11],[5,.08]];
    function horns(t,n,len,v){
      const f=pitch(n);
      note(t,f,len,v,frenchHorn,.068,.65,-.18);
      note(t+.019,f*1.0023,len,v*.34,frenchHorn,.09,.78,-.13);
      note(t+.035,f*.997,len,v*.24,frenchHorn,.11,.7,-.1);
    }
    for(const [t,n,low,len] of [[0,57,50,.79],[.69,65,57,.48],[1.08,62,53,.71],
        [1.69,58,53,.32],[1.94,65,58,.36],[2.22,67,60,.65],
        [2.78,64,55,.34],[3.04,69,57,1.63]]){
      horns(t,n,len,.76);
      horns(t+.024,low,len,.42);
    }
    horns(3.09,66,1.48,.37);
    horns(3.1,62,1.56,.42);
    // The trumpet answers above the sustained horns, then yields the ending.
    for(const [t,n,len] of [[1.26,69,.35],[1.61,70,.34],[2.43,72,.43],[3.34,74,.93]]){
      note(t,pitch(n),len,.17,trumpet,.048,1.35,-.09);
    }
    for(const [t,len,chord] of [[0,1.33,[38,45,57]],[1.08,1.34,[34,41,50,65]],
        [2.22,1.04,[36,43,55,64]],[3.04,1.89,[38,45,50,66,69]]]){
      for(const n of chord){
        note(t,pitch(n),len,.21,strings,.23,.62);
        note(t+.03,pitch(n)*.996,len,.14,strings,.31,.68);
      }
    }
    for(const [t,v] of [[0,.72],[1.08,.49],[2.22,.56],[2.77,.31],[3.04,.89]]){
      note(t,54,.98,v,[[1,1],[1.52,.45],[2.16,.21]],.005,5,1.65);
      note(t,128,.19,v*.45,[[1,1],[2.38,.55],[4.7,.3]],.002,22,1.2);
    }
    // Staggered reflections, with a softened high end and a clean fade.
    for(const delay of [.071,.113,.173,.241,.317]){
      let tail=0;
      for(let i=Math.round(delay*rate),j=0;i<mix.length;i++,j++){
        tail+=.18*(mix[j]-tail);
        mix[i]+=.136*tail;
      }
    }
    for(let i=0;i<mix.length;i++)
      mix[i]*=Math.min(1,(mix.length-1-i)/(.68*rate));
  } else if(['sleigh','noel','globe','globeFast','globeSlow'].includes(id)){
    const hz=n=>440*2**((n-69)/12);
    const horn=[[1,1],[2,.44],[3,.24],[4,.105],[5,.04]];
    const bell=[[1,1],[2.005,.26],[2.78,.13],[4.13,.08]];
    function shake(t,v){
      for(const [i,f] of [2429,3211,3797,4637,5323,6053,6929].entries()){
        const onset=t+.006*i+.003*Math.sin(t*30+i);
        for(const [delay,level] of [[0,v],[.063,v*.56]])
          note(onset+delay,f*(1+.012*Math.sin(i+9*t+delay*40)),.26,level,
            [[1,1],[1.211,.58],[1.57,.35]],.001,21);
      }
    }
    if(id==='sleigh'){
      // Sleigh Parade: a skipping brass call, answered by high handbells.
      for(const [i,n] of [41,48,46,53,43,48,41].entries()){
        const t=i*.32;
        shake(t,.135);
        if(i<6) shake(t+.205,.07);
        note(t,hz(n),i===6?1.1:.27,.48,horn,.012,3);
      }
      for(const [t,n] of [[0,65],[.21,69],[.32,72],[.64,74],[.85,70],
          [.96,77],[1.28,74],[1.49,71],[1.6,72],[1.81,76],[1.92,77]]){
        const end=t===1.92;
        note(t,hz(n),end?1.17:.215,.55,horn,.019,2.3,-.11);
        note(t+.008,hz(n+12),end?1.26:.48,.39,bell,.002,end?2.9:6);
      }
      for(const n of [53,60,69,72]) note(1.92,hz(n),1.16,.26,horn,.033,2.5);
    } else if(id==='noel'){
      // Midnight Noel: bronze tower bells, distant reflections and organ chords.
      const bronze=[[.501,.29],[1,1],[1.196,.16],[1.502,.32],[2.004,.33],[2.67,.12]];
      for(const [t,n] of [[0,63],[.42,70],[.84,68],[1.05,72],[1.47,75],
          [1.68,74],[2.1,70],[2.52,75]]){
        const f=hz(n);
        note(t,f,1.95,.62,bronze,.006,2.4);
        note(t+.115,f*.998,1.78,.17,bronze,.04,2);
        note(t,f*2,.53,.25,bell,.002,7);
      }
      for(const [t,chord] of [[0,[39,55,58,63]],[.84,[44,56,60,63]],
          [1.68,[46,53,58,62]],[2.52,[39,51,58,63,67]]]){
        shake(t,.064);
        for(const n of chord)
          note(t,hz(n),t===2.52?1.86:.93,.25,[[1,1],[2,.53],[3,.14],[4,.19]],.085,1.35);
      }
    } else if(id==='globeFast'){
      // Snow Globe: music-box waltz over plucked bass and a rising bell waterfall.
      for(const [i,keys] of [[38,57,66],[43,59,62],[45,61,67],[38,57,66]].entries()){
        const t=i*.72;
        shake(t,.07);
        note(t,hz(keys[0]),.64,.46,horn,.007,5);
        for(const n of keys.slice(1)){
          for(const offset of [.24,.48]) note(t+offset,hz(n),.22,.24,horn,.01,6);
          note(t,hz(n)*1.003,i===3?1.5:.8,.24,sine,.13,1.8);
        }
      }
      for(const [i,n] of [90,85,81,78,81,86,95,90,86,83,79,83,88,85,81,79,81,85,86,90,93,98].entries()){
        const t=i*.12;
        note(t,hz(n),Math.min(1.25,duration-t),i%6===0?.57:.36,
          [[1,1],[2.012,.18],[3.91,.055]],.002,i>=18?3.7:6);
        note(t+.035,hz(n)/2,.65,.18,bell,.005,5);
      }
      for(const n of [62,69,74]) note(2.16,hz(n),1.57,.32,bell,.006,2.5);
    } else {
      // Snow Globe: six eighth notes per bar, with a soft sustained accompaniment.
      const slow=id==='globeSlow';
      const step=slow?.2:.16, bar=6*step;
      const felt=[[1,1],[2,.18],[3,.045]];
      for(const [i,keys] of [[38,57,66],[43,59,62],[45,61,67],[38,57,66]].entries()){
        const t=i*bar;
        if(i===0 || i===3) shake(t,.028);
        note(t,hz(keys[0]),bar+.13,.34,felt,.058,2.4);
        for(const n of keys.slice(1)){
          note(t,hz(n),i===3?(slow?2:1.86):bar+.2,.22,felt,.14,1.5);
          if(i<3) for(const beat of [2,4])
            note(t+beat*step,hz(n),.56,.095,sine,.066,4);
        }
      }
      for(const [i,n] of [90,85,81,78,81,86,95,90,86,83,79,83,88,85,81,79,81,85,86,90,93,98].entries()){
        const t=i*step;
        const level=(i%6===0?.43:.36)*(i>18?.78:1);
        note(t,hz(n),Math.min(1.55,duration-t),level,
          [[1,1],[2.003,.12],[3.98,.025]],.023,i>=18?2.8:3.9);
        note(t,hz(n)/2,1.18,.19,bell,.032,3.4);
      }
      for(const n of [62,69,74]) note(3*bar,hz(n),slow?2.18:duration-3*bar,.24,bell,.045,2);
    }
  } else if(id==='yule'){
    // Original lilting celesta flourish over Gmaj9, Gm6, A7 and D6/9.
    const pitch=n=>440*2**((n-69)/12);
    const horn=[[1,1],[2,.36],[3,.18],[4,.065]];
    const glass=[[1,1],[2.006,.27],[3.97,.09],[5.41,.035]];
    for(const [t,keys] of [[0,[43,59,62,66]],[.6,[43,58,62,64]],
        [1.2,[45,55,61,64]],[1.8,[38,57,62,66,71]]]){
      const end=t===1.8;
      for(const n of keys){
        note(t,pitch(n),end?1.72:.67,n<50?.34:.22,horn,.045,end?1.65:2,-.07);
        note(t+.02,pitch(n)*1.003,end?1.65:.65,.09,sine,.095,1.9);
      }
    }
    for(const [t,n] of [[0,74],[.1,81],[.3,83],[.6,82],[.8,76],[.9,79],
        [1.2,73],[1.35,76],[1.45,79],[1.6,81],[1.8,86]]){
      const last=t===1.8;
      note(t,pitch(n),last?1.8:.78,.63,glass,.003,last?2.6:5.5);
      note(t+.075,pitch(n)*.5,.64,.19,horn,.015,4);
    }
    // A soft, high cascade trails the final chord.
    for(const [i,n] of [78,81,83,88,90,93].entries())
      note(1.95+.092*i,pitch(n),1.15,.23,glass,.004,4);
    // Sparse sleigh percussion with slightly loose metal strikes.
    for(const [t,gain] of [[0,.08],[.38,.045],[.59,.072],[1.18,.07],[1.56,.045],[1.79,.1]]){
      for(const [i,hz] of [2743,3257,3911,4681,5377,6299].entries()){
        const start=t+i*.007+.005*Math.sin(i+t*17);
        const metal=[[1,1],[1.27,.49],[1.61,.25]];
        note(start,hz+13*t,.3,gain,metal,.001,17);
        note(start+.074,hz*.992,.22,gain*.52,metal,.001,23);
      }
    }
  } else if(id==='bells'){
    for(const [i,hz] of [523.25,659.25,784,1174.66,1567.98].entries()){
      note(.115*i,hz,1.45,1,[[1,1],[2.004,.34],[3.01,.1]],.004,3.9);
      note(.115*i+.17,hz,.95,.18,sine,.012,4);
    }
  } else if(id==='arcade'){
    const pulse=[[1,1],[3,.29],[5,.14],[7,.07]];
    for(const [i,hz] of [329.63,493.88,659.25,830.61,987.77,830.61,1318.51].entries()){
      note(i*.085,hz,i===6?.51:.115,.8,pulse,.003,3);
      note(i*.085,hz/2,.13,.42,sine,.006,4);
    }
  } else {
    note(0,73.42,1.3,1.7,sine,.004,4,12);
    note(0,146.83,1.2,.8,sine,.006,3,5);
    for(const hz of [293.66,440,554.37,659.25,880]){
      for(const ratio of [.997,1.003]) note(.08,hz*ratio,2,.24,[[1,1],[2,.24]],.28,1.25,-3);
    }
    note(.36,1174.66,1.65,.42,sine,.04,2);
  }
  let peak=.001;
  for(const sample of mix) peak=Math.max(peak,Math.abs(sample));
  for(let i=0;i<mix.length;i++) mix[i]*=.68/peak;
  return clip;
}

function customSound(context) {
  const picker=$('soundFile'),note=$('soundNote'),name=$('soundName'),reset=$('resetSound');
  const key=storageKey+'-audio';
  let buffer=null,revision=0,busy=false;
  const menu=$('soundPreset'), custom=menu.querySelector('[value="custom"]');
  const cues=new Map();
  let choice=null;
  try {choice=localStorage.getItem(key+'-preset')} catch {}
  if([...menu.options].some(o=>o.value===choice && o!==custom)) menu.value=choice;
  function remember(){
    choice=menu.value;
    try {localStorage.setItem(key+'-preset',choice)} catch {}
    controls();
  }
  menu.onchange=()=>{
    remember();
    note.textContent='Select Preview celebration to hear this sound.';
  };
  function controls(){
    menu.disabled=busy||!opts.celebrate;
    custom.disabled=!buffer;
    if(!buffer) name.textContent=name.title=menu.selectedOptions[0].textContent;
    else name.textContent=menu.value==='custom'?name.title:'Saved · '+name.title;
    $('pickSound').disabled=busy||!opts.celebrate;
    reset.disabled=busy||(!buffer && menu.value==='pop');
  }
  async function storage(action,value){
    const db=await new Promise((resolve,reject)=>{
      const request=indexedDB.open('aetherglass-sounds',1);
      request.onupgradeneeded=()=>request.result.createObjectStore('sounds');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
    });
    try {
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('sounds',action==='get'?'readonly':'readwrite');
        const store=tx.objectStore('sounds');
        const request=action==='put'?store.put(value,key):store[action](key);
        tx.oncomplete=()=>resolve(request.result);
        tx.onabort=()=>reject(tx.error);
      });
    } finally {db.close()}
  }
  async function use(file,save,ticket){
    if(ticket!==revision || !file) return;
    busy=true;
    controls();
    note.textContent='Checking audio…';
    try {
      const decoded=await context().decodeAudioData(await file.arrayBuffer());
      if(ticket!==revision) return;
      if(!decoded.length) throw Error();
      buffer=decoded;
      name.textContent=name.title=file.name;
      // Older releases saved the file without a preset preference.
      if(save || !choice || choice==='custom') menu.value='custom';
      note.textContent='Reset clears the saved file and restores Party popper.';
      if(save) remember();
      if(save) {
        try {await storage('put',file)}
        catch {note.textContent='Storage unavailable. Using this sound for this session only.'}
      }
    } catch {
      if(ticket===revision) note.textContent='Cannot decode that file. Try WAV, MP3 or Ogg. Sound unchanged.';
    } finally {if(ticket===revision){busy=false;controls()}}
  }
  $('pickSound').onclick=()=>picker.click();
  picker.onchange=()=>{
    const file=picker.files[0];
    picker.value='';
    if(file) use(file,true,++revision);
  };
  reset.onclick=async()=>{
    revision++;
    busy=false;
    buffer=null;
    menu.value='pop';
    remember();
    note.textContent='Default sound restored.';
    controls();
    try {await storage('delete')}catch{note.textContent='Storage unavailable. Reset applies to this session.'}
  };
  storage('get').then(file=>use(file,false,0)).catch(()=>{});
  function get(ctx){
    const id=menu.value;
    if(id==='custom') return buffer;
    if(id==='pop') return null;
    if(!cues.has(id)) cues.set(id,celebrationCue(ctx,id));
    return cues.get(id);
  }
  return {controls,get};
}
