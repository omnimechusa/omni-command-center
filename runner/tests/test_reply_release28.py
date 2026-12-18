"""Release gate uses synthetic HTTP data and private journal fixtures only."""
from datetime import datetime,timezone
import json
from pathlib import Path
import sys
from types import SimpleNamespace
import unittest
import uuid
from unittest.mock import patch

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'src'))
import run
from reply_release28 import check_release,blocked_handoff,asset_hash,VERSION_URL,ASSETS
from consumer28 import pending_handoffs,claim_occurrence
from storage import atomic,encoded


class ReplyReleaseTests(unittest.TestCase):
    def setUp(self):
        self.root=Path('C:/OmniAgent/runner/_test')/('release-fixture-'+uuid.uuid4().hex)
        self.config={'minimumVersion':62,'versionUrl':VERSION_URL,'assetSha256':{n:asset_hash(n.encode()) for n in ASSETS}}
        self.config['publicGitBlobSHA256']=dict(self.config['assetSha256'])
        self.now=datetime(2026,12,17,14,tzinfo=timezone.utc)
        self.path=self.root/'journal.json'
        atomic(self.path,encoded({'events':[],'other':'preserve'}))

    def read(self,url,version=62):
        return encoded({'version':version,'shell':'omni-cc-v'+str(version)}) if url==VERSION_URL else next(n.encode() for n in ASSETS if url.endswith('/'+n))

    def test_v61_stops_before_asset_reads_and_models(self):
        calls=[]
        def read(url):calls.append(url);return self.read(url,61)
        value=check_release(self.config,read)
        self.assertFalse(value['allowed']);self.assertEqual(calls,[VERSION_URL])

    def test_v62_requires_exact_reviewed_public_git_blob_bytes(self):
        self.assertTrue(check_release(self.config,self.read)['allowed'])
        self.assertNotEqual(asset_hash(b'a\r\nb\r\n'),asset_hash(b'a\nb\n'))
        self.config['assetSha256']['app24.js']='f'*64
        self.assertFalse(check_release(self.config,self.read)['allowed'])

    def test_public_LF_passes_but_one_byte_CRLF_BOM_or_whitespace_change_fails(self):
        bodies={name:(name+'\nconst fixture = 1;\n').encode() for name in ASSETS}
        expected={name:asset_hash(raw) for name,raw in bodies.items()}
        self.config.update(assetSha256=expected,publicGitBlobSHA256=dict(expected))
        def read(url):
            if url==VERSION_URL:return encoded({'version':62,'shell':'omni-cc-v62'})
            return next(raw for name,raw in bodies.items() if url.endswith('/'+name))
        self.assertTrue(check_release(self.config,read)['allowed'])
        original=bodies['app24.js']
        for altered in [original.replace(b'1',b'2',1),original.replace(b'\n',b'\r\n'),b'\xef\xbb\xbf'+original,original+b' ']:
            bodies['app24.js']=altered
            self.assertFalse(check_release(self.config,read)['allowed'])
        bodies['app24.js']=original
        self.assertTrue(check_release(self.config,read)['allowed'])

    def test_missing_gate_invalid_version_or_unavailable_http_never_passes(self):
        self.assertFalse(check_release(None,self.read)['allowed'])
        self.assertFalse(check_release(self.config,lambda url:b'{"version":true}')['allowed'])
        def fail(url):raise TimeoutError('fixture')
        self.assertFalse(check_release(self.config,fail)['allowed'])

    def test_refusal_appends_failed_handoff_only_and_claude_claims_once(self):
        gate={'allowed':False,'reason':'TOM_merge_v62_required_current_client_v61'}
        first=blocked_handoff(self.path,'reply-drafts','actual-preflight',gate,self.now)
        self.assertTrue(first['written']);value=json.loads(self.path.read_text())
        self.assertEqual([r['status'] for r in value['events']],['failed','handoff'])
        self.assertFalse(any(r.get('claimId') or r.get('executionStarted') for r in value['events']))
        self.assertEqual(value['other'],'preserve')
        labels=pending_handoffs(value,self.now);self.assertEqual(len(labels),1)
        claim=claim_occurrence(self.path,labels[0],'2026-12-17','claude',shift='morning',now=self.now)
        self.assertTrue(claim['claimed'])
        before=self.path.read_bytes();self.assertFalse(blocked_handoff(self.path,'reply-drafts','second',gate,self.now)['written'])
        self.assertEqual(before,self.path.read_bytes())
        self.assertFalse(claim_occurrence(self.path,labels[0],'2026-12-17','claude',shift='morning',now=self.now)['claimed'])

    def test_controller_blocks_before_start_claim_pipeline_or_publisher(self):
        co=self.root/'co';work=self.root/'runner'
        job={'name':'reply-drafts','journalJob':'reply-drafts','enabled':True,'approvedModel':'fixture','blockers':[],'releaseGate':self.config}
        atomic(work/'jobs.json',encoded({'jobs':[job]}))
        atomic(work/'proofs/reply-drafts.json',encoded({'clientReleaseGate':self.config}))
        args=SimpleNamespace(job='reply-drafts',live=True,output_root=None,model=None)
        gate={'allowed':False,'reason':'TOM_merge_v62_required_current_client_v61'}
        with patch.object(run,'HOME',work),patch.object(run,'WORK',work),patch.object(run,'OUTPUT',co),patch.object(run,'admission',return_value=True), \
            patch('reply_release28.check_release',return_value=gate),patch('consumer28.claim_occurrence') as claim, \
            patch('pipelines.execute') as model,patch('publish.publish_receipt') as publish:
            self.assertEqual(run.run(args),2)
        claim.assert_not_called();model.assert_not_called();publish.assert_not_called()
        receipt=json.loads(next((work/'_test').glob('*/receipt.json')).read_text())
        self.assertFalse(receipt['executionStarted']);self.assertFalse(receipt['modelInvoked'])
        self.assertFalse(list((work/'_test').glob('*/gate/shift-journal.json')))


if __name__=='__main__':unittest.main()
