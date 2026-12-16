"""Read-only Dec 14/15 classifier proof. Does not insert historical mail into queues."""
from pathlib import Path
from datetime import datetime,time,timedelta,timezone
import sys,json
from collections import Counter
import email_classifier26 as c

def replay(mail,root):
 start=datetime(2026,12,14,tzinfo=c.PT).astimezone(timezone.utc);end=datetime(2026,12,16,tzinfo=c.PT).astimezone(timezone.utc)
 messages=list(mail.pages('/me/messages',{'$top':100,'$filter':'receivedDateTime ge '+start.isoformat()+' and receivedDateTime lt '+end.isoformat(),'$select':c.FIELDS+',isDraft'}))
 learned=c.read(Path(root)/'boards/cc/filing-map.json',{});reply=c.read(Path(root)/'boards/cc/replyq.json',{}).get('docs',{});known={r.get('imid'):r for r in reply.values()}
 days={};seen=set();private=[]
 for message in sorted(messages,key=lambda m:m.get('receivedDateTime',''),reverse=True):
  day=c.stamp_day(message.get('receivedDateTime'));row=days.setdefault(day,{'rawAllFolders':0,'excludedDraftOrOutbound':0,'duplicateCopies':0,'uniqueInbound':0,'autoClearEligible':0,'humanOrUnknown':0,'alreadyHasSuggestion':0,'alreadyClassifiedNoReply':0,'potentialDraftThreads':set(),'reasons':Counter()})
  row['rawAllFolders']+=1
  if message.get('isDraft') or c.address(message.get('from'))==c.OWNER and c.OWNER not in c.recipients(message,'toRecipients'):row['excludedDraftOrOutbound']+=1;continue
  ident=message.get('internetMessageId') or message['id']
  if ident in seen:row['duplicateCopies']+=1;continue
  seen.add(ident);row['uniqueInbound']+=1;decision=c.classify(message,learned);old=known.get(message.get('internetMessageId'),{})
  if decision['needsReply'] is False:row['autoClearEligible']+=1;row['reasons'][decision['reason']]+=1
  else:
   row['humanOrUnknown']+=1
   if c.has_draft(old):row['alreadyHasSuggestion']+=1
   elif old.get('needsReply') is False:row['alreadyClassifiedNoReply']+=1
   else:row['potentialDraftThreads'].add(message.get('conversationId') or message['id'])
  private.append({'id':message['id'],'received':message.get('receivedDateTime'),'subject':message.get('subject'),'from':c.address(message.get('from')),'classification':decision})
 for row in days.values():row['potentialDraftThreads']=len(row['potentialDraftThreads']);row['reasons']=dict(row['reasons'])
 result={'asOf':datetime.now(timezone.utc).isoformat(),'rangePacific':['2026-12-14','2026-12-15'],'scope':'All folders GET replay; own outbound/drafts excluded; duplicate self copies deduplicated. Eligible is not a claim of moving mail or current Inbox backlog. Dec 15 is partial through asOf.','days':days,'graphWrites':0}
 c.write(Path(root)/'boards/cc/reply-classifier-proof26.json',result)
 c.write(Path('C:/OmniAgent/round26-mail-replay-private.json'),{'messages':private})
 return result

if __name__=='__main__':
 sys.path.insert(0,'C:/OmniAgent/common');from mailgraph import open_graph
 root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
 with open_graph(dry_run=True) as mail:result=replay(mail,root)
 print(json.dumps(result))
