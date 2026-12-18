import unittest,sys,tempfile,json,csv,gzip
from unittest.mock import patch
import uuid
from pathlib import Path
sys.path.insert(0,str(Path(__file__).parent/'pc27'))
from notes27 import decode
from operating_sources27 import run,write
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
import team_requests27,idea_sources27
from raw_state27 import raw_folder,resolve_raw
from leadtime_asked27 import preserve_asked

def chunk(number,data):
    value=len(data);encoded=[]
    while value>127:encoded.append((value&127)|128);value>>=7
    return bytes([number*8+2]+encoded+[value])+data

class Sources27(unittest.TestCase):
    def test_po_links_read_current_items_and_legacy_docs_without_ambiguous_links(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/'outputs';agent=Path(temp)/'agent'
            write(root/'boards/leadtime/pos.json',{'updatedAt':'2026-12-16T14:10:00Z','items':[{'po':'100','sourcePoId':'current-id'},{'po':'ambiguous','sourcePoId':'id-one'}],'docs':{'old':{'po':'99','sourcePoId':'legacy-id'}}})
            write(agent/'leadtime/po-ids27.json',{'items':[{'po':'ambiguous','id':'id-two'}]})
            run(root,agent)
            docs=json.loads((root/'boards/leadtime/po-links27.json').read_text())['docs']
            self.assertEqual(docs['100']['id'],'current-id');self.assertEqual(docs['99']['id'],'legacy-id')
            self.assertNotIn('ambiguous',docs)
    def test_daily_merge_keeps_asked_actor_and_local_business_day_with_latest_stamp(self):
        old={'etaAskedAt':'2026-12-11T05:00:00Z','etaAskedBy':'Tom','etaAskedDay':'2026-12-10'}
        newer={'etaAskedAt':'2026-12-12T04:00:00Z','etaAskedBy':'engineering@omnimechusa.com','etaAskedDay':'2026-12-11'}
        winner={**old};preserve_asked(winner,newer,old);self.assertEqual(winner,newer)
        winner={**newer};preserve_asked(winner,old,newer);self.assertEqual(winner,newer)
        equivalent={**old,'etaAskedAt':'2026-12-10T21:00:00-08:00'}
        winner={**old};preserve_asked(winner,equivalent,old);self.assertEqual(winner,old)
    def test_raw_batches_preserve_every_record_and_stable_source_identity(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp);rows=[{'id':str(i),'text':'Raw source '+str(i),'time':'2026-12-01'} for i in range(1101)]
            with patch.object(idea_sources27,'notes',return_value={'notes':[],'complete':False,'errors':['locked source retained']}),patch.object(idea_sources27,'sms',return_value={'messages':rows,'complete':True}):
                result=idea_sources27.run(root)
            index=json.loads((raw_folder(root)/'index.json').read_text())
            self.assertFalse((root/'boards/parking/raw27').exists())
            self.assertEqual(result['items'],1101);self.assertEqual(len(list(raw_folder(root).glob('batch-*.json'))),2)
            seen=set()
            self.assertEqual(index['itemCount'],1101);self.assertLessEqual(len(index['items']),100)
            for group in index['indexes']:
                page=group['firstPage']
                while page:
                    chunk=json.loads(resolve_raw(root,page).read_text())
                    for row in chunk['items'].values():
                        raw=json.loads(resolve_raw(root,row['path']).read_text())['records'][row['recordKey']];seen.add(raw['id'])
                    page=chunk['next']
            self.assertEqual(seen,{str(i) for i in range(1101)})
            self.assertFalse(index['sources']['Apple Notes']['complete'])

    def test_own_drive_company_outbox_publishes_date_assign_done_for_both_areas(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp);requests={};rows=[]
            for area in ['construction','service']:
                for i,change in enumerate([{'due':'2026-12-18'},{'assignee':'Josh'},{'status':'done'}]):
                    ident=str(uuid.uuid4());name=ident+'.json';rows.append({'id':ident,'name':name})
                    requests[name]={'id':ident,'by':'lucas.barker@omnimechusa.com','actor':'lucas','area':area,'itemId':'fixture-only','patch':change,'status':'pending','requestedAt':f'2026-12-15T12:00:0{i}Z'}
            class Graph:
                def pages(self,path,params):return rows if 'lucas.barker' in path and '/ops-requests:' in path else []
                def request(self,method,path,**kwargs):
                    self.assertion=method
                    if method!='GET':raise AssertionError('Graph writer forbidden')
                    return requests[path.split('/')[-2].removesuffix(':')]
            graph=Graph();receipt=team_requests27.run(root,graph)
            self.assertEqual(receipt['accepted'],6)
            for area in ['construction','service']:
                result=json.loads((root/'boards'/area/'todo-state.json').read_text())['docs']['fixture-only']
                self.assertEqual((result['status'],result['due'],result['assignee'],result['actor']),('done','2026-12-18','Josh','lucas'))
            self.assertEqual(team_requests27.run(root,graph)['accepted'],0)

    def test_recovered_note_stage_preserves_all_other_sources_and_mail_cursor(self):
        from raw_state27 import publish,load
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)
            relative='boards/parking/raw27/original.json'
            raw={'id':'untouched','text':'Original retained source'}
            write(resolve_raw(root,relative),raw)
            previous={'schemaVersion':2,'items':{'untouched':{'source':'Email all folders','path':relative,'sourceDate':None}},
                'sources':{'Email all folders':{'complete':False,'nextCursor':'https://graph.microsoft.com/v1.0/me/messages?$skip=1000','staged':1},'Apple Notes':{'complete':False,'staged':0}},'continuationPending':True}
            publish(root,previous)
            note={'id':'1616','text':'Recovered fixture note','sourceDate':'2018-01-01T00:00:00Z','backupAsOf':'2026-12-05T00:00:00Z'}
            with patch.object(idea_sources27,'notes',return_value={'notes':[note],'complete':True,'errors':[]}):
                result=idea_sources27.refresh_notes_stage(root)
                again=idea_sources27.refresh_notes_stage(root)
            current=load(root)
            self.assertEqual(current['items']['untouched'],previous['items']['untouched'])
            self.assertEqual(current['sources']['Email all folders'],previous['sources']['Email all folders'])
            self.assertEqual(json.loads(resolve_raw(root,relative).read_text()),raw)
            self.assertTrue(current['continuationPending'])
            self.assertTrue(current['sources']['Apple Notes']['complete'])
            self.assertEqual(result['recovered'],1);self.assertFalse(again['writes'])
            new=next(v for v in current['items'].values() if v['source']=='Apple Notes')
            self.assertEqual(new['sourceDate'],note['sourceDate'])
            self.assertFalse((root/'boards/parking/raw27').exists())

    def test_exact_nested_notes_schema_handles_unicode_and_rejects_truncation(self):
        text='A real note!\nHeat pump idea 🦁'
        blob=chunk(2,chunk(3,chunk(2,text.encode())))
        self.assertEqual(decode(gzip.compress(blob)),text)
        with self.assertRaises((ValueError,IndexError)):decode(blob[:-2])
    def test_callback_values_are_copied_from_matcher_and_missing_is_not_zero(self):
        with tempfile.TemporaryDirectory() as temp:
            root=Path(temp)/'outputs';agent=Path(temp)/'agent'
            write(agent/'leadtime/job-directory.json',[{'jobId':'1','sourceStatus':'Work Complete','job':'Fixture'}])
            write(root/'boards/leadtime/pos.json',{'updatedAt':'2026-12-16T14:10:00Z'})
            write(root/'boards/maint/callbacks.json',{'docs':{'a':{'customIdentifier':'9260001'},'b':{'customIdentifier':'9260002'}}})
            folder=agent/'scorecard/work/out/p_this_quarter';folder.mkdir(parents=True)
            with (folder/'callbacks.csv').open('w',newline='') as stream:
                writer=csv.DictWriter(stream,fieldnames=['warranty_job','install','hours','cost','confidence','note']);writer.writeheader();writer.writerow({'warranty_job':'9260001','install':'26119','hours':'2.5','cost':'201.50','confidence':'reviewed'})
            self.assertEqual(run(root,agent)['quarterCallbacks'],1)
            result=json.loads((root/'boards/maint/callback-matches27.json').read_text())
            self.assertEqual(result['docs']['a']['callbackHours'],2.5);self.assertEqual(result['docs']['a']['callbackCost'],201.5);self.assertNotIn('b',result['docs'])

if __name__=='__main__':unittest.main()
