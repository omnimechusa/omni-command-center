"""Audit-only host integration, with synthetic sources and no model/Graph calls."""
from pathlib import Path
from types import SimpleNamespace
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import pipelines
import todo_pipeline
from todo_audit28 import annotate,core_eligible,STATUS,LEGACY_STATUS,AUDIT_ID
from routine_history28 import is_verified_audit
from test_routine_history28 import Client,PROCEDURE,NOW,run,task


class Source:
    def __init__(self,*args,**kwargs):self.receipts={};self.procedureReads=[]
    def text(self,path):
        self.procedureReads.append(path)
        if path!='gate/procedures/todo-done-check.txt':raise AssertionError('Unexpected source')
        return PROCEDURE
    def json(self,*args,**kwargs):raise AssertionError('Self-labelled history JSON must not be read')


class AuditHostIntegrationTests(unittest.TestCase):
    def test_actual_procedure_source_unconfigured_provider_is_detailed_false(self):
        sources=Source()
        checks,certified=todo_pipeline.routine_audit_status(sources,now=NOW)
        self.assertEqual(sources.procedureReads,['gate/procedures/todo-done-check.txt'])
        self.assertFalse(certified);self.assertFalse(is_verified_audit(sources.routine_history_audit))
        self.assertEqual(checks[0]['reasonCodes'],['supported_read_provider_unavailable'])
        self.assertNotIn('needs token',checks[0]['status'])

    def test_fixture_provider_cannot_certify_status_or_publisher(self):
        source=Source();source.routine_history_provider=Client(live=False).provider()
        checks,certified=todo_pipeline.routine_audit_status(source,now=NOW)
        self.assertFalse(certified)
        with tempfile.TemporaryDirectory() as directory:
            result=annotate({'blockers':[],'routineAuditCertified':False,'unresolvedChecks':checks},directory,source.routine_history_audit)
        self.assertTrue(core_eligible(result));self.assertEqual(len(result['unresolvedAudits']),1)
        self.assertFalse(result['routineHistoryAudit']['certified'])

    def test_host_passes_typed_provider_and_result_to_candidate_annotation(self):
        def fake_execute(sources,workspace,model=None):
            checks,certified=todo_pipeline.routine_audit_status(sources,now=NOW)
            log=Path(workspace)/'candidate/assistant/assistant-log.md';log.parent.mkdir(parents=True)
            log.write_text('Unrelated synthetic log\n',encoding='utf-8')
            return {'realInputsReviewed':True,'tasksReviewed':1,'blockers':[],
                'complete':True,'routineAuditCertified':certified,'unresolvedChecks':checks}
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory)
            with patch.object(pipelines,'Sources',Source),patch.object(todo_pipeline,'execute',fake_execute),patch('model.invoke',side_effect=AssertionError('No model allowed')):
                result=pipelines.execute('todo-done-check',root,root/'work',root/'skills',routine_provider=None)
            diff=result['diff']
            self.assertEqual(diff['routineHistoryAudit']['errors'],['supported_read_provider_unavailable'])
            self.assertEqual(diff['unresolvedAudits'][0]['reasonCodes'],['supported_read_provider_unavailable'])
            self.assertEqual(diff['unresolvedAudits'][0]['status'],STATUS)
            self.assertTrue(diff['coreComplete']);self.assertFalse(diff['complete'])
            text=(root/'work/candidate/assistant/assistant-log.md').read_text(encoding='utf-8')
            self.assertTrue(text.startswith('Unrelated synthetic log'))
            self.assertIn('no credential-paste action',text)

    def test_verified_simulated_host_read_certifies_audit_but_keeps_broken_findings(self):
        r=run(seconds=3);source=Source();source.routine_history_provider=Client([task(last=r)],{'task-1':[r]}).provider()
        checks,certified=todo_pipeline.routine_audit_status(source,now=NOW)
        self.assertEqual(checks,[]);self.assertTrue(certified)
        with tempfile.TemporaryDirectory() as directory:
            result=annotate({'blockers':[],'routineAuditCertified':False,'complete':False,'fullProcedurePass':False},directory,source.routine_history_audit)
        self.assertTrue(result['routineAuditCertified']);self.assertFalse(result['routineHistoryAudit']['healthy'])
        self.assertEqual(result['routineHistoryAudit']['counts']['shortRunTasks'],1)
        self.assertFalse(result['fullProcedurePass'])

    def test_old_core_exception_remains_readable_but_other_audits_not_waived(self):
        old={'coreComplete':True,'blockers':[],'unresolvedAudits':[{'id':AUDIT_ID,'status':LEGACY_STATUS,'morningAction':'Existing approved exception'}]}
        self.assertTrue(core_eligible(old))
        old['unresolvedAudits'].append({'id':'other','status':STATUS,'morningAction':'different'})
        self.assertFalse(core_eligible(old))


if __name__=='__main__':unittest.main()
