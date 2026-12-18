"""Synthetic tests only; no installed plugins, private rules, or network."""
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
import zipfile

spec = importlib.util.spec_from_file_location('package_plugin28', Path(__file__).with_name('package-plugin28.py'))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PluginPackageTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.source = self.root/'source'
        (self.source/'.claude-plugin').mkdir(parents=True)
        (self.source/'.claude-plugin/plugin.json').write_text(json.dumps({'name': 'sample-kit', 'version': '1.0.0'}), encoding='utf-8')
        self.skill = self.source/'skills/sample/SKILL.md'
        self.skill.parent.mkdir(parents=True)
        self.skill.write_text('---\nname: sample\ndescription: Make a synthetic sample.\n---\n\nFirst instruction.\nRequired sample block.\n', encoding='utf-8')

    def test_roundtrip_is_deterministic_preserves_resources_and_source(self):
        resource = self.skill.parent/'data.bin'
        resource.write_bytes(b'\x00\x01fixture')
        before = module.source_files(self.source)
        one = module.package(self.source, self.root/'one.plugin')
        two = module.package(self.source, self.root/'two.plugin', baseline=self.root/'one.plugin')
        self.assertEqual(one['sha256'], two['sha256'])
        self.assertEqual(one['skillCount'], 1)
        self.assertEqual(module.archive_files(self.root/'one.plugin'), before)
        self.assertEqual(module.source_files(self.source), before)

    def test_baseline_removal_fails_before_output_creation(self):
        previous = dict(module.source_files(self.source))
        previous['preserve.txt'] = b'sample'
        with self.assertRaisesRegex(module.PackageError, 'removed'):
            module.validate(module.source_files(self.source), previous)

    def test_duplicate_or_multiline_frontmatter_rejected_without_value_echo(self):
        for fragment in ['description: first\ndescription: private-synthetic-marker', 'description: >\n  multiple\n  lines']:
            self.skill.write_text('---\nname: sample\n'+fragment+'\n---\nBody\n', encoding='utf-8')
            with self.assertRaises(module.PackageError) as failure:
                module.validate(module.source_files(self.source))
            self.assertNotIn('private-synthetic-marker', str(failure.exception))

    def test_external_rules_enforce_block_first_instruction_and_description(self):
        rules = {'required_body_blocks': [{'skills': ['sample'], 'text': 'Required sample block.'}], 'first_body_prefixes': {'sample': 'First instruction.'}, 'exact_descriptions': {'sample': 'Make a synthetic sample.'}}
        self.assertEqual(module.validate(module.source_files(self.source), rules=rules)['skillCount'], 1)
        rules['first_body_prefixes']['sample'] = 'Different first instruction.'
        with self.assertRaises(module.PackageError):
            module.validate(module.source_files(self.source), rules=rules)

    def test_json_example_validated_against_external_schema(self):
        schema = self.root/'schema.json'
        schema.write_text(json.dumps({'type': 'object', 'additionalProperties': False, 'required': ['count'], 'properties': {'count': {'type': 'integer'}}}), encoding='utf-8')
        original = self.skill.read_text(encoding='utf-8')
        rules = {'json_examples': [{'skill': 'sample', 'schema_path': str(schema)}]}
        for example, valid in [(' {"count": 2}', True), ('{"count":"wrong"}', False)]:
            self.skill.write_text(original+'\n```json\n'+example+'\n```\n', encoding='utf-8')
            if valid:
                self.assertEqual(module.validate(module.source_files(self.source), rules=rules)['examplesValidated'], 1)
            else:
                with self.assertRaises(module.PackageError):
                    module.validate(module.source_files(self.source), rules=rules)

    def test_archive_traversal_and_duplicate_members_rejected(self):
        for names in [['../escape', '.claude-plugin/plugin.json'], ['A.txt', 'a.txt', '.claude-plugin/plugin.json']]:
            target = self.root/('bad'+str(len(names))+'.plugin')
            with zipfile.ZipFile(target, 'w') as stream:
                for name in names:
                    stream.writestr(name, '{}')
            with self.assertRaises(module.PackageError):
                module.archive_files(target)

    def test_no_existing_output_overwrite_or_source_output(self):
        existing = self.root/'existing.plugin'
        existing.write_bytes(b'original')
        for output in [existing, self.source/'new.plugin']:
            with self.assertRaises(module.PackageError):
                module.package(self.source, output)
        self.assertEqual(existing.read_bytes(), b'original')


if __name__ == '__main__':
    unittest.main()
