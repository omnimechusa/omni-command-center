import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_mailtext28 import mail_body_text
class MailTextTests(unittest.TestCase):
    def test_whole_HTML_body_keeps_numbers_qualifiers_table_and_quoted_thread(self):
        raw='<html><head><style>FAKE layout CSS</style></head><body><p>FAKE opening 24<b>x</b>30 &amp; 1/2 in.</p><table><tr><th>Clearance</th><td>10 ft</td></tr></table><blockquote><p>FAKE prior hold until approval.</p></blockquote></body></html>'
        text=mail_body_text({'contentType':'HTML','content':raw})
        self.assertIn('24x30 & 1/2 in.',text);self.assertIn('Clearance',text);self.assertIn('10 ft',text);self.assertIn('prior hold until approval.',text);self.assertNotIn('layout CSS',text)
    def test_long_single_HTML_line_is_not_truncated_and_has_usable_evidence_lines(self):
        words=['FAKE'+str(i) for i in range(1000)];text=mail_body_text({'contentType':'html','content':'<p>'+' '.join(words)+'</p>'})
        self.assertEqual(text.split(),words);self.assertGreater(len(text.splitlines()),10)
    def test_plaintext_remains_exact_and_missing_body_rejected(self):
        raw='FAKE table\t1/2 in.\r\nFAKE quote.\n';self.assertEqual(mail_body_text({'contentType':'text','content':raw}),raw)
        with self.assertRaises(ValueError):mail_body_text({'contentType':'html'})
if __name__=='__main__':unittest.main()
