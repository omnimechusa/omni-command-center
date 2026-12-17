"""Metadata-only staged contract handoff; preserves actual failing shapes."""
import collections,datetime,hashlib,json,pathlib
from jsonschema import Draft7Validator
from preflight_contract_runtime28 import OUT,REPO,PREFIX,LIBRARY,Validator,load,save,read_validate,digest

def type_name(value):return 'null' if value is None else 'boolean' if isinstance(value,bool) else type(value).__name__

def shape_errors(rule,source):
 value=load(source);groups=collections.Counter()
 for error in Draft7Validator(rule['schema']).iter_errors(value):
  missing=tuple(k for k in error.validator_value if k not in error.instance) if error.validator=='required' and isinstance(error.instance,dict) else ()
  groups[(json.dumps(list(error.absolute_schema_path)),error.validator,type_name(error.instance),str(error.validator_value) if error.validator=='type' else '',missing)]+=1
 return [{'schemaPath':key[0],'keyword':key[1],'observedType':key[2],'expectedType':key[3],'missingProperties':list(key[4]),'count':count} for key,count in groups.items()]

def main():
 deployment=load(OUT/'runtime-deployment.json');root=pathlib.Path(deployment['runtime']);manifest=load(root/'hub/schemas/manifest.v1.json');rules={r['path']:r for r in manifest['feeds']};candidate=load(OUT/'candidate-preflight.json');current=load(OUT/'known-output-preflight.json');writers=load(OUT/'writer-preflight67.json');shapes=[]
 for group in candidate['groups']:
  for row in group['files']:
   if row['status']=='failed' and row['path'] in rules:shapes.append({'job':group['job'],'path':row['path'],'errors':shape_errors(rules[row['path']],row['source'])})
 save('candidate-causal-shapes.json',shapes)
 worker=Validator(root)
 try:artifacts=[read_validate(worker,r['path'],LIBRARY/r['path']) for r in manifest['artifactContracts'] if r.get('path')]
 finally:worker.close()
 save('artifact-current-preflight.json',{'runtime':str(root),'scope':'Five exact registered artifact paths; no fabricated dynamic instances, no new cloud GET','rows':artifacts,'statuses':dict(collections.Counter(r['status'] for r in artifacts))})
 raw_dispositions={PREFIX+'assistant/texts-all27.json':'C:/OmniAgent/local/iphone/texts-all27.json',PREFIX+'boards/cc/chat-history27/index.json':'C:/OmniAgent/local/chat-history27/index.json'}
 for row in current['rows']:
  row['observationChannel']='local resident/synced filesystem; not an independent Graph observation'
  if row['path'] in raw_dispositions:
   local=pathlib.Path(raw_dispositions[row['path']]);row.update(disposition='retired synced raw-source reference after approved AddonB relocation, not an expected feed republish',localSource=str(local),localSourceExists=local.is_file(),localSourceBytes=local.stat().st_size if local.is_file() else None)
 save('known-output-preflight.json',current)
 snapshot=load(OUT/'task-snapshot-now.json');writers['freshSchedulerTaskCount']=len(snapshot);writers['freshSchedulerNamesMatchExactly']={(t['folder'],t['task']) for t in writers['tasks']}=={(t['folder'],t['name']) for t in snapshot};writers['freshSchedulerSnapshot']=str(OUT/'task-snapshot-now.json')
 job_config=load('C:/OmniAgent/runner/jobs.json');jobs={j['name']:j for j in job_config['jobs']};aux=[]
 for task in writers['tasks']:
  task['sourceHashesStillCurrent']=all(digest(pathlib.Path(s['path']).read_bytes())==s['sha256'] for s in task['sourceFiles'] if 'sha256' in s)
  if task['task'].startswith('Omni Codex '):
   job=jobs.get(task['task'].removeprefix('Omni Codex '),{});task['runnerJobConfiguredEnabled']=job.get('enabled');task['declaredPublisherOutputs']=job.get('outputs',[]);task['sourceReferenceMeaning']='Shared runner module association is not proof this job writes every referenced feed. Use exact job outputs plus specialized publisher path allowlist.'
  for ref in task['staticallyAssembledPaths']:
   path=ref['path'];candidate_path=pathlib.Path(path)
   if any(word in path.casefold() for word in ['credential','token','secret','auth']):continue
   if not candidate_path.is_absolute() or not candidate_path.suffix.lower()=='.json':continue
   if not path.startswith(('C:/OmniAgent/',str(LIBRARY).replace('\\','/')+'/','C:/AI/logs/')):continue
   try:
    relative=candidate_path.relative_to(LIBRARY).as_posix()
   except ValueError:relative=None
   if relative in rules:continue
   try:stat=candidate_path.stat();exists=True;size=stat.st_size
   except OSError:exists=False;size=None
   aux.append({'task':task['task'],**ref,'existsLocal':exists,'bytes':size,'classification':'unregistered path reference; may be read/state/output; no schema or write direction invented','contractCreated':False})
 save('writer-preflight67.json',writers);save('auxiliary-json-inventory.json',{'rows':aux,'distinctPaths':len({r['path'] for r in aux}),'scope':'Resolved static references only; unresolved fragments remain per-task. Not a recursive all-JSON scan.','schemasInvented':False})
 prior=load(REPO/'hub/artifact-contracts28-evidence.json');prior_metadata={k:prior[k] for k in ['actualBodiesQualified','artifactContracts','businessPayloadContracts','original74WriterMatrix','pcArtifactMatrix','existingPCGuardTests']};save('prior-evidence-binding.json',{'source':str(REPO/'hub/artifact-contracts28-evidence.json'),'sourceSHA256':digest((REPO/'hub/artifact-contracts28-evidence.json').read_bytes()),'historicalSeparateEvidence':prior_metadata,'notRerunOrCountedAsCurrentProof':True})
 publisher=pathlib.Path('C:/OmniAgent/runner/src/publish.py')
 summary={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'state':'PREPARED_NOT_ACTIVATED_BLOCKED_FOR_BROAD_HOOK','runtime':str(root),'treeSHA256':root.name,'runtimeFiles':deployment['files'],'runtimeBytes':deployment['bytes'],'node':deployment['nodeVersion'],'requirementsFile':str(root/'tools/pc28/requirements-feed-guard28.txt'),'taskCount':len(writers['tasks']),'taskNamesFreshMatch':writers['freshSchedulerNamesMatchExactly'],'sourceFiles':len({s['path'] for t in writers['tasks'] for s in t['sourceFiles']}),'sourceHashesStillCurrent':all(t['sourceHashesStillCurrent'] for t in writers['tasks']),'mappedTaskAssociations':sum(bool(t['knownFeeds']) for t in writers['tasks']),'knownCurrentOutputStatuses':current['statuses'],'exactArtifactStatuses':dict(collections.Counter(r['status'] for r in artifacts)),'candidateFiles':sum(len(g['files']) for g in candidate['groups']),'candidateStatuses':dict(collections.Counter(r['status'] for g in candidate['groups'] for r in g['files'])),'candidateShapes':shapes,'unknownAuxiliaryPaths':len({r['path'] for r in aux}),'publisher':str(publisher),'publisherSHA256AtReview':digest(publisher.read_bytes()),'mainLockeRequiredBeforeAnyHook':['Resolve candidate nullable blockedSource and metadata union compatibility from actual writer/reader semantics.','Resolve review27 sourceCoverage.complete compatibility from actual qualified sourceCoverage branches.','Register exact Ideas from-others27/suggested27/source-details HTML and ToDo queue/log/action variants from their source formats; no catch-all schema.','Parent-scoped embedded HTML policy is required; parent JSON validation is not an HTML parser pass.','Lucas publishes only a journal event through the existing host journal; validate the final merged journal bytes, never the event as an entire envelope.','Preserve existing substance/occurrence authorization, per-file CAS/WAL, partial-publication reporting and last-good byte preservation.','Review live bids/filing safeObject credential_field_forbidden rejection without logging any values; FeedGuard schema pass alone is insufficient.','Resolve retired raw catalog aliases, local missing optional states and unresolved dynamic/native output directions honestly.','Shared publisher/job wrapper changes require authorized source/proof bindings before per-writer activation.'],'tests':{'command':'python -B -X utf8 -m unittest discover -s tools/pc28 -p test_contract_runtime28.py -v','pass':12,'fail':0},'liveGuardActivated':False,'publisherChangedByThisAudit':False,'mainFeedGuardChangedByThisAudit':False,'businessWrites':False,'jobOrModelRuns':0,'M365MetadataQueriesRepeated':0}
 save('locke-handoff.json',summary);save('current-status.json',summary);print(json.dumps({k:summary[k] for k in ['state','runtime','taskCount','knownCurrentOutputStatuses','exactArtifactStatuses','candidateStatuses','unknownAuxiliaryPaths']}))
if __name__=='__main__':main()
