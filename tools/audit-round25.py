"""Read-only R25 source audit. Prints metadata, never board rows or secrets."""
from pathlib import Path
from datetime import datetime, timezone
import json
import re

ROOT = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
WRITERS = {
    'boards/maint/agreements.json': ('Omni Maintenance Pull', 'C:/OmniAgent/maint/pull.py'),
    'boards/maint/trips.json': ('Omni Maintenance Pull', 'C:/OmniAgent/maint/pull.py'),
    'boards/maint/parts.json': ('No current PC writer found; retained last-good legacy parts snapshot', 'Legacy parts publication; not written by current maint/pull.py'),
    'boards/maint/quotes.json': ('Omni Maintenance Pull', 'C:/OmniAgent/maint/pull.py'),
    'boards/metrics/team-departments.json': ('Omni Maintenance Pull; Scorecard upstream', 'C:/OmniAgent/maint/board_views.py'),
}


def audit():
    feeds = []
    for name, (task, writer) in WRITERS.items():
        file = ROOT / name
        value = json.loads(file.read_text(encoding='utf-8-sig'))
        rows = value.get('docs', value.get('departments', {}))
        feeds.append(dict(file=name, rows=len(rows), asOf=value.get('updatedAt', value.get('scorecard_as_of')),
                          modifiedAt=datetime.fromtimestamp(file.stat().st_mtime, timezone.utc).isoformat(),
                          writer=writer, task=task, exists=True))
    publish = ROOT.parents[1] / 'Accounting/Tom/JobBoard/publish'
    # ROOT = Documents/Open Construction Projects/Claude outputs.
    found = None
    for directory in sorted(publish.iterdir(), reverse=True):
        if not directory.is_dir():
            continue
        for name in ('board-data.txt', 'board-data.js'):
            file = directory / name
            if not file.exists() or not file.stat().st_size:
                continue
            text = re.sub(r'^\s*window\.__BOARD__\s*=\s*', '', file.read_text(encoding='utf-8-sig')).strip().rstrip(';')
            value = json.loads(text)
            found = dict(file=str(file.relative_to(ROOT.parents[1])).replace('\\', '/'), jobs=len(value.get('jobs', [])),
                         sourceDate=value.get('updatedAt', value.get('asOf', directory.name)))
            break
        if found:
            break
    latest = publish / '2026-12-14/status.json'
    status = json.loads(latest.read_text(encoding='utf-8-sig'))
    return dict(asOf=datetime.now(timezone.utc).isoformat(), feeds=feeds, ownerJobBoard=found,
                latestPublication=dict(date='2026-12-14', ok=status.get('ok'), error=status.get('error'),
                                       writer='Omni Job Board weekly / OmniJobBoard/runner.py'),
                scheduleMetadataExists=(ROOT / 'boards/infrastructure/feed-schedules.json').exists(),
                changes='None: audit only; existing data and business-source dates preserved')


if __name__ == '__main__':
    output = Path(__file__).resolve().parents[1] / 'docs/evidence-25/source-audit.json'
    output.parent.mkdir(parents=True, exist_ok=True)
    value = audit()
    output.write_text(json.dumps(value, indent=2) + '\n', encoding='utf-8')
    print('Verified', len(value['feeds']), 'operating files; last-good Job Board has', value['ownerJobBoard']['jobs'], 'jobs. No source writes.')
