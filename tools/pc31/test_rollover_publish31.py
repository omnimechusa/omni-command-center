import importlib.util,pathlib,sys,tempfile,unittest,json,shutil
from unittest.mock import patch
sys.path.insert(0,str(pathlib.Path(__file__).parent));from rollover_publish31 import publish_rollover
spec=importlib.util.spec_from_file_location('guard31','C:/OmniAgent/common/synced_io_guard.py');guard=importlib.util.module_from_spec(spec);sys.modules[spec.name]=guard;spec.loader.exec_module(guard)
class RolloverPublishing31(unittest.TestCase):
 def test_final_history_publishes_with_guard_but_raw_copy_stays_blocked(self):
  with tempfile.TemporaryDirectory(prefix='r31-publish-',dir=pathlib.Path(__file__).resolve().parents[2])as d:
   base=pathlib.Path(d);local=base/'local';local.mkdir();raw=local/'temp';raw.mkdir();sync=base/'sync';sync.mkdir();root=sync/'assistant';root.mkdir();source=raw/'todo-history.json';source.write_text('{"tasks":{"id":{"pushes":1}}}')
   with patch.object(guard,'LOCAL_ROOT',local):
    g=guard.Guard('r31-publish-test',sync_roots=[sync],local_root=local,redirect_artifacts=True)
    with g.install():
     result=publish_rollover(source,root/'todo-history.json',root)
     self.assertEqual(json.loads(result.read_text())['tasks']['id']['pushes'],1)
     with self.assertRaises(guard.SyncedCopyRefused):shutil.copyfile(source,root/'raw-copy.json')
 def test_bad_json_or_wrong_destination_never_replaces_last_good(self):
  with tempfile.TemporaryDirectory(prefix='r31-publish-',dir=pathlib.Path(__file__).resolve().parents[2])as d:
   root=pathlib.Path(d);source=root/'todo-history.json';source.write_text('broken');target=root/'out';target.mkdir();last=target/'todo-history.json';last.write_text('{"last":"good"}')
   with self.assertRaises(ValueError):publish_rollover(source,last,target)
   self.assertEqual(last.read_text(),'{"last":"good"}')
   source.write_text('{}')
   with self.assertRaises(ValueError):publish_rollover(source,target/'anything.json',target)
if __name__=='__main__':unittest.main()
