"""ADDONB plan/verified literal moves. Planning never moves/copies source data.

Execution is a separate explicit command after main's COO handoff and writer
quiescence. No overwrite, copy fallback, delete, merge, junction traversal or
automatic recovery. First failure stops the whole transaction.
"""
import argparse,csv,ctypes,hashlib,json,os,re,stat,sys
from urllib.parse import urlsplit,unquote,parse_qs
from pathlib import Path
from datetime import datetime,timezone

LOCAL=Path('C:/OmniAgent/local')
RAW={'boards/cc/chat-history27':('chat-history27','tree'),'assistant/texts-all27.json':('iphone/texts-all27.json','file')}
CLOUD_MASK=0xffff0fff;CLOUD_TAG=0x9000001a
FORBIDDEN={'.git','node_modules','vendor','venv','.venv','site-packages','__pycache__'}
RECALL=0x1000|0x40000|0x400000
def now():return datetime.now(timezone.utc).isoformat()
def sha(raw):return hashlib.sha256(raw).hexdigest()
def dump(path,value):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True);path.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def cloud_tag(tag):return tag&CLOUD_MASK==CLOUD_TAG
def safe_node(path):
    path=Path(os.path.abspath(path));probe=path
    while True:
        try:s=probe.lstat()
        except FileNotFoundError:s=None
        if s:
            tag=getattr(s,'st_reparse_tag',0)
            if stat.S_ISLNK(s.st_mode) or tag and not cloud_tag(tag) or hasattr(probe,'is_junction') and probe.is_junction():raise ValueError('Junction/symlink/unsupported reparse point: '+str(probe))
        if probe.parent==probe:break
        probe=probe.parent
    return path
def volume(path):
    path=safe_node(path)
    while not path.exists():path=path.parent
    if os.name!='nt':return path.stat().st_dev
    kernel=ctypes.windll.kernel32;buf=ctypes.create_unicode_buffer(32768)
    if not kernel.GetVolumePathNameW(str(path),buf,len(buf)):raise ctypes.WinError()
    serial=ctypes.c_ulong()
    if not kernel.GetVolumeInformationW(buf.value,None,0,ctypes.byref(serial),None,None,None,0):raise ctypes.WinError()
    return serial.value
def file_row(path,base):
    path=safe_node(path);s=path.lstat()
    if not stat.S_ISREG(s.st_mode):raise ValueError('Expected regular/cloud file: '+str(path))
    return {'relative':str(path.relative_to(base)).replace('\\','/'),'bytes':s.st_size,'mtimeNs':s.st_mtime_ns,'attributes':getattr(s,'st_file_attributes',0),'reparseTag':getattr(s,'st_reparse_tag',0),'sha256':None,'hashState':'deferred-until-authorized-execution'}
def snapshot(path,kind):
    path=safe_node(path)
    if kind=='file':rows=[file_row(path,path.parent)]
    else:
        rows=[];pending=[path]
        while pending:
            folder=pending.pop();safe_node(folder)
            for child in folder.iterdir():
                if child.name.casefold() in FORBIDDEN:raise ValueError('Runtime/dependency tree cannot be blindly relocated: '+str(child))
                safe_node(child)
                if child.is_dir():pending.append(child)
                else:rows.append(file_row(child,path))
    rows.sort(key=lambda r:r['relative'].casefold())
    fingerprint=sha(json.dumps([{k:r[k] for k in ('relative','bytes','mtimeNs','attributes','reparseTag')} for r in rows],sort_keys=True).encode())
    return {'files':len(rows),'bytes':sum(r['bytes'] for r in rows),'metadataSHA256':fingerprint,'members':rows}
