import copy
from datetime import datetime, timezone
import json
from pathlib import Path
import sys
import unittest
import uuid
from unittest.mock import patch

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'src'))
from contracts import validate_reply_batch, validate, JOB_SCHEMAS
from policy import Blocked
from replies import collect, merge_candidate, render_reply, substance, PACKETS, QUEUE, META
from reply_pipeline import batches, voice_metrics
from reply_pipeline import execute, replay_reference
from sources import Sources
from storage import atomic, encoded


class ReplyTests(unittest.TestCase):
    def setUp(self):
        self.home = Path('C:/OmniAgent/runner/_test') / ('replies-unit-' + uuid.uuid4().hex)
        self.source = self.home / 'source'; self.stage = self.home / 'workspace'
        self.now = datetime.now(timezone.utc)
        self.packet = {'id': 'p1', 'imid': '<one@example.test>', 'gid': 'm1', 'conversationId': 'c1',
            'received': self.now.isoformat(), 'from': {'name': 'Supplier', 'email': 'supplier@example.test'},
            'subject': 'Delivery', 'body': 'COMPRESSED PREVIEW', 'detailPath': 'boards/cc/details/p1.json',
            'abridged': True, 'sourceHash': 'sourcehash', 'status': 'waiting', 'prior': [], 'attachments': []}
        self.full = {**self.packet, 'body': 'Delivery is confirmed for Friday. Please confirm you received this.', 'abridged': False}
        self.q = {'docs': {'keep': {'imid': '<other@example.test>', 'draft': 'Tom gold edit!', 'receipt': {'id': 'gold'}}}, 'updatedAt': 'original'}
        self.packets = {'docs': {'p1': self.packet}, 'updatedAt': self.now.isoformat(), 'completeInboxRead': True, 'waiting': 1}
        self.meta = {'docs': {'pc26': {'keep': True}, 'folders': {'list': []}}}
        self.put(QUEUE, self.q); self.put(PACKETS, self.packets); self.put(META, self.meta)
        self.put(self.packet['detailPath'], self.full)
        self.put('assistant/mail-folders.json', {'value': [{'id': 'inbox', 'displayName': 'Inbox'}], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/me/mailFolders?$skip=1'})
        self.put('assistant/mail-folders-2.json', {'value': [{'id': 'personal', 'displayName': 'Personal'}, {'id': 'supplier', 'displayName': 'Supplier', 'parentFolderId': 'inbox'}]})
        self.put('boards/cc/filing-map.json', {'mapping': {'sender:supplier@example.test': {'folderId': 'supplier', 'count': 5, 'total': 5}}})
        self.sources = Sources(self.source, self.stage)

    def put(self, path, value):
        atomic(self.source / path, encoded(value))

    def collected(self):
        return collect(self.sources, self.now)

    def response(self, collection):
        p = collection['packets'][0]
        folder = next(k for k, v in collection['folderInventory'].items() if v['id'] == 'supplier')
        return {'records': [{'packetId': 'p1', 'gist': 'Supplier confirms delivery Friday.', 'needsReply': True,
            'draft': 'Received, thank you!', 'options': [], 'questions': [], 'folderKey': folder,
            'folderWhy': 'Existing sender filing history.', 'sourcesReviewed': p['requiredSources'], 'blockers': []}],
            'complete': True, 'blockers': []}

    def test_full_detail_not_preview_and_all_folder_pages_staged(self):
        c = self.collected()
        self.assertEqual(c['packets'][0]['packet']['body'], self.full['body'])
        self.assertEqual(len(c['folderPages']), 2)
        self.assertEqual(len(c['folderInventory']), 3)
        self.assertEqual((self.stage / 'staged/files'/self.packet['detailPath']).read_bytes(), (self.source/self.packet['detailPath']).read_bytes())

    def test_detail_hash_mismatch_is_named_and_cannot_draft(self):
        self.full['sourceHash'] = 'different'; self.put(self.packet['detailPath'], self.full)
        c = self.collected(); self.assertTrue(c['packets'][0]['missingSources'])
        with self.assertRaises(Blocked): validate_reply_batch(self.response(c), c['packets'], set(c['folderInventory']))

    def test_missing_detail_uses_host_get_before_model(self):
        packet = {**self.packet, 'detailPath': 'boards/cc/absent/p1.json'}
        self.put(PACKETS, {**self.packets, 'docs': {'p1': packet}})
        calls = []
        sources = Sources(self.source, self.stage, selected_get=lambda path: calls.append(path) or encoded(self.full))
        c = collect(sources, self.now)
        self.assertIn('Open Construction Projects/Claude outputs/boards/cc/absent/p1.json', calls)
        self.assertEqual(c['packets'][0]['packet']['body'], self.full['body'])

    def test_missing_body_only_uses_read_host_graph(self):
        empty = {**self.packet, 'body': '', 'detailPath': '', 'abridged': False}; self.put(PACKETS, {**self.packets, 'docs': {'p1': empty}})
        calls = []
        sources = Sources(self.source, self.stage, graph_get=lambda path: calls.append(path) or {'internetMessageId': empty['imid'], 'body': {'contentType': 'text', 'content': 'Actual full body'}})
        c = collect(sources, self.now)
        self.assertEqual(c['packets'][0]['packet']['body'], 'Actual full body')
        self.assertEqual(len(calls), 1); self.assertTrue(calls[0].startswith('/me/messages/'))

    def test_no_arbitrary_packet_cap(self):
        rows = {f'p{i}': {**self.full, 'id': f'p{i}', 'imid': f'<{i}@example.test>', 'gid': f'm{i}',
                            'conversationId': f'c{i}', 'detailPath': ''} for i in range(67)}
        self.put(PACKETS, {**self.packets, 'docs': rows, 'waiting': 67})
        c = self.collected(); self.assertEqual(len(c['packets']), 67)
        self.assertEqual(sum(len(b) for b in batches(c['packets'])), 67)

    def test_superseded_thread_is_explained_not_silently_dropped(self):
        older = {**self.full, 'id': 'p0', 'received': '2020-01-01T00:00:00Z', 'detailPath': ''}
        self.put(PACKETS, {**self.packets, 'docs': {'p1': self.packet, 'p0': older}, 'waiting': 2})
        c = self.collected(); self.assertEqual(len(c['packets']), 1)
        self.assertEqual(c['skipped'][0]['newest'], 'p1')

    def test_typed_schema_requires_every_record_exactly_once(self):
        c = self.collected(); value = self.response(c)
        validate_reply_batch(value, c['packets'], set(c['folderInventory']))
        for bad in ([], value['records'] * 2):
            with self.assertRaises(Blocked): validate_reply_batch({**value, 'records': bad}, c['packets'], set(c['folderInventory']))

    def test_invented_folder_or_unread_source_rejected(self):
        c = self.collected(); value = self.response(c)
        for key, val in [('folderKey', 'made-up'), ('sourcesReviewed', ['not-read'])]:
            changed = copy.deepcopy(value); changed['records'][0][key] = val
            with self.assertRaises(Blocked): validate_reply_batch(changed, c['packets'], set(c['folderInventory']))

    def test_visible_placeholder_and_missing_fill_anchor_rejected(self):
        c = self.collected(); value = self.response(c)
        value['records'][0]['draft'] = 'Delivery is [Friday]!'
        with self.assertRaises(Blocked): validate_reply_batch(value, c['packets'], set(c['folderInventory']))

    def test_record_cas_and_unrelated_tom_receipt_preserved(self):
        c = self.collected(); row = self.response(c)['records'][0]
        fresh = copy.deepcopy(self.q); fresh['docs']['concurrent'] = {'draft': 'New PC row'}
        fresh_meta = {**self.meta, 'docs': {**self.meta['docs'], 'pc26': {'newValue': 'preserve'}}}
        result, evidence, conflicts = merge_candidate(c, [row], fresh, self.packets, 'candidate', '<b>signature</b>', c['folderInventory'], fresh_meta)
        self.assertFalse(conflicts); self.assertEqual(len(evidence), 1)
        self.assertEqual(result[QUEUE]['docs']['keep'], self.q['docs']['keep'])
        self.assertEqual(result[QUEUE]['docs']['concurrent'], fresh['docs']['concurrent'])
        self.assertEqual(result[META]['docs']['pc26'], fresh_meta['docs']['pc26'])
        self.assertEqual(result[PACKETS]['docs']['p1']['sourceHash'], 'sourcehash')

    def test_concurrent_reply_for_same_message_is_not_overwritten(self):
        c = self.collected(); fresh = copy.deepcopy(self.q)
        fresh['docs']['other-writer'] = {'imid': self.packet['imid'], 'draft': 'Tom typed this!'}
        result, evidence, conflicts = merge_candidate(c, self.response(c)['records'], fresh, self.packets, 'candidate', '', c['folderInventory'])
        self.assertTrue(conflicts); self.assertFalse(evidence)
        self.assertEqual(result[QUEUE], fresh)

    def test_packet_hash_change_is_not_marked_drafted(self):
        c = self.collected(); changed = copy.deepcopy(self.packets); changed['docs']['p1']['sourceHash'] = 'changed'
        result, evidence, conflicts = merge_candidate(c, self.response(c)['records'], self.q, changed, 'candidate', '', c['folderInventory'])
        self.assertTrue(conflicts); self.assertEqual(result[PACKETS]['docs']['p1']['status'], 'waiting')

    def test_exact_full_signature_renderer_preserves_styles_logo_and_disclaimer(self):
        signature = '<div style="color:rgb(18,79,26);font-family:Aptos"><b>Tom Mitchell</b><img src="https://example.test/logo.png">Full disclaimer</div>'
        html = render_reply('Received <your> info!', signature)
        self.assertEqual(html.count(signature), 1)
        self.assertIn('&lt;your&gt;', html)
        self.assertIn('logo.png', html); self.assertIn('Full disclaimer', html)
        with self.assertRaises(Blocked): render_reply('Hi!', '<script>bad()</script>')

    def test_substance_detects_obligation_folder_numbers_not_punctuation(self):
        old = {'needsReply': True, 'draft': 'Thank you!', 'folder': {'id': 'real'}}
        self.assertTrue(substance(old, {**old, 'draft': 'Thanks!'})['match'])
        self.assertFalse(substance(old, {**old, 'needsReply': False})['match'])
        self.assertFalse(substance(old, {**old, 'folder': {'id': 'different'}})['match'])
        self.assertFalse(substance({**old, 'draft': 'Friday at 2!'}, {**old, 'draft': 'Friday at 3!'})['match'])

    def test_six_typed_job_contracts_exist(self):
        self.assertEqual(len(JOB_SCHEMAS), 6)
        for schema in JOB_SCHEMAS.values():
            with self.assertRaises(Blocked): validate({'surprise': 'not schema'}, schema)

    def test_superseded_packet_reconciles_only_after_newest_merged(self):
        older={**self.full,'id':'p0','received':'2020-01-01T00:00:00Z','detailPath':''}
        doc={**self.packets,'docs':{'p1':self.packet,'p0':older},'waiting':2}
        self.put(PACKETS,doc);c=self.collected()
        result,evidence,conflicts=merge_candidate(c,self.response(c)['records'],self.q,doc,'fixture','',c['folderInventory'])
        self.assertFalse(conflicts);self.assertEqual(result[PACKETS]['docs']['p0']['status'],'superseded')
        self.assertTrue(result[META]['docs']['status']['complete'])
        self.assertIsNone(result[META]['docs']['status']['blockedSource'])

    def test_stale_snapshot_uses_full_paged_inbox_delta_before_model(self):
        self.put(PACKETS,{**self.packets,'updatedAt':'2026-01-01T00:00:00Z'})
        calls=[]
        def graph(path):
            calls.append(path)
            return {'value':[{'id':'new-id','internetMessageId':'<new@example.test>','conversationId':'new-thread',
                'receivedDateTime':self.now.isoformat(),'from':{'emailAddress':{'address':'supplier@example.test'}},
                'subject':'New full source','body':{'contentType':'text','content':'This is a complete current message.'}}]}
        c=collect(Sources(self.source,self.stage,graph_get=graph),self.now,refresh_stale=True)
        self.assertEqual(len(c['packets']),2)
        self.assertTrue(calls[0].startswith('/me/mailFolders/inbox/messages?'))
        self.assertEqual(c['blockers'],[])
        self.assertEqual(c['sourceAsOf'],self.now.isoformat())

    def test_model_fill_instructions_are_not_finished_reply_text(self):
        c=self.collected();value=self.response(c)
        value['records'][0]['questions']=[{'id':'q1','ask':'When?', 'anchorText':'Received',
            'fill':'Replace {a} with the date','idk':'I will confirm the date.','todo':'Confirm delivery date'}]
        with self.assertRaises(Blocked):validate_reply_batch(value,c['packets'],set(c['folderInventory']))

    def test_packet_identifier_cannot_escape_private_staging(self):
        self.put(PACKETS,{**self.packets,'docs':{'../../escape':self.packet}})
        with self.assertRaises(Blocked):self.collected()

    def test_blank_folder_is_valid_and_clears_stale_job_and_alternatives(self):
        c=self.collected();value=self.response(c);value['records'][0].update(folderKey='',folderWhy='Below confidence; left blank')
        validate_reply_batch(value,c['packets'],set(c['folderInventory']))
        result,evidence,conflicts=merge_candidate(c,value['records'],self.q,self.packets,'fixture','',c['folderInventory'])
        self.assertFalse(conflicts);self.assertEqual(len(evidence),1)
        self.assertNotIn('folder',result[QUEUE]['docs']['p1']);self.assertNotIn('alts',result[QUEUE]['docs']['p1'])

    def test_security_owner_action_sanitized_not_autocleared_or_personal(self):
        c=self.collected();source=c['packets'][0];source['securityActionRequired']=True
        source['packet']['body']='PRIVATE sensitive notification content'
        value=self.response(c);row=value['records'][0]
        row.update(needsReply=False,draft='',gist='FYI',questions=[],options=[])
        # Deliberately wrong model folder/obligation: host must override both.
        c['folderInventory']['security']={'id':'business','name':'Company Emails','path':'Inbox/Company Emails'}
        c['packetDocument']['docs']['p1'].update(prior=[{'body':'PRIVATE prior'}],bodyHtml='PRIVATE HTML')
        result,evidence,conflicts=merge_candidate(c,[row],self.q,c['packetDocument'],'fixture','',c['folderInventory'])
        self.assertFalse(conflicts)
        record=result[QUEUE]['docs']['p1'];packet=result[PACKETS]['docs']['p1']
        self.assertTrue(record['needsReply']);self.assertTrue(record['requiresSecurityReview'])
        self.assertFalse(record['outboundDraftAllowed']);self.assertEqual(record['folder']['id'],'business')
        self.assertEqual(record['securityReview']['exposureStatus'],'unconfirmed')
        self.assertEqual(record['status'],'open');self.assertEqual(packet['status'],'review-needed')
        self.assertNotIn('PRIVATE',json.dumps(record));self.assertNotIn('PRIVATE',json.dumps(packet))

    def test_actual_content_pipeline_produces_candidate_without_prior_approval(self):
        for relative,text in [('gate/procedures/shift-rules.txt','Fixture standing rules'),
                ('gate/procedures/reply-drafts24.txt','Fixture full procedure'),('tom-voice-profile.md','Short, answer first, no signoff')]:
            atomic(self.source/relative,text.encode())
        signature='<div style="color:green">Tom Mitchell compliance addressee Well Being Thank you<img src="https://example.test/logo"></div>'
        self.put('boards/cc/sig.json',{'html':signature})
        skills=self.home/'skills';atomic(skills/'tom-live-voice/SKILL.md',b'Fixture full voice skill')
        before={p:p.read_bytes() for p in self.source.rglob('*') if p.is_file()}
        calls=[]
        def model(prompt,name,directory,timeout,schema):
            self.assertIn(self.full['body'],prompt)
            self.assertIn('Fixture full voice skill',prompt)
            self.assertIn('Tom Mitchell compliance',prompt)
            calls.append(prompt)
            c=collect(Sources(self.source,self.home/'model-fixture-stage'),self.now)
            return {'exitCode':0,'timedOut':False,'toolEvents':0,'usage':{}},self.response(c)
        with patch('reply_pipeline.catalog_candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            result=execute(self.source,self.stage,skills,invoke_model=model,selected_get=None,graph_get=None)
        self.assertEqual(len(calls),1)
        self.assertEqual(result['diff']['recordsMerged'],1)
        self.assertTrue(result['diff']['unrelatedRecordsPreserved'])
        self.assertFalse(result['diff']['qualityAcceptance']) # No Claude baseline, never claim match.
        for p,raw in before.items():self.assertEqual(p.read_bytes(),raw)
        candidate=json.loads((self.stage/'_test/candidate'/QUEUE).read_text())
        self.assertEqual(candidate['docs']['keep'],self.q['docs']['keep'])
        self.assertEqual(candidate['docs']['p1']['draft'],'Received, thank you!')

    def test_large_last_Claude_body_is_losslessly_chunked_and_fully_reviewed(self):
        c=self.collected();c['queue']['docs']['reference']={'draftedBy':'Claude shift',
            'draftedAt':'2026-12-16T20:00:00Z','body':'complete body '*5000,'imid':'<huge@example.test>',
            'from':'supplier@example.test','needsReply':True,'draft':'Thanks!'}
        import time
        def model(prompt,name,directory,timeout,schema):
            records=json.loads(prompt.split('ACTUAL COMPLETE SOURCE RECORDS:\n',1)[1])
            chunked=records[0]['packet']['body']
            self.assertEqual(''.join(p['text'] for p in chunked['orderedTextChunks']),'complete body '*5000)
            key=next(iter(c['folderInventory']))
            row={'packetId':'replay-reference','gist':'Complete full source assessed','needsReply':True,'draft':'Thanks!',
                'options':[],'questions':[],'folderKey':key,'folderWhy':'Known source folder','sourcesReviewed':['last-Claude-source:reference'],'blockers':[]}
            return {'exitCode':0,'timedOut':False,'toolEvents':0},{'records':[row],'complete':True,'blockers':[]}
        result,_=replay_reference(c,self.sources,{},self.stage,['fixture'],model,30,time.monotonic()+10)
        self.assertTrue(result['complete']);self.assertTrue(result['substanceMatch'])
        self.assertEqual(result['remainingReferenceIds'],[])


if __name__ == '__main__': unittest.main()
