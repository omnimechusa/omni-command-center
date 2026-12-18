import copy
from hashlib import sha256
from pathlib import Path
import sys
import unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_technical28 import coverage_inventory,completion_identity,compare_completion_inputs,PROCEDURES,validate_obligation_audit,mail_coverage_prior_paths
H='a'*64

def evidence():
    text='Synthetic complete field source'
    return {'unit':{'id':'u','kind':'project','sources':[{'id':'s','text':text,'subject':'subject','version':'v1'}]},
      'source_records':{'s':{'sha256':H,'extractedTextSha256':sha256(text.encode()).hexdigest()}},
      'procedure_records':{p:{'sha256':H} for p in PROCEDURES},'global_safety':{'sha256':H,'strongVersionBinding':True},
      'target_preimages':{'Jobs/synthetic.md':None},'host_context':{'origin':'host-staged-before-model','promptSHA256':H,'globalSafetySHA256':H},
      'model':'synthetic-model','semantic_contract_sha256':H}

class FKTechnicalTests(unittest.TestCase):
    def test_checkpoint_counts_unattempted_separately_from_failed_or_accepted(self):
        units=[{'id':str(i),'kind':'project','sources':[{'text':'x'}]} for i in range(3)]
        v=coverage_inventory(units,[{'id':'0','accepted':True},{'id':'1','accepted':False,'reason':'source_missing'}])
        self.assertEqual((v['acceptedCheckpoint'],v['failedCheckpoint'],v['unattempted']),(1,1,1));self.assertFalse(v['technicalQualified'])
    def test_duplicate_unknown_or_nonboolean_decisions_never_silent_pass(self):
        u=[{'id':'u','sources':[{'text':'x'}]}]
        for d in [[{'id':'unknown','accepted':True}],[{'id':'u','accepted':'true'}],[{'id':'u','accepted':True}]*2]:
            with self.assertRaises(ValueError):coverage_inventory(u,d)
    def test_complete_identity_match_is_not_technical_qualification(self):
        v=compare_completion_inputs(evidence(),evidence());self.assertTrue(v['reuseIdentityEligible']);self.assertFalse(v['technicalQualified']);self.assertTrue(v['requiresCurrentHostValidation'])
    def test_source_body_metadata_and_order_changes_invalidate_reuse(self):
        for change in ['text','subject','version']:
            new=evidence();new['unit']['sources'][0][change]='changed'
            self.assertFalse(compare_completion_inputs(evidence(),new)['reuseIdentityEligible'])
        old=evidence();old['unit']['sources'].append({'id':'s2','text':'second'});old['source_records']['s2']={'sha256':H,'extractedTextSha256':sha256(b'second').hexdigest()};new=copy.deepcopy(old);new['unit']['sources'].reverse();self.assertFalse(compare_completion_inputs(old,new)['reuseIdentityEligible'])
    def test_all_procedure_global_safety_and_target_preimages_are_bound(self):
        for component in ['procedure','safety','target','prompt','contract']:
            new=evidence()
            if component=='procedure':new['procedure_records'][PROCEDURES[0]]['sha256']='b'*64
            if component=='safety':new['global_safety']['sha256']='b'*64
            if component=='target':new['target_preimages']['Jobs/synthetic.md']='b'*64
            if component=='prompt':new['host_context']['promptSHA256']='b'*64
            if component=='contract':new['semantic_contract_sha256']='b'*64
            self.assertFalse(compare_completion_inputs(evidence(),new)['reuseIdentityEligible'])
    def test_missing_old_global_or_actual_prompt_cannot_be_backfilled_by_flags(self):
        old=evidence();old['global_safety']={};old['host_context']={'complete':True,'approved':True,'certified':True}
        v=compare_completion_inputs(old,evidence());self.assertFalse(v['reuseIdentityEligible']);self.assertIn('global_safety_strong_binding_missing',v['previousBindingReasons']);self.assertIn('actual_host_prompt_binding_missing',v['previousBindingReasons'])
    def test_absent_target_is_explicit_and_unknown_target_is_not_equivalent(self):
        a=evidence();b=evidence();b['target_preimages']=None
        self.assertFalse(compare_completion_inputs(a,b)['reuseIdentityEligible'])
    def test_availability_hash_never_invents_safety_approval_requirement(self):
        v=completion_identity(**evidence());self.assertTrue(v['matchable']);self.assertNotIn('approval',str(v))
    def test_receipts_do_not_dump_source_text_or_subject(self):
        v=completion_identity(**evidence());self.assertNotIn('Synthetic complete',str(v));self.assertNotIn('subject',str(v))

