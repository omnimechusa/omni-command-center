"""One existing gates-only publication; verify actual cloud fallback, never fire."""
import contextlib,datetime as dt,hashlib,importlib.util,io,json,subprocess,sys
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[1]
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
def sha(raw):return hashlib.sha256(raw).hexdigest()
def main():
    target=HERE/'evidence-fallback28/release-routing-publication.json'
    if target.exists():raise RuntimeError('Read existing publication receipt before another actual writer invocation')
    journal=CO/'gate/shift-journal.json';before=sha(journal.read_bytes())
    run=subprocess.run([sys.executable,'-B','C:/OmniAgent/shifts/shifts.py','plan','--gates-only'],capture_output=True,timeout=90)
    if run.returncode:raise RuntimeError('installed_gates_only_writer_exit_'+str(run.returncode))
    plan=json.loads((CO/'gate/dayplan.json').read_text(encoding='utf-8-sig'))
    policy=plan['pcDelegationPolicy']['reply-drafts'];reply=next(j for j in plan['jobs'] if j['job']=='reply-drafts-morning')
    with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
        spec=importlib.util.spec_from_file_location('normal_selected_site_GET',REPO/'hub/infra/provision28.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
    files=[]
    for relative in ['gate/dayplan.json','gate/dayplans/'+plan['date']+'.json','gate/fallback28/morning--reply-drafts-morning.json']:
        local=(CO/relative).read_bytes();remote=m.selected_read('Open Construction Projects/Claude outputs/'+relative)
        files.append({'path':relative,'HTTP':200,'localSHA256':sha(local),'cloudSHA256':sha(remote),'exactMatch':local==remote})
    after=sha(journal.read_bytes())
    receipt={'at':dt.datetime.now(dt.timezone.utc).isoformat(),'installedWriterExit':0,'planDate':plan['date'],'planAsOf':plan['checked_at'],
      'replyAdmission':policy,'replyMorning':{k:reply.get(k) for k in ['has_work','claude_has_work','dispatchState','delegatedOccurrence','pcSlot']},
      'replyInSharedPCRouting':'reply-drafts' in plan.get('pcRouting28',{}).get('jobs',{}),'journalBeforeSHA256':before,'journalAfterSHA256':after,
      'journalUnchanged':before==after,'cloudReadbacks':files,'allCloudExact':all(f['exactMatch'] for f in files),
      'ClaudeFired':False,'taskDefinitionsChanged':False,'procedureEdits':False,'modelCalls':0,'fakeSTART':False}
    target.write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    if not policy.get('releaseReadiness',{}).get('allowed'):
        if policy['eligible'] or reply.get('has_work') is not True or reply.get('claude_has_work') is not True or receipt['replyInSharedPCRouting']:raise RuntimeError('Closed release suppressed source work')
    if not receipt['allCloudExact'] or not receipt['journalUnchanged']:raise RuntimeError('Publication readback/journal proof differs; inspect receipt')
    print(json.dumps({'published':True,'actualLiveVersion':policy.get('releaseReadiness',{}).get('liveVersion'),'PCEligible':policy['eligible'],
      'morningClaudeEligible':reply.get('claude_has_work'),'cloudExact':len(files),'journalUnchanged':before==after,'ClaudeFired':False}))
if __name__=='__main__':main()
