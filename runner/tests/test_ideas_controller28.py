"""Actual controller/qualification/publisher/consumer with isolated typed inputs."""
import copy,json,sys,tempfile,unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import run as controller
import pipelines,qualification,consumer28
from storage import encoded,digest

JOB='ideas-judgment-r27'
FILES=['boards/parking/'+n for n in ('items.json','from-others27.json','suggested27.json','review27.json')]


def spawned_fixture_pipeline(job_name,root,workspace,skills,**kwargs):
 from sources import Sources
 if kwargs['chosen_model']!='gpt-6-luna' or kwargs['budget']!=240:raise AssertionError('controller changed model/budget')
 sources=Sources(root,workspace)
 control=sources.json('fixture-control.json')
 original={p:sources.json(p) for p in FILES}
 candidate=workspace/'_test/candidate';after=copy.deepcopy(original)
 after[FILES[-1]].update(examinedIds=['old','actually-reviewed'],remainingCount=99998)
 for p,v in after.items():
  target=candidate/p;target.parent.mkdir(parents=True,exist_ok=True);target.write_bytes(encoded(v))
 source='boards/parking/source-details27/actual-chosen-source.html'
 (candidate/source).parent.mkdir(parents=True,exist_ok=True);(candidate/source).write_bytes(b'<html>Selected fixture source only.</html>')
 return {'job':JOB,'model':'gpt-6-luna','realInputsReviewed':True,'sourceHashes':control['sourceHashes'],'runtime':[{'toolEvents':0,'exitCode':0,'timedOut':control['failedModel'],'runtimeSeconds':30.157}],'runtimeSeconds':95,'candidateRoot':str(candidate),'diff':{'actualModelRecords':1,'recordsMerged':1,'coverage':{'modelReviewed':1},'complete':False,'remainingCount':99998,'qualityAcceptance':False,'substanceMatch':False,'conflicts':[],'issues':[],'sourceBlockers':['Teams'],'outputPaths':FILES+[source],'fileCAS':{p:digest((Path(root)/p).read_bytes()) for p in FILES}}}

