import sys,unittest,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_manualaudit28 import audit_current_manual,manual_candidate_text
from fk_pipeline import valid_model_result
from policy import Blocked
class ManualAuditTests(unittest.TestCase):
 def response(self,conflict=False):return {'complete':True,'reviewedFactIds':['F1'],'dispositions':[{'factId':'F1','status':'current_supported','candidateEvidence':[{'firstLine':1,'lastLine':1}],'sourceIds':['S1']}],'activeContradictions':[{'factId':'F1','firstLine':2,'lastLine':2,'reason':'Synthetic obsolete active instruction'}] if conflict else []}
 def test_current_fact_and_old_active_conflict_cannot_both_pass(self):
  facts=[{'sourceId':'S1','fact':'Synthetic current 12-step workflow.'}]
  def invoke(*a,**k):return {'exitCode':0,'toolEvents':0,'timedOut':False},self.response(True)
  with tempfile.TemporaryDirectory() as d,self.assertRaisesRegex(Blocked,'contradictions_unresolved'):audit_current_manual(facts,'Current 12 steps.\nUse obsolete 16 steps.',[],Path(d),invoke)
 def test_audit_uses_actual_candidate_and_all_fact_ids(self):
  def invoke(prompt,*a,**k):
   self.assertIn('Current 12 steps.',prompt);self.assertNotIn('actualClaudePostimage',prompt)
   return {'exitCode':0,'toolEvents':0,'timedOut':False},self.response()
  with tempfile.TemporaryDirectory() as d:self.assertTrue(audit_current_manual([{'sourceId':'S1','fact':'Synthetic current 12 steps.'}],'Current 12 steps.',[],Path(d),invoke)['complete'])
 def test_rendered_audit_candidate_is_exact_actual_host_candidate(self):
  old='# Synthetic\nOld 16 steps.\n';row={'path':'Jobs/26123 Synthetic.md','mode':'patch','content':'New source footnote.','sourceIds':['S1'],'edits':[{'firstLine':2,'lastLine':2,'after':'Current 12 steps.\n','sourceIds':['S1']}]}
  class Inputs:
   library=Path('C:/OmniAgent/runner/_test/fake-library')
   def text(self,*a):return old
  item={'id':'job:26123','kind':'job','delta':True,'target':row['path'],'sources':[{'id':'S1'}]};value={'complete':True,'reviewedSourceIds':['S1'],'files':[row]}
  self.assertEqual(manual_candidate_text(old,row,{'S1'}),valid_model_result(item,value,Inputs(),{})[row['path']])
