import json,sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch,Mock
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import cloud_claim_watch_hook28 as hook
class HookTests(unittest.TestCase):
    def test_check_and_disabled_never_start_any_process(self):
        with tempfile.TemporaryDirectory() as temp:
            cfg=Path(temp)/'config.json';cfg.write_text(json.dumps({'enabled':False}))
            with patch.object(hook,'CONFIG',cfg),patch.object(hook.subprocess,'Popen') as launch:
                self.assertIsNone(hook.start(check=True));self.assertIsNone(hook.start());launch.assert_not_called()
    def test_helper_is_broker_only_no_Claude_or_task_command(self):
        with tempfile.TemporaryDirectory() as temp:
            base=Path(temp);cfg=base/'config.json';cfg.write_text(json.dumps({'enabled':True}));python=base/'pythonw.exe';python.write_bytes(b'');worker=base/'worker.py';worker.write_bytes(b'')
            process=Mock()
            with patch.object(hook,'CONFIG',cfg),patch.object(hook,'PYTHON',python),patch.object(hook,'WORKER',worker),patch.object(hook.subprocess,'Popen',return_value=process) as launch:
                handle=hook.start();argv=launch.call_args.args[0]
                self.assertEqual(argv[:3],[str(python),'-B',str(worker)]);self.assertIn('--parent',argv);self.assertNotIn('claude',' '.join(argv).lower());self.assertNotIn('schtasks',' '.join(argv).lower())
                hook.finish(handle);process.wait.assert_called_once_with(timeout=2)
if __name__=='__main__':unittest.main()
