import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
from datetime import datetime, timedelta, timezone
import contentpush as content
import contentpush_meta as meta
import policy33

class Content33Tests(unittest.TestCase):
    def test_aliases_resolve_exact_approved_files_and_missing_image_never_falls_back_to_text(self):
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp);(p/'photo-actual.jpg').write_bytes(b'approved-image')
            (p/'photofiles.json').write_text(json.dumps({'files':{'shown':'photo-actual.jpg'}}))
            row={'body':'Approved copy','photo':'shown.webp','photos':['shown.webp']}
            _,files,missing=content.post_content(row,p)
            self.assertEqual([f.name for f in files],['photo-actual.jpg']);self.assertFalse(missing)
            (p/'phototrace.json').write_text(json.dumps({'files':{'trace-only':{'name':'photo-actual.jpg'}}}))
            self.assertEqual(content.post_content({'body':'Copy','photo':'trace-only.webp'},p)[1][0].name,'photo-actual.jpg')
            row['photos'].append('missing.jpg');_,files,missing=content.post_content(row,p)
            self.assertFalse(files);self.assertEqual(missing,['missing.jpg'])
            (p/'photofiles.json').write_text(json.dumps({'files':{'shown':'../outside.jpg'}}))
            with self.assertRaises(content.PushError):content.post_content(row,p)

    def test_approval_survives_stale_writer_but_changed_copy_requires_review(self):
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp);row={'body':'Reviewed copy','status':'pending'}
            decision={'digest':policy33.digest(row),'at':'2026-12-18T01:00:00Z','patch':{'status':'approved'}}
            (p/'approvals.json').write_text(json.dumps({'docs':{'sample':decision}}))
            self.assertEqual(policy33.rows({'sample':row},p)['sample']['status'],'approved')
            self.assertEqual(policy33.rows({'sample':{**row,'body':'New copy'}},p)['sample']['status'],'pending')
            self.assertEqual(policy33.rows({'sample':{**row,'reviewedAt':'2026-12-19T01:00:00Z'}},p)['sample']['status'],'pending')
            self.assertEqual(policy33.rows({'sample':{**row,'reapprovalRequiredAt':'2026-12-19T01:00:00Z'}},p)['sample']['status'],'pending')

    def test_meta_attaches_every_mapped_photo_to_unpublished_future_schedule(self):
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp);future=datetime.now(timezone.utc)+timedelta(days=2)
            row={'body':'Reviewed text','status':'approved','date':future.date().isoformat(),'time':'12:30 PM','channel':'Facebook','photos':['one.jpg','two.jpg']}
            for n in ['one','two']:(p/('photo-'+n+'.jpg')).write_bytes(b'image')
            (p/'photofiles.json').write_text(json.dumps({'files':{'one':'photo-one.jpg','two':'photo-two.jpg'}}))
            q=p/'posts.json';q.write_text(json.dumps({'docs':{'sample':row}}));settings={k:'123' for k in meta.SETTINGS};calls=[]
            def request(s,path,fields=None):
                calls.append((path,fields))
                return {'id':'123_456'} if fields else {'id':'123_456','is_published':False,'scheduled_publish_time':calls[0][1]['scheduled_publish_time']}
            with patch.object(meta,'upload_photo',side_effect=['11','22']) as upload,patch.object(meta,'request',side_effect=request),patch.object(content,'Buffer') as buffer:
                meta.run(content,q,settings,{},False);self.assertEqual(upload.call_count,2);buffer.assert_not_called()
            fields=calls[0][1];self.assertEqual(fields['published'],'false');self.assertEqual(len(json.loads(fields['attached_media'])),2)
            result=json.loads(q.read_text())['docs']['sample'];self.assertEqual(result['status'],'approved');self.assertEqual(result['metaStatus'],'scheduled')

    def test_meta_publication_requires_remote_identity_and_platform_link(self):
        row={'scheduledIn':'meta:123_456','channel':'Facebook'}
        with patch.object(meta,'request',return_value={'id':'123_456','is_published':True,'permalink_url':'https://example.com/posted','created_time':'2026-12-01T12:00:00Z'}):
            self.assertIsNone(meta.confirmed_publication(row,{}))
        with patch.object(meta,'request',return_value={'id':'123_456','is_published':False,'permalink_url':'https://www.facebook.com/posts/456','created_time':'2026-12-01T12:00:00Z'}):
            self.assertIsNone(meta.confirmed_publication(row,{}))
        with patch.object(meta,'request',return_value={'id':'123_456','is_published':True,'permalink_url':'https://www.facebook.com/posts/456','created_time':'2026-12-01T12:00:00Z'}):
            proof=meta.confirmed_publication(row,{})
        self.assertTrue(proof['metaPublicationVerified'])
        self.assertIsNotNone(policy33.publication({**row,**proof}))
        self.assertIsNone(policy33.publication({**row,'status':'posted','publishedAt':proof['publishedAt'],'publishedUrl':proof['publishedUrl']}))

    def test_schedule_or_legacy_status_is_not_publication(self):
        self.assertIsNone(policy33.publication({'status':'posted','date':'2026-12-01'}))
        self.assertIsNotNone(policy33.publication({'publishedAt':'2026-12-01T12:00:00Z','permalink':'https://example.com/post'}))

    def test_watchdog_does_not_turn_a_past_queue_date_into_published(self):
        import contentwatch
        import website33
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp);q=p/'posts.json';q.write_text(json.dumps({'updatedAt':datetime.now(timezone.utc).isoformat(),'docs':{'legacy':{'status':'posted','date':'2026-01-01'},'approved':{'status':'approved','date':'2026-01-01'}}}))
            with patch.object(contentwatch,'CONTENT',str(p)),patch.object(contentwatch,'POSTS',str(q)),patch.object(website33,'check',return_value={'cityPagesChecked':14}):
                problems,facts=contentwatch.check()
            self.assertIsNone(facts['lastPublished']);self.assertEqual(facts['legacyPublicationUnverified'],1);self.assertEqual(facts['approvedNotScheduled'],1);self.assertTrue(problems)

    def test_website_failure_keeps_last_good_receipt(self):
        import contentwatch
        import website33
        with tempfile.TemporaryDirectory() as temp:
            p=Path(temp);q=p/'posts.json';q.write_text('{"docs":{}}');(p/'watchdog-status.json').write_text(json.dumps({'website':{'lastCityPublished':{'url':'https://omnimechusa.com/service-areas/example/'}}}))
            with patch.object(contentwatch,'CONTENT',str(p)),patch.object(contentwatch,'POSTS',str(q)),patch.object(website33,'check',side_effect=OSError('offline')):
                _,facts=contentwatch.check()
            self.assertEqual(facts['website']['lastCityPublished']['url'],'https://omnimechusa.com/service-areas/example/');self.assertIn('last-good',facts['website']['error'])

if __name__=='__main__':unittest.main()
