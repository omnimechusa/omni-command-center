"""RAW27 containment regression. All fixtures stay under local C:/OmniAgent."""
import importlib.util
import json
from pathlib import Path
import sys
import unittest
import uuid
from unittest.mock import patch

PC=Path(__file__).parent/'pc27'
sys.path.insert(0,str(PC))
import raw_state27 as raw
import idea_sources27 as ideas


class RawLocalTests(unittest.TestCase):
    def setUp(self):
        self.root=Path('C:/OmniAgent/raw27-fix/tests')/uuid.uuid4().hex
        self.root.mkdir(parents=True)

    def test_live_root_never_resolves_into_sync(self):
        root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
        self.assertEqual(raw.raw_folder(root),Path('C:/OmniAgent/local-data/raw27'))
        self.assertEqual(raw.resolve_raw(root,'boards/parking/raw27/a.json'),raw.raw_folder(root)/'a.json')

    def test_complete_staging_and_indexes_are_local(self):
        note={'id':'fixture-note','text':'An idea for the fixture'}
        with patch.object(ideas,'notes',return_value={'notes':[note],'complete':True,'errors':[]}), patch.object(ideas,'sms',return_value={'messages':[],'complete':True}):
            result=ideas.run(self.root,backup_root=self.root/'no-backup')
        self.assertGreater(result['items'],0)
        self.assertFalse((self.root/'boards/parking/raw27').exists())
        staged=raw.load(self.root)
        self.assertEqual(staged['items'].keys(),raw.manifest(self.root)['items'].keys())
        for row in staged['items'].values():
            self.assertTrue(raw.resolve_raw(self.root,row['path']).is_file())
        self.assertTrue(raw.local_path(self.root).is_file())

    def test_legacy_linked_page_paths_survive_local_move(self):
        folder=raw.raw_folder(self.root)
        folder.mkdir(parents=True)
        (folder/'index.json').write_text(json.dumps({'schemaVersion':2,'indexes':[{'firstPage':'boards/parking/raw27/page.json'}]}))
        (folder/'page.json').write_text(json.dumps({'items':{'fixture':{'source':'test'}},'next':None}))
        self.assertEqual(raw.load(self.root)['items']['fixture']['source'],'test')
        self.assertFalse((self.root/'boards/parking/raw27').exists())


if __name__=='__main__':unittest.main()
