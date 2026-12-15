"""Read-only delegated Graph export for private R24 browser evidence. No token output."""
from pathlib import Path
from datetime import datetime, timezone, timedelta
import json
import sys
import base64
sys.path.insert(0, 'C:/OmniAgent/common')
from mailgraph import open_graph
root = Path.home() / 'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/cc-fixes-1204/shots-24'
root.mkdir(parents=True, exist_ok=True)
with open_graph(dry_run=True, job='R24 read-only browser evidence') as graph:
    me = graph.request('GET', '/me', params={'$select':'mail,userPrincipalName'})
    identity = me.get('mail') or me.get('userPrincipalName')
    assert identity.lower() == 'tcm@omnimechusa.com'
    scopes=json.loads(base64.urlsafe_b64decode(graph.session.headers['Authorization'].split()[1].split('.')[1]+'==='))['scp'].split()
    fields='id,internetMessageId,subject,from,receivedDateTime,isRead,bodyPreview,body,conversationId,webLink,hasAttachments'
    inbox=list(graph.pages('/me/mailFolders/inbox/messages',params={'$top':100,'$orderby':'receivedDateTime desc','$select':fields}))
    drafts=list(graph.pages('/me/mailFolders/drafts/messages',params={'$filter':'createdDateTime ge '+(datetime.now(timezone.utc)-timedelta(days=14)).isoformat(),'$top':100,'$select':'id,subject,body,bodyPreview,toRecipients,createdDateTime,lastModifiedDateTime,webLink,hasAttachments'}))
    start=datetime.now().astimezone().replace(hour=0,minute=0,second=0,microsecond=0)
    calendar=graph.request('GET','/me/calendarView',params={'startDateTime':start.isoformat(),'endDateTime':(start+timedelta(days=2)).isoformat(),'$top':200},headers={'Prefer':'outlook.timezone="UTC"'})
    tests=list(graph.pages('/me/messages',params={'$search':'"subject:CC draft test"','$top':100,'$select':fields}))
    payload={'asOf':datetime.now(timezone.utc).isoformat(),'identity':identity,'inbox':inbox,'drafts':drafts,'calendar':calendar,'draftTests':tests,'scopes':scopes}
    (root/'mail-private24.json').write_text(json.dumps(payload),encoding='utf-8')
    print(json.dumps({'identity':identity,'inbox':len(inbox),'drafts':len(drafts),'calendar':len(calendar.get('value',[])),'draftTests':len(tests),'scopes':scopes}))
