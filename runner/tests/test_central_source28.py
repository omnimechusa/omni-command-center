"""Repo-owned exact central source, never import/fire its host entrypoint.

The binding was captured from installed source after credential-literal checks.
CI checks that exact CRLF or Git LF byte identity and every function AST; pure
routing tests compile the actual functions and use actual repo consumer/slots.
"""
import ast
import copy
from datetime import datetime,timedelta
import hashlib
import importlib.util
import json
from pathlib import Path
import sys
import unittest
from zoneinfo import ZoneInfo

RUNNER=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(RUNNER/'src'))
import consumer28
path=RUNNER.parent/'tools/pc28/fallback_pc_slots28.py'
spec=importlib.util.spec_from_file_location('portable_central_slots28',path)
slots=importlib.util.module_from_spec(spec);spec.loader.exec_module(slots)
SOURCE=RUNNER/'integration/shifts_central28.py'
BINDING=RUNNER/'integration/shifts-central28-binding.json'


class CentralSource(unittest.TestCase):
    def setUp(self):
        self.raw=SOURCE.read_bytes();self.tree=ast.parse(self.raw.decode('utf-8-sig'))
        self.binding=json.loads(BINDING.read_text('utf-8'))
        self.at=datetime(2026,12,17,5,30,tzinfo=ZoneInfo('America/Los_Angeles'))

    def central(self):
        functions=[n for n in self.tree.body if isinstance(n,ast.FunctionDef) and n.name in ('remaining','dispatch','gate_status')]
        scope={'slot_remaining28':slots.remaining,'remaining_jobs':consumer28.remaining_jobs,
            'slot_consumer28':lambda:consumer28,'datetime':datetime,'timedelta':timedelta,
            'PT':self.at.tzinfo}
        exec(compile(ast.Module(body=functions,type_ignores=[]),'bound-production-central-functions','exec'),scope)
        return scope

    def plan(self):return {'date':self.at.date().isoformat(),'checked_at':self.at.isoformat(),
        'shifts':{'morning':'05:30'},'jobs':[{'job':'reply-drafts-morning','shift':'morning','has_work':True,
            'procedure':'gate/procedures/reply-drafts24.txt'}]}

    def policy(self,opened):return {'reply-drafts':{'eligible':opened,'slots':slots.SLOTS['reply-drafts'],
        'graceMinutes':10,'certificateSHA256':'a'*64,'task':'fixture',
        'releaseReadiness':{'allowed':opened,'reason':'fixture_v62' if opened else 'fixture_public_v61'}}}

    def test_exact_installed_or_git_byte_hash_and_whole_module_AST(self):
        sha=lambda raw:hashlib.sha256(raw).hexdigest()
        self.assertIn(sha(self.raw),(self.binding['installedRawSHA256'],self.binding['canonicalGitLFSHA256']))
        self.assertEqual(sha(ast.dump(self.tree,include_attributes=False).encode()),self.binding['moduleASTSHA256'])
        self.assertTrue(self.binding['localSnapshotExactBytesEqualInstalled'])

    def test_every_installed_function_AST_is_bound(self):
        actual={n.name:hashlib.sha256(ast.dump(n,include_attributes=False).encode()).hexdigest()
            for n in self.tree.body if isinstance(n,(ast.FunctionDef,ast.AsyncFunctionDef))}
        self.assertEqual(actual,self.binding['functionsASTSHA256'])
        self.assertIn('dispatch',actual);self.assertIn('remaining',actual)

    def test_repo_fallback_source_matches_installed_byte_and_AST_binding(self):
        path=RUNNER.parent/'tools/pc28/fallback_pc_slots28.py'
        raw=path.read_bytes();binding=json.loads((RUNNER/'integration/fallback-pc-slots28-binding.json').read_text('utf-8'))
        sha=lambda value:hashlib.sha256(value).hexdigest()
        self.assertIn(sha(raw),(binding['installedRawSHA256'],binding['canonicalGitLFSHA256']))
        tree=ast.parse(raw.decode('utf-8-sig'))
        self.assertEqual(sha(ast.dump(tree,include_attributes=False).encode()),binding['moduleASTSHA256'])
        self.assertEqual({n.name:sha(ast.dump(n,include_attributes=False).encode()) for n in tree.body if isinstance(n,ast.FunctionDef)},binding['functionsASTSHA256'])

    def test_no_credential_material_or_stub_consumer_was_added(self):
        self.assertEqual(self.binding['credentialLiteralScanFindings'],[])
        self.assertNotIn(b'-----BEGIN '+b'PRIVATE KEY-----',self.raw)
        imports=[n.module for n in self.tree.body if isinstance(n,ast.ImportFrom)]
        self.assertIn('consumer28',imports);self.assertIn('fallback_pc_slots28',imports)

    def test_actual_closed_release_remains_Claude_eligible_without_START(self):
        journal={'events':[]};before=copy.deepcopy(journal)
        plan,ledger=slots.routing(self.plan(),self.policy(False),{},journal,self.at,consumer28)
        self.assertEqual(self.central()['remaining'](plan,journal,'morning'),['reply-drafts-morning'])
        self.assertEqual(journal,before)
        self.assertEqual(self.central()['dispatch'](plan,journal,'morning',{},dry=True),
            ('WOULD fire initial shift',['reply-drafts-morning']))
        self.assertTrue(plan['jobs'][0]['claude_has_work']);self.assertFalse(ledger.get('occurrences'))
        self.assertEqual(journal['events'],[])
        self.assertEqual(journal['dispatch'][plan['date']]['morning']['attempts'],0)

    def test_actual_open_release_reserves_future_PC_without_START_or_fire(self):
        journal={'events':[]}
        plan,ledger=slots.routing(self.plan(),self.policy(True),{},journal,self.at,consumer28)
        central=self.central()
        self.assertEqual(central['remaining'](plan,journal,'morning'),[])
        self.assertEqual(journal,{'events':[]})
        self.assertEqual(central['dispatch'](plan,journal,'morning',{},dry=True),('skipped_empty',[]))
        self.assertTrue(ledger['occurrences']);self.assertEqual(journal['events'],[])
        self.assertEqual(journal['dispatch'][plan['date']]['morning']['attempts'],0)

    def test_actual_gate_fails_open_unless_fresh_complete_empty(self):
        central=self.central()
        central['read']=lambda path:{'checked_at':self.at.isoformat(),'complete':True,'has_work':False}
        self.assertFalse(central['gate_status']('fixture-not-a-file',self.at)['has_work'])
        central['read']=lambda path:{'checked_at':(self.at-timedelta(hours=3)).isoformat(),'complete':True,'has_work':False}
        self.assertTrue(central['gate_status']('fixture-not-a-file',self.at)['has_work'])


if __name__=='__main__':unittest.main()
