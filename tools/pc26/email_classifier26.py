"""15-minute owner Inbox classifier and compact draft packets. Graph GET only.

Classifier clears the *reply queue*, never files/moves/deletes/sends mailbox mail.
Unknown people stay in the draft queue. Learned folders are routing evidence, not
permission to discard a human request. Source text is private SharePoint data.
"""
from pathlib import Path
from datetime import datetime,timezone,time,timedelta
from zoneinfo import ZoneInfo
from hashlib import sha256
from html.parser import HTMLParser
import json,re,os,sys

OWNER='tcm@omnimechusa.com'
PT=ZoneInfo('America/Los_Angeles')
FIELDS='id,internetMessageId,conversationId,subject,from,toRecipients,ccRecipients,receivedDateTime,body,bodyPreview,hasAttachments,parentFolderId,webLink,internetMessageHeaders,lastModifiedDateTime'
BULK=('constantcontact.com','mailchimp.com','mailchimpapp.net','sendgrid.net','beehiiv.com','substack.com')
BIDS=('buildingconnected.com','stratusvue.com','planhub.com','smartbid.co','bidmail.com')

def read(path,default):
 try:return json.loads(Path(path).read_text(encoding='utf-8-sig'))
 except (FileNotFoundError,ValueError):return default

def write(path,value,compact=False):
 path=Path(path);path.parent.mkdir(parents=True,exist_ok=True);temp=path.with_name(path.name+'.r26.tmp')
 temp.write_text(json.dumps(value,ensure_ascii=False,indent=None if compact else 1,separators=(',',':') if compact else None),encoding='utf-8',newline='\n');os.replace(temp,path)

def address(value):return str((value or {}).get('emailAddress',{}).get('address','')).casefold()
def recipients(message,key):return [address(v) for v in message.get(key,[]) if address(v)]
def stamp_day(value):
 try:return datetime.fromisoformat(str(value).replace('Z','+00:00')).astimezone(PT).date().isoformat()
 except (ValueError,TypeError):return ''
def key(message):return 'pc26-'+sha256(str(message.get('internetMessageId') or message['id']).encode()).hexdigest()[:24]
def domain_in(domain,domains):return any(domain==d or domain.endswith('.'+d) for d in domains)

