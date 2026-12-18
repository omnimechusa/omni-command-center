"""Synthetic bytes through the sealed deployed runtime, never business publication."""
import importlib.util,json,pathlib,tempfile,unittest
HERE=pathlib.Path(__file__).parent
spec=importlib.util.spec_from_file_location('preflight_contract_runtime28',HERE/'preflight_contract_runtime28.py');audit=importlib.util.module_from_spec(spec);spec.loader.exec_module(audit)
spec=importlib.util.spec_from_file_location('integrity28',HERE/'contract_runtime_integrity28.py');integrity=importlib.util.module_from_spec(spec);spec.loader.exec_module(integrity)

class RuntimeTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.root=pathlib.Path(audit.load(audit.OUT/'runtime-deployment.json')['runtime']);cls.worker=audit.Validator(cls.root);cls.manifest=audit.load(cls.root/'hub/schemas/manifest.v1.json')
 @classmethod
 def tearDownClass(cls):cls.worker.close()
 def test_sealed_exact_membership_and_file_hashes(self):self.assertTrue(integrity.verify(self.root)['ok'])
 def test_synthetic_registered_original_bytes(self):
  feed=next(f for f in self.manifest['feeds'] if f['id']=='reply-queue');raw=json.dumps(feed['fixture'],indent=3).encode()+b'\r\n';r=self.worker.validate(feed['path'],raw)
  self.assertTrue(r['ok']);self.assertEqual(r['sha256'],audit.digest(raw));self.assertTrue(r['feedGuardChecked']);self.assertTrue(r['nodePolicyOK'])
 def test_unknown_html_is_never_a_pass(self):
  r=self.worker.validate(audit.PREFIX+'boards/FAKE_UNREGISTERED28/FAKE_28.html',b'<p>FAKE_28</p>');self.assertFalse(r['ok']);self.assertFalse(r['feedGuardChecked']);self.assertEqual(r['status'],'unregistered_not_a_pass')
 def test_unknown_board_json_is_refused(self):
  r=self.worker.validate(audit.PREFIX+'boards/FAKE_UNKNOWN_28.json',b'{"FAKE":true}');self.assertFalse(r['ok']);self.assertTrue(r['protected']);self.assertTrue(r['errors'])
 def test_invalid_utf8_refused_no_source_echo(self):
  r=self.worker.validate(audit.PREFIX+'boards/cc/replyq.json',b'\xffFAKE_PRIVATE_VALUE_28');self.assertFalse(r['ok']);self.assertNotIn('FAKE_PRIVATE_VALUE_28',json.dumps(r))
 def test_node_safe_object_policy_not_silently_skipped(self):
  f=next(f for f in self.manifest['feeds'] if f['id']=='reply-queue');d=dict(f['fixture']);d['password']='FAKE_PRIVATE_VALUE_28';r=self.worker.validate(f['path'],json.dumps(d).encode());self.assertFalse(r['ok']);self.assertEqual(r['node']['code'],'credential_field_forbidden');self.assertNotIn('FAKE_PRIVATE_VALUE_28',json.dumps(r))
 def test_integrity_detects_changed_payload(self):
  with tempfile.TemporaryDirectory(prefix='contract-integrity28-') as tmp:
   p=pathlib.Path(tmp);rows=[{'path':'FAKE.txt','bytes':4,'sha256':audit.digest(b'FAKE')}];tree=audit.digest(json.dumps(rows,sort_keys=True,separators=(',',':')).encode());root=p/tree;root.mkdir();(root/'FAKE.txt').write_bytes(b'FAKE');(root/'tree-manifest.json').write_text(json.dumps({'treeSHA256':tree,'files':rows}));self.assertTrue(integrity.verify(root)['ok']);(root/'FAKE.txt').write_bytes(b'FAIL')
   with self.assertRaises(RuntimeError):integrity.verify(root)
 def test_integrity_detects_unlisted_dependency(self):
  with tempfile.TemporaryDirectory(prefix='contract-integrity28-') as tmp:
   rows=[];tree=audit.digest(b'[]');root=pathlib.Path(tmp)/tree;root.mkdir();(root/'tree-manifest.json').write_text(json.dumps({'treeSHA256':tree,'files':rows}));(root/'injected.py').write_text('raise Exception()')
   with self.assertRaises(RuntimeError):integrity.verify(root)
 def test_static_join_analysis_never_executes_writer(self):
  text="import os\nHOME=os.path.expanduser('~')\nBASE=os.path.join(HOME,'Omni Mechanical Inc','OmniMech - Documents','Open Construction Projects','Claude outputs','assistant')\nOUT=os.path.join(BASE,'texts-new.json')\nraise RuntimeError('MUST_NOT_EXECUTE')\n"
  paths=audit.static_paths(text,pathlib.Path('FAKE_WRITER_28.py'));self.assertTrue(any(p['path'].endswith(audit.PREFIX+'assistant/texts-new.json') for p in paths))
 def test_catalog_library_root_not_prefixed_as_co(self):
  path='Marketing/Social Media/BuildOps Photos/2099-01-01/manifest.json';self.assertEqual(audit.canonical_catalog_path(path,{path}),path);self.assertEqual(audit.canonical_catalog_path('boards/FAKE.json',set()),audit.PREFIX+'boards/FAKE.json')
 def test_local_import_closure_reads_source_without_importing(self):
  with tempfile.TemporaryDirectory(prefix='contract-import28-') as tmp:
   root=pathlib.Path(tmp);entry=root/'fake_entry28.py';helper=root/'fake_helper28.py';entry.write_text('import fake_helper28\n');helper.write_text("raise RuntimeError('MUST_NOT_EXECUTE')\n")
   closure=audit.local_python_closure([str(entry)]);self.assertIn(str(helper),closure)
 def test_actual_packaged_artifact_parser_dependency_closure(self):
  for kind in ['html','javascript','image']:
   rule=next(r for r in self.manifest['artifactContracts'] if r['wireKind']==kind);fixture=rule['wireFixtures'][0];raw=(audit.REPO/'hub/fixtures'/fixture['fixtureFile']).read_bytes();r=self.worker.validate(fixture['samplePath'],raw)
   with self.subTest(kind=kind):self.assertTrue(r['ok'],r);self.assertEqual(r['sha256'],audit.digest(raw));self.assertTrue(r['node']['contract']['artifact'])
if __name__=='__main__':unittest.main()
