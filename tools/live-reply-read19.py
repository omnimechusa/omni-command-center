"""READ-ONLY side of the opt-in, self-email-only live draft proof. Never sends mail."""
from pathlib import Path
import sys,json
sys.path.insert(0,'C:/OmniAgent/common')
from mailgraph import open_graph
operation=sys.argv[1]
if operation=='signature':
 root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/cc'
 cache=json.loads((root/'sig.json').read_text(encoding='utf-8-sig'));print(json.dumps({'html':cache.get('html') or (root/'SIG-BLOCK.html').read_text(encoding='utf-8-sig')}));sys.exit(0)
with open_graph(dry_run=True) as graph:
 if operation=='find':
  sent=graph.request('GET','/me/mailFolders/sentitems?$select=id')['id']
  values=graph.request('GET','/me/messages',params={'$filter':"subject eq 'CC draft test' and isDraft eq false",'$top':50,'$select':'id,subject,isDraft,from,toRecipients,parentFolderId,receivedDateTime,body,bodyPreview,internetMessageId,isRead,webLink,conversationId'})['value']
  found=[m for m in values if m['from']['emailAddress']['address'].lower()=='tcm@omnimechusa.com' and any(r['emailAddress']['address'].lower()=='tcm@omnimechusa.com' for r in m.get('toRecipients',[])) and m['parentFolderId']!=sent]
  print(json.dumps({'message':found[0] if found else None}))
 elif operation=='sent':
  value=graph.request('GET','/me/mailFolders/sentitems/messages',params={'$top':100,'$orderby':'sentDateTime desc','$select':'id,sentDateTime'})
  print(json.dumps({'ids':[m['id'] for m in value['value']]}))
 elif operation=='drafts':
  value=graph.request('GET','/me/mailFolders/drafts/messages',params={'$top':100,'$orderby':'createdDateTime desc','$select':'id,subject,body,isDraft,toRecipients,createdDateTime,lastModifiedDateTime,webLink'})
  print(json.dumps({'value':[m for m in value['value'] if 'cc draft test' in m.get('subject','').lower()]}))
 else:raise ValueError('Only find/sent/drafts/signature reads are allowed')
