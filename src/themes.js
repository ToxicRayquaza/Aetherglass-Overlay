// Original bar artwork. Coordinates use a 52-unit height and an eight-second loop.
// The same renderer supplies the picker stills, the preview and the actual meter.
const barThemes=(()=>{
  const names={standard:'Standard',frost:'Diamond Frost',storm:'Thunderstorm',
    fire:'Brimstone',stars:'Starfall',sakura:'Sakura'};
  const tau=Math.PI*2, sin=Math.sin, cos=Math.cos;
  const fract=x=>x-Math.floor(x);
  const seed=i=>fract(Math.sin(i*134.32+17.71)*6789.21);
  const flecks=Array.from({length:160},(_,i)=>[seed(4*i),seed(4*i+1),seed(4*i+2),seed(4*i+3)]);
  function grad(g,...colors){
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
    return g;
  }
  function wash(c,w,...colors){
    c.fillStyle=grad(c.createLinearGradient(0,0,0,52),...colors);
    c.fillRect(0,0,w,52);
  }
  function glow(c,x,y,r,color){
    c.fillStyle=grad(c.createRadialGradient(x,y,0,x,y,r),color,color.slice(0,7)+'00');
    c.fillRect(x-r,y-r,2*r,2*r);
  }
  function line(c,color,size){
    c.strokeStyle=color;c.lineWidth=size;c.stroke();
  }
  function polygon(c,color,...p){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    c.closePath();c.fillStyle=color;c.fill();
  }
  function dot(c,x,y,r,color) {
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
  }
  function sparkle(c,x,y,r,color) {
    polygon(c,color,x,y-r,x+r*.18,y-r*.17,x+r*.8,y,x+r*.18,y+r*.17,
      x,y+r,x-r*.18,y+r*.17,x-r*.8,y,x-r*.18,y-r*.17);
  }
  function frost(c,w,t,a) {
    wash(c,w,'#c8f5fd','#5489a5','#265b84','#103753','#316fa1');
    // Frosted diamond lattice and faceted icicles along the upper rim.
    c.beginPath();
    for(let x=-52;x<w+52;x+=22){
      c.moveTo(x,0);c.lineTo(x+30,52);c.moveTo(x,0);c.lineTo(x-30,52);
    }
    line(c,'#cdedff73',.83);
    for(let i=0;i<w/10;i++){
      const x=i*10+3,depth=3+10*seed(i)**2;
      polygon(c,'#e8ffffd8',x-3,1,x+2,1,x,depth);
      polygon(c,'#80bddad6',x,2,x+3,1,x,depth);
    }
    for(let i=0;i<w/48;i++) {
      const x=48*i+14, y=52-5*seed(i+1);
      polygon(c,'#abebff55',x-7,52,x-6,y-6,x,y-12,x+5,y,x+4,52);
      polygon(c,'#dcffff99',x-7,52,x-6,y-6,x,y-12,x-2,52);
    }
    const x=fract(t+.26)*(w+180)-90;
    c.fillStyle=grad(c.createLinearGradient(x-59,0,x+55,28),'#d4ffff00','#c5faff47','#d4ffff00');
    c.fillRect(x-88,0,176,52);
    for(let i=0;i<Math.min(135,w/5+9);i++){
      const [u,v,s,q]=flecks[i], y=fract(v+t*(s>.65?2:1))*72-10;
      const x=u*w+sin(a+q*20)*8;
      if(i%9!==0){dot(c,x,y,.42+.97*s,'#e1fbffac');continue}
      c.save();
      if(i===0)c.translate(w*.54+10*sin(a),26+11*cos(a));
      else c.translate(x,y);
      c.rotate(a*(i%2?1:-1)+q*6);
      const r=i===0?8:4+3.3*s;
      c.beginPath();
      for(let j=0;j<6;j++){
        c.rotate(tau/6);c.moveTo(0,0);c.lineTo(r,0);
        c.moveTo(r*.79,-r*.31);c.lineTo(r*.53,0);c.lineTo(r*.79,r*.31);
      }
      line(c,'#dcffffee',i===0?1.2:.94);c.restore();
    }
    for(let i=0;i<w/62;i++) sparkle(c,38+i*62,5+seed(i)*34,3+2.5*sin(a*2+i*3),'#ffffff');
    c.fillStyle='#e4ffff';c.fillRect(0,0,w,1.6);
  }
  function storm(c,w,t,a){
    wash(c,w,'#533796','#231857','#12133b','#2b2277','#543da2');
    for(let i=0;i<w/70+1;i++)glow(c,70*i+20*sin(a+i),24+13*cos(i+a),42,'#566eff8c');
    // Curved paths of charge carry thin, constantly moving forks. No flash frames.
    const mid=x=>25+9*sin(x*.033-a*2)+6*sin(x*.083+a*3);
    const path=new Path2D();
    const forks=new Path2D();
    path.moveTo(0,mid(0));
    for(let i=0;i<w/8+1;i++){
      const x=i*8+4*sin(i*12+a*2);
      const y=mid(x)+sin(i*7.9+a*3)*5+3*cos(a*6+i*2.3);
      path.lineTo(x,y);
      if(i%5===1){
        const dir=i%2?1:-1;
        forks.moveTo(x,y);forks.lineTo(x+10,y+dir*7);forks.lineTo(x+8,y+dir*9);
        forks.lineTo(x+21+sin(i+a*4)*5,y+dir*15);forks.lineTo(x+27,y+dir*23);
      }
    }
    c.lineJoin='round';
    for(const [size,color] of [[13,'#6926ff4d'],[7,'#a361ff70'],[3,'#55d6ffb0'],[1.35,'#ffffff']]){
      c.lineWidth=size;c.strokeStyle=color;c.stroke(path);
      c.lineWidth=size*.56;c.stroke(forks);
    }
    for(let i=0;i<3;i++){
      const x=fract(t*3+i/3)*(w+60)-30;
      glow(c,x,mid(x),24,'#4bbfffcc');sparkle(c,x,mid(x),6,'#e0ffff');
    }
    for(let i=0;i<Math.min(150,w/8);i++){
      const [u,v,s]=flecks[i];
      const x=fract(u+t*2)*w;
      polygon(c,'#acebffb0',x,52*v,x+3+s*7,52*v-1,x,52*v+1);
    }
  }
  function fire(c,w,t,a){
    wash(c,w,'#310e22','#541429','#9d2212','#ea480d','#ffac14');
    // Three staggered layers bend independently around rising pockets of heat.
    for(let k=0;k<3;k++){
      const spacing=19-k*3;
      c.fillStyle=grad(c.createLinearGradient(0,k*10,0,52),
        ['#f1321b','#ff8922','#fff1a1'][k],['#b31418','#ef380d','#ff9812'][k]);
      c.beginPath();c.moveTo(-22,54);
      for(let i=-1;i<w/spacing+2;i++){
        const x=i*spacing,phase=seed(i+k*31)*tau;
        const y=8+k*12+8*sin(a*3+phase)+5*cos(i+a*5)+4*sin(i*2);
        const bend=8*sin(a*2+i*4.1)+5;
        c.bezierCurveTo(x-1,35+k*6,x+15+bend,y+14,x+9+bend,y);
        c.bezierCurveTo(x+13+bend,y+10,x+spacing+4,35,x+spacing,43+k*4);
      }
      c.lineTo(w+25,54);c.closePath();c.fill();
    }
    // Split volcanic rock under the fire.
    for(let i=0;i<w/22;i++){
      const x=22*i,y=44+7*seed(i);
      polygon(c,'#441322',x,52,x+6,y,x+18,y+1,x+21,52);
      polygon(c,'#8c2619',x,52,x+6,y,x+12,y,x+7,52);
    }
    for(let i=0;i<Math.min(150,w/5);i++) {
      const [u,v,s,q]=flecks[i],x=u*w+sin(a*2+q*13)*9,y=55-fract(v+(2+Math.floor(s*3))*t)*62;
      polygon(c,i%3?'#ffe591':'#ff812b',x,y,x+s*2,y-2-5*q,x-1,y+1);
    }
  }
  function stars(c,w,t,a) {
    wash(c,w,'#111236','#20225c','#36307e','#713b91','#33235a');
    for(let i=0;i<w/55;i++)glow(c,55*i,26+20*sin(i+a),44,i%2?'#d94ad769':'#248cff73');
    for(let i=0;i<Math.min(160,w*.36);i++){
      const [u,v,s,q]=flecks[i];
      dot(c,u*w,v*52,.32+s*.9,'#efe3ffcc');
      if(i%8===0)sparkle(c,u*w,v*52,3+2.8*cos(a*2+q*33),'#fff4b3');
    }
    c.beginPath();
    for(let x=0,i=0;x<w+25;x+=32,i++){
      const y=8+seed(i+70)*34;
      c.lineTo(x,y);
    }
    line(c,'#ffe4a08c',.8);
    for(let x=0,i=0;x<w+25;x+=32,i++) {
      const y=8+seed(i+70)*34;
      dot(c,x,y,2,'#ffe3a6');sparkle(c,x,y,4.5,'#fff6d3');
    }
    for(let i=0;i<3;i++){
      const f=fract(t*2+i*.34),x=f*(w+140)-10,y=48*f+15*i-19;
      const tail=grad(c.createLinearGradient(x-93,0,x,0),'#83dfff00','#99c5ff77','#fffde7');
      polygon(c,tail,x-93,y-16,x,y-1.5,x,y+1);
      sparkle(c,x,y,4,'#ffffff');
    }
    const x=w*.61,y=21+2*sin(a);
    glow(c,x,y,29,'#fad6849e');
    c.beginPath();c.arc(x,y,13,-1.33,2.42);
    c.bezierCurveTo(x+5,y+11,x+12,y-4,x+3,y-12.65);
    c.fillStyle='#fff1af';c.fill();
    sparkle(c,x-5,y-4,5.2+sin(a*2),'#ffe6a5');
  }
  function flower(c,x,y,r,angle) {
    c.save();c.translate(x,y);c.rotate(angle);
    for(let i=0;i<5;i++){
      c.rotate(tau/5);
      c.beginPath();c.moveTo(0,0);
      c.bezierCurveTo(-r*.9,-r*.66,-r*.28,-r*1.26,0,-r*.84);
      c.bezierCurveTo(r*.28,-r*1.26,r*.9,-r*.66,0,0);
      c.fillStyle=i%2?'#ffbed9':'#ffebed';c.fill();
    }
    dot(c,0,0,r*.34,'#f0799f');dot(c,0,0,r*.18,'#ffdf8a');
    c.restore();
  }
  function sakura(c,w,t,a) {
    wash(c,w,'#84345a','#9e496e','#6d3459','#452441','#581f46');
    for(let i=0;i<w/40;i++){
      const x=i*40+5*sin(a+i);
      glow(c,x,52*seed(i),16+18*seed(i+4),'#ff8aa252');
    }
    // A branch of five-petalled blossoms, viewed from underneath.
    const treeX=w*.64;
    c.save();c.translate(treeX,2);c.rotate(sin(a)*.023);
    c.beginPath();c.moveTo(102,-8);c.bezierCurveTo(47,15,3,2,-76,34);line(c,'#35152c',4);
    for(let i=0;i<9;i++){
      const x=i*17-65,y=16-x*.21,tip=y+(i%2?-13:13);
      c.beginPath();c.moveTo(x+12,y-3);c.quadraticCurveTo(x,y,x-9,tip);line(c,'#421732',1.8);
      flower(c,x-9,tip,5+seed(i)*4,i+.22*cos(a+i));
      flower(c,x-1,tip+4,3.5+seed(i+8)*2,i);
    }
    c.restore();
    for(let i=0;i<Math.min(120,w/14+6);i++){
      const [u,v,s,q]=flecks[i],f=fract(t*(q>.7?2:1)+v);
      const x=u*(w+90)-70+47*f+sin(a*2+7*q)*8,y=68*f-9;
      c.save();c.translate(x,y);c.rotate(a+21*v);
      c.scale(.45+s,.35+.68*Math.abs(cos(q*22+a)));
      c.beginPath();c.moveTo(-4.8,0);c.bezierCurveTo(1,-4,6,-3,4,0);
      c.bezierCurveTo(6,3,1,4,-4.8,0);
      c.fillStyle=i%2?'#ffd2da':'#ff9cc2';c.fill();c.restore();
    }
  }
  const renderers={frost,storm,fire,stars,sakura};
  function draw(canvas,key,ms){
    const c=canvas.getContext('2d');
    const unit=canvas.height/52,w=canvas.width/unit,t=(ms%8000)/8000;
    c.save();c.scale(unit,unit);
    renderers[key](c,w,t,t*tau);
    // Keep the middle of the row luminous, shade the labels at either end.
    c.fillStyle=grad(c.createLinearGradient(0,0,w,0),'#050b1c69','#070c205d','#05082107','#05082108','#050b1c78');
    c.fillRect(0,0,w,52);c.restore();
  }
  return {names,draw};
})();

