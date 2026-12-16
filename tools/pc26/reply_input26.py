"""GET-only full Inbox input for the existing three Claude reply-draft jobs."""
from pathlib import Path
from datetime import datetime,timezone
import json,os
def run(mail,root):
 root=Path(root);fields='id,internetMessageId,conversationId,subject,from,receivedDateTime,body,bodyPreview,parentFolderId,webLink,hasAttachments,categories'
 rows=list(mail.pages('/me/mailFolders/inbox/messages',{'$top':100,'$select':fields,'$orderby':'receivedDateTime desc'}))
 try:rq=json.loads((root/'boards/cc/replyq.json').read_text(encoding='utf-8-sig')).get('docs',{})
 except FileNotFoundError:rq={}
 by={r.get('imid'):r for r in rq.values()};threads={}
 for message in rows:
  key=message.get('conversationId') or message['id'];threads.setdefault(key,[]).append(message)
 missing=[]
 for key,messages in threads.items():
  latest=max(messages,key=lambda r:r.get('receivedDateTime',''));record=by.get(latest.get('internetMessageId'),{})
  if not record.get('draft') and record.get('needsReply') is not False:missing.append({'conversationId':key,'messageId':latest['id'],'internetMessageId':latest.get('internetMessageId'),'received':latest.get('receivedDateTime')})
 body={'asOf':datetime.now(timezone.utc).isoformat(),'writer':'Existing Omni Parking Ingest / reply_input26.py','mailbox':'tcm@omnimechusa.com','complete':True,'messageCount':len(rows),'threadCount':len(threads),'messages':rows,'needsClassificationOrDraft':missing}
 target=root/'boards/cc/reply-input26.json';target.parent.mkdir(parents=True,exist_ok=True);tmp=target.with_suffix('.r26.tmp');tmp.write_text(json.dumps(body,ensure_ascii=False,indent=1),encoding='utf-8');os.replace(tmp,target)
 try:from bug_reports26 import project as bug_reports26
 except ModuleNotFoundError:from pc26.bug_reports26 import project as bug_reports26
 bug_reports26(rows,root,body['asOf'])
 return {'asOf':body['asOf'],'messages':len(rows),'threads':len(threads),'needsClassificationOrDraft':len(missing),'graphWrites':0}
