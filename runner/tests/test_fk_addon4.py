"""Continuation must retain actual source/runtime/preimage proof; no live I/O."""
import json,sys,tempfile,unittest
from pathlib import Path
from types import SimpleNamespace
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_pipeline import completed_unit_cache,collect_mail,Blocked,field_safe
from datetime import datetime,timezone
from storage import digest
from fk_cloud28 import metadata_snapshot

class UnitContinuationTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(prefix='fk-addon4-unit-cache-',dir='C:/OmniAgent/runner/_test');self.root=Path(self.temp.name)
        self.relative='Company/FAKE Guide.md';self.before=b'# FAKE guide\nExisting scope.\n';self.text='FAKE fan starts after proof.\n'
        self.item={'id':'project-document:s1','kind':'project','sources':[{'id':'s1','text':self.text}]}
        self.static={k:{'sha256':digest(k.encode())} for k in ['_system/SYNC-PROCEDURE.md','README - Field Knowledge Rules.md','fk-sync.txt','global-safety-evidence']}
        self.static['global-safety-evidence']['strongVersionBinding']=True
        self.write('fk-units.private.json',[self.item]);self.write('fk-source-manifest.json',{'writer':'FK_host_complete_source_fingerprints_v1','sourceHashes':{**self.static,'s1':{'extractedTextSha256':digest(self.text.encode())}}})
        before=self.root/'staged/library'/self.relative;before.parent.mkdir(parents=True);before.write_bytes(self.before)
        self.runtime={'exitCode':0,'timedOut':False,'toolEvents':0,'model':'gpt-5.6-luna'}
        self.write('model/1/extract/0/0/runtime.json',self.runtime)
        self.event('model/1/extract/0/0/stdout.jsonl',{'reviewedId':'s1#1','facts':[{'fact':'FAKE fan starts after proof.','evidence':[{'firstLine':1,'lastLine':1}]}]})
        self.write('model/1/compose/0/runtime.json',self.runtime)
        self.event('model/1/compose/0/stdout.jsonl',{'complete':True,'reviewedSourceIds':['S1'],'files':[{'path':self.relative,'mode':'append','content':'FAKE fan starts after proof.','sourceIds':['S1'],'edits':[]}]})
        self.inputs=SimpleNamespace(receipts=self.static,library=self.root/'library',read=lambda p,required=False:self.before if p==self.relative else None)
        self.inputs.text=lambda p,required=False:self.inputs.read(p,required).decode('utf-8') if self.inputs.read(p,required) is not None else None
    def tearDown(self):self.temp.cleanup()
    def write(self,p,v):
        target=self.root/p;target.parent.mkdir(parents=True,exist_ok=True);target.write_text(json.dumps(v),encoding='utf-8')
    def event(self,p,v):self.write(p,{'type':'item.completed','item':{'type':'agent_message','text':json.dumps(v)}})
    def test_exact_completed_source_and_runtime_can_continue_under_current_host(self):
        value=completed_unit_cache(self.root,self.item,self.inputs,{})
        self.assertEqual(value['reviewedSourceIds'],['s1']);self.assertEqual(value['files'][0]['sourceIds'],['s1'])
    def test_old_manual_composition_cannot_bypass_new_revision_reconciliation(self):
        self.assertIsNone(completed_unit_cache(self.root,{**self.item,'kind':'job','delta':True},self.inputs,{}))
    def test_changed_source_or_static_procedure_cannot_reuse(self):
        changed=json.loads(json.dumps(self.item));changed['sources'][0]['text']+='FAKE new setting.'
        self.assertIsNone(completed_unit_cache(self.root,changed,self.inputs,{}))
        self.inputs.receipts={**self.static,'fk-sync.txt':{'sha256':'changed'}}
        self.assertIsNone(completed_unit_cache(self.root,self.item,self.inputs,{}))
    def test_changed_global_safety_dependency_cannot_reuse_old_missing_source_context(self):
        self.inputs.receipts={**self.static,'global-safety-evidence':{'sha256':'FAKE-new-provided-document-state','strongVersionBinding':True}}
        self.assertIsNone(completed_unit_cache(self.root,self.item,self.inputs,{}))
    def test_changed_target_or_failed_reader_cannot_reuse(self):
        self.inputs.read=lambda *a,**k:b'# FAKE concurrently changed guide'
        self.assertIsNone(completed_unit_cache(self.root,self.item,self.inputs,{}))
        self.inputs.read=lambda *a,**k:self.before
        self.write('model/1/extract/0/0/runtime.json',{**self.runtime,'toolEvents':1})
        self.assertIsNone(completed_unit_cache(self.root,self.item,self.inputs,{}))
    def test_personnel_output_is_still_rejected_not_sanitized_into_success(self):
        self.event('model/1/compose/0/stdout.jsonl',{'complete':True,'reviewedSourceIds':['S1'],'files':[{'path':self.relative,'mode':'append','content':'FAKE employee salary detail','sourceIds':['S1'],'edits':[]}]})
        self.assertIsNone(completed_unit_cache(self.root,self.item,self.inputs,{}))

    def test_actual_Claude_permit_subject_is_not_lost_for_lack_of_job_number(self):
        now=datetime(2026,12,17,8,0,tzinfo=timezone.utc)
        row={'id':'FAKE-message','subject':'SDCI Refrigeration Permit 7175532-RF, 1321 E MADISON ST Has Been Issued','receivedDateTime':now.isoformat()}
        inputs=SimpleNamespace(json=lambda *a,**k:{'at':now.isoformat(),'hits':[],'unmatched':[row]},work=self.root,receipts={})
        calls=[]
        def get(path):calls.append(path);return {'id':row['id'],'body':{'content':'FAKE permit issued technical source.'}}
        result=collect_mail(inputs,now,now,[{'job':'26100','folder':'26100 FAKE School'}],get)
        self.assertEqual(len(result['records']),1);self.assertEqual(len(calls),1)

    def test_ambiguous_preview_is_reviewed_and_incomplete_classification_blocks(self):
        now=datetime(2026,12,17,8,0,tzinfo=timezone.utc)
        row={'id':'FAKE-ETA','subject':'ETAs','bodyPreview':'Please see the attached.','receivedDateTime':now.isoformat()}
        inputs=SimpleNamespace(json=lambda *a,**k:{'at':now.isoformat(),'hits':[],'unmatched':[row]},work=self.root,receipts={})
        def get(path):return {'body':{'content':'FAKE updated controls equipment delivery.'}}
        result=collect_mail(inputs,now,now,[],get,preview_reviewer=lambda rows:[(r,'uncertain') for r in rows])
        self.assertEqual(result['unresolvedPreviewsReviewed'],1);self.assertEqual(len(result['records']),1)
        with self.assertRaises(Blocked):collect_mail(inputs,now,now,[],get,preview_reviewer=lambda rows:[])

    def test_cloud_inventory_includes_unsynced_SSSP_and_never_enters_HR_media(self):
        calls=[]
        def get(path):
            calls.append(path)
            if path=='Open Construction Projects':return [{'name':'26100 FAKE School','folder':{}},{'name':'Accounting','folder':{}}]
            if path.endswith('26100 FAKE School'):return [{'name':'Safety','folder':{}},{'name':'Photos','folder':{}},{'name':'HR','folder':{}}]
            if path.endswith('/Safety'):return [{'name':'SSSP-FPP - 26100.pdf','file':{},'size':100,'id':'FAKE-cloud-id','eTag':'FAKE-version','lastModifiedDateTime':'2026-12-17T08:00:00Z'}]
            self.fail('unexpected source path '+path)
        result=metadata_snapshot(get)
        self.assertTrue(result['complete']);self.assertEqual(result['sourceFiles'],1)
        self.assertIn('/Safety/',result['jobs'][0]['sources'][0]['graphPath'])
        self.assertEqual(result['jobs'][0]['sources'][0]['cloudETag'],'FAKE-version')
        self.assertEqual(len(calls),3)

    def test_audited_generic_tool_policy_is_not_private_personnel_data(self):
        line='- Request goes through the app and you pick your Department: Construction -> construction@, Service -> service@ for approval. No payroll deduction before the signed form.'
        self.assertEqual(field_safe(line),line)
        for forbidden in [line+' Alex Example deduction 50',line+' $50',line+'\nAlex Example payroll deduction 50',line.replace('signed form','Alex Example signed form')]:
            with self.assertRaises(Blocked):field_safe(forbidden)

if __name__=='__main__':unittest.main()
