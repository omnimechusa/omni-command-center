"""Use temporary sample posts only; no provider requests or real queue writes."""
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch, Mock
import contentpush as content
import contentpush_meta as meta

class MetaWaitTests(unittest.TestCase):
    def test_missing_credentials_wait_without_posting_and_preserve_other_docs(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'posts.json'
            tomorrow=(datetime.now(timezone.utc)+timedelta(days=2)).strftime('%Y-%m-%d')
            other={'status':'pending','title':'sample untouched'}
            path.write_text(json.dumps({'docs':{'sample-fb':{'status':'approved','date':tomorrow,'time':'7:00 AM',
                'channel':'Facebook','title':'sample','body':'Sample post'},'other':other}}))
            settings={key:'' for key in content.SETTINGS}
            status={}
            with patch.object(meta,'request') as request:
                meta.run(content,path,settings,status,False)
                request.assert_not_called()
            docs=json.loads(path.read_text())['docs']
            self.assertEqual(docs['sample-fb']['status'],'waiting on Meta token')
            self.assertNotIn('scheduledIn',docs['sample-fb'])
            self.assertEqual(docs['other'],other)
            self.assertEqual(len(status['metaMissing']),3)
            self.assertEqual(len(content.classify(docs,content.now())[0]),1)

    def test_buffer_does_not_receive_social_post_when_meta_missing(self):
        with tempfile.TemporaryDirectory() as folder:
            path=Path(folder)/'posts.json'
            tomorrow=(datetime.now(timezone.utc)+timedelta(days=2)).strftime('%Y-%m-%d')
            path.write_text(json.dumps({'docs':{'sample-ig':{'status':'approved','date':tomorrow,'time':'7:00 AM',
                'channel':'Instagram','title':'sample','body':'Sample post'}}}))
            settings={key:'' for key in content.SETTINGS}
            settings.update(BUFFER_API_KEY='sample-key',BUFFER_ORGANIZATION_ID='sample-org')
            status={}
            with patch.object(content,'Buffer') as client, patch.object(content,'discover',return_value=({}, {'source':'api'})):
                content.run(path,settings,status,False)
                client.return_value.create.assert_not_called()
            self.assertEqual(json.loads(path.read_text())['docs']['sample-ig']['status'],'waiting on Meta token')

if __name__=='__main__':unittest.main()
