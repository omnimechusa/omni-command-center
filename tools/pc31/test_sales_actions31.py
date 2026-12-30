import pathlib,sys,unittest,copy,datetime
sys.path.insert(0,str(pathlib.Path(__file__).parent));from sales_actions31 import change,validate
class SalesRequests31(unittest.TestCase):
 def request(self):
  return {'id':'test','by':'jack@omnimechusa.com','actor':'jack','requestedAt':datetime.datetime.now(datetime.timezone.utc).isoformat(),'status':'pending','collection':'followups','operations':[{'id':'one','patch':{'status':'waiting'},'before':{'status':{'exists':True,'value':'due'}}}]}
 def test_authorized_edit_preserves_every_other_row_and_field(self):
  before={'docs':{'one':{'status':'due','job':'Keep this'},'other':{'status':'open'}}};after=change(before,self.request(),'jack');self.assertEqual(after['docs']['one']['status'],'waiting');self.assertEqual(after['docs']['one']['job'],'Keep this');self.assertEqual(after['docs']['other'],before['docs']['other']);self.assertEqual(after['docs']['one']['_by'],'jack@omnimechusa.com');self.assertEqual(before['docs']['one']['status'],'due')
 def test_wrong_person_path_or_fields_are_refused(self):
  for mutate in [lambda r:r.update(by='josh.beggs@omnimechusa.com',actor='josh'),lambda r:r.update(collection='../../finance/cash'),lambda r:r['operations'][0]['patch'].update(_deleted=True),lambda r:r['operations'][0]['patch'].update(finance=True)]:
   r=self.request();mutate(r)
   with self.assertRaises(ValueError):validate(r,'jack')
  with self.assertRaises(ValueError):validate(self.request(),'josh')
 def test_newer_source_edit_is_not_overwritten(self):
  with self.assertRaisesRegex(ValueError,'newer'):change({'docs':{'one':{'status':'won'}}},self.request(),'jack')
 def test_structured_fields_cannot_be_corrupted(self):
  r=self.request();r['operations'][0]={'id':'one','patch':{'draft':True},'before':{'draft':{'exists':False}}}
  with self.assertRaises(ValueError):validate(r,'jack')
 def test_conflict_reloads_then_confirms_with_etag(self):
  from sales_actions31 import apply_remote
  class Response:
   def __init__(self,status,data):self.status_code=status;self.data=data
   def json(self):return self.data
  class Graph:
   def __init__(self):self.doc={'docs':{'one':{'status':'due'},'other':{'note':'keep'}}};self.puts=0
   def request(self,method,path,**kw):
    if method=='GET':return Response(200,copy.deepcopy(self.doc)if path.endswith('/content')else{'eTag':'etag-'+str(self.puts)})
    self.puts+=1
    if self.puts==1:self.doc['docs']['other']['note']='concurrent edit';return Response(412,{})
    self.assertion=kw['headers']['If-Match'];import json;self.doc=json.loads(kw['data']);return Response(200,{})
  graph=Graph();self.assertEqual(apply_remote(self.request(),'jack',graph),'applied');self.assertEqual(graph.puts,2);self.assertEqual(graph.assertion,'etag-1');self.assertEqual(graph.doc['docs']['other']['note'],'concurrent edit')
 def outreach_request(self,kind='calls',patch=None):
  r=self.request();r['actor']='lucas';r['by']='lucas.barker@omnimechusa.com';r['collection']='outreach'
  r['operations']=[{'id':kind+':2026-12-23:one','patch':patch or {'status':'done','outcome':{'text':'Fixture result','date':''}},'before':{'status':{'exists':True,'value':'open'},'outcome':{'exists':False}}}]
  return r
 def test_outreach_is_own_seat_only_and_preserves_other_fields(self):
  doc={'day':'2026-12-23','byPerson':{'Lucas':{'calls':[{'id':'one','status':'open','phone':'no number found'}]},'Tom':{'calls':[{'id':'one','status':'open'}]}}}
  saved=change(doc,self.outreach_request(),'lucas');self.assertEqual(saved['byPerson']['Lucas']['calls'][0]['status'],'done');self.assertEqual(saved['byPerson']['Tom'],doc['byPerson']['Tom']);self.assertNotIn('docs',saved);self.assertEqual(saved['byPerson']['Lucas']['calls'][0]['phone'],'no number found')
  doc['day']='2026-12-28'
  with self.assertRaisesRegex(ValueError,'list changed'):change(doc,self.outreach_request(),'lucas')
 def test_outreach_skip_changes_only_status(self):
  doc={'day':'2026-12-23','updatedAt':'keep','byPerson':{'Lucas':{'emails':[{'id':'one','status':'ready','body':'Keep exactly.','topics':['Keep exactly.']}], 'calls':[]}}}
  r=self.outreach_request('emails',{'status':'skip'});r['operations'][0]['before']={'status':{'exists':True,'value':'ready'}}
  expected=copy.deepcopy(doc);expected['byPerson']['Lucas']['emails'][0]['status']='skip';self.assertEqual(change(doc,r,'lucas'),expected)
 def test_outreach_rejects_invoice_fields_and_other_seat_identity(self):
  for patch in [{'status':'done','amount':'private'},{'status':'done','finance':{}},{'status':'sent','outcome':{'text':'bad','date':''}}]:
   r=self.outreach_request('emails',patch)
   with self.assertRaises(ValueError):validate(r,'lucas')
  with self.assertRaises(ValueError):validate(self.outreach_request(),'jack')
 def test_lead_source_can_start_a_row_and_refuses_unknown_choices(self):
  r=self.request();r['collection']='lead-sources';r['operations']=[{'id':'bid-1','patch':{'title':'Fixture bid','kind':'bid','source':'Referral','detail':'Fixture friend'},'before':{k:{'exists':False}for k in ['title','kind','source','detail']}}]
  saved=change({'docs':{'other':{'source':'Social'}}},r,'jack');self.assertEqual(saved['docs']['bid-1']['source'],'Referral');self.assertEqual(saved['docs']['bid-1']['_by'],'jack@omnimechusa.com');self.assertEqual(saved['docs']['other'],{'source':'Social'})
  for patch in [{'source':'Unknown'},{'source':'Made up'},{'detail':'x'*301},{'amount':'1'}]:
   r['operations'][0]={'id':'bid-1','patch':patch,'before':{k:{'exists':False}for k in patch}}
   with self.assertRaises(ValueError):change({'docs':{}},r,'jack')
 def test_outreach_two_boards_keep_both_changes_after_conflict(self):
  from sales_actions31 import apply_remote
  class Response:
   def __init__(self,status,data):self.status_code=status;self.data=data
   def json(self):return self.data
  class Graph:
   def __init__(self):self.doc={'day':'2026-12-23','byPerson':{'Lucas':{'calls':[{'id':'one','status':'open'}]},'Jack':{'calls':[{'id':'another','status':'open'}]}}};self.puts=0
   def request(self,method,path,**kw):
    if method=='GET':return Response(200,copy.deepcopy(self.doc)if path.endswith('/content')else{'eTag':str(self.puts)})
    self.puts+=1
    if self.puts==1:self.doc['byPerson']['Jack']['calls'][0]['status']='no answer';return Response(412,{})
    import json
    self.doc=json.loads(kw['data']);return Response(200,{})
  graph=Graph();self.assertEqual(apply_remote(self.outreach_request(),'lucas',graph),'applied');self.assertEqual(graph.doc['byPerson']['Jack']['calls'][0]['status'],'no answer');self.assertEqual(graph.doc['byPerson']['Lucas']['calls'][0]['status'],'done')
if __name__=='__main__':unittest.main()
