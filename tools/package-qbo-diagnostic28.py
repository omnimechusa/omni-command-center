"""Build an isolated QBO diagnostic overlay on the known staging-5 package.

This leaves concurrent media/schema work untouched. It is never a production
release candidate and never enables a board, timer, alert or accounting write.
"""
import datetime as dt
import hashlib
import json
from pathlib import Path
import zipfile

ROOT = Path(__file__).resolve().parents[1]
HUB = ROOT/'hub'
OUT = Path('C:/OmniAgent/local/hub-packages28')
BASE = OUT/'hub-stage-20261217T104540Z-4d3f8bdca687.zip'
EXPECTED = '36d998b78a3f7691529256b2c651aff2979a51b2cf383d1c14bce0d836c48aa5'


def sha(data):
    return hashlib.sha256(data).hexdigest()


def overlays():
    paths = [HUB/'src/jobs/integration.mjs']
    paths.extend((HUB/'src/jobs').glob('qbo*.mjs'))
    paths.extend(path for path in (HUB/'src/jobs/qbo-legacy').rglob('*') if path.is_file())
    return {path.relative_to(HUB).as_posix(): path.read_bytes() for path in sorted(set(paths))}


def main():
    if sha(BASE.read_bytes()) != EXPECTED:
        raise RuntimeError('Known diagnostic base package digest differs')
    changed = overlays()
    stamp = dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ')
    destination = OUT/('hub-qbo-diagnostic-'+stamp+'.zip')
    release = {'kind': 'private-QBO-diagnostic-only', 'basePackageSHA256': EXPECTED,
               'builtAt': stamp, 'productionApproved': False,
               'concurrentSchemaOrMediaEditsIncluded': False,
               'overlayHashes': {name: sha(raw) for name, raw in changed.items()}}
    with zipfile.ZipFile(BASE) as source, zipfile.ZipFile(destination, 'x', zipfile.ZIP_DEFLATED, compresslevel=6) as target:
        for info in source.infolist():
            if info.filename in changed or info.filename == 'release28.json':
                continue
            target.writestr(info, source.read(info))
        for name, raw in changed.items():
            target.writestr(name, raw)
        target.writestr('release28.json', json.dumps(release, indent=2))
    if overlays() != changed:
        raise RuntimeError('QBO source changed during packaging; retained ZIP must not deploy')
    receipt = {**release, 'path': str(destination), 'packageSHA256': sha(destination.read_bytes()),
               'bytes': destination.stat().st_size, 'overlaySourceStable': True}
    destination.with_suffix('.receipt.json').write_text(json.dumps(receipt, indent=2), encoding='utf-8')
    (OUT/'latest-qbo-diagnostic.json').write_text(json.dumps(receipt, indent=2), encoding='utf-8')
    print(json.dumps({key: receipt[key] for key in ['path', 'packageSHA256', 'bytes', 'productionApproved', 'overlaySourceStable']}))


if __name__ == '__main__':
    main()
