from pathlib import Path
from unittest.mock import Mock
import importlib.util,json,tempfile,unittest
spec=importlib.util.spec_from_file_location('reply26',Path(__file__).parent/'pc26/reply_input26.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class ReplyInput(unittest.TestCase):
 def test_newest_inbox_message_is_reconciled_without_scan_cap(self):
  with tempfile.TemporaryDirectory() as d:
   root=Path(d);p=root/'boards/cc/replyq.json';p.parent.mkdir(parents=True);p.write_text(json.dumps({'docs':{'draft':{'imid':'current','draft':'Ready!'},'none':{'imid':'no-reply','needsReply':False}}}))
   rows=[{'id':str(i),'internetMessageId':'unknown-'+str(i),'conversationId':'thread-'+str(i),'receivedDateTime':'2026-12-15T12:00:00Z'} for i in range(150)]+[{'id':'draft','internetMessageId':'current','conversationId':'draft','receivedDateTime':'2026-12-15T12:00:00Z'},{'id':'none','internetMessageId':'no-reply','conversationId':'none','receivedDateTime':'2026-12-15T12:00:00Z'}]
   graph=Mock();graph.pages.return_value=iter(rows);r=m.run(graph,root);self.assertEqual(r['messages'],152);self.assertEqual(r['needsClassificationOrDraft'],150);graph.request.assert_not_called();self.assertTrue(json.loads((root/'boards/cc/reply-input26.json').read_text())['complete'])
