"""Stage raw Ideas sources for ONE existing Evening judgment step; no AI/API writes."""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import hashlib,json
try:from operating_sources27 import read,write
except ModuleNotFoundError:from pc27.operating_sources27 import read,write
try:from notes27 import run as notes,sms
except ModuleNotFoundError:from pc27.notes27 import run as notes,sms
try:from raw_state27 import load as load_raw_state,retrieval,publish,source_link,raw_folder,resolve_raw
except ModuleNotFoundError:from pc27.raw_state27 import load as load_raw_state,retrieval,publish,source_link,raw_folder,resolve_raw

try:from local_sources27 import read_path as local_source_read,write_path as local_source_write,archive_writer
except ModuleNotFoundError:from pc27.local_sources27 import read_path as local_source_read,write_path as local_source_write,archive_writer

@archive_writer
def refresh_notes_stage(root,backup_root=None):
    """Repair recovered Notes only, preserving every other collector checkpoint."""
    root=Path(root);data=notes(backup_root or Path.home()/'Apple/MobileSync/Backup')
    if not data.get('complete'):return {'complete':False,'errors':data.get('errors',[]),'writes':False}
    current=load_raw_state(root);items=current.setdefault('items',{});missing={}
    for row in data['notes']:
        ident=hashlib.sha256(('Apple Notes|'+str(row['id'])).encode()).hexdigest()
        if ident not in items:missing[ident]=row
    if not missing and current.get('sources',{}).get('Apple Notes',{}).get('complete'):
        return {'complete':True,'notes':len(data['notes']),'recovered':0,'writes':False}
    if missing:
        key=hashlib.sha256(('Apple Notes|'+','.join(missing)).encode()).hexdigest()
        relative='boards/parking/raw27/batch-'+key+'.json'
        write(resolve_raw(root,relative),{'source':'Apple Notes','records':missing})
        for ident,row in missing.items():
            items[ident]={'source':'Apple Notes','path':relative,'recordKey':ident,
                'sourceLink':source_link(row.get('sourceLink'),relative,ident),
                'sourceDate':row.get('sourceDate') or row.get('updatedAt') or row.get('createdAt'),
                **retrieval('Apple Notes',row)}
    current.setdefault('sources',{})['Apple Notes']={'staged':len(data['notes']),'complete':True,'errors':[]}
    current['updatedAt']=datetime.now(timezone.utc).isoformat()
    publish(root,current)
    return {'complete':True,'notes':len(data['notes']),'recovered':len(missing),
            'writes':'local raw and metadata only','AIExaminedAdded':0,'otherSourceCheckpointsPreserved':True}