// A single canvas follows the local row, or moves to the Appearance preview.
// Only the clipping container changes width as combat values change.
function personalArtwork(){
  const canvas=document.createElement('canvas');
  canvas.className='barArt';
  canvas.setAttribute('aria-hidden','true');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let fill=null,key='',motion=false,visible=false,frame=0,last=-Infinity;
  function stop(){
    cancelAnimationFrame(frame);frame=0;
  }
  function tick(now){
    if(now-last>=1000/24){
      barThemes.draw(canvas,key,now);last=now;
    }
    frame=requestAnimationFrame(tick);
  }
  function refresh(){
    stop();
    if(!fill || document.hidden) return;
    const row=fill.parentElement,ratio=Math.min(2,window.devicePixelRatio||1);
    const w=Math.round(row.clientWidth*ratio),h=Math.round(row.clientHeight*ratio);
    if(!w || !h) return;
    if(canvas.width!==w || canvas.height!==h){
      canvas.width=w;canvas.height=h;
    }
    canvas.style.width=row.clientWidth+'px';
    const moving=motion && !reduced.matches;
    last=performance.now();
    barThemes.draw(canvas,key,moving?last:1550);
    if(visible && moving) frame=requestAnimationFrame(tick);
  }
  const resize=new ResizeObserver(refresh);
  const viewport=new IntersectionObserver(entries=>{
    for(const entry of entries) if(entry.target===fill){
      visible=entry.isIntersecting;
      refresh();
    }
  });
  reduced.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  return (target,theme,animate)=>{
    const next=theme==='standard'?null:target;
    if(next===fill && theme===key && animate===motion)return;
    if(next!==fill){
      viewport.disconnect();resize.disconnect();visible=false;
      if(fill){
        fill.parentElement.classList.remove('themed');
        canvas.remove();
      }
      fill=next;
      if(fill){
        fill.parentElement.classList.add('themed');
        fill.append(canvas);
        resize.observe(fill.parentElement);viewport.observe(fill);
      }
    }
    key=theme;motion=animate;
    refresh();
  };
}
