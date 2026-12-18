import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_patch28 import paragraph_catalog,bind_paragraph_edits
from fk_pipeline import apply_exact_edits
from policy import Blocked
class ParagraphPatchTests(unittest.TestCase):
    def test_host_ID_preserves_all_unedited_bytes_and_blank_separators(self):
        old='# FAKE\n\nFAKE old scope.\n\n## History\nFAKE untouched history.\n';catalog=paragraph_catalog(old)
        edits=bind_paragraph_edits([{'paragraphId':'P2','after':'FAKE corrected scope.\n','sourceIds':['s1']}],catalog)
        new=apply_exact_edits(old,edits,{'s1'})
        self.assertEqual(new,old.replace('FAKE old scope.','FAKE corrected scope.'))
    def test_unknown_or_duplicate_ID_never_becomes_guessed_coordinates(self):
        catalog=paragraph_catalog('# FAKE\nFAKE body.\n');edit={'paragraphId':'P999','after':'FAKE','sourceIds':['s1']}
        with self.assertRaises(Blocked):bind_paragraph_edits([edit],catalog)
        edit['paragraphId']='P1'
        with self.assertRaises(Blocked):bind_paragraph_edits([edit,edit],catalog)
if __name__=='__main__':unittest.main()
