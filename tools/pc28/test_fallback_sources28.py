import copy
from datetime import datetime,timedelta
import unittest
import fallback_sources28 as s
import fallback_gates28 as g

AT=datetime(2026,12,17,5,25,tzinfo=g.PT)
class Memory:
    def __init__(self,values):self.values=values;self.checked=[]
    def read(self,name):
        self.checked.append({'path':name,'sha256':s.sha(self.values.get(name)),'bytes':1})
        if name.endswith('.txt'):return 'actual fixture procedure'
        if name not in self.values:raise s.SourceError('source_missing:'+name)
        return copy.deepcopy(self.values[name])
def run(name,values,receipt=None):
    return s.decision({'job':name,'shift':'morning','procedure':'gate/procedures/test.txt'},None,AT,receipt,Memory(values))
def reply_values():return {
 'boards/cc/replyq-packets.json':{'docs':{},'waiting':0,'completeInboxRead':True,'updatedAt':AT.isoformat()},
 'boards/cc/replyq.json':{'docs':{}},
 'boards/cc/reply-input26.json':{'messages':[],'needsClassificationOrDraft':[],'complete':True,'asOf':AT.isoformat()}}

class Sources(unittest.TestCase):
    def test_reply_empty_requires_complete_full_inbox_and_no_newer_mail(self):
        values=reply_values();self.assertFalse(run('reply-drafts-morning',values)['has_work'])
        values['boards/cc/reply-input26.json']['messages']=[{'id':'fixture','internetMessageId':'fixture','receivedDateTime':(AT+timedelta(seconds=1)).isoformat()}]
        self.assertTrue(run('reply-drafts-morning',values)['has_work'])
        values=reply_values();values['boards/cc/replyq-packets.json']['waiting']=17
        values['boards/cc/replyq-packets.json']['docs']={str(n):{'imid':str(n)} for n in range(17)}
        self.assertEqual(run('reply-drafts-evening',values)['item_count'],17)
        values=reply_values();values['boards/cc/reply-input26.json']['complete']=False
        self.assertTrue(run('reply-drafts-midday',values)['blocked'])

    def test_reply_completed_packets_are_not_counted_as_new_work(self):
        values=reply_values();values['boards/cc/replyq-packets.json'].update(waiting=2,docs={'a':{'imid':'a'},'b':{'imid':'b'}})
        values['boards/cc/replyq.json']['docs']={'a':{'imid':'a','draft':'fixture'},'b':{'imid':'b','needsReply':False}}
        self.assertFalse(run('reply-drafts-morning',values)['has_work'])

    def test_reply_stale_future_and_packet_schema_fail_open(self):
        for stamp in [(AT-timedelta(hours=2)).isoformat(),(AT+timedelta(seconds=1)).isoformat()]:
            values=reply_values();values['boards/cc/replyq-packets.json']['updatedAt']=stamp
            self.assertTrue(run('reply-drafts-morning',values)['blocked'])
        values=reply_values();values['boards/cc/replyq-packets.json']['waiting']='0'
        self.assertTrue(run('reply-drafts-morning',values)['blocked'])

    def test_lucas_exact_eight_hour_status_rule(self):
        self.assertFalse(run('lucas-filing',{'gate/lucas-filing-status.json':{'at':AT.isoformat(),'ok':True,'needs_tom':[]}})['has_work'])
        self.assertTrue(run('lucas-filing',{'gate/lucas-filing-status.json':{'at':AT.isoformat(),'ok':False}})['blocked'])
        self.assertEqual(run('lucas-filing',{'gate/lucas-filing-status.json':{'at':AT.isoformat(),'ok':True,'needs_tom':['fixture']}})['item_count'],1)

    def test_all_mandatory_live_calendar_checks_remain_work(self):
        for name in s.CALENDAR:
            d=run(name,{})
            self.assertTrue(d['has_work']);self.assertTrue(d['complete']);self.assertFalse(d['blocked'])

    def test_legacy_fresh_empty_vs_stale(self):
        for name,gate in s.LEGACY.items():
            data={'checked_at':AT.isoformat(),'has_work':False,'complete':True}
            values={'gate/'+gate+'.json':data,'@folder-plan':{'asOf':AT.isoformat(),'missing':{}}}
            self.assertFalse(run(name,values)['has_work'])
            data['checked_at']=(AT-timedelta(hours=2)).isoformat()
            self.assertTrue(run(name,values)['blocked'])

    def test_content_pending_including_unscheduled_approved_and_comments(self):
        values={'boards/content/posts.json':{'docs':{'a':{'status':'approved'}}},
          'boards/content/replies.json':{'docs':{}},'gate/content.json':{'checked_at':AT.isoformat()}}
        self.assertEqual(run('content-nightly',values)['item_count'],1)
        values['boards/content/posts.json']['docs']['a']['scheduledIn']='fixture'
        values['gate/content.json']={'checked_at':AT.isoformat(),'complete':True,'has_work':False}
        self.assertFalse(run('content-nightly',values)['has_work'])
        values['boards/content/replies.json']['docs']['b']={'status':'open'}
        self.assertTrue(run('content-nightly',values)['has_work'])

    def test_FK_actual_changed_inbox_cannot_be_consumed_by_poll(self):
        values={'@fk-changed':{'asOf':AT.isoformat(),'newJobs':[],'changed':{},'inbox':['fixture']}}
        a=run('field-knowledge-delta',values);b=run('field-knowledge-delta',values)
        self.assertTrue(a['has_work']);self.assertEqual(a['sourceFingerprint'],b['sourceFingerprint']);self.assertEqual(a['item_count'],1)

    def test_FK_empty_needs_all_project_mail_revisions_and_done_receipt(self):
        values={'@fk-changed':{'asOf':AT.isoformat(),'complete':True,'newJobs':[],'changed':{},'inbox':[],'inboxSince':(AT-timedelta(hours=1)).isoformat()},
          '@pc-state':{'ideaSourcesAt27':AT.isoformat(),'ideaSources27':{'sources':{'Email all folders':{'complete':True,'cycleStarted':'fixture'}}}},
          'boards/cc/chat-history27/index.json':{'updatedAt':AT.isoformat(),'complete':True,'states':{'seat':{'projectDocsComplete':True}},'documents':{}},
          'boards/cc/reply-input26.json':{'asOf':AT.isoformat(),'complete':True,'messages':[]}}
        first=run('field-knowledge-sync',values);self.assertTrue(first['has_work'])
        receipt={'status':'done','sourceFingerprint':first['sourceFingerprint'],'at':AT.isoformat()}
        self.assertFalse(run('field-knowledge-sync',values,receipt)['has_work'])
        values['@pc-state']['ideaSources27']['sources']['Email all folders']['complete']=False
        self.assertTrue(run('field-knowledge-sync',values,receipt)['blocked'])

    def test_FK_legacy_empty_arrays_are_not_proof_of_complete_enumeration(self):
        values={'@fk-changed':{'asOf':AT.isoformat(),'newJobs':[],'changed':{},'inbox':[]}}
        result=run('field-knowledge-delta',values)
        self.assertTrue(result['has_work']);self.assertTrue(result['blocked'])
        self.assertEqual(result['reason'],'FK_empty_scan_requires_explicit_complete_enumeration')

    def test_ideas_remaining_checkpoint_and_collection_complete(self):
        values={'@ideas-index':{'unreviewedCount':0,'updatedAt':AT.isoformat(),'sourceCollectionComplete':True},
                'boards/parking/review27.json':{'remainingIds':[],'complete':True,'indexUpdatedAt':AT.isoformat()}}
        self.assertFalse(run('ideas-judgment-r27',values)['has_work'])
        values['boards/parking/review27.json']['remainingIds']=['fixture']
        self.assertTrue(run('ideas-judgment-r27',values)['has_work'])
        values['boards/parking/review27.json']['remainingIds']=[];values['@ideas-index']['sourceCollectionComplete']=False
        self.assertTrue(run('ideas-judgment-r27',values)['blocked'])

    def test_bid_new_scan_IDs_and_unchanged_requires_done(self):
        values={'boards/proposal/scan_plan.json':{'asOf':AT.isoformat(),'outlookAvailable':True,'problems':[],
             'people':{'tom':{'folders':{'new':[{'bid_id':'fixture'}]}}}},'boards/proposal/bids.json':{'docs':{}}}
        d=run('bid-refresh',values);self.assertEqual(d['item_count'],1)
        values['boards/proposal/scan_plan.json']['people']['tom']['folders']['new']=[]
        d=run('bid-refresh',values);self.assertTrue(d['has_work'])
        self.assertFalse(run('bid-refresh',values,{'status':'done','sourceFingerprint':d['sourceFingerprint']})['has_work'])

    def test_registry_covers_every_full_fixture_roster_entry(self):
        from test_fallback_gates28 import RULES
        self.assertFalse({j['job'] for j in g.parse_rules(RULES)['jobs']}-s.ADAPTERS.keys())
        self.assertTrue(run('new-unknown-job',{})['blocked'])

if __name__=='__main__':unittest.main()
