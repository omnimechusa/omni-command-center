import importlib.util,pathlib,tempfile,unittest
from unittest.mock import patch
from pypdf.errors import PdfReadError
spec=importlib.util.spec_from_file_location('needs31',pathlib.Path(__file__).with_name('leadtime_needs31.py'));m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class SourceIsolation31(unittest.TestCase):
 def test_bad_pdf_does_not_stop_good_sources_or_mark_bad_as_scanned(self):
  with tempfile.TemporaryDirectory(prefix='r31-source-')as folder:
   root=pathlib.Path(folder);outputs=root/'outputs';outputs.mkdir();projects=root/'projects';projects.mkdir();job=projects/'26111 Example Job';job.mkdir();bad=job/'01 scope.pdf';bad.write_bytes(b'not a valid PDF');good=job/'02 notes.txt';good.write_text('26111 Example Job needs order for a fan')
   extract=m.extract_text
   def reader(path):
    if path==bad:raise PdfReadError('Reached maximum number of tokens per stream.')
    return extract(path)
   with patch.object(m,'extract_text',side_effect=reader),self.assertWarnsRegex(RuntimeWarning,'01 scope.pdf'):
    records,hashes=m.scan_source_files(outputs,projects,['26111 Example Job'],None,{str(bad):'last-good-hash'})
   self.assertEqual(len(records),1);self.assertEqual(records[0]['path'],str(good));self.assertEqual(hashes[str(bad)],'last-good-hash');self.assertIn(str(good),hashes)
if __name__=='__main__':unittest.main()
