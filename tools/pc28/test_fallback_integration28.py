import contextlib
import copy
from datetime import datetime
import io
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch
import fallback_gates28 as g
import fallback_integration28 as integration
from install_fallback28 import patch_source
from test_fallback_gates28 import RULES,original_planner_bytes

AT=datetime(2026,12,17,5,25,tzinfo=g.PT)

class Integration(unittest.TestCase):
    def test_only_fresh_new_actual_start_earns_binding_and_done_receipt(self):
        config=g.parse_rules(RULES);job=next(j for j in config['jobs'] if j['job']=='bidboard-builder')
        gate={'job':job['job'],'shift':job['shift'],'checked_at':AT.isoformat(),'complete':True,
          'rulesSHA256':config['rulesSHA256'],'inputFingerprint':'a'*64,'sourceFingerprint':'b'*64}
        bound=integration.bind_start({},job['job'],job['shift'],config,Path('gates'),AT,lambda _:gate)
        self.assertEqual(bound['gateInput28']['capturedAt'],AT.isoformat())
        journal={'days':{'2026-12-17':{job['shift']:{'jobs':{job['job']:{**bound,'status':'started','at':AT.isoformat()}}}}}}
        self.assertFalse(integration.receipts(journal,'2026-12-17'))
        journal['days']['2026-12-17'][job['shift']]['jobs'][job['job']]['status']='done'
        self.assertEqual(len(integration.receipts(journal,'2026-12-17')),1)
        self.assertEqual(integration.bind_start({'status':'started'},job['job'],job['shift'],config,Path('gates'),AT,lambda _:gate),{'status':'started'})
        gate['complete']=False
        self.assertEqual(integration.bind_start({},job['job'],job['shift'],config,Path('gates'),AT,lambda _:gate),{})

    def test_legacy_done_never_gets_fake_fingerprint(self):
        journal={'days':{'2026-12-17':{'morning':{'jobs':{'permit-check':{'status':'done','at':AT.isoformat()}}}}}}
        self.assertEqual(integration.receipts(journal,'2026-12-17'),{})

    def test_exact_patch_retains_bootstrap_crlf_and_original_fire_code(self):
        original=original_planner_bytes();patched=patch_source(original)
        text=patched.decode('utf-8-sig')
        self.assertIn('OMNI-SYNCED-IO-BOOTSTRAP-v1',text)
        self.assertIn("completed_or_failed_job_is_immutable",text)
        self.assertIn('module.fire(settings[shift.upper()',text)
        self.assertEqual(b'\r\n' in patched,b'\r\n' in original)
        with self.assertRaises(ValueError):patch_source(patched)

    def test_integrated_planner_dry_run_never_calls_atomic_mirror_auth_or_fire(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);home=root/'shifts';home.mkdir();(home/'shifts-config.json').write_text('{"jobs":[]}')
            procedures=root/'output/gate/procedures';procedures.mkdir(parents=True)
            (procedures/'shift-rules.txt').write_text(RULES)
            runtime=types.ModuleType('runtime21');runtime.AGENT=root;runtime.OUTPUT=root/'output'
            runtime.AuthExpired=type('AuthExpired',(Exception,),{})
            runtime.read=lambda p:json.loads(Path(p).read_text())
            def prohibited(*a,**kw):raise AssertionError('unexpected mutation/auth/fire')
            runtime.atomic=runtime.env=runtime.fail=runtime.log=prohibited
            runtime.stamp=lambda:AT.isoformat();runtime.lock=lambda *a:contextlib.nullcontext()
            source=patch_source(original_planner_bytes())
            ns={'__name__':'fixture_existing_planner','__file__':str(home/'shifts.py')}
            args=types.SimpleNamespace(at=AT.isoformat(),dry_run=True,action='plan',gate_dir=None,output_dir=root/'review')
            with patch.dict(sys.modules,{'runtime21':runtime}),contextlib.redirect_stdout(io.StringIO()) as stdout:
                exec(compile(source,str(home/'shifts.py'),'exec'),ns)
                self.assertEqual(ns['run'](args),0)
            output=stdout.getvalue();plan=json.loads(output[output.index('{'):])
            evening=[j['job'] for j in plan['jobs'] if j['shift']=='evening']
            self.assertEqual(evening[:4],['wrapup-thu','bid-refresh-evening','lucas-filing','field-knowledge-delta'])
            self.assertFalse((root/'review').exists())

if __name__=='__main__':unittest.main()
