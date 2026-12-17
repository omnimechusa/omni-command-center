"""GET-only full thread/original flyer enrichment. Never sends or files mail."""
from datetime import datetime,timedelta
from email.utils import parseaddr,parsedate_to_datetime
import base64
import io
import re
from urllib.parse import quote
from journal import PT
from policy import Blocked
from storage import atomic,digest


FIELDS='id,internetMessageId,conversationId,subject,from,toRecipients,ccRecipients,receivedDateTime,sentDateTime,body,hasAttachments,parentFolderId'


def exact_thread(sources,packet):
    value=packet.get('conversationId')
    if not value:return []
    query="conversationId eq '"+value.replace("'","''")+"'"
    return list(sources.graph_pages('/me/messages?$filter='+quote(query,safe='')+'&$select='+FIELDS+'&$top=100','full exact reply conversation context'))


def flyer_reference(body):
    for block in re.split(r'\nFrom:\s*',body or ''):
        if not re.search(r'attached (?:flyer|invitation|schedule)',block,re.I):continue
        sender=parseaddr(block.splitlines()[0])[1]
        date=re.search(r'\nSent:\s*([^\n]+)',block,re.I)
        subject=re.search(r'\nSubject:\s*([^\n]+)',block,re.I)
        if not sender or not date or not subject:continue
        text=date.group(1).strip();when=None
        try:when=parsedate_to_datetime(text)
        except (TypeError,ValueError):pass
        for fmt in ('%A, %B %d, %Y %I:%M %p','%A, %d %B %Y %H:%M:%S','%A, %B %d, %Y %H:%M'):
            if when is not None:break
            try:when=datetime.strptime(text,fmt)
            except ValueError:pass
        if when is not None:
            if when.tzinfo is None:when=when.replace(tzinfo=PT)
            return {'sender':sender,'subject':subject.group(1).strip(),'date':when}
    return None


def original_flyer(sources,packet):
    ref=flyer_reference(packet.get('body',''))
    if not ref:return []
    day=ref['date'].astimezone(PT).replace(hour=0,minute=0,second=0,microsecond=0)
    end=day+timedelta(days=1)
    found=[]
    for subject in dict.fromkeys([ref['subject'],ref['subject'].rstrip()+' ',ref['subject'].rstrip()+'\u00a0']):
        query="subject eq '"+subject.replace("'","''")+"' and receivedDateTime ge "+day.isoformat()+" and receivedDateTime lt "+end.isoformat()+" and from/emailAddress/address eq '"+ref['sender'].replace("'","''")+"'"
        found=list(sources.graph_pages('/me/messages?$filter='+quote(query,safe='')+'&$select='+FIELDS+'&$top=100','exact original flyer subject/date/sender'))
        if found:break
    if not found:raise Blocked('original_flyer_message_unavailable_exact_subject_date_sender')
    results=[]
    for message in found:
        if not message.get('hasAttachments'):continue
        route='/me/messages/'+quote(message['id'],safe='')+'/attachments'
        for attachment in sources.graph_pages(route+'?$select=id,name,contentType,size,isInline&$top=100','original flyer attachment metadata'):
            if attachment.get('isInline'):continue
            if attachment.get('size',0)>20_000_000:raise Blocked('flyer_attachment_exceeds_bounded_download_budget')
            raw=sources.graph(route+'/'+quote(attachment['id'],safe=''),'full original flyer attachment')
            if raw.get('@odata.type','').endswith('itemAttachment'):continue
            if not raw.get('contentBytes'):raise Blocked('flyer_attachment_content_unavailable')
            content=base64.b64decode(raw['contentBytes'],validate=True)
            name=raw.get('name',attachment.get('name',''))
            key=digest((message['id']+attachment['id']).encode())
            if raw.get('contentType')=='application/pdf' or name.lower().endswith('.pdf'):
                from pypdf import PdfReader
                pages=PdfReader(io.BytesIO(content)).pages
                text='\n\n'.join(page.extract_text() or '' for page in pages)
                path=sources.workspace/'staged/attachments'/(key+'.pdf');atomic(path,content)
                if not text.strip():raise Blocked('flyer_PDF_requires_visual_read:'+str(path))
            elif str(raw.get('contentType','')).startswith('text/'):
                text=content.decode('utf-8-sig');path=sources.workspace/'staged/attachments'/(key+'.txt');atomic(path,content)
            else:raise Blocked('flyer_attachment_requires_visual_extraction:'+name)
            results.append({'messageSubject':message['subject'],'messageReceived':message.get('receivedDateTime'),
                'name':name,'fullExtractedText':text,'sourceFile':str(path),'sha256':digest(content),
                'sourceTag':'Graph original flyer:'+message['id']+':'+attachment['id']})
    if not results:raise Blocked('exact_original_message_contains_no_readable_flyer_attachment')
    return results
