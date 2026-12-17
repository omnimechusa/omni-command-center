"""Read-only physical preservation check; private paths never enter public rows.

Existence is evidence of a retained home, not proof of functional parity. Missing
files remain unresolved; a relocation counts only with an actual move receipt.
"""
import argparse
from collections import Counter
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path


def key(value):
    return os.path.normcase(os.path.abspath(value))


def native_path(value):
    absolute = os.path.abspath(value)
    if os.name == 'nt' and not absolute.startswith('\\\\?\\'):
        absolute = '\\\\?\\UNC\\' + absolute[2:] if absolute.startswith('\\\\') else '\\\\?\\' + absolute
    return Path(absolute)


def exists(value):
    return native_path(value).exists()


def check(baseline, receipts, private_out, public_out):
    original = Path(baseline).read_bytes()
    inventory = json.loads(original.decode('utf-8-sig'))
    moves = []
    for receipt in receipts:
        data = json.loads(Path(receipt).read_text('utf-8-sig'))
        for row in data.get('completed', []):
            moves.append((Path(row['source']), Path(row['destination']), str(receipt)))
    # RAW27 was moved atomically on this volume and verified independently.
    co = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    proof = Path('C:/OmniAgent/raw27-fix/move-proof.json')
    if proof.exists():
        p = json.loads(proof.read_text('utf-8-sig'))
        if not p.get('errors') and p.get('files') == p.get('expectedFiles') and p.get('bytes') == p.get('expectedBytes'):
            moves.append((co/'boards/parking/raw27', Path('C:/OmniAgent/local-data/raw27'), str(proof)))
    move_index = {key(old):(new, receipt) for old, new, receipt in moves}
    private_rows, public_rows = [], []
    for category in ('repositoryFiles', 'outputFiles', 'syncedProcedures'):
        for row in inventory.get(category, []):
            source = Path(row['sourcePath'])
            current = source
            evidence = None
            status = 'retained-home'
            if not exists(source):
                status = 'unresolved-missing'
                for ancestor in (source, *source.parents):
                    relocation = move_index.get(key(ancestor))
                    if relocation is None:continue
                    new, receipt = relocation
                    relative = source.relative_to(ancestor)
                    current = new/relative
                    if exists(current):
                        status, evidence = 'moved-verified-home', receipt
                        break
                if status == 'unresolved-missing' and source.parent.name == 'todo-actions':
                    processed = source.parent.parent/'todo-actions-done'/source.name
                    if exists(processed):
                        value = json.loads(native_path(processed).read_text('utf-8-sig'))
                        if isinstance(value, dict) and value.get('action') and native_path(processed).stat().st_size == row.get('bytes'):
                            current, status = processed, 'moved-existing-queue-lifecycle-home'
                            evidence = 'Exact request filename, valid action JSON and original byte count found in existing todo-actions-done. This verifies its home, not task execution success or who moved it.'
            result = {'category': category, 'rowKey': row['rowKey'], 'source': str(source), 'current': str(current), 'homeStatus': status, 'moveReceipt': evidence}
            try:
                size = native_path(current).stat().st_size
                result['sizeState'] = 'same' if size == row.get('bytes') else 'changed'
                result['currentBytes'] = size
                if category == 'repositoryFiles' and row.get('sha256'):
                    result['contentState'] = 'same' if hashlib.sha256(current.read_bytes()).hexdigest() == row['sha256'] else 'changed'
            except OSError as error:
                result['statError'] = type(error).__name__
                result['homeStatus'] = 'unresolved-stat-error'
            private_rows.append(result)
            public_rows.append({'category': category, 'rowId': hashlib.sha256((category+'\0'+str(row['rowKey'])).encode()).hexdigest(), 'homeStatus': result['homeStatus'], 'sizeState': result.get('sizeState'), 'contentState': result.get('contentState')})
    counts = dict(Counter(r['homeStatus'] for r in public_rows))
    result = {'at': datetime.now(timezone.utc).isoformat(), 'baselineSHA256': hashlib.sha256(original).hexdigest(), 'rows': public_rows, 'counts': counts, 'functionalParityCertified': False, 'unresolvedIsFailure': True, 'scope': 'Physical repository/output/procedure homes only; routes, controls, writers, contracts and live acceptance are separate checks. Changed content is not silently marked identical.'}
    Path(private_out).parent.mkdir(parents=True, exist_ok=True)
    Path(private_out).write_text(json.dumps({**result, 'rows': private_rows}, indent=2), encoding='utf-8')
    Path(public_out).parent.mkdir(parents=True, exist_ok=True)
    Path(public_out).write_text(json.dumps(result, separators=(',', ':')), encoding='utf-8')
    unresolved = sum(value for status, value in counts.items() if status.startswith('unresolved-'))
    print(json.dumps({'rows': len(public_rows), 'counts': counts, 'unresolved': unresolved, 'functionalParityCertified': False}))
    return unresolved == 0


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--baseline', default='C:/OmniAgent/runner/evidence28/inventory28-full.private.json')
    parser.add_argument('--move-receipt', action='append', default=[])
    parser.add_argument('--private-out', default='C:/OmniAgent/local/inventory28/recheck.private.json')
    parser.add_argument('--public-out', default='C:/OmniAgent/local/inventory28/recheck.public.json')
    args = parser.parse_args()
    raise SystemExit(0 if check(args.baseline, args.move_receipt, args.private_out, args.public_out) else 1)
