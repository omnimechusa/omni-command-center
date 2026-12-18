"""Code-only regressions; temp fixtures never point at live business output."""
import ast
import copy
from datetime import datetime, timedelta
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch

sys.dont_write_bytecode=True
import fallback_gates28 as gates

RULES='''==== JOB LIST (fixture) ====
MORNING (5:30 AM daily)
 1. Mon-Fri permit-check .... permit-check.txt
 2. Thu closeout-weekly then closeout-builder ... closeout-weekly.txt, closeout-builder.txt
 3. Jan/Apr/Jul/Oct 5th quarterly-financing .... quarterly-financing.txt
MIDDAY (12:50 PM Mon-Fri)
 0. Mon/Tue/Wed FIRST wrapup-mon-wed .... wrapup-mtw.txt
 2. Mon-Fri bidboard-builder .... bid-builder.txt
 2b. Mon-Fri field-knowledge-delta .... fk-sync.txt in DELTA mode
 4. Wed city-pages .... city-pages.txt
EVENING (7:00 PM daily)
 0. Thu FIRST wrapup-thu (wrapup-thu.txt); Fri FIRST wrapup-fri (wrapup-fri.txt)
 1. Mon-Fri bid-refresh-evening .... bid-refresh.txt in EVENING MODE
 1b. Mon-Fri lucas-filing .... lucas-filing.txt
 1c. Mon-Fri field-knowledge-delta .... fk-sync.txt in DELTA mode
 3. Sun-Thu content-nightly .... content-nightly.txt
 10. Mon-Sun ideas-judgment-r27 .... ideas27.txt
NOT SCHEDULED: queue-runner
'''
AT=datetime(2026,12,16,19,0,tzinfo=gates.PT)

def job():return {'job':'field-knowledge-delta','shift':'midday','procedure':'gate/procedures/fk-sync.txt'}
def source(**changes):return {'id':'fixture-complete-export','contentSHA256':'a'*64,
 'checked_at':AT.isoformat(),'complete':True,'coverageVerified':True,**changes}
def receipt(j,fingerprint,**changes):return {'status':'done','date':'2026-12-16',
 'jobKey':gates.key(j),'inputFingerprint':fingerprint,**changes}

def original_planner_bytes():
    receipt_path=Path(__file__).parent/'evidence-fallback28/installation-receipt.json'
    if receipt_path.exists():
        info=json.loads(receipt_path.read_text())
        if info.get('mode')=='installed':
            backup=info['before']['shifts.py'];raw=Path(backup['backup']).read_bytes()
            if gates.hashlib.sha256(raw).hexdigest()!=backup['sha256']:raise ValueError('Original planner backup integrity failure')
            return raw
    return Path('C:/OmniAgent/shifts/shifts.py').read_bytes()

def legacy_plan(config,at,gate_values):
    """Execute original PC functions only; substitute read with memory fixtures.

    No module-level runtime imports, auth, locks, writes or PC entrypoint run.
    """
    source_text=original_planner_bytes().decode('utf-8-sig')
    tree=ast.parse(source_text)
    defs=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in ['gate_status','make_plan']]
    def read(path):
        relative=path.relative_to(Path('fixture-gates')).as_posix()[:-5]
        return gate_values[relative.removeprefix('fallback28/')]
    module=types.ModuleType('shift_rules26')
    old_tree=ast.parse(Path('C:/OmniAgent/shifts/shift_rules26.py').read_text())
    exec(compile(ast.Module(body=[n for n in old_tree.body if isinstance(n,ast.FunctionDef) and n.name=='applicable'],type_ignores=[]),'actual-PC-applicable','exec'),module.__dict__)
    ns={'read':read,'datetime':datetime,'timedelta':timedelta}
    exec(compile(ast.Module(body=defs,type_ignores=[]),'actual-PC-dayplan-functions','exec'),ns)
    with patch.dict(sys.modules,{'shift_rules26':module}):
        return ns['make_plan'](config,at,Path('fixture-gates'))

