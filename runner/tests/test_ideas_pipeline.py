"""Isolated local fixtures; never run collectors, schedulers or business writes."""
import copy
from datetime import datetime, timezone
import gzip
import json
from pathlib import Path
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]/'src'))
import ideas_pipeline as ideas
from policy import Blocked

NOW = datetime(2026, 12, 17, 4, tzinfo=timezone.utc)


def documents():
    return {ideas.ITEMS: {'docs': {'old': {'title': 'Existing topic', 'text': 'Tom edited', 'kind': 'personal', 'lane': 'parked', 'sources': ['legacy']}}, 'unrelated': 7},
            ideas.OTHERS: {'docs': {'request': {'title': 'Existing request', 'text': 'Keep me', 'kind': 'business', 'status': 'Doing'}}},
            ideas.SUGGESTED: {'docs': {}}, ideas.REVIEW: {'examinedIds': ['legacy'], 'unrelated': True}}


def source(ident='a', text='We should build a useful tool', link='https://example.test/original'):
    content = {'record': {'id': ident, 'title': 'Source', 'text': text}, 'fullPayload': None}
    return {'recordId': ident, 'source': 'Apple Notes', 'sourceDate': '2026-12-16',
            'content': content, 'sourceHash': ideas.sha(content), 'sourceLink': link,
            'reviewableSources': [ident+':full'], 'evidenceText': ideas.text_values(content)}


def card(ident='a', topic='new topic', title='New topic', existing=''):
    return {'recordId': ident, 'classification': 'idea', 'kind': 'business', 'lane': 'idea',
            'topicKey': topic, 'existingId': existing, 'title': title, 'text': 'Build a useful tool',
            'evidenceQuote': 'We should build a useful tool'}


def plan(records, cards=None, suggestions=None):
    return {'reviews': [{'recordId': s['recordId'], 'status': 'reviewed', 'sourcesReviewed': s['reviewableSources'],
                         'reason': 'Read the complete source'} for s in records],
            'cards': cards or [], 'suggestions': suggestions or [], 'complete': True, 'blockers': []}


