"""Execute only the explicitly approved B members, with scoped writer quiescence."""
import copy,hashlib,json,os,re,subprocess,sys
from pathlib import Path
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[1]
sys.path.insert(0,str(HERE));sys.path.insert(0,str(HERE.parent/'pc27'))
import addonb_relocation as relocation
import local_sources27 as logical

HOME=Path('C:/OmniAgent/local/relocation-plans')
APPROVED=HOME/'addonb-plan-v2.json'
APPROVED_SHA='e05569edebec102f89d321fe8db92472fb3be10e8a4784b0fa6ed2355739867f'

def apply_exact(raw,patch):
    old=raw.decode('utf-8-sig').replace('\r\n','\n').splitlines(keepends=True)
    lines=patch.read_text(encoding='utf-8').splitlines(keepends=True);out=[];at=0;i=2
    while i<len(lines):
        match=re.match(r'@@ -(\d+)(?:,\d+)? \+\d+(?:,\d+)? @@',lines[i])
        if not match:raise ValueError('Invalid staged patch hunk')
        start=int(match[1])-1
        if start<at:raise ValueError('Overlapping patch')
        out.extend(old[at:start]);at=start;i+=1
        while i<len(lines) and not lines[i].startswith('@@ '):
            line=lines[i];i+=1
            if line.startswith((' ','-')):
                if at>=len(old) or old[at]!=line[1:]:raise ValueError('Staged patch context mismatch')
                if line[0]==' ':out.append(old[at])
                at+=1
            elif line.startswith('+'):out.append(line[1:])
            elif not line.startswith('\\'):raise ValueError('Invalid patch line')
    out.extend(old[at:]);return ''.join(out).encode('utf-8')

def processes():
    script="Get-CimInstance Win32_Process | Where-Object { $_.Name -match '^(pythonw?|pyw?|node)(\\.exe)?$' -and $_.CommandLine -match 'parking-ingest18|pc24\\.py|full_history27|idea_sources27|test-browser28|runner[\\\\/].*run\\.py' } | Select-Object ProcessId,Name,CommandLine | ConvertTo-Json -Depth 3 -Compress"
    run=subprocess.run(['powershell','-NoProfile','-Command',script],capture_output=True,text=True,check=True)
    rows=json.loads(run.stdout) if run.stdout.strip() else []
    return rows if isinstance(rows,list) else [rows]

def identity(snapshot):return [(r['relative'],r['bytes'],r['mtimeNs']) for r in snapshot['members']]

