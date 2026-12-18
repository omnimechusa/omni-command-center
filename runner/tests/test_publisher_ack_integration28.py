"""Actual sealed validator + actual ACK verifier, public synthetic GET transport."""
import copy,json,pathlib,sys,tempfile,unittest
from datetime import datetime,timezone,timedelta
from unittest.mock import patch
from urllib.parse import quote_plus
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'src'))
import publish,todo_action_ack28 as ack
import test_todo_action_ack28 as samples
from ci_contract_fixture28 import bind_ci_runtime
from policy import Blocked
from storage import encoded

class PublisherAckIntegration(unittest.TestCase):
 def setUp(self):
  self.enterContext(bind_ci_runtime());self.temp=tempfile.TemporaryDirectory(prefix='actual-publisher-ack28-');self.addCleanup(self.temp.cleanup);self.base=pathlib.Path(self.temp.name).resolve();self.root=self.base/'business';self.work=self.base/'work';self.candidate=self.work/'candidate';self.now=datetime.now(timezone.utc);self.claim={'occurrence':'todo-done-check|2026-12-17|0545','claimId':'FAKE_CLAIM_28'}
  self.add='assistant/todo-actions/FAKE_INPUT_ADD.json';self.complete='assistant/todo-actions/FAKE_INPUT_COMPLETE.json';self.raw=encoded(samples.REQUEST)
  self.receipt={'candidateRoot':str(self.candidate),'sourceHashes':{},'diff':{'qualityAcceptance':True,'substanceMatch':True,'outputPaths':[self.add,self.complete],'fileCAS':{}}};self.job={'name':'todo-done-check','outputs':['assistant/todo-donecheck-queue.json']}
  for relative,raw in {self.add:self.raw,self.complete:encoded({'action':'complete','listId':samples.REQUEST['listId'],'taskId':'FAKE_ORIGINAL_TASK_28'})}.items():
   p=self.candidate/relative;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw)
  documents,_=publish.receipt_buffers(self.work,self.job,self.receipt,self.claim);self.final_add=next(p for p in documents if '-00-add-' in p);self.started=False;self.calls=[];self.hosts=[];self.progress=[];self.fail_source=False
 def read(self,operation,*,timeout,**arguments):
  self.calls.append(operation)
  if operation=='definition':return samples.definition()
  if operation=='list':return {'id':samples.REQUEST['listId']}
  if operation=='runs':
   rows=[{'name':'SAMPLE','properties':{'startTime':(self.now-timedelta(minutes=2)).isoformat(),'status':'Succeeded'}}]
   if self.started:rows.insert(0,{'name':'RUN1','properties':{'startTime':(self.now-timedelta(seconds=1)).isoformat(),'status':'Failed'}})
   return {'value':rows}
  if operation=='snapshot':
   if self.fail_source:raise RuntimeError('FAKE source unavailable')
   result=samples.snapshot(arguments['run_id']);result['actions'][ack.GET]['inputs']['parameters']['id']=quote_plus(quote_plus('/'+ack.PREFIX+(self.final_add if arguments['run_id']=='RUN1' else 'assistant/todo-actions/OTHER.json')))
   result['actions']['Move_file']['status']='Failed';return result
  if operation=='task':return {'id':'FAKE_CREATED_TASK_28','title':samples.REQUEST['title'],'dueDateTime':{'dateTime':samples.REQUEST['due']}}
  raise AssertionError('unexpected GET operation')
 def context(self):
  test=self;native_path=pathlib.Path;actual_host=ack.HostAckProvider
  def host(*args,**kwargs):
   value=actual_host(*args,**kwargs);test.hosts.append(value);return value
  def paths(value):
   fixed=str(value).replace('\\','/')
   if fixed=='C:/OmniAgent/runner/acknowledgements/todo-actions28':return self.base/'ack-wal'
   if fixed=='C:/OmniAgent/runner/transactions':return self.base/'publisher-index'
   return native_path(value)
  import contextlib
  stack=contextlib.ExitStack();stack.enter_context(patch.object(ack,'LOCAL',self.base));stack.enter_context(patch.object(ack,'PCReadOnly',return_value=self));stack.enter_context(patch.object(ack,'HostAckProvider',side_effect=host));stack.enter_context(patch.object(publish,'Path',side_effect=paths));stack.enter_context(patch.object(publish,'read_authoritative',return_value={'events':[]}));stack.enter_context(patch.object(publish,'authorize_write'));return stack
 def test_actual_ACK_verifier_precedes_COMPLETE_and_retains_cleanup_pending(self):
  native=publish.atomic
  def write(path,raw):
   p=pathlib.Path(path).resolve()
   if p.is_relative_to((self.root/'assistant/todo-actions').resolve()):
    action=json.loads(raw)['action']
    if action=='add':
     state=json.loads(self.hosts[0].session.file(samples.REQUEST).read_bytes());self.assertEqual(state['state'],'awaiting_ack')
    else:self.assertIn('task',self.calls)
    result=native(path,raw)
    if action=='add':self.started=True
    return result
   return native(path,raw)
  with self.context(),patch.object(publish,'atomic',side_effect=write):
   state=publish.publish_receipt(self.root,self.work,self.job,self.receipt,self.base/'journal',self.claim,runtime_guard=lambda:None,ack_progress=self.progress.append)
  self.assertEqual(state['status'],'committed_readback_verified');evidence=next(iter(state['acknowledgedAdds'].values()));self.assertTrue(evidence['cleanupPending']);self.assertTrue(pathlib.Path(evidence['ackWAL']).is_file());self.assertTrue(self.progress);self.assertEqual(evidence['createdTaskId'],'FAKE_CREATED_TASK_28')
 def test_actual_missing_ACK_source_refuses_before_publisher_WAL_or_ADD(self):
  self.fail_source=True
  with self.context(),patch.object(publish,'atomic') as write,patch.object(publish,'lock') as lock:
   with self.assertRaisesRegex(Blocked,'host_ack_unavailable_zero_writes'):publish.publish_receipt(self.root,self.work,self.job,self.receipt,self.base/'journal',self.claim,runtime_guard=lambda:None)
   write.assert_not_called();lock.assert_not_called()
  self.assertFalse((self.work/'publish/transaction.json').exists());self.assertFalse(any((self.base/'ack-wal').glob('*.json')))

if __name__=='__main__':unittest.main()
