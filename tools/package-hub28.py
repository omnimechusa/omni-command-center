"""Build a bounded runtime-only Hub ZIP; no settings, tests, evidence or secrets.

Use the already tested source checkpoint, record any later runtime changes, and
refuse sources changing during packaging. No Azure operation is performed.
"""
from datetime import datetime, timezone
import hashlib
import json
from pathlib import Path
import subprocess
import zipfile


ROOT = Path(__file__).resolve().parents[1]
HUB = ROOT/'hub'
DEST = Path('C:/OmniAgent/local/hub-packages28')


def digest(raw):return hashlib.sha256(raw).hexdigest()


def sources():
    files=[HUB/name for name in ('host.json','package.json','package-lock.json')]
    for folder in ('src','schemas'):
        files.extend(p for p in (HUB/folder).rglob('*') if p.is_file())
    result={}
    for file in sorted(files):
        if file.is_symlink():raise RuntimeError('Runtime symlink refused')
        relative=file.relative_to(HUB).as_posix()
        if any(part.startswith('.env') or part in ('local.settings.json','__pycache__') for part in file.parts):raise RuntimeError('Private/runtime cache file refused')
        result[relative]=file.read_bytes()
    return result


def main():
    checkpoint=json.loads((ROOT/'docs/core28-ready.hashes.json').read_text('utf-8-sig'))
    before=sources();hashes={p:digest(raw) for p,raw in before.items()}
    tested={r['file']:r['sha256'] for r in checkpoint['sources']}
    changed=[p for p,h in hashes.items() if tested.get(p)!=h]
    missing=[p for p in tested if p not in hashes]
    if missing:raise RuntimeError('A tested runtime file is missing; packaging refused')
    tree=digest(json.dumps(hashes,sort_keys=True,separators=(',',':')).encode())
    dependency=HUB/'node_modules/@azure/functions/package.json'
    if not dependency.is_file():raise RuntimeError('Locked Hub runtime dependencies are not installed')
    stamp=datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    DEST.mkdir(parents=True,exist_ok=True)
    target=DEST/('hub-stage-'+stamp+'-'+tree[:12]+'.zip')
    release={'round':28,'boardVersion':62,'baseCommit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT,text=True).strip(),'workingTreeSnapshot':True,'sourceTreeSHA256':tree,'builtAt':stamp,'testedNode':checkpoint['node'],'testedCheckpoint':checkpoint['at'],'changedSinceTestedCheckpoint':changed,'productionApproved':False}
    with zipfile.ZipFile(target,'x',zipfile.ZIP_DEFLATED,compresslevel=6) as archive:
        for relative,raw in before.items():archive.writestr(relative,raw)
        for file in sorted((HUB/'node_modules').rglob('*')):
            if not file.is_file():continue
            if file.is_symlink():raise RuntimeError('Dependency symlink refused')
            relative=file.relative_to(HUB).as_posix()
            if any(part.startswith('.env') or part=='local.settings.json' for part in file.parts):raise RuntimeError('Private dependency file refused')
            archive.write(file,relative)
        archive.writestr('release28.json',json.dumps(release,indent=2))
    after={p:digest(raw) for p,raw in sources().items()}
    if after!=hashes:raise RuntimeError('Runtime changed during packaging; ZIP retained privately and must not deploy')
    with zipfile.ZipFile(target) as archive:
        for relative,expected in hashes.items():
            if digest(archive.read(relative))!=expected:raise RuntimeError('Packaged runtime digest mismatch')
        count=len(archive.namelist())
    receipt={**release,'path':str(target),'packageSHA256':digest(target.read_bytes()),'bytes':target.stat().st_size,'entries':count,'runtimeFiles':len(hashes),'sourceStableDuringBuild':True,'runtimeHashes':hashes}
    target.with_suffix('.receipt.json').write_text(json.dumps(receipt,indent=2),encoding='utf-8')
    (DEST/'latest.json').write_text(json.dumps(receipt,indent=2),encoding='utf-8')
    print(json.dumps({k:receipt[k] for k in ('path','packageSHA256','bytes','entries','runtimeFiles','changedSinceTestedCheckpoint','sourceStableDuringBuild','productionApproved')}))


if __name__=='__main__':main()
