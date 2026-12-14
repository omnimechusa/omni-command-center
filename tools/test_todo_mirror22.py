import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

spec = importlib.util.spec_from_file_location('mirror22', Path(__file__).with_name('todo-mirror22.py'))
mirror = importlib.util.module_from_spec(spec)
spec.loader.exec_module(mirror)


class MirrorTests(unittest.TestCase):
    def test_projection_preserves_source_age_and_all_lists(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'assistant').mkdir()
            value = {'asOf': '2026-12-01T00:00:00Z', 'lists': [
                {'list': {'displayName': 'Tom Current To Do', 'id': 'tom'}, 'tasks': [{'id': 'task', 'body': {'content': 'Keep'}}]},
                {'list': {'displayName': 'Waiting on others', 'id': 'waiting'}, 'tasks': []}]}
            source = root / 'assistant/todo-snapshot.json'
            source.write_text(json.dumps(value), encoding='utf-8')
            mirror.publish(root)
            saved = json.loads((root / 'boards/cc/todo-mirror.json').read_text(encoding='utf-8'))
            self.assertEqual(saved['asOf'], value['asOf'])
            self.assertEqual(saved['lists'], value['lists'])
            self.assertEqual(json.loads(source.read_text(encoding='utf-8')), value)

    def test_invalid_source_preserves_last_good(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            (root / 'assistant').mkdir()
            target = root / 'boards/cc/todo-mirror.json'
            target.parent.mkdir(parents=True)
            target.write_text('{"lastGood":true}', encoding='utf-8')
            (root / 'assistant/todo-snapshot.json').write_text('{"asOf":"2026-12-01","lists":[]}', encoding='utf-8')
            with self.assertRaises(ValueError):
                mirror.publish(root)
            self.assertEqual(target.read_text(encoding='utf-8'), '{"lastGood":true}')


if __name__ == '__main__':
    unittest.main()
