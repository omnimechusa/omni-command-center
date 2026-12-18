import sys,unittest,tempfile
from unittest.mock import patch
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_reconcile28 import plan_revisions
from policy import Blocked
from fk_pipeline import model_writer
class RevisionPlanTests(unittest.TestCase):
    def invoke(self,value):
        def run(prompt,*args,**kwargs):
            self.assertNotIn('actualClaudeAfter',prompt)
            return {'exitCode':0,'toolEvents':0,'timedOut':False},value
        return run
    def plan(self,value):return plan_revisions('# FAKE\nOld active workflow has 16 steps.\n',[{'sourceId':'S1','fact':'FAKE current workflow has 12 steps.'}],[],{'S1'},Path('unused'),self.invoke(value))
    def test_exact_obsolete_instruction_and_source_required(self):
        value={'complete':True,'conflicts':[{'firstLine':2,'lastLine':2,'obsoleteQuote':'16 steps','reason':'FAKE current source supersedes the workflow','sourceIds':['S1']}]}
        self.assertEqual(self.plan(value)['conflicts'][0]['obsoleteQuote'],'Old active workflow has 16 steps.')
        value['conflicts'][0]['sourceIds']=['S2']
        with self.assertRaisesRegex(Blocked,'provenance'):self.plan(value)
    def test_invented_old_quote_and_partial_review_rejected(self):
        value={'complete':True,'conflicts':[{'firstLine':20,'lastLine':20,'reason':'FAKE','sourceIds':['S1']}]}
        with self.assertRaisesRegex(Blocked,'grounded'):self.plan(value)
        with self.assertRaisesRegex(Blocked,'incomplete'):self.plan({'complete':False,'conflicts':[]})
    def test_composer_must_patch_obsolete_instruction_and_timeout_needs_successful_full_retry(self):
        item={'id':'job:FAKE','kind':'job','delta':True,'target':'Jobs/26154 FAKE.md','sources':[{'id':'s1','text':'FAKE current workflow has 12 steps.\n'}]}
        old='# FAKE\nOld active workflow has 16 steps.\n';timeouts=[];extractions=[0]
        def invoke(prompt,model,work,timeout,schema,**kwargs):
            self.assertEqual(kwargs.get('caller_timeout_limit',120),600 if timeout>120 else 120)
            timeouts.append(timeout);good={'exitCode':0,'timedOut':False,'toolEvents':0}
            if 'extract' in Path(work).parts:
                extractions[0]+=1
                if extractions[0]==1:return {'exitCode':1,'timedOut':True,'toolEvents':0},{}
                return good,{'reviewedId':'s1#1','facts':[{'fact':'FAKE current workflow has 12 steps.','evidence':[{'firstLine':1,'lastLine':1}]}]}
            if Path(work).name=='revision-plan':return good,{'complete':True,'conflicts':[{'firstLine':2,'lastLine':2,'reason':'FAKE current source changes workflow','sourceIds':['S1']}]}
            if 'manual-audit' in Path(work).parts:return good,{'complete':True,'reviewedFactIds':['F1'],'dispositions':[{'factId':'F1','status':'current_supported','candidateEvidence':[{'firstLine':2,'lastLine':2}],'sourceIds':['S1']}],'activeContradictions':[]}
            return good,{'complete':True,'reviewedSourceIds':['S1'],'files':[{'path':item['target'],'mode':'patch','content':'','sourceIds':['S1'],
                'edits':[{'paragraphId':'P2','after':'FAKE current workflow has 12 steps.\n','sourceIds':['S1']}]}]}
        with tempfile.TemporaryDirectory() as temp,patch('model.invoke',side_effect=invoke):
            result=model_writer(item,{'existingDigest':old},Path(temp))
        self.assertEqual(result['files'][0]['sourceIds'],['s1']);self.assertEqual(timeouts[:3],[90,120,600]);self.assertEqual(timeouts[-1],120)
        def append_only(prompt,model,work,timeout,schema,**kwargs):
            receipt,value=invoke(prompt,model,work,timeout,schema,**kwargs)
            if 'compose' in Path(work).parts:value['files'][0].update(mode='append',content='FAKE current workflow has 12 steps.',edits=[])
            return receipt,value
        with tempfile.TemporaryDirectory() as temp,patch('model.invoke',side_effect=append_only):
            with self.assertRaisesRegex(Blocked,'required_revision_conflicts_not_patched'):model_writer(item,{'existingDigest':old},Path(temp))
    def test_partition_reviews_every_digest_line_and_restores_original_coordinates(self):
        old='# FAKE\n'+''.join('FAKE line '+str(i)+'\n' for i in range(160))
        def invoke(prompt,model,work,timeout,schema):
            return {'exitCode':0,'toolEvents':0,'timedOut':False},{'complete':True,'conflicts':[{'firstLine':1,'lastLine':1,'reason':'FAKE source-supported correction','sourceIds':['S1']}]}
        with tempfile.TemporaryDirectory() as temp:
            result=plan_revisions(old,[{'sourceId':'S1','fact':'FAKE current fact'}],[],{'S1'},Path(temp),invoke)
        self.assertTrue(result['linePartition']['allLinesAccountedFor']);self.assertEqual(result['linePartition']['allLines'],161)
        self.assertEqual([r['firstLine'] for r in result['conflicts']],[1,81,161])
if __name__=='__main__':unittest.main()