def linked_deliverables(reports,co):
    protected=set();mentions=[]
    for report in reports:
        report=Path(report)
        if not report.is_file() or report.stat().st_size>2*1024*1024:continue
        before=report.stat();raw=report.read_bytes();after=report.stat()
        if (before.st_size,before.st_mtime_ns)!=(after.st_size,after.st_mtime_ns):raise ValueError('Report changed while identifying final proof links')
        text=raw.decode('utf-8-sig',errors='replace')
        mentions.append({'report':str(report),'kind':'report-protection-input','bytes':after.st_size,'mtimeNs':after.st_mtime_ns,'sha256':sha(raw)})
        tokens=re.findall(r'\]\(<?([^\n)>]+)>?\)|`([^`\n]+)`|(?:src|href)=["\']([^"\']+)["\']',text,re.I)
        for token in tokens:
            value=next((v for v in token if v),'').split('#',1)[0]
            if not value:continue
            decoded=unquote(value);url=urlsplit(decoded) if '://' in decoded else None
            if url and url.scheme in ('http','https'):
                choices=[url.path,*parse_qs(url.query).get('id',[])]
                for choice in choices:
                    marker='/Claude outputs/'
                    if marker in choice:
                        candidate=Path(co)/choice.split(marker,1)[1]
                        if candidate.is_file():protected.add(os.path.normcase(os.path.abspath(candidate)))
                mentions.append({'report':str(report),'reference':value,'kind':'report URL mapped to literal CO path when possible'})
                continue
            if url and url.scheme=='file':decoded=unquote(url.path).lstrip('/')
            if not Path(decoded).suffix:continue
            p=Path(decoded)
            candidates=[p] if p.is_absolute() else [report.parent/p,Path(co)/p,Path(co)/'cc-fixes-1204'/p]
            normalized=decoded.replace('\\','/')
            if '/Claude outputs/' in normalized:candidates.append(Path(co)/normalized.split('/Claude outputs/',1)[1])
            for candidate in candidates:
                try:
                    if candidate.is_file():protected.add(os.path.normcase(os.path.abspath(candidate)))
                except OSError:pass
            mentions.append({'report':str(report),'reference':value})
    return protected,mentions
def classify(relative,protected=False):
    p=Path(relative);parts={x.casefold() for x in p.parts};low=relative.replace('\\','/').casefold();name=p.name.casefold()
    if parts&FORBIDDEN:return 'KEEP_RUNTIME_OR_DEPENDENCY'
    if protected:return 'KEEP_REPORT_LINKED_DELIVERABLE'
    if not low.startswith('cc-fixes-1204/'):return 'KEEP_UNCLASSIFIED_OR_PUBLISHED'
    if any(x in parts for x in ('review-final','final','finals','deliverables')):return 'KEEP_FINAL_DELIVERABLE'
    if name in ('package.json','package-lock.json','config.json','host.json') or p.suffix.casefold() in ('.js','.cjs','.mjs','.py','.css','.dll','.exe','.woff','.woff2'):
        return 'KEEP_RUNTIME_OR_DEPENDENCY'
    if '/addon-ci/' in low and any('/'+x+'/' in low for x in ('v61','v61-full','r28','r28-full','diff','diff-full')) and p.suffix.casefold() in ('.png','.jpg','.jpeg','.webp','.json','.jsonl','.txt','.log'):
        return 'MOVE_WORKING_CI_CAPTURE'
    if p.suffix.casefold() in ('.png','.jpg','.jpeg','.webp','.pdf'):return 'KEEP_FINAL_OR_UNREVIEWED_VISUAL'
    if p.suffix.casefold() in ('.json','.jsonl','.html','.txt','.log') and ('.private.' in name or 'private' in parts or re.search(r'^(?:browser\d*[-_]|audit[-_]|inventory\d*[-_].*private|.*dom[-_.])',name)):
        return 'MOVE_PRIVATE_EVIDENCE'
    return 'KEEP_UNCLASSIFIED_OR_PUBLISHED'

def newly_protected_evidence(entry,protected):
    # A report may describe an explicitly approved raw input. That does not
    # turn the input archive into a final deliverable or cancel its relocation.
    return entry['logicalSource'] not in RAW and os.path.normcase(os.path.abspath(entry['source'])) in protected
