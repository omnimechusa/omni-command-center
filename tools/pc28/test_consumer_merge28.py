import ast
import hashlib
import json
from pathlib import Path
import unittest
from unittest.mock import patch
import fallback_pc_slots28 as slots
from install_consumer_merge28 import source,rules,MARKER
import test_slots_central28 as central_tests
from test_fallback_pc_slots28 import AT,PC,plan,policy
import tempfile
import contextlib
import io

def current_merge_base():
    receipt=Path(__file__).parent/'evidence-fallback28/consumer-merge-installation.json'
    if receipt.exists():
        r=json.loads(receipt.read_text())
        if r.get('mode')=='installed':return Path(r['backups']['shifts.py']['path']).read_bytes()
    return Path('C:/OmniAgent/shifts/shifts.py').read_bytes()

class Merge(unittest.TestCase):
    def test_named_consumer_marker_guard_parser_start_bindings_preserved(self):
        raw=current_merge_base();out=source(raw);text=out.decode('utf-8-sig')
        self.assertIn(MARKER,text);self.assertIn('from consumer28 import remaining_jobs, claim_occurrence',text)
        self.assertIn('shared_remaining=remaining_jobs',text)
        for required in ['OMNI-SYNCED-IO-BOOTSTRAP-v1','parse_rules as parse_job_list26','prepare_fallback28',
                         'prepare_slots28','slot_journal28','shared_update28','--claim-id']:
            self.assertIn(required,text)
        self.assertEqual(b'\r\n' in raw,b'\r\n' in out);ast.parse(text)

    def test_routing_patch_keeps_entire_JOB_LIST_and_newer_peer_safeguards(self):
        patch_text=(Path(__file__).parents[2]/'runner/integration/shift-rules-routing.patch').read_text(encoding='utf-8-sig')
        old=next(x[1:] for x in patch_text.splitlines() if x.startswith('-4. '))
        fixture=('GATE AND JOURNAL\r\n'+old+'\r\n5. preserve journal\r\n==== JOB LIST (fixture) ====\r\nnever remove these lines\r\n').encode()
        new=rules(fixture,patch_text)
        self.assertIn(MARKER.encode(),new)
        self.assertEqual(fixture[fixture.index(b'==== JOB LIST'):],new[new.index(b'==== JOB LIST'):])
        richer=new.replace(b'append started',b'partial-publication/WAL safeguards; append started')
        self.assertEqual(rules(richer,patch_text),richer)

    def test_latest_owner_routing_is_used_by_shared_remaining_and_start_context(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);(root/'gate').mkdir()
            owner={'version':1,'jobs':{'reply-drafts':{'enabled':True,'certified':True,'proofSha256':'a'*64,
              'enabledAt':AT.isoformat(),'graceSeconds':300}}}
            (root/'gate/pc-codex-routing.json').write_text(json.dumps(owner))
            p,ledger=slots.prepare(plan(),root,{},AT,policy(),{'occurrences':{}},PC)
            self.assertEqual(p['pcRouting28']['jobs']['reply-drafts']['graceSeconds'],300)
            self.assertEqual(slots.remaining(p,{},'morning',PC,PC.remaining_jobs),[])
            owner['jobs']['reply-drafts']['enabled']=False
            (root/'gate/pc-codex-routing.json').write_text(json.dumps(owner))
            p,_=slots.prepare(plan(),root,{},AT,policy(),{'occurrences':{}},PC)
            self.assertNotIn('claude_has_work',p['jobs'][0])

    def test_actual_latest_claim_supports_atomic_gate_context(self):
        with tempfile.TemporaryDirectory() as tmp:
            path=Path(tmp)/'journal.json'
            gate={'gateInput28':{'writer':'central-start-capture28','inputFingerprint':'a'*64}}
            claim=PC.claim_occurrence(path,'reply-drafts-morning','2026-12-17','claude',shift='morning',now=AT,gate_context=gate)
            d=json.loads(path.read_text());rows=PC.all_events(d)
            self.assertEqual(len(rows),1);self.assertEqual(rows[0]['gateInput28'],gate['gateInput28'])
            self.assertTrue(claim['claimed'])

class MergedCentral(central_tests.Central):
    def setUp(self):
        original_builder=central_tests.build
        patched=patch.object(central_tests,'build',side_effect=lambda raw:source(original_builder(raw)))
        patched.start();self.addCleanup(patched.stop)

if __name__=='__main__':unittest.main()
