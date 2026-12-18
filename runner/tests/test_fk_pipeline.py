"""FK candidate tests use FAKE data in private runner/_test; no network/auth."""
import copy,json,os,sys,tempfile,unittest
from datetime import datetime,timezone,timedelta
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from fk_pipeline import (execute,field_safe,Blocked,Inputs,genuine_log,job_scan,
                         project_mirror,valid_model_result,compare_substance,collect_mail,
                         log_signature,digest_sources,model_writer,grounded_quote,line_witness,cached_reviews,selected_project_get)
NOW=datetime(2026,12,17,4,20,tzinfo=timezone.utc)
PROJECT='00000000-0000-4000-8000-000000000001'
FIELDPROJECT='00000000-0000-4000-8000-000000000002'
FAKE_LOG='# FAKE Claude DELTA 2026-12-17T03:00:00Z\nAUDIT: PASS\n\nMode: DELTA\n| a | PASS |\n| b | PASS |\n| c | PASS |\n| d | PASS |\n| e | PASS |\n'

class FKTests(unittest.TestCase):
    def setUp(self):
        parent=Path('C:/OmniAgent/runner/_test');parent.mkdir(exist_ok=True,parents=True)
        self.temp=tempfile.TemporaryDirectory(prefix='fk-fixture-',dir=parent)
        self.base=Path(self.temp.name);self.lib=self.base/'source-library';self.co=self.base/'co';self.jobs=self.base/'jobs'
        self.work=self.base/'work';self.target='Jobs/26100 FAKE School - Field Digest.md'
        self.old='# FAKE digest\nExisting scope.\n\n## Updates from email\nFAKE prior commissioning fact.\n\n## Added from Inbox\nFAKE prior access fact.\n'
        for directory in ['_system/runs','Jobs','Company','Inbox']:(self.lib/directory).mkdir(parents=True)
        (self.co/'gate/procedures').mkdir(parents=True)
        (self.jobs/'26100 FAKE School/Project Manual').mkdir(parents=True)
        (self.jobs/'26100 FAKE School/Safety').mkdir()
        (self.jobs/'26100 FAKE School/Project Manual/manual.txt').write_text('FAKE sequence: fan starts after proof, then enable heat.')
        (self.jobs/'26100 FAKE School/Safety/SSSP.txt').write_text('FAKE safety plan: isolate before work.')
        for p in self.jobs.rglob('*.txt'):os.utime(p,(NOW.timestamp()-60,NOW.timestamp()-60))
        self.put(self.target,self.old);os.utime(self.lib/self.target,(NOW.timestamp()-10000,NOW.timestamp()-10000))
        self.put('Company/FAKE Guide - Field Guide.md','# FAKE guide\nExisting guide content.\n')
        self.put('README - Field Knowledge Rules.md','Field safe. No money, credentials or personnel information.')
        self.put('INDEX.md','# FAKE baseline index\n')
        self.put('_system/SYNC-PROCEDURE.md','FAKE full DELTA procedure. Read every changed source and preserve history.')
        # FAKE source-owned builder exercises the real subprocess/argument
        # boundary without requiring private business files on a test machine.
        self.put('_system/build_index.py',
            'from pathlib import Path\nimport sys\n'
            "source='\\n'.join(Path(sys.argv[n]).read_text(encoding='utf-8') for n in (1,2,3,5))\n"
            "Path(sys.argv[4]).write_text('# FAKE generated index\\n'+source,encoding='utf-8')\n")
        self.put('_system/scan-seed.txt','JOB: 26100 FAKE School\n')
        self.put('_system/company.txt','References/FAKE reference.pdf\n')
        self.put('_system/projects-registry.md','| FAKE engineering | '+PROJECT+' | harvested | field-useful |\n| Field Knowledge Sharing | '+FIELDPROJECT+' | skipped | current project |')
        self.put('_system/docs-read.json','{}')
        self.put('_system/sync-log.md','FAKE prior summary\n')
        self.put('_system/runs/2026-12-17 0300 delta.md',FAKE_LOG)
        self.put('_system/changed.json',json.dumps({'asOf':NOW.isoformat(),'newJobs':[],'changed':{'26100 FAKE School':['Project Manual/manual.txt']},'inbox':[]}))
        self.put('_system/mail-hits.json',json.dumps({'at':NOW.isoformat(),'hits':[],'unmatched':[],'skipped_by_rule':{}}))
        (self.co/'gate/procedures/fk-sync.txt').write_text('FAKE immutable DELTA source. Project mirror is owned by the existing PC push.')
        (self.co/'gate/fk-push-status.json').write_text(json.dumps({'at':NOW.isoformat(),'ok':True,'error':None}))
        self.export={'checkedAt':NOW.isoformat(),'listingComplete':True,'projects':[
            {'id':PROJECT,'name':'FAKE engineering','docsComplete':True,'documents':[
                {'id':'FAKE_DOC','name':'FAKE sequence.md','updatedAt':NOW.isoformat(),'content':'FAKE sequence: prove fan before heat.'}]},
            {'id':FIELDPROJECT,'name':'Field Knowledge Sharing','docsComplete':True,'documents':[
                {'id':'FAKE_MIRROR','name':self.target.lower().replace('jobs/','jobs/'),'updatedAt':(NOW-timedelta(hours=4)).isoformat(),'content':self.old}]}]}
        self.write_export()
        self.calls=[]
    def tearDown(self):self.temp.cleanup()
    def put(self,path,text):
        p=self.lib/path;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(text,encoding='utf-8')
    def write_export(self):(self.co/'gate/fk-project-export28.json').write_text(json.dumps(self.export),encoding='utf-8')
    def generate(self,item,context):
        self.calls.append(item['id'])
        target=self.target if item['kind'] in ['job','mail','inbox'] else 'Company/FAKE Guide - Field Guide.md'
        return {'complete':True,'reviewedSourceIds':[x['id'] for x in item['sources']],
            'files':[{'path':target,'content':'FAKE grounded technical update.',
                      'sourceIds':[x['id'] for x in item['sources']],'mode':'append','edits':[]}]}
    def run_candidate(self,**kw):
        return execute(self.co,self.work,library_root=self.lib,jobs_root=self.jobs,now=NOW,
                       generate=self.generate,graph_get=lambda _:self.fail('network not expected'),**kw)
    def test_actual_collection_and_index_candidate_never_mutate_source(self):
        before={str(p.relative_to(self.lib)):p.read_bytes() for p in self.lib.rglob('*') if p.is_file()}
        r=self.run_candidate()
        self.assertEqual(r['reviewedUnits'],2)
        self.assertGreaterEqual(r['candidateFiles'],7)
        self.assertEqual(before,{str(p.relative_to(self.lib)):p.read_bytes() for p in self.lib.rglob('*') if p.is_file()})
        candidate=(self.work/'_test/candidate/Field Knowledge'/self.target).read_text()
        self.assertIn('FAKE prior commissioning fact',candidate);self.assertIn('FAKE prior access fact',candidate)
        index=(self.work/'_test/candidate/Field Knowledge/INDEX.md').read_text()
        self.assertIn('manual.txt',index);self.assertIn('SSSP.txt',index)
        request=json.loads((self.work/'_test/publication-request.json').read_text())
        self.assertTrue(request['trustedPublisherRequired']);self.assertFalse(request['activationAllowed'])
        self.assertTrue(all(m['path'].startswith('Field Information/Field Knowledge/') for m in request['mutations']))
        self.assertFalse(r['normalOutputsWritten']);self.assertFalse(r['diff']['qualityAcceptance'])
    def test_missing_newest_log_blocks_model_not_silent_old_cutoff(self):
        p=self.lib/'_system/runs/2026-12-17 0400 delta.md';p.write_text('not a genuine audit log')
        from unittest.mock import patch
        import fk_pipeline
        original=fk_pipeline.Inputs.text
        def read(owner,relative,required=True):
            if relative.endswith('0400 delta.md'):raise Blocked('unreadable')
            return original(owner,relative,required)
        with patch.object(fk_pipeline.Inputs,'text',read):r=self.run_candidate()
        self.assertIn('FK_newer_genuine_log_unreadable_cutoff_not_certified',r['blockers'])
        self.assertFalse(self.calls);self.assertEqual(r['candidateAudit'],'FLAG')
    def test_missing_and_stale_mirror_never_gets_live_pass(self):
        self.export['checkedAt']=(NOW-timedelta(days=2)).isoformat();self.export['listingComplete']=False;self.write_export()
        r=self.run_candidate();self.assertIn('complete_project_listing_missing',r['blockers'])
        self.assertIn('project_export_stale_since_last_run',r['blockers'])
        self.assertEqual(self.calls,['job:26100']);self.assertFalse(r['publicationReadyForMainReview'])
    def test_job_scan_missing_digest_and_field_kpi_only(self):
        (self.lib/self.target).unlink()
        kpi=self.jobs/'26100 FAKE School/KPI Reports';kpi.mkdir()
        (kpi/'Office Copy.txt').write_text('not a field source');(kpi/'Field Copy.txt').write_text('FAKE labor hours 4')
        inputs=Inputs(self.lib if False else self.co,self.lib,self.work)
        result=job_scan(inputs,self.jobs,NOW-timedelta(hours=2),NOW)
        self.assertEqual(len(result['work']),1)
        names=[Path(s['path']).name for s in result['work'][0]['sources']]
        self.assertIn('Field Copy.txt',names);self.assertNotIn('Office Copy.txt',names)

    def test_today_authoritative_worklist_and_later_delta_use_same_audit_staleness(self):
        self.put('_system/changed.json',json.dumps({'asOf':NOW.isoformat(),'newJobs':[],'changed':{},'inbox':[]}))
        cutoff=NOW-timedelta(seconds=20);inputs=Inputs(self.co,self.lib,self.work)
        result=job_scan(inputs,self.jobs,cutoff,NOW)
        self.assertTrue(result['jobs'][0]['rawTimestampStale'])
        self.assertFalse(result['jobs'][0]['stale']);self.assertEqual(result['work'],[])
        p=self.jobs/'26100 FAKE School/Project Manual/manual.txt';os.utime(p,(NOW.timestamp(),NOW.timestamp()))
        result=job_scan(inputs,self.jobs,cutoff,NOW)
        self.assertTrue(result['jobs'][0]['stale']);self.assertEqual(len(result['work']),1)
    def test_forbidden_source_tree_is_not_read(self):
        p=self.jobs/'26100 FAKE School/Quotes';p.mkdir();(p/'private.txt').write_text('not for field')
        inputs=Inputs(self.co,self.lib,self.work);r=job_scan(inputs,self.jobs,NOW-timedelta(days=1),NOW)
        self.assertFalse(any('Quotes' in s['relative'] for j in r['jobs'] for s in j['sources']))
    def test_money_secret_uuid_and_personnel_are_rejected(self):
        for text in ['$10','USD 10','password=FAKE_VALUE','Bearer FAKE_VALUE',PROJECT,'employee review']:
            with self.subTest(text=text),self.assertRaises(Blocked):field_safe(text)
        self.assertEqual(field_safe('4 labor hours, 25% efficiency'), '4 labor hours, 25% efficiency')
    def test_model_cannot_change_system_or_escape_target(self):
        inputs=Inputs(self.co,self.lib,self.work);item={'kind':'job','target':self.target,'sources':[{'id':'s','text':'FAKE'}]}
        for path in ['../outside.md','_system/docs-read.json','Company/other.md']:
            value={'complete':True,'reviewedSourceIds':['s'],'files':[{'path':path,'content':'FAKE','sourceIds':['s']}]}
            with self.subTest(path=path),self.assertRaises(Blocked):valid_model_result(item,value,inputs,{})
    def test_every_source_must_be_reviewed(self):
        inputs=Inputs(self.co,self.lib,self.work);item={'kind':'job','target':self.target,'sources':[{'id':'s1'},{'id':'s2'}]}
        with self.assertRaises(Blocked):valid_model_result(item,{'complete':True,'reviewedSourceIds':['s1'],'files':[]},inputs,{})

    def test_delta_cannot_summarize_away_existing_digest(self):
        inputs=Inputs(self.co,self.lib,self.work)
        item={'kind':'job','delta':True,'target':self.target,'sources':[{'id':'s1'}]}
        value={'complete':True,'reviewedSourceIds':['s1'],'files':[{'path':self.target,'content':'FAKE short summary','sourceIds':['s1'],'mode':'replace'}]}
        with self.assertRaises(Blocked):valid_model_result(item,value,inputs,{})
        value['files'][0].update(mode='patch',content='',edits=[{'before':'Existing scope.','after':'FAKE corrected scope.','sourceIds':['s1']}])
        result=valid_model_result(item,value,inputs,{})[self.target]
        self.assertIn('FAKE corrected scope.',result);self.assertIn('FAKE prior commissioning fact.',result)
        self.assertIn('FAKE prior access fact.',result)
        value['files'][0]['edits'][0]['before']='missing old text'
        with self.assertRaises(Blocked):valid_model_result(item,value,inputs,{})
    def test_fresh_mail_hits_fetch_complete_body_only_get(self):
        self.put('_system/mail-hits.json',json.dumps({'at':NOW.isoformat(),'hits':[{'id':'FAKE_MAIL','receivedDateTime':NOW.isoformat()}],'unmatched':[]}))
        calls=[]
        def provider(path):
            calls.append(path);return {'body':{'content':'FAKE full controls update'},'subject':'FAKE controls'}
        inputs=Inputs(self.co,self.lib,self.work);r=collect_mail(inputs,NOW-timedelta(hours=2),NOW,[{'job':'26100'}],provider)
        self.assertEqual(r['records'][0]['text'],'FAKE full controls update');self.assertEqual(len(calls),1)
        self.assertTrue(calls[0].startswith('/me/messages/'))

    def test_installed_prefilter_date_field_prevents_old_message_reprocessing(self):
        self.put('_system/mail-hits.json',json.dumps({'at':NOW.isoformat(),'hits':[
            {'id':'FAKE_OLD','date':(NOW-timedelta(hours=4)).isoformat(),'preview':'FAKE technical sequence'}],'unmatched':[]}))
        inputs=Inputs(self.co,self.lib,self.work)
        result=collect_mail(inputs,NOW-timedelta(hours=2),NOW,[{'job':'26100'}],lambda _:self.fail('old body must not be fetched'))
        self.assertEqual(result['records'],[])
    def test_status_older_than_ten_hours_flags(self):
        (self.co/'gate/fk-push-status.json').write_text(json.dumps({'ok':True,'at':(NOW-timedelta(hours=11)).isoformat()}))
        r=self.run_candidate();self.assertIn('FK_PC_push_audit:PC_push_failed_or_stale',r['blockers'])
    def test_audit_only_comparison_does_not_certify_substance(self):
        d=compare_substance(FAKE_LOG,FAKE_LOG)
        self.assertFalse(d['qualityAcceptance']);self.assertIn('technical_output_reference_not_supplied',d['differences'])
        d=compare_substance(FAKE_LOG,FAKE_LOG,{'Jobs/FAKE.md':'FAKE old'},{'Jobs/FAKE.md':'FAKE changed'})
        self.assertFalse(d['substanceMatch'])
        self.assertFalse(compare_substance(FAKE_LOG,FAKE_LOG,{}, {})['qualityAcceptance'])
    def test_snapshot_manifest_requires_all_doc_bodies(self):
        self.export['projects'][0]['documents'][0].pop('content');self.write_export()
        r=self.run_candidate();self.assertIn('project_full_body_unavailable',r['blockers'])
        self.assertEqual(self.calls,['job:26100']);self.assertEqual(r['candidateAudit'],'FLAG')

    def test_existing_full_history_complete_project_loop_receipt_is_usable(self):
        (self.co/'gate/fk-project-export28.json').unlink()
        folder=self.co/'boards/cc/chat-history27';folder.mkdir(parents=True)
        docs={}
        for project in self.export['projects']:
            for doc in project['documents']:
                name=doc['id'];path='boards/cc/chat-history27/'+name+'.json'
                (self.co/path).write_text(json.dumps({'raw':{'content':doc['content'],'created_at':doc['updatedAt']}}))
                docs[name]={'seat':'tcm@omnimechusa.com','sourceLink':'https://claude.ai/project/'+project['id'],
                    'project':project['name'],'title':doc['name'],'path':path}
        index={'writer':'Existing PC Parking Ingest / full_history27.py','states':{'tcm@omnimechusa.com':{
            'complete':True,'projectDocsComplete':True,'checkedAt':NOW.isoformat()}},'documents':docs}
        (folder/'index.json').write_text(json.dumps(index))
        r=self.run_candidate()
        self.assertTrue(r['projectEnumeration']['completeDocumentEnumeration'])
        self.assertFalse(r['projectEnumeration']['zeroDocumentProjectIdentityListRetained'])
        self.assertEqual(r['reviewedUnits'],2)

    def test_actual_claude_descriptive_audit_table_is_parsed(self):
        text='# FAKE DELTA\nAUDIT: FLAG\n| a. Jobs vs digests | PASS (carried) | Detail |\n| b. Project docs | FLAG | Detail |\n'
        self.assertEqual(log_signature(text)['checks'],{'a':'PASS','b':'FLAG'})

    def test_project_version_backlog_before_newest_run_is_not_hidden(self):
        doc=self.export['projects'][0]['documents'][0]
        doc['updatedAt']=(NOW-timedelta(days=1)).isoformat();self.write_export()
        self.put('_system/docs-read.json',json.dumps({PROJECT:{doc['name']:(NOW-timedelta(days=2)).isoformat()}}))
        result=self.run_candidate()
        self.assertEqual(result['projectDocsNeedingReview'],1);self.assertEqual(result['projectDocsReviewed'],1)
        self.assertEqual(result['reviewedUnits'],2)

    def test_every_changed_document_is_a_complete_resumable_unit_without_cap(self):
        self.export['projects'][0]['documents'].append({'id':'FAKE_DOC_2','name':'FAKE second sequence.md',
            'updatedAt':NOW.isoformat(),'content':'FAKE second full sequence: verify isolation.'})
        self.write_export();result=self.run_candidate()
        self.assertEqual(result['projectDocsNeedingReview'],2);self.assertEqual(result['projectDocsReviewed'],2)
        self.assertEqual(result['reviewedUnits'],3)
        state=json.loads((self.work/'_test/candidate/Field Knowledge/_system/docs-read.json').read_text())
        self.assertEqual(len(state[PROJECT]),2)

    def test_LDS_quartered_controls_package_explicit_active_filenames_all_nine(self):
        package=self.jobs.parent/'Bidding Jobs/Tom Bidding/4Q-2026/12-1-26 LDS Church/Controls Manuals'
        package.mkdir(parents=True)
        for name in ['Installer','Programming','CM Guide','Form D','Form P','Form Q','Form R','Form S','Form U']:
            path=package/('26100 '+name+'.txt');path.write_text('FAKE full field sequence');os.utime(path,(NOW.timestamp()-20,NOW.timestamp()-20))
        (package/'26199 inactive.txt').write_text('FAKE inactive field document')
        (package/'unnumbered.txt').write_text('FAKE ambiguous field document')
        (package/'26100 credentials.txt').write_text('FAKE excluded private document')
        self.put('_system/changed.json',json.dumps({'asOf':NOW.isoformat(),'newJobs':[],'changed':{},'inbox':[]}))
        inputs=Inputs(self.co,self.lib,self.work)
        scan=job_scan(inputs,self.jobs,NOW-timedelta(hours=2),NOW)
        supplemental=[row for row in scan['jobs'][0]['sources'] if row.get('graphPath','').startswith('Bidding Jobs/')]
        self.assertEqual(len(supplemental),9);self.assertEqual(len(scan['work']),1)
        graph=supplemental[0]['graphPath']
        self.assertEqual(selected_project_get(graph,allowed_paths={graph},active_jobs={'26100'},transport=lambda p:b'FAKE field bytes'),b'FAKE field bytes')
        with self.assertRaises(Blocked):selected_project_get(graph,allowed_paths={graph},active_jobs={'26199'},transport=lambda p:b'FAKE')
        self.assertTrue(all(row in digest_sources(scan['work'][0],self.lib) for row in supplemental))

    def test_delta_reads_changed_full_manual_and_newest_kpi_only(self):
        inputs=Inputs(self.co,self.lib,self.work)
        folder=self.jobs/'26100 FAKE School'
        for name in ['Drawings','KPI Reports']:(folder/name).mkdir()
        (folder/'Drawings/plan.pdf').write_bytes(b'FAKE unused drawing')
        for name,mtime in [('old Field Copy.txt',NOW.timestamp()-200),('new Field Copy.txt',NOW.timestamp()-50)]:
            p=folder/'KPI Reports'/name;p.write_text('FAKE field hours');os.utime(p,(mtime,mtime))
        result=job_scan(inputs,self.jobs,NOW-timedelta(hours=2),NOW)
        paths=[Path(r['path']).name for r in digest_sources(result['work'][0],self.lib)]
        self.assertIn('manual.txt',paths);self.assertIn('SSSP.txt',paths)
        self.assertIn('new Field Copy.txt',paths);self.assertNotIn('old Field Copy.txt',paths)
        self.assertNotIn('plan.pdf',paths)

    def test_partial_manual_read_cannot_rebuild_a_job(self):
        def extract(path):
            if Path(path).name=='SSSP.txt':raise Blocked('FAKE_unreadable_safety')
            return Path(path).read_text()
        r=self.run_candidate(extract=extract)
        self.assertNotIn('job:26100',self.calls)
        self.assertIn('FK_job_delta_sources_incomplete:26100',r['blockers'])
        self.assertFalse((self.work/'_test/candidate/Field Knowledge'/self.target).exists())

    def test_model_requires_grounded_quote_for_every_chunk_before_compose(self):
        from unittest.mock import patch
        item={'id':'FAKE','kind':'job','target':self.target,'sources':[{'id':'s1','text':'FAKE full technical source'}]}
        def invoke(*args,**kw):
            return {'exitCode':0,'toolEvents':0},{'reviewedId':'s1#1','facts':[{'quote':'invented','fact':'fake'}]}
        with patch('model.invoke',invoke),self.assertRaises(Blocked):model_writer(item,{},self.work/'model')

    def test_quote_layout_normalization_never_changes_numbers_or_words(self):
        self.assertEqual(grounded_quote('FAKE setpoint 25 degrees','FAKE\n  setpoint 25\tdegrees'),'FAKE\n  setpoint 25\tdegrees')
        for quote in ['FAKE setpoint 26 degrees','FAKE target 25 degrees','FAKE ... 25 degrees']:
            with self.assertRaises(Blocked):grounded_quote(quote,'FAKE setpoint 25 degrees')

    def test_all_full_source_chunks_reviewed_by_at_most_two_readers(self):
        from unittest.mock import patch
        import threading,time
        item={'id':'FAKE','kind':'job','target':self.target,'sources':[
            {'id':'s1','text':'FAKE technical sequence. '*7000},
            {'id':'s2','text':'FAKE full safety sequence. '*7000}]}
        counter={'active':0,'max':0,'chunks':0};lock=threading.Lock()
        def invoke(prompt,model,directory,**kwargs):
            payload=json.loads(prompt.split('\n',1)[1])
            if 'extract' not in directory.parts:
                return {'exitCode':0,'toolEvents':0},{'complete':True,'reviewedSourceIds':payload['allOriginalSourceIds'],'files':[]}
            with lock:
                counter['active']+=1;counter['max']=max(counter['max'],counter['active']);counter['chunks']+=1
            time.sleep(.01)
            with lock:counter['active']-=1
            return {'exitCode':0,'toolEvents':0},{'reviewedId':payload['id'],'facts':[{'evidence':[{'firstLine':1,'lastLine':1}],'fact':'FAKE grounded sequence.'}]}
        with patch('model.invoke',invoke):result=model_writer(item,{},self.work/'model')
        self.assertEqual(counter['max'],2);self.assertEqual(counter['chunks'],6)
        self.assertTrue(result['complete'])
        self.assertEqual(len(json.loads((self.work/'model/grounded-facts.private.json').read_text())),6)

    def test_forbidden_facts_are_filtered_after_full_review_before_composition(self):
        from unittest.mock import patch
        item={'id':'FAKE','kind':'project','sources':[{'id':'s1','text':'FAKE full technical and personnel source.'}]}
        def invoke(prompt,model,directory,**kwargs):
            payload=json.loads(prompt.split('\n',1)[1])
            if 'extract' not in directory.parts:
                self.assertEqual(len(payload['facts']),1)
                self.assertNotIn('quotes',payload['facts'][0])
                self.assertNotIn('currentCandidates',payload['context'])
                return {'exitCode':0,'toolEvents':0},{'complete':True,'reviewedSourceIds':['S1'],'files':[]}
            self.assertEqual(kwargs['schema']['properties']['reviewedId']['enum'],[payload['id']])
            return {'exitCode':0,'toolEvents':0},{'reviewedId':payload['id'],'facts':[
                {'fact':'FAKE fan proof sequence','evidence':[{'firstLine':1,'lastLine':1}]},
                {'fact':'FAKE salary information','evidence':[{'firstLine':1,'lastLine':1}]}]}
        with patch('model.invoke',invoke):value=model_writer(item,{'currentCandidates':{'unrelated':'FAKE excluded payroll paragraph'}},self.work/'model')
        self.assertTrue(value['complete'])
        policy=json.loads((self.work/'model/field-policy-filter.private.json').read_text())
        self.assertEqual(policy['filteredFactCounts'],{'FK_field_safe_personnel':1})

    def test_line_evidence_preserves_exact_pdf_text_and_rejects_invented_ranges(self):
        lines=['FAKE table header\n','   FAN-A       25%\n','\n']
        self.assertEqual(line_witness([{'firstLine':1,'lastLine':2}],lines),['FAKE table header\n   FAN-A       25%\n'])
        for first,last in [(0,1),(1,4),(2,1),(True,2),(3,3)]:
            with self.assertRaises(Blocked):line_witness([{'firstLine':first,'lastLine':last}],lines)

    def test_review_reuse_requires_identical_full_source_and_no_tool_events(self):
        from storage import digest
        cache=self.base/'prior-cache';stage=cache/'model/0/extract/0/0';stage.mkdir(parents=True)
        text='FAKE exact full source\n'
        (cache/'fk-receipt.json').write_text(json.dumps({'sourceHashes':{'s1':{'extractedTextSha256':digest(text.encode())}}}))
        runtime={'exitCode':0,'toolEvents':0,'model':'FAKE-model','timedOut':False}
        (stage/'runtime.json').write_text(json.dumps(runtime))
        value={'reviewedId':'s1#1','facts':[{'fact':'FAKE supported fact','evidence':[{'firstLine':1,'lastLine':1}]}]}
        (stage/'stdout.jsonl').write_text(json.dumps({'type':'item.completed','item':{'type':'agent_message','text':json.dumps(value)}})+'\n')
        sources=[{'id':'s1','text':text}];chunks=[{'id':'s1#1','sourceId':'s1','text':text}]
        self.assertIn('s1#1',cached_reviews(cache,sources,chunks,'FAKE-model'))
        later=self.base/'later-cache';(later/'model/0').mkdir(parents=True)
        (later/'fk-receipt.json').write_bytes((cache/'fk-receipt.json').read_bytes())
        (later/'model/0/review-cache.private.json').write_text(json.dumps({'workspace':str(cache)}))
        self.assertIn('s1#1',cached_reviews(later,sources,chunks,'FAKE-model'))
        (cache/'model/0/review-cache.private.json').write_text(json.dumps({'workspace':str(later)}))
        self.assertIn('s1#1',cached_reviews(later,sources,chunks,'FAKE-model'))
        self.assertFalse(cached_reviews(cache,[{'id':'s1','text':text+'changed'}],chunks,'FAKE-model'))
        runtime['toolEvents']=1;(stage/'runtime.json').write_text(json.dumps(runtime))
        self.assertFalse(cached_reviews(cache,sources,chunks,'FAKE-model'))

    def test_section_version_patch_retains_structure_and_all_other_history(self):
        from fk_pipeline import apply_exact_edits
        old='# FAKE digest\n## Manual Rev 11\nFAKE obsolete scope.\n## Other scope\nFAKE untouched fact.\n'
        edit={'before':'## Manual Rev 11\nFAKE obsolete scope.','after':'## Manual Rev 12\nFAKE current scope.','sourceIds':['s1']}
        changed=apply_exact_edits(old,[edit],{'s1'})
        self.assertIn('## Manual Rev 12',changed);self.assertIn('FAKE untouched fact.',changed)
        edit['after']='FAKE summary that removes a section.'
        with self.assertRaises(Blocked):apply_exact_edits(old,[edit],{'s1'})

    def test_actual_entrypoint_defaults_to_the_installed_get_broker(self):
        import inspect
        from fk_source28 import existing_fk_get
        self.assertIs(inspect.signature(execute).parameters['graph_get'].default,existing_fk_get)

    def test_FK_normal_helper_uses_base_PC_interpreter_and_forbids_writes(self):
        from unittest.mock import patch
        from types import SimpleNamespace
        from fk_source28 import existing_fk_get
        import sys
        def run(command,**kwargs):
            self.assertEqual(Path(command[0]),Path(sys.base_prefix)/'python.exe')
            self.assertTrue(command[2].endswith('graph_worker.py'))
            return SimpleNamespace(returncode=0,stdout=b'{"value":[]}',stderr=b'')
        with patch('fk_source28.subprocess.run',run):
            self.assertEqual(existing_fk_get('/me/messages?$top=1'),{'value':[]})
            with self.assertRaises(Blocked):existing_fk_get('/me/sendMail')

    def test_line_patches_use_original_coordinates_and_reject_overlap(self):
        from fk_pipeline import apply_exact_edits
        old='# FAKE digest\nSame label.\nSame label.\nUntouched technical fact.\n'
        edits=[{'firstLine':2,'lastLine':2,'after':'FAKE first corrected fact.','sourceIds':['s1']},
               {'firstLine':3,'lastLine':3,'after':'FAKE second corrected fact.','sourceIds':['s1']}]
        changed=apply_exact_edits(old,edits,{'s1'})
        self.assertEqual(changed,'# FAKE digest\nFAKE first corrected fact.\nFAKE second corrected fact.\nUntouched technical fact.\n')
        edits[0]['lastLine']=3
        with self.assertRaises(Blocked):apply_exact_edits(old,edits,{'s1'})
        edits[0]['firstLine']=99;edits[0]['lastLine']=99
        with self.assertRaises(Blocked):apply_exact_edits(old,edits,{'s1'})

    def test_selected_source_get_is_fixed_root_exact_allowlist_and_active_job_only(self):
        path='Open Construction Projects/26100 FAKE School/Project Manual/manual.pdf';calls=[]
        def transport(value):calls.append(value);return b'FAKE PDF bytes'
        self.assertEqual(selected_project_get(path,allowed_paths={path},active_jobs={'26100'},transport=transport),b'FAKE PDF bytes')
        self.assertEqual(calls,[path])
        bidding='Bidding Jobs/FAKE Quarter/26100 FAKE School/Project Manual/manual.pdf'
        self.assertEqual(selected_project_get(bidding,allowed_paths={bidding},active_jobs={'26100'},transport=transport),b'FAKE PDF bytes')
        for bad in ['Open Construction Projects/26101 OTHER/Project Manual/manual.pdf',
                    'Open Construction Projects/26100 FAKE School/../private.pdf',
                    'Open Construction Projects/26100 FAKE School/Quotes/private.pdf',
                    'https://example.invalid/private.pdf','Field Information/Field Knowledge/HR/private.pdf']:
            with self.assertRaises(Blocked):selected_project_get(bad,allowed_paths={bad},active_jobs={'26100'},transport=transport)
        self.assertEqual(calls,[path,bidding])

    def test_unreadable_local_manual_uses_typed_host_get_and_keeps_source_unchanged(self):
        from unittest.mock import patch
        from storage import digest
        original=self.jobs/'26100 FAKE School/Project Manual/manual.txt';before=original.read_bytes();calls=[]
        def extract(path):
            if Path(path)==original:raise OSError('FAKE local unreadable')
            return Path(path).read_text()
        def get(path,**kwargs):
            calls.append(path)
            self.assertIn(path,kwargs['allowed_paths']);self.assertEqual(kwargs['active_jobs'],{'26100'})
            return b'FAKE full selected-drive manual'
        with patch('fk_pipeline.selected_project_get',get):r=self.run_candidate(extract=extract)
        self.assertEqual(len(calls),1);self.assertEqual(original.read_bytes(),before)
        remote=[x for x in r['sourceHashes'].values() if x.get('origin')=='selected-drive-host-GET']
        self.assertEqual(remote[0]['sha256'],digest(b'FAKE full selected-drive manual'))
        self.assertIn('job:26100',self.calls)

    def test_pdf_extractor_explicitly_requests_utf8(self):
        from unittest.mock import patch
        from types import SimpleNamespace
        from fk_pipeline import extract_document
        def run(args,**kw):
            self.assertEqual(args[1:4],['-layout','-enc','UTF-8'])
            return SimpleNamespace(returncode=0,stdout='FAKE 25° and · sequence'.encode('utf-8'))
        with patch('fk_pipeline.shutil.which',return_value='FAKE-pdftotext'),patch('fk_pipeline.subprocess.run',run):
            self.assertIn('25°',extract_document('FAKE.pdf'))

    def test_private_substance_diff_compares_actual_candidate_to_prior_bytes(self):
        r=self.run_candidate()
        diff=json.loads((self.work/'_test/substance-comparison.private.json').read_text())
        row=next(x for x in diff if x['path']==self.target)
        self.assertTrue(row['changed']);self.assertGreater(row['addedLines'],0)
        self.assertFalse(r['technicalComparison']['independentReplay'])
        self.assertIn('+FAKE grounded technical update.',(self.work/'_test/substance-diff.private.patch').read_text())
        self.assertIn('FAKE prior commissioning fact',(self.work/'_test/candidate/Field Knowledge'/self.target).read_text())

if __name__=='__main__':unittest.main()
