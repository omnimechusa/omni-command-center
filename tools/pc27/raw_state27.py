"""Small cloud review manifest, complete linked indexes, compressed PC metadata.

Ranking is retrieval order only, never an idea/non-idea or Business/Personal
decision. Every staged record remains in its source index and raw batch.
"""
from pathlib import Path
import gzip,hashlib,json,os,re,uuid
from urllib.parse import quote
try:from operating_sources27 import read,write
except ModuleNotFoundError:from pc27.operating_sources27 import read,write

def raw_folder(root):
    normal=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    return Path('C:/OmniAgent/local-data/raw27') if Path(root).resolve()==normal.resolve() else Path(root)/'.pc27/raw27'

def resolve_raw(root, path):
    prefix='boards/parking/raw27/'
    text=str(path).replace('\\','/')
    return raw_folder(root)/text[len(prefix):] if text.startswith(prefix) else Path(root)/path

def manifest(root):
    return read(raw_folder(root)/'index.json',{})

def local_path(root):
    normal=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    folder=Path('C:/OmniAgent/parking27') if Path(root).resolve()==normal.resolve() else Path(root)/'.pc27'
    return folder/'raw-metadata27.json.gz'

def load(root):
    path=local_path(root)
    if path.exists():
        with gzip.open(path,'rt',encoding='utf-8') as stream:return json.load(stream)
    index=manifest(root)
    if index.get('schemaVersion')!=2:return index
    items={}
    for source in index.get('indexes',[]):
        page=source['firstPage']
        while page:
            data=read(resolve_raw(root,page),None)
            if data is None:raise OSError('A staged source index is not readable; last-good review manifest retained')
            items.update(data['items']);page=data.get('next')
    return {**index,'items':items}

def retrieval(source,row):
    text=str(row.get('text') or row.get('title') or row.get('subject') or row.get('name') or '')
    if isinstance(row.get('body'),dict):text+=' '+str(row['body'].get('content') or '')
    text=re.sub(r'<[^>]*>',' ',text);text=' '.join(text.split())
    signals=re.search(r'\b(idea|someday|park(?:ed|ing)?|later|we should|could we|what if|would like|need to build|wish|improve|suggestion|request)\b',text,re.I)
    score=50 if source=='Parking lot' else 20 if source=='Apple Notes' else 12 if signals else 0
    if source=='All To Do lists' and re.search(r'idea|someday',str(row.get('listName','')),re.I):score+=30
    if row.get('flag',{}).get('flagStatus')=='flagged':score+=20
    if source=='Shared project documents' and re.search(r'request|requirements|parking|idea|todo',str(row.get('title',''))+' '+str(row.get('path','')),re.I):score+=20
    start=max(0,signals.start()-50) if signals else 0
    return {'retrievalRank':score,'preview':text[start:start+180]}

def source_link(original,batch,ident):
    if isinstance(original,str) and original.startswith('https://'):return original
    return 'https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/'+quote(batch,safe='/')+'#'+ident

def publish(root,result):
    root=Path(root);folder=raw_folder(root);items=result['items'];by_source={}
    for ident,row in items.items():
        if not row.get('supersededAlias'):by_source.setdefault(row['source'],{})[ident]=row
    indexes=[]
    for source,rows in by_source.items():
        prefix='boards/parking/raw27/index-'+hashlib.sha256(source.encode()).hexdigest()[:12]+'-'
        entries=list(rows.items());chunks=[dict(entries[i:i+500]) for i in range(0,len(entries),500)]
        for n,chunk in enumerate(chunks):write(resolve_raw(root,prefix+str(n)+'.json'),{'source':source,'items':chunk,'next':prefix+str(n+1)+'.json' if n+1<len(chunks) else None})
        indexes.append({'source':source,'count':len(rows),'pages':len(chunks),'firstPage':prefix+'0.json'})
    receipt=read(root/'boards/parking/review27.json',{});examined=set(receipt.get('examinedIds',[]))
    pending=[(ident,row) for ident,row in items.items() if ident not in examined and not row.get('supersededAlias')]
    pending.sort(key=lambda pair:(pair[1].get('retrievalRank',0),str(pair[1].get('sourceDate') or '')),reverse=True)
    manifest={k:v for k,v in result.items() if k!='items'}
    manifest.update(schemaVersion=2,itemCount=len(items),unreviewedCount=len(pending),indexes=indexes,items=dict(pending[:100]),
        priorityWindowOnly=True,rankingIsNotClassification=True,sourceCollectionComplete=bool(result['sources']) and all(r.get('complete') for r in result['sources'].values()))
    path=local_path(root);path.parent.mkdir(parents=True,exist_ok=True);temporary=path.with_name(path.name+'.'+uuid.uuid4().hex+'.tmp')
    with gzip.open(temporary,'wt',encoding='utf-8',compresslevel=3) as stream:json.dump(result,stream,ensure_ascii=False,separators=(',',':'))
    os.replace(temporary,path)
    write(folder/'index.json',manifest)
