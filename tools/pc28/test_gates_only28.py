import contextlib
from datetime import datetime
import io
import json
from pathlib import Path
import tempfile
import types
import unittest
from unittest.mock import patch
import test_slots_central28 as central_tests
from finish_gates28 import source,remove_prelude
from install_trigger_prelude28 import PRELUDE
from test_fallback_pc_slots28 import AT

class GateOnly(unittest.TestCase):
    def test_prelude_removal_preserves_every_other_byte_and_JOBLIST(self):
        before=b'Existing rules\r\nGATE AND JOURNAL - read before any job.\r\n==== JOB LIST ====\r\nkeep all\r\n'
        with_prelude=before.replace(b'GATE AND JOURNAL',PRELUDE.replace('\n','\r\n').encode()+b'GATE AND JOURNAL',1)
        self.assertEqual(remove_prelude(with_prelude),before)
        with self.assertRaises(ValueError):remove_prelude(before)

    def test_gate_only_real_plan_branch_writes_no_auth_mirror_fire_or_journal(self):
        with tempfile.TemporaryDirectory() as tmp:
            base=central_tests.Central();root,ns=base.setup_case(tmp,AT)
            # Recompile the actual proposed central source against its fixture runtime.
            raw=central_tests.build(central_tests.base_bytes());new=source(raw)
            runtime=types.ModuleType('runtime21');runtime.AGENT=root;runtime.OUTPUT=root/'output'
            runtime.AuthExpired=type('AuthExpired',(Exception,),{});published={};order=[]
            def read(p):
                key=str(p)
                return published[key] if key in published else json.loads(Path(p).read_text())
            def atomic(p,value):published[str(p)]=value;order.append(Path(p))
            def prohibited(*a,**k):raise AssertionError('forbidden auth/mirror/dispatch')
            runtime.read=read;runtime.atomic=atomic;runtime.env=runtime.fail=prohibited
            runtime.log=lambda *a:None;runtime.stamp=lambda:AT.isoformat();runtime.lock=lambda *a:contextlib.nullcontext()
            mirror=types.ModuleType('project_docs26');mirror.run=prohibited
            ns={'__name__':'gate_only_fixture','__file__':str(root/'shifts/shifts.py')}
            with patch.dict(__import__('sys').modules,{'runtime21':runtime,'project_docs26':mirror}):
                exec(compile(new,'gate-only-actual-central','exec'),ns)
                ns['fire_existing']=prohibited
                args=types.SimpleNamespace(at=None,dry_run=False,action='plan',gates_only=True,gate_dir=None,output_dir=None)
                with contextlib.redirect_stdout(io.StringIO()):self.assertEqual(ns['run'](args),0)
            self.assertEqual(order[-1].name,'dayplan.json')
            self.assertTrue(any('/fallback28/' in str(p).replace('\\','/') for p in order))
            self.assertFalse(any('journal' in p.name for p in order))
            current=published[str(root/'output/gate/dayplan.json')]
            self.assertEqual(current['projectDocs26']['reason'],'gates_only_no_Claude_source_requests')
            self.assertTrue(current['nextDayPlan']['provisional'])

if __name__=='__main__':unittest.main()
