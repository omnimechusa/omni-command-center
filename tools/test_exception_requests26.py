from pathlib import Path
import importlib.util,json,tempfile,unittest
spec=importlib.util.spec_from_file_location('requests26',Path(__file__).parent/'pc26/exception_requests26.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class ExceptionProjection(unittest.TestCase):
 def test_request_actor_and_owner_decision_survive_reload(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(d);id='12345678-1234-4123-8123-123456789abc';folder=root/'boards/lucas/exception-requests';folder.mkdir(parents=True)
   r={'id':id,'job':'J26119','requested_by':m.PEOPLE['lucas'],'requested_at':'2026-12-15T10:00:00Z','note':'Please review','review_area':'Construction','status':'pending'};(folder/(id+'.json')).write_text(json.dumps(r))
   self.assertEqual(m.run(root)['pending'],1);rows=json.loads((root/'boards/jobboard/exception-requests.json').read_text())['requests'];self.assertEqual(rows[0]['source_person'],'lucas')
   decisions=root/'boards/cc/exception-decisions';decisions.mkdir(parents=True);(decisions/(id+'.json')).write_text(json.dumps({'id':id,'status':'approved','decided_by':'tcm@omnimechusa.com','decided_at':'2026-12-15T11:00:00Z'}))
   self.assertEqual(m.run(root)['pending'],0);self.assertEqual(m.run(root)['pending'],0)
   r['requested_by']='tcm@omnimechusa.com';(folder/(id+'.json')).write_text(json.dumps(r));self.assertEqual(m.run(root)['rejectedFiles'],1)
