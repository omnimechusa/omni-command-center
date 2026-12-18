"""Publish Round 20 issues to files and the board. No scheduled email."""
# OMNI-SYNCED-IO-BOOTSTRAP-v1: scoped filesystem policy; args/exit remain native.
if __name__ == "__main__":
    import runpy as _omni_guard_runpy28
    _omni_guard_runpy28.run_path("C:/OmniAgent/common/synced_io_bootstrap.py")["guard_entrypoint"](__file__)
import sys
sys.dont_write_bytecode = True
import argparse
from datetime import datetime,timedelta
from pathlib import Path
import hashlib
import sys
from dispatch import HOME,PT,window
from runtime import ROOT,atomic,failure,lock,log,now,read

def problems(config,reference):
    issues=[]
    state=read(HOME/'state.json') if (HOME/'state.json').exists() else {}
    activated=config.get('activated_at')
    if not activated: issues.append('Dispatcher rollout not activated; crons must be verified before parking.')
    start=datetime.fromisoformat(activated) if activated else reference
    for name,task in config['tasks'].items():
        at=window(task,reference-timedelta(minutes=15))
        recent=[]
        for _ in range(3):
            key=name+':'+at.isoformat()
            event=state.get(key)
            if at>=start and (not event or event.get('decision') not in ('fired','skipped')):
                issues.append(name+' missing confirmed decision for '+at.isoformat())
            recent.append(event)
            at=window(task,at-timedelta(seconds=1))
        if all(e and e.get('decision')=='skipped' for e in recent): issues.append(name+' skipped 3 consecutive scheduled windows')
    # Tom Round32: native Claude run-history monitoring is retired; COO owns it.
    for job in config['round_jobs']:
        path=ROOT/job/'log.md'
        found=False
        failed=False
        if path.exists():
            for line in path.read_text(encoding='utf-8-sig').splitlines():
                try:
                    stamp=datetime.fromisoformat(line.split(' ',1)[0].replace('Z','+00:00'))
                    if stamp.astimezone(PT).date()==reference.date():
                        found=True
                        if ' ERROR ' in line or 'STOP no upload' in line or 'auth_expired' in line: failed=True
                except (ValueError,IndexError): pass
        if not found: issues.append(job+' log.md has no run for today')
        elif failed: issues.append(job+' recorded an error or blocked work today; inspect log.md')
    return issues

def run(dry=False):
    with lock(HOME,dry):
        issues=problems(read(HOME/'config.json'),datetime.now(PT))
        if dry:
            if issues:
                print('WOULD publish file/board status: Omni PC WATCHDOG — action required')
                for issue in issues: print('  '+issue)
            else: print('WOULD remain silent: healthy')
            return 0
        if not issues:
            log(HOME,'watchdog healthy; no email')
            return 0
        sys.path.insert(0,r'C:\OmniAgent\common')
        from job_notifications import notify
        notify('pc-watchdog','Omni PC WATCHDOG - action required','\n'.join(issues),blocked={issue:True for issue in issues})
        log(HOME,'watchdog issues written to file and board; '+str(len(issues))+' issues')
        return 1


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dry-run',action='store_true')
    args=parser.parse_args()
    try: sys.exit(run(args.dry_run))
    except Exception as error: sys.exit(failure(HOME,error,args.dry_run))