def make_plan(co,ledger,reports,local=LOCAL):
    co=safe_node(co);local=safe_node(local);protected,mentions=linked_deliverables(reports,co);entries=[];kept=[]
    for relative,(target,kind) in RAW.items():
        source=co/relative;destination=local/target
        if source.exists():entries.append({'source':str(source),'destination':str(destination),'kind':kind,'classification':'CONFIRMED_PRIVATE_RAW_STAGING','logicalSource':relative,'snapshot':snapshot(source,kind)})
        else:kept.append({'source':str(source),'reason':'SOURCE_ABSENT_NOT_MOVED'})
    seen=set()
    def add_evidence(source):
        try:relative=str(source.relative_to(co)).replace('\\','/')
        except ValueError:return
        if relative in seen:return
        seen.add(relative);classification=classify(relative,os.path.normcase(os.path.abspath(source)) in protected)
        if classification.startswith('MOVE_') and source.is_file():
            entries.append({'source':str(source),'destination':str(local/'evidence/CO'/relative),'kind':'file','classification':classification,'logicalSource':relative,'snapshot':snapshot(source,'file')})
        elif relative.startswith('cc-fixes-1204/') or relative in RAW:kept.append({'source':str(source),'reason':classification})
    with Path(ledger).open(encoding='utf-8-sig',newline='') as stream:
        for row in csv.DictReader(stream):
            add_evidence(Path(row['path']))
    ci=co/'cc-fixes-1204/shots-28/addon-ci'
    if ci.is_dir():
        pending=[ci]
        while pending:
            folder=pending.pop();safe_node(folder)
            for source in folder.iterdir():
                if source.name.casefold() in FORBIDDEN:
                    kept.append({'source':str(source),'reason':'KEEP_RUNTIME_OR_DEPENDENCY_DO_NOT_TRAVERSE'});continue
                safe_node(source)
                if source.is_dir():pending.append(source)
                else:add_evidence(source)
    keys=set();blockers=[]
    for entry in entries:
        source=safe_node(entry['source']);target=safe_node(entry['destination']);key=os.path.normcase(str(target))
        if key in keys:raise ValueError('Destination collision; no merge allowed')
        keys.add(key)
        if target.exists():blockers.append({'path':str(target),'reason':'DESTINATION_EXISTS_NO_OVERWRITE_OR_MERGE'})
        if volume(source)!=volume(target):blockers.append({'source':str(source),'destination':str(target),'reason':'NOT_SAME_VOLUME'})
    return {'version':1,'preparedAt':now(),'state':'PREPARED_NO_MOVES_MAIN_COO_HANDOFF_PENDING','coRoot':str(co),'localRoot':str(local),'ledger':str(ledger),'entries':entries,'keepDecisions':kept,'reportReferences':mentions,'blockers':blockers,'stats':{'moves':len(entries),'files':sum(e['snapshot']['files'] for e in entries),'bytes':sum(e['snapshot']['bytes'] for e in entries)},'hashPolicy':'Content SHA256 before/after each move, streamed only during explicit execution; no planning hydration/source copy.','writerQuiescenceRequired':True,'sourceDataMovedCopiedOrDeleted':False,'scopeLimit':'Complete 72-hour ledger plus current explicit CI working subtree metadata; other older unlisted files not inferred. Final/report-linked visuals protected; dependency/git directories never traversed/moved.'}
def hash_members(entry,allow_hydration):
    source=Path(entry['source']);kind=entry['kind'];rows=[]
    for member in entry['snapshot']['members']:
        path=source/member['relative'] if kind=='tree' else source
        if member['attributes']&RECALL and not allow_hydration:raise ValueError('Cloud hydration requires explicit execution option: '+str(path))
        before=path.stat();h=hashlib.sha256()
        with path.open('rb') as stream:
            for block in iter(lambda:stream.read(1024*1024),b''):h.update(block)
        after=path.stat()
        if (before.st_size,before.st_mtime_ns)!=(after.st_size,after.st_mtime_ns):raise ValueError('Source changed while hashing: '+str(path))
        rows.append({**member,'sha256':h.hexdigest(),'hashState':'verified-before-move'})
    return rows
def literal_move(source,destination):
    # No MOVEFILE_REPLACE_EXISTING or MOVEFILE_COPY_ALLOWED: never copy/delete fallback.
    if os.name=='nt':
        if not ctypes.windll.kernel32.MoveFileExW(str(source),str(destination),0):raise ctypes.WinError()
    else:os.rename(source,destination)
def validate_entry(plan,entry):
    co=safe_node(plan['coRoot']);local=safe_node(plan['localRoot']);source=safe_node(entry['source']);target=safe_node(entry['destination'])
    if not local.is_relative_to(Path('C:/OmniAgent')):raise ValueError('Destination must remain beneath C:/OmniAgent')
    relative=str(source.relative_to(co)).replace('\\','/')
    if entry['logicalSource']!=relative:raise ValueError('Logical source and literal source disagree')
    if relative in RAW:
        suffix,kind=RAW[relative];expected=local/suffix
        if entry['kind']!=kind or entry['classification']!='CONFIRMED_PRIVATE_RAW_STAGING':raise ValueError('Raw source kind/classification mismatch')
    else:
        if entry['kind']!='file' or classify(relative) not in ('MOVE_PRIVATE_EVIDENCE','MOVE_WORKING_CI_CAPTURE'):raise ValueError('Unclassified/nonfile evidence cannot move')
        expected=local/'evidence/CO'/relative
    if os.path.normcase(str(target))!=os.path.normcase(str(expected)):raise ValueError('Destination differs from the reviewed source-aware mapping')
