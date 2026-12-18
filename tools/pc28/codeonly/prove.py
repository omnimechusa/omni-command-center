"""Bounded actual-source code comparisons. Never invokes PC jobs/auth/browser.

Private source/candidate bytes stay gitignored here. Only hashes/counts leave
this process. Two actual input reads are not two full-job publications.
"""
import ast
import copy
import datetime
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).parent.resolve();REPO=HERE.parents[2]
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
PRIVATE=HERE/'private';PRIVATE.mkdir(exist_ok=True)
EVIDENCE=HERE/'evidence';EVIDENCE.mkdir(exist_ok=True)
def digest(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,ensure_ascii=True,separators=(',',':')).encode()
def read(p,limit=4_000_000):
    p=Path(p)
    if p.stat().st_size>limit:raise ValueError('bounded_source_too_large')
    return p.read_bytes()
def project(mode,data,options=None):
    process=subprocess.run(['node',str(HERE/'project.mjs')],input=json.dumps({'mode':mode,'input':data,'options':options or {}},ensure_ascii=True),capture_output=True,text=True,encoding='utf-8',cwd=str(REPO),timeout=30)
    result=json.loads(process.stdout)
    if not result.get('ok'):raise RuntimeError(result.get('error','projection_failed'))
    return result['result']
def pure(path,functions,extras=None):
    s=Path(path).read_text(encoding='utf-8-sig');tree=ast.parse(s)
    ns=extras or {};nodes=[n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name in functions]
    exec(compile(ast.Module(body=nodes,type_ignores=[]),str(path),'exec'),ns)
    return ns

def wrapup(run):
    base=CO/'wrapup/project-docs';raw=read(base/'newsletter-data-dec14.json.md');data=json.loads(raw.decode('utf-8-sig'))
    renderer=base/'newsletter-render.py.md';score=base/'score-render.py.md'
    ns={'__name__':'unchanged_canonical_renderer'};exec(compile(read(renderer).decode('utf-8-sig'),str(renderer),'exec'),ns)
    sn={'__name__':'unchanged_canonical_score'};exec(compile(read(score).decode('utf-8-sig'),str(score),'exec'),sn)
    # Real present date; do not alter asof/_today or prune unknown data to pass.
    before=canonical(data)
    reference=ns['render'](copy.deepcopy(data)).replace('<!--SCORE-->',sn['render_scores'](copy.deepcopy(data)))
    candidate=project('wrapup',data,{'today':datetime.date.today().isoformat(),'listBase':ns['LISTV']})
    if canonical(data)!=before:raise ValueError('source_input_mutated')
    a=reference.encode();b=candidate.encode();folder=PRIVATE/f'wrapup-{run}';folder.mkdir(exist_ok=True)
    (folder/'reference.html').write_bytes(a);(folder/'candidate.html').write_bytes(b);(folder/'source.json').write_bytes(raw)
    return {'job':'wrapup-render-and-score','run':run,'actualSource':True,'rawCanonicalData':True,'sourceSHA256':digest(raw),'sourceAsOf':data.get('asof'),
      'referenceSHA256':digest(a),'candidateSHA256':digest(b),'referenceBytes':len(a),'candidateBytes':len(b),'match':a==b,
      'firstDifferentByte':next((i for i,(x,y) in enumerate(zip(a,b)) if x!=y),None),
      'scope':'actual fresh canonical data render+score code comparison; not acquisition/narrative/send or published job','actualPublication':False,
      'legacyRendererSHA256':digest(read(renderer)),'legacyScoreSHA256':digest(read(score))}

def folder_queue(run):
    gate=json.loads(read(CO/'gate/folder-sync.json').decode('utf-8-sig'))
    state=json.loads(read('C:/OmniAgent/gate/folder-sync-state.json').decode('utf-8-sig'))
    path=Path('C:/OmniAgent/foldersync/foldersync_upload.py')
    ns=pure(path,{'complete_queue'},{'read':lambda p:state,'ROOT':Path('C:/OmniAgent')})
    reference=ns['complete_queue'](gate);candidate=project('folder-queue',{'gate':gate,'pendingWork':state.get('pending_work',[])})
    folder=PRIVATE/f'folder-queue-{run}';folder.mkdir(exist_ok=True)
    (folder/'source.json').write_bytes(canonical({'gate':gate,'pendingWork':state.get('pending_work',[])}));(folder/'candidate.json').write_bytes(canonical(candidate))
    return {'job':'folder-complete-queue','run':run,'actualSource':True,'match':reference==candidate,'records':len(reference),'gateItems':len(gate['items']),
      'sourceCheckedAt':gate.get('checked_at'),'referenceSHA256':digest(canonical(reference)),'candidateSHA256':digest(canonical(candidate)),
      'scope':'actual complete queue recovery only; no attachment GET/upload/manual-watch or publication','actualPublication':False,'legacySHA256':digest(read(path))}

