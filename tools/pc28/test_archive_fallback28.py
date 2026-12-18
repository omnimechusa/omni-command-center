"""Synthetic local fixtures and fake COM only; never reads/moves actual PSTs."""
import datetime,hashlib,importlib.util,pathlib,tempfile,types,unittest,sys,json
from unittest.mock import patch
import archive_fallback28 as m

class ArchiveTests(unittest.TestCase):
 def test_pst_sync_pending_or_process_alive_is_not_verified_paused(self):
  for snapshot in [{},{'processes':[{'ProcessName':'OneDrive'}],'oneDriveGlobalPauseState':'UNKNOWN'}]:
   with self.assertRaises(RuntimeError):m.verify_sync_quiet(snapshot)
  m.verify_sync_quiet({'processes':[]})
 def test_post_repoint_requires_both_profile_bindings_and_no_old_source(self):
  refs=[{'profile':'Outlook','sectionUID':'a'},{'profile':'NewOutlook-ProfileForPstFiles-Iter1','sectionUID':'b'}];expected={(r['profile'],r['sectionUID']) for r in refs}
  for values,okay in [([set(),expected],True),([{('Outlook','old')},expected],False),([set(),{('Outlook','a')}],False)]:
   with patch.object(m,'path_bindings',side_effect=values):
    if okay:m.verify_repoint_bindings('old','new',refs)
    else:
     with self.assertRaises(RuntimeError):m.verify_repoint_bindings('old','new',refs)
 def test_final_holder_gate_excludes_only_own_lease_not_new_outlook(self):
  for holders,okay in [([{'pid':m.os.getpid(),'processName':'pythonw'}],True),([{'pid':99,'processName':'olkexthost'}],False)]:
   with patch.object(m,'probe',return_value={'files':[{'source':'source','holders':holders}],'processes':[]}):
    if okay:m.fresh_holder_gate('source')
    else:
     with self.assertRaisesRegex(RuntimeError,'other processes'):m.fresh_holder_gate('source')
 def test_no_matching_process_is_successful_empty_metadata_not_exit_one(self):
  self.assertEqual(m.processes_named(['definitely-no-archive-process28']),[])
 def test_quiet_window_exact_boundaries(self):
  for hour,minute,expected in [(1,59,False),(2,0,True),(3,59,True),(4,0,False)]:self.assertEqual(m.quiet_window(datetime.datetime(2026,12,17,hour,minute,tzinfo=m.PT)),expected)
 def test_actual_holder_policy_does_not_confuse_new_outlook_or_unverified_store_mapping(self):
  failures=m.policy({'holders':[{'processName':'OUTLOOK','pid':1},{'processName':'olkexthost','pid':2}],'exclusiveReadOpen':False},[{'sourceMatches':False}],[{'ProcessName':'olk'}]);self.assertEqual(len(failures),4);self.assertIn('olkexthost',failures[0])
 def test_offline_configured_profile_is_repointed_not_mistaken_for_live_attachment(self):
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/local/mail-archive28') as folder:
   root=pathlib.Path(folder);source=root/'source.pst';target=root/'target.pst';source.write_bytes(b'fixture');refs=[{'sourceMatches':True,'displayName':'Archives','serviceUID':'00'*16}]
   snapshot={'files':[{'source':str(source),'holders':[],'exclusiveReadOpen':True}],'processes':[]}
   with patch.object(m,'ROOT',root),patch.object(m,'PAIRS',[(source,target)]),patch.object(m,'profile_refs',return_value=refs),patch.object(m,'clients',return_value=[]),patch.object(m,'guarded_move',return_value={'phase':'hash-verified-repoint-pending'}),patch.object(m,'repoint',return_value=[{'verified':True}]) as repoint:
    result=m.relocate_available(snapshot);self.assertEqual(result[0]['status'],'complete');repoint.assert_called_once_with(source,target,refs)
 def test_native_move_sha_identity_and_exact_bytes_with_synthetic_fixture(self):
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/local/mail-archive28') as folder:
   root=pathlib.Path(folder);source=root/'source.pst';target=root/'target/archive.pst';data=b'SYNTHETIC NOT A REAL PST\n'*10000;source.write_bytes(data)
   result=m.guarded_move(source,target,root/'receipt.json');self.assertFalse(source.exists());self.assertEqual(target.read_bytes(),data);self.assertEqual(result['sha256Before'],hashlib.sha256(data).hexdigest());self.assertEqual(result['sha256Before'],result['sha256After']);self.assertEqual(result['sourceCopies'],0)
 def test_existing_destination_never_overwritten(self):
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/local/mail-archive28') as folder:
   root=pathlib.Path(folder);source=root/'source.pst';target=root/'target.pst';source.write_bytes(b'source');target.write_bytes(b'preserve')
   with self.assertRaises(FileExistsError):m.guarded_move(source,target,root/'receipt.json')
   self.assertEqual(source.read_bytes(),b'source');self.assertEqual(target.read_bytes(),b'preserve')
 def test_client_reappearing_during_prehash_preserves_source(self):
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/local/mail-archive28') as folder:
   root=pathlib.Path(folder);source=root/'source.pst';target=root/'target.pst';source.write_bytes(b'fixture');calls=[]
   def gate():
    calls.append(1)
    if len(calls)==2:raise RuntimeError('client appeared')
   with self.assertRaisesRegex(RuntimeError,'client appeared'):m.guarded_move(source,target,root/'receipt.json',gate=gate)
   self.assertTrue(source.exists());self.assertFalse(target.exists())
 def test_no_classic_binding_outside_window(self):
  import win32com.client
  with patch.object(m,'now',return_value=datetime.datetime(2026,12,17,1,tzinfo=m.PT)),patch.object(win32com.client,'GetActiveObject',side_effect=AssertionError('must not bind')):
   self.assertFalse(m.classic_close()['closed'])
 def test_no_quit_without_actual_outbox_and_offline_proof(self):
  import win32com.client
  for count,offline,allowed in [(1,True,False),(0,False,False),(0,True,True)]:
   calls=[];folder=types.SimpleNamespace(Items=types.SimpleNamespace(Count=count));account=types.SimpleNamespace(DeliveryStore=types.SimpleNamespace(GetDefaultFolder=lambda _:folder));ns=types.SimpleNamespace(Accounts=types.SimpleNamespace(Count=1,Item=lambda _:account),Offline=offline);app=types.SimpleNamespace(GetNamespace=lambda _:ns,Quit=lambda:calls.append('quit'))
   with patch.object(m,'now',return_value=datetime.datetime(2026,12,17,2,tzinfo=m.PT)),patch.object(win32com.client,'GetActiveObject',return_value=app),patch.object(m.time,'sleep'),patch.object(m,'clients',return_value=[]):result=m.classic_close()
   self.assertEqual(result['closed'],allowed);self.assertEqual(bool(calls),allowed)
 def test_repoint_refuses_any_running_client_before_mapi_initialization(self):
  from win32com.mapi import mapi
  with patch.object(m,'clients',return_value=[{'ProcessName':'olk'}]),patch.object(mapi,'MAPIInitialize',side_effect=AssertionError('must not initialize')):
   with self.assertRaisesRegex(RuntimeError,'Client appeared'):m.repoint(pathlib.Path('a'),pathlib.Path('b'),[])
 def test_actual_transport_flags_allow_online_quiet_but_reject_sending_or_unknown(self):
  for code,expected in [(1,True),(0x00100001,True),(0x00200001,False),(0x00400001,False),(4,False),(None,False)]:
   table=types.SimpleNamespace(SetColumns=lambda *a:None,QueryRows=lambda *a:[[(0x3e030003,36),(0x3e040003,code)]]);session=types.SimpleNamespace(GetStatusTable=lambda *a:table);namespace=types.SimpleNamespace(Offline=False,MAPIOBJECT=types.SimpleNamespace(QueryInterface=lambda *a:session));self.assertEqual(m.sending_quiet(namespace)['safe'],expected)
 def test_0400_boundary_prevents_quit_after_other_proofs(self):
  import win32com.client
  calls=[];folder=types.SimpleNamespace(Items=types.SimpleNamespace(Count=0));account=types.SimpleNamespace(DeliveryStore=types.SimpleNamespace(GetDefaultFolder=lambda _:folder));ns=types.SimpleNamespace(Accounts=types.SimpleNamespace(Count=1,Item=lambda _:account),Offline=True);app=types.SimpleNamespace(GetNamespace=lambda _:ns,Quit=lambda:calls.append(1))
  with patch.object(m,'now',side_effect=[datetime.datetime(2026,12,17,3,59,55,tzinfo=m.PT),datetime.datetime(2026,12,17,3,59,55,tzinfo=m.PT),datetime.datetime(2026,12,17,4,tzinfo=m.PT)]),patch.object(win32com.client,'GetActiveObject',return_value=app),patch.object(m.time,'sleep'):
   self.assertFalse(m.classic_close()['closed'])
  self.assertEqual(calls,[])
 def test_registration_is_not_attempted_before_quiet_window(self):
  with patch.object(m,'now',return_value=datetime.datetime(2026,12,17,1,tzinfo=m.PT)),patch.object(m,'register_logon',side_effect=AssertionError('not yet')):
   with self.assertRaises(RuntimeError):m.run_window()
 def test_blocked_logon_attempt_disables_only_its_own_task_and_exits_failure_not_false_done(self):
  import win32com.client
  task=types.SimpleNamespace(Enabled=True);service=types.SimpleNamespace(Connect=lambda:None,GetFolder=lambda _:types.SimpleNamespace(GetTask=lambda name:task if name==m.TASK else self.fail('wrong task')))
  with tempfile.TemporaryDirectory(dir='C:/OmniAgent/local/mail-archive28') as folder,patch.object(m,'ROOT',pathlib.Path(folder)),patch.object(sys,'argv',['archive_fallback28.py','--logon-once']),patch.object(m,'clients',return_value=[]),patch.object(m,'probe',return_value={}),patch.object(m,'relocate_available',return_value=[{'status':'blocked','reasons':['fixture holder']}]),patch.object(win32com.client,'Dispatch',return_value=service):
   with self.assertRaisesRegex(RuntimeError,'remains blocked'):m.main()
   self.assertFalse(task.Enabled);self.assertFalse(json.loads((pathlib.Path(folder)/'logon-attempt.json').read_text())['allArchivesComplete'])

if __name__=='__main__':unittest.main()
