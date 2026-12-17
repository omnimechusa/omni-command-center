import datetime,importlib.util,pathlib,unittest,tempfile,json,types,sys
from unittest.mock import patch
spec=importlib.util.spec_from_file_location('heartbeat28',pathlib.Path(__file__).parent/'pc28'/'heartbeat28.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class HeartbeatTest(unittest.TestCase):
 def test_independent_observer_reports_actual_collection_completion_not_task_completion(self):
  row=self.row();cfg=self.config([row]);cfg['observerSourceId']='pc-scheduler-observer-desktop-8gpdpu7';cfg['sources'].append(cfg['observerSourceId']);calls=[];secret=types.SimpleNamespace(get_secret=lambda _:types.SimpleNamespace(value='fixture-key'))
  def post(*args,**kwargs):calls.append(kwargs['json']);return types.SimpleNamespace(status_code=200)
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   result=m.collect([row],cfg,session=types.SimpleNamespace(post=post),secret_client=secret);self.assertEqual(result['sent'],2);self.assertEqual(calls[-1]['sourceId'],cfg['observerSourceId']);self.assertTrue(calls[-1]['ok']);self.assertNotIn('sourceTask',calls[-1]);self.assertEqual(calls[-1]['rows'],1);self.assertEqual(calls[-1]['at'],calls[-1]['lastWriterGood']);self.assertEqual(calls[0]['lastWriterGood'],'2026-12-01T18:00:00+00:00')
 def test_observer_reports_incomplete_snapshot_without_fresh_last_good(self):
  row=self.row();row.update(snapshotError='unavailable',result=None);cfg=self.config([row]);cfg['observerSourceId']='observer';cfg['sources'].append('observer');calls=[]
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   result=m.collect([row],cfg,session=types.SimpleNamespace(post=lambda *a,**kw:(calls.append(kw['json']) or types.SimpleNamespace(status_code=200))),secret_client=types.SimpleNamespace(get_secret=lambda _:types.SimpleNamespace(value='fixture-key')));self.assertEqual(result['snapshotErrors'],1);self.assertFalse(calls[-1]['ok']);self.assertIsNone(calls[-1]['lastWriterGood']);self.assertIn('1 snapshot errors',calls[-1]['error'])
 def row(self,**kw):return dict(folder='\\',name='Omni fixture',state='Ready',result=0,last='2026-12-01T10:00:00-08:00',triggers=[],**kw)
 def test_no_freshness_fabrication_from_collector_time(self):
  now=datetime.datetime(2026,12,17,tzinfo=datetime.timezone.utc);row=self.row();p=m.payload(row,{},now)
  self.assertEqual(p['at'],now.isoformat());self.assertEqual(p['lastWriterGood'],'2026-12-01T18:00:00+00:00');self.assertIsNone(p['rows'])
 def test_running_never_claims_last_good(self):
  row=self.row();row.update(state='Running',result=267009);p=m.payload(row,{'lastWriterGood':'2026-12-01T18:00:00Z'},datetime.datetime.now(datetime.timezone.utc))
  self.assertEqual(p['lastWriterGood'],'2026-12-01T18:00:00Z');self.assertTrue(p['ok'])
 def test_real_failed_result_is_plain_named_error(self):
  row=self.row();row['result']=1;p=m.payload(row,{},datetime.datetime.now(datetime.timezone.utc));self.assertFalse(p['ok']);self.assertIn('Omni fixture',p['error'])
 def test_calendar_cadence_not_invented(self):
  row=self.row();row['triggers']=[{'kind':'Weekly','days':62,'enabled':True}];self.assertIsNone(m.cadence(row));self.assertFalse(m.definitions([row])[m.source_id(row)]['cadenceVerified'])
 def test_exact_repeat_cadence_and_folder_identity(self):
  row=self.row();row['triggers']=[{'kind':'MSFT_TaskTimeTrigger','interval':'PT15M','enabled':True}];self.assertEqual(m.cadence(row),900)
  other={**row,'folder':'\\Different\\'};self.assertNotEqual(m.source_id(row),m.source_id(other))
 def test_never_run_null_and_running_zero_never_invent_success(self):
  now=datetime.datetime.now(datetime.timezone.utc)
  for last in [None,'1999-11-30T00:00:00-08:00']:
   row=self.row();row.update(last=last,result=267011);value=m.payload(row,{'lastWriterGood':'2026-12-01T18:00:00Z'},now);self.assertIsNone(value['lastWriterRun']);self.assertIsNone(value['lastWriterGood'])
  row=self.row();row.update(state='Running',result=0);self.assertIsNone(m.payload(row,{},now)['lastWriterGood'])
 def test_windowed_and_calendar_repeats_are_unknown_not_full_day_intervals(self):
  for trigger in [{'kind':'MSFT_TaskTimeTrigger','interval':'PT5M','duration':'PT8H'},{'kind':'MSFT_TaskDailyTrigger','interval':'PT5M'},{'kind':'MSFT_TaskTimeTrigger','interval':'PT5M','end':'2026-12-18T00:00:00Z'}]:
   row=self.row();row['triggers']=[trigger];self.assertIsNone(m.cadence(row))
 def config(self,rows):return {'machine':'FIXTURE','sources':[m.source_id(r) for r in rows],'baseUrl':'https://omni-hub-f6df4a-staging.azurewebsites.net','keyVault':'https://omni-hub-kv-f6df4a.vault.azure.net/','secretName':'pc-heartbeat-key'}
 def test_three_bounded_retries_then_delivery_debounce_and_no_key_persistence(self):
  row=self.row();calls=[];pauses=[];secret=types.SimpleNamespace(get_secret=lambda _:types.SimpleNamespace(value='synthetic-secret-not-persisted'))
  def post(*args,**kwargs):
   calls.append(kwargs);return types.SimpleNamespace(status_code=503 if len(calls)<4 else 200)
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   result=m.collect([row],self.config([row]),session=types.SimpleNamespace(post=post),secret_client=secret,sleep=pauses.append)
   self.assertEqual(result['sent'],1);self.assertEqual(result['httpAttempts'],4);self.assertEqual(pauses,[1,2,4]);self.assertFalse(calls[0]['allow_redirects']);self.assertIsNone(calls[0]['json']['rows'])
   again=m.collect([row],self.config([row]),session=types.SimpleNamespace(post=post),secret_client=types.SimpleNamespace(get_secret=lambda _:self.fail('unchanged collection must not request a key')));self.assertEqual(again['unchanged'],1);self.assertEqual(len(calls),4)
   for path in pathlib.Path(folder).rglob('*.json'):self.assertNotIn('synthetic-secret-not-persisted',path.read_text())
 def test_auth_failure_circuits_rest_and_observed_good_survives_failed_delivery(self):
  rows=[self.row(),{**self.row(),'name':'Omni second'}];secret=types.SimpleNamespace(get_secret=lambda _:types.SimpleNamespace(value='fixture-key'));calls=[]
  def post(*args,**kwargs):calls.append(kwargs);return types.SimpleNamespace(status_code=403)
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   result=m.collect(rows,self.config(rows),session=types.SimpleNamespace(post=post),secret_client=secret,sleep=lambda _:self.fail('auth is not a transient retry'))
   self.assertEqual(result['failed'],2);self.assertEqual(len(calls),1)
   state=json.loads((pathlib.Path(folder)/'heartbeat-state28.json').read_text());self.assertEqual(state[m.source_id(rows[0])]['lastWriterGood'],'2026-12-01T18:00:00+00:00');self.assertNotIn('deliveredAt',state[m.source_id(rows[0])])
 def test_snapshot_error_skips_api_instead_of_fabricating_numeric_result(self):
  row=self.row();row.update(result=None,snapshotError='Task metadata unavailable')
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   result=m.collect([row],self.config([row]),secret_client=types.SimpleNamespace(get_secret=lambda _:self.fail('no valid delivery candidates')));self.assertEqual(result['snapshotErrors'],1);self.assertEqual(result['httpAttempts'],0)
 def test_transient_exhaustion_spools_after_exactly_three_retries(self):
  row=self.row();calls=[];pauses=[];secret=types.SimpleNamespace(get_secret=lambda _:types.SimpleNamespace(value='fixture-key'))
  def post(*args,**kwargs):calls.append(kwargs);return types.SimpleNamespace(status_code=503)
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   result=m.collect([row],self.config([row]),session=types.SimpleNamespace(post=post),secret_client=secret,sleep=pauses.append);self.assertEqual(result['failed'],1);self.assertEqual(len(calls),4);self.assertEqual(pauses,[1,2,4]);spooled=json.loads((pathlib.Path(folder)/'heartbeat-spool28'/(m.source_id(row)+'.json')).read_text());self.assertEqual(spooled['status'],'pending');self.assertEqual(spooled['reason'],'HTTP 503')
 def test_unenrolled_actual_task_is_spooled_without_contacting_hub_or_vault(self):
  row=self.row();cfg=self.config([])
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   result=m.collect([row],cfg,secret_client=types.SimpleNamespace(get_secret=lambda _:self.fail('no enrolled rows')));self.assertEqual(result['unenrolledTasks'],1);self.assertEqual(result['httpAttempts'],0);self.assertEqual(result['unenrolledSources'][0]['sourceId'],m.source_id(row))
 def test_five_minute_scheduler_jitter_refreshes_unchanged_without_fabricating_good(self):
  row=self.row();start=datetime.datetime(2026,12,17,8,tzinfo=datetime.timezone.utc);secret=types.SimpleNamespace(get_secret=lambda _:types.SimpleNamespace(value='fixture-key'));session=types.SimpleNamespace(post=lambda *a,**kw:types.SimpleNamespace(status_code=200))
  with tempfile.TemporaryDirectory() as folder,patch.object(m,'RUNNER',pathlib.Path(folder)),patch.object(m.socket,'gethostname',return_value='FIXTURE'):
   self.assertEqual(m.collect([row],self.config([row]),session=session,secret_client=secret,now=start)['sent'],1)
   self.assertEqual(m.collect([row],self.config([row]),session=session,secret_client=secret,now=start+datetime.timedelta(seconds=267))['unchanged'],1)
   self.assertEqual(m.collect([row],self.config([row]),session=session,secret_client=secret,now=start+datetime.timedelta(seconds=297))['sent'],1)
   state=json.loads((pathlib.Path(folder)/'heartbeat-state28.json').read_text());self.assertEqual(state[m.source_id(row)]['lastWriterGood'],'2026-12-01T18:00:00+00:00')
 def test_hook_default_off_proof_gate_debounce_hidden_spawn_and_loop_exclusion(self):
  path=pathlib.Path(__file__).parent/'pc28/heartbeat_hook28.py';spec=importlib.util.spec_from_file_location('heartbeat_hook_fixture',path);hook=importlib.util.module_from_spec(spec);spec.loader.exec_module(hook)
  with tempfile.TemporaryDirectory() as folder:
   root=pathlib.Path(folder);config=root/'config.json';config.write_text(json.dumps({'hookEnabled':False}));calls=[]
   def launch(command,**kwargs):calls.append((command,kwargs));return types.SimpleNamespace(pid=123)
   self.assertEqual(hook.kick(config,runner=root,launch=launch)['status'],'disabled');config.write_text(json.dumps({'hookEnabled':True}));self.assertEqual(hook.kick(config,runner=root,launch=launch)['status'],'awaiting_main_proof')
   (root/'.venv28/Scripts').mkdir(parents=True);(root/'.venv28/Scripts/python.exe').write_bytes(b'fixture');(root/'heartbeat28.ps1').write_text('fixture')
   config.write_text(json.dumps({'hookEnabled':True,'registrationVerified':True,'manualDeliveryVerified':True}))
   self.assertEqual(hook.kick(config,runner=root,launch=launch,now=lambda:1000)['status'],'launched');self.assertEqual(hook.kick(config,runner=root,launch=launch,now=lambda:1001)['status'],'debounced');self.assertEqual(len(calls),1)
   command,kwargs=calls[0];self.assertIn('Hidden',command);self.assertNotIn('feed_registry23',str(command));self.assertNotIn('secret',str(command).lower());self.assertTrue(kwargs['close_fds'])
   self.assertEqual(hook.kick(config,runner=root,launch=launch,now=lambda:1297)['status'],'launched');self.assertEqual(len(calls),2)
   with hook.lease(root/'test.lock') as acquired:
    self.assertTrue(acquired)
    with hook.lease(root/'test.lock') as other:self.assertFalse(other)
   def failed(*args,**kwargs):raise RuntimeError('do not persist full errors')
   self.assertEqual(hook.kick(config,runner=root,launch=failed,now=lambda:2000)['status'],'collector_unavailable')
 def test_actual_feed_publish_shape_and_atomic_failure_are_independent_of_collector(self):
  import importlib.util
  source=pathlib.Path(__file__).parent/'pc23/feed_registry23.py'
  with tempfile.TemporaryDirectory() as folder:
   root=pathlib.Path(folder);module=types.ModuleType('registry_fixture');module.__file__=str(root/'feed_registry23.py');exec(compile(source.read_bytes(),str(source),'exec'),module.__dict__)
   catalog=[{'path':'boards/service/fixture.json','writer':'fixture','hours':1}];(root/'feed-catalog23.json').write_text(json.dumps(catalog));feed=root/'boards/service/fixture.json';feed.parent.mkdir(parents=True);feed.write_text('{"asOf":"2026-12-17T06:00:00Z"}')
   with patch.object(module.subprocess,'run',return_value=types.SimpleNamespace(stdout='[]')),patch.object(pathlib.Path,'is_file',return_value=True),patch.object(importlib.util,'spec_from_file_location',side_effect=RuntimeError('synthetic hook import failure')):
    body=module.publish(root)
   self.assertEqual(set(body),{'updatedAt','feeds'});self.assertEqual(len(body['feeds']),1);self.assertEqual(set(body['feeds'][0]),{'path','writer','hours','asOf','overdue','result','cadence'});self.assertEqual(json.loads((root/'boards/infrastructure/feeds23.json').read_text()),body)
   calls=[];module._heartbeat_after_publish=lambda:calls.append('hook')
   with patch.object(module.subprocess,'run',return_value=types.SimpleNamespace(stdout='[]')),patch.object(module.os,'replace',side_effect=OSError('synthetic publication failure')):
    with self.assertRaises(OSError):module.publish(root)
   self.assertEqual(calls,[])
if __name__=='__main__':unittest.main()
