"""Installer pure guards; no task, auth, cloud or production hooks invoked."""
import importlib.util
import json
from pathlib import Path
import re
import sys
import unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
path=Path(__file__).resolve().parents[1]/'integration/deploy_authority28.py'
spec=importlib.util.spec_from_file_location('authority_installer_fixture28',path)
module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)


class AuthorityInstaller(unittest.TestCase):
    def test_loaded_process_patterns_both_path_separators(self):
        for command in ('python C:\\OmniAgent\\runner\\src\\run.py --live','python C:/OmniAgent/shifts/shifts.py --run','python C:/OmniAgent/cc-queue-wake/cc_queue_watch.py','python C:/OmniAgent/runner/src/cloud_claim_worker28.py'):
            self.assertIsNotNone(re.search(module.RUNTIME_PATTERN,command))
        self.assertIsNone(re.search(module.RUNTIME_PATTERN,'python unrelated-test.py'))

    def test_old_loaded_process_refuses_boundary(self):
        tasks=[{'TaskName':'fixture-'+str(i),'State':3} for i in range(5)]
        with patch.object(module,'ps',side_effect=[json.dumps(tasks),json.dumps([{'ProcessId':42,'Name':'python.exe'}])]):
            with self.assertRaisesRegex(RuntimeError,'old_loaded'):module.quiescent()
        with patch.object(module,'ps',side_effect=[json.dumps(tasks),json.dumps({'ProcessId':42,'Name':'python.exe'})]):
            with self.assertRaisesRegex(RuntimeError,'old_loaded'):module.quiescent()

    def test_running_task_refuses_boundary_before_process_query(self):
        tasks=[{'TaskName':'fixture-'+str(i),'State':4 if i==2 else 3} for i in range(5)]
        with patch.object(module,'ps',return_value=json.dumps(tasks)) as query:
            with self.assertRaisesRegex(RuntimeError,'not_quiescent'):module.quiescent()
            self.assertEqual(query.call_count,1)

    def test_windows_empty_pipeline_means_no_loaded_processes(self):
        tasks=[{'TaskName':'fixture-'+str(i),'State':3} for i in range(5)]
        with patch.object(module,'ps',side_effect=[json.dumps(tasks),'']):
            self.assertEqual(module.quiescent()['oldLoadedProcesses'],[])

    def test_only_deadline_XML_difference_accepted(self):
        before='<Task><Actions>same</Actions><ExecutionTimeLimit>PT5M</ExecutionTimeLimit></Task>'
        self.assertTrue(module.unchanged_except_limit(before,before.replace('PT5M','PT2H3M')))
        self.assertFalse(module.unchanged_except_limit(before,before.replace('same','new action')))

    def test_unreviewed_broker_plan_and_arbitrary_target_refused(self):
        with self.assertRaises(RuntimeError):module.broker_writes({'schemaVersion':1,'ready':False})
        with self.assertRaisesRegex(RuntimeError,'not_allowlisted'):
            module.broker_writes({'schemaVersion':1,'ready':True,'writes':[{'target':'C:/Windows/arbitrary.py','source':'unused'}]})


if __name__=='__main__':unittest.main()
