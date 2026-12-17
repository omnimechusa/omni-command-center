import sys,unittest
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
from fk_diff28 import historical_delta
class ExactDeltaTests(unittest.TestCase):
    def test_changed_numbers_insertions_and_deleted_holds_are_all_present(self):
        old='# FAKE\nFAKE clearance 8 ft.\nFAKE HOLD.\nFAKE unchanged.\n';new='# FAKE\nFAKE clearance 10 ft.\nFAKE unchanged.\nFAKE new route.\n'
        delta=historical_delta(old,new,context=0);before=''.join(x['text'] for h in delta['hunks'] for x in h['beforeLines']);after=''.join(x['text'] for h in delta['hunks'] for x in h['afterLines'])
        self.assertIn('8 ft',before);self.assertIn('HOLD',before);self.assertIn('10 ft',after);self.assertIn('new route',after);self.assertTrue(delta['allChangedLinesIncluded']);self.assertFalse(delta['equalSpansReviewedByModel'])
    def test_exact_equal_input_needs_no_model_hunks(self):
        text='FAKE equal\n'*1000;delta=historical_delta(text,text);self.assertEqual(delta['hunks'],[]);self.assertEqual(delta['equalSpans'][0]['lines'],1000)
    def test_identical_words_with_changed_whitespace_remain_visible(self):
        self.assertTrue(historical_delta('FAKE  1 in.\n','FAKE 1 in.\n')['hunks'])
if __name__=='__main__':unittest.main()
