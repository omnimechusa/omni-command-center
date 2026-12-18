import contextlib
from datetime import datetime
import io
import json
from pathlib import Path
import sys
import tempfile
import types
import unittest
from unittest.mock import patch
import fallback_pc_slots28 as slots
from install_pc_slots28 import build
from test_fallback_pc_slots28 import AT,PC,policy
from test_fallback_gates28 import RULES
sys.path.append('C:/OmniAgent/shifts')  # pure original applicable() import only

def base_bytes():
    p=Path(__file__).parent/'evidence-fallback28/slot-installation-receipt.json'
    if p.exists():
        r=json.loads(p.read_text())
        if r.get('mode')=='installed':return Path(r['before']['shifts.py']['path']).read_bytes()
    return Path('C:/OmniAgent/shifts/shifts.py').read_bytes()

class Central(unittest.TestCase):
 def setup_case(self,tmp,now):
  root=Path(tmp);home=root/'shifts';home.mkdir();(home/'shifts-config.json').write_text('{"jobs":[]}')
  procedures=root/'output/gate/procedures';procedures.mkdir(parents=True)
  rules=RULES.replace('MORNING (5:30 AM daily)','MORNING (5:30 AM daily)\n 0. Mon-Fri reply-drafts-morning .... reply-drafts24.txt')
  (procedures/'shift-rules.txt').write_text(rules)
  runtime=types.ModuleType('runtime21');runtime.AGENT=root;runtime.OUTPUT=root/'output'
  runtime.AuthExpired=type('AuthExpired',(Exception,),{})
  runtime.read=lambda p:json.loads(Path(p).read_text())
  runtime.atomic=lambda *a:(_ for _ in ()).throw(AssertionError('unexpected business publication'))
  runtime.env=lambda *a:(_ for _ in ()).throw(AssertionError('unexpected auth read'))
  runtime.fail=lambda *a:1;runtime.log=lambda *a:None;runtime.stamp=lambda:now.isoformat()
  runtime.lock=lambda *a:contextlib.nullcontext()
  ns={'__name__':'isolated_central_slot_test','__file__':str(home/'shifts.py')}
  with patch.dict(sys.modules,{'runtime21':runtime}):exec(compile(build(base_bytes()),'tested-slots-central','exec'),ns)
  return root,ns

 def args(self,**kw):
  return types.SimpleNamespace(at=None,dry_run=False,action='journal',gate_dir=None,output_dir=None,
      shift='morning',job='reply-drafts-morning',phase='started',claim_id=None,reason='',**kw)

 def test_exact_patch_preserves_guard_and_rejects_double_apply(self):
  raw=base_bytes();out=build(raw)
  self.assertIn(b'OMNI-SYNCED-IO-BOOTSTRAP-v1',out)
  self.assertEqual(b'\r\n' in raw,b'\r\n' in out)
  self.assertNotIn(b'atomic(journal_path,journal)',out)
  with self.assertRaises(ValueError):build(out)

 def test_integrated_plan_defers_before_slot_without_journal_or_source_false(self):
  with tempfile.TemporaryDirectory() as tmp:
   root,ns=self.setup_case(tmp,AT)
   ns['prepare_slots28']=lambda plan,root,journal,now:slots.prepare(plan,root,journal,now,policy(),{'occurrences':{}},PC)
   args=self.args();args.action='plan';args.dry_run=True;args.at=AT.isoformat()
   with contextlib.redirect_stdout(io.StringIO()) as output:self.assertEqual(ns['run'](args),0)
   plan=json.loads(output.getvalue().split('\n',1)[1]);j=next(j for j in plan['jobs'] if j['job']=='reply-drafts-morning')
   self.assertTrue(j['has_work']);self.assertFalse(j['claude_has_work']);self.assertEqual(j['dispatchState'],'delegated-awaiting-PC')
   self.assertFalse((root/'output/gate/shift-journal.json').exists())

 def test_claim_entry_rejects_early_Claude_and_creates_no_journal(self):
  with tempfile.TemporaryDirectory() as tmp:
   root,ns=self.setup_case(tmp,AT)
   ns['prepare_slots28']=lambda plan,root,journal,now:slots.prepare(plan,root,journal,AT,policy(),{'occurrences':{}},PC)
   # Freeze only this handler's clock; no CLI --at in a live claim path.
   class Clock(datetime):
    @classmethod
    def now(cls,tz=None):return AT
   ns['datetime']=Clock
   with contextlib.redirect_stdout(io.StringIO()):self.assertEqual(ns['run'](self.args()),3)
   self.assertFalse((root/'output/gate/shift-journal.json').exists())

 def test_post_grace_handoff_actual_start_and_claim_id_completion_keep_original_slot(self):
  with tempfile.TemporaryDirectory() as tmp:
   now=AT.replace(hour=12,minute=50);root,ns=self.setup_case(tmp,now)
   first={'date':AT.date().isoformat(),'checked_at':AT.isoformat(),'jobs':[{'job':'reply-drafts-morning','shift':'morning','has_work':True,'procedure':'gate/procedures/reply-drafts24.txt'}]}
   _,ledger=slots.routing(first,policy(),{'occurrences':{}},{},AT,PC)
   ns['prepare_slots28']=lambda plan,root,journal,ref:slots.prepare(plan,root,journal,now,policy(),ledger,PC)
   class Clock(datetime):
    @classmethod
    def now(cls,tz=None):return now
   ns['datetime']=Clock
   args=self.args();args.shift='midday';args.job='pc-handoff:2026-12-17|reply-drafts|05:40'
   with contextlib.redirect_stdout(io.StringIO()) as output:self.assertEqual(ns['run'](args),0)
   claim=json.loads(output.getvalue());self.assertEqual(claim['occurrence'],'2026-12-17|reply-drafts|05:40')
   path=root/'output/gate/shift-journal.json';doc=json.loads(path.read_text())
   self.assertEqual(sum(e['status']=='started' for e in doc['events']),1)
   args.phase='done';args.claim_id=claim['claimId'];self.assertEqual(ns['run'](args),0)
   self.assertEqual(PC.latest(json.loads(path.read_text()),claim['occurrence'])['status'],'done')

if __name__=='__main__':unittest.main()