def execute(plan,receipt,*,main_coo_handoff,writer_quiescence_confirmed=False,allow_hydration=False,mover=literal_move):
    if not main_coo_handoff or not writer_quiescence_confirmed:raise PermissionError('Main COO handoff and actual writer quiescence are required before moves')
    if plan['blockers']:raise ValueError('Plan has unresolved blockers')
    result={'startedAt':now(),'mainCooHandoff':main_coo_handoff,'state':'PREFLIGHT','completed':[],'failure':None,'automaticRollback':False};dump(receipt,result)
    try:
        prepared=[]
        for report in plan.get('reportReferences',[]):
            if report.get('kind')!='report-protection-input':continue
            path=Path(report['report'])
            if not path.is_file() or sha(path.read_bytes())!=report['sha256']:raise ValueError('Final-report links changed since plan; reclassify before moving evidence')
        for entry in plan['entries']:
            validate_entry(plan,entry)
            safe_node(entry['source']);safe_node(entry['destination'])
            if Path(entry['destination']).exists():raise FileExistsError(entry['destination'])
            if volume(entry['source'])!=volume(entry['destination']):raise ValueError('Move is not on the same volume')
            if snapshot(entry['source'],entry['kind'])['metadataSHA256']!=entry['snapshot']['metadataSHA256']:raise ValueError('Source changed since explicit plan')
            members=hash_members(entry,allow_hydration);post=snapshot(entry['source'],entry['kind'])
            identity=lambda rows:[(r['relative'],r['bytes'],r['mtimeNs']) for r in rows]
            if identity(post['members'])!=identity(entry['snapshot']['members']):raise ValueError('Source contents changed during preflight hashing')
            prepared.append((entry,members,post['metadataSHA256']))
        result['state']='MOVING';dump(receipt,result)
        for entry,members,post_hash_snapshot in prepared:
            source=Path(entry['source']);target=Path(entry['destination']);safe_node(source);safe_node(target)
            if target.exists():raise FileExistsError(str(target))
            if snapshot(source,entry['kind'])['metadataSHA256']!=post_hash_snapshot:raise ValueError('Source changed before move')
            target.parent.mkdir(parents=True,exist_ok=True);safe_node(target.parent)
            result['activeMove']={'source':str(source),'destination':str(target),'phase':'before-literal-move','members':members};dump(receipt,result)
            mover(source,target)
            result['activeMove']['phase']='moved-pending-post-hash';dump(receipt,result)
            if source.exists() or not target.exists():raise RuntimeError('Move did not confirm literal source/destination state')
            check={**entry,'source':str(target),'snapshot':{'members':members}}
            verified=hash_members(check,True)
            if [r['sha256'] for r in verified]!=[r['sha256'] for r in members]:raise RuntimeError('Post-move content hash mismatch')
            result['completed'].append({'source':str(source),'destination':str(target),'files':len(members),'bytes':sum(r['bytes'] for r in members),'members':members,'completedAt':now()});dump(receipt,result)
            result.pop('activeMove',None)
        result['state']='COMPLETE';result['completedAt']=now();dump(receipt,result);return result
    except Exception as error:
        result['state']='STOPPED_FIRST_FAILURE';result['failure']={'type':type(error).__name__,'reason':str(error),'at':now()};dump(receipt,result);raise
def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('action',choices=['plan','execute']);p.add_argument('--manifest',required=True);p.add_argument('--co-root');p.add_argument('--ledger');p.add_argument('--report',action='append',default=[]);p.add_argument('--main-coo-handoff');p.add_argument('--writers-quiesced',action='store_true');p.add_argument('--allow-hydration',action='store_true');a=p.parse_args()
    if a.action=='plan':
        if not a.co_root or not a.ledger:p.error('plan requires explicit source root and complete ledger')
        value=make_plan(a.co_root,a.ledger,a.report);dump(a.manifest,value);print(json.dumps({'manifest':a.manifest,'stats':value['stats'],'blockers':value['blockers'],'movesExecuted':0}))
    else:
        manifest=Path(a.manifest);value=json.loads(manifest.read_text(encoding='utf-8'));result=execute(value,manifest.with_suffix('.receipt.json'),main_coo_handoff=a.main_coo_handoff,writer_quiescence_confirmed=a.writers_quiesced,allow_hydration=a.allow_hydration);print(json.dumps({'state':result['state'],'moves':len(result['completed'])}))
if __name__=='__main__':main()
