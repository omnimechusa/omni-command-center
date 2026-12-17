"""Isolated synthetic files only. No real archive/evidence move or credential/job run."""
import csv,hashlib,importlib.util,json,os,stat,sys,types,unittest,uuid,subprocess,time
from pathlib import Path
from unittest.mock import patch
HERE=Path(__file__).resolve().parent;sys.path.insert(0,str(HERE.parent/'pc27'));sys.path.insert(0,str(HERE))
import local_sources27 as logical
import full_history27 as history
import addonb_relocation as relocation

class AddonBTests(unittest.TestCase):
    def test_report_mention_keeps_proof_but_does_not_reclassify_confirmed_raw(self):
        for relative in logical.CHAT,logical.TEXTS:
            path=self.co/relative
            self.assertFalse(relocation.newly_protected_evidence({'source':str(path),'logicalSource':relative},{os.path.normcase(str(path.absolute()))}))
        relative='cc-fixes-1204/shots-28/addon-ci/r28/requested.png';path=self.co/relative
        self.assertTrue(relocation.newly_protected_evidence({'source':str(path),'logicalSource':relative},{os.path.normcase(str(path.absolute()))}))
    def test_archive_writer_waits_for_actual_cross_process_migration_lock(self):
        marker=self.base/'writer-started.txt'
        program="import sys;from pathlib import Path;sys.path.insert(0,sys.argv[1]);from local_sources27 import archive_writer\n@archive_writer\ndef run(root):Path(sys.argv[3]).write_text('done');return 37\nraise SystemExit(run(Path(sys.argv[2])))"
        with logical.migration_lock(self.co):
            child=subprocess.Popen([sys.executable,'-c',program,str(HERE.parent/'pc27'),str(self.co),str(marker)])
            time.sleep(.5)
            self.assertIsNone(child.poll());self.assertFalse(marker.exists())
        self.assertEqual(child.wait(timeout=10),37);self.assertEqual(marker.read_text(),'done')
        @logical.archive_writer
        def failure(root):raise RuntimeError('original failure')
        with self.assertRaisesRegex(RuntimeError,'original failure'):failure(self.co)
        with logical.migration_lock(self.co):pass
    def setUp(self):
        self.base=Path('C:/OmniAgent/addonb-tests')/uuid.uuid4().hex;self.co=self.base/'CO';self.local=self.base/'local';self.co.mkdir(parents=True)
    def put(self,relative,value=b'fixture'):
        p=self.co/relative;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(value);return p
    def fixture_plan(self,evidence=True):
        self.put('boards/cc/chat-history27/index.json',b'{"chats":{}}');self.put('boards/cc/chat-history27/doc-fixture.json',b'{"raw":{"content":"fixture"}}');self.put('assistant/texts-all27.json',b'{"messages":[],"complete":true}')
        self.put('boards/cc/chats.json',b'{"chats":["published"]}');self.put('assistant/texts-new.json',b'{"messages":[]}');self.put('assistant/notes-new27.json',b'{"notes":[]}')
        files=[]
        if evidence:files.append(self.put('cc-fixes-1204/shots-28/addon-ci/r28/browser28-private.json',b'{"dom":"private fixture"}'))
        ledger=self.base/'ledger.csv'
        with ledger.open('w',newline='',encoding='utf-8') as f:
            writer=csv.DictWriter(f,fieldnames=['path','logicalBytes']);writer.writeheader()
            for p in files:writer.writerow({'path':str(p),'logicalBytes':p.stat().st_size})
        return relocation.make_plan(self.co,ledger,[],local=self.local)
    def test_logical_reads_fallback_but_writes_always_local(self):
        relative='boards/cc/chat-history27/index.json';legacy=self.put(relative,b'legacy');target=logical.write_path(self.co,relative)
        self.assertNotEqual(target,legacy);self.assertEqual(logical.read_path(self.co,relative),legacy);self.assertEqual(logical.read_path(self.co,relative,migration_fallback=False),target)
        target.parent.mkdir(parents=True);target.write_bytes(b'local');self.assertEqual(logical.read_path(self.co,relative),target);self.assertEqual(legacy.read_bytes(),b'legacy')
    def test_published_paths_and_production_local_mapping_are_exact(self):
        for relative in ['boards/cc/chats.json','boards/cc/chatmeta.json','assistant/texts-new.json','assistant/notes-new27.json']:
            self.assertEqual(logical.write_path(self.co,relative),self.co/relative)
        self.assertEqual(logical.write_path(logical.normal_root(),logical.CHAT),Path('C:/OmniAgent/local/chat-history27'))
        self.assertEqual(logical.write_path(logical.normal_root(),logical.TEXTS),Path('C:/OmniAgent/local/iphone/texts-all27.json'))
        alias=Path.home()/'OneDrive - Omni Mechanical Inc/Documents - OmniMech/Open Construction Projects/Claude outputs'
        self.assertEqual(logical.write_path(alias,logical.CHAT),Path('C:/OmniAgent/local/chat-history27'))
    def test_local_read_error_does_not_mask_as_legacy_version(self):
        relative='assistant/texts-all27.json';self.put(relative,b'legacy');target=logical.write_path(self.co,relative);native=Path.stat
        def stats(path,*args,**kwargs):
            if path==target:raise OSError(22,'synthetic local hydration/read failure')
            return native(path,*args,**kwargs)
        with patch.object(Path,'stat',stats):
            with self.assertRaises(OSError):logical.read_path(self.co,relative)
    def test_logical_traversal_and_fragment_paths_are_rejected(self):
        for path in ['../secret','boards/cc/chat-history27/../../secret','C:/outside','assistant/texts-all27.json#record','boards\\cc\\chat-history27\\x']:
            with self.assertRaises(ValueError):logical.write_path(self.co,path)
    def test_full_history_real_writer_uses_local_index_and_legacy_cached_bodies(self):
        chats={};stamp='synthetic-update'
        for email in ['tcm@omnimechusa.com','engineering@omnimechusa.com']:
            key=hashlib.sha256((email+'|fixture-chat').encode()).hexdigest();self.put(logical.CHAT+'/'+key+'.json',b'{"payload":{"messages":[]}}');chats[key]={'seat':email,'id':'fixture-chat','updatedAt':stamp,'path':logical.CHAT+'/'+key+'.json'}
        legacy=self.put(logical.CHAT+'/index.json',json.dumps({'chats':chats,'documents':{}}).encode());before=legacy.read_bytes();published=self.put('boards/cc/chats.json',b'{"unchanged":true}')
        class Session:
            cookies=types.SimpleNamespace(set=lambda *a,**k:None)
            def __enter__(self):return self
            def __exit__(self,*args):pass
            def get(self,url,**kwargs):
                if url.endswith('/chat_conversations'):value=[{'uuid':'fixture-chat','updated_at':stamp,'name':'Synthetic fixture'}]
                elif url.endswith('/projects'):value=[]
                else:raise AssertionError('Cache miss attempted network body retrieval')
                return types.SimpleNamespace(status_code=200,json=lambda:value)
        with patch.dict(sys.modules,{'requests':types.SimpleNamespace(Session=Session)}),patch.object(history,'credential',return_value={'sessionKey':'synthetic-only','organization':'synthetic-only'}):result=history.run(self.co)
        local=logical.write_path(self.co,logical.CHAT+'/index.json');self.assertTrue(local.is_file());self.assertEqual(legacy.read_bytes(),before);self.assertEqual(published.read_bytes(),b'{"unchanged":true}');self.assertTrue(result['complete'])
        saved=json.loads(local.read_text());self.assertEqual(saved['chats'],chats);self.assertTrue(all(row['cached']==1 for row in result['seats'].values()))
    def test_plan_has_no_source_reads_moves_or_hydration(self):
        plan=self.fixture_plan();self.assertFalse(plan['sourceDataMovedCopiedOrDeleted']);self.assertFalse(self.local.exists());self.assertTrue((self.co/logical.CHAT).exists())
        self.assertTrue(all(member['sha256'] is None for entry in plan['entries'] for member in entry['snapshot']['members']))
    def test_no_execution_without_main_handoff_and_quiescence(self):
        plan=self.fixture_plan()
        with self.assertRaises(PermissionError):relocation.execute(plan,self.base/'receipt.json',main_coo_handoff='',writer_quiescence_confirmed=True)
        self.assertFalse((self.base/'receipt.json').exists());self.assertTrue((self.co/logical.CHAT).is_dir())
    def test_synthetic_literal_moves_hash_and_keep_published_shapes(self):
        plan=self.fixture_plan();published=(self.co/'boards/cc/chats.json').read_bytes()
        result=relocation.execute(plan,self.base/'receipt.json',main_coo_handoff='SYNTHETIC_TEST_ONLY',writer_quiescence_confirmed=True)
        self.assertEqual(result['state'],'COMPLETE');self.assertFalse((self.co/logical.CHAT).exists());self.assertEqual((self.local/'chat-history27/index.json').read_bytes(),b'{"chats":{}}');self.assertEqual((self.co/'boards/cc/chats.json').read_bytes(),published)
        self.assertTrue(all(row['sha256'] for entry in result['completed'] for row in entry['members']))
    def test_existing_destination_refuses_no_overwrite_or_merge(self):
        plan=self.fixture_plan();destination=self.local/'chat-history27';destination.mkdir(parents=True);(destination/'existing').write_bytes(b'keep')
        with self.assertRaises(FileExistsError):relocation.execute(plan,self.base/'receipt.json',main_coo_handoff='SYNTHETIC_TEST_ONLY',writer_quiescence_confirmed=True)
        self.assertEqual((destination/'existing').read_bytes(),b'keep');self.assertTrue((self.co/logical.CHAT).exists())
    def test_partial_failure_stops_without_rollback_or_next_move(self):
        plan=self.fixture_plan();calls=[]
        def mover(source,target):
            calls.append(str(source))
            if len(calls)==2:raise OSError('synthetic second-move failure')
            relocation.literal_move(source,target)
        receipt=self.base/'receipt.json'
        with self.assertRaises(OSError):relocation.execute(plan,receipt,main_coo_handoff='SYNTHETIC_TEST_ONLY',writer_quiescence_confirmed=True,mover=mover)
        value=json.loads(receipt.read_text());self.assertEqual(len(calls),2);self.assertEqual(len(value['completed']),1);self.assertEqual(value['state'],'STOPPED_FIRST_FAILURE');self.assertFalse(value['automaticRollback']);self.assertTrue((self.co/logical.TEXTS).is_file())
    def test_source_change_after_plan_stops_before_first_move(self):
        plan=self.fixture_plan();self.put(logical.CHAT+'/new-after-plan.json',b'new')
        with self.assertRaisesRegex(ValueError,'changed'):relocation.execute(plan,self.base/'receipt.json',main_coo_handoff='SYNTHETIC_TEST_ONLY',writer_quiescence_confirmed=True)
        self.assertTrue((self.co/logical.CHAT).is_dir());self.assertFalse((self.local/'chat-history27').exists())
    def test_classification_keeps_final_refs_runtime_and_normal_feeds(self):
        self.assertEqual(relocation.classify('assistant/todo-snapshot.json'),'KEEP_UNCLASSIFIED_OR_PUBLISHED')
        self.assertEqual(relocation.classify('cc-fixes-1204/shots-28/addon-ci/r28/app.js'),'KEEP_RUNTIME_OR_DEPENDENCY')
        self.assertEqual(relocation.classify('cc-fixes-1204/shots-28/addon-ci/r28/final.png',True),'KEEP_REPORT_LINKED_DELIVERABLE')
        self.assertEqual(relocation.classify('cc-fixes-1204/shots-27/review-final/final.png'),'KEEP_FINAL_DELIVERABLE')
        self.assertEqual(relocation.classify('cc-fixes-1204/shots-28/addon-ci/r28/iteration.png'),'MOVE_WORKING_CI_CAPTURE')
        self.assertEqual(relocation.classify('cc-fixes-1204/inventory28-full.private.json'),'MOVE_PRIVATE_EVIDENCE')
    def test_report_linked_ci_visual_is_preserved(self):
        keep=self.put('cc-fixes-1204/shots-28/addon-ci/r28/requested.png');report=self.base/'final.md';report.write_text('[Requested proof](<'+str(keep)+'>)')
        protected,_=relocation.linked_deliverables([report],self.co);self.assertIn(os.path.normcase(str(keep)),protected)
    def test_sharepoint_html_report_link_protects_actual_visual(self):
        keep=self.put('cc-fixes-1204/shots-28/addon-ci/r28/requested proof.png');report=self.base/'final.md'
        report.write_text('<img src="https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-28/addon-ci/r28/requested%20proof.png?web=1">')
        protected,_=relocation.linked_deliverables([report],self.co);self.assertIn(os.path.normcase(str(keep)),protected)
    def test_cloud_reparse_family_allowed_junction_and_symlink_rejected(self):
        self.assertTrue(relocation.cloud_tag(0x9000001a));self.assertTrue(relocation.cloud_tag(0x9000f01a));self.assertFalse(relocation.cloud_tag(0xa0000003))
        target=self.put('fixture.json');native=Path.lstat
        def junction(path,*args,**kwargs):
            if path==target:return types.SimpleNamespace(st_mode=stat.S_IFDIR,st_reparse_tag=0xa0000003)
            return native(path,*args,**kwargs)
        with patch.object(Path,'lstat',junction):
            with self.assertRaisesRegex(ValueError,'Junction'):relocation.safe_node(target)
    def test_tampered_manifest_destination_is_rejected(self):
        plan=self.fixture_plan();plan['entries'][0]['destination']=str(self.base/'unreviewed')
        with self.assertRaisesRegex(ValueError,'mapping'):relocation.execute(plan,self.base/'receipt.json',main_coo_handoff='SYNTHETIC_TEST_ONLY',writer_quiescence_confirmed=True)

if __name__=='__main__':unittest.main()
