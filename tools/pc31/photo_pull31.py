"""Omni BuildOps photo pull (no Claude). Built 2026-11-19 (Tom: "get my computer to python saving all new photos from that day out of
buildops to a folder on the sharepoint so it doesnt take any usage").
Runs on Tom's PC from Windows Task Scheduler every evening (6:20 PM). Lives next to the Job Board runner in %LOCALAPPDATA%\\OmniJobBoard
and reuses its signed-in BuildOps browser profile, its api.txt reader and its Outlook alert. READ ONLY in BuildOps.

What it pulls (everything new since the last good run; first run: last 14 days):
  1. Construction: every project's Field Reports (daily reports). Photo links come from the report's notes -> attachments.
  2. Service: every job's Photos & Videos / Attachments (full-size originals; before/after tag kept). Changed 2026-11-19 (Tom: the
     photos are separate clickable attachments) - no longer pulled out of the tech report PDFs (those were lower-quality copies).
Where it puts them:  OmniMech - Documents\\Marketing\\Social Media\\BuildOps Photos\\<pull date>\\
  <taken date>_<job#>_<fr|svc>_<n>.jpg (max 1600 px, upright), manifest.json (job, city, type, what was done, size, sharpness)
  and contact-sheet-<n>.jpg (numbered thumbnails) so Claude picks from one picture instead of opening hundreds.
Skips: off-limits jobs (Pulse 26133, Glacier Pointe 25530), small images (logos, signatures), exact/near duplicates.
usage:  py photo_pull.py              normal run (new since last good run)
        py photo_pull.py --days 14    re-pull the last N days (already-saved photos are skipped)
        py photo_pull.py --all        everything since BuildOps went live (Tom 2026-11-19: "pull down all photos"); filed by month
                                      taken in BuildOps Photos\\Archive\\<YYYY-MM>\\ (already-saved photos are skipped)
Rev 3 (2026-11-20): an empty folder OneDrive holds open no longer crashes the run; warnings muted.
Rev 4.2 (2026-11-21): blank BuildOps replies (migrated Nov 2025 service jobs, no photos per Tom) no longer hold up the backfill.
Rev 4.1 (2026-11-21): job attachment lookups retry empty BuildOps replies; backfill re-tries unanswered jobs up to 3 runs.
Rev 4 (2026-11-21): AUTO BACKFILL. After the normal pull, every run keeps filling BuildOps Photos\\Archive\\<YYYY-MM>\\ with every
  full-size photo taken before the daily pulls started (BACKFILL_UNTIL), up to 140 min a night, saving progress as it goes, until done.
  First time it moves the old low-res test pulls (Rev 2 Archive + 2026-11-19) into "_old test pulls (Rev 2)" (nothing deleted).
  Marker: Archive\\_backfill.txt (started/done). No clicks needed. py photo_pull.py --backfill runs only the backfill.
Never prints or saves the BuildOps key."""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)
import os, sys, io, re, json, time, datetime, shutil, subprocess, traceback, urllib.request, warnings
warnings.filterwarnings("ignore", category=DeprecationWarning)

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import runner as R          # Job Board runner: open_ctx (signed-in profile), load_creds, send_mail, HAS_TOKEN, today_pacific, ROOT

OUT_ROOT = os.path.join(R.ROOT, 'Marketing', 'Social Media', 'BuildOps Photos')
STATE = os.path.join(HERE, 'state', 'photo_pull.json')
SRC = os.path.join(R.ROOT, 'Marketing', 'Social Media', 'BuildOps Photos', '_script')
OFF_NUMBERS = {'26133', '25530'}
OFF_WORDS = re.compile(r'pulse|glacier', re.I)
MIN_SIDE = 500          # smaller = logo / signature / icon
MAX_SIDE = 1600
LOG = []
BACKFILL_UNTIL = 1795147051   # 2026-11-20 03:57:31Z = start of the first full-size daily pull (2026-11-20 folder); newer photos come from the daily pulls
BACKFILL_MIN = 140      # minutes per night for the backfill (Task Scheduler limit is 3 h)
OLD_DIR = "_old test pulls (Rev 2)"
class StopBackfill(Exception): pass

def _utc(ts):
    return datetime.datetime.fromtimestamp(ts, datetime.timezone.utc).replace(tzinfo=None)

