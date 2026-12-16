import unittest,sys,types,importlib.util
from pathlib import Path
from datetime import date
from unittest.mock import patch

class DispatchProjection(unittest.TestCase):
 def test_canonical_names_and_unknown_survive_ui_overlay(self):
  runtime=types.ModuleType('runtime21')
  for key in ('AGENT','OUTPUT','SYNC'):setattr(runtime,key,Path('fixture'))
  for key in ('atomic','fail','lock','log','read'):setattr(runtime,key,lambda *a,**k:None)
  with patch.dict(sys.modules,{'runtime21':runtime}):
   spec=importlib.util.spec_from_file_location('projection26',Path(__file__).parent/'pc26/board_views.py');module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
  visits={'docs':{'assigned':{'id':'assigned','scheduledLocal':'2026-12-15T09:00:00-08:00','technicianName':'Primary; Extra','assignmentStatus':'assigned','assignmentSource':'GET /v1/visits/{id}?include=technicians'},'unknown':{'id':'unknown','scheduledLocal':'2026-12-15T10:00:00-08:00','technicianName':'unknown','assignmentStatus':'unknown','assignmentSource':'GET /v1/visits/{id}?include=technicians','submittedBy':{'name':'Author'}}}}
  dispatch=module.dispatch_projection(visits,{}, {},date(2026,12,15))
  ui={'events':[{'id':key,'scheduled_local':'2026-12-15T09:00:00-08:00','people':[{'name':'Old UI name'}]} for key in ('assigned','unknown')],'people':[],'source_updated_at':'2026-12-15','source':'UI'}
  result,_=module.apply_ui_fields(dispatch,{'people':[]},ui,{})
  self.assertEqual([p['name'] for p in result['visits'][0]['people']],['Primary','Extra'])
  self.assertEqual(result['visits'][1]['people'],[])
  self.assertEqual(result['visits'][1]['assignment_status'],'unknown')
  self.assertEqual(result['unknown_assignments'],1)
