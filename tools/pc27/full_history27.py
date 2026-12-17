"""Full accessible Claude chat trees, GET only, existing stored sessions read only."""
from pathlib import Path
from datetime import datetime,timezone
import json,time,hashlib
try:from operating_sources27 import read,write
except ModuleNotFoundError:from pc27.operating_sources27 import read,write
try:from local_sources27 import chat_folder,read_path as local_source_read
except ModuleNotFoundError:from pc27.local_sources27 import chat_folder,read_path as local_source_read
try:from local_sources27 import archive_writer
except ModuleNotFoundError:from pc27.local_sources27 import archive_writer

def local_folder(root):return chat_folder(root)

def credential(email):
    import win32cred
    raw=win32cred.CredRead('Omni/Claude/'+email,win32cred.CRED_TYPE_GENERIC)['CredentialBlob']
    return json.loads(raw.decode('utf-8') if isinstance(raw,bytes) else raw)

@archive_writer
def run(root):
    import requests
    root=Path(root);folder=local_folder(root);previous=read(local_source_read(root,'boards/cc/chat-history27/index.json'),{'chats':{}});chats=previous.get('chats',{});states={};documents=previous.get('documents',{})
    for email in ['tcm@omnimechusa.com','engineering@omnimechusa.com']:
        state={'checkedAt':datetime.now(timezone.utc).isoformat(),'complete':False,'read':0,'cached':0};states[email]=state
        try:
            saved=credential(email)
            with requests.Session() as session:
                session.cookies.set('sessionKey',saved['sessionKey'],domain='claude.ai')
                base='https://claude.ai/api/organizations/'+saved['organization']
                def get(path):
                    response=session.get(base+path,timeout=45,allow_redirects=False)
                    if response.status_code!=200:raise RuntimeError('Claude GET status '+str(response.status_code))
                    return response.json()
                listing=get('/chat_conversations')
                if isinstance(listing,dict):listing=listing.get('data',listing.get('conversations'))
                if not isinstance(listing,list):raise RuntimeError('Unrecognized complete chat-list response')
                state['listed']=len(listing)
                for chat in listing:
                    ident=chat['uuid'];key=hashlib.sha256((email+'|'+ident).encode()).hexdigest();old=chats.get(key,{})
                    if old.get('updatedAt')==chat.get('updated_at') and local_source_read(root,'boards/cc/chat-history27/'+key+'.json').is_file():state['cached']+=1;continue
                    detail=get('/chat_conversations/'+ident+'?tree=True&rendering_mode=messages')
                    if not isinstance(detail.get('chat_messages',detail.get('messages')),list):raise RuntimeError('Full conversation messages unavailable')
                    write(folder/(key+'.json'),{'seat':email,'sourceLink':'https://claude.ai/chat/'+ident,'updatedAt':chat.get('updated_at'),'title':chat.get('name'),'payload':detail})
                    chats[key]={'seat':email,'id':ident,'title':chat.get('name'),'updatedAt':chat.get('updated_at'),'path':'boards/cc/chat-history27/'+key+'.json','sourceLink':'https://claude.ai/chat/'+ident};state['read']+=1
                state['complete']=True
                state['projectDocsComplete']=True
                try:
                    projects=get('/projects');projects=projects if isinstance(projects,list) else projects.get('data',projects.get('projects',[]))
                    for project in projects:
                        ident=project.get('uuid') or project['id'];docs=get('/projects/'+ident+'/docs');docs=docs if isinstance(docs,list) else docs.get('docs',docs.get('data',[]))
                        for doc in docs:
                            key=hashlib.sha256((email+'|'+ident+'|'+str(doc.get('uuid',doc.get('id',doc.get('title'))))).encode()).hexdigest()
                            write(folder/('doc-'+key+'.json'),{'seat':email,'project':project.get('name'),'raw':doc})
                            documents[key]={'seat':email,'project':project.get('name'),'title':doc.get('file_name') or doc.get('title') or doc.get('name'),'path':'boards/cc/chat-history27/doc-'+key+'.json','sourceLink':'https://claude.ai/project/'+ident,'updatedAt':doc.get('updated_at')}
                            if email=='tcm@omnimechusa.com' and project.get('name')=='Org Instructions' and str(doc.get('file_name','')).split('/')[-1]=='PARKING-LOT.md' and isinstance(doc.get('content'),str):
                                destination=root/'claude/PARKING-LOT.md';destination.parent.mkdir(parents=True,exist_ok=True)
                                if not destination.exists() or destination.read_text(encoding='utf-8-sig')!=doc['content']:
                                    temporary=destination.with_name(destination.name+'.r27.tmp');temporary.write_text(doc['content'],encoding='utf-8');temporary.replace(destination)
                except Exception as error:state['projectDocsComplete']=False;state['projectDocsReason']=str(error) if isinstance(error,RuntimeError) else type(error).__name__
        except Exception as error:
            # Never print response bodies/cookies/credential bytes.
            state['reason']=str(error) if isinstance(error,RuntimeError) else type(error).__name__
    result={'updatedAt':datetime.now(timezone.utc).isoformat(),'writer':'Existing PC Parking Ingest / full_history27.py','states':states,'chats':chats,'documents':documents,'complete':all(r['complete'] for r in states.values())}
    write(folder/'index.json',result);return {'seats':states,'chats':len(chats),'complete':result['complete']}

if __name__=='__main__':
    print(json.dumps(run(Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs')))
