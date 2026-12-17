"""Metadata-only writer/schedule handoff. Never imports or runs a writer."""
import ast,collections,datetime,hashlib,json,pathlib,re,warnings
from preflight_contract_runtime28 import OUT,REPO,PREFIX,source_inventory,load

def sha(path):return hashlib.sha256(pathlib.Path(path).read_bytes()).hexdigest()
def parse(text):
 try:
  with warnings.catch_warnings():warnings.simplefilter('ignore',SyntaxWarning);return ast.parse(text)
 except SyntaxError:return None
def function_at(tree,line):
 functions=[n for n in ast.walk(tree) if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef)) and n.lineno<=line<=getattr(n,'end_lineno',n.lineno)] if tree else []
 return min(functions,key=lambda n:n.end_lineno-n.lineno).name if functions else '<module>'
def seconds(interval):
 if not interval:return None
 match=re.fullmatch(r'P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?',interval)
 if not match:return None
 days,hours,minutes,secs=[float(x or 0) for x in match.groups()];total=int(days*86400+hours*3600+minutes*60+secs);return total if total>0 else None
def task_schedule(task,snapshot):
 found=next((t for t in snapshot['tasks'] if t['folder']==task['folder'] and t['name']==task['task']),None)
 if not found:return {'kind':'task_not_in_fresh_snapshot','intervalSeconds':None}
 intervals=[seconds(t.get('interval')) for t in found['triggers'] if t.get('enabled') is not False];intervals=[s for s in intervals if s is not None]
 return {'task':found['name'],'folder':found['folder'],'state':found['state'],'kind':'verified-repetition-plus-any-calendar-triggers' if intervals else 'verified-calendar-event-or-on-demand-triggers','intervalSeconds':min(intervals) if intervals else None,'actualTriggers':found['triggers'],'evidence':str(OUT/'task-trigger-evidence-now.json'),'meaning':'Configured task invocation cadence, not proof every invocation republishes this feed; calendar times are not flattened into a guessed fixed interval.'}

