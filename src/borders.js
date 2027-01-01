// Job emblems stay still. Frames and their particles use local SVG coordinates
// centered at (16,16). No timers or per-frame DOM writes are needed.
const borders=(()=>{
  const names={off:'Off',snow:'Snowfall',rime:'Rime',solar:'Sunburst',ivy:'Ivy',orbit:'Orbit',
    tide:'Tide',ember:'Phoenix',gear:'Clockwork',rose:'Rose',pulse:'Circuit',wisp:'Soulfire'};
  function create(job,style) {
    const svg=icon(job,true);
    if(style==='off'||!Object.hasOwnProperty.call(names,style))return svg;
    svg.dataset.border=style;
    svg.setAttribute('viewBox','-8 -8 48 48');
    const add=(parent,tag,attrs)=>{
      const n=document.createElementNS(svg.namespaceURI,tag);
      for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
      parent.append(n);
      return n;
    };
    const root=add(svg,'g',{class:'rim','stroke-linejoin':'round','stroke-linecap':'round',fill:'#fff'});
    const group=(parent,cls='',transform='')=>add(parent,'g',{class:cls,transform});
    const place=(parent,x,y,angle=0)=>group(parent,'','translate('+x+' '+y+') rotate('+angle+')');
    const path=(parent,d,fill='#fff',attrs={})=>add(parent,'path',{d,fill,...attrs});
    const line=(parent,d,stroke,width=1,attrs={})=>path(parent,d,'none',{stroke,'stroke-width':width,...attrs});
    const dot=(parent,cx,cy,r,fill='#fff')=>add(parent,'circle',{cx,cy,r,fill});
    const repeat=(parent,n,fn,start=0)=>{
      for(let i=0;i<n;i++)fn(group(parent,'','rotate('+(start+i*360/n)+' 16 16)'),i);
    };
    const sides=fn=>{fn(group(root));fn(group(root,'','translate(32 0) scale(-1 1)'))};
    const tint=(...colors)=>{
      const id='rimPaint'+(++serial);
      const gradient=add(svg.querySelector('defs'),'linearGradient',{id,x1:0,y1:0,x2:0,y2:1});
      colors.forEach((color,i)=>add(gradient,'stop',{offset:i/(colors.length-1),'stop-color':color}));
      return 'url(#'+id+')';
    };
    // Desynchronize neighboring players even if they share a job and style.
    const phase=(serial*.381966 % 1)*3;
    // Fixed positions double as the still artwork when motion is disabled.
    const particle=(parent,kind,x,y,i,angle=0)=>{
      const n=group(place(parent,x,y,angle),'mote '+kind);
      n.style.animationDelay=-(phase+.18+i*.637)+'s';
      return n;
    };
    const glint=(parent,size,color)=>{
      const g=group(parent,'','scale('+size+')');
      dot(g,0,0,3,color+'50');
      path(g,'M0 -5Q.5 -.5 4 0Q.5 .5 0 5Q-.5 .5 -4 0Q-.5 -.5 0 -5',color);
      dot(g,0,0,1);
    };
    const ring='M16 -2A18 18 0 1 1 16 34A18 18 0 1 1 16 -2';
    switch(style){
      case 'snow': {
        const snowWhite='#fff';
        // Apply the halo only to the ring so the crest and moving flakes stay crisp.
        const rim=add(root,'circle',{cx:16,cy:16,r:18,fill:'none',stroke:snowWhite,'stroke-width':1.45});
        rim.style.filter='drop-shadow(0 0 1.6px rgba(255,255,255,.65))';
        for(let i=0;i<16;i++){
          const x=i%2?32+i%5:-i%5,y=(i*13)%33;
          const flurry=particle(root,i%3?'snowDust':'snowFlake',x,y,i);
          if(i%3)dot(flurry,0,0,i%2?1.5:1.3,'#f7fcff');
          else {
            dot(flurry,0,0,3.6,'#bdeaff5e');
            line(flurry,'M0 -3.1V3.1M-2.7 -1.55L2.7 1.55M-2.7 1.55L2.7 -1.55',snowWhite,1.45);
          }
        }
        for(let i=0;i<5;i++){
          const gust=particle(root,'snowGust',4+i*6,i%2?-4:34,i);
          dot(gust,0,0,1.3,snowWhite);
        }
        break;
      }
      case 'rime': {
        const ice=tint('#efffff','#4deaff','#1466df','#b1fcff');
        repeat(root,4,g=>{
          path(g,'M-6 -7L3 -2L8 -5L7 0L0 8L-5 9L-2 3Z',ice,{stroke:'#a2efff','stroke-width':.65});
          path(g,'M-6 -7L2 2L-2 3ZM3 -2L8 -5L2 2Z','#e1ffff');
          path(g,'M-6 -7L3 -2L2 2ZM-5 9L2 2L0 8Z','#259bff');
          path(g,'M6 0L11 -3L14 -1L17 -7L21 -1L24 -3L27 0L23 2H9Z',ice);
          line(g,'M8 1L16 0L17 -6L18 0L24 1','#fff',.9);
        });
        repeat(root,8,(g,i)=>{
          const shard=particle(g,'iceShard',16,-3,i);
          if(i%2)glint(shard,.85,'#dbffff');
          else path(shard,'M0 -3L1.5 0L0 2L-1.5 0Z','#fff');
        });
        break;
      }
      case 'solar': {
        const gold=tint('#fffde2','#ffb22e','#fc5a08');
        repeat(group(root,'rimSpin'),16,(g,i)=>{
          path(g,i%2?'M13 0L16 -5L19 0Z':'M12 1L16 -8L20 1Z',i%2?'#ff780a':gold);
          if(!(i%2))path(g,'M16 -7L17.5 -1H16Z');
        });
        const corona='M16 -1A17 17 0 1 1 16 33A17 17 0 1 1 16 -1';
        line(root,corona,'#f57f05',3.2);
        line(root,corona,'#fff8a9',1.4);
        repeat(root,8,(g,i)=>glint(particle(g,'sunFlare',16,-3,i),.84,'#fff799'),22.5);
        break;
      }
      case 'ivy': {
        // Open laurel with paired, veined leaves and drifting pollen.
        const green=tint('#e6ff85','#78da36','#087344');
        sides(g=>{
          line(g,'M19 36Q-15 28 7 1','#277634',3.5);
          line(g,'M18 36Q-14 28 7 1','#ccfb79',1.2);
          const branch=group(g,'rimSway');
          for(const [x,y,a] of [[11,34,-72],[4,30,-49],[0,23,-30],[-1,16,-13],[1,9,18],[5,4,49]]){
            const leaf=place(branch,x,y,a);
            path(leaf,'M0 0Q-7 -3 0 -11Q6 -4 0 0Z',green);
            line(leaf,'M0 0Q-1 -4 0 -8','#e2ff8e',.85);
          }
          dot(g,4,30,1.9,'#ffb437');dot(g,7,32,1.4,'#fff08e');
        });
        for(let i=0;i<8;i++){
          const firefly=particle(root,'pollen',i%2?33:0,(i*9)%33,i);
          dot(firefly,0,0,3,'#e2ff5c44');dot(firefly,0,0,1.35,'#fcff9a');
        }
        break;
      }
      case 'orbit': {
        // Oblique comet tracks, with their far arcs hidden by the enamel.
        const track=group(root,'','rotate(-36 16 16)');
        const tail='M-7 16Q-7 10 2 8M30 8Q39 10 39 16Q39 22 31 24M1 24Q-7 21 -7 16';
        line(track,tail,'#8355fd',4);
        line(track,tail,'#e1bbff',1.4);
        line(track,tail,'#f5e1ff',2.8,{class:'mote comet',pathLength:100,'stroke-dasharray':'2 48'});
        path(root,'M9 -6A7 7 0 1 0 13 4Q3 5 9 -6','#ffe9a9');
        line(root,'M16 -2Q23 -4 27 0M8 32Q13 37 24 33','#a483ff',1.6);
        [[-2,11],[18,-4],[32,22],[29,31],[20,35],[-3,21]].forEach(([x,y],i)=>
          glint(particle(root,'starlight',x,y,i),i%2?.65:1,'#ffcbff'));
        break;
      }
      case 'tide': {
        const sea=tint('#63ffe3','#028fc9','#0849a4');
        repeat(group(root,'rimFlow'),3,g=>{
          path(g,'M-4 24C-9 8 2 -7 17 -5C24 -4 24 4 17 3C21 0 14 -2 9 1Q0 5 -4 24Z',sea);
          path(g,'M-4 19Q-4 -3 15 -4C25 -4 24 5 17 3C21 2 21 -1 17 -1Q2 -3 -4 19','#92fff2');
          path(g,'M1 3Q13 -9 21 -2Q14 -5 9 0L9 -2Z');
        });
        for(let i=0;i<9;i++){
          const b=particle(root,'bubble',i%2?32+i%4:-(i%4),1+i*4,i);
          add(b,'circle',{cx:0,cy:0,r:i%3?1.6:2.5,stroke:'#b6ffff',fill:'#109ce790','stroke-width':.9});
          dot(b,-.65,-.65,.7);
        }
        break;
      }
      case 'ember': {
        const flame=tint('#ffea65','#ff6100','#e81413','#950733');
        sides(g=>{
          const wing=group(g,'rimFire');
          wing.style.animationDelay=-phase+'s';
          path(wing,'M16 38L5 33L-5 23L0 25Q-8 19 -7 10L-2 16Q-6 6 0 -7Q0 3 5 6Q0 16 3 23L9 31Z',flame);
          path(wing,'M16 37Q-2 30 -5 17L1 23Q-4 10 0 1Q-1 11 3 14Q0 25 16 37','#ffbd1c');
          path(wing,'M16 36L5 28L1 19L6 26Z','#fff9aa');
          path(g,'M11 32L16 30V39Z','#ff4b00');
        });
        for(let i=0;i<12;i++){
          const spark=particle(root,'cinder',i%2?31+i%6:1-i%6,(i*7)%29,i);
          dot(spark,0,0,2.4,'#ff661e70');
          path(spark,'M0 -3L1.5 0L0 2L-1 1Z',i%3?'#ffeb61':'#ff5c16');
        }
        break;
      }
      case 'gear': {
        const brass=tint('#fff4bd','#c88138','#76421e');
        const wheel=group(root,'rimClock');
        repeat(wheel,12,g=>{
          path(g,'M12 -1L13 -6H19L20 -1Z',brass,{stroke:'#753d17','stroke-width':.6});
          line(g,'M14 -5H18','#fff3cb',1);
        });
        line(root,ring,brass,4.1);
        line(root,ring,'#503421',1.4,{'stroke-dasharray':'2 2'});
        repeat(root,2,g=>{
          const cog=group(place(g,1,1),'smallCog');
          dot(cog,0,0,5.2,'#422817');
          add(cog,'circle',{cx:0,cy:0,r:4.8,fill:'none',stroke:'#ffdd81','stroke-width':3.8,'stroke-dasharray':'2 1.77'});
          dot(cog,0,0,2.4,brass);
        });
        repeat(root,6,(g,i)=>{
          const sparks=particle(g,'weld',16,-4,i);
          line(sparks,'M-1 1L-3 -2M1 0L2 -3','#ffffce',1.3);
        },15);
        break;
      }
      case 'rose': {
        const pink=tint('#ffdbe3','#ff468b','#ab074b');
        repeat(root,2,g=>{
          line(g,'M1 21Q-10 -8 21 0Q29 0 32 9','#a12860',2.5);
          path(g,'M0 5Q-8 8 -4 17Q2 15 0 5M6 0Q8 -7 19 -5Q14 2 6 0','#2ac089');
          const bloom=group(place(g,1,1),'rimBloom');
          dot(bloom,0,0,7,'#a61b57');
          for(let i=0;i<5;i++){
            const petal=place(bloom,0,0,i*72);
            path(petal,'M0 2C-9 -4 -1 -11 4 -6Q-1 -5 0 2Z',pink);
          }
          line(bloom,'M-3 0Q0 -5 3 -1Q4 4 -1 3Q-3 1 0 0','#ffe4c0',1.3);
        });
        for(let i=0;i<7;i++){
          const p=particle(root,'petal',i%2?-2:34,(i*11)%35,i);
          path(p,'M-2 -3Q0 -2 2 -3Q4 0 0 3Q-4 0 -2 -3',pink);
        }
        break;
      }
      case 'pulse': {
        repeat(root,4,(g,i)=>{
          const trace='M-4 13V-3H8L13 2H20M1 17V8L6 3H9';
          line(g,trace,'#006184',3.2);
          line(g,trace,'#1defff',1.35);
          const pulse=line(g,trace,'#ecffff',2.8,{class:'mote packet',pathLength:100,'stroke-dasharray':'4 6 12 78'});
          pulse.style.animationDelay=-(phase+i*.38)+'s';
          path(g,'M-6 -5H-2V-1H-6Z','#baff38');
          dot(g,20,2,1.7,'#c6ffec');
          dot(g,1,17,1.7,'#49ffce');
          line(g,'M12 -4H15M19 -4H21','#17cef6',1.8);
        });
        break;
      }
      case 'wisp': {
        const aura=tint('#c956ff','#8e44ff','#491bc0');
        repeat(group(root,'rimFlow'),3,g=>{
          path(g,'M-1 13Q1 -7 22 -6C13 -4 21 -4 29 0C36 7 25 11 23 5Q17 -3 6 4L10 0Z',aura);
          path(g,'M7 1Q20 -6 28 2C35 9 22 10 24 3Q20 -1 7 1','#f0abff');
          dot(g,27,5,2.3,'#ecffff');
        });
        repeat(root,9,(g,i)=>{
          const spirit=particle(g,'soul',16,-3,i);
          dot(spirit,0,0,3.5,'#ac65ff59');
          path(spirit,'M-1 2Q-4 0 1 -4Q0 -2 2 0Q3 3 -1 2',i%2?'#aefaff':'#ffaeff');
          dot(spirit,0,1,1);
        });
        break;
      }
    }
    return svg;
  }
  return {names,create};
})();
