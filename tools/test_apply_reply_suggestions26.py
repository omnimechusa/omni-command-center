import unittest,tempfile,sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
import apply_reply_suggestions26 as apply
class ReviewedReplies(unittest.TestCase):
 def test_detail_path_cannot_read_outside_packet_directory(self):
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp);apply.write(root/'boards/cc/replyq-packets.json',{'docs':{'p':{'detailPath':'outside.json'}}})
   with self.assertRaisesRegex(ValueError,'source directory'):apply.run(root,{'p':{}})
 def test_readback_protects_existing_reply_and_marks_only_reviewed_packet(self):
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp);base=root/'boards/cc';base.mkdir(parents=True)
   source={'id':'p','imid':'<source>','gid':'message','subject':'Fixture','sourceHash':'same','from':{'name':'Person','email':'person@example.test'},'status':'waiting'}
   apply.write(base/'replyq-packets.json',{'docs':{'p':source,'protected':{**source,'imid':'<tom>'}}})
   apply.write(base/'replyq.json',{'docs':{'tom':{'imid':'<tom>','draft':'Tom wrote this!'}}})
   decision={'sourceHash':'same','draft':'I will check and get back to you!','gist':'A real answer needs one fact.'}
   result=apply.run(root,{'p':decision,'protected':decision});self.assertEqual(result['draftsWritten'],1);self.assertEqual(result['protectedExisting'],1)
   queue=apply.read(base/'replyq.json',{})['docs'];self.assertEqual(queue['tom']['draft'],'Tom wrote this!');self.assertEqual(queue['p']['draft'],decision['draft']);self.assertEqual(result['mailWrites'],0)
 def test_changed_or_unreviewed_source_and_blank_templates_are_refused(self):
  for changes in [{'sourceHash':'new'},{'contextRequired':'read source'}]:
   with tempfile.TemporaryDirectory() as temp:
    root=Path(temp);apply.write(root/'boards/cc/replyq-packets.json',{'docs':{'p':{'sourceHash':'same',**changes}}})
    with self.assertRaises(ValueError):apply.run(root,{'p':{'sourceHash':'same','draft':'A complete reply!','gist':'Context'}})
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp);apply.write(root/'boards/cc/replyq-packets.json',{'docs':{'p':{'sourceHash':'same'}}})
   with self.assertRaises(ValueError):apply.run(root,{'p':{'sourceHash':'same','draft':'Approved for [date]','gist':'Context'}})
