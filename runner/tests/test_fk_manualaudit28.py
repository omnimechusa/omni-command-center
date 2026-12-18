import sys,unittest,tempfile
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_manualaudit28 import audit_current_manual,manual_candidate_text,bind_candidate_quote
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
 def test_exact_quote_corrects_reported_coordinates_without_inventing_text(self):
  c=bind_candidate_quote({'firstLine':90,'lastLine':91,'quote':'Use current 12 steps.'},'Heading\nUse current 12 steps.\nOther.\n')
  self.assertEqual((c['firstLine'],c['lastLine']),(2,2));self.assertEqual(c['reportedFirstLine'],90)
 def test_retyped_or_absent_quote_is_rejected(self):
  for q in ['', 'Use 16 steps.', 'Use current twelve steps.']:
   with self.assertRaisesRegex(Blocked,'quote_not_actual'):bind_candidate_quote({'firstLine':1,'lastLine':1,'quote':q},'Use current 12 steps.')
 def test_paired_real_source_conflict_requires_actual_quoted_hold_in_full_audit(self):
  facts=[{'sourceId':'S1','fact':'Form lists five sensors.'},{'sourceId':'S2','fact':'Manual lists nine sensors.'}]
  hold='HOLD: unresolved source discrepancy; do not order or install.'
  candidate='Reference: Form lists five sensors.\nReference: Manual lists nine sensors.\n'+hold+'\n'
  def invoke(prompt,*a,**k):
   self.assertIn('sourceFactCatalog',prompt)
   return {'exitCode':0,'toolEvents':0,'timedOut':False},{'complete':True,'reviewedFactIds':['F1','F2'],'activeContradictions':[],'dispositions':[{'factId':key,'status':'source_conflict_flagged','sourceIds':['S1','S2'],'sourceConflictFactIds':['F1','F2'],'sourceConflictCandidateEvidence':[{'factId':'F1','quote':'Form lists five sensors.'},{'factId':'F2','quote':'Manual lists nine sensors.'}],'candidateEvidence':[{'firstLine':99,'lastLine':99,'quote':hold}]} for key in ['F1','F2']]}
  with tempfile.TemporaryDirectory() as d:
   result=audit_current_manual(facts,candidate,[],Path(d),invoke)
   self.assertTrue(result['complete']);self.assertFalse(result['wholeRoutineCertified'])
