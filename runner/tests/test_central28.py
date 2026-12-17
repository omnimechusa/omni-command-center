"""Execute proposed central consumer with stubbed transport/config, fixture journal."""
import argparse
import contextlib
from datetime import datetime,timezone
import json
from pathlib import Path
import sys
import types
import unittest
import uuid
from unittest.mock import patch

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'src'))
from consumer28 import claim_occurrence,finish_occurrence,pending_handoffs
from storage import atomic,encoded


class CentralTests(unittest.TestCase):
    def setUp(self):
        self.root=Path('C:/OmniAgent/runner/_test')/('central-'+uuid.uuid4().hex);self.root.mkdir(parents=True)
        self.now=datetime.now(timezone.utc);self.day=self.now.astimezone(__import__('journal').PT).date().isoformat()
        self.plan={'date':self.day,'checked_at':self.now.isoformat(),'shifts':{'morning':'05:30','midday':'12:50','evening':'19:00'},
                   'jobs':[{'job':'reply-drafts-evening','shift':'evening','has_work':True}]}
        self.path=self.root/'shift-journal.json';atomic(self.path,encoded({'days':{self.day:[]},'other':'preserve'}))
        runtime=types.ModuleType('runtime21')
        for key,value in dict(AGENT=self.root,OUTPUT=self.root,AuthExpired=RuntimeError,atomic=lambda p,v:atomic(p,encoded(v)),
                env=lambda _: {'EVENING_TRIGGER_ID':'trig_fixture','OMNI_CC_TCM_ROUTINE_TOKEN':'fixture'},fail=lambda *a:2,
                lock=lambda *a:contextlib.nullcontext(),log=lambda *a:None,
                read=lambda p:json.loads(p.read_text()) if p.exists() else {},stamp=lambda:self.now.isoformat()).items():setattr(runtime,key,value)
        rules=types.ModuleType('shift_rules26');rules.parse=lambda *a:{}
        fallback=types.ModuleType('fallback_integration28');fallback.bind_start=lambda *a:{}
        self.ns={'__file__':str(ROOT/'integration/shifts.py.proposed'),'__name__':'central_test28'}
        modules=patch.dict(sys.modules,{'runtime21':runtime,'shift_rules26':rules,'fallback_integration28':fallback});modules.start();self.addCleanup(modules.stop)
        old_path=list(sys.path);self.addCleanup(lambda:sys.path.__setitem__(slice(None),old_path))
        exec(compile((ROOT/'integration/shifts.py.proposed').read_text(encoding='utf-8'),self.ns['__file__'],'exec'),self.ns)
        self.ns['make_plan']=lambda *a:self.plan
        self.rules=self.root/'gate/procedures/shift-rules.txt';self.rules.parent.mkdir(parents=True);self.rules.write_text('Fixture rules')

    def args(self,phase,job='reply-drafts-evening',claim_id=None):
        return argparse.Namespace(at=None,dry_run=False,action='journal',shift='evening',phase=phase,
            job=job,claim_id=claim_id,reason='fixture',gate_dir=self.root,output_dir=self.root)

    def test_real_proposed_handler_claims_then_requires_token_for_completion(self):
        with contextlib.redirect_stdout(__import__('io').StringIO()) as output:self.assertEqual(self.ns['run'](self.args('started')),0)
        claim=json.loads(output.getvalue())
        with self.assertRaises(ValueError):self.ns['run'](self.args('done'))
        self.assertEqual(self.ns['run'](self.args('done',claim_id=claim['claimId'])),0)
        rows=json.loads(self.path.read_text())['days'][self.day]
        self.assertEqual([r['status'] for r in rows],['started','done'])

    def test_active_PC_skip_has_nonzero_result_and_no_journal_mutation(self):
        claim_occurrence(self.path,'reply-drafts',self.day,'pc-codex',slot='19:05')
        before=self.path.read_bytes()
        with contextlib.redirect_stdout(__import__('io').StringIO()):result=self.ns['run'](self.args('started'))
        self.assertEqual(result,3);self.assertEqual(before,self.path.read_bytes())

    def test_recovery_token_can_complete_after_pending_label_disappears(self):
        claim=claim_occurrence(self.path,'reply-drafts',self.day,'pc-codex',slot='12:55')
        finish_occurrence(self.path,claim,'pc-codex','failed','fixture')
        label=pending_handoffs(json.loads(self.path.read_text()))[0]
        with contextlib.redirect_stdout(__import__('io').StringIO()) as output:self.ns['run'](self.args('started',label))
        recovered=json.loads(output.getvalue())
        self.assertFalse(pending_handoffs(json.loads(self.path.read_text())))
        self.assertEqual(self.ns['run'](self.args('done',label,recovered['claimId'])),0)

    def test_end_updates_dispatch_state_without_erasing_claim_rows(self):
        claim_occurrence(self.path,'reply-drafts',self.day,'pc-codex',slot='19:05')
        before=json.loads(self.path.read_text())['days'][self.day]
        self.ns['run'](self.args('end',None))
        value=json.loads(self.path.read_text())
        self.assertEqual(value['days'][self.day][:-1],before)
        self.assertEqual(value['dispatch'][self.day]['evening']['status'],'ended')
        self.assertEqual(value['other'],'preserve')


if __name__=='__main__':unittest.main()
