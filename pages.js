// Generate only public assets. Reuse a clean checkout of gh-pages to retain version history.
const fs=require('node:fs'),path=require('node:path');
const {installedTag:tag,releaseNumber,newerTag}=require('./src/updates');
const root=process.argv[2]||'dist/site';
const dir=path.join(root,'versions',tag);
fs.mkdirSync(dir,{recursive:true});
const versions=fs.readdirSync(path.dirname(dir)).filter(x=>releaseNumber(x)).sort((a,b)=>newerTag(a,b)?-1:1);
if(versions[0]!==tag)throw Error('Refusing to publish an older default');
for(const name of ['Aetherglass.html','Records.html']){
  const source=fs.readFileSync(name,'utf8');
  fs.writeFileSync(path.join(dir,name),source);
  const entry=name==='Records.html'?name:'index.html';
  fs.writeFileSync(path.join(root,entry),'<!doctype html><meta charset="utf-8"><title>Aetherglass</title><script>\n'+
    'let version='+JSON.stringify(tag)+';\n'+
    'try{const saved=localStorage.getItem("ag-pages-version");if(/^v\\d{1,6}\\.\\d{1,6}\\.\\d{1,6}(-beta)?$/.test(saved))version=saved}catch{}\n'+
    'location.replace("versions/"+version+"/'+name+'"+location.search);\n</script>');
}
for(const name of ['Demo.html','Borders.html','LICENSE','NOTICE.md'])fs.copyFileSync(name,path.join(root,name));
fs.writeFileSync(path.join(root,'version.json'),JSON.stringify(versions));
fs.writeFileSync(path.join(root,'.nojekyll'),'');
fs.copyFileSync('src/offline.js',path.join(root,'offline.js'));
