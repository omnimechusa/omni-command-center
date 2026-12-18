import unittest,tempfile,json,sys
from pathlib import Path
from datetime import datetime,timezone
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
import project_docs26 as p

class ProjectDocs(unittest.TestCase):
 def test_exact_documents_and_live_rules_copy_no_other_project_state(self):
  with tempfile.TemporaryDirectory() as root:
   projects=[{'uuid':str(i),'name':name} for i,name in enumerate(p.TARGETS)]
   def get(path):
    if path=='/projects':return projects
    ident=path.split('/')[2];name=projects[int(ident)]['name']
    if path.endswith('/docs'):return [{'file_name':'claude/'+n,'content':'Actual '+n} for n in p.TARGETS[name]]+[{'file_name':'claude/secret-unrequested.md','content':'Do not copy'}]
    return {'name':name,'prompt_template':'Live project rules'}
   result=p.publish(root,get,datetime(2026,12,16,tzinfo=timezone.utc));self.assertTrue(result['ok'])
   files=list((Path(root)/'gate/project-docs').rglob('*.md'));expected={name+'/'+n for name,names in p.TARGETS.items()for n in names if n.endswith('.md')};self.assertEqual({f.relative_to(Path(root)/'gate/project-docs').as_posix()for f in files},expected);self.assertFalse(any('unrequested' in f.name for f in files))
   info=json.loads((Path(root)/'gate/project-docs/Proposal Engine/project-info.json').read_text());self.assertEqual(info['prompt_template'],'Live project rules')

 def test_missing_required_doc_preserves_project_last_good(self):
  with tempfile.TemporaryDirectory() as root:
   target=Path(root)/'gate/project-docs/Permit Application Agent/WEEKLY-CHECK-V5.md';target.parent.mkdir(parents=True);target.write_text('Last good')
   def get(path):return [{'name':n,'uuid':str(i)} for i,n in enumerate(p.TARGETS)] if path=='/projects' else []
   result=p.publish(root,get);self.assertFalse(result['ok']);self.assertEqual(target.read_text(),'Last good')