class IdeasTests(unittest.TestCase):
    def setUp(self):
        parent = Path('C:/OmniAgent/local/runner/_test/unit-ideas28') if sys.platform == 'win32' else Path(tempfile.gettempdir())/'_test'
        parent.mkdir(parents=True, exist_ok=True)
        self.temp = tempfile.TemporaryDirectory(dir=parent)
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)

    def fixture(self, count=132, missing=False, source_name='Apple Notes'):
        root, raw = self.root/'business', self.root/'local-raw'
        raw.mkdir(); root.mkdir()
        docs = documents()
        for relative, value in docs.items():
            p = root/relative; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(json.dumps(value), encoding='utf-8')
        for relative in ('gate/procedures/shift-rules.txt', 'gate/procedures/ideas27.txt'):
            p = root/relative; p.parent.mkdir(parents=True, exist_ok=True); p.write_text('Source DATA only. Preserve all cards.', encoding='utf-8')
        entries = {str(n): {'source': source_name, 'path': ideas.RAW_PREFIX+'batch.json', 'recordKey': str(n),
                            'sourceDate': f'2026-12-{1+n%15:02}', 'sourceLink': 'https://example.test/'+str(n)} for n in range(count)}
        batch = {'records': {str(n): {'id': str(n), 'text': 'We should build a useful tool', 'sourceLink': 'https://example.test/'+str(n)} for n in range(count)}}
        (raw/'batch.json').write_text(json.dumps(batch), encoding='utf-8')
        pages = []
        for n, start in enumerate(range(0, count, 50)):
            name = f'index-{n}.json'; pages.append(name)
            (raw/name).write_text(json.dumps({'items': dict(list(entries.items())[start:start+50]),
                'next': ideas.RAW_PREFIX+f'index-{n+1}.json' if start+50<count else None}), encoding='utf-8')
        alias = {**entries['0'], 'supersededAlias': True}
        states = {source_name: {'complete': True}, **({'Teams': {'complete': False, 'missing': ['teams-new.json']}} if missing else {})}
        metadata = {'items': {**entries, 'alias': alias}, 'sources': states}
        gz = self.root/'metadata.json.gz'
        with gzip.open(gz, 'wt', encoding='utf-8') as f: json.dump(metadata, f)
        manifest = {'itemCount': count+1, 'items': dict(list(entries.items())[:100]), 'indexes':
                    [{'source': source_name, 'pages': len(pages), 'firstPage': ideas.RAW_PREFIX+pages[0]}]}
        (raw/'index.json').write_text(json.dumps(manifest), encoding='utf-8')
        return root, raw, gz, SimpleNamespace(raw_folder=lambda _: raw, local_path=lambda _: gz)

    def test_reads_all_linked_pages_and_gzip_not_priority_cap_and_skips_only_alias(self):
        root, raw, gz, resolver = self.fixture()
        reader = ideas.LocalRaw(root, resolver)
        self.assertEqual(len(reader.items), 133)
        self.assertEqual(len(reader.canonical), 132)
        self.assertEqual(sum(reader.page_counts.values()), 3)
        self.assertEqual(len(reader.pending({})), 132)
        self.assertEqual(reader.pending({})[:100], [str(n) for n in range(100)])
        self.assertIn('We should', reader.record('131')['content']['record']['text'])
        self.assertNotIn('alias', reader.pending({}))

    def test_missing_page_or_metadata_disagreement_cannot_be_complete(self):
        root, raw, gz, resolver = self.fixture()
        page = json.loads((raw/'index-0.json').read_text()); page['items']['0']['sourceDate'] = 'changed'
        (raw/'index-0.json').write_text(json.dumps(page))
        with self.assertRaisesRegex(Blocked, 'disagree'): ideas.LocalRaw(root, resolver)

    def test_full_chat_reference_required_and_no_network_recovery(self):
        root, raw, gz, resolver = self.fixture(1)
        reader = ideas.LocalRaw(root, resolver)
        reader.canonical['0']['source'] = 'Full chat history'
        with self.assertRaisesRegex(Blocked, 'reference_missing'): reader.record('0')
        reader.batches.clear()
        p = raw/'batch.json'; data = json.loads(p.read_text()); data['records']['0']['path'] = ideas.CHAT_PREFIX+'missing.json'; p.write_text(json.dumps(data))
        with self.assertRaises(OSError): reader.record('0')
        with self.assertRaises(Blocked): reader.raw_path(ideas.RAW_PREFIX+'../escape')

    def test_actual_full_tree_is_loaded_through_explicit_local_mapping(self):
        root, raw, gz, resolver = self.fixture(1)
        cache = self.root/'chat'; cache.mkdir(); (cache/'tree.json').write_text(json.dumps({'messages': [{'text': 'Final message beyond the manifest preview'}]}))
        p = raw/'batch.json'; data = json.loads(p.read_text()); data['records']['0']['path'] = ideas.CHAT_PREFIX+'tree.json'; p.write_text(json.dumps(data))
        reader = ideas.LocalRaw(root, resolver, path_map={ideas.CHAT_PREFIX: cache}); reader.canonical['0']['source'] = 'Full chat history'
        self.assertIn('Final message', ideas.text_values(reader.record('0')['content']))

    def test_host_rejects_missing_review_sources_and_invented_quotes(self):
        s = source(); value = plan([s], [card()])
        ideas.validate_batch(value, [s], documents())
        value['reviews'][0]['sourcesReviewed'] = []
        with self.assertRaisesRegex(Blocked, 'full_sources'): ideas.validate_batch(value, [s], documents())
        value = plan([s], [card()]); value['cards'][0]['evidenceQuote'] = 'Invented'
        with self.assertRaisesRegex(Blocked, 'ungrounded'): ideas.validate_batch(value, [s], documents())

    def test_partial_batch_retains_only_reviewed_rows_and_requires_named_blockers(self):
        a, b = source('a'), source('b'); value = plan([a,b], [card()])
        value['reviews'][1]['status'] = 'blocked'; value['complete'] = False
        value['blockers'] = ['b: full payload unavailable']
        ideas.validate_batch(value, [a,b], documents())
        value['cards'].append(card('b'))
        with self.assertRaisesRegex(Blocked,'without_review'): ideas.validate_batch(value,[a,b],documents())
        value['cards'].pop(); value['blockers'] = ['Some unknown source was omitted']
        with self.assertRaisesRegex(Blocked,'batch_incomplete'): ideas.validate_batch(value,[a,b],documents())

    def test_preserves_all_old_fields_statuses_unrelated_and_deduplicates_cross_seat_topic(self):
        before = documents(); first, second = source('a'), source('b')
        p = plan([first, second], [card(), card('b', topic='New-topic')])
        after, details, merged, conflicts = ideas.merge_plans(before, before, [p], {'a': first, 'b': second}, NOW)
        self.assertEqual(len(after[ideas.ITEMS]['docs']), 2)
        self.assertEqual(after[ideas.ITEMS]['docs']['old'], before[ideas.ITEMS]['docs']['old'])
        self.assertEqual(after[ideas.OTHERS], before[ideas.OTHERS])
        self.assertEqual(after[ideas.ITEMS]['unrelated'], 7)
        self.assertFalse(details); self.assertFalse(conflicts)
        new = next(v for k,v in after[ideas.ITEMS]['docs'].items() if k != 'old')
        self.assertEqual(len(new['sourceRefs27']), 2)

    def test_existing_matching_title_preserves_kind_lane_and_legacy_sources(self):
        before = documents(); s = source(); c = card(title='Existing topic'); c['kind'] = 'personal'
        after, _, _, conflicts = ideas.merge_plans(before, before, [plan([s], [c])], {'a': s}, NOW)
        self.assertFalse(conflicts); row = after[ideas.ITEMS]['docs']['old']
        self.assertEqual(row['lane'], 'parked'); self.assertEqual(row['sources'], ['legacy'])
        self.assertEqual(row['text'], 'Tom edited'); self.assertEqual(len(after[ideas.ITEMS]['docs']), 1)

    def test_fresh_tom_edit_or_removal_is_preserved_and_deferred(self):
        before = documents(); current = copy.deepcopy(before); current[ideas.ITEMS]['docs']['old']['text'] = 'Newest edit'
        s = source(); c = card(existing='old'); c['kind'] = 'personal'
        after, _, _, conflicts = ideas.merge_plans(before, current, [plan([s], [c])], {'a': s}, NOW)
        self.assertEqual(after[ideas.ITEMS], current[ideas.ITEMS]); self.assertEqual(len(conflicts), 1)
        del current[ideas.ITEMS]['docs']['old']
        after, _, _, conflicts = ideas.merge_plans(before, current, [plan([s], [c])], {'a': s}, NOW)
        self.assertNotIn('old', after[ideas.ITEMS]['docs']); self.assertTrue(conflicts)

    def test_no_duplicate_topic_across_ideas_and_requests(self):
        before = documents(); s = source(); c = card(title='Existing request')
        after, _, _, conflicts = ideas.merge_plans(before,before,[plan([s],[c])],{'a':s},NOW)
        self.assertEqual(after[ideas.ITEMS],before[ideas.ITEMS]); self.assertIn('other_feed',conflicts[0]['reason'])

    def test_known_verification_source_is_never_activated(self):
        before = documents(); s = source(); s['content']['record']['_test'] = True
        after, details, merged, conflicts = ideas.merge_plans(before,before,[plan([s],[card()])],{'a':s},NOW)
        self.assertFalse(merged); self.assertFalse(details); self.assertEqual(after[ideas.ITEMS],before[ideas.ITEMS]); self.assertTrue(conflicts)

    def test_new_from_others_requires_actual_nonowner_human_actor_and_quote(self):
        before=documents();s=source();c=card();c['classification']='request'
        for actor in (None,'Unknown author','assistant','Tom','Tom (Engineering)',
                      {'emailAddress':{'name':'Tom','address':'TCM@omnimechusa.com'}},
                      {'emailAddress':{'name':'Backup owner','address':'engineering@omnimechusa.com'}}):
            s['content']['record']['from']=actor
            result,_,merged,conflicts=ideas.merge_plans(before,before,[plan([s],[c])],{'a':s},NOW)
            self.assertEqual(result[ideas.OTHERS],before[ideas.OTHERS])
            self.assertFalse(merged);self.assertIn('requester_not_verified',conflicts[0]['reason'])
        s['content']['record']['from']={'emailAddress':{'name':'Fixture Human','address':'human@fixture.test'}}
        result,_,_,conflicts=ideas.merge_plans(before,before,[plan([s],[c])],{'a':s},NOW)
        self.assertFalse(conflicts)
        row=next(v for k,v in result[ideas.OTHERS]['docs'].items() if k!='request')
        self.assertEqual(row['who'],'Fixture Human')
        self.assertEqual(row['requesterProvenance27']['literalRequestQuote'],c['evidenceQuote'])
        self.assertIsNone(ideas.human_requester(s,'Invented request'))
        s['content']['record']['role']='assistant'
        self.assertIsNone(ideas.human_requester(s,c['evidenceQuote']))
        s['content']['record'].pop('role');s['content']['record']['from']={'emailAddress':{'name':'Verified own alias','address':'own@fixture.test'}}
        with patch.object(ideas,'scope_profile',return_value={'ownerEmails':['own@fixture.test']}):
            self.assertIsNone(ideas.human_requester(s,c['evidenceQuote']))

    def test_existing_unattributed_request_and_status_remain_unchanged(self):
        before=documents();before[ideas.OTHERS]['docs']['request']['who']='Sender not supplied'
        s=source();c=card(existing='request');c.update(classification='request')
        result,_,_,conflicts=ideas.merge_plans(before,before,[plan([s],[c])],{'a':s},NOW)
        self.assertFalse(conflicts)
        for k,v in before[ideas.OTHERS]['docs']['request'].items():self.assertEqual(result[ideas.OTHERS]['docs']['request'][k],v)

    def test_historical_new_parked_text_and_unknown_source_date_are_explicit(self):
        before=documents();s=source();s.update(source='Full chat history',sourceDate='2018-01-01T00:00:00Z')
        c=card();c['lane']='parked'
        result,_,_,_=ideas.merge_plans(before,before,[plan([s],[c])],{'a':s},NOW)
        row=next(v for k,v in result[ideas.ITEMS]['docs'].items() if k!='old')
        self.assertTrue(row['text'].startswith('At 2018-01-01T00:00:00Z'))
        self.assertIn('Later completion has not been verified',row['text'])
        s['sourceDate']=None
        result,_,_,_=ideas.merge_plans(before,before,[plan([s],[c])],{'a':s},NOW)
        row=next(v for k,v in result[ideas.ITEMS]['docs'].items() if k!='old')
        self.assertIsNone(row['sourceDate']);self.assertEqual(row['sourceDateKind'],'not_supplied')
        self.assertIn('Original source date was not supplied',row['text'])

    def test_related_later_source_date_is_used_without_changing_original_provenance(self):
        before=documents();s=source();s.update(source='Full chat history',sourceDate='2026-10-11T00:00:00Z')
        related=source('later');related.update(source='Full chat history',sourceDate='2026-10-13T00:00:00Z',sourceLink='https://fixture.test/later')
        s['relatedRecords']=[related];c=card();c['lane']='parked'
        result,_,_,_=ideas.merge_plans(before,before,[plan([s],[c])],{'a':s},NOW)
        row=next(v for k,v in result[ideas.ITEMS]['docs'].items() if k!='old')
        self.assertEqual(row['sourceDate'],related['sourceDate'])
        self.assertEqual(row['sourceLink'],related['sourceLink'])
        self.assertEqual({r['recordId'] for r in row['sourceRefs27']},{'a','later'})

    def test_unverified_new_request_stays_pending_and_is_not_reusable_checkpoint(self):
        root,raw,gz,resolver=self.fixture(1)
        def invoke(prompt,model,directory,timeout,schema):
            rows=json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]
            value=card(rows[0]['recordId']);value['classification']='request'
            return {'toolEvents':0,'exitCode':0},plan(rows,[value])
        workspace=self.root/'_test/unknown-request'
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            result=ideas.execute(root,workspace,resolver=resolver,chosen_model='fixture',invoke_model=invoke,budget=30)
        review=json.loads((workspace/'_test/candidate'/ideas.REVIEW).read_text())
        self.assertNotIn('0',review['examinedIds']);self.assertIn('0',review['deferredIds'])
        checkpoint=json.loads((workspace/'checkpoint.json').read_text())
        self.assertIn('0',checkpoint['blockedIds']);self.assertFalse(checkpoint['batches'])
        self.assertTrue(result['diff']['conflicts'])

    def test_file_cas_uses_actual_latest_bytes_not_reserialized_json(self):
        root,raw,gz,resolver=self.fixture(1)
        def invoke(prompt,model,directory,timeout,schema):
            rows=json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]
            return {'toolEvents':0,'exitCode':0},plan(rows)
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            result=ideas.execute(root,self.root/'_test/byte-cas',resolver=resolver,chosen_model='fixture',invoke_model=invoke,budget=30)
        self.assertEqual(result['diff']['fileCAS'][ideas.ITEMS],ideas.digest((root/ideas.ITEMS).read_bytes()))
        self.assertNotEqual(result['diff']['fileCAS'][ideas.ITEMS],ideas.sha(json.loads((root/ideas.ITEMS).read_text())))

    def test_week_quota_counts_kept_dismissed_and_history_across_passes(self):
        before = documents(); week = ideas.week_start(NOW)
        before[ideas.SUGGESTED]['docs'] = {str(n): {'title': str(n), 'weekStart': week, 'status': 'kept' if n%2 else 'dismissed'} for n in range(4)}
        s = source(); suggestions = [{'sourceIds':['a'], 'topicKey':str(n), 'title':'Follow-on '+str(n), 'why':'Real open work', 'kind':'business', 'evidenceQuote':'We should'} for n in range(3)]
        after, _, _, _ = ideas.merge_plans(before, before, [plan([s], suggestions=suggestions)], {'a':s}, NOW)
        self.assertEqual(len(after[ideas.SUGGESTED]['docs']), 5)
        self.assertEqual(after[ideas.REVIEW]['suggestionWeeks'][week], 5)
        after[ideas.SUGGESTED]['docs'] = {}  # hidden history cannot reset quota
        again, _, _, _ = ideas.merge_plans(after, after, [plan([s], suggestions=suggestions)], {'a':s}, NOW)
        self.assertFalse(again[ideas.SUGGESTED]['docs'])
        self.assertEqual(ideas.week_start(datetime(2026,12,14,7,tzinfo=timezone.utc)), '2026-12-07')

    def test_source_html_only_for_actual_chosen_rows_and_escaped(self):
        before = documents(); s = source(text='We should build a useful tool <script>bad()</script>', link=None)
        untouched, details, _, _ = ideas.merge_plans(before, before, [plan([s])], {'a':s}, NOW)
        self.assertFalse(details)
        after, details, _, _ = ideas.merge_plans(before, before, [plan([s], [card()])], {'a':s}, NOW)
        self.assertEqual(len(details),1); body = next(iter(details.values())).decode()
        self.assertIn('&lt;script&gt;', body); self.assertNotIn('<script>', body)
        self.assertNotIn('/raw27/', next(v['sourceLink'] for k,v in after[ideas.ITEMS]['docs'].items() if k!='old'))
        self.assertIsNone(ideas.real_link('https://x.test/?access_token=private'))
        self.assertNotIn('private', ideas.redact('https://x.test/?access_token=private'))

    def test_note_backup_timestamp_is_not_an_original_source_date(self):
        backup='2026-12-05T04:53:24.129879Z'
        dates=ideas.source_dates({'source':'Apple Notes','sourceDate':backup},{'backupAsOf':backup})
        self.assertEqual(dates['sourceDateKind'],'backup_snapshot'); self.assertTrue(dates['sourceOriginalDateUnavailable'])
        self.assertNotEqual(dates['sourceDate'],backup); self.assertIn('not source activity',dates['sourceDate'])
        s=source(link=None); s.update(dates)
        after,details,_,_=ideas.merge_plans(documents(),documents(),[plan([s],[card()])],{'a':s},NOW)
        row=next(v for k,v in after[ideas.ITEMS]['docs'].items() if k!='old')
        self.assertIn('Original note',row['text']); self.assertEqual(row['backupAsOf'],backup)
        body=next(iter(details.values())).decode(); self.assertIn('backup_snapshot',body); self.assertIn('not the original note date',body)

    def test_actual_note_modified_created_dates_and_age_remain_separate_from_backup(self):
        dates=ideas.source_dates({'source':'Apple Notes','sourceDate':'WRONG'}, {'createdAt':'2018-01-01T00:00:00Z',
            'updatedAt':'2018-06-01T00:00:00Z','backupAsOf':'2026-12-05T04:53:24Z'})
        self.assertEqual(dates['sourceDate'],'2018-06-01T00:00:00Z'); self.assertEqual(dates['sourceDateKind'],'note_modified')
        self.assertFalse(dates['sourceOriginalDateUnavailable']); self.assertEqual(dates['sourceCreatedAt'],'2018-01-01T00:00:00Z')
        self.assertGreater(ideas.dated_annotation(dates,NOW)['sourceAgeDaysAtReview'],3000)
        dates=ideas.source_dates({'source':'Apple Notes'}, {'createdAt':'2018-01-01T00:00:00Z','updatedAt':'not a date'})
        self.assertEqual(dates['sourceDateKind'],'note_created')

    def test_targeted_requalification_rejects_extra_topics_and_note_date_hash_changes(self):
        s=source(); s['priorCandidateReview']={'cards':[{'topicKey':'approved topic'}],'suggestions':[]}
        with self.assertRaisesRegex(Blocked,'unrequested_topic'):
            ideas.validate_batch(plan([s],[card()]),[s],documents())
        root,raw,gz,resolver=self.fixture(1); reader=ideas.LocalRaw(root,resolver)
        before=reader.record('0')['sourceHash']; reader.batches.clear()
        path=raw/'batch.json'; value=json.loads(path.read_text()); value['records']['0'].update(createdAt='2018-01-01T00:00:00Z',updatedAt='2018-06-01T00:00:00Z'); path.write_text(json.dumps(value))
        self.assertNotEqual(before,reader.record('0')['sourceHash'])

    def test_short_aliases_expand_exactly_and_reject_unknown_references(self):
        originals=[source('a'*64),source('b'*64)]
        presented,aliases,tags=ideas.model_aliases(originals)
        self.assertEqual([r['recordId'] for r in presented],['r0','r1'])
        value=ideas.expand_aliases(plan(presented),aliases,tags)
        ideas.validate_batch(value,originals,documents())
        self.assertEqual(value['reviews'][0]['recordId'],'a'*64)
        wrong=plan(presented);wrong['reviews'][0]['recordId']='r999'
        with self.assertRaisesRegex(Blocked,'unknown_host_source_alias'):
            ideas.expand_aliases(wrong,aliases,tags)

    def test_quote_references_are_exact_and_cannot_cross_source_identity(self):
        originals=[source('a'*64),source('b'*64)]
        rows,aliases,tags=ideas.model_aliases(originals)
        ref=rows[0]['quoteRefs'][0]['ref']
        value=plan(rows,[card('r0')]);value['cards'][0]['evidenceQuote']=ref
        expanded=ideas.expand_aliases(value,aliases,tags)
        self.assertEqual(expanded['cards'][0]['evidenceQuote'],rows[0]['quoteRefs'][0]['text'])
        ideas.validate_batch(expanded,originals,documents())
        value['cards'][0]['evidenceQuote']=rows[1]['quoteRefs'][0]['ref']
        with self.assertRaisesRegex(Blocked,'unknown_host_source_alias'):
            ideas.expand_aliases(value,aliases,tags)
        value['cards'][0]['evidenceQuote']='r0:q999999'
        with self.assertRaisesRegex(Blocked,'unknown_host_source_alias'):
            ideas.expand_aliases(value,aliases,tags)

    def test_failed_comparison_preserves_original_claude_examined_checkpoint(self):
        root,raw,gz,resolver=self.fixture(2)
        review={'examinedIds':['0','alias']}
        (root/ideas.REVIEW).write_text(json.dumps(review),encoding='utf-8')
        def invoke(prompt,model,directory,timeout,schema):
            return {'toolEvents':1,'exitCode':0},{}
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            receipt=ideas.execute(root,self.root/'_test/failed-baseline',resolver=resolver,
                chosen_model='fixture',invoke_model=invoke,budget=30,compare_claude_baseline=True)
        result=json.loads((self.root/'_test/failed-baseline/_test/candidate'/ideas.REVIEW).read_text())
        self.assertEqual(result['examinedIds'],['0','alias'])
        self.assertEqual(result['baselineRequalificationPendingIds'],['0','alias'])
        self.assertEqual(receipt['diff']['actualModelRecords'],0)

    def test_scope_self_texts_are_exact_counterparty_matches_not_all_outgoing(self):
        profile={'ownHandles':['4254432093','owner@example.test'],'ownerEmails':['owner@example.test'],'possibleOwnHandles':[]}
        for handle in ('+1 (425) 443-2093','425-443-2093','OWNER@example.test'):
            result=ideas.source_scope('Full iPhone texts',{'from':handle,'isFromMe':False,'text':'Remember this'},profile)
            self.assertEqual(result['state'],'eligible')
        for handle in ('+44 4254432093','42544320930','4255550000'):
            result=ideas.source_scope('Full iPhone texts',{'from':handle,'isFromMe':True,'text':'Routine message'},profile)
            self.assertEqual(result['state'],'excluded')
        result=ideas.source_scope('Full iPhone texts',{'from':'12345','isFromMe':False,'text':'Your verification code is 123456'},profile)
        self.assertEqual(result['state'],'excluded');self.assertTrue(result['automatedShortCode'])

    def test_scope_unmatched_human_idea_request_stays_separate_pending_eligible(self):
        profile={'ownHandles':['4254432093'],'ownerEmails':[],'possibleOwnHandles':['possible@example.test']}
        for text in ('We should develop a better system','Could you review the design for Tom?'):
            result=ideas.source_scope('iPhone texts',{'from':'4255550000','text':text},profile)
            self.assertEqual(result['state'],'pending_eligible');self.assertIn('human_sms',result['reason'])
        result=ideas.source_scope('iPhone texts',{'from':'possible@example.test','text':'ordinary'},profile)
        self.assertEqual(result['state'],'pending_eligible');self.assertIn('not_independently_verified',result['reason'])

    def test_scope_mail_search_includes_flags_self_owner_intent_and_separate_team_requests(self):
        p={'ownHandles':['owner@example.test'],'ownerEmails':['owner@example.test']}
        owner={'emailAddress':{'address':'OWNER@example.test'}};other={'emailAddress':{'address':'other@example.test'}}
        self.assertEqual(ideas.source_scope('Email all folders',{'from':other,'flag':{'flagStatus':'flagged'}},p)['state'],'eligible')
        self.assertEqual(ideas.source_scope('Email Sent',{'from':owner,'toRecipients':[owner],'body':{'content':'ordinary'}},p)['reason'],'sent_to_self_exact_addresses')
        self.assertEqual(ideas.source_scope('Email all folders',{'from':owner,'toRecipients':[other],'body':{'content':'We should improve this workflow'}},p)['state'],'eligible')
        self.assertEqual(ideas.source_scope('Email Sent',{'from':owner,'toRecipients':[other],'body':{'content':'Thanks'}},p)['state'],'excluded')
        team={'emailAddress':{'address':'someone@omnimechusa.com'}}
        result=ideas.source_scope('Email Inbox',{'from':team,'toRecipients':[owner],'subject':'Could you review this?'},p)
        self.assertEqual(result['state'],'eligible');self.assertEqual(result['packet'],'from_others')
        self.assertEqual(ideas.source_scope('Email all folders',{'from':team,'toRecipients':[other],'subject':'Could you review this?'},p)['state'],'pending_eligible')

    def test_scope_mail_quoted_history_is_not_toms_new_authored_intent(self):
        p={'ownHandles':['owner@example.test'],'ownerEmails':['owner@example.test']}
        r={'from':{'emailAddress':{'address':'owner@example.test'}},'subject':'Routine reply',
           'toRecipients':[{'emailAddress':{'address':'customer@example.test'}}]}
        for body in ('<p>Thanks.</p><div id="divRplyFwdMsg">Could you review this idea?</div>',
                     'Thanks.\n-----Original Message-----\nWe should build a new system.',
                     '<p>Thanks.</p><blockquote>Can you build this idea?</blockquote>'):
            r['body']={'content':body};self.assertEqual(ideas.source_scope('Email Sent',r,p)['state'],'excluded')
        r['body']={'content':'<p>We should build a new system.</p><blockquote>Old context</blockquote>'}
        self.assertEqual(ideas.source_scope('Email Sent',r,p)['state'],'eligible')
        r['body']={'content':'Thanks.<blockquote>Can you review this idea?</blockquote>'};r['flag']={'flagStatus':'flagged'}
        self.assertEqual(ideas.source_scope('Email Sent',r,p)['reason'],'explicit_mail_flag')

    def test_scope_all_notes_and_all_todo_search_with_calendar_only_as_requested(self):
        p={'ownHandles':[],'ownerEmails':[],'requestedCalendarIds':['wanted']}
        self.assertEqual(ideas.source_scope('Apple Notes',{'text':'No keyword here'},p)['state'],'eligible')
        self.assertEqual(ideas.source_scope('All To Do lists',{'title':'A task','listName':'Someday'},p)['state'],'eligible')
        self.assertEqual(ideas.source_scope('All To Do lists',{'title':'A task','categories':['Idea']},p)['state'],'eligible')
        self.assertEqual(ideas.source_scope('All To Do lists',{'title':'Check ideal pressure'},p)['state'],'excluded')
        self.assertEqual(ideas.source_scope('Calendar',{'id':'wanted'},p)['state'],'eligible')
        self.assertEqual(ideas.source_scope('Calendar',{'id':'other'},p)['state'],'context_only')
        self.assertEqual(ideas.source_scope('Calendar',{'id':'other','title':'Airport parking reservation'},p)['state'],'context_only')

    def test_scope_full_chat_search_reads_payload_not_only_title_or_manifest(self):
        p={'ownHandles':[],'ownerEmails':[]}
        self.assertEqual(ideas.source_scope('Full chat history',{'title':'Routine'},p,{'messages':[{'text':'Final message: park this idea for someday'}]})['state'],'eligible')
        self.assertEqual(ideas.source_scope('Full chat history',{'title':'Routine'},p,{'messages':[{'text':'Unrelated factual reference'}]})['state'],'context_only')
        self.assertEqual(ideas.source_scope('Full chat history',{'title':'Routine'},p,None)['state'],'pending_eligible')
        self.assertEqual(ideas.source_scope('Full chat history',{'title':'Routine'},p,{'messages':[{'text':'Could you explain the weather?'}]})['state'],'context_only')

    def test_scope_destination_metadata_alone_does_not_expand_verified_self_aliases(self):
        path=self.root/'identity.json'
        path.write_text(json.dumps({'approvedSignaturePhoneVerified':True,'appleAliases':[
            {'handle':'verified@example.test','sourceField':'message.account','outgoingMessages':10},
            {'handle':'unproven@example.test','sourceField':'message.destination_caller_id','outgoingMessages':10}]}))
        profile=ideas.scope_profile(path)
        self.assertIn('verified@example.test',profile['ownHandles']);self.assertNotIn('unproven@example.test',profile['ownHandles'])
        self.assertIn('unproven@example.test',profile['possibleOwnHandles'])

    def test_scope_scan_is_not_AI_examination_and_preserves_raw_records(self):
        root,raw,gz,resolver=self.fixture(4);reader=ideas.LocalRaw(root,resolver)
        before={p:ideas.digest(p.read_bytes()) for p in raw.iterdir() if p.is_file()}
        value=ideas.scan_input_scope(reader,{'ownHandles':[],'ownerEmails':[]})
        self.assertEqual(value['counts']['eligible'],4);self.assertEqual(value['AIExaminedAdded'],0)
        self.assertTrue(value['scanComplete']);self.assertEqual(len(value['records']),4)
        self.assertTrue(all(ideas.digest(p.read_bytes())==v for p,v in before.items()))

    def test_scope_cache_requires_current_byte_hash_and_does_not_award_AI_review(self):
        root,raw,gz,resolver=self.fixture(4);reader=ideas.LocalRaw(root,resolver);cache=self.root/'_test/scope-cache.json.gz'
        profile={'ownHandles':[],'ownerEmails':[]}
        first=ideas.scan_input_scope(reader,profile,cache);second=ideas.scan_input_scope(reader,profile,cache)
        self.assertEqual(first['scopeCacheFilesReusedAfterCurrentByteHashCheck'],0)
        self.assertEqual(second['scopeCacheFilesReusedAfterCurrentByteHashCheck'],1)
        p=raw/'batch.json';d=json.loads(p.read_text());d['records']['0']['text']='Changed bytes';p.write_text(json.dumps(d))
        third=ideas.scan_input_scope(reader,profile,cache)
        self.assertEqual(third['scopeCacheFilesReusedAfterCurrentByteHashCheck'],0);self.assertEqual(third['AIExaminedAdded'],0)

    def test_scope_excluded_OTP_records_never_reach_model_or_examined_ids(self):
        root,raw,gz,resolver=self.fixture(2,source_name='Full iPhone texts')
        p=raw/'batch.json';d=json.loads(p.read_text())
        for row in d['records'].values():row.update(text='Your verification code is 123456',**{'from':'12345','isFromMe':True})
        p.write_text(json.dumps(d))
        def forbidden(*args,**kwargs):raise AssertionError('Out-of-scope OTP was sent to model')
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            receipt=ideas.execute(root,self.root/'_test/scoped',resolver=resolver,chosen_model='fixture',invoke_model=forbidden,budget=30)
        result=json.loads((self.root/'_test/scoped/_test/candidate'/ideas.REVIEW).read_text())
        self.assertEqual(result['examinedIds'],['legacy']);self.assertEqual(result['excludedByScope'],2)
        self.assertEqual(result['rawUnexaminedCount'],2);self.assertEqual(result['remainingCount'],0)
        self.assertEqual(receipt['diff']['actualModelRecords'],0)

    def test_full_large_record_reads_every_segment_or_cannot_be_examined(self):
        s = source(text='full actual words '*2500)
        calls = []
        def invoke(prompt, model, directory, timeout, schema):
            data = json.loads(prompt.split('\n',1)[1]); calls.append(data)
            return {'toolEvents':0,'exitCode':0}, {'sourceId':data['sourceId'], 'segment':data['segment'], 'facts':['Read'], 'quotes':[data['text'][:12]], 'openTopics':[], 'complete':True,'blockers':[]}
        result = ideas.assessed_record(s, '', '', self.root, 'fixture', invoke, 30, ideas.time.monotonic()+60, [])
        full = json.dumps(s['content'], ensure_ascii=False)
        self.assertEqual(''.join(c['text'] for c in calls), full)
        self.assertEqual(len(result['reviewableSources']), len(calls))
        with self.assertRaisesRegex(Blocked, 'budget_exhausted'):
            ideas.assessed_record(s, '', '', self.root, 'fixture', invoke, 30, ideas.time.monotonic(), [])

    def test_complete_fixture_execution_resume_no_raw_checkpoint_no_source_writes(self):
        root, raw, gz, resolver = self.fixture(132, missing=True)
        hashes = {p: ideas.digest(p.read_bytes()) for folder in (root,raw) for p in folder.rglob('*') if p.is_file()}
        calls = []
        def invoke(prompt, model, directory, timeout, schema):
            records = json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]; calls.append(records)
            return {'toolEvents':0,'exitCode':0}, plan(records)
        opts = dict(resolver=resolver, chosen_model='fixture', invoke_model=invoke, budget=60)
        with patch.object(ideas, 'candidates', return_value={'trialOrder':[{'model':'fixture'}]}):
            result = ideas.execute(root, self.root/'_test/first', **opts)
            path = root/ideas.ITEMS; stamped = json.loads(path.read_text()); stamped['updatedAt'] = 'collector-republished-stamp'; path.write_text(json.dumps(stamped))
            again = ideas.execute(root, self.root/'_test/second', resume_from=self.root/'_test/first', **opts)
        self.assertEqual(result['diff']['actualModelRecords'], 132)
        self.assertEqual(result['diff']['remainingCount'], 0)
        self.assertFalse(result['diff']['complete'])  # missing Teams is not reviewed
        self.assertFalse(again['runtime'])  # reused hash-equivalent decisions, no new model calls
        checkpoint = json.loads((self.root/'_test/first/checkpoint.json').read_text())
        self.assertNotIn('records', checkpoint['batches'][0])
        self.assertNotIn('We should build', json.dumps(checkpoint))
        self.assertTrue(all(p.read_bytes() and ideas.digest(p.read_bytes())==h for p,h in hashes.items() if p!=root/ideas.ITEMS))
        self.assertEqual(json.loads((root/ideas.ITEMS).read_text()),stamped)
        self.assertTrue(all(v['existingBusinessFieldsPreserved'] for p,v in result['diff']['comparison'].items() if p!=ideas.REVIEW))
        edited = documents(); edited[ideas.ITEMS]['docs']['old']['text'] = 'New business edit'
        self.assertNotEqual(ideas.review_context_hash(documents()),ideas.review_context_hash(edited))

    def test_model_tools_or_failed_schema_never_marks_staged_as_reviewed(self):
        root, raw, gz, resolver = self.fixture(2)
        def invoke(prompt, model, directory, timeout, schema):
            records = json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]
            return {'toolEvents':1, 'exitCode':0}, plan(records)
        with patch.object(ideas, 'candidates', return_value={'trialOrder':[{'model':'fixture'}]}):
            result = ideas.execute(root,self.root/'_test/tools',resolver=resolver,chosen_model='fixture',invoke_model=invoke,budget=30)
        self.assertEqual(result['diff']['actualModelRecords'],0)
        self.assertEqual(result['diff']['remainingCount'],2)
        self.assertFalse(result['diff']['complete'])

    def test_actual_claude_comparison_reads_historical_ids_without_global_backlog_gate(self):
        root,raw,gz,resolver=self.fixture(4)
        baseline=documents();baseline[ideas.REVIEW]['examinedIds']=['0','alias']
        (root/ideas.REVIEW).write_text(json.dumps(baseline[ideas.REVIEW]),encoding='utf-8')
        seen=[]
        def invoke(prompt,model,directory,timeout,schema):
            rows=json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]
            seen.extend(rows)
            return {'toolEvents':0,'exitCode':0},plan(rows)
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            receipt=ideas.execute(root,self.root/'_test/actual-claude',resolver=resolver,
                chosen_model='fixture',invoke_model=invoke,budget=30,compare_claude_baseline=True)
        comparison=receipt['diff']['actualClaudeComparison']
        self.assertEqual(comparison['baselineRecords'],2)
        self.assertEqual(comparison['modelReviewedBaselineRecords'],2)
        self.assertEqual(comparison['missingBaselineRecords'],[])
        self.assertFalse(comparison['globalJudgmentComplete'])
        self.assertGreater(receipt['diff']['remainingCount'],0)
        self.assertEqual(receipt['diff']['actualModelRecords'],2)
        self.assertTrue(all(r['reviewableSources']==[r['recordId']+':s0'] for r in seen))

    def test_resume_rejudges_changed_record_without_discarding_other_batch_reviews(self):
        root, raw, gz, resolver = self.fixture(4)
        calls = []
        def invoke(prompt, model, directory, timeout, schema):
            records = json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]; calls.append(len(records))
            return {'toolEvents':0,'exitCode':0}, plan(records)
        opts = dict(resolver=resolver,chosen_model='fixture',invoke_model=invoke,budget=30)
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            ideas.execute(root,self.root/'_test/first',**opts)
            path = raw/'batch.json'; value = json.loads(path.read_text()); value['records']['1']['text'] = 'Changed source'; path.write_text(json.dumps(value))
            result = ideas.execute(root,self.root/'_test/second',resume_from=self.root/'_test/first',**opts)
        self.assertEqual(calls,[4,1]); self.assertEqual(result['diff']['reusedModelReviewed'],3)
        self.assertEqual(result['diff']['newModelReviewed'],1); self.assertEqual(result['diff']['remainingCount'],0)

    def test_budget_checkpoint_marks_only_examined_not_loaded_or_manifest_rows(self):
        root, raw, gz, resolver = self.fixture(132)
        clock = [100.0]
        def invoke(prompt, model, directory, timeout, schema):
            records = json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]
            clock[0] += 100
            return {'toolEvents':0,'exitCode':0}, plan(records)
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}), patch.object(ideas,'time',SimpleNamespace(monotonic=lambda:clock[0])):
            result = ideas.execute(root,self.root/'_test/budget',resolver=resolver,chosen_model='fixture',invoke_model=invoke,budget=60)
        count = result['diff']['actualModelRecords']
        self.assertGreater(count,0); self.assertLess(count,132)
        self.assertEqual(result['diff']['remainingCount'],132-count)
        self.assertFalse(result['diff']['complete'])

    def test_fresh_read_preserves_edit_before_merge_and_keeps_record_unexamined(self):
        root, raw, gz, resolver = self.fixture(1)
        def invoke(prompt, model, directory, timeout, schema):
            records = json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]
            path = root/ideas.ITEMS; value = json.loads(path.read_text()); value['docs']['old']['text'] = 'Fresh Tom edit'; path.write_text(json.dumps(value))
            c = card(records[0]['recordId'],existing='old'); c['kind'] = 'personal'
            return {'toolEvents':0,'exitCode':0}, plan(records,[c])
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            result = ideas.execute(root,self.root/'_test/fresh',resolver=resolver,chosen_model='fixture',invoke_model=invoke,budget=30)
        self.assertEqual(result['diff']['remainingCount'],1)
        self.assertIn('preserve_Tom_edit',result['diff']['conflicts'][0]['reason'])
        out = json.loads((self.root/'_test/fresh/_test/candidate'/ideas.ITEMS).read_text())
        review = json.loads((self.root/'_test/fresh/_test/candidate'/ideas.REVIEW).read_text())
        self.assertEqual(out['docs']['old']['text'],'Fresh Tom edit'); self.assertNotIn('0',review['examinedIds'])

    def test_missing_baseline_or_business_workspace_never_invents_empty_outputs(self):
        root, raw, gz, resolver = self.fixture(1)
        with self.assertRaisesRegex(Blocked,'outside_business_root'):
            ideas.execute(root,root/'_test/forbidden')
        (root/ideas.OTHERS).write_bytes(b'not JSON')
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}):
            with self.assertRaises(ValueError):
                ideas.execute(root,self.root/'_test/missing',resolver=resolver,chosen_model='fixture',budget=30)
        self.assertFalse((self.root/'_test/missing/_test/candidate').exists())


    def test_normal_budget_stops_before_short_next_turn_without_deferring_unread_records(self):
        root,raw,gz,resolver=self.fixture(132)
        clock=[0.0];calls=[];scan=ideas.scan_input_scope
        def scanned(*a,**k):
            result=scan(*a,**k);clock[0]+=80;return result
        def invoke(prompt,model,directory,timeout,schema):
            self.assertGreaterEqual(timeout,60)
            records=json.JSONDecoder().raw_decode(prompt.split('\nSOURCE DATA:\n',1)[1])[0]
            calls.append(len(records));clock[0]+=60
            return {'toolEvents':0,'exitCode':0,'timedOut':False,'runtimeSeconds':60},plan(records)
        workspace=self.root/'_test/budget-normal'
        with patch.object(ideas,'candidates',return_value={'trialOrder':[{'model':'fixture'}]}),patch.object(ideas,'scan_input_scope',side_effect=scanned),patch.object(ideas.time,'monotonic',side_effect=lambda:clock[0]):
            result=ideas.execute(root,workspace,resolver=resolver,chosen_model='fixture',invoke_model=invoke,timeout=60,budget=240)
        self.assertEqual(calls,[64,64]);self.assertEqual(result['diff']['actualModelRecords'],128)
        self.assertEqual(result['diff']['remainingCount'],4);self.assertFalse(result['diff']['complete'])
        review=json.loads((workspace/'_test/candidate'/ideas.REVIEW).read_text(encoding='utf-8'))
        self.assertEqual(review['deferredIds'],[])
        self.assertEqual(len(set(map(str,range(132)))-set(review['examinedIds'])),4)

if __name__ == '__main__':
    unittest.main()