def main():
 writer_snapshot=load(OUT/'writer-preflight67.json');tasks=source_inventory();fresh=load(OUT/'task-trigger-evidence-now.json');remaining=load(REPO/'hub/schema74-remaining28.json');manifest=load(REPO/'hub/schemas/manifest.v1.json');pending={r['path']:r for r in remaining['catalogMetadataPendingRows']};paths={r['path'] for r in manifest['feeds']}|{r['path'] for r in manifest['artifactContracts'] if r.get('path')}|set(pending);catalog=load(REPO/'tools/pc23/feed-catalog23.json');sources={};source_tasks=collections.defaultdict(set)
 for task in tasks:
  for row in task['sourceFiles']:
   if 'sha256' not in row:continue
   p=pathlib.Path(row['path']);text=p.read_text(encoding='utf-8-sig',errors='replace');sources[str(p)]={'sha256':sha(p),'text':text,'tree':parse(text)};source_tasks[str(p)].add(task['task'])
 rows={p:{'path':p,'metadataPending':pending.get(p,{}).get('pending',[]),'verifiedWriterSites':[],'sourceReferences':[],'taskAssociations':[],'cadenceEvidence':[],'successfulProductionRunClaim':False} for p in paths}
 oldtasks={t['task']:t for t in writer_snapshot['tasks']}
 for task in tasks:
  for known in oldtasks.get(task['task'],{}).get('knownFeeds',[]):
   if known['path'] not in rows:continue
   rows[known['path']]['taskAssociations'].append({'task':task['task'],'basis':'prior source/catalog association; read/write direction not automatically certified','evidence':known['evidence']})
  for ref in task['staticallyAssembledPaths']:
   for path,row in rows.items():
    if ref['path']==path or ref['path'].endswith('/'+path):
     source=str(pathlib.Path(ref['source']));data=sources[source];row['sourceReferences'].append({'script':source,'function':function_at(data['tree'],ref['line']),'line':ref['line'],'sha256':data['sha256'],'task':task['task'],'direction':'reference; can be read, write, cache or default','staticEnvironmentDefaultOnly':True})
 def add(relative,script,anchors,task_names,meaning):
  path=relative if relative in rows else PREFIX+relative
  if path not in rows:return
  p=pathlib.Path(script);text=p.read_text(encoding='utf-8-sig');tree=parse(text);matches=[]
  for anchor in anchors:
   lines=[i+1 for i,line in enumerate(text.splitlines()) if anchor in line]
   if not lines:raise RuntimeError('Reviewed source anchor missing: '+str(p))
   matches.extend({'line':line,'function':function_at(tree,line)} for line in lines)
  rows[path]['verifiedWriterSites'].append({'script':str(p),'sha256':sha(p),'locations':matches,'tasks':task_names,'basis':meaning,'proofScope':'Static production-write branch; no invocation or successful fresh publication claim'})
 add('boards/infrastructure/feeds23.json','C:/OmniAgent/feed-health23/feed_registry23.py',["target=root/'boards/infrastructure/feeds23.json'",'os.replace(name,target)'],['Omni Parking Ingest'],'publish() constructs the exact target and replaces it atomically; deployed parking entry imports/calls this module at lines49-50.')
 add('boards/jobsite/pages.json','C:/OmniAgent/jobsite/jobsite_agent.py',["merge_docs(BOARD/'pages.json'"],['Omni Jobsite Agent'],'BOARD=CO/boards/jobsite; sync_job/main call the existing merge writer on pages.json. State/conditional approvals remain relevant.')
 add('boards/jobsite/needs.json','C:/OmniAgent/jobsite/jobsite_agent.py',["write(BOARD/'needs.json'"],['Omni Jobsite Agent'],'Existing main writes the computed needs summary; no run or successful refresh inferred.')
 add('boards/jobsite/agent.json','C:/OmniAgent/jobsite/jobsite_agent.py',["write(BOARD/'agent.json'"],['Omni Jobsite Agent'],'Existing finally/status publication; success or failure is reported by the source payload.')
 add('boards/qr/agent.json','C:/OmniAgent/qr/redirect_agent.py',["target = BOARD if", "write_json(target / 'agent.json'"],['Omni QR Redirect Agent'],'Production branch selects qr_common.BOARD for default non-probe run; probe/test branch selects local test-output. Source guard and writer semantics remain unchanged.')
 add('gate/dayplans/2026-12-16.json','C:/OmniAgent/shifts/dayplan26.py',["atomic(out/'dayplans'/(future['date']+'.json')", "atomic(out/'dayplans'/(current['date']+'.json')"],['Omni shift dayplan'],'Date-family producer, not a new write promise for the historical12/16 alias: current and provisional next-day JSON; existing dayplan scheduler invokes it.')
 add('gate/project-docs/manifest26.json','C:/OmniAgent/shifts/project_docs26.py',["atomic(base/'manifest26.json'"],['Omni shift dayplan'],'project_docs26.publish writes the exact manifest; run has an explicit nightly/catch-up eligibility gate, separate from caller schedule.')
 add('boards/construction/todo-state.json','C:/OmniAgent/command-center24/operating_requests26.py',["target=root/'boards'/r['area']/'todo-state.json'",'write(target,state)'],['Omni Parking Ingest'],'Validated queued operating request chooses its allowed area; production write occurs only for accepted pending requests, not every poll.')
 add('boards/service/todo-state.json','C:/OmniAgent/command-center24/operating_requests26.py',["target=root/'boards'/r['area']/'todo-state.json'",'write(target,state)'],['Omni Parking Ingest'],'Same existing conditional operating request writer; area validation is retained.')
 add('gate/shift-journal.json','C:/OmniAgent/shifts/runtime21.py',["normalize(OUTPUT/'gate/shift-journal.json')",'return journal.commit_read_delta(path,value)'],[t['name'] for t in fresh['tasks'] if t['name'].startswith('Omni shift ') and t['name']!='Omni shift dayplan'],'Exact logical journal identity selects existing runner graph_journal28; runtime21.atomic commits the read delta. Shift dispatch also calls shared storage.update. This journal is event/claim-driven, not promised to be republished on every scheduled invocation.')
 # Keep exact per-job outputs separate from references in shared runner modules.
 jobs_path=pathlib.Path('C:/OmniAgent/runner/jobs.json');jobs=load(jobs_path)
 for job in jobs['jobs']:
  task_name='Omni Codex '+job['name']
  for relative in job.get('outputs',[]):
   path=PREFIX+relative
   if path not in rows:continue
   rows[path]['verifiedWriterSites'].append({'script':'C:/OmniAgent/runner/src/publish.py','function':'publish_receipt','sha256':sha('C:/OmniAgent/runner/src/publish.py'),'tasks':[task_name],'basis':'Exact configured specialized job outputs plus existing allowlisted publisher; not all references in common runner modules.','jobConfiguration':str(jobs_path),'jobConfigurationSHA256':sha(jobs_path),'job':job['name'],'configuredEnabled':job.get('enabled'),'sourceLines':[i+1 for i,line in enumerate(jobs_path.read_text().splitlines()) if '"'+relative+'"' in line],'proofScope':'Configured publisher path; no new model/job/publication executed.'})
 schedules={t['task']:task_schedule(t,fresh) for t in tasks}
 for path,row in rows.items():
  names={s['task'] for s in row['sourceReferences']}|{t['task'] for t in row['taskAssociations']}|{n for s in row['verifiedWriterSites'] for n in s['tasks']}
  for item in catalog:
   if (item['path']==path or PREFIX+item['path']==path) and item.get('task') in schedules:names.add(item['task'])
  verified_tasks={n for site in row['verifiedWriterSites'] for n in site['tasks']}
  for name in sorted(names):
   if name in schedules:row['cadenceEvidence'].append({**schedules[name],'relationship':'reviewed-producer' if name in verified_tasks else 'source/reference-association-only'})
  row['writerEvidenceStatus']='reviewed-static-write-site' if row['verifiedWriterSites'] else 'reference-only-not-yet-certified-writer' if row['sourceReferences'] or row['taskAssociations'] else 'no-PC-producer-association-found-in-this-closure'
  row['cadenceEvidenceStatus']='actual-task-triggers-linked-to-reviewed-writer' if any(e['relationship']=='reviewed-producer' for e in row['cadenceEvidence']) else 'task-triggers-associated-but-write-direction-unproven' if row['cadenceEvidence'] else 'no-PC-task-link; inspect existing flow/browser/application producer'
  row['tomGate']=False
  if not row['verifiedWriterSites']:row['nextMachineCheck']='Galileo/main: inspect existing cloud-flow target actions or exact browser/Hub writer/caller. A reader reference alone is insufficient; no permission question or invented interval.'
 # Explicit internal gates are sourced, not substituted for Scheduler recurrence.
 gates=[{'script':'C:/OmniAgent/command-center24/pc24.py','function':'run','lines':[230,231,232,233,234,235,239,240,252,356],'facts':['Chat export: explicit request/force OR local hour5/12/18 at minute>=52 with elapsed>1800s.','Reports group: elapsed>=1800s unless forced; Ideas source has its own14400s/continuation gate.','Full history has its own14400s/force eligibility.'],'meaning':'These are eligibility conditions, not a uniform task/feed interval.'},{'script':'C:/OmniAgent/shifts/project_docs26.py','function':'run','lines':[80,84,86,87],'facts':['Due if no previous success, age>26hours, or local hour>=18 on a new local date; force bypasses only this existing eligibility check.'],'meaning':'Nightly/catch-up rule, not a guessed daily interval.'}]
 for gate in gates:gate['sha256']=sha(gate['script'])
 baseline=OUT/'checkpoints/946b5687101ab9c07d1ad6d1d96e017d560ec89a4ab47540b813ae57c97c838d/writer-preflight67.json';baseline_snapshot=load(baseline) if baseline.is_file() else writer_snapshot
 original_paths={s['path'] for t in baseline_snapshot['tasks'] for s in t['sourceFiles']};expanded=set(sources);result={'version':1,'atUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'metadataOnly':True,'allSchedulerFoldersQueried':fresh['allFolders'],'taskCount':fresh['taskCount'],'originalSourceCount':len(original_paths),'originalSourceSnapshot':str(baseline),'sourceCountNow':len(expanded),'explicitImportRootSupplement':[{'script':p,'sha256':sources[p]['sha256']} for p in sorted(expanded-original_paths)],'manifestSHA256':sha(REPO/'hub/schemas/manifest.v1.json'),'remainingMetadataSource':'hub/schema74-remaining28.json','remainingMetadataSHA256':sha(REPO/'hub/schema74-remaining28.json'),'rows':[rows[p] for p in sorted(rows)],'internalEligibilityRules':gates,'pendingRowsWithReviewedWriter':sum(bool(rows[p]['verifiedWriterSites']) for p in pending),'pendingRowsWithActualTaskAssociations':sum(bool(rows[p]['cadenceEvidence']) for p in pending),'sourceTextOrValuesPersisted':False,'scheduleOrBusinessWrites':False,'intervalPolicy':'Only actual Scheduler Repetition.Interval becomes intervalSeconds. Calendar/events/on-demand remain explicitly represented, null fixed interval; disabled state retained. No task cadence is a guarantee of feed publication.','coordination':'No direct agent messaging tool. This metadata is routed through main to Galileo; no FEEDS/manifest edits by this helper.'}
 target=REPO/'docs/feed-writer28-evidence.json';target.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps({k:result[k] for k in ['taskCount','originalSourceCount','sourceCountNow','pendingRowsWithReviewedWriter','pendingRowsWithActualTaskAssociations']}))
if __name__=='__main__':main()
