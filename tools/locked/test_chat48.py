"""Isolated history and journal contracts, with no live network or data writes."""
import sys
import unittest
from pathlib import Path
from unittest.mock import patch
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from pc27 import full_history27 as h
from chat_export24 import collect, SEATS

def ident(i):
    return '00000000-0000-4000-8000-'+str(i).zfill(12)

class HistoryTests(unittest.TestCase):
    def test_text(self):
        msg = {'sender':'assistant','created_at':'2026-01-01','content':[
            {'type':t,'text':t} for t in ['thinking','tool_use','tool_result','text']]}
        self.assertEqual(h.messages([msg]),[dict(role='assistant',at='2026-01-01',text='text')])
        with self.assertRaises(ValueError):
            h.messages([dict(msg,truncated=True)])

    def test_keys_and_refs(self):
        for name in ['New chat','(untitled)','Old unfinished work (from archived chats 2)','Ideas from archived chats']:
            self.assertFalse(h.job(name))
        self.assertEqual(h.job('HOLD superseded - 1-2-26 One! ✓ENG 1-2'),'one')
        for marker in ['OLD chat','CATCH-UP from','HANDOVER','carried over from','Continued from']:
            for tail,expected in [('Exact name', [ident(2)]),('Exact name extra',[])]:
                self.assertEqual(h.references([dict(text=marker+': '+tail)],{'Exact name':{ident(2)}}),expected)
        self.assertEqual(h.references([dict(text='https://claude.ai/chat/'+ident(3))],{}),[ident(3)])

    def test_bounded_cross_seat(self):
        writes,gets={},[]
        history=h.History(Path('fixture'),lambda path,v:writes.update({path.name:v}),lambda d:d['messages'])
        def get(path):
            gets.append(path)
            return {'messages':[{'sender':'human','text':'Example'}]}
        for i,name in enumerate(['Title','Title ✓ENG 1-2','Unrelated']):
            history.register(str(i),{ident(i):dict(name=name,updated_at='2026-01-02')},get)
        rows=[[ident(0),'Title','','2026-01-02','0']]
        with patch.object(Path,'exists',lambda path:path.name in writes):
            first=history.fill(rows,1)
            self.assertEqual((first['read'],first['pending']),(1,1))
            history.fill(rows,1)
            self.assertEqual(history.fill(rows)['read'],0)
            self.assertEqual(history.saved[ident(0)]['previous'],[ident(1)])
            self.assertNotIn(ident(2),history.saved)
            self.assertEqual(len(gets),2)
            history.catalog[ident(0)]['activity']='2026-01-03'
            history.clients['0']=lambda _:1/0
            self.assertEqual(history.fill(rows)['failed'],1)
            self.assertEqual(history.saved[ident(0)]['version'],'2026-01-02')

    def test_archive_retry(self):
        journal=Path('removed.jsonl')
        history=h.History(Path('fixture'),None,None)
        docs={}
        def write(path,value):
            docs[path.name]=value
        event='{"at":"2026-01-02","id":"a","reason":"archived","seat":"A","title":"Example"}'
        with patch.object(h,'load',lambda path,default:docs.get(path.name,default)),patch.object(Path,'exists',return_value=True),patch.object(Path,'read_text',return_value=event):
            args=(Path('fixture'),[journal,journal],history)
            with self.assertRaises(OSError):
                h.archive_log(*args,[],lambda *_:(_ for _ in ()).throw(OSError()))
            h.archive_log(*args,[],write)
            h.archive_log(*args,[['a']],write)
            log=docs['chats-archived.json']
            self.assertEqual(len(log['items']),1)
            self.assertEqual(log['reopened'],['a'])

    def test_task_needs_exact_identity(self):
        def get(path):
            if 'offset=0' in path:return [dict(uuid=ident(1),workspace_session_id='cse_A',name='Example')]
            if path.startswith('/chat_conversations/'):return {'messages':[]}
            return []
        rows,_=collect('ENG',get,[],{},dict(cse_A='Example',cse_B='Example'),[])
        self.assertEqual([r[0] for r in rows],[ident(1),'cse_B'])

if __name__=='__main__':
    unittest.main()
