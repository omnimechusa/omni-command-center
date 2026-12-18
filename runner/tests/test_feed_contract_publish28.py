"""Portable protocol unit tests; no installed runtime or business input reads.

Protocol stubs are explicit here. Actual public-source validation lives in
test_public_contract_fixture28; private preinstall acceptance is a separate tool.
"""
import contextlib,copy,hashlib,json,pathlib,sys,tempfile,unittest
from unittest.mock import patch

ROOT=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(ROOT/'src'))
import feed_contract28 as contracts
import publish
from policy import Blocked
from storage import encoded,digest
from replies import QUEUE,PACKETS,META


class ContractProtocolTests(unittest.TestCase):
 def test_unknown_or_malformed_runtime_fails_before_process(self):
  with tempfile.TemporaryDirectory(prefix='missing-contract28-') as tmp:
   with patch.object(contracts,'RUNTIME',pathlib.Path(tmp)),patch.object(contracts.subprocess,'run') as run:
    with self.assertRaisesRegex(Blocked,'integrity_failed'):contracts.ContractBatch().ensure({QUEUE:b'{}'})
    run.assert_not_called()
 def test_path_case_alias_and_journal_direct_publish_refused(self):
  for documents in [{QUEUE:b'{}',QUEUE.upper():b'{}'},{'../FAKE.json':b'{}'},{'gate/shift-journal.json':b'{"events":[]}'}]:
   with self.subTest(paths=list(documents)),patch.object(contracts,'_validate_runtime') as validate:
    with self.assertRaises(Blocked):contracts.ContractBatch().ensure(documents)
    validate.assert_not_called()
 def test_remerged_bytes_are_revalidated_and_old_approval_cannot_bless_bad_merge(self):
  with patch.object(contracts,'_validate_runtime',side_effect=[({'path':QUEUE},),Blocked('FAKE bad merge')]) as validate:
   batch=contracts.ContractBatch();first=batch.ensure({QUEUE:b'{"docs":{}}'});batch.ensure(dict(first))
   with self.assertRaisesRegex(Blocked,'bad merge'):batch.ensure({QUEUE:b'{"docs":[]}'})
   self.assertEqual(validate.call_count,2)
 def test_approved_buffers_cannot_be_changed_through_input_alias(self):
  value=bytearray(b'FAKE');documents={QUEUE:value}
  with patch.object(contracts,'_validate_runtime',return_value=()):frozen=contracts.ContractBatch().ensure(documents)
  value[0]=ord('X');documents[QUEUE]=b'CHANGED';self.assertEqual(frozen[QUEUE],b'FAKE')
  with self.assertRaises(TypeError):frozen[QUEUE]=b'CHANGED'


if __name__=='__main__':unittest.main()