def log(*a):
    s = ' '.join(str(x) for x in a); LOG.append(s); print(s, flush=True)

def self_update():
    """New copies dropped in BuildOps Photos\\_script reach the nightly run without re-installing."""
    if os.environ.get('OMNI_PHOTO_UPDATED') or not os.path.isdir(SRC): return
    a, b = os.path.join(SRC, 'photo_pull.py'), os.path.join(HERE, 'photo_pull.py')
    if os.path.isfile(a) and os.path.getmtime(a) > os.path.getmtime(b) + 1:
        shutil.copy2(a, b); os.environ['OMNI_PHOTO_UPDATED'] = '1'
        print('updated photo_pull.py from _script', flush=True)
        sys.exit(subprocess.call([sys.executable] + sys.argv))

def load_state():
    try: return json.load(open(STATE, encoding='utf-8'))
    except Exception: return {'lastOk': 0, 'seen': [], 'hashes': []}

def save_state(st):
    os.makedirs(os.path.dirname(STATE), exist_ok=True)
    st['seen'] = st['seen'][-20000:]; st['hashes'] = st['hashes'][-20000:]
    tmp = STATE + '.tmp'; json.dump(st, open(tmp, 'w', encoding='utf-8')); os.replace(tmp, STATE)

# ---------- Public API (read only) ----------
API = 'https://public-api.live.buildops.com'
_T = {}
def tok():
    if _T.get('t') and time.time() - _T['at'] < 9000: return _T['t']
    body = json.dumps({'clientId': os.environ['BUILDOPS_CLIENT_ID'], 'clientSecret': os.environ['BUILDOPS_CLIENT_SECRET']}).encode()
    r = urllib.request.Request(API + '/v1/auth/token', data=body, headers={'Content-Type': 'application/json'})
    _T['t'] = json.load(urllib.request.urlopen(r, timeout=60))['access_token']; _T['at'] = time.time(); return _T['t']

def api_all(ep, pp='page_size'):
    items, page, seen = [], 0, set()      # pages start at 0
    while True:
        req = urllib.request.Request(f'{API}/v1/{ep}?page={page}&{pp}=100',
                                     headers={'Authorization': 'Bearer ' + tok(), 'tenantId': os.environ['BUILDOPS_TENANT_LIVE']})
        j = json.load(urllib.request.urlopen(req, timeout=120))
        it = j.get('items') or j.get('data') or []
        ids = [x.get('id') for x in it]
        if not it or all(i in seen for i in ids): break
        seen.update(ids); items += it
        if j.get('totalCount') is not None and len(items) >= j['totalCount']: break
        page += 1
    return items

# ---------- images ----------
def ahash(im):
    from PIL import Image
    g = im.convert('L').resize((8, 8), Image.BILINEAR)
    px = list(g.getdata()); avg = sum(px) / 64
    return int(''.join('1' if p > avg else '0' for p in px), 2)

def near_dup(h, hashes):
    return any(bin(h ^ x).count('1') <= 4 for x in hashes[-3000:])

def sharpness(im):
    from PIL import ImageFilter, ImageStat
    g = im.convert('L'); g.thumbnail((512, 512))
    return round(ImageStat.Stat(g.filter(ImageFilter.FIND_EDGES)).var[0], 1)

def save_image(data, out_dir, name, st):
    """Returns (path, w, h, sharp) or None when skipped."""
    from PIL import Image, ImageOps
    try:
        im = Image.open(io.BytesIO(data)); im = ImageOps.exif_transpose(im)
    except Exception:
        return None
    if min(im.size) < MIN_SIDE: return None
    h = ahash(im)
    if near_dup(h, st['hashes']): return None
    st['hashes'].append(h)
    im = im.convert('RGB'); im.thumbnail((MAX_SIDE, MAX_SIDE))
    p = os.path.join(out_dir, name); im.save(p, 'JPEG', quality=85, optimize=True)
    return p, im.size[0], im.size[1], sharpness(im)

