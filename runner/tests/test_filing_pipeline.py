"""Synthetic source fixtures only; never starts the trusted filing writer."""
from datetime import datetime,timedelta,timezone
import ast
import importlib
import json
from pathlib import Path
import sys
import unittest
import uuid
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import filing_pipeline as filing
import filing_job_adapter as adapter
from policy import Blocked

NOW=datetime(2026,12,17,4,0,tzinfo=timezone.utc)
class FilingTests(unittest.TestCase):
    def setUp(self):
        self.workspace=Path('C:/OmniAgent/runner/_test')/('filing-fixture-'+uuid.uuid4().hex)
        self.root=self.workspace/'fixture-library/Open Construction Projects/Claude outputs'
        (self.root/'gate/procedures').mkdir(parents=True)
        (self.root/filing.PROCEDURE).write_text('Unchanged procedure. mail:///folders/synthetic-mirror-id\nNever move folders or send mail.',encoding='utf-8')
        self.write(filing.STATUS,{'at':NOW.isoformat(),'ok':True,'applied':True,'count':3,'needs_tom':[]})
        self.write(filing.JOURNAL,{'days':{'2026-12-16':[{'job':'lucas-filing','status':'done','at':NOW.isoformat(),'seat':'primary','shift':'evening','note':'filed 3 today'}]}})
        self.bidding=self.root.parent.parent/'Bidding Jobs/Lucas Bidding'
        (self.bidding/'4Q-2026/12-16 Cafe Imili-Lynnwood-GC').mkdir(parents=True)
        self.calls=[]
    def write(self,relative,value):
        p=self.root/relative;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(value),encoding='utf-8')
    def graph(self,path):
        self.calls.append(path)
        self.assertIn('/childFolders?',path);self.assertNotIn('/move',path)
        return {'value':[{'id':'synthetic-job','displayName':'Cafe Imli-Lynwood-GC'},{'id':'parked','displayName':'Follow Up'}]}
    def execute(self,**kwargs):
        return filing.execute(self.root,self.workspace/'run',now=NOW,graph_get=self.graph,selected_get=None,invoke_model=self.reference,**kwargs)
    def reference(self,prompt,model,directory,timeout,schema):
        return {'exitCode':0,'timedOut':False,'toolEvents':0,'model':model},{'stale':True,'backedUp':['Cafe Imli-Lynwood-GC'],'needsTom':[],'summary':"Lucas filing status is stale. Backed up: Cafe Imli-Lynwood-GC.",'complete':True,'blockers':[]}
    def test_fresh_actual_count_quiet_contract_and_baseline(self):
        receipt=self.execute();result=receipt['diff']['candidateSummary']
        self.assertEqual(result['journalReason'],'filed 3 today');self.assertEqual(result['summary'],'');self.assertEqual(result['backed_up'],[])
        self.assertTrue(receipt['diff']['comparison']['match']);self.assertFalse(receipt['enabled']);self.assertEqual(receipt['liveBusinessWrites'],0)
        self.assertEqual(len(self.calls),1);self.assertIn('Lucas-quarter-4Q-2026',receipt['sourceHashes'])
        self.assertTrue(receipt['diff']['qualityAcceptance'])
    def test_stale_inventory_normalizes_actual_spelling_and_no_moves(self):
        self.write(filing.STATUS,{'at':(NOW-timedelta(hours=9)).isoformat(),'ok':True,'applied':True,'count':2,'needs_tom':[]})
        result=self.execute()['diff']['candidateSummary']
        self.assertTrue(result['stale']);self.assertEqual(result['backed_up'],['Cafe Imli-Lynwood-GC']);self.assertIn('backed_up=1',result['journalReason']);self.assertFalse(result['mailOrFolderActionsPerformed'])
        handoff=json.loads((self.workspace/'run/trusted-writer-handoff.json').read_text());self.assertEqual(handoff['status'],'not-submitted');self.assertFalse(handoff['mailWritesAuthorized'])
    def test_exact_eight_hour_boundary_and_future_are_not_fabricated(self):
        status={'at':(NOW-timedelta(hours=8)).isoformat(),'ok':True,'count':1}
        self.assertFalse(filing.state(status,NOW)['stale']);status['at']=(NOW+timedelta(seconds=1)).isoformat();self.assertTrue(filing.state(status,NOW)['stale'])
        status['at']='2026-12-16T19:00:00';self.assertTrue(filing.state(status,NOW)['stale'])
    def test_recent_failed_status_names_actual_failure_not_age_staleness(self):
        status={'at':(NOW-timedelta(hours=2)).isoformat(),'ok':False,'error':'GraphError: Timed out waiting for the shared mail lock'}
        value=filing.candidate({'facts':filing.state(status,NOW),'status':status,'backedUp':[],'blockers':[],'inventoryChecked':True})
        self.assertIn('failed at',value['summary']);self.assertIn('Timed out waiting for the shared mail lock',value['summary']);self.assertNotIn('eight hours',value['summary']);self.assertNotIn("didn't run",value['summary'])
    def test_missing_actual_count_and_invalid_needs_shape_fail(self):
        for status in ({'at':NOW.isoformat(),'ok':True},{'at':NOW.isoformat(),'ok':True,'count':True},{'at':NOW.isoformat(),'ok':True,'count':1,'needs_tom':[{'unknown':1}]}):
            with self.assertRaises(Blocked):filing.state(status,NOW)
    def test_january_uses_Pacific_quarter_and_previous_quarter(self):
        self.assertEqual(filing.quarter_names(datetime(2027,1,1,4,tzinfo=timezone.utc)),['4Q-2026'])
        self.assertEqual(filing.quarter_names(datetime(2027,1,2,4,tzinfo=timezone.utc)),['1Q-2027','4Q-2026'])
    def test_ambiguous_quarter_names_never_choose_one(self):
        matches,ambiguous=filing.backlog([{'id':'fixture','displayName':'Name-GC'}],[{'name':'Name-GC','quarter':'4Q-2026','state':'sent'},{'name':'Name-GC','quarter':'1Q-2027','state':'sent'}])
        self.assertEqual(matches,[]);self.assertEqual(len(ambiguous),1)
    def test_pagination_duplicate_and_missing_value_do_not_claim_empty(self):
        class Source:
            def graph(self,route,why):return {'value':[{'id':'duplicate','displayName':'Name'}],'@odata.nextLink':route+'x'}
        with self.assertRaisesRegex(Blocked,'duplicate'):filing.graph_folders(Source(),'/me/mailFolders/fixture/childFolders')
        class Invalid:
            def graph(self,route,why):return {'error':'fixture'}
        with self.assertRaisesRegex(Blocked,'page_invalid'):filing.graph_folders(Invalid(),'/me/mailFolders/fixture/childFolders')
    def test_graph_failure_keeps_exact_blocker_and_quarter_receipt(self):
        def denied(route):raise Blocked('existing_PC_Graph_GET_unavailable:Graph_HTTP_403')
        result=filing.execute(self.root,self.workspace/'run',now=NOW,graph_get=denied,selected_get=None)
        self.assertFalse(result['diff']['complete']);self.assertIn('existing_PC_Graph_GET_unavailable:Graph_HTTP_403',result['diff']['blockers']);self.assertIn('Lucas-quarter-4Q-2026',result['sourceHashes'])
    def test_latest_Claude_done_in_real_days_shape_not_PC_or_started(self):
        journal={'days':{'2026-12-16':[{'job':'lucas-filing','status':'done','at':'2026-12-17T02:00:00Z','seat':'primary','note':'stale=y, backed_up=1, needs_tom=0'},{'job':'lucas-filing','status':'started','at':'2026-12-17T03:00:00Z','seat':'primary'},{'job':'lucas-filing','status':'done','at':'2026-12-17T03:00:00Z','seat':'pc-codex','note':'not Claude'}]}}
        self.assertEqual(filing.baseline(journal)['baselineNote'],'stale=y, backed_up=1, needs_tom=0')
    def test_unstructured_last_Claude_is_explicit_not_false_match(self):
        result=filing.compare_baseline({'stale':True,'backed_up':['Fixture'],'needs_tom':[],'filedCount':None},{'baselineNote':'Backstop check only. One job backed up.','at':NOW.isoformat(),'seat':'primary'})
        self.assertFalse(result['comparable']);self.assertFalse(result['match']);self.assertEqual(result['reason'],'last_Claude_note_unstructured_no_false_match')
    def test_actual_trusted_writer_pure_normalizer_agrees_without_importing_writer(self):
        path=Path(__file__).resolve().parents[1]/'integration/lucas_normalizer28.py'
        binding=json.loads(path.with_name('lucas-normalizer28-binding.json').read_text(encoding='utf-8'))
        raw=path.read_bytes();sha=__import__('hashlib').sha256
        self.assertIn(sha(raw).hexdigest(),[binding['publicModuleSHA256'],binding['publicModuleCRLFSHA256']])
        tree=ast.parse(raw.decode('utf-8-sig'))
        nodes=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name=='core' or isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id in ('SLIPS','LEADING_DATE') for t in n.targets)]
        self.assertEqual([sha(ast.dump(n,include_attributes=False).encode()).hexdigest() for n in nodes],binding['sourceNodesASTSHA256'])
        namespace={'re':filing.re};exec(compile(ast.Module(body=nodes,type_ignores=[]),str(path),'exec'),namespace)
        for name in ["12-15 Cafe Imili-Lynwood-GC","Lam's TI-Seattle-GC","Lam’s TI-Seattle-GC","12/15/2026 Foo & Bar-Everett-GC"]:
            self.assertEqual(filing.normalized(name),namespace['core'](name))
    def test_no_implicit_live_or_outside_runner_writes(self):
        with self.assertRaises(Blocked):filing.execute(self.root,self.workspace/'run',live=True)
        with self.assertRaises(Blocked):filing.execute(self.root,Path('C:/OmniAgent/raw27-fix/not-permitted-filing-output'),now=NOW)
    def test_import_does_not_start_jobs_or_read_sources(self):
        with patch('subprocess.run',side_effect=AssertionError('import performed subprocess IO')),patch.object(Path,'read_bytes',side_effect=AssertionError('import read source data')):
            importlib.reload(filing)
    def test_fixed_job_adapter_has_only_dry_journal_candidate(self):
        with self.assertRaises(Blocked):adapter.run_job('another-job',self.root,self.workspace/'run')
        receipt=adapter.run_job('lucas-filing-backstop',self.root,self.workspace/'run',now=NOW,graph_get=self.graph,selected_get=None)
        event=json.loads((self.workspace/'run/candidate-journal-event.json').read_text())
        self.assertTrue(event['dryRun']);self.assertFalse(event['publishedToLiveJournal']);self.assertEqual(event['reason'],'filed 3 today');self.assertFalse(receipt['enabled'])
    def test_wrong_current_source_model_reference_does_not_qualify(self):
        self.write(filing.STATUS,{'at':(NOW-timedelta(hours=9)).isoformat(),'ok':False,'applied':True,'needs_tom':[]})
        def wrong(prompt,model,directory,timeout,schema):
            return {'exitCode':0,'timedOut':False,'toolEvents':0},{'stale':True,'backedUp':[],'needsTom':[],'summary':'No backlog.','complete':True,'blockers':[]}
        receipt=filing.execute(self.root,self.workspace/'run',now=NOW,graph_get=self.graph,selected_get=None,invoke_model=wrong)
        self.assertFalse(receipt['diff']['substanceMatch']);self.assertFalse(receipt['diff']['qualityAcceptance'])
    def test_expected_lucas_dispatch_module_uses_qualified_adapter(self):
        import lucas_pipeline
        self.assertIs(lucas_pipeline.execute,filing.execute)

if __name__=='__main__':unittest.main()