def folder_kpi(run):
    path=Path('C:/OmniAgent/foldersync/folder_sync.py')
    ns=pure(path,{'kpi_dupes'},{'datetime':datetime,'os':os,'re':re,'DATE':re.compile(r'(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})')})
    batches=[];total=0;duplicates=0;root=CO.parent
    # Direct KPI leaves in at most eight real job folders. No raw27/media walks.
    for folder in sorted(root.iterdir()):
        if not re.match(r'^9\d{6}(?!\d)',folder.name) or not folder.is_dir():continue
        kpi=folder/'KPI Reports'
        if not kpi.is_dir():continue
        files=[]
        for file in kpi.iterdir():
            if not file.is_file() or file.name.startswith('~$') or file.name.lower() in {'desktop.ini','thumbs.db'}:continue
            stat=file.stat();files.append(['KPI Reports/'+file.name,file.name,stat.st_size,stat.st_mtime])
            if len(files)>500:raise ValueError('bounded_KPI_leaf_limit')
        if not files:continue
        a=ns['kpi_dupes'](files);b=project('kpi',files)
        if a!=b:raise ValueError('actual_KPI_reference_difference')
        batches.append({'files':files,'duplicates':b});total+=len(files);duplicates+=len(b)
        if len(batches)>=8:break
    if not batches:raise ValueError('no_actual_KPI_files')
    blob=canonical(batches);(PRIVATE/f'folder-kpi-{run}.json').write_bytes(blob)
    return {'job':'folder-KPI-duplicates','run':run,'actualSource':True,'match':True,'jobFolders':len(batches),'files':total,'duplicateCandidates':duplicates,
       'projectionSHA256':digest(blob),'legacySHA256':digest(read(path)),'scope':'bounded actual direct KPI file metadata only, not entire folder plan or manual-watch','actualPublication':False}

def mirrors(run):
    raw=read(CO/'gate/project-docs/manifest26.json');manifest=json.loads(raw.decode('utf-8-sig'));contents={}
    for project_row in manifest['projects']:
        for f in project_row.get('files',[]):
            rel=Path(f['file'])
            if rel.is_absolute() or '..' in rel.parts:raise ValueError('unsafe_mirror_manifest')
            contents[f['file']]=read(CO/'gate/project-docs'/rel).decode('utf-8')
    # Integrity-only window is explicit; never claim this old mirror is fresh.
    result=project('mirror',{'manifest':manifest,'contents':contents,'now':datetime.datetime.now(datetime.timezone.utc).isoformat(),'maxAgeMs':7*86400000})
    expected=all(digest(contents[f['file']].encode())==f['sha256'] for p in manifest['projects'] for f in p.get('files',[]))
    return {'job':'project-mirror-integrity','run':run,'actualSource':True,'match':result['ok']==expected and expected,'files':len(result['files']),
       'manifestSHA256':digest(raw),'manifestCheckedAt':manifest['checkedAt'],'missingReferences':result['missingReferences'],'scope':'listed mirror integrity only; not complete project discovery, semantic SOP/PE drift or current 2h gate','actualPublication':False}

def bid_history(run):
    path=Path('C:/OmniAgent/bidboard/advance.py');ns=pure(path,{'record_move'})
    docs=json.loads(read(CO/'boards/proposal/bids.json').decode('utf-8-sig'))['docs'];matched=0;digests=[]
    # Real bid records, pure old-date HISTORY transformation only; no due edit.
    stamp=datetime.datetime.now(datetime.timezone.utc).isoformat()
    for bid in docs.values():
        if not isinstance(bid,dict) or not bid.get('due'):continue
        reference=copy.deepcopy(bid);ns['record_move'](reference,str(bid['due']),stamp,'code-only-reference')
        candidate=project('record-move',{'bid':bid,'oldDue':str(bid['due']),'stamp':stamp,'by':'code-only-reference'})
        if reference!=candidate:raise ValueError('bid_history_actual_record_difference')
        matched+=1;digests.append(digest(canonical(candidate)))
        if matched>=12:break
    if not matched:raise ValueError('no_actual_bid_due_records')
    return {'job':'bid-date-history','run':run,'actualSource':True,'match':True,'actualRecordsCompared':matched,
            'projectionSHA256':digest(canonical(digests)),'scope':'date-history shape only; no due push/calendar/ToDo/CRM or publication','actualPublication':False,'legacySHA256':digest(read(path))}

def main():
    import argparse
    p=argparse.ArgumentParser();p.add_argument('step',choices=['wrapup','folder-queue','folder-kpi','mirrors','bid-history']);p.add_argument('--run',type=int,choices=[1,2],required=True);a=p.parse_args()
    failures_path=PRIVATE/'step-failures.json';failures=json.loads(failures_path.read_text()) if failures_path.exists() else {}
    if failures.get(a.step,0)>=2:raise SystemExit('STOP: step already failed twice')
    try:result={'wrapup':wrapup,'folder-queue':folder_queue,'folder-kpi':folder_kpi,'mirrors':mirrors,'bid-history':bid_history}[a.step](a.run)
    except (Exception,SystemExit) as error:
        failures[a.step]=failures.get(a.step,0)+1;failures_path.write_text(json.dumps(failures,indent=2))
        result={'job':a.step,'run':a.run,'match':False,'error':str(error)[:150] if isinstance(error,RuntimeError) else type(error).__name__,
                'failureCount':failures[a.step],'stopAfterTwoFailures':failures[a.step]>=2,'actualPublication':False}
    if not result.get('match') and 'failureCount' not in result:
        failures[a.step]=failures.get(a.step,0)+1;failures_path.write_text(json.dumps(failures,indent=2));result.update(failureCount=failures[a.step],stopAfterTwoFailures=failures[a.step]>=2)
    target=EVIDENCE/f'{a.step}-{a.run}.json'
    if target.exists() and not json.loads(target.read_text()).get('match'):
        archive=EVIDENCE/f'{a.step}-{a.run}-prior-failure-{failures.get(a.step,0)}.json'
        if not archive.exists():archive.write_bytes(target.read_bytes())
    target.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8');print(json.dumps(result))
    if not result.get('match'):raise SystemExit(1)

if __name__=='__main__':main()
