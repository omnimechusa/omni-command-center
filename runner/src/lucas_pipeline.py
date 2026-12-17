"""Actual filing backstop: GET/list only; never moves folders or sends mail."""
from datetime import datetime,timezone
from difflib import SequenceMatcher
import json
from pathlib import Path
import re
import time
from urllib.parse import quote

from contracts import JOB_SCHEMAS,validate
from journal import PT
from model import invoke
from policy import Blocked
from sources import Sources,existing_pc_get,selected_site_get
from storage import atomic,digest,encoded

STATUS='gate/lucas-filing-status.json'


def normalized(name):
    value=re.sub(r'^\s*(?:\d{1,2}[-./]\d{1,2}(?:[-./]\d{2,4})?|\d{4}[-./]\d{1,2}[-./]\d{1,2}|\d{8})\s*[-_ ]*','',name)
    value=re.sub(r"['’]s\b",'',value.lower())
    return ' '.join(re.findall(r'[a-z0-9]+',value))


def compare(mirror,quarter):
    matches=[];ambiguous=[]
    for folder in mirror:
        name=normalized(folder['displayName'])
        exact=[q for q in quarter if normalized(q['name'])==name]
        close=exact or [q for q in quarter if SequenceMatcher(None,name,normalized(q['name'])).ratio()>=.92]
        if len(close)==1:matches.append({'mirror':folder['displayName'],'quarter':close[0]['name'],'quarterFolder':close[0]['quarter']})
        elif len(close)>1:ambiguous.append(folder['displayName'])
    return matches,ambiguous


def collect(sources,now):
    procedure=sources.text('gate/procedures/lucas-filing.txt')
    status=sources.json(STATUS,required=False,default={}) or {}
    blockers=[]
    try:age=(now-datetime.fromisoformat(status['at'].replace('Z','+00:00'))).total_seconds()
    except (ValueError,KeyError,TypeError):age=None
    stale=status.get('ok') is not True or age is None or age<0 or age>8*3600
    needs=status.get('needs_tom',[]) or []
    if not isinstance(needs,list):blockers.append('status_needs_tom_not_list');needs=[]
    mirror=[];quarters=[];backed=[]
    if stale or needs:
        hit=re.search(r'mail:///folders/([^\s]+)',procedure)
        if not hit:raise Blocked('unchanged_procedure_missing_Lucas_folder_ID')
        route='/me/mailFolders/'+quote(hit.group(1),safe='')+'/childFolders?$select=id,displayName&$top=100'
        try:
            mirror=[r for r in sources.graph_pages(route,'Lucas mirror child folders') if normalized(r['displayName']) not in ('follow up','end users','on hold','didnt bid','didn t bid')]
        except Blocked as e:blockers.append(str(e))
        library=sources.root.parent.parent
        bidding=library/'Bidding Jobs/Lucas Bidding'
        local=now.astimezone(PT);quarter=(local.month-1)//3+1
        names=[f'{quarter}Q-{local.year}']+([f'4Q-{local.year-1}'] if local.month==1 else [])
        try:
            if not bidding.is_dir():raise OSError('Lucas bidding folder unavailable')
            for folder in names:
                target=bidding/folder
                if not target.is_dir():blockers.append('quarter_folder_unavailable:'+folder);continue
                rows=[{'name':p.name,'quarter':folder} for p in target.iterdir() if p.is_dir()]
                quarters.extend(rows)
                atomic(sources.workspace/'staged/folder-listings'/(folder+'.json'),encoded(rows))
            backed,ambiguous=compare(mirror,quarters)
            if ambiguous:blockers.append('ambiguous_quarter_matches:'+str(len(ambiguous)))
        except OSError:blockers.append('SharePoint_Lucas_quarter_listing_unavailable')
    packet={'status':status,'statusAgeSeconds':age,'stale':stale,'mirrorFolders':mirror,'quarterFolders':quarters,
        'backedUp':backed,'needsTom':needs,'blockers':blockers,'observedAt':now.isoformat()}
    atomic(sources.workspace/'staged/lucas-current-packet.json',encoded(packet))
    return procedure,packet