@archive_writer
def run(root,graph=None,backup_root=None):
    root=Path(root);folder=raw_folder(root);index={};states={};existing=load_raw_state(root)
    def stage(source,rows):
        # Keep all records while avoiding tens of thousands of tiny OneDrive writes.
        batch={};scanned=0
        def flush():
            if not batch:return
            key=hashlib.sha256((source+'|'+','.join(batch)).encode()).hexdigest()
            relative='boards/parking/raw27/batch-'+key+'.json'
            write(resolve_raw(root,relative),{'source':source,'records':batch})
            for ident,row in batch.items():
                index[ident]={'source':source,'path':relative,'recordKey':ident,'sourceLink':source_link(row.get('webLink') or row.get('sourceLink'),relative,ident),'sourceDate':next((row.get(k) for k in ['sourceDate','updatedAt','lastModifiedDateTime','createdDateTime','receivedDateTime','sentDateTime','time','backupAsOf','snapshotAsOf'] if row.get(k)),None),**retrieval(source,row)}
            batch.clear()
        for row in rows:
            ident=hashlib.sha256((source+'|'+str(row.get('id',row.get('rowid',row.get('sourceLink',json.dumps(row,sort_keys=True)))))).encode()).hexdigest()
            batch[ident]=row;scanned+=1
            if len(batch)>=1000:flush()
            if scanned%10000==0:
                states[source]={'staged':scanned,'complete':False,'reason':'Full raw source read in progress; classification has not run'}
                write(folder/'progress27.json',{'updatedAt':datetime.now(timezone.utc).isoformat(),'partial':True,'sources':states,'newMetadataRecords':len(index),'note':'Last-good review manifest remains readable until this pass completes'})
        flush()
        states[source]={'staged':sum(r['source']==source for r in index.values()),'complete':True}
    for source,path in [('Parking lot','claude/PARKING-LOT.md'),('iPhone texts','assistant/texts-new.json'),('Teams','assistant/teams-new.json')]:
        p=root/path
        if not p.exists():states[source]={'complete':False,'reason':'Source file is not available: '+path};continue
        if p.suffix=='.md':stage(source,[{'id':path,'text':p.read_text(encoding='utf-8-sig'),'sourceLink':path}])
        else:
            data=read(p,{});stage(source,data.get('messages',[]))
    try:note_data=notes(backup_root or Path.home()/'Apple/MobileSync/Backup')
    except Exception as error:note_data={'notes':[],'complete':False,'errors':['Existing Notes backup unavailable: '+type(error).__name__]}
    stage('Apple Notes',note_data['notes']);states['Apple Notes'].update(complete=note_data['complete'],errors=note_data['errors'])
    backup=Path(backup_root or Path.home()/'Apple/MobileSync/Backup')
    databases=sorted(backup.glob('*/3d/3d0d7e5fb2ce288813306e4d4636395e047a3d28'),key=lambda p:p.stat().st_mtime,reverse=True)
    current_backup=datetime.fromtimestamp(databases[0].stat().st_mtime,timezone.utc).isoformat() if databases else None
    prior_texts=existing.get('sources',{}).get('Full iPhone texts',{})
    if existing.get('schemaVersion')==2 and prior_texts.get('complete') and current_backup and prior_texts.get('backupAsOf')==current_backup:states['Full iPhone texts']={**prior_texts,'unchangedBackup':True}
    else:
        texts=sms(backup);write(local_source_write(root,'assistant/texts-all27.json'),texts);stage('Full iPhone texts',texts['messages']);states['Full iPhone texts'].update(complete=texts['complete'],backupAsOf=texts.get('backupAsOf'),reason=texts.get('reason'))
    history=read(local_source_read(root,'boards/cc/chat-history27/index.json'),{})
    stage('Full chat history',list(history.get('chats',{}).values()));states['Full chat history']['complete']=history.get('complete',False);states['Full chat history']['seats']=history.get('states',{})
    stage('Shared project documents',[{'id':key,**row} for key,row in history.get('documents',{}).items()]);states['Shared project documents']['complete']=bool(history.get('states')) and all(s.get('projectDocsComplete') for s in history.get('states',{}).values())
    def snapshot_tasks(reason):
        snapshot=read(root/'assistant/todo-snapshot.json',{});lists=snapshot.get('lists',[])
        if not isinstance(lists,list) or not lists:return False
        tasks=[]
        for entry in lists:
            meta=entry.get('list',entry);rows=entry.get('tasks',[]);rows=rows.get('value',[]) if isinstance(rows,dict) else rows
            tasks.extend({**task,'listId':meta.get('id'),'listName':meta.get('displayName'),'snapshotAsOf':snapshot.get('asOf')} for task in rows)
        stage('All To Do lists',tasks);states['All To Do lists'].update(lists=len(lists),asOf=snapshot.get('asOf'),writer='Existing 30-minute Assistant - To Do snapshot; all published lists',fallbackReason=reason);return True
    # Preserve last-good staged sources when a source fails this pass.
    if graph:
        mail_pending=False
        for source,path,params in [('Email Inbox','/me/mailFolders/inbox/messages',{'$top':200,'$select':'id,subject,from,toRecipients,receivedDateTime,flag,body,webLink'}),('Email Sent','/me/mailFolders/sentitems/messages',{'$top':200,'$select':'id,subject,from,toRecipients,sentDateTime,flag,body,webLink'}),('Email all folders','/me/messages',{'$top':200,'$select':'id,internetMessageId,subject,from,toRecipients,receivedDateTime,sentDateTime,flag,body,webLink'}),('Calendar','/me/events',{'$top':100})]:
            try:
                previous=existing.get('sources',{}).get(source,{})
                cursor=previous.get('nextCursor')
                if source=='Calendar':stage(source,graph.pages(path,params));continue
                params=dict(params)
                cycle_started=previous.get('cycleStarted') if cursor else datetime.now(timezone.utc).isoformat()
                if not cursor and previous.get('complete') and previous.get('cycleStarted'):
                    after=datetime.fromisoformat(previous['cycleStarted'])-timedelta(days=1)
                    params['$filter']='lastModifiedDateTime ge '+after.astimezone(timezone.utc).isoformat().replace('+00:00','Z')
                gathered=[];next_cursor=cursor
                for turn in range(5):
                    response=graph.request('GET',next_cursor or path,params=params if not next_cursor else None)
                    gathered.extend(response.get('value',[]));next_cursor=response.get('@odata.nextLink')
                    if not next_cursor:break
                stage(source,gathered)
                states[source].update(complete=not next_cursor,nextCursor=next_cursor,cycleStarted=cycle_started,fullPassInProgress=bool(next_cursor),reason='Raw mail scan continues on the next existing PC pass' if next_cursor else None)
                mail_pending=mail_pending or bool(next_cursor)
            except Exception as error:states[source]={'complete':False,'reason':type(error).__name__+'; existing PC Graph read failed'}
        try:
            lists=list(graph.pages('/me/todo/lists',{'$top':100}));tasks=[]
            for item in lists:
                for task in graph.pages('/me/todo/lists/'+item['id']+'/tasks',{'$top':100}):tasks.append({**task,'listId':item['id'],'listName':item.get('displayName')})
            stage('All To Do lists',tasks);states['All To Do lists']['lists']=len(lists)
        except Exception as error:
            if not snapshot_tasks(type(error).__name__+'; the PC Graph connection has no live Tasks grant'):states['All To Do lists']={'complete':False,'reason':type(error).__name__+'; existing PC Graph task read failed and no To Do snapshot is available'}
    else:
        for source in ['Email Inbox','Email Sent','Email all folders','Calendar']:states[source]={'complete':False,'reason':'No live Graph reader supplied; last-good stages retained'}
        if not snapshot_tasks('PC Graph reader unavailable; using the existing all-list snapshot'):states['All To Do lists']={'complete':False,'reason':'No live Graph reader or To Do snapshot supplied'}
    for ident,row in existing.get('items',{}).items():
        if ident not in index and row.get('source')=='Shared project documents' and states['Shared project documents'].get('complete'):row={**row,'supersededAlias':True}
        index.setdefault(ident,row)
    for source,state in states.items():state['staged']=sum(r['source']==source and not r.get('supersededAlias') for r in index.values())
    result={'schemaVersion':2,'updatedAt':datetime.now(timezone.utc).isoformat(),'writer':'Existing PC Parking Ingest / idea_sources27.py','judgment':'Existing Evening shift only; raw staging is not idea classification','continuationPending':locals().get('mail_pending',False),'sources':states,'items':index}
    publish(root,result)
    # Data-only compatibility after the mandatory private raw relocation. This
    # neither runs the failed Ideas model job nor acknowledges any source.
    try:
        import sys
        adapter_home=str(Path('C:/OmniAgent/runner/src'))
        original_path=list(sys.path)
        try:
            sys.path.insert(0,adapter_home)
            from ideas_review_input28 import collector_feed
            review_input=collector_feed(root)
        finally:sys.path[:]=original_path
    except Exception as error:
        # Preserve a last-good batch; fail closed and surface the source blocker
        # rather than tell native Claude to fetch removed cloud raw paths.
        review_input={'status':'fallback_blocked_source','reason':type(error).__name__,'AIExaminedAdded':0}
    return {'items':len(index),'sources':states,'reviewInput28':review_input}
