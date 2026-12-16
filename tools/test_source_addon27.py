import ast,json,os,subprocess,sys,tempfile,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'pc27'))
from photo_provenance27 import patch_source
import photo_refresh27
RUNNER=Path(os.environ['LOCALAPPDATA'])/'OmniJobBoard/photo_pull.py'

class SourceAddon27(unittest.TestCase):
    def test_patch_idempotent_and_unknown_source_rejected(self):
        source=RUNNER.read_text(encoding='utf-8')
        self.assertEqual(patch_source(source),source)
        with self.assertRaises(ValueError):patch_source('unreviewed runner')

    def test_shared_upstream_backup_and_self_update_preserve_effective_source(self):
        import hashlib
        root=Path(__file__).resolve().parent.parent
        receipt=json.loads((root/'docs/evidence-27/source-addon27-deployment.json').read_text())['upstreamDeployment']
        before=Path(receipt['exactBeforeEditBackup']).read_bytes()
        upstream=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Marketing/Social Media/BuildOps Photos/_script/photo_pull.py'
        after=upstream.read_bytes()
        self.assertEqual(hashlib.sha256(before).hexdigest(),receipt['beforeSha256'])
        self.assertEqual(hashlib.sha256(after).hexdigest(),receipt['afterSha256'])
        self.assertEqual(patch_source(before.decode()).encode(),after)
        self.assertEqual(after.replace(b'\r\n',b'\n'),RUNNER.read_bytes().replace(b'\r\n',b'\n'))
        for ending in (b'\n',b'\r\n'):
            original=before.replace(b'\r\n',b'\n').replace(b'\n',ending)
            patched=patch_source(original.decode()).encode()
            self.assertEqual(original.count(ending),patched.count(ending))
            self.assertEqual(patched.replace(b'\r\n',b'\n'),after.replace(b'\r\n',b'\n'))

    def test_explicit_attachment_visit_only_and_conflicts_fail_closed(self):
        tree=ast.parse(RUNNER.read_text(encoding='utf-8'))
        js=next(ast.literal_eval(n.value) for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='ATT_JS' for t in n.targets))
        expression=js.split('visit_id: ',1)[1].split('});',1)[0]
        cases=[({},None),({'visitId':'visit-a'},'visit-a'),({'visit_id':'visit-b'},'visit-b'),({'visitId':'a','visit_id':'b'},None),({'visitId':'a','visit_id':'a'},'a'),({'visitId':' '},None),({'visitId':123},None),({'id':'attachment','job':'job','date':123},None)]
        program='const cases='+json.dumps([c[0] for c in cases])+'; console.log(JSON.stringify(cases.map(a=>('+expression+'))));'
        result=subprocess.run(['node','-e',program],capture_output=True,text=True,check=True)
        self.assertEqual(json.loads(result.stdout),[c[1] for c in cases])

    def test_new_manifest_keeps_visit_and_old_rows_unattributed(self):
        source=ast.parse(RUNNER.read_text(encoding='utf-8'))
        function=next(n for n in source.body if isinstance(n,ast.FunctionDef) and n.name=='write_folder')
        import datetime
        space={'os':os,'json':json,'datetime':datetime,'contact_sheets':lambda *a:[]}
        exec(compile(ast.Module(body=[function],type_ignores=[]),'runner','exec'),space)
        with tempfile.TemporaryDirectory() as folder:
            old={'file':'old.jpg','taken':'2026-01-01','job':'job'}
            path=Path(folder)/'manifest.json';path.write_text(json.dumps({'photos':[old]}))
            rows=[{'file':'new.jpg','taken':'2026-12-16','job':'job','visit_id':'explicit-source-id'}]
            space['write_folder'](folder,rows,[],0)
            photos=json.loads(path.read_text())['photos']
            self.assertNotIn('visit_id',photos[0]);self.assertEqual(photos[1]['visit_id'],'explicit-source-id')

    def test_installed_writer_manifest_is_consumed_by_actual_app_reader(self):
        import datetime,re
        from types import SimpleNamespace
        tree=ast.parse(RUNNER.read_text(encoding='utf-8'))
        functions=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ('job_photos','write_folder')]
        space={'os':os,'json':json,'datetime':datetime,'re':re,'OFF_WORDS':re.compile('off-limits'),
               'ATT_JS':'fixture extraction','att_url':lambda u:u,'log':lambda *a:None,
               '_utc':lambda ts:datetime.datetime.fromtimestamp(ts,datetime.timezone.utc),
               'job_city':lambda *a:'','save_image':lambda *a:('fixture.jpg',800,600,1),
               'contact_sheets':lambda *a:[]}
        exec(compile(ast.Module(body=functions,type_ignores=[]),'runner','exec'),space)
        attachment={'id':'attachment-only','job':'9260395','date':1797379200,'url':'fixture.jpg','type':'after','by':'fixture','visit_id':'visit-true'}
        page=SimpleNamespace(evaluate=lambda *a:{'out':[attachment],'errs':{}})
        request=SimpleNamespace(get=lambda *a,**k:SimpleNamespace(ok=True,body=lambda:b'fixture'))
        with tempfile.TemporaryDirectory() as folder:
            rows=[]
            space['job_photos'](page,request,{'job-only':{'customIdentifier':'9260395'}},[],True,0,folder,{'seen':[]},rows)
            self.assertEqual(rows[0]['visit_id'],'visit-true')
            space['write_folder'](folder,rows,[],0)
            result=subprocess.run(['node','tools/test-photo-compatibility27.cjs',str(Path(folder)/'manifest.json')],capture_output=True,text=True)
            self.assertEqual(result.returncode,0,result.stdout+result.stderr)

    def test_login_check_missing_runner_is_sanitized_and_writes_nothing(self):
        with tempfile.TemporaryDirectory() as folder:
            result=photo_refresh27.check_login(folder)
            self.assertFalse(result['ok']);self.assertEqual(list(Path(folder).iterdir()),[])
            self.assertNotIn(folder,json.dumps(result))

    def test_scope_check_only_uses_normal_helper_and_emits_metadata(self):
        import base64,types
        from unittest.mock import patch
        import teams_scope27
        def token(scopes):
            payload=base64.urlsafe_b64encode(json.dumps({'scp':scopes,'private':'NEVER EMIT'}).encode()).decode().rstrip('=')
            return 'header.'+payload+'.signature'
        for scope,available in [('User.Read',False),('Chat.Read',True)]:
            calls=[]
            def helper(interactive):
                calls.append(interactive);return token(scope)
            with patch.dict(sys.modules,{'mailgraph':types.SimpleNamespace(_token=helper)}):result=teams_scope27.check()
            self.assertEqual(calls,[False]);self.assertEqual(result['delegatedChatReadAvailable'],available)
            self.assertNotIn('NEVER EMIT',json.dumps(result));self.assertNotIn('signature',json.dumps(result))

if __name__=='__main__':unittest.main()
