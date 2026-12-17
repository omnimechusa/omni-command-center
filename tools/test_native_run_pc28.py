"""Real manifest PC guard proof on isolated FAKE native run files; no job invocation."""
import copy,importlib.util,json,pathlib,tempfile,unittest
REPO=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('native_run_feed_guard28',REPO/'tools/pc28/feed_guard28.py')
guard_module=importlib.util.module_from_spec(spec);spec.loader.exec_module(guard_module)

class NativeRunPCContract(unittest.TestCase):
 def test_shared_and_four_team_paths_preserve_good_bom_unicode_on_bad_write(self):
  manifest=REPO/'hub/schemas/manifest.v1.json'
  feeds=json.loads(manifest.read_text(encoding='utf-8-sig'))['feeds']
  capture=next(f['fixture']['docs']['FAKE_NATIVE_RUN_28'] for f in feeds if f['id']=='catalog-boards-pipe-runs')
  with tempfile.TemporaryDirectory(prefix='omni-native-run28-') as folder:
   root=pathlib.Path(folder);guard=guard_module.FeedGuard(manifest,root)
   tools=['pipe','plumb','duct','elec','electrical','hpwh','credits','rebates','loadcalc','heatwise','codes','qr','permits']
   suffixes=[prefix+tool+'/runs.json' for tool in tools for prefix in ['']+[actor+'/tools/' for actor in ['lucas','josh','jack','tim','people/fixture.native28@omnimechusa.com']]]
   for suffix in suffixes:
    with self.subTest(path=suffix):
     tool=suffix.split('/')[-2];document=copy.deepcopy(next(f['fixture'] for f in feeds if f['path'].endswith('/boards/'+tool+'/runs.json')));document['docs']['FAKE_NATIVE_RUN_28']=copy.deepcopy(capture)
     path=root/'Open Construction Projects/Claude outputs/boards'/suffix;path.parent.mkdir(parents=True)
     raw=('\ufeff'+json.dumps(document,ensure_ascii=False)).encode('utf-8');guard.validate(path,raw);path.write_bytes(raw)
     bad=copy.deepcopy(document);bad['docs']['FAKE_NATIVE_RUN_28']['inputs']='invalid array'
     with guard.install():
      with self.assertRaises(guard_module.FeedContractError):path.write_text(json.dumps(bad),encoding='utf-8')
     self.assertEqual(path.read_bytes(),raw)
   # The schema maps payload shape, while Hub role checks enforce who owns a path.
   self.assertIsNone(guard.contract('Open Construction Projects/Claude outputs/boards/cc/tools/pipe/runs.json'))

if __name__=='__main__':unittest.main()
