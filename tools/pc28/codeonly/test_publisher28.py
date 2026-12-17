import datetime as dt
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from publisher28 import build,publish,fresh,readiness
from install28 import hooked,contextualized,CONTEXT

NOW=dt.datetime(2026,12,17,7,0,tzinfo=dt.timezone.utc)

class PublishTests(unittest.TestCase):
    def test_missing_sources_fail_open_no_empty_business_outputs(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/'jobs/Claude outputs';root.mkdir(parents=True)
            artifacts=build(root,NOW,agent=Path(temp),projector=lambda *a:None)
            self.assertEqual(list(artifacts),['gate/code-data28/index.json'])
            self.assertTrue(all(not c['ready'] and c['lastGoodRetained'] for c in artifacts['gate/code-data28/index.json']['components'].values()))
            self.assertEqual(len(readiness()),14)

    def test_complete_folder_queue_publishes_data_not_whole_job_or_gate_skip(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/'jobs/Claude outputs';(root/'gate').mkdir(parents=True)
            agent=Path(temp)/'agent';(agent/'gate').mkdir(parents=True)
            (root/'gate/folder-sync.json').write_text(json.dumps({'checked_at':NOW.isoformat(),'complete':True,'items':[]}))
            (agent/'gate/folder-sync-state.json').write_text('{"pending_work":[]}')
            artifacts=build(root,NOW,agent=agent,projector=lambda mode,value,options=None:[])
            self.assertEqual(artifacts['gate/code-data28/folder-queue.json']['data'],[])
            self.assertFalse(artifacts['gate/code-data28/folder-queue.json']['wholeJobComplete'])
            self.assertFalse(artifacts['gate/code-data28/index.json']['retireJobs'])
            self.assertFalse(any('fallback28' in p or p.endswith('wrapup.html') for p in artifacts))

    def test_central_context_preserves_JOBLIST_and_other_bytes(self):
        raw=b'other rules\r\n==== JOB LIST xyz\r\nkeep all29\r\n'
        result=contextualized(raw)
        self.assertEqual(result[result.index(b'==== JOB LIST'):],raw[raw.index(b'==== JOB LIST'):])
        self.assertEqual(result.replace(CONTEXT.replace('\n','\r\n').encode(),b''),raw)
        with self.assertRaisesRegex(ValueError,'already_present'):contextualized(result)

    def test_hook_preserves_dispatch_guard_consumer_and_only_plan_branch(self):
        raw=(Path('C:/OmniAgent/shifts/shifts.py')).read_bytes()
        if b'R28 SHIFT DATA COMPONENTS V1' in raw:
            evidence=json.loads((Path(__file__).parent/'evidence/deployment.json').read_text())
            backup=next(e for e in evidence['entries'] if e['path'].replace('\\','/').endswith('/shifts/shifts.py'))
            raw=Path(backup['backupPath']).read_bytes()
        candidate=hooked(raw).decode('utf-8-sig').replace('\r\n','\n')
        self.assertIn('guard_entrypoint',candidate);self.assertIn('remaining_jobs',candidate)
        self.assertEqual(candidate.count('publish_shift_data28(OUTPUT,reference,atomic)'),1)
        self.assertLess(candidate.index("if args.action=='plan':"),candidate.index('publish_shift_data28(OUTPUT'))
        self.assertGreater(candidate.index('publish_shift_data28(OUTPUT'),candidate.index('if args.dry_run:print'))
        self.assertEqual(candidate[candidate.index('  journal_path=out/'):],raw.decode('utf-8-sig').replace('\r\n','\n')[raw.decode('utf-8-sig').replace('\r\n','\n').index('  journal_path=out/'):])

    def test_future_missing_stale_source_never_fresh(self):
        self.assertFalse(fresh(None,NOW));self.assertFalse(fresh('2026-12-17T07:01:00Z',NOW))
        self.assertFalse(fresh('2026-12-17T04:00:00Z',NOW));self.assertTrue(fresh(NOW.isoformat(),NOW))

    def test_wrapup_new_render_keeps_saved_asof_and_never_claims_fresh_acquisition(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/'jobs/Claude outputs';base=root/'wrapup/project-docs';base.mkdir(parents=True)
            (base/'newsletter-data-current.json.md').write_text(json.dumps({'asof':'2026-12-16','scores':[],'jobs':[{'id':'example'}]}))
            calls=[]
            def fake(mode,data,options=None):
                calls.append((mode,options));return {'html':'new-code-render','scores':[]}
            result=build(root,NOW,agent=Path(temp),projector=fake)
            meta=result['gate/code-data28/index.json']['components']['wrapup']
            self.assertEqual(meta['source']['asOf'],'2026-12-16');self.assertFalse(meta['sourceRefreshProved'])
            self.assertEqual(result['gate/code-data28/wrapup/render-draft.json']['data']['html'],'new-code-render')
            self.assertFalse(result['gate/code-data28/wrapup/render-draft.json']['sourceAcquisitionComplete'])
            self.assertEqual(calls[0][0],'wrapup-data');self.assertTrue(calls[0][1]['listBase'].startswith('https://'))

if __name__=='__main__':unittest.main()
