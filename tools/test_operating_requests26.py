import unittest,tempfile,json,sys,uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
import operating_requests26 as mod

class OperatingRequests(unittest.TestCase):
 def test_request_applies_date_assignment_done_attributed_and_survives_reload(self):
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp);folder=root/'boards/lucas/ops-requests';folder.mkdir(parents=True)
   for index,patch in enumerate([{'due':'2026-12-18'},{'assignee':'Josh'},{'status':'done'}]):
    ident=str(uuid.uuid4());r={'id':ident,'area':'construction','itemId':'synthetic-job','patch':patch,'by':mod.PEOPLE['lucas'],'actor':'lucas','requestedAt':f'2026-12-14T08:00:0{index}Z','status':'pending'};(folder/(ident+'.json')).write_text(json.dumps(r))
   result=mod.run(root);self.assertEqual(result['applied'],3)
   state=json.loads((root/'boards/construction/todo-state.json').read_text())['docs']['synthetic-job']
   self.assertEqual((state['status'],state['due'],state['assignee'],state['actor'],state['by']),('done','2026-12-18','Josh','lucas',mod.PEOPLE['lucas']))
   self.assertEqual(mod.run(root)['applied'],0);self.assertEqual(len(list(folder.glob('*.json'))),3)
   self.assertFalse((root/'boards/service/todo-state.json').exists())
 def test_identity_privileged_patch_and_stale_change_refused(self):
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp);folder=root/'boards/lucas/ops-requests';folder.mkdir(parents=True)
   for patch,by in [({'status':'done'},'tcm@omnimechusa.com'),({'bonus':100},mod.PEOPLE['lucas']),({'status':'done'},mod.PEOPLE['lucas'])]:
    ident=str(uuid.uuid4());(folder/(ident+'.json')).write_text(json.dumps({'id':ident,'area':'service','itemId':'old','patch':patch,'by':by,'actor':'lucas','requestedAt':'2026-12-14T08:00:00Z','status':'pending'}))
   mod.write(root/'boards/service/todo-state.json',{'docs':{'old':{'status':'open','_at':'2026-12-15T08:00:00Z','actor':'tcm'}}})
   result=mod.run(root);self.assertEqual(result['rejected'],2);self.assertEqual(result['superseded'],1);self.assertEqual(result['applied'],0)
   self.assertEqual(mod.read(root/'boards/service/todo-state.json',{})['docs']['old']['actor'],'tcm')
