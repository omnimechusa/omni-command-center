"""Actual validator/public FAKE bytes: mandatory prepared CI-owned sealed fixture."""
import contextlib,copy,json,pathlib,sys,tempfile,unittest
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]/'src'))
import feed_contract28 as contracts
import publish
from policy import Blocked
from storage import encoded,digest
from replies import QUEUE,PACKETS,META
from ci_contract_fixture28 import bind_ci_runtime,public_artifact
from ack_fixture28 import SyntheticAck

class PublicContractIntegrationTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.binding=bind_ci_runtime();cls.spec=cls.binding.__enter__();cls.addClassCleanup(cls.binding.__exit__,None,None,None)
  cls.manifest=json.loads((contracts.RUNTIME/'hub/schemas/manifest.v1.json').read_text(encoding='utf-8'));cls.rules={f['path'].removeprefix(contracts.PREFIX):f for f in cls.manifest['feeds']}
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory(prefix='public-contract28-');self.addCleanup(self.temp.cleanup);self.base=pathlib.Path(self.temp.name);self.root=self.base/'co';self.work=self.base/'work';self.candidate=self.work/'candidate';self.claim={'occurrence':'todo-done-check|2026-12-17|05:45','claimId':'FAKE_CLAIM_28'}
 def fixture(self,path):return encoded(copy.deepcopy(self.rules[path]['fixture']))
 def candidate_files(self,documents):
  for relative,raw in documents.items():
   p=self.candidate/relative;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw)
  return {'candidateRoot':str(self.candidate),'sourceHashes':{},'diff':{'qualityAcceptance':True,'substanceMatch':True,'outputPaths':list(documents),'fileCAS':{}}}
 def test_one_invalid_document_zero_WAL_index_lock_or_business_writes(self):
  docs={QUEUE:self.fixture(QUEUE),PACKETS:self.fixture(PACKETS),META:b'{"docs":[]}' };receipt=self.candidate_files(docs);job={'name':'reply-drafts','outputs':list(docs)}
  old=self.root/QUEUE;old.parent.mkdir(parents=True);old.write_bytes(b'FAKE_LAST_GOOD_28')
  with patch.object(publish,'atomic') as write,patch.object(publish,'lock') as lock,patch.object(publish,'read_authoritative') as read:
   with self.assertRaisesRegex(Blocked,'feed_contract_batch_refused'):publish.publish_receipt(self.root,self.work,job,receipt,self.base/'journal',self.claim)
   write.assert_not_called();lock.assert_not_called();read.assert_not_called()
  self.assertEqual(old.read_bytes(),b'FAKE_LAST_GOOD_28');self.assertFalse((self.work/'publish/transaction.json').exists())
 def test_legacy_reply_entry_validates_entire_final_encoded_batch_before_writes(self):
  documents={p:json.loads(self.fixture(p)) for p in (QUEUE,PACKETS,META)};documents[META]={'docs':[]}
  with patch.object(publish,'atomic') as write,patch.object(publish,'lock') as lock:
   with self.assertRaisesRegex(Blocked,'feed_contract_batch_refused'):publish.publish_reply(self.root,self.work,documents,{p:'FAKE' for p in documents},{'qualityAcceptance':True,'substanceMatch':True},self.base/'journal',self.claim)
   write.assert_not_called();lock.assert_not_called()
 def test_unknown_published_path_is_not_silently_skipped(self):
  path='boards/FAKE_UNREGISTERED_28.json';receipt=self.candidate_files({path:b'{}'})
  with patch.object(publish,'atomic') as write:
   with self.assertRaisesRegex(Blocked,'unregistered_not_a_pass'):publish.publish_receipt(self.root,self.work,{'name':'reply-drafts','outputs':[path]},receipt,self.base/'journal',self.claim)
   write.assert_not_called()
 def test_bad_dynamic_HTML_refuses_whole_batch_before_any_write(self):
  path='boards/parking/source-details27/'+('a'*64)+'.html';receipt=self.candidate_files({'boards/parking/items.json':self.fixture('boards/parking/items.json'),path:b'<html><body><script>void 0</script></body></html>'})
  with patch.object(publish,'atomic') as write:
   with self.assertRaisesRegex(Blocked,'feed_contract_batch_refused'):publish.publish_receipt(self.root,self.work,{'name':'ideas-judgment-r27','outputs':['boards/parking/items.json']},receipt,self.base/'journal',self.claim)
   write.assert_not_called()
 def test_private_lucas_journal_event_is_not_submitted_as_whole_feed(self):
  receipt={'diff':{'qualityAcceptance':True,'substanceMatch':True,'journalOnly':True}}
  with patch.object(publish,'ContractBatch') as batch,patch.object(publish,'atomic') as write,patch.object(publish,'read_authoritative',return_value={'events':[]}),patch.object(publish,'authorize_write') as authorize:
   result=publish.publish_receipt(self.root,self.work,{'name':'lucas-filing-backstop'},receipt,self.base/'journal',self.claim)
   self.assertEqual(result['committed'],[]);batch.assert_not_called();write.assert_not_called();authorize.assert_called_once()
 def test_action_destinations_are_renamed_and_have_actual_contracts(self):
  original='assistant/todo-actions/FAKE_RANDOM_ID_28.json';added='assistant/todo-actions/FAKE_RANDOM_ADD_28.json';receipt=self.candidate_files({original:encoded({'action':'complete','taskId':'FAKE_TASK_28','listId':'FAKE_LIST_28'}),added:encoded({'action':'add','listId':'FAKE_LIST_28','title':'FAKE_NEXT_STEP_28','due':'2026-12-18T17:00:00'})});job={'name':'todo-done-check','outputs':['assistant/todo-donecheck-queue.json']};documents,_=publish.receipt_buffers(self.work,job,receipt,self.claim)
  self.assertNotIn(original,documents);self.assertNotIn(added,documents);self.assertTrue(any('-10-complete-' in p for p in documents));self.assertTrue(any('-00-add-' in p for p in documents))
  # This positive requirement deliberately remains blocked until the exact
  # dynamic action contract is present in the approved sealed registry.
  approved=contracts.ContractBatch().ensure(documents);self.assertEqual(len(approved),2)
 def test_changed_actual_merged_bytes_require_new_sealed_validation(self):
  good={QUEUE:self.fixture(QUEUE)};batch=contracts.ContractBatch();batch.ensure(good)
  with self.assertRaisesRegex(Blocked,'feed_contract_batch_refused'):batch.ensure({QUEUE:b'{"docs":[]}'})
  self.assertTrue(digest(batch.ensure(good)[QUEUE])==digest(good[QUEUE]))
 def test_credential_policy_is_not_waived_and_values_are_not_echoed(self):
  value=json.loads(self.fixture(QUEUE));value['password']='FAKE_PRIVATE_VALUE_NOT_FOR_LOG_28'
  with self.assertRaises(Blocked) as raised:contracts.ContractBatch().ensure({QUEUE:encoded(value)})
  self.assertIn('credential_field_forbidden',str(raised.exception));self.assertNotIn('FAKE_PRIVATE_VALUE_NOT_FOR_LOG_28',str(raised.exception))
 def test_first_write_actual_publisher_preserves_bodies_and_add_complete_order(self):
  queue='assistant/todo-donecheck-queue.json';log,logbytes=public_artifact('assistant-log28');old=self.fixture(queue)
  for relative,raw in {queue:old,log:logbytes}.items():
   p=self.root/relative;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw)
  complete='assistant/todo-actions/FAKE_RANDOM_COMPLETE_28.json';add='assistant/todo-actions/FAKE_RANDOM_ADD_28.json'
  bodies={queue:old,complete:encoded({'action':'complete','listId':'FAKE+OPAQUE==','taskId':'FAKE/NOT-A-UUID'}),add:encoded({'action':'add','listId':'FAKE+OPAQUE==','title':'FAKE next step','due':'2026-12-18T17:00:00'}),log:logbytes}
  receipt=self.candidate_files(bodies);receipt['diff']['fileCAS']={queue:digest(old),log:digest(logbytes)};job={'name':'todo-done-check','outputs':[queue]};native_path=pathlib.Path
  events=[];native_atomic=publish.atomic
  def track(path,raw):
   if native_path(path).resolve().is_relative_to((self.root/'assistant/todo-actions').resolve()):events.append(('file',json.loads(raw)['action']))
   return native_atomic(path,raw)
  with patch.object(publish,'Path',side_effect=lambda p:self.base/'transaction-index' if str(p).replace('\\','/')=='C:/OmniAgent/runner/transactions' else native_path(p)),patch.object(publish,'read_authoritative',return_value={'events':[]}),patch.object(publish,'authorize_write'),patch.object(publish,'atomic',side_effect=track):
   state=publish.publish_receipt(self.root,self.work,job,receipt,self.base/'journal',self.claim,host_ack_provider=SyntheticAck(events=events))
  self.assertEqual(state['status'],'committed_readback_verified');self.assertIn('-00-add-',state['committed'][0]);self.assertIn('-10-complete-',state['committed'][1]);self.assertEqual(state['committed'][-2:],[log,queue])
  self.assertTrue((self.root/state['committed'][0]).read_bytes()==bodies[add]);self.assertTrue((self.root/state['committed'][1]).read_bytes()==bodies[complete])
  self.assertLess(next(i for i,e in enumerate(events) if e[0]=='ack'),events.index(('file','complete')));self.assertEqual(len(state['acknowledgedAdds']),1)
 def test_actual_Flow_optional_due_and_opaque_ID_contract(self):
  base='assistant/todo-actions/todo-done-check-2026-12-17-0545-';buffers={}
  examples=[{'action':'add','listId':'FAKE+OPAQUE==','title':'FAKE without due'},{'action':'complete','listId':'FAKE+OPAQUE==','taskId':'FAKE/OPAQUE==','due':None,'owner':None,'assignee':'FAKE','person':'FAKE'},{'action':'complete','listId':'FAKE','taskId':'FAKE','due':''}]
  for i,value in enumerate(examples):
   rank='00-add' if value['action']=='add' else '10-complete';buffers[base+rank+'-'+(str(i)*32)+'.json']=encoded(value)
  self.assertEqual(len(contracts.ContractBatch().ensure(buffers)),3)
 def paired_plan(self):
  add='assistant/todo-actions/FAKE_ADD_28.json';complete='assistant/todo-actions/FAKE_COMPLETE_28.json';receipt=self.candidate_files({add:encoded({'action':'add','listId':'FAKE_LIST','title':'FAKE next step'}),complete:encoded({'action':'complete','listId':'FAKE_LIST','taskId':'FAKE_TASK'})})
  return {'name':'todo-done-check','outputs':['assistant/todo-donecheck-queue.json']},receipt
 def test_paired_without_ready_ACK_is_zero_write_before_WAL_or_lock(self):
  job,receipt=self.paired_plan()
  for provider in (None,SyntheticAck(ready=False)):
   with self.subTest(provider=type(provider).__name__),patch.object(publish,'atomic') as write,patch.object(publish,'lock') as lock,patch.object(publish,'read_authoritative') as read:
    with self.assertRaisesRegex(Blocked,'host_ack_unavailable_zero_writes'):publish.publish_receipt(self.root,self.work,job,receipt,self.base/'journal',self.claim,host_ack_provider=provider)
    write.assert_not_called();lock.assert_not_called();read.assert_not_called()
 def test_ACK_uncertainty_blocks_COMPLETE_and_blind_reADD(self):
  job,receipt=self.paired_plan();native_path=pathlib.Path
  with patch.object(publish,'Path',side_effect=lambda p:self.base/'transaction-index' if str(p).replace('\\','/')=='C:/OmniAgent/runner/transactions' else native_path(p)),patch.object(publish,'read_authoritative',return_value={'events':[]}),patch.object(publish,'authorize_write'):
   with self.assertRaisesRegex(Blocked,'publication_uncertain'):publish.publish_receipt(self.root,self.work,job,receipt,self.base/'journal',self.claim,host_ack_provider=SyntheticAck(fail=True))
   state=json.loads((self.work/'publish/transaction.json').read_bytes());self.assertEqual(len(state['committed']),1);self.assertIn('-00-add-',state['committed'][0]);self.assertIn('no_COMPLETE',state['acknowledgementFailure']['code']);self.assertFalse(any('-10-complete-' in p.name for p in (self.root/'assistant/todo-actions').glob('*')))
   with patch.object(publish,'atomic') as write:
    with self.assertRaisesRegex(Blocked,'inspect_WAL'):publish.publish_receipt(self.root,self.work/'retry',job,receipt,self.base/'journal',self.claim,host_ack_provider=SyntheticAck())
    write.assert_not_called()
 def test_done_folder_or_wrong_content_hash_is_not_an_ACK(self):
  job,receipt=self.paired_plan();native_path=pathlib.Path
  for number,provider in enumerate([SyntheticAck(done_only=True),SyntheticAck(wrong_hash=True)]):
   root=self.root/str(number);work=self.work/str(number)
   with self.subTest(case=number),patch.object(publish,'Path',side_effect=lambda p:self.base/'transaction-index' if str(p).replace('\\','/')=='C:/OmniAgent/runner/transactions' else native_path(p)),patch.object(publish,'read_authoritative',return_value={'events':[]}),patch.object(publish,'authorize_write'):
    with self.assertRaisesRegex(Blocked,'publication_uncertain'):publish.publish_receipt(root,work,job,receipt,self.base/'journal',self.claim,host_ack_provider=provider)
    state=json.loads((work/'publish/transaction.json').read_bytes());self.assertEqual(len(state['committed']),1);self.assertIn('-00-add-',state['committed'][0])
 def test_standalone_ADD_or_COMPLETE_does_not_require_ACK_provider(self):
  native_path=pathlib.Path
  for kind,value in [('add',{'action':'add','listId':'FAKE','title':'FAKE'}),('complete',{'action':'complete','listId':'FAKE','taskId':'FAKE'})]:
   receipt=self.candidate_files({'assistant/todo-actions/FAKE_'+kind+'.json':encoded(value)});job={'name':'todo-done-check','outputs':['assistant/todo-donecheck-queue.json']}
   with self.subTest(kind=kind),patch.object(publish,'Path',side_effect=lambda p:self.base/'transaction-index' if str(p).replace('\\','/')=='C:/OmniAgent/runner/transactions' else native_path(p)),patch.object(publish,'read_authoritative',return_value={'events':[]}),patch.object(publish,'authorize_write'):
    state=publish.publish_receipt(self.root/kind,self.work/kind,job,receipt,self.base/'journal',self.claim)
    self.assertEqual(state['status'],'committed_readback_verified');self.assertEqual(len(state['committed']),1)

if __name__=='__main__':unittest.main()
