"""Rewrite the operator status on real progress, never as a synthetic heartbeat."""
import argparse,datetime,pathlib,json,sys
from zoneinfo import ZoneInfo
ROOT=pathlib.Path(__file__).resolve().parents[2]

def main():
 p=argparse.ArgumentParser();p.add_argument('--current',required=True);p.add_argument('--progress',required=True);p.add_argument('--part-eta',required=True);p.add_argument('--run-eta',required=True);p.add_argument('--done',action='append',default=[]);p.add_argument('--left',required=True);p.add_argument('--blocked',required=True)
 statepath=pathlib.Path('C:/OmniAgent/local/round31/status-state31.json')
 if '--heartbeat' in sys.argv:
  state=json.loads(statepath.read_text());a=argparse.Namespace(**state['arguments']);verified=state['manualAt']
 else:
  a=p.parse_args();verified=datetime.datetime.now(ZoneInfo('America/Los_Angeles')).isoformat();statepath.write_text(json.dumps({'manualAt':verified,'arguments':vars(a)}))
 now=datetime.datetime.now(ZoneInfo('America/Los_Angeles'));due=now+datetime.timedelta(minutes=15)
 usage='Usage: weekly remaining balance is not exposed; the requested 40% cutoff cannot currently be measured.'
 try:
  budget=json.loads(pathlib.Path('C:/OmniAgent/local/round31/usage-budget31.json').read_text());usage=f"Usage: {budget['currentUsedPercent']}% weekly used; stop at {budget['stopAtUsedPercent']:g}% (40% of remaining at first measurable baseline); earlier usage unavailable."
  if budget.get('cutoffCancelledByTomAt'):usage='Usage: Tom removed the cutoff at 18:55 PT; finish the whole round with targeted checks and no long watches.'
 except (OSError,ValueError,KeyError):pass
 lines=['# Round 31 status','Updated: '+now.strftime('%Y-%m-%d %H:%M:%S %Z')+'.','Current part: '+a.current]+['Done — '+s for s in a.done]+['Parts left: '+a.left,'Complete: '+a.progress,'Current-part ETA: '+a.part_eta,'Whole-run ETA: '+a.run_eta,'Blocked / Tom: '+a.blocked,usage,'Limits: targeted tests per change; full suites once per part; only changed-page screenshots at 1440/390; park after 3 fixes.','Next rewrite: by '+due.strftime('%H:%M %Z')+', or at the next part boundary.']
 lines.insert(-1,'Last verified progress: '+verified+'; automatic time refresh does not advance completion or claim new results.')
 if len(lines)>20 or any('\n' in line or '\r' in line for line in lines):raise ValueError('Status must be at most 20 lines with one-line fields')
 (ROOT/'STATUS-31.md').write_text('\n'.join(lines)+'\n',encoding='utf-8');print(f'Status rewritten: {len(lines)} lines at '+now.isoformat())
if __name__=='__main__':main()
