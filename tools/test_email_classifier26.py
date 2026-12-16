import unittest,tempfile,json,sys
from pathlib import Path
from datetime import datetime,timezone
sys.path.insert(0,str(Path(__file__).parent/'pc26'))
import email_classifier26 as c

def message(ident='human',sender='person@vendor.example',subject='Job 26119: can you confirm?',body='Please confirm the quote?'):
 return {'id':ident,'internetMessageId':'<'+ident+'>','conversationId':ident,'subject':subject,'receivedDateTime':'2026-12-15T18:00:00Z',
         'from':{'emailAddress':{'address':sender,'name':'Sender'}},'toRecipients':[{'emailAddress':{'address':c.OWNER}}],
         'body':{'contentType':'text','content':body},'webLink':'https://outlook.office.com/mail/fixture/'+ident}

class Mail:
 def __init__(self,rows,callback=None):self.rows=rows;self.calls=[];self.callback=callback
 def pages(self,path,params):
  self.calls.append((path,params))
  if '/inbox/messages' in path:return list(self.rows)
  if path.endswith('/attachments'):return [{'name':'scope.pdf','isInline':False},{'name':'logo.jpg','isInline':True}]
  if self.callback:self.callback();self.callback=None
  return []

class Classifier(unittest.TestCase):
 def test_positive_automation_and_human_folder_not_permission_to_clear(self):
  human=message();learned={'mapping':{'sender:person@vendor.example':{'folderName':'Projects/26119'}}}
  decision=c.classify(human,learned);self.assertTrue(decision['needsReply']);self.assertEqual(decision['folder'],'Projects/26119')
  bulk=message('bulk');bulk['internetMessageHeaders']=[{'name':'List-Unsubscribe','value':'<mailto:unsubscribe@example.com>'}]
  self.assertFalse(c.classify(bulk)['needsReply'])
  self.assertFalse(c.classify(message(sender='no-reply@vendor.example'))['needsReply'])
  self.assertTrue(c.classify(message(sender='sales@vendor.example',subject='Just checking'))['needsReply'])

 def test_bid_invite_routes_and_platform_questions_stay(self):
  self.assertEqual(c.classify(message(sender='notifications@buildingconnected.com',subject='Invitation to bid on 26119'))['route'],'bidboard')
  self.assertTrue(c.classify(message(sender='notifications@buildingconnected.com',subject='New message: RFI question'))['needsReply'])

 def test_newest_body_strips_history_and_signature(self):
  m=message(body='Question?\nSecond line.\nThanks,\nJane\n--\nPhone')
  self.assertEqual(c.newest_text(m),'Question?\nSecond line.')
  m['body']={'contentType':'html','content':'<div>Current question?</div><div class="gmail_signature">Signature</div><blockquote>Old history</blockquote>'}
  self.assertEqual(c.newest_text(m),'Current question?')
  m=message(body='Understood!\nThanks,\nSender signature')
  self.assertEqual(c.newest_text(m),'Understood!')
  m=message(body='Here are the files.\nJane Example\nPresident\nPhone');m['from']={'emailAddress':{'address':'jane@example.test','name':'Jane Example'}}
  self.assertEqual(c.newest_text(m),'Here are the files.')

 def test_multibyte_packet_budget_has_lossless_detail_reference(self):
  m=message(body='工程🙂'*3000);m['toRecipients']*=30
  full=c.packet(m,{'folder':None},[{'who':'a','line':'x'*500}]*2,['scope.pdf']*20)
  small=c.compact(full,'boards/cc/replyq-packet-details26/fixture.json')
  self.assertLessEqual(len(json.dumps(small,ensure_ascii=False,separators=(',',':')).encode()),1500)
  self.assertTrue(small['abridged']);self.assertEqual(len(full['body']),9000)

 def test_human_update_during_reads_wins_and_queue_is_newest_only(self):
  with tempfile.TemporaryDirectory() as temp:
   root=Path(temp);base=root/'boards/cc';base.mkdir(parents=True)
   bulk=message('bulk','noreply@vendor.example','Notification','A notice')
   old=message('older');new=message('newer');old['conversationId']=new['conversationId']='one-thread';new['receivedDateTime']='2026-12-15T19:00:00Z';new['hasAttachments']=True
   (base/'replymeta.json').write_text(json.dumps({'docs':{'status':{'inboxThreads':143,'complete':False}}}))
   def concurrent():
    (base/'replyq.json').write_text(json.dumps({'docs':{'tom-edit':{'imid':'<newer>','draft':'Tom typed this!','editedByTom':True}}}))
   mail=Mail([bulk,old,new],concurrent);stats=c.run(mail,root,datetime(2026,12,16,1,tzinfo=timezone.utc))
   q=json.loads((base/'replyq.json').read_text());self.assertEqual(q['docs']['tom-edit']['draft'],'Tom typed this!')
   self.assertEqual(stats['waiting'],0);self.assertEqual(stats['drafted'],1);self.assertEqual(stats['newNoReplyRecords'],1)
   self.assertTrue(any(x.get('needsReply') is False for x in q['docs'].values()))
   meta=json.loads((base/'replymeta.json').read_text());self.assertEqual(meta['docs']['status']['inboxThreads'],143)
   self.assertEqual(meta['docs']['pc26']['graphWrites'],0)
   again=c.run(Mail([bulk,old,new]),root,datetime(2026,12,16,1,15,tzinfo=timezone.utc));self.assertEqual(again['newNoReplyRecords'],0)

 def test_one_packet_per_latest_thread_and_attachment_names_only(self):
  with tempfile.TemporaryDirectory() as temp:
   old=message('old');new=message('new');old['conversationId']=new['conversationId']='thread';new['receivedDateTime']='2026-12-15T19:00:00Z';new['hasAttachments']=True
   result=c.run(Mail([old,new]),temp);packets=json.loads((Path(temp)/'boards/cc/replyq-packets.json').read_text())['docs']
   self.assertEqual(result['waiting'],1);packet=next(iter(packets.values()));self.assertEqual(packet['imid'],'<new>');self.assertEqual(packet['attachments'],['scope.pdf'])

 def test_cadence_quarter_hour_weekdays_only(self):
  def at(text):return datetime.fromisoformat(text)
  self.assertFalse(c.due(at('2026-12-15T05:59:00-08:00'))[0]);self.assertTrue(c.due(at('2026-12-15T06:00:00-08:00'))[0])
  self.assertTrue(c.due(at('2026-12-15T19:00:00-08:00'))[0]);self.assertFalse(c.due(at('2026-12-15T19:01:00-08:00'))[0])
  self.assertFalse(c.due(at('2026-12-19T12:00:00-08:00'))[0]);slot=c.due(at('2026-12-15T12:00:00-08:00'))[1];self.assertFalse(c.due(at('2026-12-15T12:05:00-08:00'),slot)[0])

 def test_forwarded_and_inline_context_has_exact_source_not_a_guessed_empty_body(self):
  with tempfile.TemporaryDirectory() as temp:
   forwarded=message('forward',subject='Fw: plans',body='FYI\nFrom: Original sender\nActual forwarded request')
   inline=message('inline',body='My red marks are below.\nFrom: Previous sender\nNew inline response')
   c.run(Mail([forwarded,inline]),temp);root=Path(temp);packets=json.loads((root/'boards/cc/replyq-packets.json').read_text())['docs']
   for small in packets.values():
    self.assertLessEqual(len(json.dumps(small,ensure_ascii=False,separators=(',',':')).encode()),1500)
    full=json.loads((root/small['detailPath']).read_text()) if small.get('detailPath') else small
    self.assertTrue(full['contextRequired']);source=json.loads((root/full['sourceDetailPath']).read_text())
    expected=forwarded if source['id']=='forward' else inline
    self.assertEqual(source['body'],expected['body'])
