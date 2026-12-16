import unittest,tempfile,json,sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
from photo_trace26 import run

class PhotoTrace(unittest.TestCase):
 def test_existing_ids_preserved_and_only_real_images_indexed(self):
  with tempfile.TemporaryDirectory() as temp:
   folder=Path(temp)/'boards/content';folder.mkdir(parents=True)
   target=folder/'phototrace.json';target.write_text(json.dumps({'files':{'old':{'item':'retained'}}}))
   for name in ['photo-old.jpg','photo-fresh.jpg','photo-ignore.txt']:(folder/name).write_bytes(b'fixture')
   self.assertEqual(run(temp)['added'],1)
   data=json.loads(target.read_text());self.assertEqual(data['files']['old']['item'],'retained')
   self.assertTrue(data['files']['fresh']['item'].endswith('photo-fresh.jpg'))
   self.assertEqual(run(temp)['added'],0)
