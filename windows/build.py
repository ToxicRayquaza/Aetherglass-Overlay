"""Build the single-file x64 .NET Framework Windows helper from the project root."""
import gzip, hashlib, os, subprocess, zipfile
from pathlib import Path
runtime=Path('runtime')
out=Path('dist/windows')
out.mkdir(parents=True,exist_ok=True)
digest=lambda b: hashlib.sha256(b).hexdigest()
archive=runtime/'node.zip'
if digest(archive.read_bytes())!='97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc':
    raise ValueError('Expected official node-v24.24.0-win-x64.zip')
with zipfile.ZipFile(archive) as z:
    for name in ['node.exe','LICENSE']:
        (runtime/name).write_bytes(z.read('node-v24.24.0-win-x64/'+name))
resources={'node.exe':runtime/'node.exe','NODE-LICENSE.txt':runtime/'LICENSE'}
for name in ['fflogs.js','personal.js','trust.js','desktop.js','src/percentile.js','Aetherglass.html','Records.html','Demo.html','LICENSE','NOTICE.md']:
    resources[name]=Path(name)
manifest=[]
args=[]
for i,(name,path) in enumerate(resources.items()):
    raw=path.read_bytes()
    packed=runtime/('resource'+str(i)+'.gz')
    packed.write_bytes(gzip.compress(raw,compresslevel=6,mtime=0))
    manifest.append(name+'|'+digest(raw))
    args.append('-resource:'+str(packed)+','+name)
payload=runtime/'Payload.cs'
payload.write_text('static class Payload { public const string Version="160-'+digest(str(manifest).encode())[:16]+'"; public static readonly string[] Files={"'+'","'.join(manifest)+'"}; }')
compiler=Path(os.environ['WINDIR'])/'Microsoft.NET'/'Framework64'/'v4.0.30319'/'csc.exe'
common=[str(compiler),'-nologo','-codepage:65001','-target:winexe','-platform:x64','-optimize+','-r:System.Windows.Forms.dll','-r:System.Drawing.dll','-r:System.Security.dll','windows/Helper.cs',str(payload)]
subprocess.run(common[:1]+['-out:'+str(out/'AetherglassHelper.exe')]+common[1:]+args,check=True)
print('Standalone EXE',digest((out/'AetherglassHelper.exe').read_bytes()))
