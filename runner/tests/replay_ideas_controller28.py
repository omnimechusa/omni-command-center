"""Private real-controller replay, real source scan + recorded GPT6 response/time.

No AI/network/task execution. Only private cloned business metadata is written.
The replay queue contains one recorded case; all other archive IDs stay pending.
"""
import argparse,copy,json,hashlib,sys,time,shutil
from datetime import datetime,timedelta,timezone
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[1];sys.path.insert(0,str(REPO/'src'))
import run as controller
import ideas_pipeline as ideas
import qualification,consumer28,journal,pipelines
from storage import encoded

def main():
 parser=argparse.ArgumentParser();parser.add_argument('--label',required=True);parser.add_argument('--current-transport',action='store_true');args=parser.parse_args()
 base=Path('C:/OmniAgent/local/runner/_test')/('ideas28-controller-'+args.label)
 assert not base.exists(),'Use a new immutable replay label.'
 root=base/'business';home=base/'runner';work=base/'controller';home.mkdir(parents=True);root.mkdir()
 current=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
 sid='4117e50fdeb804a55a55532bacc65fa5e7154a79c040731284c9971e261874f7'
 recorded=Path('C:/OmniAgent/local/runner/_test/ideas28-addon4-sixcases-gpt6-01')
 checkpoint=json.loads((recorded/'checkpoint.json').read_text(encoding='utf-8'))
 selected=next(b for b in checkpoint['batches'] if sid in b['sourceHashes'] and any(r['recordId']==sid for r in b['value']['reviews']))
 value=copy.deepcopy(selected['value']);value['reviews']=[r for r in value['reviews'] if r['recordId']==sid];value['cards']=[r for r in value['cards'] if r['recordId']==sid];value['suggestions']=[r for r in value['suggestions'] if set(r['sourceIds'])<={sid}]
 # Restore only transport aliases removed by the original host checkpoint.
 # Literal evidence, classifications, prose and source decisions stay unchanged.
 for row in value['reviews']:
  row['recordId']='r0';row['sourcesReviewed']=['r0:s'+str(n) for n,_ in enumerate(row['sourcesReviewed'])]
 for row in value['cards']:row['recordId']='r0'
 for row in value['suggestions']:row['sourceIds']=['r0' for _ in row['sourceIds']]
 runtime_path=recorded/'models/batch-10-0/runtime.json';runtime=json.loads(runtime_path.read_text(encoding='utf-8'))
 for rel in (*ideas.OUTPUTS,'gate/procedures/shift-rules.txt','gate/procedures/ideas27.txt'):
  dest=root/rel;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes((current/rel).read_bytes())
 # Only this PRIVATE replay input recreates the selected record as not-yet-judged.
 rp=root/ideas.REVIEW;review=json.loads(rp.read_text(encoding='utf-8-sig'));review['examinedIds']=[r for r in review['examinedIds'] if r!=sid];rp.write_bytes(encoded(review))
 (root/'gate/shift-journal.json').write_bytes(encoded({'events':[]}))
 config=json.loads((REPO/'jobs.json').read_text(encoding='utf-8'));(home/'jobs.json').write_bytes(encoded(config))
 pp=work/'proofs/ideas-judgment-r27.json';pp.parent.mkdir(parents=True)
 proof_bytes=Path('C:/OmniAgent/runner/proofs/ideas-judgment-r27.json').read_bytes();private_proof=json.loads(proof_bytes)
 if args.current_transport:
  private_proof.update(codeHashes=qualification.code_hashes('ideas-judgment-r27'),transportReplayOnly=True,previousProductionProofSHA256=hashlib.sha256(proof_bytes).hexdigest())
 pp.write_bytes(encoded(private_proof))
 loaded_hashes={name:hashlib.sha256((REPO/'src'/name).read_bytes()).hexdigest() for name in ('run.py','ideas_pipeline.py','pipelines.py','qualification.py','publish.py','consumer28.py')}
 live_raw=ideas.LocalRaw;real_execute=ideas.execute;real_monotonic=time.monotonic;start=real_monotonic();offset=[0.0];calls=[]
 anchor=datetime(2026,12,18,3,15,tzinfo=timezone.utc)
 def clock():return real_monotonic()+offset[0]
 class ClockDate(datetime):
  @classmethod
  def now(cls,tz=None):
   now=anchor+timedelta(seconds=real_monotonic()-start+offset[0]);return now.astimezone(tz) if tz else now.replace(tzinfo=None)
 def replay(prompt,model,directory,timeout=60,schema=None):
  assert model=='gpt-6-luna' and sid in prompt,'Wrong model or source cohort'
  assert not calls,'Replay cohort permits exactly one actual recorded response; no new AI'
  assert runtime['runtimeSeconds']<=timeout,'Recorded turn cannot fit normal invocation timeout'
  offset[0]+=runtime['runtimeSeconds'];calls.append({'recordId':sid,'model':model,'timeout':timeout,'recordedRuntimeSeconds':runtime['runtimeSeconds'],'inputTokens':runtime['usage']['input_tokens'],'toolEvents':runtime['toolEvents'],'newAI':False})
  return copy.deepcopy(runtime),copy.deepcopy(value)
 def raw_adapter(output_root,*a,**k):
  raw=live_raw(output_root,raw_root='C:/OmniAgent/local-data/raw27',metadata_path='C:/OmniAgent/parking27/raw-metadata27.json.gz',path_map={'boards/cc/chat-history27/':'C:/OmniAgent/local/chat-history27'})
  source=raw.record(sid);assert source['sourceHash']==selected['sourceHashes'][sid],'Source changed; cannot replay stale model result'
  raw.pending=lambda document:[sid] if sid not in document.get('examinedIds',[]) else []
  return raw
 def pipeline(root_arg,workspace,**kwargs):
  previous=list(Path('C:/OmniAgent/local/runner/_test/ideas28-controller-before-fix01/controller/_test').glob('*/scope-cache.json.gz'))
  cache=previous[0] if previous else Path('C:/OmniAgent/local/runner/ideas-scope-cache-v2.json.gz')
  if cache.exists():shutil.copyfile(cache,Path(workspace)/'scope-cache.json.gz')
  return real_execute(root_arg,workspace,**kwargs,selected_get=None,invoke_model=replay)
 import functools
 pipeline=functools.wraps(real_execute)(pipeline)
 patches=[patch.object(controller,'HOME',home),patch.object(controller,'WORK',work),patch.object(controller,'OUTPUT',root),patch.object(ideas,'LocalRaw',raw_adapter),patch.object(ideas,'execute',pipeline),patch.object(time,'monotonic',clock)]
 from contextlib import ExitStack
 with ExitStack() as stack:
  for p in patches:stack.enter_context(p)
  for module in (controller,ideas,consumer28,journal):stack.enter_context(patch.object(module,'datetime',ClockDate))
  try:
   code=controller.run(SimpleNamespace(job='ideas-judgment-r27',live=True,model=None,timeout=60,job_budget=240,output_root=None,reference_mode='direct',acceptance_now=False))
   error=None
  except Exception as exc:code=2;error={'type':type(exc).__name__,'reason':str(exc)}
 wall=real_monotonic()-start;events=json.loads((root/'gate/shift-journal.json').read_text(encoding='utf-8'))['events']
 receipts=list((work/'_test').glob('*/receipt.json'));receipt=json.loads(receipts[-1].read_text(encoding='utf-8')) if receipts else {}
 wal=receipts[-1].parent/'publish/transaction.json' if receipts else None
 review=json.loads((root/ideas.REVIEW).read_text(encoding='utf-8'))
 result={'kind':'actual normal controller/pipeline/qualification/publisher/consumer replay; private occurrence only','privateTransportProofReboundForReplay':args.current_transport,'originalProductionProofSHA256':hashlib.sha256(proof_bytes).hexdigest(),'loadedSourceSHA256':loaded_hashes,'exitCode':code,'error':error,'budgetSeconds':240,'claimLeaseSeconds':300,'realHostWallSeconds':round(wall,3),'recordedModelSeconds':offset[0],'totalAccountedClockSeconds':round(wall+offset[0],3),'normalModel':receipt.get('model'),'modelResponses':calls,'globalRemaining':review.get('remainingCount'),'archiveComplete':review.get('complete'),'events':[{'status':e['status'],'at':e['at'],'leaseUntil':e.get('leaseUntil'),'reason':e.get('reason')} for e in events],'hostOutcome':receipt.get('hostOutcome'),'liveVerified':receipt.get('liveVerified'),'publicationPartial':receipt.get('publicationPartial'),'qualificationFlags':{k:receipt.get('diff',{}).get(k) for k in ('qualityAcceptance','substanceMatch','recordQualityAcceptance','recordSubstanceMatch','publicationReady')},'wal':json.loads(wal.read_text(encoding='utf-8')) if wal and wal.exists() else None,'sourceQueueDisclosure':'Only the one actual recorded source is selected for replay; full metadata/scope scan is real and all other IDs remain unprocessed/pending. The entire original multi-record GPT6 call runtime is charged conservatively. This is NOT a new AI review or a live occurrence.','productionWrites':False,'newAI':False}
 (base/'controller-proof.json').write_bytes(encoded(result));print(json.dumps({k:v for k,v in result.items() if k not in ('wal','events')}))

if __name__=='__main__':main()
