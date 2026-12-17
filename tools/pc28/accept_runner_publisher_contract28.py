"""Explicit local acceptance: actual runtime/private inputs mandatory; no skips.

Hosted CI has separate actual public-source validation. This explicit local
preinstall tool additionally requires the real four candidate sets, never skips.
"""
import contextlib,copy,hashlib,json,pathlib,sys,tempfile,unittest
from unittest.mock import patch

ROOT=pathlib.Path(__file__).resolve().parents[2]/'runner';sys.path.insert(0,str(ROOT/'src'))
import feed_contract28 as contracts
import publish
from policy import Blocked
from storage import encoded,digest
from replies import QUEUE,PACKETS,META


class SealedPublisherTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.manifest=json.loads((contracts.RUNTIME/'hub/schemas/manifest.v1.json').read_text(encoding='utf-8'));cls.rules={f['path'].removeprefix(contracts.PREFIX):f for f in cls.manifest['feeds']}
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory(prefix='runner-contract28-',dir='C:/OmniAgent/local');self.addCleanup(self.temp.cleanup);self.base=pathlib.Path(self.temp.name);self.root=self.base/'co';self.work=self.base/'work';self.candidate=self.work/'candidate';self.claim={'occurrence':'todo-done-check|2026-12-17|05:45','claimId':'FAKE_CLAIM_28'}
 def fixture(self,path):return encoded(copy.deepcopy(self.rules[path]['fixture']))
 def candidate_files(self,documents):
  for relative,raw in documents.items():
   p=self.candidate/relative;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(raw)
  return {'candidateRoot':str(self.candidate),'sourceHashes':{},'diff':{'qualityAcceptance':True,'substanceMatch':True,'outputPaths':list(documents),'fileCAS':{}}}
 def test_all_four_real_candidate_final_buffers_read_only(self):
  specifications=[('reply-drafts','C:/OmniAgent/runner/_test/reply94-addon4-20261217-005028/receipt.json','_test/candidate'),('ideas-judgment-r27','C:/OmniAgent/local/runner/_test/ideas28-addon4-cloudbase-100926/activation-receipt.json','_test/candidate'),('todo-done-check','C:/OmniAgent/runner/_test/todo-controller-qualified-20261216-220128-9bd007/receipt.json','candidate'),('lucas-filing-backstop','C:/OmniAgent/runner/_test/lucas-filing-20261217T043959Z-711dd76d/receipt.json','_test/candidate')]
  final={};sources={};jobs={j['name']:j for j in json.loads(pathlib.Path('C:/OmniAgent/runner/jobs.json').read_text())['jobs']};counts={}
  for name,receipt_path,relative in specifications:
   p=pathlib.Path(receipt_path);receipt=json.loads(p.read_text());candidate=pathlib.Path(receipt.get('candidateRoot') or p.parent/relative)
   # Do not alter a historical receipt or its substance/admission flags.
   # The existing real pipelines.execute wrapper enumerates candidate files
   # into diff.outputPaths after the specialized collector returns. Reproduce
   # that pure read-only step; never invoke execute/model/collector here.
   diff=dict(receipt['diff'])
   diff['outputPaths']=[] if diff.get('journalOnly') else [p.relative_to(candidate).as_posix() for p in candidate.rglob('*') if p.is_file()]
   plan=dict(receipt,candidateRoot=str(candidate),diff=diff);documents,_=publish.receipt_buffers(p.parent,jobs[name],plan,self.claim);counts[name]=len(documents)
   if name=='lucas-filing-backstop':self.assertTrue(not documents);continue
   for path,raw in documents.items():
    self.assertNotIn(path,final);final[path]=raw;sources[str(candidate/path)]=digest(raw)
  approved=contracts.ContractBatch().ensure(final);self.assertEqual(len(approved),22);self.assertEqual(list(counts.values()),[3,17,2,0])
  self.assertTrue(all(digest(pathlib.Path(p).read_bytes())==sha for p,sha in sources.items()),'Read-only candidate bytes changed')
  out=pathlib.Path('C:/OmniAgent/runner/evidence28/feed-contract28/publisher-final-candidate-readonly.json')
  out.write_text(json.dumps({'runtime':str(contracts.RUNTIME),'manifestSHA256':contracts.MANIFEST_SHA256,'counts':counts,'pass':22,'privateLucasEventsNotFeed':True,'originalBytesUnchanged':True,'sourceHashes':sources,'jobsModelsLiveWrites':0},indent=2)+'\n')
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



def require_local_inputs():
 paths=[contracts.RUNTIME/'tree-manifest.json',pathlib.Path('C:/OmniAgent/runner/jobs.json'),pathlib.Path('C:/OmniAgent/runner/_test/reply94-addon4-20261217-005028/receipt.json'),pathlib.Path('C:/OmniAgent/local/runner/_test/ideas28-addon4-cloudbase-100926/activation-receipt.json'),pathlib.Path('C:/OmniAgent/runner/_test/todo-controller-qualified-20261216-220128-9bd007/receipt.json'),pathlib.Path('C:/OmniAgent/runner/_test/lucas-filing-20261217T043959Z-711dd76d/receipt.json')]
 missing=[str(p) for p in paths if not p.is_file()]
 if missing:
  print(json.dumps({'status':'LOCAL_ACCEPTANCE_INPUTS_MISSING','paths':missing,'accepted':False}));raise SystemExit(2)
 contracts._verify_runtime()

if __name__=='__main__':
 require_local_inputs();unittest.main()