class IdeasController(unittest.TestCase):
 def fixture(self,failed_model=False):
  temporary=tempfile.TemporaryDirectory(dir='C:/OmniAgent/runner/_test');self.addCleanup(temporary.cleanup);base=Path(temporary.name)
  output=base/'business';home=base/'runner';work=base/'private';home.mkdir()
  def write(path,value):path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(encoded(value))
  original={p:({'docs':{'old':{'status':'Doing','userEdit':'keep'}},'metadata':'preserve'} if p!=FILES[-1] else {'examinedIds':['old'],'remainingCount':99999,'complete':False}) for p in FILES}
  for p,v in original.items():write(output/p,v)
  write(output/'gate/shift-journal.json',{'events':[]})
  rules=output/'gate/procedures/shift-rules.txt';rules.parent.mkdir(parents=True,exist_ok=True);rules.write_text('R28 PC OCCURRENCE CLAIM V1',encoding='utf-8')
  central=base/'central.py';central.write_text('fallback_pc_slots28 = True',encoding='utf-8')
  job={'name':JOB,'journalJob':JOB,'enabled':True,'approvedModel':'gpt-6-luna','blockers':[],'outputs':FILES}
  write(home/'jobs.json',{'jobs':[job]})
  proof={'job':JOB,'model':'gpt-6-luna','activationMode':'incremental','recordQualityAcceptance':True,'recordSubstanceMatch':True,'realInputsReviewed':True,'codeHashes':qualification.code_hashes(JOB),'sourceHashes':{'qualified-input':{'sha256':'d'*64}},'candidateReceipt':'independent-main-review'}
  write(work/'proofs'/f'{JOB}.json',proof)
  write(output/'fixture-control.json',{'failedModel':failed_model,'sourceHashes':proof['sourceHashes']})
  def execute(job_name,root,workspace,skills,**kwargs):
   self.assertEqual(kwargs['chosen_model'],'gpt-6-luna');self.assertEqual(kwargs['budget'],240)
   candidate=workspace/'_test/candidate';after=copy.deepcopy(original);after[FILES[-1]].update(examinedIds=['old','actually-reviewed'],remainingCount=99998)
   for p,v in after.items():write(candidate/p,v)
   source='boards/parking/source-details27/actual-chosen-source.html';(candidate/source).parent.mkdir(parents=True,exist_ok=True);(candidate/source).write_bytes(b'<html>Selected fixture source only.</html>')
   return {'job':JOB,'model':'gpt-6-luna','realInputsReviewed':True,'sourceHashes':proof['sourceHashes'],'runtime':[{'toolEvents':0,'exitCode':0,'timedOut':failed_model,'runtimeSeconds':30.157}],'runtimeSeconds':95,'candidateRoot':str(candidate),'diff':{'actualModelRecords':1,'recordsMerged':1,'coverage':{'modelReviewed':1},'complete':False,'remainingCount':99998,'qualityAcceptance':False,'substanceMatch':False,'conflicts':[],'issues':[],'sourceBlockers':['Teams'],'outputPaths':FILES+[source],'fileCAS':{p:digest((output/p).read_bytes()) for p in FILES}}}
  original_path=controller.Path
  contexts=[patch.object(controller,'HOME',home),patch.object(controller,'WORK',work),patch.object(controller,'OUTPUT',output),patch.object(controller,'Path',side_effect=lambda value:central if str(value)=='C:/OmniAgent/shifts/shifts.py' else original_path(value)),patch('scheduler_budget28.read_actual_limit',return_value={'actualExecutionTimeLimit':'PT420S','actualSchedulerSeconds':420})]
  return output,work,original,contexts

 def run_case(self,failed=False):
  from contextlib import ExitStack
  output,work,original,contexts=self.fixture(failed)
  with ExitStack() as stack:
   for context in contexts:stack.enter_context(context)
   result=controller.run(SimpleNamespace(job=JOB,live=True,output_root=None,model=None,timeout=60,job_budget=240,reference_mode='direct',acceptance_now=False),candidate_pipeline=spawned_fixture_pipeline)
  workspace=next((work/'_test').iterdir());receipt=json.loads((workspace/'receipt.json').read_text(encoding='utf-8'));events=json.loads((output/'gate/shift-journal.json').read_text(encoding='utf-8'))['events']
  return result,output,workspace,receipt,events,original

 def test_completed_claimed_batch_is_done_without_claiming_archive_completion(self):
  result,output,workspace,receipt,events,original=self.run_case()
  self.assertEqual(result,0);self.assertEqual([r['status'] for r in events],['started','done'])
  self.assertTrue(events[-1]['liveVerified']);self.assertTrue(receipt['liveVerified']);self.assertTrue(receipt['publicationPartial'])
  self.assertFalse(receipt['diff']['complete']);self.assertEqual(receipt['diff']['remainingCount'],99998)
  self.assertFalse(receipt['diff']['qualityAcceptance']);self.assertTrue(receipt['diff']['recordQualityAcceptance'])
  audit=events[-1]['sourceAudit'];self.assertEqual(audit['completionScope'],'claimed-records');self.assertFalse(audit['archiveComplete']);self.assertEqual(audit['remainingCount'],99998)
  self.assertFalse((workspace/'gate/pc-codex-handoff.json').exists())
  review=json.loads((output/FILES[-1]).read_text(encoding='utf-8'));self.assertEqual(review['examinedIds'],['old','actually-reviewed']);self.assertFalse(review['complete'])
  for p in FILES[:3]:self.assertEqual(json.loads((output/p).read_text(encoding='utf-8')),original[p])
  wal=json.loads((workspace/'publish/transaction.json').read_text(encoding='utf-8'));self.assertTrue(wal['committed'][0].endswith('.html'));self.assertEqual(wal['committed'][-1],FILES[-1])

 def test_actual_model_failure_still_hands_off_without_publishing(self):
  result,output,workspace,receipt,events,original=self.run_case(True)
  self.assertEqual(result,2);self.assertEqual([r['status'] for r in events],['started','failed','handoff'])
  self.assertFalse(receipt['liveVerified']);self.assertFalse((workspace/'publish/transaction.json').exists())
  for p in FILES:self.assertEqual(json.loads((output/p).read_text(encoding='utf-8')),original[p])

if __name__=='__main__':unittest.main()
