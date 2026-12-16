"""Nonlive differential reproductions. AST-extract pure functions; no writer imports."""
import ast, copy, json, re, subprocess, unittest
from datetime import datetime, date, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT=Path(__file__).resolve().parents[1]
def pure(source,names):
    tree=ast.parse(source)
    body=[node for node in tree.body if isinstance(node,ast.FunctionDef) and node.name in names]
    scope={'datetime':datetime,'date':date,'timedelta':timedelta,'PT':ZoneInfo('America/Los_Angeles'),'re':re}
    exec(compile(ast.Module(body=body,type_ignores=[]),'<pure audit fixture>','exec'),scope)
    return scope

class Compatibility27(unittest.TestCase):
    def test_fallback_scope_remains_visible_to_v60(self):
        old=subprocess.check_output(['git','show','5edb09b:tools/pc26/board_views.py'],cwd=ROOT).decode()
        current=(ROOT/'tools/pc26/board_views.py').read_text()
        names={'dispatch_projection','docs','department','local_time','assignments'}
        before,after=pure(old,names),pure(current,names)
        for module in (before,after):module['DEPARTMENTS']=('Commercial Service',)
        visits={'docs':{'v':{'jobId':'j','scheduledLocal':'2026-12-15T09:00:00-08:00','departmentName':'Commercial Service','description':'Original visit instructions'}}}
        jobs={'docs':{'j':{'issueDescription':'Repair fixture compressor','customerPropertyName':'Fixture site'}}}
        args=(visits,{},jobs,date(2026,12,15))
        left=before['dispatch_projection'](*args)['visits'][0]
        right=after['dispatch_projection'](*args)['visits'][0]
        self.assertEqual(left['job_name'],'Repair fixture compressor')
        self.assertEqual(right['job_scope'],'Repair fixture compressor')
        self.assertIn('Repair fixture compressor',right['description'])
        self.assertIn('Original visit instructions',right['description'])

    def test_null_property_does_not_abort_ui_collection(self):
        # Read code as text only. The extracted functions cannot access auth or network.
        old=Path('C:/OmniAgent/round27-backups/buildops_ui.py.before27').read_text(encoding='utf-8-sig')
        patch=(ROOT/'tools/pc27/deployment.patch').read_text()
        oldline=next(x[1:] for x in patch.splitlines() if x.startswith('-    number=job.get'))
        newline=next(x[1:] for x in patch.splitlines() if x.startswith('+    number=job.get'))
        self.assertIn(oldline,old)
        changed=(ROOT/'tools/pc27/buildops_ui.py').read_text()
        names={'normalize_dispatch','epoch','iso','name'}
        before,after=pure(old,names),pure(changed,names)
        for module in (before,after):module['dept']=lambda value:value
        payload={'visits':[{'id':'v','job':{'id':'j','issueDescription':'Repair compressor','property':None},'scheduledFor':1797354000,'departmentName':'Commercial Service'}]}
        self.assertEqual(len(before['normalize_dispatch'](payload,[],{},{},{})),1)
        result=after['normalize_dispatch'](payload,[],{},{},{})
        self.assertEqual(len(result),1)
        self.assertIn('Repair compressor',result[0]['description'])
        self.assertEqual(result[0]['job_name'],'Job #unavailable')

    def test_asked_merge_retains_v60_timestamp(self):
        source=(ROOT/'tools/pc27/leadtime_asked27.py').read_text()
        module=pure(source,{'when','preserve_asked'})
        from datetime import timezone
        module['timezone']=timezone;module['FIELDS']=('etaAskedAt','etaAskedBy','etaAskedDay')
        previous={'etaAskedAt':'2026-12-14T12:00:00Z'}
        loser={'etaAskedAt':'2026-12-15T12:00:00Z'};winner={}
        module['preserve_asked'](winner,loser,previous)
        self.assertEqual(winner['etaAskedAt'],loser['etaAskedAt'])

if __name__=='__main__':unittest.main(verbosity=2)
