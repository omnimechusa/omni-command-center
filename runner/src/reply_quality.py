"""Source-aware filing, whole-body question replacement and security routing."""
import copy
import math
import re

GENERIC=set('re fw fwd hvac mechanical proposal omni question update email request service panel location control stat thermostat office change outs changeouts ti the and for this that with from'.split())
GENERIC.update('seattle tacoma redmond bellevue washington wa stat t new existing follow up on hold'.split())
GENERIC.update('warehouse heating cooling replacement pricing survey lot update meeting weekly sub invoice invoices billing payment purchase order scope contract subcontract cad engineer drawings specifications equipment dampers hood panel controls duct rtu units project job request confirmation availability'.split())
GENERIC.update('bothell lynnwood everett kirkland fife snohomish church hospital restaurant coffee center building space apartments storage public village'.split())


def words(text):return re.findall(r'[a-z0-9]+',re.sub(r'([a-z])([A-Z])',r'\1 \2',str(text)).lower())


def source_text(packet):
    def parts(value):
        if isinstance(value,str):return [value]
        if isinstance(value,list):return [p for v in value for p in parts(v)]
        if isinstance(value,dict):return [p for k,v in value.items() if k not in ('learnedFolder','folder','filingHistory') for p in parts(v)]
        return []
    return '\n'.join(parts({k:packet.get(k) for k in ('subject','body','prior','fullThread')}))


def is_security_notice(packet):
    sender=packet.get('from',{})
    email=sender.get('email',sender.get('address','')) if isinstance(sender,dict) else str(sender)
    text=source_text(packet)
    return bool(re.search(r'@(?:sharepointonline|office365|microsoft)\.com$',email,re.I) and
        re.search(r'data loss prevention|credit card numbers|sensitive (?:information|content)|DLP|policy (?:match|violation)',text,re.I))


def original_text(packet):
    body=packet.get('body','')
    if isinstance(body,dict):body=body.get('content','')
    return str(packet.get('subject',''))+'\n'+str(body)


def literal_job_numbers(packet):
    # Invoice numbers, PO numbers and learned packet.job metadata are not job authority.
    text=original_text(packet)
    return set(re.findall(r'\b(?:job|project|proj)\s*(?:(?:number|no\.?)\s*|#\s*)?[:#]?\s*([A-Z]{0,3}\d{3,}(?:[-/][A-Z0-9]{2,})*)\b',text,re.I))


def financial_packet(packet):
    return bool(re.search(r'\binvoic(?:e|es|ing)\b|\bbill(?:ing)?\b|\baccounts? (?:receivable|payable)\b|\bremittance\b|\bvendor\b|\bpurchase order\b',original_text(packet),re.I))


CONTAINERS={'follow up','followup','on hold','didnt bid',"didn't bid",'lost','past projects','residential','commercial','construction','service','maintenance','regular customers-mid level and below','equity service work'}


def job_path(folder):
    p=folder['path'].split('/');low=[x.casefold() for x in p]
    if len(p)<3:return False
    if low[1] in ("gc's",'gc bidding jobs','active bidding jobs','end users'):
        return len(p)>3 and low[-1] not in CONTAINERS
    if low[1]=='accounting' and len(p)>3:
        return low[2] in ('ar','a/r','ap','ap inovices','ap invoices') and low[-1] not in CONTAINERS
    return False


def packet_facts(packet,inventory=None):
    text=original_text(packet)
    counts={}
    for folder in (inventory or {}).values():
        if job_path(folder):
            for token in set(words(folder['path'].split('/')[-1]))-GENERIC:
                counts[token]=counts.get(token,0)+1
    thread_folders=set()
    conversation=packet.get('conversationId')
    if conversation:
        thread_folders={m.get('parentFolderId') for m in packet.get('fullThread',[]) if isinstance(m,dict)
            and m.get('conversationId')==conversation and m.get('internetMessageId')
            and m.get('internetMessageId')!=packet.get('imid') and m.get('parentFolderId')}
    return {'text':text,'full':' '.join(words(text+' '+str(packet.get('from','')))),
        'subject_words':words(packet.get('subject','')),'numbers':literal_job_numbers(packet),
        'financial':financial_packet(packet),'security':is_security_notice(packet),
        'jobTokenCounts':counts,'threadFolders':thread_folders}


