"""Command Center chat list merge (ORG-034, 11/29/26). No Claude logic: a refresh run pastes what it read from claude.ai Recents.
Usage: python3 -I chats_merge.py <old chats.json> <pulled.json> <out dir>
pulled.json = {"engineering@": [[uuid, name, iso_utc_minute_or_relative], ...], "tcm@": [...]} (newest first, as Recents lists them).
Relative times ("Just now", "5 minutes ago", "2 hours ago", "3 days ago", "Nov 20") are turned into UTC ISO minutes.
Keeps older chats still open (project kept; archived ones, 14+ day idle ones and same-name duplicates dropped, ORG-044), updates name/time/seat for pulled ones, sorts newest first,
tags personal chats (6th field 'personal', project Personal Command) so the phone shows them on Command > Personal, not Work. Writes chats.json + chats-meta.json."""
import json, sys, re, datetime as dt
old = json.load(open(sys.argv[1])) if sys.argv[1] != '-' else []
pulled = json.load(open(sys.argv[2])); out = sys.argv[3]
now = dt.datetime.now(dt.timezone.utc)
PERSONAL = re.compile(r'christmas|picks and lineups|lineup|sleeper|snacks|lifting|dividend|trading bot|workout|diet', re.I)
MON = {m: i + 1 for i, m in enumerate(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])}
def when(s):
    s = str(s).strip()
    if re.match(r'^\d{4}-\d\d-\d\dT\d\d:\d\d', s): return s[:16]
    m = re.match(r'(\d+|an?|one)\s+(minute|hour|day|week)s?\s+ago', s, re.I)
    if m:
        n = 1 if m.group(1).lower() in ('a', 'an', 'one') else int(m.group(1))
        return (now - dt.timedelta(**{m.group(2).lower() + 's': n})).strftime('%Y-%m-%dT%H:%M')
    if re.match(r'just now|now', s, re.I): return now.strftime('%Y-%m-%dT%H:%M')
    m = re.match(r'([A-Z][a-z]{2})\s+(\d{1,2})', s)
    if m:
        y = now.year if MON[m.group(1)] <= now.month else now.year - 1
        return f'{y}-{MON[m.group(1)]:02d}-{int(m.group(2)):02d}T20:00'
    return now.strftime('%Y-%m-%dT%H:%M')
by = {r[0]: r for r in old}
n_new = 0
for seat, rows in pulled.items():
    for r in rows:
        u, name, t = r[0], r[1], r[2] if len(r) > 2 else ''
        proj = r[3] if len(r) > 3 else ''
        prev = by.get(u)
        if not prev: n_new += 1
        pers = bool(PERSONAL.search(name)) or (prev is not None and len(prev) > 5 and prev[5] == 'personal') or (proj or (prev[2] if prev else '')) == 'Personal Command'
        row = [u, name, proj or (prev[2] if prev else '') or ('Personal Command' if pers else ''), when(t), seat]
        if pers: row.append('personal')
        by[u] = row
# ORG-044 (Tom 12/2/26 "the work tab isn't cleaning things that get finished ... only one account or chat should be active per thing"):
# 1) a chat that was in chats.json for a seat we just pulled, but isn't in that seat's pull while being newer than the oldest chat the pull
#    reached, was archived or deleted: drop it. 2) nothing idle 14+ days. 3) one row per chat name across both seats (newest wins).
pulled_ids = {seat: {r[0] for r in rows} for seat, rows in pulled.items()}
oldest = {seat: min((when(r[2] if len(r) > 2 else '') for r in rows), default='') for seat, rows in pulled.items() if rows}
cut = (now - dt.timedelta(days=14)).strftime('%Y-%m-%dT%H:%M')
def keep(r):
    seat = r[4] if len(r) > 4 else ''
    if seat in pulled_ids and r[0] not in pulled_ids[seat] and oldest.get(seat) and r[3] >= oldest[seat]: return False
    return r[3] >= cut
def nkey(n): return re.sub(r'[^a-z0-9]+', ' ', re.sub(r'\[eng clone\]|^\s*(done|holding)\s*[-:]\s*', '', n.lower())).strip()
rows, seen = [], set()
for r in sorted(by.values(), key=lambda r: r[3], reverse=True):
    if not keep(r): continue
    k = nkey(r[1]) or r[0]
    if k in seen: continue
    seen.add(k); rows.append(r)
rows = rows[:250]
json.dump(rows, open(out + '/chats.json', 'w'))
seats = {}
for r in rows: seats[r[4] if len(r) > 4 else '?'] = seats.get(r[4] if len(r) > 4 else '?', 0) + 1
json.dump({'updated': now.strftime('%Y-%m-%dT%H:%M:%SZ'), 'chats': len(rows), 'new': n_new, 'seats': seats, 'by': 'Command Center chat refresh (tools/chats_merge.py)'}, open(out + '/chats-meta.json', 'w'))
print('OK', len(rows), 'chats,', n_new, 'new,', seats)
