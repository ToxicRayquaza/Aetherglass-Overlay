"""Build an allowlisted install ZIP. Use a clean checkout with Python 3.10+."""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import zipfile

root = Path(__file__).resolve().parent
tag = re.search(r"const installedTag='(v\d+\.\d+\.\d+(?:-beta)?)';",
                (root/'src/updates.js').read_text(encoding='utf8'))[1]
files = """
Aetherglass.html Demo.html Records.html Borders.html
AetherglassControls.cs Forget-FFLogs-V2.cmd Start-FFLogs-V2.cmd
installer.js Update.cmd fflogs.js personal.js src/percentile.js
LICENSE README.md PRIVACY.md SECURITY.md NOTICE.md CHANGELOG.md
RELEASING.md pages.js src/offline.js tests/pages-browser.js tests/trust.test.js tests/desktop-browser.js desktop.js trust.js
""".split()
# Include editable sources and tests, with no recursive inclusion of user files.
files += ['build.js', 'package.py']
files += ['src/'+x for x in """
art.js audio.js board.js borders.js demo.js live.js meter.css meter.html
model.js raid.js records.js showcase.html studio.css studio.js themes.js
updates.js view.js windows.js
""".split()]
files += ['tests/'+x for x in """
ControlsHarness.cs alliance-browser.js alliance.test.js borders-browser.js browser.js
fflogs.test.js metrics.test.js model.test.js quality-browser.js raid-browser.js
records-browser.js records.test.js studio-browser.js themes-browser.js
installer.test.js updates-browser.js updates.test.js automatic-browser.js windows-browser.js layout-browser.js fit-browser.js
""".split()]

def check(name, data):
    content = data.decode('utf8')
    patterns = [
        r'-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----',
        r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{30,}|AKIA[A-Z0-9]{16})',
        r'(?i)(?:api_key|client_secret|authorization)\s*[:=]\s*[\x22\x27]?[a-z0-9_-]{24,}',
        r'(?i)(?:/(?:Users|home|workspace)/|[A-Z]:\\Users\\)',
        r'[\w.-]+@[\w.-]+\.[a-zA-Z]{2,}',
    ]
    if any(re.search(pattern, content) for pattern in patterns):
        raise SystemExit('Potential sensitive material in '+name)

if __name__ == '__main__':
    subprocess.run(['node','build.js'], cwd=root, check=True)
    subprocess.run(['node','--test',*sorted(x for x in files if x.endswith('.test.js'))], cwd=root, check=True)
    payload = {}
    for name in sorted(files):
        path = root/name
        if path.resolve() != path or not path.is_file():
            raise SystemExit('Unexpected path: '+name)
        data = path.read_bytes().replace(b'\r\n',b'\n')
        if name.endswith('.cmd'):
            data = data.replace(b'\n',b'\r\n')
        check(name, data)
        payload[name] = data
    dist = root/'dist'
    dist.mkdir(exist_ok=True)
    archive = dist/('Aetherglass-'+tag+'.zip')
    with zipfile.ZipFile(archive,'w') as z:
        for name,data in payload.items():
            info = zipfile.ZipInfo('Aetherglass/'+name)
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED)
    digest = hashlib.sha256(archive.read_bytes()).hexdigest()
    # Pre-1.5 local installers require a different file list and launcher.
    if tag == 'v1.5.0':
        (dist/'SHA256SUMS.txt').write_text(digest+'  '+archive.name+'\n',encoding='ascii')
        print(archive.name, digest)
        raise SystemExit(0)
    runtime = json.loads(subprocess.check_output(['node','-p',"JSON.stringify(require('./installer').runtime)"],cwd=root))
    update = dist/('Aetherglass-'+tag+'.json')
    update.write_bytes(json.dumps({'format':1,'version':tag,
        'files':{name:payload[name].decode('utf8') for name in runtime}},
        ensure_ascii=False,separators=(',',':')).encode())
    second = hashlib.sha256(update.read_bytes()).hexdigest()
    (dist/'SHA256SUMS.txt').write_bytes((digest+'  '+archive.name+'\n'+second+'  '+update.name+'\n').encode())
    print(archive.name, digest)
