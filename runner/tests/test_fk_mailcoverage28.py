import sys,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_mailcoverage28 import missing_mail_facts,vague_prior_context
from fk_pipeline import model_writer,valid_model_result
from types import SimpleNamespace
from policy import Blocked
class MailCoverageTests(unittest.TestCase):
    def test_unknown_fact_and_incomplete_audit_fail_closed(self):
        for result in [{'allFactsChecked':True,'reviewedFactIds':['F1'],'missingFactIds':['F2']},{'allFactsChecked':False,'reviewedFactIds':['F1'],'missingFactIds':[]}]:
            def invoke(*a,**kw):return {'exitCode':0,'timedOut':False,'toolEvents':0},result
            with self.assertRaises(Blocked):missing_mail_facts([{'fact':'FAKE hold'}],[],{},Path('unused'),invoke)
    def test_source_only_omission_audit_requires_fresh_complete_composition(self):
        item={'id':'mail:FAKE','kind':'mail','target':'Company/FAKE Guide.md','sources':[{'id':'s1','text':'FAKE roof work holds until approval.\n'}]};state={'compose':0,'audit':0}
        def invoke(prompt,model,work,timeout,schema,**runtime_options):
            self.assertNotIn('actualClaudeAfter',prompt);good={'exitCode':0,'timedOut':False,'toolEvents':0}
            if 'extract' in Path(work).parts:return good,{'reviewedId':'s1#1','facts':[{'fact':'FAKE roof work holds until approval.','evidence':[{'firstLine':1,'lastLine':1}]}]}
            if 'coverage' in Path(work).parts:
                state['audit']+=1;return good,{'allFactsChecked':True,'reviewedFactIds':['F1'],'missingFactIds':['F1'] if state['audit']==1 else []}
            state['compose']+=1
            if state['compose']==2:self.assertIn('SOURCE-ONLY COMPLETENESS AUDIT',prompt)
            return good,{'complete':True,'reviewedSourceIds':['S1'],'files':[{'path':item['target'],'mode':'append','content':'FAKE roof work.' if state['compose']==1 else 'FAKE roof work holds until approval.','sourceIds':['S1'],'edits':[]}]}
        with tempfile.TemporaryDirectory() as temp,patch('model.invoke',side_effect=invoke):result=model_writer(item,{},Path(temp))
        self.assertEqual(state,{'compose':2,'audit':2});self.assertIn('until approval',result['files'][0]['content'])
    def test_all_facts_across_batches_have_explicit_review_identity(self):
        facts=[{'fact':'FAKE fact '+str(i)} for i in range(49)]
        def invoke(prompt,model,work,timeout,schema,**runtime_options):
            ids=schema['properties']['reviewedFactIds']['items']['enum']
            return {'exitCode':0,'timedOut':False,'toolEvents':0},{'allFactsChecked':True,'reviewedFactIds':ids,'missingFactIds':[ids[-1]]}
        missing=missing_mail_facts(facts,[],{},Path('unused'),invoke)
        self.assertEqual([f['fact'] for f in missing],['FAKE fact 23','FAKE fact 47','FAKE fact 48'])
    def test_source_subject_and_canonical_target_are_explicit_but_unknown_target_is_rejected(self):
        item={'id':'mail:FAKE','kind':'mail','sources':[{'id':'s1','subject':'FAKE job 26100 status','text':'FAKE fan checks.\n'}]}
        seen=[]
        def invoke(prompt,model,work,timeout,schema,**runtime_options):
            good={'exitCode':0,'timedOut':False,'toolEvents':0}
            if 'extract' in Path(work).parts:return good,{'reviewedId':'s1#1','facts':[{'fact':'FAKE fan checks.','evidence':[{'firstLine':1,'lastLine':1}]}]}
            if 'coverage' in Path(work).parts:return good,{'allFactsChecked':True,'reviewedFactIds':['F1'],'missingFactIds':[]}
            self.assertIn('"explicitJobIdReferences": ["26100"]',prompt);self.assertIn('"26100": "Jobs/26100 FAKE School.md"',prompt);seen.append(True)
            return good,{'complete':True,'reviewedSourceIds':['S1'],'files':[{'path':'Jobs/26100 FAKE School.md','mode':'append','content':'FAKE fan checks.','sourceIds':['S1'],'edits':[]}]}
        with tempfile.TemporaryDirectory() as temp,patch('model.invoke',side_effect=invoke):
            value=model_writer(item,{'jobDigests':['Jobs/26100 FAKE School.md']},Path(temp))
            with self.assertRaisesRegex(Blocked,'existing_exact_job_digest'):valid_model_result(item,value,SimpleNamespace(library=Path(temp),text=lambda *a:None),{})
        self.assertTrue(seen)
    def test_vague_history_does_not_excuse_any_concrete_technical_detail(self):
        self.assertTrue(vague_prior_context('A system at an unspecified site previously had equipment issues.'))
        for fact in ['The unit previously had 10 ft clearance problems.','The system previously had wiring problems.','The system previously required approval before operation.']:
            self.assertFalse(vague_prior_context(fact))
if __name__=='__main__':unittest.main()