class FallbackTests(unittest.TestCase):
    def test_lettered_entries_and_same_run_order(self):
        config=gates.parse_rules(RULES)
        thursday=AT+timedelta(days=1)
        p=gates.plan(config,thursday,{})
        self.assertEqual([j['job'] for j in p['jobs'] if j['shift']=='evening'],
          ['wrapup-thu','bid-refresh-evening','lucas-filing','field-knowledge-delta','content-nightly','ideas-judgment-r27'])
        self.assertEqual([j['job'] for j in p['jobs'] if j['shift']=='morning'],
                         ['permit-check','closeout-weekly','closeout-builder'])
        self.assertEqual(len(config['jobs']),config['numberedEntryCount']+2)
        self.assertNotIn('queue-runner',[j['job'] for j in config['jobs']])

    def test_wednesday_and_thursday_are_not_confused(self):
        config=gates.parse_rules(RULES)
        wed=gates.plan(config,AT,{})['jobs'];thu=gates.plan(config,AT+timedelta(days=1),{})['jobs']
        self.assertTrue({'wrapup-mon-wed','city-pages'}<={j['job'] for j in wed})
        self.assertFalse({'wrapup-mon-wed','city-pages'}&{j['job'] for j in thu})
        self.assertIn('wrapup-thu',[j['job'] for j in thu])
        self.assertEqual(sum(j['job']=='field-knowledge-delta' for j in wed),2)

    def test_pending_changes_survive_repeated_scans_until_done_receipt(self):
        j=job();s=[source()];before=copy.deepcopy(s)
        first=gates.evaluate(j,s,None,AT,'rules')
        second=gates.evaluate(j,s,None,AT,'rules')
        self.assertEqual(first,second);self.assertTrue(first['has_work']);self.assertEqual(s,before)
        done=receipt(j,first['inputFingerprint'])
        self.assertFalse(gates.evaluate(j,s,done,AT,'rules')['has_work'])
        self.assertTrue(gates.evaluate(j,[source(contentSHA256='b'*64)],done,AT,'rules')['has_work'])
        self.assertTrue(gates.evaluate(j,s,done,AT,'changed-rules')['has_work'])

    def test_missing_stale_future_incomplete_unproven_and_bad_hash_fail_open(self):
        for observations in [[],[source(checked_at=(AT-timedelta(hours=2)).isoformat())],
          [source(checked_at=(AT+timedelta(seconds=1)).isoformat())],
          [source(complete=False)],[source(coverageVerified=False)],
          [source(contentSHA256='bad')],[source(contentSHA256=None)],[source(),source()]]:
            with self.subTest(observations=observations):
                result=gates.evaluate(job(),observations,None,AT,'rules')
                self.assertTrue(result['has_work']);self.assertTrue(result['blocked'])

    def test_ack_requires_same_date_job_shift_and_done(self):
        j=job();s=[source()];fp=gates.evaluate(j,s,None,AT,'r')['inputFingerprint']
        for change in [{'status':'started'},{'status':'failed'},{'date':'2026-12-15'},
                       {'jobKey':'evening--field-knowledge-delta'}]:
            self.assertTrue(gates.evaluate(j,s,receipt(j,fp,**change),AT,'r')['has_work'])

    def test_mandatory_calendar_jobs_and_pending_sources_never_skip(self):
        for name in gates.MANDATORY:
            j={**job(),'job':name};s=[source()]
            fp=gates.evaluate(j,s,None,AT,'r')['inputFingerprint']
            self.assertTrue(gates.evaluate(j,s,receipt(j,fp),AT,'r')['has_work'])
        j=job();s=[source(has_work=True)];fp=gates.evaluate(j,s,None,AT,'r')['inputFingerprint']
        self.assertTrue(gates.evaluate(j,s,receipt(j,fp),AT,'r')['has_work'])

    def test_code_only_full_field_plan_matches_original_PC_functions(self):
        config=gates.parse_rules(RULES)
        for at in [AT,AT+timedelta(days=1),AT+timedelta(days=7)]:
            gs={gates.key(j):{'checked_at':at.isoformat(),'has_work':False,'complete':True,
                              'blocked':False,'items':[]} for j in config['jobs']}
            self.assertEqual(gates.plan(config,at,gs),legacy_plan(config,at,gs))

    def test_quarterly_and_every_weekday_rule_matches_actual_applicability(self):
        config=gates.parse_rules(RULES);q=next(j for j in config['jobs'] if j['job']=='quarterly-financing')
        self.assertTrue(gates.applicable(q,datetime(2027,1,5)));self.assertFalse(gates.applicable(q,datetime(2027,2,5)))
        self.assertTrue(gates.applicable(q,datetime(2027,4,5)));self.assertFalse(gates.applicable(q,datetime(2027,4,6)))

    def test_collector_never_reads_raw27_and_mtime_is_not_completeness(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp);p=root/'boards/cc/replyq-packets.json';p.parent.mkdir(parents=True)
            p.write_text(json.dumps({'waiting':0,'asOf':AT.isoformat()}))
            hint=gates.bounded_file(root,'boards/cc/replyq-packets.json',AT)
            self.assertFalse(hint['coverageVerified']);self.assertFalse(hint['complete'])
            with self.assertRaises(ValueError):gates.bounded_file(root,'boards/parking/raw27/index.json',AT)
            with self.assertRaises(ValueError):gates.bounded_file(root,'../outside.json',AT)

    def test_preview_uses_real_check_time_and_always_fails_open(self):
        config=gates.parse_rules(RULES)
        with patch('fallback_sources28.decision',return_value={**source(),'sourceChecks':[],'adapter':'fixture','reason':'fixture','has_work':True,'inputFingerprint':'a'*64}):
            result=gates.candidate(config,Path('not-live'),AT,['2026-12-17'])
        p=result['dayplans']['2026-12-17']
        self.assertTrue(p['provisional']);self.assertEqual(p['checked_at'],AT.isoformat())
        self.assertTrue(all(j['has_work'] and j['blocked'] for j in p['jobs']))

    def test_unknown_lettered_line_is_error_not_silent_removal(self):
        with self.assertRaises(ValueError):gates.parse_rules(RULES.replace('2b. Mon-Fri','2b. Every day'))

    def test_prepared_writer_covers_every_job_without_writing_or_consuming_receipts(self):
        config=gates.parse_rules(RULES);receipts={};before=copy.deepcopy(receipts)
        with patch('fallback_sources28.decision',side_effect=lambda *a:{**source(),'sourceChecks':[],'adapter':'fixture','reason':'fixture','has_work':True,'inputFingerprint':'a'*64}), patch.object(Path,'write_text',side_effect=AssertionError('unexpected write')):
            result=gates.prepare_publication(config,Path('not-live'),AT,receipts)
        files=result['artifacts'];self.assertEqual(len(files),len(config['jobs'])+3)
        self.assertEqual(receipts,before);self.assertFalse(result['livePublication'])
        current=files['gate/dayplan.json'];self.assertEqual(current['date'],'2026-12-16')
        future=files['gate/dayplans/2026-12-17.json'];self.assertTrue(future['provisional'])
        self.assertTrue(all(j['has_work'] and j['blocked'] for j in future['jobs']))
        encoded=json.dumps(future,ensure_ascii=False,sort_keys=True,separators=(',',':')).encode()
        self.assertEqual(current['nextDayPlan']['contentSHA256'],gates.hashlib.sha256(encoded).hexdigest())

    def test_changed_procedure_cannot_inherit_an_unchanged_source_skip(self):
        config=gates.parse_rules(RULES);j=config['jobs'][0];k=gates.key(j)
        done={'status':'done','date':'2026-12-16','jobKey':k,'rulesSHA256':config['rulesSHA256'],'inputFingerprint':'old'}
        with patch('fallback_sources28.decision',side_effect=lambda *a:{**source(),'sourceChecks':[],'adapter':'fixture',
             'reason':'inputs_unchanged_since_done','has_work':False,'inputFingerprint':'new'}):
            result=gates.candidate(config,Path('not-live'),AT,['2026-12-16'],{k:done})
        self.assertTrue(result['gates'][k]['has_work'])
        self.assertEqual(result['gates'][k]['reason'],'inputs_or_procedure_changed_since_done')

if __name__=='__main__':unittest.main()