def contact_sheets(out_dir, rows):
    from PIL import Image, ImageDraw
    if not rows: return []
    TW, COLS, PER = 300, 5, 40
    sheets = []
    for s in range(0, len(rows), PER):
        chunk = rows[s:s + PER]; nrow = (len(chunk) + COLS - 1) // COLS
        sheet = Image.new('RGB', (COLS * TW, nrow * (TW + 22)), 'white'); d = ImageDraw.Draw(sheet)
        for i, r in enumerate(chunk):
            try:
                t = Image.open(os.path.join(out_dir, r['file'])); t.thumbnail((TW - 6, TW - 6))
                x, y = (i % COLS) * TW, (i // COLS) * (TW + 22)
                sheet.paste(t, (x + 3, y + 3)); d.text((x + 5, y + TW + 4), '%d  %s %s' % (r['n'], r['job'], r['src']), fill='black')
            except Exception:
                pass
        p = os.path.join(out_dir, 'contact-sheet-%d.jpg' % (s // PER + 1)); sheet.save(p, 'JPEG', quality=80); sheets.append(os.path.basename(p))
    return sheets

# ---------- construction field reports (signed-in browser, read only) ----------
FR_JS = r"""async (A) => {
  const R = (window.__R||[]).find(r => /buildops\.com/.test(r.u) && /^eyJhbGc/.test(((r.h||{}).authorization || (r.h||{}).Authorization || '')));
  const tok = R.h.authorization || R.h.Authorization;
  const H = rt => ({'content-type':'application/json', accept:'application/json', authorization: tok, 'x-buop-origin':'WebApp',
                    'x-buop-tenant-id':'534fb0cb-7b0d-40e0-8661-42253553f437', 'x-buop-routing': rt});
  const out = [], errs = {};
  for (const p of A.projects) {
    try {
      const r = await fetch('https://projectmgmt.live.buildops.com/DailyReports/byproject/' + p.id + '/paginated', {method:'POST', headers:H('dailyreports'),
        body: JSON.stringify({pagination:{limit:1000, offset:0}, sorting:[{field:'number', sort:'desc'}]})});
      if (!r.ok) { errs[p.number] = 'list ' + r.status; continue; }
      const items = ((await r.json()).items) || [];
      for (const i of items) {
        if (!(i.date > A.since) || (A.until && i.date > A.until)) continue;
        const d = await (await fetch('https://projectmgmt.live.buildops.com/DailyReports/' + i.id, {headers:H('dailyreport')})).json();
        const urls = [];
        for (const n of d.notes || []) for (const s of n.noteSections || []) for (const a of s.attachments || []) if (a.fileUrl) urls.push(a.fileUrl);
        if (urls.length) out.push({project: p.number, name: p.name, city: p.city, type: p.type, report: i.id, date: i.date,
                                   text: String(d.workPerformedText || d.workPerformed || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 400), urls});
      }
    } catch (e) { errs[p.number] = String(e).slice(0, 80); }
  }
  return {out, errs};
}"""

def full_url(u):
    if u.startswith('http'): return u.replace('/fl_force_strip', '')
    u = u.lstrip('/')                                    # daily-report fileUrl is '<tenant>/<file>.jpg' (checked 2026-11-19: needs 'public/')
    return 'https://res.cloudinary.com/gobuildops/image/upload/' + (u if u.startswith('public/') else 'public/' + u)

def field_reports(ctx_pg_req, projects, since, out_dir, st, rows, until=0, dest=None, tick=None):
    pg, req = ctx_pg_req
    res = pg.evaluate(FR_JS, {'projects': projects, 'since': since, 'until': until})
    if res.get('errs'): log('  field report errors:', json.dumps(res['errs'])[:400])
    kept = seen_n = 0
    for rep in res.get('out', []):
        taken = _utc(rep['date']).strftime('%Y-%m-%d')
        for k, u in enumerate(rep['urls'], 1):
            if not re.search(r'\.(jpe?g|png)(\?|$)', u, re.I): continue
            key = 'fr:' + u.split('?')[0]
            if key in st['seen']: continue
            seen_n += 1
            try:
                r = req.get(full_url(u), timeout=60000)
                if not r.ok: continue
                data = r.body()
            except Exception:
                continue
            st['seen'].append(key)
            name = '%s_%s_fr_%s_%02d.jpg' % (taken, rep['project'], rep['report'][:6], k)
            od = dest(taken) if dest else out_dir
            got = save_image(data, od, name, st)
            if not got: continue
            kept += 1
            rows.append({'dir': od, 'file': name, 'src': 'field report', 'visit_id': None, 'job': str(rep['project']), 'jobName': rep['name'], 'city': rep['city'],
                         'type': rep['type'], 'taken': taken, 'text': rep['text'], 'w': got[1], 'h': got[2], 'sharp': got[3]})
            if tick: tick()
    log('  field reports: %d reports with photos, %d new images, %d kept' % (len(res.get('out', [])), seen_n, kept))

# ---------- service jobs: the job's Attachments (full-size originals, Tom 2026-11-19) ----------
# Each job's Photos & Videos / Attachments come from edge.live.buildops.com/jobs/v1/jobs/by-number/<job#>?expand=allAttachments
# (checked 2026-11-19 on SA526003-1: 96 'after' photos, full-size, public cloudinary links; type = before | after | customerSignature).
ATT_JS = r"""async (A) => {
  const R = (window.__R||[]).find(r => /buildops\.com/.test(r.u) && /^eyJhbGc/.test(((r.h||{}).authorization || (r.h||{}).Authorization || '')));
  const tok = R.h.authorization || R.h.Authorization;
  const H = {accept:'application/json', authorization: tok, 'x-buop-origin':'WebApp', 'x-buop-tenant-id':'534fb0cb-7b0d-40e0-8661-42253553f437'};
  const out = [], errs = {}; let idx = 0;
  async function w() { while (idx < A.jobs.length) { const jn = A.jobs[idx++];
    try {
      let j = null, last = '';
      for (let t = 0; t < 4 && !j; t++) {            // Rev 4.1: BuildOps sometimes answers 200 with an empty body; wait and retry
        if (t) await new Promise(ok => setTimeout(ok, 1500 * t));
        const r = await fetch('https://edge.live.buildops.com/jobs/v1/jobs/by-number/' + encodeURIComponent(jn) + '?expand=allAttachments', {headers: H});
        if (r.status === 404) { last = 'job 404'; break; }
        if (!r.ok) { last = 'job ' + r.status; continue; }
        const tx = await r.text();
        if (!tx.trim()) { last = 'empty reply'; continue; }
        try { j = JSON.parse(tx); } catch (e) { last = 'bad JSON'; }
      }
      if (!j) { errs[jn] = last; continue; }
      for (const a of ((j.allAttachments || {}).items || [])) {
        if (a._deleted || !a.fileUrl || !(+a.createdDate > A.since) || (A.until && +a.createdDate > A.until)) continue;
        if (!/\.(jpe?g|png|heic|heif|webp)$/i.test(a.fileName || a.fileUrl)) continue;
        if (/signature/i.test(a.type || '')) continue;
        out.push({job: jn, url: a.fileUrl, name: a.customFileName || a.fileName || '', date: +a.createdDate, type: a.type || '', by: a.createdBy || '', id: a.id, visit_id: (typeof a.visitId === 'string' && a.visitId.trim() && (!a.visit_id || a.visit_id === a.visitId)) ? a.visitId : ((typeof a.visit_id === 'string' && a.visit_id.trim() && !a.visitId) ? a.visit_id : null)});
      }
    } catch (e) { errs[jn] = String(e).slice(0, 80); }
  } }
  await Promise.all([w(), w()]);
  return {out, errs};
}"""

CITY = re.compile(r'([A-Z][A-Za-z .\'-]{2,30}),\s*WA\s*9\d{4}')

def att_url(u):
    u = u.lstrip('/')
    if u.startswith('http'): return u.replace('/fl_force_strip', '')
    if not u.startswith('public/'): u = 'public/' + u
    conv = '' if re.search(r'\.(jpe?g|png)$', u, re.I) else 'f_jpg/'      # iPhone HEIC etc: let cloudinary hand back a JPEG
    return 'https://res.cloudinary.com/gobuildops/image/upload/' + conv + u

def job_city(req, visits_by_job, jid, cache):
    """City only, read from the newest visit report PDF's address line (no images taken from the PDF)."""
    if jid in cache: return cache[jid]
    city = ''
    for v in sorted(visits_by_job.get(jid, []), key=lambda v: v.get('techReport') or '', reverse=True):
        u = v.get('techReport') or ''
        if not u.lower().endswith('.pdf'): continue
        try:
            from pypdf import PdfReader
            r = req.get(u, timeout=90000)
            if r.ok:
                pdf = PdfReader(io.BytesIO(r.body()))
                text = ' '.join((p.extract_text() or '') for p in pdf.pages[:2])
                city = ', '.join(sorted(set(c.strip() for c in CITY.findall(text))))
        except Exception:
            pass
        break
    cache[jid] = city
    return city

def job_photos(pg, req, jobs, visits, ALL, since, out_dir, st, rows, until=0, dest=None, tick=None):
    by_num, visits_by_job = {}, {}
    for v in visits: visits_by_job.setdefault(v.get('jobId'), []).append(v)
    def last_touch(jid):
        ts = 0
        for v in visits_by_job.get(jid, []):
            for k in ('scheduledFor', 'startTime', 'endTime', 'submittedDate'):
                x = v.get(k)
                if isinstance(x, (int, float)) and x: ts = max(ts, x / 1000 if x > 1e11 else x)
            m = re.search(r'/v(\d{9,})/', v.get('techReport') or '')
            if m: ts = max(ts, int(m.group(1)))
        return ts
    for jid, j in jobs.items():
        num = str(j.get('customIdentifier') or j.get('jobNumber') or '')
        if not num or OFF_WORDS.search(str(j.get('customerPropertyName') or '') + ' ' + str(j.get('customerName') or '')): continue
        if ALL or last_touch(jid) >= since - 30 * 86400: by_num[num] = jid
    res = pg.evaluate(ATT_JS, {'jobs': sorted(by_num), 'since': since, 'until': until})
    st['_errs'] = res.get('errs') or {}
    if res.get('errs'): log('  job attachment errors on %d jobs:' % len(res['errs']), json.dumps(res['errs'])[:300])
    kept, seen_n, cache, counter = 0, 0, {}, {}
    for a in sorted(res.get('out', []), key=lambda a: (a['job'], a['date'])):
        key = 'att:' + a['id']
        if key in st['seen']: continue
        seen_n += 1
        try:
            r = req.get(att_url(a['url']), timeout=60000)
            if not r.ok: continue
            data = r.body()
        except Exception:
            continue
        st['seen'].append(key)
        taken = _utc(a['date']).strftime('%Y-%m-%d')
        counter[(a['job'], taken)] = counter.get((a['job'], taken), 0) + 1
        name = '%s_%s_svc_%02d.jpg' % (taken, a['job'], counter[(a['job'], taken)])
        od = dest(taken) if dest else out_dir
        if dest and os.path.exists(os.path.join(od, name)):        # name already used by an earlier night's backfill
            name = '%s_%s_svc_%s.jpg' % (taken, a['job'], a['id'][:8])
        got = save_image(data, od, name, st)
        if not got: continue
        kept += 1
        jid = by_num[a['job']]; j = jobs.get(jid) or {}
        stage = 'before' if a['type'] == 'before' else ('finished' if a['type'] == 'after' else '')
        rows.append({'dir': od, 'file': name, 'src': 'job attachment', 'visit_id': a.get('visit_id'), 'job': a['job'], 'jobName': j.get('customerPropertyName') or '',
                     'city': job_city(req, visits_by_job, jid, cache), 'type': j.get('jobTypeName') or '', 'taken': taken, 'stage': stage,
                     'tech': a['by'], 'text': re.sub(r'\s+', ' ', j.get('issueDescription') or '')[:400],
                     'w': got[1], 'h': got[2], 'sharp': got[3]})
        if tick: tick()
    log('  job attachments: %d jobs checked, %d new photos, %d kept' % (len(by_num), seen_n, kept))

# ---------- main ----------
def main():
    args = sys.argv[1:]
    try: self_update()
    except SystemExit: raise
    except Exception as ex: print('self-update skipped:', ex)
    st = load_state()
    now = int(time.time())
    ALL = '--all' in args
    ONLY_BF = '--backfill' in args
    if ALL: since = 0
    elif '--days' in args: since = now - int(args[args.index('--days') + 1]) * 86400
    else: since = st.get('lastOk') or now - 14 * 86400
    since -= 3600                                       # 1 h overlap; duplicates are skipped by 'seen'
    day = R.today_pacific()
    out_dir = os.path.join(OUT_ROOT, day); os.makedirs(out_dir, exist_ok=True)
    log('Omni photo pull', day, 'since', _utc(since).isoformat() + 'Z')
    R.load_creds()
    rows, problems = [], []
    projects = [p for p in api_all('projects') if p.get('status') != 'Void'
                and str(p.get('number')) not in OFF_NUMBERS and not OFF_WORDS.search(p.get('name') or '')]
    projects = [{'id': p['id'], 'number': str(p.get('number') or ''), 'name': p.get('name') or '', 'city': p.get('addressCity') or '',
                 'type': p.get('projectType') if isinstance(p.get('projectType'), str) else ((p.get('projectType') or {}).get('name') or '')} for p in projects]
    visits = api_all('visits')
    jobs = {j['id']: j for j in api_all('jobs', 'limit')}
    log('  API: %d projects to check, %d visits, %d jobs' % (len(projects), len(visits), len(jobs)))
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        ctx = None
        for attempt in range(4):                         # the Job Board runner may be using the profile (Mondays)
            try: ctx = R.open_ctx(p, headless=os.environ.get('OMNI_SCHEDULED_HIDDEN31')=='1'); break
            except Exception as ex:
                log('  browser busy, waiting 10 min:', str(ex)[:120]); time.sleep(600)
        if ctx is None: raise RuntimeError('Could not open the BuildOps browser profile (busy all evening).')
        try:
            ctx.add_init_script(open(os.path.join(HERE, 'tools', 'hook.js'), encoding='utf-8').read())
            pg = ctx.pages[0] if ctx.pages else ctx.new_page()
            pg.goto('https://live.buildops.com/project', wait_until='domcontentloaded'); pg.wait_for_timeout(12000)
            if not pg.evaluate(R.HAS_TOKEN):
                try: pg.evaluate("() => { const a = document.querySelector('a[href^=\"/project/view\"]'); if (a) a.click(); }"); pg.wait_for_timeout(8000)
                except Exception: pass
            if pg.evaluate(R.HAS_TOKEN):
                if not ONLY_BF:
                    field_reports((pg, ctx.request), projects, since, out_dir, st, rows)
                    job_photos(pg, ctx.request, jobs, visits, ALL, since, out_dir, st, rows)
                if not ALL and not problems:
                    try: backfill(pg, ctx.request, projects, jobs, visits, st)
                    except Exception as ex: log('  backfill stopped:', str(ex)[:200]); traceback.print_exc()
            else:
                problems.append('BuildOps is signed out in the runner browser: run  py "%LOCALAPPDATA%\\OmniJobBoard\\runner.py" --login  and sign in once. No photos were pulled.')
        finally:
            try: ctx.close()
            except Exception: pass
    if ALL:
        groups = {}
        for r in rows: groups.setdefault(r['taken'][:7], []).append(r)
        for month, rs in sorted(groups.items()):
            md = os.path.join(OUT_ROOT, 'Archive', month); os.makedirs(md, exist_ok=True)
            for r in rs:
                try: shutil.move(os.path.join(out_dir, r['file']), os.path.join(md, r['file']))
                except Exception as ex: log('  move failed', r['file'], str(ex)[:80])
            write_folder(md, rs, [], since)
        _rmdir_quiet(out_dir)
        log('Archive: %d photos filed into %d month folders' % (len(rows), len(groups)))
        try: open(os.path.join(OUT_ROOT, 'Archive', '_backfill.txt'), 'w').write('done %s (--all run)\n' % day)
        except Exception: pass
    elif rows or os.path.exists(os.path.join(out_dir, 'manifest.json')):
        write_folder(out_dir, rows, problems, since)
    elif os.path.isdir(out_dir) and not os.listdir(out_dir):
        _rmdir_quiet(out_dir)
    st.pop('_errs', None)
    if ONLY_BF:
        _rmdir_quiet(out_dir)
    elif not problems: st['lastOk'] = now
    save_state(st)
    log('Done: %d new photos' % len(rows))
    if problems:
        R.send_mail('Omni photo pull needs you', '\n'.join(problems + [''] + LOG[-20:]))

def backfill(pg, req, projects, jobs, visits, st):
    """Rev 4: fill Archive\\<YYYY-MM>\\ with every full-size photo taken before BACKFILL_UNTIL, a slice each night, until done."""
    arch = os.path.join(OUT_ROOT, 'Archive'); mk = os.path.join(arch, '_backfill.txt')
    status = open(mk, encoding='utf-8').read() if os.path.exists(mk) else ''
    if status.startswith('done'): return
    if not status:                                   # first time: park the old low-res test pulls, never delete them
        old = os.path.join(OUT_ROOT, OLD_DIR); os.makedirs(old, exist_ok=True)
        for nm in ('Archive', '2026-11-19'):
            src = os.path.join(OUT_ROOT, nm)
            if os.path.isdir(src) and not os.path.exists(os.path.join(old, nm)):
                try: shutil.move(src, os.path.join(old, nm)); log('  backfill: moved old test pull', nm, 'to', OLD_DIR)
                except Exception as ex: log('  backfill: could not move', nm, str(ex)[:120])
        os.makedirs(arch, exist_ok=True)
        open(mk, 'w').write('started %s\n' % R.today_pacific())
        st['bf'] = {'seen': [], 'hashes': []}
    bf = st.setdefault('bf', {'seen': [], 'hashes': []})
    t0, pend, total = time.time(), [], [0]
    def dest(taken):
        d = os.path.join(arch, taken[:7]); os.makedirs(d, exist_ok=True); return d
    def flush():
        groups = {}
        for r in pend: groups.setdefault(r['dir'], []).append(r)
        for d, rs in groups.items(): write_folder(d, rs, [], 0)
        total[0] += len(pend); pend.clear()
        st['bf'] = bf; save_state(st)
    def tick():
        if len(pend) >= 100: flush()
        if time.time() - t0 > BACKFILL_MIN * 60: raise StopBackfill()
    try:
        field_reports((pg, req), projects, 0, arch, bf, pend, until=BACKFILL_UNTIL, dest=dest, tick=tick)
        job_photos(pg, req, jobs, visits, True, 0, arch, bf, pend, until=BACKFILL_UNTIL, dest=dest, tick=tick)
        errs = {k: v for k, v in bf.pop('_errs', {}).items() if v not in ('empty reply', 'job 404')}   # Tom 11/21: jobs migrated into BuildOps (early Nov 2025) have no photos; a blank reply = nothing to pull
        bf['errRuns'] = bf.get('errRuns', 0) + 1 if errs else 0
        flush()
        if errs and bf['errRuns'] < 3:               # retry the jobs BuildOps wouldn't answer on the next run (max 3 runs)
            log('  backfill: %d photos filed this run; %d jobs did not answer, retrying next run' % (total[0], len(errs)))
        else:
            open(mk, 'w').write('done %s\n%s' % (R.today_pacific(), ('jobs BuildOps never answered (3 tries): ' + ', '.join(sorted(errs)) + '\n') if errs else ''))
            log('  backfill DONE: %d photos filed this run%s' % (total[0], ('; %d jobs never answered, listed in _backfill.txt' % len(errs)) if errs else ''))
    except StopBackfill:
        flush(); log('  backfill: %d photos filed this run, time limit hit, continues next run' % total[0])

def _rmdir_quiet(d):
    """Remove an empty folder; OneDrive sometimes holds it open (WinError 5), which is fine to leave."""
    try:
        if os.path.isdir(d) and not os.listdir(d): os.rmdir(d)
    except OSError:
        pass

def write_folder(out_dir, rows, problems, since):
    """manifest.json (appends to an existing one) + numbered contact sheets for one folder."""
    mp = os.path.join(out_dir, 'manifest.json')
    old = json.load(open(mp, encoding='utf-8'))['photos'] if os.path.exists(mp) else []
    rows.sort(key=lambda r: (r['taken'], r['job'], r['file']))
    allrows = old + rows
    for i, r in enumerate(allrows, 1): r['n'] = i; r.pop('dir', None)
    sheets = contact_sheets(out_dir, allrows)
    json.dump({'pulledAt': datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None).isoformat() + 'Z', 'since': since, 'count': len(allrows), 'newThisRun': len(rows),
               'contactSheets': sheets, 'problems': problems, 'photos': allrows}, open(mp, 'w', encoding='utf-8'), indent=1)

if __name__ == '__main__':
    try:
        main()
    except Exception:
        tb = traceback.format_exc(); print(tb)
        try: R.send_mail('Omni photo pull FAILED', tb[-3000:] + '\n\n' + '\n'.join(LOG[-20:]))
        except Exception: pass
        sys.exit(1)
