from pathlib import Path
import unittest
from install_trigger_prelude28 import amend,MARKER,PRELUDE

class Prelude(unittest.TestCase):
    def test_only_adds_prelude_preserves_crlf_bom_all_rules_and_entire_joblist(self):
        original=b'\xef\xbb\xbfHeader\r\nGATE AND JOURNAL - read before any job.\r\n4. Shared claims stay\r\n==== JOB LIST (fixture) ====\r\nall original entries\r\n'
        result=amend(original)
        addition=PRELUDE.replace('\n','\r\n').encode()
        self.assertEqual(result.replace(addition,b'',1),original)
        self.assertEqual(result[result.index(b'==== JOB LIST'):],original[original.index(b'==== JOB LIST'):])
        self.assertEqual(result.count(MARKER.encode()),1)
        self.assertLess(result.index(MARKER.encode()),result.index(b'GATE AND JOURNAL'))

    def test_no_duplicate_or_unrecognized_source_overwrite(self):
        original=b'GATE AND JOURNAL - read before any job.\n==== JOB LIST ====\nkeep\n'
        with self.assertRaises(ValueError):amend(amend(original))
        with self.assertRaises(ValueError):amend(b'changed file without expected anchor')

    def test_contract_has_real_all_page_completeness_unknowns_and_pending_first_write(self):
        for required in ['ALL pages','complete=false','Unknown','null','schemaVersion','generatedAt',
                         'last_run','fired_at','finished_at','failure_reason','30 minutes','7 distinct','256',
                         '14 days','NEVER','05:30 PT']:
            self.assertIn(required.lower(),PRELUDE.lower())
        self.assertIn('first actual metadata write/readback remains pending',PRELUDE)
        self.assertIn('No configuration, prompts',PRELUDE)

if __name__=='__main__':unittest.main()
