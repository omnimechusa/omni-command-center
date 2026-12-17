import importlib.util,json,pathlib,tempfile,unittest,os
from unittest.mock import patch
from types import SimpleNamespace
spec=importlib.util.spec_from_file_location('feed_guard28',pathlib.Path(__file__).parent/'pc28'/'feed_guard28.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)

class FeedGuardTest(unittest.TestCase):
 def setUp(self):
  self.temp=tempfile.TemporaryDirectory(prefix='omni-feed28-');self.root=pathlib.Path(self.temp.name).resolve();self.schema=self.root/'schema';self.schema.mkdir()
  self.path=self.root/'Open Construction Projects/Claude outputs/boards/service/jobs-index.json';self.path.parent.mkdir(parents=True)
  self.path.write_text('{"updatedAt":"old","jobs":[{"id":"kept"}]}',encoding='utf-8')
  (self.schema/'service.json').write_text(json.dumps({'type':'object','required':['updatedAt','jobs'],'properties':{'updatedAt':{'type':'string'},'jobs':{'type':'array','items':{'type':'object','required':['id']}}}}))
  (self.schema/'manifest.v1.json').write_text(json.dumps({'version':1,'feeds':[{'id':'service','path':self.path.relative_to(self.root).as_posix(),'format':'json','schema':'service.json'}]}))
  self.guard=mod.FeedGuard(self.schema/'manifest.v1.json',self.root)
 def tearDown(self):self.temp.cleanup()
 def test_bad_direct_write_preserves_last_good_bytes(self):
  before=self.path.read_bytes()
  with self.guard.install():
   with self.assertRaises(mod.FeedContractError):self.path.write_text('{"jobs":[]}')
  self.assertEqual(self.path.read_bytes(),before)
 def test_invalid_timestamp_format_never_replaces_last_good_feed(self):
  schema=json.loads((self.schema/'service.json').read_text());schema['properties']['updatedAt']['format']='date-time'
  (self.schema/'service.json').write_text(json.dumps(schema))
  before=self.path.read_bytes()
  with self.guard.install():
   for at in ['not-a-real-time-but-long-enough','2026-02-30T12:00:00Z','2026-12-17T99:00:00Z']:
    with self.assertRaises(mod.FeedContractError):self.path.write_text(json.dumps({'updatedAt':at,'jobs':[]}))
    self.assertEqual(self.path.read_bytes(),before)
   valid='{"updatedAt":"2026-12-17T08:13:00Z","jobs":[]}'
   self.path.write_text(valid,encoding='utf-8')
  self.assertEqual(self.path.read_text(),valid)
 def test_bad_atomic_replace_preserves_last_good_bytes(self):
  before=self.path.read_bytes();staged=self.root/'candidate.tmp';staged.write_text('not JSON')
  with self.guard.install():
   with self.assertRaises(mod.FeedContractError):os.replace(staged,self.path)
  self.assertEqual(self.path.read_bytes(),before);self.assertTrue(staged.exists())
 def test_good_bytes_are_not_reshaped(self):
  data=b'{\n "updatedAt":"new", "jobs":[{"id":"kept","newField":2}]\n}\n'
  with self.guard.install():self.path.write_bytes(data)
  self.assertEqual(self.path.read_bytes(),data)
 def test_text_encoding_and_newlines_match_original_writer(self):
  reference=self.root/'reference.txt';data='{\n "updatedAt":"new", "jobs":[]\n}\n'
  reference.write_text(data,encoding='utf-8',newline='\r\n')
  with self.guard.install():self.path.write_text(data,encoding='utf-8',newline='\r\n')
  self.assertEqual(self.path.read_bytes(),reference.read_bytes())
 def test_unknown_board_feed_refused_before_creation(self):
  path=self.path.parent/'unknown.json'
  with self.guard.install():
   with self.assertRaises(mod.FeedContractError):path.write_text('{}')
  self.assertFalse(path.exists())
 def test_unknown_board_feed_cannot_bypass_guard_with_windows_path_casing(self):
  path=self.root/'open construction projects/claude outputs/BOARDS/service/unknown.JSON'
  with self.assertRaisesRegex(mod.FeedContractError,'Unregistered feed'):
   self.guard.validate(path,b'{}')
 def test_unrelated_job_outputs_are_unchanged(self):
  path=self.root/'unrelated.log'
  with self.guard.install():path.write_text('same log')
  self.assertEqual(path.read_text(),'same log')
 def test_error_never_prints_actual_bad_value(self):
  with self.assertRaises(mod.FeedContractError) as error:self.guard.validate(self.path,b'{"updatedAt":"new","jobs":[{"private":"DO_NOT_PRINT_ME"}]}')
  self.assertNotIn('DO_NOT_PRINT_ME',str(error.exception))
 def test_schema_cannot_escape_registry(self):
  self.guard.feeds[0]['schema']='../unrelated.log'
  with self.assertRaises(mod.FeedContractError):self.guard.validate(self.path,b'{"updatedAt":"new","jobs":[]}')
 def test_inline_schema_matches_versioned_file(self):
  rule=self.guard.feeds[0];schema=json.loads((self.schema/'service.json').read_text())
  rule.update(schema=schema,schemaFile='service.json')
  self.guard.validate(self.path,b'{"updatedAt":"new","jobs":[]}')
  rule['schema']={**schema,'required':['other']}
  with self.assertRaisesRegex(mod.FeedContractError,'disagree'):self.guard.validate(self.path,b'{"updatedAt":"new","jobs":[]}')
 def test_builtin_json_writer_cannot_truncate_good_feed_on_invalid_output(self):
  before=self.path.read_bytes()
  with self.guard.install():
   with self.assertRaises(mod.FeedContractError):
    with open(self.path,'w',encoding='utf-8') as target:json.dump({'jobs':[]},target)
  self.assertEqual(self.path.read_bytes(),before)
 def test_builtin_binary_writer_publishes_exact_valid_bytes(self):
  raw=b'{"updatedAt":"fresh","jobs":[]}\n'
  with self.guard.install():
   with open(self.path,'wb') as target:target.write(raw)
  self.assertEqual(self.path.read_bytes(),raw)
 def test_exception_inside_stream_does_not_publish_partial_feed(self):
  before=self.path.read_bytes()
  with self.guard.install():
   with self.assertRaises(RuntimeError):
    with open(self.path,'w',encoding='utf-8') as target:
     target.write('{');raise RuntimeError('interrupted writer')
  self.assertEqual(self.path.read_bytes(),before)
 def test_builtin_text_translation_matches_the_original_stream(self):
  data='{\r\n"updatedAt":"fresh","jobs":[]}\r\n';reference=self.root/'stream-reference.txt'
  with open(reference,'w',encoding='utf-8',newline=None) as target:target.write(data)
  with self.guard.install():
   with open(self.path,'w',encoding='utf-8',newline=None) as target:target.write(data)
  self.assertEqual(self.path.read_bytes(),reference.read_bytes())
 def test_graph_item_id_write_is_resolved_and_validated_before_put(self):
  import requests
  calls=[]
  def original(session,method,url,*args,**kwargs):
   calls.append(method)
   return SimpleNamespace(ok=True,status_code=200,json=lambda:{'name':'jobs-index.json','parentReference':{'path':'/drives/fixture/root:/Open Construction Projects/Claude outputs/boards/service'}})
  with patch.object(requests.Session,'request',original),self.guard.install(),requests.Session() as session:
   with self.assertRaises(mod.FeedContractError):session.put('https://graph.microsoft.com/v1.0/drives/fixture/items/opaque/content',data=b'{"jobs":[]}')
   self.assertEqual(calls,['GET'])
   session.put('https://graph.microsoft.com/v1.0/drives/fixture/items/opaque/content',data=b'{"updatedAt":"new","jobs":[]}')
  self.assertEqual(calls,['GET','GET','PUT'])
 def test_graph_item_metadata_denied_never_attempts_the_write(self):
  import requests
  calls=[]
  def original(session,method,url,*args,**kwargs):
   calls.append(method);return SimpleNamespace(ok=False,status_code=403)
  with patch.object(requests.Session,'request',original),self.guard.install(),requests.Session() as session:
   with self.assertRaisesRegex(mod.FeedContractError,'HTTP 403'):session.put('https://graph.microsoft.com/v1.0/drives/fixture/items/opaque/content',data=b'{}')
  self.assertEqual(calls,['GET'])
 def test_text_csv_contract_rejects_ragged_rows_and_preserves_last_good(self):
  path=self.path.parent/'score.csv';path.write_text('a,b\nold,kept\n',encoding='utf-8');before=path.read_bytes()
  (self.schema/'csv.json').write_text(json.dumps({'type':'string','pattern':'^a,b'}))
  self.guard.feeds.append({'id':'csv','path':path.relative_to(self.root).as_posix(),'format':'text','semanticFormat':'csv','schema':'csv.json'})
  with self.guard.install():
   for value in ['a,b\nonly-one\n','a,b\n1,"unterminated']:
    with self.assertRaises(mod.FeedContractError):path.write_text(value,encoding='utf-8')
    self.assertEqual(path.read_bytes(),before)
   path.write_text('a,b\n1,"two,three"\n',encoding='utf-8')
  self.assertEqual(path.read_text(),'a,b\n1,"two,three"\n')
 def test_unknown_optional_format_is_not_silently_ignored(self):
  self.guard.feeds[0]['schema']={'type':'object','properties':{'updatedAt':{'type':'string','format':'omni-unregistered-format'}}}
  with self.assertRaisesRegex(mod.FeedContractError,'checker unavailable'):
   self.guard.validate(self.path,b'{"updatedAt":"would-have-been-ignored","jobs":[]}')
 def test_native_shutil_publishers_refuse_before_overwriting_last_good(self):
  import shutil
  source=self.root/'native-source.json';source.write_bytes(b'{"jobs":[]}');before=self.path.read_bytes()
  with self.guard.install():
   for copier in [shutil.copyfile,shutil.copy,shutil.copy2]:
    with self.assertRaises(mod.FeedContractError):copier(source,self.path)
    self.assertEqual(self.path.read_bytes(),before)
  self.assertEqual(source.read_bytes(),b'{"jobs":[]}')
 def test_native_copy2_preserves_valid_bytes_and_source_metadata(self):
  import shutil,os
  source=self.root/'valid-native.json';raw=b'{"updatedAt":"fresh","jobs":[]}\r\n';source.write_bytes(raw)
  stamp=1700000000;os.utime(source,(stamp,stamp))
  with self.guard.install():shutil.copy2(source,self.path)
  self.assertEqual(self.path.read_bytes(),raw);self.assertEqual(int(self.path.stat().st_mtime),stamp)
 def test_native_rename_refuses_invalid_new_feed_without_moving_source(self):
  import os
  source=self.root/'bad-native.json';source.write_bytes(b'{"jobs":[]}');target=self.path.parent/'unknown.json'
  with self.guard.install():
   with self.assertRaises(mod.FeedContractError):os.rename(source,target)
  self.assertTrue(source.exists());self.assertFalse(target.exists())

if __name__=='__main__':unittest.main()