def main():
    os.chdir(REPO)
    if relocation.sha(APPROVED.read_bytes())!=APPROVED_SHA:raise ValueError('Approved manifest SHA differs')
    original=json.loads(APPROVED.read_text(encoding='utf-8'));plan=copy.deepcopy(original);co=Path(plan['coRoot'])
    reports={str(Path(r['report']).absolute()) for r in original['reportReferences'] if r.get('kind')=='report-protection-input'}
    reports.update(str(p) for p in (REPO/'docs').glob('*.md'))
    reports.update(str(p) for p in co.glob('*.md') if re.search('report|tom|raw27|proof',p.name,re.I))
    protected,mentions=relocation.linked_deliverables(sorted(reports),co)
    plan['entries']=[];excluded=[]
    for entry in original['entries']:
        source=Path(entry['source'])
        if relocation.newly_protected_evidence(entry,protected):
            excluded.append({'source':str(source),'reason':'FRESH_REPORT_LINK_PROTECTION'});continue
        fresh=relocation.snapshot(source,entry['kind'])
        if identity(fresh)!=identity(entry['snapshot']):raise ValueError('Approved source content metadata drift: '+str(source))
        entry=copy.deepcopy(entry);entry['snapshot']=fresh;plan['entries'].append(entry)
    plan.update(preparedAt=relocation.now(),reportReferences=mentions,state='AUTHORIZED_REFRESHED_EXACT_OR_SUBSET',approvedManifest=str(APPROVED),approvedSHA256=APPROVED_SHA,excludedNewlyProtected=excluded)
    plan['stats']={'moves':len(plan['entries']),'files':sum(e['snapshot']['files'] for e in plan['entries']),'bytes':sum(e['snapshot']['bytes'] for e in plan['entries'])}
    if any(plan['stats'][k]>original['stats'][k] for k in ('moves','files','bytes')):raise ValueError('Refreshed manifest exceeds approved bound')
    manifest=HOME/'addonb-plan-executed.json';relocation.dump(manifest,plan)
    codeplan=json.loads((HERE/'addonb-patches/code-plan.json').read_text());writes=[]
    for row in codeplan['patches']:
        source=Path(row['source']);raw=source.read_bytes()
        if relocation.sha(raw)!=row['beforeSHA256']:raise ValueError('Concurrent code baseline drift: '+str(source))
        desired=apply_exact(raw,Path(row['patch']))
        if source.suffix=='.py':compile(desired,str(source),'exec')
        writes.append((source,raw,desired,row['owner']))
        if source.parent==REPO/'runner/src':
            live=Path('C:/OmniAgent/runner/src')/source.name
            if live.is_file():
                live_raw=live.read_bytes()
                if live_raw!=raw:raise ValueError('Installed reader baseline differs: '+str(live))
                writes.append((live,live_raw,desired,row['owner']+'-installed'))
    for row in codeplan['newModules']:
        source=Path(row['source']);target=Path(row['install']);desired=source.read_bytes();compile(desired,str(target),'exec')
        if target.exists() and target.read_bytes()!=desired:raise ValueError('New module target already has different content: '+str(target))
        if not target.exists():writes.append((target,None,desired,'shared-resolver'))
    for source,raw,desired,owner in writes:
        if source.suffix in ('.js','.cjs'):
            # Validate prepared JavaScript without executing it.
            temp=HOME/('prepared-'+source.name);temp.write_bytes(desired)
            subprocess.run(['node','--check',str(temp)],check=True,capture_output=True)
    record={'at':relocation.now(),'manifest':str(manifest),'stats':plan['stats'],'movesExecuted':0,'codeWrites':[],'neverPst':True,'noCopyFallback':True}
    receipt=HOME/'addonb-execution-control.json';state=logical.local_base(co)/'private-source-relocation27.json'
    with logical.migration_lock(co):
        active=processes();record['processCheck']=active;relocation.dump(receipt,record)
        if active:raise RuntimeError('Affected process already running; no writer code/data changed')
        relocation.dump(state,{'state':'MOVING','at':relocation.now(),'receipt':str(receipt)})
        try:
            for number,(target,raw,desired,owner) in enumerate(writes):
                if raw is not None:
                    if target.read_bytes()!=raw:raise ValueError('Code changed immediately before install: '+str(target))
                    backup=HOME/'code-before-execution'/f'{number:02d}-{target.name}';backup.parent.mkdir(parents=True,exist_ok=True);backup.write_bytes(raw)
                elif target.exists():raise FileExistsError(str(target))
                target.parent.mkdir(parents=True,exist_ok=True)
                temporary=target.with_name(target.name+'.relocation28.tmp')
                with temporary.open('xb') as stream:stream.write(desired)
                os.replace(temporary,target)
                record['codeWrites'].append({'path':str(target),'owner':owner,'beforeSHA256':relocation.sha(raw) if raw is not None else None,'afterSHA256':relocation.sha(target.read_bytes())})
                relocation.dump(receipt,record)
            result=relocation.execute(plan,manifest.with_suffix('.receipt.json'),main_coo_handoff='Main explicit approved B execution; original manifest '+APPROVED_SHA,writer_quiescence_confirmed=True,allow_hydration=True)
            record.update(state='COMPLETE',movesExecuted=len(result['completed']),completedAt=relocation.now())
            relocation.dump(state,{'state':'COMPLETE','at':relocation.now(),'receipt':str(receipt)})
            relocation.dump(receipt,record)
        except Exception as error:
            record.update(state='STOPPED_FIRST_FAILURE',failure={'type':type(error).__name__,'reason':str(error)})
            relocation.dump(state,{'state':'STOPPED_FIRST_FAILURE','at':relocation.now(),'receipt':str(receipt),'reason':str(error)})
            relocation.dump(receipt,record);raise
    print(json.dumps({'receipt':str(receipt),'manifest':str(manifest),'state':record['state'],'stats':plan['stats']}))

if __name__=='__main__':main()
