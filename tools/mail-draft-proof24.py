"""One self-addressed draft-only R19 request. Never calls a mail write endpoint.

Uses an existing self-origin Inbox message, because R24 forbids sending even a
test email. Verifies recipients first; writes only the existing request-file path.
"""
from pathlib import Path
from datetime import datetime, timezone
from hashlib import sha256
import json
import sys
import uuid
import time
sys.path.insert(0, 'C:/OmniAgent/common')
from mailgraph import open_graph

CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
EVIDENCE=CO/'cc-fixes-1204/shots-24'
STATE=Path('C:/OmniAgent/command-center24/draft-proof24.json')


def save(path, value):
    temp=path.with_name(path.name+'.r24.tmp')
    temp.write_text(json.dumps(value,ensure_ascii=False,indent=1),encoding='utf-8')
    temp.replace(path)


def run():
    if STATE.exists():
        state=json.loads(STATE.read_text(encoding='utf-8'))
    else:
        mailbox=json.loads((EVIDENCE/'mail-private24.json').read_text(encoding='utf-8'))
        signature=json.loads((CO/'boards/cc/sig.json').read_text(encoding='utf-8-sig'))
        signature=signature.get('html') or signature.get('signature') or ''
        assert 'Tom Mitchell' in signature,'Full signature unavailable; refuse an unsigned proof'
        candidates=[m for m in mailbox['inbox'] if m.get('from',{}).get('emailAddress',{}).get('address','').lower()=='tcm@omnimechusa.com']
        with open_graph(dry_run=True,job='R24 self-draft proof GET verification') as graph:
            chosen=None
            for candidate in candidates:
                message=graph.request('GET','/me/messages/'+candidate['id'],params={'$select':'id,subject,toRecipients,ccRecipients,from,internetMessageId'})
                recipients=message.get('toRecipients',[])+message.get('ccRecipients',[])
                if recipients and all(r['emailAddress']['address'].lower()=='tcm@omnimechusa.com' for r in recipients):
                    chosen={**candidate,**message};break
        assert chosen,'No verified self-only Inbox message; do not send one'
        request_id='reply-'+str(int(time.time()*1000))+'-'+str(uuid.uuid4())
        body='<p>Command Center draft test '+request_id+' — keep this in Drafts. Nothing was sent!</p>'+signature
        request={'action':'reply-draft','requestId':request_id,'mailbox':'tcm@omnimechusa.com','messageId':chosen['id'],
            'ids':[chosen['id']],'kind':'reply','bodyHtml':body,'createdAt':datetime.now(timezone.utc).isoformat()}
        state={'requestId':request_id,'createdAt':request['createdAt'],'sourceId':chosen['id'],
            'sourceImid':chosen['internetMessageId'],'selfRecipientsVerified':True,'signatureSHA256':sha256(signature.encode()).hexdigest()}
        STATE.parent.mkdir(parents=True,exist_ok=True)
        # Persist intent before enqueuing; reruns never enqueue duplicate drafts.
        save(STATE,state)
        target=CO/'assistant/mail-actions'/ (request_id+'.json')
        target.parent.mkdir(parents=True,exist_ok=True)
        save(target,request)
    receipt=CO/'boards/cc/mail-receipts'/ (state['requestId']+'.json')
    # No waits here: the main run can keep working while the existing flow acts.
    if not receipt.exists():
        print(json.dumps({'requestId':state['requestId'],'status':'pending existing Mail actions flow','selfRecipientsVerified':True}))
        return 0
    result=json.loads(receipt.read_text(encoding='utf-8-sig'))
    assert result.get('requestId')==state['requestId'] and result.get('status')=='drafted' and result.get('draftId')
    with open_graph(dry_run=True,job='R24 created draft GET readback') as graph:
        draft=graph.request('GET','/me/messages/'+result['draftId'],params={'$select':'id,isDraft,toRecipients,ccRecipients,body,subject'})
    recipients=draft.get('toRecipients',[])+draft.get('ccRecipients',[])
    assert draft.get('isDraft') and recipients and all(r['emailAddress']['address'].lower()=='tcm@omnimechusa.com' for r in recipients)
    assert state['requestId'] in draft['body']['content'] and 'Tom Mitchell' in draft['body']['content']
    proof={'requestId':state['requestId'],'status':'drafted','receiptAt':result.get('at'),
        'selfRecipientsVerified':True,'isDraft':True,'fullSignaturePresent':True,'mailSendsByAgent':0,
        'note':'Existing self-only Inbox message used; no new CC draft test email was sent. Installed-app button acceptance remains separate.'}
    save(Path('docs/draft-proof24.json'),proof)
    print(json.dumps(proof))
    return 0


if __name__=='__main__':sys.exit(run())
