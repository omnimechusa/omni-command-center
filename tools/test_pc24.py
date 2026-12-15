import unittest
import tempfile
from pathlib import Path
from unittest.mock import patch
import json
import io
import pc24
import chat_export24
import desk24
import credential24
import ctypes
from types import SimpleNamespace


class PC24Tests(unittest.TestCase):
    def test_empty_legacy_text_uses_full_live_content_blocks(self):
        result=chat_export24.exchange([
            {'sender':'human','text':'','content':[{'type':'text','text':'Full question'}]},
            {'sender':'assistant','text':'','content':[{'type':'thinking','thinking':'Not a reply'},{'type':'text','text':'First full reply'}]},
            {'sender':'assistant','text':'','content':[{'type':'text','text':'Second full reply'}]}])
        self.assertEqual(result['human'],'Full question')
        self.assertEqual(result['assistants'],['First full reply','Second full reply'])

    def test_credential_writer_passes_raw_utf8_and_retains_existing(self):
        written=[]
        def write(pointer,flags):
            row=ctypes.cast(pointer,ctypes.POINTER(credential24.Credential)).contents
            written.append(ctypes.string_at(row.CredentialBlob,row.CredentialBlobSize))
            self.assertEqual(row.Type,1);self.assertEqual(row.Persist,2)
            return True
        api=SimpleNamespace(CredReadW=lambda *args:False,CredFree=lambda *args:None,CredWriteW=write)
        value={'sessionKey':'synthetic-key-λ','organization':'synthetic-org'}
        with patch.object(credential24.ctypes,'get_last_error',return_value=1168):
            credential24.write_utf8('synthetic/target',value,'synthetic',api=api)
        self.assertEqual(json.loads(written[0].decode('utf-8')),value)
        api.CredReadW=lambda *args:True
        with self.assertRaises(FileExistsError):credential24.write_utf8('synthetic/target',value,'synthetic',api=api)
        self.assertEqual(len(written),1)

    def test_existing_invalid_credential_never_falls_back_to_writer(self):
        fake=SimpleNamespace(CRED_TYPE_GENERIC=1,CredRead=lambda *args:{'CredentialBlob':b'not json'})
        with patch.dict('sys.modules',{'win32cred':fake}),patch.object(credential24,'write_utf8') as writer:
            with self.assertRaisesRegex(RuntimeError,'saved_credential_unreadable'):chat_export24.secret('TCM')
            writer.assert_not_called()

    def test_full_selected_conversation_branch(self):
        payload={'current_leaf_message_uuid':'a2','chat_messages':[
            {'uuid':'h','sender':'human','text':'Question'},
            {'uuid':'old','parent_message_uuid':'h','sender':'assistant','text':'Other branch'},
            {'uuid':'a1','parent_message_uuid':'h','sender':'assistant','text':'First'},
            {'uuid':'a2','parent_message_uuid':'a1','sender':'assistant','text':'Second'}]}
        exchange=chat_export24.exchange(chat_export24.branch(payload))
        self.assertEqual(exchange['human'],'Question')
        self.assertEqual(exchange['assistants'],['First','Second'])

    def test_self_texts_and_tagged_tasks_only(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'assistant').mkdir()
            (root/'assistant/todo-snapshot.json').write_text(json.dumps({'lists':[{'tasks':[{'id':'t','title':'Someday idea'}, {'id':'n','title':'Regular task'}]}]}))
            (root/'assistant/texts-new.json').write_text(json.dumps({'messages':[{'id':'one','text':'Other person','is_from_me':True},{'id':'two','text':'Self note','isSelf':True}]}))
            items=pc24.idea_candidates(root)
            self.assertEqual([r['title'] for r in items],['Someday idea','Self note'])

    def test_report_categories(self):
        self.assertEqual(pc24.report_kind('Weekly Timecard Exceptions Report'),'timecard')
        self.assertEqual(pc24.report_kind('Daily Check-ins'),'daily')
        self.assertEqual(pc24.report_kind('Thursday report'),'thursday')
        self.assertIsNone(pc24.report_kind('Unrelated note'))

    def test_excel_table_preserves_values_and_escapes_html(self):
        import openpyxl
        book=openpyxl.Workbook();book.active.append(['Person','Hours']);book.active.append(['<script>',7.25]);output=io.BytesIO();book.save(output)
        html=pc24.excel_html(output.getvalue())
        self.assertIn('7.25',html);self.assertIn('&lt;script&gt;',html);self.assertNotIn('<script>',html)

    def test_import_reports_never_mutates_graph(self):
        class Graph:
            def pages(self,path,params=None):
                self.test.assertTrue(path.startswith('/me/messages'))
                return iter([{'id':'one','subject':'Daily check-in','receivedDateTime':'2999-01-01T00:00:00Z','bodyPreview':'Body'}])
        graph=Graph();graph.test=self
        with tempfile.TemporaryDirectory() as directory,patch.object(pc24,'CO',Path(directory)):
            first=pc24.import_reports(graph);second=pc24.import_reports(graph)
            self.assertEqual(first['added'],1);self.assertEqual(second['added'],0)
            rows=json.loads((Path(directory)/'boards/reports/items.json').read_text())['docs']
            self.assertEqual(len(rows),1)


    def test_team_wrap_preserves_operations_and_removes_scoring(self):
        with tempfile.TemporaryDirectory() as directory:
            root=Path(directory);(root/'wrapup').mkdir()
            head='<html><body><table><tr><td><a href="?id=398">Operational action</a>'
            score='<table><tr><td style="letter-spacing:1.4px;color:white">TEAM SCORE</td></tr></table><p>PRIVATE SCORING 999</p>'
            source=root/'wrapup/wrapup.html';source.write_text(head+score+'</td></tr></table></body></html>')
            self.assertTrue(pc24.team_wrap_projection(root)['changed'])
            html=(root/'boards/operations/wrapup-team.html').read_text()
            self.assertIn('?id=398',html);self.assertNotIn('999',html);self.assertNotIn('TEAM SCORE',html)
            self.assertFalse(pc24.team_wrap_projection(root)['changed'])
            source.write_text(head+score+'<table><tr><td style="letter-spacing:1.4px;color:white">ANOTHER OPERATING SECTION</td></tr></table>')
            with self.assertRaisesRegex(ValueError,'unrecognized'):pc24.team_wrap_projection(root)
            self.assertEqual((root/'boards/operations/wrapup-team.html').read_text(),html)

    def test_desk_requests_only_release_after_actual_return(self):
        state={};queue={'docs':{'one':{'status':'desk-pending','createdAt':'2026-12-14T08:00:00Z'},'working':{'status':'working'},'malformed':{'status':'desk-pending','createdAt':'bad'}}}
        now=1797235800
        self.assertEqual(desk24.changes(queue,state,{'active':True,'lastInputAt':now},now),{})
        self.assertEqual(desk24.changes(queue,state,{'active':False},now),{})
        self.assertEqual(desk24.changes(queue,state,{'active':True,'lastInputAt':now-1},now+1),{})
        result=desk24.changes(queue,state,{'active':True,'lastInputAt':now+2},now+3)
        self.assertEqual(list(result),['one']);self.assertEqual(result['one']['status'],'new')
        self.assertEqual(queue['docs']['one']['status'],'desk-pending')


if __name__=='__main__':unittest.main()
