"""Pure central-rule patch tests. Never activates or calls Azure/Graph."""
import importlib.util,unittest
from pathlib import Path
path=Path(__file__).resolve().parents[2]/'tools/pc28/cloud_claim_production28.py'
spec=importlib.util.spec_from_file_location('production_claim_fixture28',path);module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
class ProductionPatchTests(unittest.TestCase):
    def test_job_list_preserved_byte_for_byte_with_bom_and_crlf(self):
        source=b'\xef\xbb\xbfNative shift\r\nPROCEDURES: unchanged\r\nold rule preserved\r\n==== JOB LIST\r\nFAKE job and schedule\r\n'
        result=module.patch_rules(source)
        self.assertEqual(source[source.index(b'==== JOB LIST'):],result[result.index(b'==== JOB LIST'):])
        self.assertTrue(result.startswith(b'\xef\xbb\xbf'));self.assertIn(b'old rule preserved',result)
        self.assertNotIn(b'\n',result.replace(b'\r\n',b''));self.assertIn(b'completedProgressSequence=prior+1',result)
        with self.assertRaises(ValueError):module.patch_rules(result)
    def test_unrecognized_boundary_refused(self):
        with self.assertRaises(ValueError):module.patch_rules(b'PROCEDURES: unchanged\nno actual job list\n')
if __name__=='__main__':unittest.main()
