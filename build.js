// Run from the project root with Node 18+. Both pages work directly from disk.
const fs=require('node:fs');
const read=name=>fs.readFileSync('src/'+name,'utf8');
for(const demo of [false,true]){
  const html=read('meter.html').replace('/*STYLE*/',()=>read('meter.css')+'\n'+read('studio.css'))
    .replace('/*DEMO*/',String(demo))
    .replace('/*SCRIPT*/',()=>['model','art','borders','percentile','board','windows','audio','records','themes','raid','studio','updates','view',demo?'demo':'live'].map(file=>read(file+'.js')).join('\n'));
  fs.writeFileSync(demo?'Demo.html':'Aetherglass.html',html);
}

// The second MiniParse overlay only receives display events. No combat or FFLogs access.
const template=read('meter.html');
const card=template.slice(template.indexOf('<aside'),template.indexOf('</aside>')+8);
const receiver=read('windows.js').split('// Meter controls')[0];
fs.writeFileSync('Records.html',template.slice(0,template.indexOf('<main'))
  .replace('/*STYLE*/',()=>read('meter.css')).replace('FFXIV combat meter','Personal best')+
  card+'<script>\n'+receiver+'\nreceiveRecords();\n</script></body></html>');

// Self-contained gallery uses the same artwork and record renderer as the meter.
fs.writeFileSync('Borders.html',read('showcase.html')
  .replace('/*STYLE*/',()=>read('meter.css'))
  .replace('<!--CARD-->',()=>card)
  .replace('/*SCRIPT*/',()=>[read('art.js'),read('borders.js'),receiver].join('\n')));
