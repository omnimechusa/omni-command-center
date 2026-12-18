import copy,importlib.util,sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
path=Path(__file__).resolve().parents[2]/'tools/pc28/queue_broker_native_probe28.py'
spec=importlib.util.spec_from_file_location('native_criterion_fixture28',path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class NativeCriterionTests(unittest.TestCase):
    def pair(self,owner):
        meta={'createdBy':{'user':{'id':owner}},'lastModifiedBy':{'user':{'id':owner}}}
        entry=module.KNOWN_NATIVE_OWNERS[owner]
        payload={'verifiedActor':{'aadId':owner,'upn':entry['upn'],'actor':'claude','identitySource':'Graph_createdBy_and_lastModifiedBy_user_id'}}
        return meta,payload
    def test_TCM_allowed(self):self.assertTrue(module.approved_native_owner_matches(*self.pair('3a25348c-cf47-46fe-ba1a-dd457e6b2c97')))
    def test_engineering_allowed(self):self.assertTrue(module.approved_native_owner_matches(*self.pair('70a2761a-6400-4df1-93bf-5ef5196b5e5c')))
    def test_foreign_creator_denied_even_with_approved_payload(self):
        meta,payload=self.pair('3a25348c-cf47-46fe-ba1a-dd457e6b2c97');meta['createdBy']['user']['id']='11111111-1111-4111-8111-111111111111';self.assertFalse(module.approved_native_owner_matches(meta,payload))
    def test_creator_modifier_disagreement_denied(self):
        meta,payload=self.pair('3a25348c-cf47-46fe-ba1a-dd457e6b2c97');meta['lastModifiedBy']['user']['id']='70a2761a-6400-4df1-93bf-5ef5196b5e5c';self.assertFalse(module.approved_native_owner_matches(meta,payload))
    def test_payload_UPN_spoof_denied(self):
        meta,payload=self.pair('3a25348c-cf47-46fe-ba1a-dd457e6b2c97');payload['verifiedActor']['upn']='engineering@omnimechusa.com';self.assertFalse(module.approved_native_owner_matches(meta,payload))
if __name__=='__main__':unittest.main()
