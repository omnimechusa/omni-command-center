import os, tempfile, unittest
from pathlib import Path
from unittest.mock import patch
import fk_changed_scan as scan
import fk_project_push as push

class FieldKnowledgeTests(unittest.TestCase):
    def test_lds_bidding_package_and_nested_folder(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp)
            package=root/'Tom Bidding/4Q-2026/12-1-26 LDS Bellevue Church-Apex-Trimble/Controls Manuals'
            package.mkdir(parents=True)
            names=['Installer Manual Rev 7','Programming Manual Rev 6','Construction Manager Guide Rev 1',
                   'Form P Rev 7','Form S Rev 7','Form D Rev 7','Form Q Rev 7','Form U Rev 7','Form R Rev 7']
            for name in names:
                p=package/('26154 LDS '+name+'.pdf');p.write_bytes(b'pdf');os.utime(p,(200,200))
            other=package/'26199 Unawarded Installer Manual.pdf';other.write_bytes(b'pdf')
            found=scan.bidding_changes(str(root),{'26154':100})
            self.assertEqual(len(found['26154']),9)
            self.assertNotIn('26199',found)
            self.assertFalse(scan.bidding_changes(str(root),{'26154':300}))
            nested=root/'active/Supporting Files/Project Manual/deep'
            nested.mkdir(parents=True);(nested/'manual.docx').write_bytes(b'x')
            self.assertEqual(len(list(scan.field_files(str(root/'active')))),1)
    def test_gate_and_existing_names(self):
        for text in ['$123','$ 123','password=secret','API key: abc','Bearer abcdefgh','-----BEGIN PRIVATE KEY-----']:
            self.assertIsNotNone(push.unsafe(text))
        self.assertIsNone(push.unsafe('Ask the office to reset the password. Manual set Rev 12'))
        self.assertEqual(push.target_name('jobs/26154 LDS.md',[{'file_name':'Jobs/26154 LDS.md'}]),'Jobs/26154 LDS.md')
    def test_gate_blocks_write(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);bad=root/'bad.md';bad.write_text('password=do-not-upload')
            class Client:
                calls=[]
                def call(self,method,path,body=None):
                    self.calls.append(method)
                    if path=='/projects':return [{'name':'Field Knowledge Sharing','uuid':'p'}]
                    if path.endswith('/docs'):return []
                    return {'prompt_template':'instructions'}
            with patch.object(push,'Client',Client),patch.object(push,'sources',return_value=[('jobs/bad.md',bad)]),patch.object(push,'STATUS',root/'status.json'),patch.object(push,'HERE',root):
                self.assertEqual(push.run(),1)
            self.assertNotIn('POST',Client.calls);self.assertNotIn('PATCH',Client.calls)

if __name__=='__main__':unittest.main()
