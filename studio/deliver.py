"""Prepare local portable folders and source. A versioned destination protects older builds."""
from pathlib import Path
import zipfile, hashlib, sys, shutil, json
root = Path(__file__).resolve().parents[1]
version = sys.argv[1]
assert version.isalnum()
out = root / 'Delivery' / version
out.mkdir(parents=True, exist_ok=True)
main = 'Last Vespers'
def sha(file):
    h = hashlib.sha256()
    with file.open('rb') as s:
        for buf in iter(lambda:s.read(1024*1024),b''): h.update(buf)
    return h.hexdigest()
def zipdir(label, paths, base, folder, isolated=False):
    target = out/(main + ' - ' + label+'.zip')
    manifest={}
    with zipfile.ZipFile(target, 'x', compression=zipfile.ZIP_DEFLATED, compresslevel=5, strict_timestamps=False) as archive:
        for f in sorted(paths):
            if not f.is_file(): continue
            rel = f.relative_to(base)
            if isolated and (f.suffix in ['.wav','.dat','.bak','.pyc','.env'] or '__pycache__' in rel.parts): continue
            if isolated and not (rel.parts[0] in ['assets','src'] or rel.parts[0]=='qa' and len(rel.parts)==2 and f.suffix in ['.cjs','.json'] or rel.parts[0]=='studio' and (len(rel.parts)==2 or rel.parts[1] in ['tactics','world','cast']) or len(rel.parts)==1 and f.name in ['index.html','package.json','package-lock.json','main.cjs','preload.cjs','Credits.md','Guide.md','README.md']): continue
            name=(Path(folder)/rel).as_posix()
            archive.write(f,name,compress_type=zipfile.ZIP_STORED if f.suffix in ['.ogg','.jpg','.png','.webm','.mp4','.woff2'] else zipfile.ZIP_DEFLATED)
            manifest[name]=sha(f)
    with zipfile.ZipFile(target,'r') as archive:
        assert archive.testzip() is None
        if not isolated:
            assert 'Last Vespers/icudtl.dat' in manifest
            assert len(manifest)==sum(1 for f in base.rglob('*') if f.is_file())
            assert not (out/folder).exists()
            archive.extractall(out)
            for file,digest in manifest.items():assert sha(out/file)==digest
    (out/(label+' manifest.json')).write_text(json.dumps(dict(archive=target.name,sha256=sha(target),files=manifest),indent=2))
    print(target,len(manifest),'files',target.stat().st_size,'bytes')
if 'game' in sys.argv:
    release=root/'release'/version
    assert (release/(main+'.exe')).exists()
    zipdir('Windows x64',release.rglob('*'),release,main)
if 'source' in sys.argv:
    files=list(root.glob('*.*'))+list((root/'qa').glob('*.*'))
    for folder in ['studio','src','assets']:files.extend((root/folder).rglob('*'))
    zipdir('Studio',files,root,main+' Studio',True)
if 'sourcecheck' in sys.argv:
    with zipfile.ZipFile(out/(main+' - Studio.zip')) as z:
        assert not (out/(main+' Studio')).exists()
        z.extractall(out)

