"""Assemble the user ZIP from the verified Windows executable and an allowlist."""
from pathlib import Path
import hashlib,zipfile,re,sys
exe=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/windows/AetherglassHelper.exe')
files={'AetherglassHelper.exe':exe,'NODE-LICENSE.txt':Path('runtime/LICENSE')}
docs='README.md SECURITY.md NOTICE.md LICENSE PRIVACY.md CHANGELOG.md AetherglassControls.cs'.split()
for name in docs: files[name]=Path(name)
for name in docs+'desktop.js trust.js fflogs.js personal.js build.js pages.js installer.js Start-FFLogs-V2.cmd Forget-FFLogs-V2.cmd Update.cmd windows/Helper.cs windows/build.py windows/package.py'.split():
    files['source/'+name]=Path(name)
for folder in ['src','tests']:
    for f in sorted(Path(folder).iterdir()):
        if f.suffix in ['.cs','.js','.css','.html']:files['source/'+f.as_posix()]=f
for name in ['Demo.html','Aetherglass.html','Records.html','Borders.html']:
    files['source/'+name]=Path(name)
sums=[]
out=Path('dist/Aetherglass-v1.7.0-Windows-x64.zip')
with zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED) as z:
    for key,f in files.items():
        data=f.read_bytes()
        if f.suffix!='.exe' and re.search(rb'(?i)(?:[A-Z]:[\\/]Users[\\/]|/workspace/projects/[a-z0-9-]+|ghp_[a-z0-9]{25,}|github_pat_[a-z0-9_]{20,}|BEGIN (?:RSA |EC )?PRIVATE KEY)',data):
            raise ValueError(key)
        z.writestr(key,data)
        sums.append(hashlib.sha256(data).hexdigest()+'  '+key)
    z.writestr('SHA256SUMS.txt','\n'.join(sums)+'\n')
with zipfile.ZipFile(out) as z:
    assert not z.testzip()
    for name,path in files.items():assert z.read(name)==path.read_bytes()
print(len(files),'files verified',hashlib.sha256(out.read_bytes()).hexdigest())
