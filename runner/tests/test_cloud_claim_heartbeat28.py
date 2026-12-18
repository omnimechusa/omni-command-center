import datetime as dt,json,sys,tempfile,types,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from cloud_claim_heartbeat28 import HeartbeatSender
from cloud_claim_health28 import SOURCE_ID,observe,heartbeat_row
class HeartbeatTests(unittest.TestCase):
    def setup_sender(self,directory,codes):
        self.calls=[];self.pauses=[]
        def post(*args,**kwargs):self.calls.append(kwargs);return types.SimpleNamespace(status_code=codes[min(len(self.calls)-1,len(codes)-1)])
        cfg={'machine':'FAKE','sources':[SOURCE_ID],'registrationVerified':True,'baseUrl':'https://omni-hub-f6df4a-staging.azurewebsites.net','keyVault':'https://omni-hub-kv-f6df4a.vault.azure.net/','secretName':'pc-heartbeat-key'}
        return HeartbeatSender(config=cfg,session=types.SimpleNamespace(post=post),secret_client=types.SimpleNamespace(get_secret=lambda name:types.SimpleNamespace(value='FAKE-test-key')),path=Path(directory)/'delivery.json',health_path=Path(directory)/'health.json',sleep=self.pauses.append)
    def test_bounded_three_retries_source_only_and_no_key_persistence(self):
        with tempfile.TemporaryDirectory() as folder,patch('cloud_claim_heartbeat28.socket.gethostname',return_value='FAKE'):
            sender=self.setup_sender(folder,[503,503,503,200]);observe({},result={'status':'completed'},authority_confirmed=True,path=sender.health_path)
            result=sender.send(heartbeat_row(path=sender.health_path));self.assertTrue(result['delivered']);self.assertEqual(len(self.calls),4);self.assertEqual(self.pauses,[1,2,4])
            self.assertFalse(self.calls[0]['allow_redirects']);self.assertEqual(self.calls[0]['json']['sourceId'],SOURCE_ID)
            for path in Path(folder).glob('*.json'):self.assertNotIn('FAKE-test-key',path.read_text())
    def test_failure_circuit_retains_actual_last_good_and_surfaces_error(self):
        with tempfile.TemporaryDirectory() as folder,patch('cloud_claim_heartbeat28.socket.gethostname',return_value='FAKE'):
            sender=self.setup_sender(folder,[403]);before=observe({},result={'status':'completed'},authority_confirmed=True,path=sender.health_path)
            result=sender.send(heartbeat_row(path=sender.health_path));self.assertFalse(result['delivered']);self.assertEqual(len(self.calls),1)
            state=json.loads(sender.health_path.read_text());self.assertEqual(state['lastGood'],before['lastGood']);self.assertFalse(state['ok']);self.assertIn('SourceJobHealthpostFAIL',state['error'])
            sender.send(heartbeat_row(path=sender.health_path));self.assertEqual(len(self.calls),1)
    def test_other_source_cannot_use_this_sender(self):
        with tempfile.TemporaryDirectory() as folder,patch('cloud_claim_heartbeat28.socket.gethostname',return_value='FAKE'):
            sender=self.setup_sender(folder,[200]);result=sender.send({'sourceId':'FAKE-other'});self.assertFalse(result['delivered']);self.assertEqual(self.calls,[])
if __name__=='__main__':unittest.main()
