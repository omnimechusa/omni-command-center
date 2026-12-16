# OmniAgent scorecard runner (ORG-014, 11/22/26). Runs the Department Scorecard calc on Tom's PC.
# READ-ONLY on BuildOps (GET only via pull.py). Never prints or saves keys outside WORK\bo.env (user-only ACL, deleted in finally).
# usage: python run_scorecard.py            (from Task Scheduler "OmniAgent scorecard", every other day 4:30 AM)
# Budgets: copied from budgets_last.txt (the Monday Claude task refreshes it from the Labor Reports in Chrome).
import os, sys, json, shutil, subprocess, datetime as dt, re, traceback, getpass
from zoneinfo import ZoneInfo

HERE = os.path.dirname(os.path.abspath(__file__))            # C:\OmniAgent\scorecard
WORK = os.path.join(HERE, 'work')                              # cleared each run, never synced
OUT = os.path.join(HERE, 'out')
STATUS = os.path.join(HERE, 'status.json')
BOARD = os.environ.get('SCORECARD_BOARD_DIR') or r'C:\Users\Tom Mitchell\Omni Mechanical Inc\Claude outputs\boards\finance\scorecard'   # ...\Claude outputs\boards\finance\scorecard (filled in at install)
COPY = ['summary.csv', 'openwork.csv', 'projects.csv', 'nonbilled.csv', 'jobs.csv',
        'callbacks.csv', 'callbacks_install.csv', 'Omni_Department_Scorecard.xlsx', 'Omni_Department_Scorecard.pdf',
        'trend_months.csv', 'trend_asof.csv']
# Command Center finance board (FINANCE-DATA-JOBS-2026-11-22 JOB B): these are also copied here (replace) after each good run.
FIN_BOARD = r'C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Open Construction Projects\Claude outputs\boards\finance\scorecard'
FIN_COPY = ['summary.csv', 'openwork.csv', 'projects.csv', 'nonbilled.csv', 'jobs.csv', 'trend_months.csv', 'trend_asof.csv']
TZ = ZoneInfo('America/Los_Angeles')
sys.path.insert(0, r'C:\OmniAgent\common')


def get_creds():
    """Return dict with BUILDOPS_TENANT_LIVE, BUILDOPS_CLIENT_ID, BUILDOPS_CLIENT_SECRET from C:\\OmniAgent\\common\\bo.py (api.txt, memory only).
    bo._creds() (11/22/26): reads env vars, else SharePoint Accounting\\Tom\\api.txt the Job Board way (last label wins, so the
    Live tenant line, not Training). Returns a dict with exactly these three keys; it raises SystemExit if any is missing."""
    import bo  # noqa
    c = bo._creds()
    out = {k: c.get(k) for k in ('BUILDOPS_TENANT_LIVE', 'BUILDOPS_CLIENT_ID', 'BUILDOPS_CLIENT_SECRET')}
    miss = [k for k, v in out.items() if not v]
    if miss: raise RuntimeError('bo.py creds missing ' + ', '.join(miss))
    return out


# Windows: pipeline files open() without encoding and run_periods starts children with `python -I` (ignores PYTHONUTF8).
# So every step runs with -X utf8, and run_periods runs through a shim that adds -X utf8 to its child processes.
SHIM = ("import subprocess,sys,runpy;_r=subprocess.run\n"
        "def run(a,*k,**kw):\n"
        "  if isinstance(a,list) and a and a[0]==sys.executable and '-X' not in a[:3]: a=[a[0],'-X','utf8']+a[1:]\n"
        "  return _r(a,*k,**kw)\n"
        "subprocess.run=run;sys.argv=sys.argv[1:];runpy.run_path(sys.argv[0],run_name='__main__')")


def py(script, *args):
    cmd = [sys.executable, '-X', 'utf8', '-I']
    cmd += (['-c', SHIM, os.path.join(HERE, script)] if script == 'run_periods.py' else [os.path.join(HERE, script)])
    r = subprocess.run(cmd + list(args), capture_output=True, text=True, encoding='utf-8', errors='replace', cwd=HERE)
    if r.returncode != 0:
        tail = (r.stderr or r.stdout or '').strip().splitlines()[-3:]
        raise RuntimeError(f'{script} failed: ' + ' | '.join(tail))
    return r.stdout


