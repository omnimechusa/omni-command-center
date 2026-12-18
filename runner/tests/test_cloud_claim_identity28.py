"""MAIN-confirmed principal UUIDs; synthetic Graph metadata, no live claims."""
import copy,datetime as dt,json,sys,unittest,uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from cloud_claim_schema28 import trusted_principal,parse_request,RequestRejected
PRINCIPALS={
 '3a25348c-cf47-46fe-ba1a-dd457e6b2c97':{'upn':'tcm@omnimechusa.com','actor':'claude'},
 '70a2761a-6400-4df1-93bf-5ef5196b5e5c':{'upn':'engineering@omnimechusa.com','actor':'claude'}}

class OwnerIdentity(unittest.TestCase):
 def metadata(self,creator=None,modifier=None):
  ident=creator or next(iter(PRINCIPALS))
  return {'createdBy':{'user':{'id':ident}},'lastModifiedBy':{'user':{'id':modifier or ident}}}

 def test_both_main_verified_ids_bind_only_from_equal_graph_creator_and_modifier(self):
  for ident,principal in PRINCIPALS.items():
   value=trusted_principal(self.metadata(ident),PRINCIPALS)
   self.assertEqual(value['aadId'],ident);self.assertEqual(value['upn'],principal['upn']);self.assertEqual(value['actor'],'claude')

 def test_two_allowed_owners_cannot_cross_modify_the_same_request(self):
  ids=list(PRINCIPALS)
  with self.assertRaises(RequestRejected):trusted_principal(self.metadata(ids[0],ids[1]),PRINCIPALS)

 def test_unknown_or_application_only_or_missing_graph_identity_fails_closed(self):
  cases=[self.metadata(str(uuid.uuid4())),{'createdBy':{'application':{'id':next(iter(PRINCIPALS))}},'lastModifiedBy':{'application':{'id':next(iter(PRINCIPALS))}}},{'createdBy':self.metadata()['createdBy']},{}]
  for metadata in cases:
   with self.subTest(metadata=metadata),self.assertRaises(RequestRejected):trusted_principal(metadata,PRINCIPALS)

 def test_request_body_cannot_supply_an_owner_identity(self):
  request_id=str(uuid.uuid4());now=dt.datetime.now(dt.timezone.utc)
  metadata={**self.metadata(),'name':request_id+'.json','createdDateTime':now.isoformat()}
  request={'schemaVersion':1,'requestId':request_id,'op':'probe'}
  _,principal,_=parse_request(json.dumps(request).encode(),metadata,PRINCIPALS,now)
  self.assertEqual(principal['upn'],'tcm@omnimechusa.com')
  for field in ('aadId','actor','upn','createdBy','principals','journalPath'):
   with self.subTest(field=field),self.assertRaises(RequestRejected):parse_request(json.dumps({**request,field:'engineering@omnimechusa.com'}).encode(),metadata,PRINCIPALS,now)

if __name__=='__main__':unittest.main()
