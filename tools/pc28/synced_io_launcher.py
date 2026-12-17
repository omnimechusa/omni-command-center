"""Safe explicit child launcher; main can wire existing entry points after review.

Python only: delegates to shared guard run. Does NOT run any normal job by itself,
edit task definitions, import sitecustomize, or execute shell command strings.
"""
import argparse
from pathlib import Path
import subprocess
import sys


def command(script,arguments=(),job=None,module=None):
    target=Path(script).resolve()
    if target.suffix.casefold()!='.py' or not target.is_file():raise ValueError('Existing Python file required')
    guard=Path(module) if module else Path(__file__).with_name('synced_io_guard.py')
    return [sys.executable,'-B',str(guard),'run','--job',job or target.stem,
            '--redirect-artifacts','--script',str(target),'--',*arguments]


def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--job');p.add_argument('--script',required=True)
    a,remaining=p.parse_known_args()
    if remaining[:1]==['--']:remaining=remaining[1:]
    return subprocess.call(command(a.script,remaining,a.job),creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))


if __name__=='__main__':raise SystemExit(main())
