"""Offline runner publisher tests + review artifacts. No install or model/job runs."""
import argparse,ast,datetime,difflib,hashlib,json,pathlib,subprocess,sys
REPO=pathlib.Path(__file__).resolve().parents[2]
OUT=pathlib.Path('C:/OmniAgent/local/contract-runtime28/publisher-integration28')
FILES=['runner/src/feed_contract28.py','runner/src/publish.py','runner/tests/test_feed_contract_publish28.py','runner/tests/test_publish28.py','runner/tests/test_todo_publish28.py']
PATTERNS=['test_feed_contract_publish28.py','test_publish28.py','test_todo_publish28.py','test_graph_journal28.py']
def sha(raw):return hashlib.sha256(raw).hexdigest()
def load(path):return json.loads(pathlib.Path(path).read_text(encoding='utf-8-sig'))
def write(name,value):(OUT/name).write_text(json.dumps(value,indent=2)+'\n',encoding='utf-8')

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--reuse-unchanged',action='store_true');args=parser.parse_args();previous=load(OUT/'freeze.json') if args.reuse_unchanged and (OUT/'freeze.json').exists() else {};previous_hashes={r['path']:r['sha256'] for r in previous.get('files',[])}
 OUT.mkdir(parents=True,exist_ok=True);stamp=datetime.datetime.now(datetime.timezone.utc).strftime('%Y%m%dT%H%M%SZ');rows=[]
 ownership=load('C:/OmniAgent/local/contract-runtime28/Locke-publisher-contract-ownership28.json');installed=pathlib.Path('C:/OmniAgent/runner/src/publish.py');before=sha(installed.read_bytes());source_before={p:sha((REPO/p).read_bytes()) for p in FILES}
 for pattern in PATTERNS:
  old=next((r for r in previous.get('tests',[]) if r['pattern']==pattern),None);dependencies=['runner/src/feed_contract28.py','runner/src/publish.py','runner/tests/'+pattern]
  unchanged=old and all(previous_hashes.get(p)==sha((REPO/p).read_bytes()) for p in dependencies)
  if unchanged and pattern=='test_feed_contract_publish28.py':
   cached=load('C:/OmniAgent/runner/evidence28/feed-contract28/publisher-final-candidate-readonly.json');unchanged=all(sha(pathlib.Path(p).read_bytes())==value for p,value in cached['sourceHashes'].items())
  if unchanged:rows.append({**old,'reusedExactSourceAndCandidateHashes':True});print(json.dumps({'reusedUnchanged':pattern,'exitCode':old['exitCode']}),flush=True);continue
  command=[sys.executable,'-B','-X','utf8','-m','unittest','discover','-s','runner/tests','-p',pattern,'-v'];print(json.dumps({'testing':pattern,'jobsOrModels':0}),flush=True)
  result=subprocess.run(command,cwd=REPO,capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=300);log=OUT/(stamp+'-'+pattern+'.log');log.write_text(result.stdout+result.stderr,encoding='utf-8');rows.append({'pattern':pattern,'command':command,'exitCode':result.returncode,'log':str(log)})
  print(json.dumps({'tested':pattern,'exitCode':result.returncode}),flush=True)
 source_after={p:sha((REPO/p).read_bytes()) for p in FILES}
 if source_before!=source_after:raise RuntimeError('Owned source changed during tests; no stable freeze')
 after=sha(installed.read_bytes());target_exists=pathlib.Path('C:/OmniAgent/runner/src/feed_contract28.py').exists()
 if before!=after or before!=ownership['baselinePublishInstalledSHA256']:raise RuntimeError('Installed publisher changed outside this worker; re-coordinate freeze')
 patch=[]
 for name in FILES:
  result=subprocess.run(['git','show','HEAD:'+name],cwd=REPO,capture_output=True)
  original=result.stdout.decode('utf-8') if result.returncode==0 else '';current=(REPO/name).read_text(encoding='utf-8');patch.append('diff --git a/'+name+' b/'+name+'\n')
  if result.returncode:patch.append('new file mode 100644\n')
  patch.extend(difflib.unified_diff(original.splitlines(keepends=True),current.splitlines(keepends=True),fromfile='a/'+name if result.returncode==0 else '/dev/null',tofile='b/'+name))
 patch_path=OUT/'publisher-contract28.patch';patch_path.write_text(''.join(patch),encoding='utf-8')
 tree=ast.parse((REPO/'runner/src/feed_contract28.py').read_text());pins={n.targets[0].id:ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and isinstance(n.targets[0],ast.Name) and n.targets[0].id in ('TREE_SHA256','MANIFEST_SHA256')};root=pathlib.Path('C:/OmniAgent/common/feed-contract28')/pins['TREE_SHA256'];manifest_sha=sha((root/'hub/schemas/manifest.v1.json').read_bytes());proofs=[]
 if manifest_sha!=pins['MANIFEST_SHA256']:raise RuntimeError('Tested module runtime/manifest pin mismatch')
 for job in ['reply-drafts','ideas-judgment-r27','todo-done-check','lucas-filing-backstop']:
  p=pathlib.Path('C:/OmniAgent/runner/proofs')/(job+'.json');r=load(p);proofs.append({'job':job,'path':str(p),'expectedBeforeSHA256':sha(p.read_bytes()),'candidateReceipt':r.get('candidateReceipt'),'candidateReceiptSHA256':r.get('candidateReceiptSha256'),'proposedAdditionalCodeBindings':{pathlib.Path(n).name:source_after[n] for n in FILES if '/src/' in n},'qualityAndSubstanceFlagsUnchanged':True,'applied':False})
 dependencies=[]
 for name in ['consumer28.py','policy.py','replies.py','storage.py','graph_journal28.py']:
  p=pathlib.Path('C:/OmniAgent/runner/src')/name;dependencies.append({'path':str(p),'expectedInstalledSHA256':sha(p.read_bytes()),'replace':False})
 positive=all(r['exitCode']==0 for r in rows)
 freeze={'atUtc':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'TESTED_SOURCE_REVIEW_ONLY' if positive else 'SOURCE_REVIEW_BLOCKED_BY_REQUIRED_POSITIVE_ACTION_CONTRACT_TEST','runtime':str(root),'treeSHA256':root.name,'manifestSHA256':manifest_sha,'files':[{'path':p,'bytes':(REPO/p).stat().st_size,'sha256':source_after[p],'normalizedLF_SHA256':sha((REPO/p).read_bytes().replace(b'\r\n',b'\n'))} for p in FILES],'tests':rows,'ownedSourceStableDuringTests':True,'patch':str(patch_path),'patchSHA256':sha(patch_path.read_bytes()),'installedPublisherStillOriginal':before==after,'installedNewModuleExists':target_exists,'expectedInstalledPublisherSHA256':before,'preserveInstalledDependencies':dependencies,'noLiveJobsModelsWritesOrInstallation':True,'allRequiredTestsGreen':positive};write('freeze.json',freeze);write('proof-amendments.proposed.json',{'authority':'Main explicitly authorizes tested binding amendment; Locke coordinates apply only after CI/quiescence and all required positives.','applied':False,'rows':proofs})
 plan={'authority':'Main authorized bounded source integration; no deployment by this worker. Locke owns installation after main review, CI dependency repair and actual quiescence.','readyToInstall':positive,'requiredSourceDeltaIfBlocked':'The final0699 registry has no deterministic assistant/todo-actions contract. Add exact actual add/complete producer contract through main/Galileo, rebuild an explicitly approved immutable tree, update only code-reviewed runtime/manifest pin, and rerun all positive/negative tests. No queue-schema alias or secret-policy exception.','steps':['Main reviews this exact patch, final runtime readback and tests; do not deploy a failed/skip-only positive action test.','After CI dependency fix, Locke observes all affected runner writers naturally quiescent under existing locks; no task stop/kill/definition change and no job/model replay. FK stays independently owned.','Fresh-GET/hash the installed publisher and dependency code against freeze. If drift, stop and re-review; never overwrite concurrent changes.','Create exact code-only backups with SHA metadata on local C, verify final sealed runtime integrity before interpreter execution. No business source copies.','Install only feed_contract28.py then publish.py using local staging and same-volume literal replacement with readback hashes; preserve args/exit/schedules. Do not install an older runtime tree.','Under the same quiescence, apply only authorized proof code-binding additions after installed hashes match the tested freeze; retain old proof receipts and every substance/quality/source judgment. Do not run old qualifiers/models.','Read back installed source/proof hashes and run only isolated offline fixture tests through those exact bytes; no live job/publication.','Release existing locks only after all tests, unknown-path refusal, actual renamed ADD/COMPLETE contracts,22 real candidate final buffers and journal-protocol preservation are green. Broad PC guards and two legacy password-policy refusals remain untouched.'],'publicationSemantics':'Whole final-byte batch validation before lock/WAL/index/Graph publication; failed initial batch zero publication writes. Once approved, existing claim/CAS/per-file order/WAL partial-commit reconciliation remain; validation does not promise distributed atomicity.','rollback':'Before release, restore only the exact backed-up code/proof bytes under the same quiescence if any install verification fails. No business data rollback, no deletes or job replay.','taskCredentialDataCloudMutationsByThisWorker':False};write('install-plan.json',plan)
 print(json.dumps({'freeze':str(OUT/'freeze.json'),'patch':str(patch_path),'installPlan':str(OUT/'install-plan.json'),'allRequiredTestsGreen':positive,'installedPublisherUnchanged':before==after}),flush=True)
if __name__=='__main__':main()