class ManualAuditContractTests(unittest.TestCase):
    def source(self):return [{'id':'F1','sourceIds':['S1']}]
    def good(self):return {'complete':True,'reviewedFactIds':['F1'],'dispositions':[{'factId':'F1','status':'current_supported','candidateEvidence':[{'firstLine':1,'lastLine':1}],'sourceIds':['S1']}],'activeContradictions':[],'businessAudit':'FLAG'}
    def test_business_flag_is_valid_with_complete_technical_contract(self):
        value=validate_obligation_audit(self.source(),self.good(),'Current synthetic workflow has 12 steps.');self.assertTrue(value['auditContractPass']);self.assertFalse(value['technicalQualified']);self.assertFalse(value['businessAuditLabelRequiredToBePASS'])
    def test_obsolete_active_instruction_cannot_hide_beside_current_instruction(self):
        value=self.good();value['activeContradictions']=[{'factId':'F1','firstLine':2,'lastLine':2}]
        result=validate_obligation_audit(self.source(),value,'Current synthetic workflow has 12 steps.\nUse old 16-step workflow.');self.assertFalse(result['auditContractPass']);self.assertIn('manual_audit_active_contradictions_remain',result['reasons'])
    def test_partial_missing_duplicate_and_unknown_facts_rejected(self):
        for kind in ['partial','missing','duplicate','unknown']:
            value=self.good()
            if kind=='partial':value['reviewedFactIds']=[]
            if kind=='missing':value['dispositions']=[]
            if kind=='duplicate':value['dispositions']*=2
            if kind=='unknown':value['dispositions'][0]['factId']='other'
            self.assertFalse(validate_obligation_audit(self.source(),value,'Current synthetic fact.')['auditContractPass'])
    def test_technical_fact_cannot_be_context_only_or_have_invented_evidence(self):
        for kind in ['context','bounds','source']:
            value=self.good()
            if kind=='context':value['dispositions'][0]['status']='context_only'
            if kind=='bounds':value['dispositions'][0]['candidateEvidence'][0]['lastLine']=100
            if kind=='source':value['dispositions'][0]['sourceIds']=['UNKNOWN']
            self.assertFalse(validate_obligation_audit(self.source(),value,'Current synthetic fact.')['auditContractPass'])

class HeldSourceConflictTests(unittest.TestCase):
    def catalog(self):return {'F1':{'sourceId':'S1','fact':'Parts form lists five sensors.'},'F2':{'sourceId':'S2','fact':'Manual lists nine sensors.'}}
    def candidate(self):return 'Reference: Parts form lists five sensors.\nReference: Manual lists nine sensors.\nHOLD: unresolved source discrepancy; do not order or install until clarified.\n'
    def value(self):return {'complete':True,'reviewedFactIds':['F1'],'dispositions':[{'factId':'F1','status':'source_conflict_flagged','sourceConflictFactIds':['F1','F2'],'sourceConflictCandidateEvidence':[{'factId':'F1','quote':'Parts form lists five sensors.'},{'factId':'F2','quote':'Manual lists nine sensors.'}],'candidateEvidence':[{'firstLine':3,'lastLine':3}],'sourceIds':['S1','S2']}],'activeContradictions':[]}
    def check(self,value=None,candidate=None,catalog=None):return validate_obligation_audit([{'id':'F1','sourceIds':['S1']}],self.value() if value is None else value,self.candidate() if candidate is None else candidate,source_fact_catalog=self.catalog() if catalog is None else catalog)
    def test_actual_paired_sources_explicit_hold_can_be_a_business_flag(self):
        v=self.check();self.assertTrue(v['auditContractPass']);self.assertFalse(v['technicalQualified'])
    def test_missing_invented_duplicate_or_identical_partner_cannot_pass(self):
        for ids in [[],['F1'],['F1','UNKNOWN'],['F1','F1']]:
            value=self.value();value['dispositions'][0]['sourceConflictFactIds']=ids;self.assertFalse(self.check(value=value)['auditContractPass'])
        catalog=self.catalog();catalog['F2']['fact']=catalog['F1']['fact'];self.assertFalse(self.check(catalog=catalog)['auditContractPass'])
    def test_generic_disclaimer_and_omitted_source_statement_cannot_pass(self):
        self.assertFalse(self.check(candidate=self.candidate().replace('HOLD: unresolved source discrepancy; do not order or install until clarified.','Source references above.'))['auditContractPass'])
        self.assertFalse(self.check(candidate=self.candidate().replace('Manual lists nine sensors.','Other source detail.'))['auditContractPass'])
    def test_unresolved_active_instruction_or_missing_fact_still_fails(self):
        value=self.value();value['activeContradictions']=[{'factId':'F1'}];self.assertFalse(self.check(value=value)['auditContractPass'])
        value=self.value();value['dispositions'][0]['status']='missing';self.assertFalse(self.check(value=value)['auditContractPass'])
    def test_supported_paraphrase_uses_actual_candidate_evidence_not_fact_string_equality(self):
        candidate=self.candidate().replace('Parts form lists five sensors.','Parts form: 5 sensors.').replace('Manual lists nine sensors.','Manual: 9 sensors.')
        value=self.value();value['dispositions'][0]['sourceConflictCandidateEvidence']=[{'factId':'F1','quote':'Parts form: 5 sensors.'},{'factId':'F2','quote':'Manual: 9 sensors.'}]
        self.assertTrue(self.check(value=value,candidate=candidate)['auditContractPass'])

