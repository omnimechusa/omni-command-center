import copy
from pathlib import Path
import sys
import unittest
import uuid
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from todo_audit28 import annotate,core_eligible,HISTORY_BLOCKER,STATUS
from storage import atomic
from todo_pipeline import routine_audit_status
from test_routine_history28 import PROCEDURE,NOW


class AuditExceptionTests(unittest.TestCase):
    def setUp(self):
        self.root=Path('C:/OmniAgent/runner/_test')/('todo-audit-unit-'+uuid.uuid4().hex)
        atomic(self.root/'assistant/assistant-log.md',b'Existing unrelated log\n')

    def test_only_missing_audit_allows_core_and_never_marks_audit_pass(self):
        original={'blockers':[HISTORY_BLOCKER],'complete':False}
        out=annotate(original,self.root)
        self.assertTrue(core_eligible(out));self.assertFalse(out['complete'])
        self.assertEqual(out['unresolvedAudits'][0]['status'],STATUS)
        self.assertEqual(original['blockers'],[HISTORY_BLOCKER])
        text=(self.root/'assistant/assistant-log.md').read_text('utf-8')
        self.assertTrue(text.startswith('Existing unrelated log\n'))
        self.assertIn('TOM IN MORNING',text);self.assertIn('Key Vault',text)
        self.assertNotIn('shifts/.env',text)

    def test_real_source_blocker_remains_blocker(self):
        out=annotate({'blockers':[HISTORY_BLOCKER,'Required evidence unavailable'],'complete':False},self.root)
        self.assertFalse(core_eligible(out));self.assertEqual(out['blockers'],['Required evidence unavailable'])

    def test_other_audit_and_faked_pass_cannot_use_exception(self):
        out=annotate({'blockers':[HISTORY_BLOCKER]},self.root)
        for field,value in [('id','other-audit'),('status','pass')]:
            bad=copy.deepcopy(out);bad['unresolvedAudits'][0][field]=value
            self.assertFalse(core_eligible(bad))

    def test_no_history_error_leaves_result_unchanged(self):
        original={'blockers':[],'complete':True}
        self.assertIs(annotate(original,self.root),original)

    def test_new_module_shape_preserved_but_only_core_can_pass(self):
        original={'blockers':[],'complete':True,'routineAuditCertified':False,
            'unresolvedChecks':[{'check':'enabled-trigger last-run/length audit','status':STATUS,'reason':'No broker'}]}
        result=annotate(original,self.root)
        self.assertTrue(core_eligible(result));self.assertFalse(result['complete'])
        self.assertEqual(result['unresolvedChecks'],original['unresolvedChecks'])
        self.assertFalse(result['routineAuditCertified'])
        text=(self.root/'assistant/assistant-log.md').read_text('utf-8')
        self.assertIn(STATUS,text)
        self.assertTrue(original['complete'])
        annotate(original,self.root)
        self.assertEqual((self.root/'assistant/assistant-log.md').read_text('utf-8'),text)

    def test_new_module_core_blocker_or_other_audit_not_waived(self):
        value={'blockers':['Missing real task evidence'],'complete':False,'routineAuditCertified':False,
            'unresolvedChecks':[{'check':'enabled-trigger last-run/length audit','status':STATUS}]}
        self.assertFalse(core_eligible(annotate(value,self.root)))
        value['blockers']=[];value['unresolvedChecks'].append({'check':'other critical audit','status':'unresolved'})
        self.assertFalse(core_eligible(annotate(value,self.root)))

    def test_history_presence_stale_placeholder_or_malformed_never_certifies(self):
        from unittest.mock import Mock
        values=[None,{}, {'checkedAt':'1999-01-01T00:00:00Z','complete':True},
            {'placeholder':True},{'complete':True,'fresh':True,'enabledTasks':[],'audit':'PASS'}]
        for value in values:
            with self.subTest(value=value):
                source=Mock();source.json.return_value=value
                checks,certified=routine_audit_status(source,procedure=PROCEDURE,now=NOW)
                self.assertFalse(certified);self.assertEqual(len(checks),1)
                self.assertEqual(checks[0]['status'],STATUS)
                self.assertIn('supported_read_provider_unavailable',checks[0]['reasonCodes'])
                source.json.assert_not_called()
        source=Mock();source.json.side_effect=ValueError('malformed fixture JSON')
        checks,certified=routine_audit_status(source,procedure=PROCEDURE,now=NOW)
        self.assertFalse(certified);self.assertIn('supported_read_provider_unavailable',checks[0]['reason'])
        source.json.assert_not_called()


if __name__=='__main__':unittest.main()
