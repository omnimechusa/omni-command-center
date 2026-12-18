import unittest,tempfile,pathlib,json,sys,datetime
sys.path.insert(0,str(pathlib.Path(__file__).parent));from closeout_requests31 import enqueue,reconcile
ROOT=pathlib.Path(__file__).resolve().parents[2]
class CloseoutRequests(unittest.TestCase):
 def request(self):return {'id':'12345678-1234-4123-8123-123456789abc','by':'josh.beggs@omnimechusa.com','actor':'josh','requestedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'pending','jobId':'1'}
 def test_request_queues_once_and_only_completion_finishes_it(self):
  with tempfile.TemporaryDirectory()as tmp:
   root=pathlib.Path(tmp);file=root/'boards/operations/closeout31.json';file.parent.mkdir(parents=True);file.write_text(json.dumps({'docs':{'1':{'id':'1','number':'26101','name':'Job','folderPath':'Open Construction Projects/26101 Job'}}}));request=self.request();ident=enqueue(root,request,'josh',ROOT/'lib/closeout31.js');enqueue(root,request,'josh',ROOT/'lib/closeout31.js');self.assertEqual(len(list((root/'dispatch/inbox').glob('*.json'))),1);receipt={'docs':{'josh/x':{'kind':'closeout-requests','status':'queued','jobId':ident}}};reconcile(root,receipt);self.assertEqual(receipt['docs']['josh/x']['status'],'queued');done=root/'dispatch/done'/(ident+'.json');done.parent.mkdir(parents=True);done.write_text(json.dumps({'id':ident,'status':'done','summary':'Built the full draft and sections.','outputs':[]}));reconcile(root,receipt);self.assertEqual(receipt['docs']['josh/x']['status'],'applied')
 def test_identity_or_extra_fields_never_queue(self):
  with tempfile.TemporaryDirectory()as tmp:
   for request,person in [(self.request(),'lucas'),({**self.request(),'brief':'send mail'},'josh')]:
    with self.assertRaises(ValueError):enqueue(tmp,request,person,ROOT/'lib/closeout31.js')
if __name__=='__main__':unittest.main()