def ytd_invoice_gross():
    """Gross of this-year non-void, non-draft invoices, retainage added back (= RETAINAGE lines left out), Pacific year like run_periods ytd."""
    D = json.load(open(os.path.join(WORK, 'invdet.json')))
    now = dt.datetime.now(TZ); a = int(dt.datetime(now.year, 1, 1, tzinfo=TZ).timestamp())
    b = int(dt.datetime(now.year + 1, 1, 1, tzinfo=TZ).timestamp())  # whole year: invoices can be dated ahead (ORG-018 11/24/26)
    def ep(x):
        if x is None: return 0
        return int(x) if str(x).isdigit() else int(dt.datetime.fromisoformat(str(x).replace('Z', '+00:00')).timestamp())
    return round(sum(sum(it['amount'] or 0 for it in d['invoiceItems'] if it['name'] != 'RETAINAGE')
                     for d in D if d['status'] not in ('void', 'draft') and a <= ep(d['issuedDate']) < b), 2)


def main():
    _at = dt.datetime.now(dt.timezone.utc).isoformat().replace('+00:00', 'Z')
    st = {'at': _at, 'ranAt': _at, 'ok': False, 'error': '',
          'budgets_from': '', 'revenue_check': {}, 'ytd_eff_by_dept': {}, 'board_copy': ''}
    envf = os.path.join(WORK, 'bo.env')
    try:
        os.makedirs(WORK, exist_ok=True)
        # creds -> WORK\bo.env, user-only ACL
        c = get_creds()
        with open(envf, 'w') as f:
            f.write(''.join(f'{k}={v}\n' for k, v in c.items()))
        del c
        subprocess.run(['icacls', envf, '/inheritance:r', '/grant:r', f'{getpass.getuser()}:F'], capture_output=True)
        # budgets (refreshed Mondays by the Claude task)
        bl = os.path.join(HERE, 'budgets_last.txt')
        shutil.copy(bl, os.path.join(WORK, 'budgets.txt'))
        st['budgets_from'] = dt.datetime.fromtimestamp(os.path.getmtime(bl), TZ).strftime('%Y-%m-%d %H:%M')
        py('auth.py', WORK)
        py('pull.py', WORK)
        os.remove(envf)
        if os.path.exists(os.path.join(WORK, 'tok.json')): os.remove(os.path.join(WORK, 'tok.json'))
        o = os.path.join(WORK, 'out')
        rp = py('run_periods.py', WORK, o)
        rc = {m.group(1): float(m.group(2)) for m in re.finditer(r'^(\w+)\s.*?revenue check (-?[\d.]+)', rp, re.M)}
        st['revenue_check'] = rc
        gross = ytd_invoice_gross(); st['revenue_check']['ytd_invoice_gross'] = gross
        if abs(rc.get('ytd', -1) - gross) > 1.0:
            raise RuntimeError(f"ytd revenue check {rc.get('ytd')} != invoice gross {gross}")
        if abs(rc.get('ytd', 0) + rc.get('last_year', 0) - rc.get('all', -1)) > 1.0:
            raise RuntimeError(f"ytd {rc.get('ytd')} + last_year {rc.get('last_year')} != all {rc.get('all')}")
        # ytd efficiency by department (Total rows)
        import csv
        for r in csv.DictReader(open(os.path.join(o, 'p_ytd', 'summary.csv'))):
            if r['part'] == 'Total': st['ytd_eff_by_dept'][r['department']] = r['efficiency_pct']
        # publish locally: out\ and the board folder
        os.makedirs(OUT, exist_ok=True)
        for fn in COPY:
            p = os.path.join(o, fn)
            if os.path.exists(p): shutil.copy(p, OUT)
        if BOARD and not BOARD.startswith('__'):
            os.makedirs(BOARD, exist_ok=True)
            for fn in COPY:
                p = os.path.join(OUT, fn)
                if os.path.exists(p): shutil.copy(p, BOARD)
            st['board_copy'] = BOARD
        os.makedirs(FIN_BOARD, exist_ok=True)              # JOB B step: Command Center copy
        for fn in FIN_COPY: shutil.copy(os.path.join(OUT, fn), FIN_BOARD)
        st['fin_board_copy'] = FIN_BOARD
        st['ok'] = True
    except Exception as e:
        st['error'] = f'{type(e).__name__}: {e}'[:400]
        traceback.print_exc()
    finally:
        for f in (envf, os.path.join(WORK, 'tok.json')):
            try: os.remove(f)
            except OSError: pass
        json.dump(st, open(STATUS, 'w'), indent=1)
        if BOARD and not BOARD.startswith('__') and os.path.isdir(BOARD):
            shutil.copy(STATUS, os.path.join(BOARD, 'status.json'))
        if os.path.isdir(FIN_BOARD): shutil.copy(STATUS, os.path.join(FIN_BOARD, 'status.json'))
        print(json.dumps({k: v for k, v in st.items()}, indent=1))
    return 0 if st['ok'] else 1


if __name__ == '__main__':
    sys.exit(main())
