import copy,hashlib,importlib.util,json,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'tools/pc28'))
from recover_native_terminal_ticket28 import decide
class RecoveryTests(unittest.TestCase):
    def setUp(self):
        self.raw=b'{"id":"FAKE-ticket","lane":"claude-eng"}';self.body=json.loads(self.raw);self.hash=hashlib.sha256(self.raw).hexdigest()
    def item(self,parent):return ({'id':'FAKE-item','name':'FAKE-ticket.json','parentReference':{'id':parent},'eTag':'FAKE-etag','file':{}},self.raw,self.body)
    def decide(self,s,d):return decide(s,d,self.hash,'FAKE-ticket','R','F')
    def test_exact_source_only_can_move(self):self.assertEqual(self.decide(self.item('R'),None),'MOVE_IF_MATCH')
    def test_already_failed_same_bytes_is_idempotent(self):self.assertEqual(self.decide(None,self.item('F')),'ALREADY_FAILED_IDENTICAL')
    def test_different_destination_bytes_stop(self):
        meta,_,_=self.item('F')
        with self.assertRaises(RuntimeError):self.decide(self.item('R'),(meta,b'changed',{'id':'other'}))
    def test_both_copies_stop_without_delete(self):
        with self.assertRaises(RuntimeError):self.decide(self.item('R'),self.item('F'))
    def test_wrong_parent_and_changed_source_stop(self):
        with self.assertRaises(RuntimeError):self.decide(self.item('OTHER'),None)
        meta,_,body=self.item('R')
        with self.assertRaises(RuntimeError):self.decide((meta,self.raw+b' ',body),None)
if __name__=='__main__':unittest.main()
