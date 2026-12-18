import unittest,pathlib,tempfile,json,datetime,subprocess,sys,copy
sys.path.insert(0,str(pathlib.Path(__file__).parent));from timecard_requests31 import apply
ROOT=pathlib.Path(__file__).resolve().parents[2]
class Reply:
 def __init__(self,status,data):self.status_code=status;self.data=copy.deepcopy(data)
 def json(self):return copy.deepcopy(self.data)
class Graph:
 def __init__(self,conflict=False):self.doc=None;self.revision=0;self.calls=[];self.conflict=conflict
 def request(self,method,path,**kw):
  self.calls.append(method)
  if method=='GET':return Reply(404,{})if self.doc is None else Reply(200,self.doc if path.endswith('/content')else{'eTag':str(self.revision)})
  if self.conflict:
   self.conflict=False;self.doc={'docs':{'other-person':{'history':[{'by':'keep me'}]}}};self.revision+=1;return Reply(412,{})
  self.doc=json.loads(kw['data']);self.revision+=1;return Reply(200,{})
class Approvals(unittest.TestCase):
 def request(self,root):
  feed={'people':[{'id':'employee','name':'Crew','title':'Installer','cards':[{'id':'week','rows':[{'id':'one','work_date':'2026-12-17','job_number':'26101','clocked_start':'2026-12-17T07:00:00-08:00','clocked_end':'2026-12-17T15:00:00-08:00','reported_hours':8}]}]}]};file=root/'boards/timecards/people.json';file.parent.mkdir(parents=True);file.write_text(json.dumps(feed));code="const m=require(process.argv[1]),f=JSON.parse(process.argv[2]);process.stdout.write(JSON.stringify(m.groups(f.people[0],f.people[0].cards[0])[0]))";r=json.loads(subprocess.run(['node','-e',code,str(ROOT/'lib/timecards31.js'),json.dumps(feed)],capture_output=True,text=True,check=True).stdout);return {'id':'12345678-1234-4123-8123-123456789abc','by':'lucas.barker@omnimechusa.com','actor':'lucas','requestedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'pending','family':'Construction','groupId':r['id'],'sourceVersion':r['version']}
 def test_lucas_approval_persists_with_actor_and_idempotent_history(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=pathlib.Path(tmp);r=self.request(root);g=Graph();self.assertEqual(apply(root,r,'lucas',ROOT/'lib/timecards31.js',g),'applied');apply(root,r,'lucas',ROOT/'lib/timecards31.js',g);row=g.doc['docs'][r['groupId']];self.assertEqual(row['by'],r['by']);self.assertEqual(len(row['history']),1);self.assertFalse(row['buildopsApplied']);self.assertTrue(set(g.calls)<={'GET','PUT'})
 def test_conflict_preserves_other_people(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=pathlib.Path(tmp);r=self.request(root);g=Graph(conflict=True);apply(root,r,'lucas',ROOT/'lib/timecards31.js',g);self.assertIn('other-person',g.doc['docs']);self.assertIn(r['groupId'],g.doc['docs'])
 def test_changed_source_and_wrong_actor_are_refused(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=pathlib.Path(tmp);r=self.request(root)
   with self.assertRaises(ValueError):apply(root,r,'josh',ROOT/'lib/timecards31.js',Graph())
   r['sourceVersion']='stale'
   with self.assertRaisesRegex(ValueError,'changed'):apply(root,r,'lucas',ROOT/'lib/timecards31.js',Graph())
if __name__=='__main__':unittest.main()