def folder_evidence(packet,folder,inventory=None,_facts=None):
    path=folder['path'];pieces=path.split('/');leaf=pieces[-1];text=original_text(packet)
    facts=_facts if _facts is not None else packet_facts(packet,inventory)
    text=facts['text'];full=facts['full'];subject_words=facts['subject_words']
    normalized_leaf=' '.join(words(leaf));numbers=facts['numbers']
    # Remove a filing date prefix, so a folder's bid date cannot masquerade as job ID.
    job_leaf=re.sub(r'^\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?\s+','',leaf)
    number=next((n for n in numbers if re.search(r'(?<![A-Za-z0-9])'+re.escape(n)+r'(?![A-Za-z0-9])',job_leaf,re.I)),None)
    if job_path(folder):
        if number:return {'allowed':True,'confidence':100,'kind':'literal-job-number','evidence':number}
        if facts['financial']:return {'allowed':False,'reason':'Billing/AR/vendor invoice requires matching literal job number in subject/body.'}
        if folder.get('id') in facts['threadFolders']:
            return {'allowed':True,'confidence':100,'kind':'verified-exact-conversation-filed-message','evidence':folder['id']}
        phrase=next((' '.join(subject_words[i:i+2]) for i in range(len(subject_words)-1)
            if all(len(w)>2 and not w.isdigit() for w in subject_words[i:i+2])
            and any(w not in GENERIC for w in subject_words[i:i+2])
            and ' '.join(subject_words[i:i+2]) in normalized_leaf),None)
        anchors=sorted(set(subject_words)&set(words(leaf))-GENERIC)
        anchors=[w for w in anchors if len(w)>3 and not w.isdigit()]
        cities={'seattle','tacoma','redmond','bellevue','bothell','lynnwood','everett','kirkland','fife','snohomish'}
        a=set(subject_words)&cities;b=set(words(leaf))&cities
        if a and b and not a&b:return {'allowed':False,'reason':'Literal source/folder cities conflict.'}
        if phrase and anchors:return {'allowed':True,'confidence':95,'kind':'literal-subject-job-phrase','evidence':phrase,'distinctiveSourceAnchors':anchors}
        unique=next((w for w in anchors if len(w)>=5 and facts['jobTokenCounts'].get(w)==1),None)
        if unique:return {'allowed':True,'confidence':95,'kind':'unique-literal-subject-project-name','evidence':unique}
        return {'allowed':False,'reason':'No unambiguous literal subject project phrase or job number.'}
    category=None
    if facts['security']:category='Inbox/Company Emails'
    elif re.search('command center',text,re.I) and re.search('go over|meeting|train|how to use',text,re.I):category='Inbox/Company Emails/Training'
    elif re.search('parents|new lead|thinking about',text,re.I) and re.search('change ?outs?|system',text,re.I):category='Inbox/End Users/Residential'
    elif re.search('product training|showcase|training experience',text,re.I):category='Inbox/Company Emails/Training'
    if category:
        return {'allowed':path.casefold()==category.casefold(),'confidence':100 if path.casefold()==category.casefold() else 0,'kind':'explicit-source-category','evidence':category}
    if path=='Inbox/Company Emails/Work Schedule Info':
        allowed=bool(re.search(r'\b(?:schedule|availability|available|meeting|crew|onsite)\b',text,re.I)) and not re.search(r'\b(?:subcontract|contract|CAD|engineer|drawings|invoice)\b',text,re.I)
        return {'allowed':allowed,'confidence':90 if allowed else 0,'kind':'explicit-scheduling-source'}
    if path in ('Inbox/Accounting','Inbox/Accounting/AR','Inbox/Accounting/AP','Inbox/Accounting/AP Inovices/Construction','Inbox/Accounting/AP Invoices/Construction'):
        allowed=facts['financial']
        if path.endswith('/Construction'):allowed=allowed and bool(re.search('purchase order|\bPO\b|vendor|order',text,re.I))
        return {'allowed':allowed,'confidence':90 if allowed else 0,'kind':'generic-accounting-category'}
    if len(pieces)==3 and pieces[:2]==['Inbox',"GC's"] or len(pieces)==2 and pieces[0]=='Inbox' and leaf not in ('Company Emails','Personal','Accounting','Service',"GC's"):
        label=' '.join(words(leaf));pattern=r'(?<!\w)'+r'\s*'.join(re.escape(w) for w in label.split())+r'(?!\w)'
        allowed=len(label)>=5 and label not in GENERIC and bool(re.search(pattern,full))
        return {'allowed':allowed,'confidence':90 if allowed else 0,'kind':'literal-source-contractor-or-sender-root','evidence':leaf}
    if path=='Inbox/Service/Diagnostics':
        allowed=bool(re.search('troubleshoot|diagnos|CFM|duct|thermostat|control panel|repair|equipment',text,re.I)) and not re.search('command center|subcontract|\bCAD\b',text,re.I)
        return {'allowed':allowed,'confidence':85 if allowed else 0,'kind':'explicit-technical-source'}
    if path=='Inbox/Personal':
        allowed=bool(re.search('fantasy|football|playoffs|personal',text,re.I)) and not facts['financial'] and not facts['security']
        return {'allowed':allowed,'confidence':90 if allowed else 0,'kind':'explicit-personal-source'}
    return {'allowed':False,'reason':'Below confidence; no default folder or sender-history override.'}


def filing_search(packet,inventory,hints=()):
    # Inspect all 2141 folders. History may not make an unsupported folder eligible.
    ranked=[];facts=packet_facts(packet,inventory)
    for key,row in inventory.items():
        proof=folder_evidence(packet,row,inventory,_facts=facts)
        if proof['allowed']:ranked.append((proof['confidence'],key,row,proof))
    ranked.sort(key=lambda r:(-r[0],r[1]))
    return {'candidates':[{'key':key,'path':row['path'],'evidenceScore':score,'sourceEvidence':proof} for score,key,row,proof in ranked[:40]],
        'supportedJobKeys':[key for _,key,row,_ in ranked if job_path(row)],
        'recommendedCategory':next((row['path'] for _,_,row,proof in ranked if proof.get('kind')=='explicit-source-category'),None),
        'fullFolderInventoryCount':len(inventory)}


def enforce_filing(row,source,inventory):
    result=whole_draft_question(row)
    key=result.get('folderKey','')
    if key and key in inventory and not folder_evidence(source['packet'],inventory[key],inventory)['allowed']:
        result['folderKey']=''
        result['folderWhy']='No confident source-backed destination; left blank for manual filing.'
    return result


def whole_draft_question(row):
    result=copy.deepcopy(row)
    if len(result.get('questions',[]))!=1:return result
    q=result['questions'][0];body=result['draft']
    greeting=re.match(r'^(Hi\s+[^\n,!]+[,!]\s*\n?)',body,re.I)
    fill=q['fill'].strip()
    if greeting and not re.match(r'^Hi\s+[^\n,!]+[,!]',fill,re.I):fill=greeting.group(1)+fill
    if fill and not fill.endswith('!'):fill=fill.rstrip('.?')+'!'
    q.update(anchorText=body,fill=fill,idk=body)
    result['options']=[] # A whole-body anchor must cover the app's selected template.
    return result
