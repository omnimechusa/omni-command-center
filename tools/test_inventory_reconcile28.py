"""Preservation gate exits nonzero for a missing home, not just a JSON warning."""
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest


class InventoryExitTests(unittest.TestCase):
    def run_gate(self, directory, exists):
        root = Path(directory)
        item = root/'named-output.txt'
        if exists:
            item.write_text('fixture', encoding='utf-8')
        baseline = root/'baseline.json'
        baseline.write_text(json.dumps({'outputFiles': [{
            'sourcePath': str(item), 'rowKey': 'fixture', 'bytes': 7}]}), encoding='utf-8')
        result = subprocess.run([
            sys.executable, str(Path(__file__).with_name('reconcile-inventory28.py')),
            '--baseline', str(baseline), '--private-out', str(root/'private.json'),
            '--public-out', str(root/'public.json')], capture_output=True, text=True)
        return result, json.loads((root/'public.json').read_text('utf-8'))

    def test_missing_home_fails_process(self):
        with tempfile.TemporaryDirectory() as directory:
            result, report = self.run_gate(directory, False)
            self.assertEqual(result.returncode, 1, result.stderr)
            self.assertEqual(report['counts'], {'unresolved-stat-error': 1})
            self.assertFalse(report['functionalParityCertified'])

    def test_retained_home_passes_without_claiming_behavior(self):
        with tempfile.TemporaryDirectory() as directory:
            result, report = self.run_gate(directory, True)
            self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(report['counts'], {'retained-home': 1})
            self.assertFalse(report['functionalParityCertified'])


if __name__ == '__main__':
    unittest.main()