def execute(output_root,workspace,skills=None,invoke_model=invoke,timeout=60,budget=300,chosen_model=None,**kwargs):
    start=time.monotonic();workspace=Path(workspace);now=datetime.now(timezone.utc)
    sources=Sources(output_root,workspace,graph_get=existing_pc_get,selected_get=selected_site_get)
    procedure,packet=collect(sources,now)
    model=chosen_model or 'gpt-5.6-luna'
    prompt=('HOST: all GET/list steps are already implemented. Judge only this full packet; no tools, no folder actions. '
        'Return schema JSON; stale must match the host stale flag. backedUp contains only exact mirror names from backedUp matches; '
        'needsTom must preserve source needsTom. No guessing. If no work and status fresh, quiet summary empty. '
        'Any unavailable source means complete false and exact blockers. Summary respects max three short quiet-rule lines.\n'
        'UNCHANGED PROCEDURE (REFERENCE):\n'+procedure+'\nFULL CURRENT PACKET:\n'+json.dumps(packet,ensure_ascii=False))
    runtime,value=invoke_model(prompt,model,workspace/'model',min(timeout,budget),schema=JOB_SCHEMAS['lucas-filing-backstop'])
    if runtime.get('exitCode') or runtime.get('timedOut') or runtime.get('toolEvents'):raise Blocked('Lucas_model_runtime_or_tool_attempt')
    validate(value,JOB_SCHEMAS['lucas-filing-backstop'])
    expected=[r['mirror'] for r in packet['backedUp']]
    if value['stale']!=packet['stale'] or sorted(value['backedUp'])!=sorted(expected) or value['needsTom']!=packet['needsTom']:
        raise Blocked('Lucas_model_disagrees_with_complete_source_facts')
    blockers=list(dict.fromkeys([*packet['blockers'],*value['blockers']]))
    complete=value['complete'] and not blockers
    if len(value['summary'].splitlines())>3:raise Blocked('Lucas_summary_exceeds_quiet_rule')
    candidate={'job':'lucas-filing-backstop','stale':packet['stale'],'backed_up':expected,'needs_tom':packet['needsTom'],
        'summary':value['summary'],'sourceAt':packet['status'].get('at'),'asOf':now.isoformat(),'complete':complete,
        'journalReason':f"stale={'y' if packet['stale'] else 'n'}, backed_up={len(expected)}, needs_tom={len(packet['needsTom'])}"}
    atomic(workspace/'_test/candidate/lucas-journal-and-quiet-lines.json',encoded(candidate))
    atomic(workspace/'model/validated.json',encoded(value))
    diff={'job':'lucas-filing-backstop','candidateProduced':True,'recordsMerged':len(packet['mirrorFolders']),
        'complete':complete,'blockers':blockers,'sourceFactsMatch':True,'sourceSnapshotReviewed':True,
        'substanceMatch':complete,'qualityAcceptance':complete,'journalOnly':True,'outputPaths':[],
        'reviewReady':complete,'comparisonBasis':'Current complete source facts and unchanged procedure; main direct review available',
        'candidateSummary':candidate,'fileCAS':{},'sourceCAS':{r:v['sha256'] for r,v in sources.receipts.items() if v['origin']=='synced'}}
    receipt={'job':'lucas-filing-backstop','mode':'dry-run','model':model,'realInputsReviewed':True,'runtime':[runtime],
        'runtimeSeconds':round(time.monotonic()-start,3),'sourceHashes':sources.receipts,'diff':diff,'enabled':False}
    atomic(workspace/'diff.json',encoded(diff));atomic(workspace/'receipt.json',encoded(receipt))
    return receipt

# Keep the proposed dispatcher module name while using the source-qualified
# readonly adapter. Ordinary helpers above remain available to existing callers.
from filing_pipeline import execute as execute
