"""Human Content decisions are independent of scheduling and publication receipts."""
import hashlib
import json
from datetime import datetime

FIELDS = ('title', 'body', 'channel', 'photo', 'photos', 'hashtags', 'link')

def digest(row):
    raw = json.dumps([row.get(k) for k in FIELDS], ensure_ascii=False, separators=(',', ':'))
    return hashlib.sha256(raw.encode('utf-8')).hexdigest()

def instant(value):
    try:
        return datetime.fromisoformat(str(value).replace('Z', '+00:00')).timestamp()
    except (ValueError, TypeError):
        return 0

def rows(values, folder):
    ledger = folder / 'approvals.json' if folder else None
    decisions = json.loads(ledger.read_text('utf-8-sig')).get('docs', {}) if ledger and ledger.exists() else {}
    result = {}
    for key, source in values.items():
        row = dict(source)
        if str(row.get('status', '')).lower() == 'waiting on meta token':
            row.update(status='approved', metaStatus=row.get('metaStatus') or 'waiting on Meta token')
        decision = decisions.get(key)
        if (decision and decision.get('digest') == digest(row)
                and instant(decision.get('at')) >= instant(row.get('reviewedAt'))
                and instant(row.get('reapprovalRequiredAt')) <= instant(decision.get('at'))):
            row.update(decision['patch'], reviewedAt=decision['at'])
        result[key] = row
    return result

def publication(row):
    platform = str(row.get('channel','')).strip().casefold()
    if platform in ('facebook','instagram') and row.get('metaPublicationVerified') is not True:
        return None
    when = row.get('publishedAt') or row.get('postedAt')
    link = row.get('publishedUrl') or row.get('permalink') or row.get('url')
    if instant(when) and str(link).startswith('https://'):
        return {'at': when, 'url': link, 'channel': row.get('channel')}
    return None
