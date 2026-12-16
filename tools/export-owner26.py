"""Bounded read-only acceptance export to private SharePoint screenshots folder.

Uses the existing PC Graph registration; this is not installed-app MSAL proof.
Never writes mail, sends, changes credentials, or commits mailbox contents.
"""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import sys,json
sys.path.insert(0,'C:/OmniAgent/common')
from mailgraph import open_graph
OUT=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/cc-fixes-1204/shots-26/mail-owner-get26.json'
def main():
 now=datetime.now(timezone.utc);result={'asOf':now.isoformat(),'kind':'Existing PC Graph delegated GET; not Command Center installed-app authentication','failures':{}}
 with open_graph(dry_run=True,job='R26 owner acceptance GET export') as mail:
  me=mail.request('GET','/me',params={'$select':'userPrincipalName,mail'})
  if str(me.get('userPrincipalName','')).lower()!='tcm@omnimechusa.com':raise RuntimeError('Owner account identity did not match; export stopped')
  result['account']='tcm@omnimechusa.com'
  queries={
   'inbox':('/me/mailFolders/inbox/messages',{'$top':100,'$orderby':'receivedDateTime desc','$select':'id,internetMessageId,subject,from,receivedDateTime,isRead,bodyPreview,body,conversationId,parentFolderId,webLink,hasAttachments'}),
   'drafts':('/me/mailFolders/drafts/messages',{'$top':100,'$filter':'createdDateTime ge '+(now-timedelta(days=14)).isoformat(),'$select':'id,subject,body,bodyPreview,toRecipients,createdDateTime,lastModifiedDateTime,webLink,hasAttachments','$expand':'attachments($select=id,name,contentType)'}),
   'calendar':('/me/calendarView',{'startDateTime':(now-timedelta(days=1)).isoformat(),'endDateTime':(now+timedelta(days=7)).isoformat(),'$top':100,'$select':'id,subject,start,end,isAllDay,webLink,responseStatus,attendees,organizer'}),
   'lists':('/me/todo/lists',{'$top':100}),
   'folders':('/me/mailFolders',{'$top':100,'$select':'id,displayName,parentFolderId,childFolderCount'})}
  for key,(path,params) in queries.items():
   try:result[key]=list(mail.pages(path,params));print(key,len(result[key]),flush=True)
   except Exception as error:result['failures'][key]=type(error).__name__+': '+str(error);result[key]=[]
  result['tasks']={}
  for row in result['lists']:
   result['tasks'][row['id']]=list(mail.pages('/me/todo/lists/'+row['id']+'/tasks',{'$top':100}))
  result['history']={}
  for conversation in dict.fromkeys(r.get('conversationId') for r in result['inbox'] if r.get('conversationId')):
   result['history'][conversation]=list(mail.pages('/me/messages',{'$filter':"conversationId eq '"+conversation.replace("'","''")+"'",'$top':100,'$select':'parentFolderId,receivedDateTime'}))
 root=OUT.parents[2]
 counts=json.loads((root/'boards/cc/mailstats.json').read_text(encoding='utf-8-sig')).get('docs',{}).get('days',{})
 result['dayCounts']=counts.get('days',{});result['dayCountsAsOf']=counts.get('checkedAt')
 index={}
 for file in (root/'assistant').glob('mail-folders*.json'):
  for row in json.loads(file.read_text(encoding='utf-8-sig')).get('value',[]):index[row['id']]=row
 result['folderIndex']=list(index.values());result['folderIndexKind']='Existing private Outlook-folder export; live root folders above. Not a live recursive-folder acceptance claim.'
 OUT.parent.mkdir(parents=True,exist_ok=True);OUT.write_text(json.dumps(result,ensure_ascii=False),encoding='utf-8')
 print('Verified own account; private export complete. No mailbox writes.',flush=True)
if __name__=='__main__':main()
