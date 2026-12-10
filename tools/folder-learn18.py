"""Learn filing from delegated self-mail. GET only; never read or export bodies."""
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
import json
import os
from pathlib import Path
import re
import sys
sys.path.insert(0, r'C:/OmniAgent/common')
from mailgraph import open_graph

STOP=set('the and for with from your this that have are was re fwd fw quote invoice bid proposal report update'.split())
def words(text):
    return set(w for w in re.findall(r'\b[a-z0-9]{4,}\b',str(text or '').lower()) if w not in STOP)
def build(mail):
    folders=list(mail.pages('/me/mailFolders',{'$top':'100','includeHiddenFolders':'true','$select':'id,displayName,childFolderCount'}))
    for f in folders:f['path']=f['displayName']
    index=0
    while index<len(folders):
        parent=folders[index];index+=1
        if parent.get('childFolderCount'):
            for child in mail.pages('/me/mailFolders/'+parent['id']+'/childFolders',{'$top':'100','includeHiddenFolders':'true','$select':'id,displayName,childFolderCount'}):
                child['path']=parent['path']+'/'+child['displayName'];folders.append(child)
    counts=defaultdict(Counter);n=0
    since=(datetime.now(timezone.utc)-timedelta(days=365)).isoformat()
    for index,f in enumerate(folders,1):
        if f['displayName'].lower() in {'inbox','drafts','outbox','sent items','deleted items','junk email','recoverable items'}:continue
        for m in mail.pages('/me/mailFolders/'+f['id']+'/messages',{'$filter':'receivedDateTime ge '+since,'$select':'from,subject,parentFolderId','$top':'1000'}):
            sender=(m.get('from') or {}).get('emailAddress',{}).get('address','').lower()
            if not sender:continue
            features=['sender:'+sender,'domain:'+sender.split('@')[-1]]+['keyword:'+w for w in words(m.get('subject',''))]
            for feature in features:counts[feature][f['id']]+=1
            n+=1
        if index%100==0:print(json.dumps({'folder':index,'of':len(folders),'messages':n}),flush=True)
    paths={f['id']:f['path'] for f in folders}
    mapping={}
    for feature,c in counts.items():
        folder,hits=c.most_common(1)[0]
        mapping[feature]={'folderId':folder,'folderName':paths[folder],'count':hits,'total':sum(c.values()),
                          'reason':f'Tom filed {hits} of {sum(c.values())} matching messages here in the last 12 months'}
    return {'updatedAt':datetime.now(timezone.utc).isoformat(),'mailbox':'self','months':12,
            'folders':len(folders),'messages':n,'mapping':mapping}

if __name__=='__main__':
    out=Path(os.environ.get('FILING_OUT',str(Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/cc/filing-map.json')))
    with open_graph(dry_run=True) as mail:result=build(mail)
    out.parent.mkdir(parents=True,exist_ok=True);tmp=out.with_suffix('.tmp');tmp.write_text(json.dumps(result),encoding='utf-8');os.replace(tmp,out)
    print(json.dumps({k:result[k] for k in ['updatedAt','folders','messages']}))
