"""Row-preserving public index; exact pre-change private inventory stays private."""
import hashlib,json,pathlib,re

def project(source):
    raw=source.read_bytes();data=json.loads(raw)
    sha=lambda text:hashlib.sha256(str(text).encode('utf-8')).hexdigest()
    families={'cc','finance','construction','service','permits','marketing','fieldreports','field','parking','maint','leadtime','reports','operations','content','infrastructure','jobsite','proposal','wrapup','metrics','timecards','dispatch','uniform','qbo','lucas','josh','jack','tim','people'}
    outputs=[]
    for ordinal,row in enumerate(data.get('outputFiles',[])):
        original=row.get('sourcePath','');parts=original.replace('\\','/').split('/');family='private-output'
        if 'boards' in parts:
            pos=parts.index('boards');folder=parts[pos+1] if len(parts)>pos+1 else ''
            family='boards/'+(folder if folder in families else 'private-output')
        elif 'gate' in parts:family='gate'
        elif 'assistant' in parts:family='assistant'
        outputs.append({'rowKey':'output:'+sha(row['rowKey']),'privateOrdinal':ordinal,'sourcePathSHA256':sha(original),'pathFamily':family,'bytes':row.get('bytes'),'modifiedAt':row.get('modifiedAt'),'initialStatus':row['initialStatus']})
    data['outputFiles']=outputs
    for row in data.get('uiButtonsPriorR27',[]):
        handler=row.get('handler','')
        found=re.match(r'\s*(?:return\s+)?([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\s*\(',handler)
        row['handler']=found.group(1) if found else 'private-handler'
        row['labelSHA256']=sha(row.get('label',''));row.pop('label',None)
        action=row.get('action','')
        if not isinstance(action,str) or not re.fullmatch(r'[A-Za-z0-9_-]{0,80}',action):row['action']='private-action:'+row['rowKey']
    data['claudeProjectDocumentCache']=[{'rowKey':sha(row['rowKey']),'privateOrdinal':ordinal,'exists':row.get('exists'),'sha256':row.get('sha256'),'updatedAt':row.get('updatedAt'),'initialStatus':row['initialStatus']} for ordinal,row in enumerate(data.get('claudeProjectDocumentCache',[]))]
    for row in data.get('staticControlReferences',[]):
        if 'value' in row:row['valueSHA256']=sha(row.pop('value'))
    # Full static source snippets already resolve at sourcePath:line in this repo.
    # Keep their identity without replicating giant minified source lines per row.
    for row in data.get('sourcePathReferences',[]):
        for key,value in list(row.items()):
            if isinstance(value,str) and len(value)>600:
                row[key+'SHA256']=sha(value);row[key]=value[:400]+' [full baseline snippet is private; inspect sourcePath:line]'
    # Metadata-only rows can still contain a user's absolute home path. Preserve
    # their positions/identity hashes without publishing that filesystem path.
    def safe_paths(value):
        if isinstance(value,str) and re.search(r'[A-Za-z]:[\\/]+Users[\\/]',value,re.I):
            return 'private-user-path-sha256:'+sha(value)
        if isinstance(value,list):return [safe_paths(v) for v in value]
        if isinstance(value,dict):return {k:safe_paths(v) for k,v in value.items()}
        return value
    data=safe_paths(data)
    data['publicationProjection']={
      'policy':'All baseline rows preserved by array ordinal and deterministic hashed row ID where necessary. Private filenames, live button arguments/captions and unrelated project titles resolve in the immutable private inventory.',
      'fullBaselineSHA256':hashlib.sha256(raw).hexdigest(),'fullBaselineBytes':len(raw),
      'privateLocal':'C:/OmniAgent/runner/evidence28/inventory28-full.private.json',
      'privateSharePoint':None,
      'originalPrivateSharePoint':'Open Construction Projects/Claude outputs/cc-fixes-1204/inventory28-full.private.json',
      'privateDuplicateMovedTo':'C:/OmniAgent/local/evidence/CO/cc-fixes-1204/inventory28-full.private.json',
      'privateDuplicateDisposition':'Raw duplicate moved outside sync under the approved Add-on B; immutable primary baseline remains at privateLocal.',
      'rowCounts':{key:len(data.get(key,[])) for key in ['outputFiles','uiButtonsPriorR27','claudeProjectDocumentCache','uiNavigation','sourcePathReferences','scheduledTasks']}}
    return data

if __name__=='__main__':
    data=project(pathlib.Path('C:/OmniAgent/runner/evidence28/inventory28-full.private.json'))
    target=pathlib.Path(__file__).parent/'inventory28.json'
    target.write_text(json.dumps(data,separators=(',',':'),ensure_ascii=True)+'\n',encoding='utf-8')
    print(json.dumps({'sha256':data['publicationProjection']['fullBaselineSHA256'],'rows':data['publicationProjection']['rowCounts'],'publicBytes':target.stat().st_size}))