class Text(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.parts=[];self.skip=0
 def handle_starttag(self,tag,attrs):
  values=dict(attrs);classes=(values.get('class','')+' '+values.get('id','')).lower()
  if self.skip:
   if tag not in ('br','img','hr','input','meta','link'):self.skip+=1
   return
  if tag in ('script','style','blockquote') or re.search(r'gmail_quote|gmail_signature|yahoo_quoted|moz-cite-prefix|divrplyfwdmsg',classes):self.skip=1;return
  if tag in ('br','p','div','li','tr','hr'):self.parts.append('\n')
 def handle_endtag(self,tag):
  if self.skip:self.skip-=1;return
  if tag in ('p','div','li','tr'):self.parts.append('\n')
 def handle_data(self,value):
  if not self.skip:self.parts.append(value)

def newest_text(message):
 body=message.get('body') or {};content=body.get('content') or message.get('bodyPreview') or ''
 if str(body.get('contentType','')).casefold()=='html':
  # Outlook's reply header begins quoted history without enclosing it in blockquote.
  content=re.split(r'<div\b[^>]*\bid=["\']divRplyFwdMsg["\']',content,maxsplit=1,flags=re.I)[0]
  parser=Text();parser.feed(content);content=''.join(parser.parts)
 lines=[];sender_name=str((message.get('from') or {}).get('emailAddress',{}).get('name') or '').strip()
 for line in content.replace('\r','').split('\n'):
  line=re.sub(r'[\t \xa0]+',' ',line).strip()
  if re.match(r'^(?:On .{4,180} wrote:|From:\s|Sent from my (?:iPhone|iPad)|Get Outlook for|--\s*$|Unsubscribe\b|Manage (?:your )?(?:preferences|subscription))',line,re.I):break
  if lines and re.fullmatch(r'(?:Thanks|Thank you|Best regards|Kind regards|Regards|Sincerely)[,!]?',line,re.I):break
  if sender_name and re.fullmatch(re.escape(sender_name)+r'(?:\s*[-–—|,]\s*.*)?',line,re.I):break
  if line:lines.append(line)
 return '\n'.join(lines).strip()

def classify(message,learned=None):
 sender=address(message.get('from'));local,_,domain=sender.partition('@')
 subject=message.get('subject') or '';body=newest_text(message)
 headers={str(h.get('name','')).casefold():str(h.get('value','')) for h in message.get('internetMessageHeaders') or []}
 folder=((learned or {}).get('mapping',{}).get('sender:'+sender) or {}).get('folderName')
 route='email';reason='Human/unknown sender: needs a reply decision'
 if domain_in(domain,BIDS) and re.search(r'invitation to bid|bid invitation|invited you to bid|you have been invited|new bid opportunity|tender invitation',subject+'\n'+body,re.I):
  return {'needsReply':False,'reason':'Bid-site invitation; routed to Sales > Might bid','route':'bidboard','folder':folder}
 # A platform message can carry a real person's question. Do not discard it as a bot.
 platform_question=domain_in(domain,BIDS) and re.search(r'new message|question|clarification|RFI|action required',subject,re.I)
 if not platform_question:
  if sender==OWNER and OWNER in recipients(message,'toRecipients'):
   return {'needsReply':False,'reason':'Omni self/system mail; no reply to self','route':'ideas' if re.search(r'\bidea\b',subject,re.I) else 'system','folder':folder}
  if headers.get('list-unsubscribe'):return {'needsReply':False,'reason':'List-Unsubscribe header: bulk subscription','route':route,'folder':folder}
  if re.match(r'^(?:no[-_.]?reply|do[-_.]?not[-_.]?reply|notifications?)(?:[+._-].*)?$',local):return {'needsReply':False,'reason':'Explicit no-reply/notification sender','route':route,'folder':folder}
  if domain_in(domain,BULK):return {'needsReply':False,'reason':'Known bulk delivery domain','route':route,'folder':folder}
 signals=[]
 if '?' in subject+' '+body:signals.append('question')
 if re.search(r'\b(?:job|project|PO|quote)\b|\b9?2[5-7]\d{3,4}\b',subject+' '+body,re.I):signals.append('job/PO/quote')
 if OWNER in recipients(message,'toRecipients'):signals.append('addressed to Tom')
 if signals:reason='Human request: '+', '.join(signals)
 return {'needsReply':True,'reason':reason,'route':route,'folder':folder}

def has_draft(record):
 if str(record.get('draft') or '').strip():return True
 return any(isinstance(o,dict) and str(o.get('reply') or o.get('body') or o.get('text') or '').strip() for o in record.get('options') or [])

def packet(message,classification,prior=(),attachments=()):
 text=newest_text(message);numbers=list(dict.fromkeys(re.findall(r'\b9?2[5-7]\d{3,4}\b',(message.get('subject') or '')+' '+text)))
 return {'id':key(message),'imid':message.get('internetMessageId'),'gid':message['id'],'conversationId':message.get('conversationId'),'received':message.get('receivedDateTime'),
         'from':{'name':str(message.get('from',{}).get('emailAddress',{}).get('name','')),'email':address(message.get('from'))},
         'to':recipients(message,'toRecipients'),'cc':recipients(message,'ccRecipients'),'subject':message.get('subject') or '',
         'body':text,'job':{'numbersFromText':numbers,'learnedFolder':classification.get('folder')},
         'prior':list(prior)[-2:],'attachments':list(attachments),'status':'waiting'}

def compact(full,relative,max_bytes=1500):
 value=json.loads(json.dumps(full));size=lambda:len(json.dumps(value,ensure_ascii=False,separators=(',',':')).encode('utf-8'))
 if size()<=max_bytes:return value
 value['detailPath']=relative;value['abridged']=True
 # Complete newest body/headers/attachments stay in detailPath, never silently lost.
 for field in ['body','subject']:
  while len(value.get(field,''))>80 and size()>max_bytes:value[field]=value[field][:max(80,len(value[field])-100)]
 for field in ['to','cc','attachments','prior']:
  while len(value.get(field,[]))>1 and size()>max_bytes:value[field]=value[field][:-1]
 if size()>max_bytes:
  # Very long immutable Graph identifiers also live in the complete packet.
  for field in ['gid','imid','conversationId']:value.pop(field,None)
 if size()>max_bytes:
  value={'id':full['id'],'received':full.get('received'),'subject':str(full.get('subject',''))[:160],'detailPath':relative,'abridged':True,'status':'waiting'}
 if size()>max_bytes:raise ValueError('Packet cannot fit its declared budget')
 return value

def due(at,last_slot=None):
 local=at.astimezone(PT);minutes=local.hour*60+local.minute
 slot=local.date().isoformat()+':'+str(minutes//15)
 return local.weekday()<5 and 360<=minutes<=1140 and slot!=last_slot,slot

def run(mail,root,at=None):
 root=Path(root);at=at or datetime.now(timezone.utc);now=at.isoformat();today=at.astimezone(PT).date().isoformat();base=root/'boards/cc'
 messages=list(mail.pages('/me/mailFolders/inbox/messages',{'$top':100,'$select':FIELDS,'$orderby':'receivedDateTime desc'}))
 # Deduplicate copies but never cap the Inbox or assume the first page is all mail.
 by_message={m.get('internetMessageId') or m['id']:m for m in messages};messages=list(by_message.values())
 learned=read(base/'filing-map.json',{});existing=read(base/'replyq.json',{'docs':{}});old_by={r.get('imid'):r for r in existing.get('docs',{}).values()}
 classified={m['id']:classify(m,learned) for m in messages};patches={};threads={};bids={}
 ledger=read(base/'reply-classifier26.json',{'docs':{}});entries=ledger.setdefault('docs',{})
 for m in messages:
  info=classified[m['id']];old=old_by.get(m.get('internetMessageId'),{});protected=has_draft(old) or old.get('editedByTom') or old.get('tomEdited') or old.get('filedTo') or old.get('draftId') or old.get('draftRequestId')
  if not info['needsReply'] and not protected:
   patches[key(m)]={'imid':m.get('internetMessageId'),'gid':m['id'],'conversationId':m.get('conversationId'),'subject':m.get('subject'),
       'from':address(m.get('from')),'received':m.get('receivedDateTime'),'needsReply':False,'status':'no-reply-needed','classification':info['reason'],
       'classifiedBy':'PC Graph classifier26','classifiedAt':now,'route':info['route'],'learnedFolder':info.get('folder'),'_at':now}
  entries[key(m)]={'received':m.get('receivedDateTime'),'classification':info,'protectedExistingReply':bool(protected),'seenAt':now}
  if info['route']=='bidboard':bids[key(m)]={'id':key(m),'imid':m.get('internetMessageId'),'gid':m['id'],'title':m.get('subject'),'received':m.get('receivedDateTime'),'source':'Inbox bid-site invitation','mailUrl':m.get('webLink'),'status':'new'}
  threads.setdefault(m.get('conversationId') or m['id'],[]).append(m)
 current_by=old_by
 prior_packets=read(base/'replyq-packets.json',{'docs':{}}).get('docs',{});packets={};drafted=0
 for group in threads.values():
  message=max(group,key=lambda m:m.get('receivedDateTime',''));info=classified[message['id']];record=current_by.get(message.get('internetMessageId'),{})
  if has_draft(record):drafted+=1;continue
  if info['needsReply'] is False or record.get('needsReply') is False:continue
  ident=key(message);fingerprint=sha256(('packet-schema-2|'+json.dumps(message,sort_keys=True)).encode()).hexdigest();old=prior_packets.get(ident)
  if old and old.get('sourceHash')==fingerprint:packets[ident]={**old,'status':'waiting'};continue
  turns=[]
  if message.get('conversationId'):
   conv=message['conversationId'].replace("'","''")
   history=list(mail.pages('/me/messages',{'$filter':"conversationId eq '"+conv+"'",'$select':'id,from,receivedDateTime,bodyPreview','$top':100}))
   history=sorted([r for r in history if r.get('id')!=message['id'] and str(r.get('receivedDateTime',''))<str(message.get('receivedDateTime',''))],key=lambda r:r.get('receivedDateTime',''))[-2:]
   turns=[{'who':address(r.get('from')),'line':re.sub(r'\s+',' ',r.get('bodyPreview',''))[:140]} for r in history]
  attachments=[]
  if message.get('hasAttachments'):attachments=[str(a.get('name','')) for a in mail.pages('/me/messages/'+message['id']+'/attachments',{'$select':'name,isInline','$top':100}) if not a.get('isInline')]
  full=packet(message,info,turns,attachments);full['sourceHash']=fingerprint
  if re.match(r'^(?:fw|fwd):',message.get('subject') or '',re.I) or re.search(r'\b(?:inline|red marks|in red|answers below|responses below)\b',full['body'],re.I):
   source='boards/cc/replyq-source-details26/'+ident+'.json'
   write(root/source,{k:message.get(k) for k in ['id','internetMessageId','conversationId','receivedDateTime','subject','from','body','webLink']})
   full.update(sourceDetailPath=source,contextRequired='Read the forwarded or inline-edited material before drafting; do not infer missing changes from the excerpt.')
  relative='boards/cc/replyq-packet-details26/'+ident+'.json';small=compact(full,relative)
  if small.get('abridged'):write(root/relative,full)
  packets[ident]=small
 # Re-read immediately before merging; human/Claude updates made during Graph reads win.
 latest=read(base/'replyq.json',{'docs':{}});docs=latest.setdefault('docs',{});current_by={r.get('imid'):(k,r) for k,r in docs.items()}
 cleared=0
 for ident,record in patches.items():
  old_id,old=current_by.get(record['imid'],(ident,{}))
  if has_draft(old) or old.get('editedByTom') or old.get('tomEdited') or old.get('draftId') or old.get('draftRequestId') or old.get('filedTo'):continue
  # An explicit human disposition is retained. Classifier only owns its own records.
  if old and old.get('needsReply') is not False and old.get('classifiedBy')!='PC Graph classifier26':continue
  if old.get('classifiedBy')=='PC Graph classifier26' and old.get('classification')==record['classification']:continue
  docs[old_id]={**old,**record};cleared+=1
 if cleared:latest['updatedAt']=now;write(base/'replyq.json',latest)
 current_by={r.get('imid'):r for r in docs.values()}
 for message in messages:
  actual=current_by.get(message.get('internetMessageId'),{})
  entries[key(message)]['autoCleared']=actual.get('needsReply') is False and actual.get('classifiedBy')=='PC Graph classifier26' and not has_draft(actual) and not actual.get('editedByTom') and not actual.get('tomEdited')
 packet_messages={key(m):m for m in messages}
 packets={ident:p for ident,p in packets.items() if not has_draft(current_by.get(packet_messages[ident].get('internetMessageId'),{})) and current_by.get(packet_messages[ident].get('internetMessageId'),{}).get('needsReply') is not False}
 drafted=sum(has_draft(current_by.get(max(group,key=lambda m:m.get('receivedDateTime','')).get('internetMessageId'),{})) for group in threads.values())
 packet_doc={'updatedAt':now,'mailbox':OWNER,'completeInboxRead':True,'writer':'PC Graph classifier26; GET only','docs':packets,'waiting':len(packets),'packetMaxBytes':1500}
 write(base/'replyq-packets.json',packet_doc,compact=True)
 intake=read(root/'boards/proposal/intake-mail26.json',{'docs':{}})
 for ident,record in bids.items():
  if ident not in intake.setdefault('docs',{}):intake['docs'][ident]=record
 intake['updatedAt']=now;write(root/'boards/proposal/intake-mail26.json',intake)
 ledger.update(updatedAt=now,mailbox=OWNER);write(base/'reply-classifier26.json',ledger)
 counts={}
 for entry in entries.values():
  day=stamp_day(entry.get('received'))
  count=counts.setdefault(day,{'inboxObserved':0,'autoCleared':0})
  count['inboxObserved']+=1
  if entry.get('autoCleared'):count['autoCleared']+=1
 count_error=None
 if hasattr(mail,'request'):
  try:
   from mailstats26 import run as refresh_counts26
   refresh_counts26(mail,root,at)
  except Exception as error:count_error=type(error).__name__
 count_doc=read(base/'mailstats.json',{});mailstats=count_doc.get('docs',{}).get('days',{}).get('days',{})
 stats={'asOf':now,'date':today,'received':mailstats.get(today,counts.get(today,{}).get('inboxObserved',0)),
        'receivedAsOf':count_doc.get('docs',{}).get('days',{}).get('checkedAt'),'receivedCountError':count_error,
        'receivedScope':'Mailbox received all folders, excluding own sends' if today in mailstats else 'Inbox observed only',
        'autoCleared':counts.get(today,{}).get('autoCleared',0),'drafted':drafted,'waiting':len(packets),'days':counts,
        'autoClearedScope':'Observed Inbox mail received today; classified no-reply, not moved/filed','draftedScope':'Current Inbox newest threads with a stored suggestion','waitingScope':'Current Inbox newest threads requiring a suggestion',
        'newNoReplyRecords':cleared,'bidInvitations':len(bids),'graphWrites':0}
 meta=read(base/'replymeta.json',{'docs':{}});meta.setdefault('docs',{})['pc26']=stats;meta['updatedAt']=now;write(base/'replymeta.json',meta)
 return stats

def main(root=None,force=False):
 root=Path(root or Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs')
 sys.path.insert(0,'C:/OmniAgent/common');from mailgraph import open_graph
 sys.path.insert(0,'C:/OmniAgent/shifts');from runtime21 import lock
 with lock(Path('C:/OmniAgent/command-center24/classifier26')):
  with open_graph(dry_run=True) as mail:
   identity=mail.request('GET','/me',params={'$select':'userPrincipalName'})
   if str(identity.get('userPrincipalName','')).casefold()!=OWNER:raise ValueError('Classifier token is not Tom; no board data written')
   return run(mail,root)

if __name__=='__main__':
 result=main();print(json.dumps(result))
