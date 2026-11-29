"""Command Center QuickBooks feed (ORG-031, 11/29/26).
Builds boards/finance/qbo/feed.json for the phone app + desktop board from saved QuickBooks connector outputs.
Usage: python3 qbo_feed.py --inv inv1.json [inv2.json ...] [--bills bills.json] [--today YYYY-MM-DD] --out feed.json
  inv*.json  = raw JSON results of qbo_sales_get_invoices (any date ranges; duplicates are merged by id)
  bills.json = JSON list of open bills [{vendor, ref, date, due, open}] (from qbo_billpay_get_bills pages, status unpaid)
Reads only; never writes QuickBooks."""
import json, sys, argparse, datetime as dt
ap = argparse.ArgumentParser()
ap.add_argument('--inv', nargs='+', required=True)
ap.add_argument('--bills')
ap.add_argument('--today')
ap.add_argument('--out', required=True)
a = ap.parse_args()
today = dt.date.fromisoformat(a.today) if a.today else dt.date.today()
D = lambda s: dt.date.fromisoformat(s[:10])
def wk(d):  # Monday of that week
    return (d - dt.timedelta(days=d.weekday())).isoformat()
def bucket(days):
    return 'Current' if days <= 0 else '1-30' if days <= 30 else '31-60' if days <= 60 else '61-90' if days <= 90 else '91+'
seen = {}
for f in a.inv:
    j = json.load(open(f))
    for x in (j.get('data') or j if isinstance(j, list) else j.get('data', [])):
        seen[x['id']] = x
inv = []
for x in seen.values():
    bal = float(x.get('balance_amount') or 0)
    if abs(bal) < 0.005:
        continue
    due = D(x.get('due_date') or x['txn_date'])
    days = (today - due).days
    inv.append({'c': (x.get('contact') or {}).get('display_name', ''), 'num': x.get('reference_number') or '',
                'date': x['txn_date'], 'due': due.isoformat(), 'open': round(bal, 2), 'late': max(days, 0), 'b': bucket(days)})
inv.sort(key=lambda r: r['due'])
def summ(rows, key):
    b = {k: 0.0 for k in ['Current', '1-30', '31-60', '61-90', '91+']}
    for r in rows: b[r['b']] += r['open']
    past = sum(v for k, v in b.items() if k != 'Current')
    weeks = {}
    for r in rows:
        if r['b'] == 'Current':
            w = wk(D(r['due'])); weeks.setdefault(w, [0.0, 0]); weeks[w][0] += r['open']; weeks[w][1] += 1
    by = {}
    for r in rows:
        if r['b'] != 'Current':
            by.setdefault(r[key], [0.0, 0, 0]); by[r[key]][0] += r['open']; by[r[key]][1] += 1; by[r[key]][2] = max(by[r[key]][2], r['late'])
    return {'total': round(sum(b.values()), 2), 'buckets': {k: round(v, 2) for k, v in b.items()}, 'pastDue': round(past, 2),
            'pastDueCount': sum(1 for r in rows if r['b'] != 'Current'),
            'dueByWeek': [{'week': w, 'amt': round(v[0], 2), 'n': v[1]} for w, v in sorted(weeks.items())],
            'pastDueBy': sorted([{'name': k, 'amt': round(v[0], 2), 'n': v[1], 'maxLate': v[2]} for k, v in by.items()], key=lambda z: -z['amt'])}
out = {'asOf': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'today': today.isoformat(),
       'source': 'QuickBooks connector (read-only): open invoices (qbo_sales_get_invoices) + open bills (qbo_billpay_get_bills). Due-date based; past due = due date before today.',
       'ar': dict(summ(inv, 'c'), invoices=inv)}
if a.bills:
    bl = []
    for x in json.load(open(a.bills)):
        due = D(x['due']); days = (today - due).days
        bl.append({'v': x['vendor'], 'num': x.get('ref', ''), 'date': x.get('date', ''), 'due': due.isoformat(), 'open': round(float(x['open']), 2), 'late': max(days, 0), 'b': bucket(days)})
    bl.sort(key=lambda r: r['due'])
    out['ap'] = dict(summ(bl, 'v'), bills=bl)
json.dump(out, open(a.out, 'w'), separators=(',', ':'))
s = out['ar']; print('AR open', s['total'], 'past due', s['pastDue'], 'in', s['pastDueCount'], 'invoices; next weeks', s['dueByWeek'][:4])
if 'ap' in out: print('AP open', out['ap']['total'], 'past due', out['ap']['pastDue'])
