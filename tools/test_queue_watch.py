"""Isolated tests: never read or change the real Command Center queue."""
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch, Mock
import cc_queue_watch as watch


class QueueWatchTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name)
        self.patches = [patch.object(watch, 'HERE', self.root), patch.object(watch, 'BOARD', self.root),
                        patch.object(watch, 'WORK', self.root)]
        for item in self.patches:
            item.start()
        self.original = {'docs':{'test':{'status':'pending','text':'reply with today date'},
                                 'untouched':{'status':'done','reply':'keep this'}}}
        self.path = self.root / 'inbox.json'
        self.path.write_text(json.dumps(self.original))

    def tearDown(self):
        for item in reversed(self.patches):
            item.stop()
        self.temp.cleanup()

    def test_only_waiting_unclaimed_requests_are_eligible(self):
        for status in ('pending', 'new'):
            self.assertTrue(watch.eligible({'status':status}))
            self.assertFalse(watch.eligible({'status':status,'claimedAt':'already'}))
        for status in ('claimed','done','needs you'):
            self.assertFalse(watch.eligible({'status':status}))

    def test_missing_signin_does_not_claim_or_launch(self):
        with patch.object(watch, 'resolve_cli', return_value='claude.exe'), \
                patch.object(watch, 'signed_in', return_value=False), patch.object(watch.subprocess, 'Popen') as launch:
            with self.assertRaises(RuntimeError):
                watch.run()
            launch.assert_not_called()
        self.assertEqual(json.loads(self.path.read_text()), self.original)

    def test_engineering_login_is_accepted_and_logged(self):
        auth = Mock(returncode=0, stdout=json.dumps({'loggedIn':True,'email':'engineering@omnimechusa.com'}))
        with patch.object(watch.subprocess,'run',return_value=auth):
            self.assertTrue(watch.signed_in('claude.exe'))
        self.assertIn('Claude Code account=engineering@omnimechusa.com', (self.root/'watch.log').read_text())

    def test_timeout_kills_child_tree_and_preserves_other_items(self):
        process = Mock(pid=1234)
        process.wait.side_effect = [subprocess.TimeoutExpired('claude',1200), 0]
        with patch.object(watch, 'resolve_cli', return_value='claude.exe'), \
                patch.object(watch, 'signed_in', return_value=True), \
                patch.object(watch.subprocess, 'Popen', return_value=process) as launch, \
                patch.object(watch.subprocess, 'run') as kill:
            with self.assertRaisesRegex(RuntimeError,'timeout'):
                watch.run()
            self.assertIn(['taskkill','/PID','1234','/T','/F'], [list(call.args[0]) for call in kill.call_args_list])
            self.assertEqual(process.wait.call_args_list[0].kwargs['timeout'],1200)
            args = launch.call_args.args[0]
            self.assertEqual(args[-2], '--')  # --add-dir is variadic; prompt must not be swallowed.
            self.assertIn('Never send customer email',args[-1])
        rows = json.loads(self.path.read_text())['docs']
        self.assertEqual(rows['untouched'],self.original['docs']['untouched'])
        self.assertEqual(rows['test']['status'],'needs you')
        self.assertIn('20-minute',rows['test']['reply'])
        self.assertTrue(rows['test']['finishedAt'])

    def test_success_keeps_cli_result_and_does_not_reclaim_done_item(self):
        def completed(timeout):
            document = json.loads(self.path.read_text())
            document['docs']['test'].update(status='done',reply='2026-12-06',finishedAt='2026-12-07T07:30:00Z')
            self.path.write_text(json.dumps(document))
            return 0
        process = Mock(pid=1234)
        process.wait.side_effect = completed
        with patch.object(watch,'resolve_cli',return_value='claude.exe'), \
                patch.object(watch,'signed_in',return_value=True), \
                patch.object(watch.subprocess,'Popen',return_value=process) as launch:
            watch.run()
            watch.run()
            self.assertEqual(launch.call_count,1)
        rows=json.loads(self.path.read_text())['docs']
        self.assertEqual(rows['test']['status'],'done')
        self.assertEqual(rows['test']['reply'],'2026-12-06')
        self.assertEqual(rows['untouched'],self.original['docs']['untouched'])


if __name__ == '__main__':
    unittest.main()