class MailCoveragePriorTests(unittest.TestCase):
    def test_no_change_result_still_includes_explicit_source_job_prior(self):
        item={'sources':[{'subject':'Synthetic job 26123','text':'Existing field note.'}]}
        self.assertEqual(mail_coverage_prior_paths(item,{'files':[]},{'26123':'Jobs/26123 Synthetic.md'}),['Jobs/26123 Synthetic.md'])
    def test_exact_job_boundaries_and_explicit_target_or_output_only(self):
        item={'target':'Company/synthetic.md','sources':[{'text':'Not a job reference: 1261234'}]}
        self.assertEqual(mail_coverage_prior_paths(item,{'files':[{'path':'Jobs/26124 Other.md'}]},{'26123':'Jobs/26123 Synthetic.md'}),['Company/synthetic.md','Jobs/26124 Other.md'])
    def test_path_escape_and_arbitrary_catalog_url_rejected(self):
        with self.assertRaises(ValueError):mail_coverage_prior_paths({'sources':[]},{'files':[{'path':'Jobs/../../secret'}]}, {})
        with self.assertRaises(ValueError):mail_coverage_prior_paths({'sources':[]},{'files':[]},{'26123':'https://other.example/private'})

class MalformedManualAuditTests(unittest.TestCase):
    def test_malformed_model_payload_fails_without_granting_audit_pass(self):
        obligation=[{'id':'F1','sourceIds':['S1']}]
        for value in [[],{'complete':True,'reviewedFactIds':[{}],'dispositions':[None]}]:
            self.assertFalse(validate_obligation_audit(obligation,value,'Synthetic source fact.')['auditContractPass'])
    def test_windows_and_uri_paths_never_enter_prior_selection(self):
        for path in ['Jobs/..\\secret','Jobs/file:stream','Jobs//unknown']:
            with self.assertRaises(ValueError):mail_coverage_prior_paths({'sources':[]},{'files':[{'path':path}]},{})

class GeneralGuidePriorTests(unittest.TestCase):
    def test_no_job_number_can_refer_to_an_actual_canonical_company_guide(self):
        value={'files':[],'coveragePriorReferences':['Company/Synthetic Service.md']}
        paths=mail_coverage_prior_paths({'sources':[{'text':'Synthetic field lesson.'}]},value,{},known_library_paths=['Company/Synthetic Service.md'])
        self.assertEqual(paths,['Company/Synthetic Service.md'])
    def test_model_references_cannot_invent_a_library_path(self):
        with self.assertRaises(ValueError):mail_coverage_prior_paths({'sources':[]},{'files':[],'coveragePriorReferences':['Company/Invented.md']},{},known_library_paths=['Company/Synthetic Service.md'])

if __name__=='__main__':unittest.main()
