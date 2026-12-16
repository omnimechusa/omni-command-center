"""Project explicitly tagged/subject CC bug Inbox mail into owner triage.

Called from the existing GET-only Inbox importer; no extra mailbox scan or write.
"""
from pathlib import Path
from hashlib import sha256
import re
try:from operating_requests26 import write
except ModuleNotFoundError:from pc26.operating_requests26 import write

def project(messages,root,as_of):
 threads={}
 for message in messages:
  subject=str(message.get('subject') or '');categories=message.get('categories') or []
  if not re.match(r'^(?:(?:re|fw|fwd):\s*)*cc[\s-]+bug\b',subject,re.I) and not any(str(c).casefold()=='cc bug' for c in categories):continue
  key=message.get('conversationId') or message.get('id')
  if key and message.get('receivedDateTime','')>threads.get(key,{}).get('receivedDateTime',''):threads[key]=message
 docs={}
 for thread,message in threads.items():
  ident='ccbug-'+sha256((thread+'|'+str(message['id'])).encode()).hexdigest()[:24];sender=(message.get('from') or {}).get('emailAddress') or {};name=sender.get('name') or sender.get('address') or 'A team member'
  docs[ident]={'id':ident,'status':'needs-tom','system':'Command Center bug report','subject':message.get('subject') or 'CC bug','summary':name+' reported a Command Center problem.','impact':'The board action described in their email needs review.','tried':'The original email is linked; this importer has not attempted a repair.','cause':message.get('bodyPreview','')[:4000],'proposedFix':'Review the report and approve a fix with its exact route, version and device context.','link':message.get('webLink'),'sourceMessageId':message['id'],'firstSeen':message.get('receivedDateTime'),'lastSeen':message.get('receivedDateTime'),'project':'Org Instructions'}
 result={'updatedAt':as_of,'writer':'Existing Omni Parking Ingest / full Inbox GET / bug_reports26.py','completeInboxRead':True,'docs':docs};write(Path(root)/'boards/cc/bug-reports26.json',result)
 return {'asOf':as_of,'reports':len(docs),'graphWrites':0}
