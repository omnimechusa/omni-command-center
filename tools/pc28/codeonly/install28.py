"""Exact-backup deployment under existing shift writer lock; no task/API calls."""
import ast
import datetime as dt
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
LIVE=Path('C:/OmniAgent/shifts')
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
CONTEXT='''R28 SHIFT DATA COMPONENTS V1 (data/judgment split; every existing full job remains):
Read gate/code-data28/index.json once with the dayplan. Missing/unreadable or checkedAt older than 3 hours means use the original full procedure. This feed NEVER authorizes skipping a whole job, claiming a fresh source pull, DONE, or retiring a JOB LIST line. Individual blocked components retain their last-good files; do not consume them as current. Preserve shared first-claim/CAS and quiet rules.
- folder-manual-watch: reuse ready folder-queue.json as the FULL recovered queue (not the capped gate) and ready folder-kpi.json as code-computed duplicate candidates ONLY for its stated eight-folder/direct-leaf coverage. Do not redo that queue reconstruction or KPI arithmetic. Still acquire/check all other real manual/attachment sources and do CONFIRMED/LIKELY/CONFLICT judgment. No uploads/deletes are authorized by this feed.
- sop-sync / pe-drift: mirror-integrity.json verifies ONLY the manifest-listed file bytes. Reuse its listed integrity calculations when the manifest SHA256 and source bytes still match; missing references, incomplete discovery, stale source and semantic drift remain work. Never infer no drift from matching mirror hashes or equate instruction history with current instructions.
- wrapup-mon-wed / wrapup-thu / wrapup-fri: the wrapup table-*.json and score-math.json files are code-produced from the named canonical SAVED JSON; source.asOf and SHA256 are preserved. Read only needed small tables. Reuse unchanged source sections and computed arithmetic after confirming current input identity; obtain all genuinely new dispatch/PO/mail/list/meeting facts and write narrative under the original job. Changed counts/rows require code rerender from the updated canonical JSON using the canonical render/score scripts, never manually type/reason through large HTML tables. render-draft.json is a NEW CODE RENDER of saved JSON, NOT a fresh business-source rebuild, and is not live wrapup.html. Never publish it as a fresh rebuild without the original full source/judgment checks. Follow U1 for files over 40 KB. No code-data file sends mail or writes a send marker.
R28 timing precedence: MTW code plus narrative complete by 14:15 PT for the existing PA 14:30 send; Thu/Fri use the unchanged current central rules. Older mirrored timing is superseded and is not a blocker. Original recipient/send mechanisms remain unchanged. Bid dates, employee accounts, financing and PDF packages remain on original procedures when their specific sources/bindings are blocked; no new Claude metadata prelude.
END R28 SHIFT DATA COMPONENTS V1

'''

def sha(raw):return hashlib.sha256(raw).hexdigest()
def task_hash():
    process=subprocess.run(['powershell','-NoProfile','-Command',"Export-ScheduledTask -TaskName 'Omni shift dayplan'"],capture_output=True,timeout=20)
    if process.returncode:raise ValueError('existing_task_read_only_hash_unavailable')
    return sha(process.stdout)
def hooked(raw):
    newline='\r\n' if b'\r\n' in raw else '\n';text=raw.decode('utf-8-sig').replace('\r\n','\n')
    if 'R28 SHIFT DATA COMPONENTS V1' in text:raise ValueError('data_hook_already_present_do_not_duplicate')
    anchor="    if pc_ledger28 and pc_ledger28.get('occurrences'):atomic(PC_LEDGER28,pc_ledger28)\n"
    if text.count(anchor)!=1:raise ValueError('installed_plan_anchor_changed')
    addition=("    # R28 SHIFT DATA COMPONENTS V1: data only; existing full jobs remain.\n"
      "    try:\n"
      "     from shift_data28 import publish as publish_shift_data28\n"
      "     plan['codeData28']=publish_shift_data28(OUTPUT,reference,atomic)\n"
      "    except Exception as data_error28:\n"
      "     plan['codeData28']={'index':'gate/code-data28/index.json','blocked':True,'reason':type(data_error28).__name__,'wholeJobPublishedMatches':0,'retireJobs':False}\n")
    candidate=text.replace(anchor,addition+anchor,1);ast.parse(candidate)
    return (b'\xef\xbb\xbf' if raw.startswith(b'\xef\xbb\xbf') else b'')+candidate.replace('\n',newline).encode()

def contextualized(raw):
    if b'R28 SHIFT DATA COMPONENTS V1' in raw:raise ValueError('central_context_already_present')
    anchor=b'==== JOB LIST';at=raw.index(anchor)
    addition=CONTEXT.replace('\n','\r\n' if b'\r\n' in raw else '\n').encode()
    result=raw[:at]+addition+raw[at:]
    if result[result.index(anchor):]!=raw[at:]:raise ValueError('JOB_LIST_changed')
    return result

def deploy():
    sys.path.insert(0,str(LIVE));from runtime21 import lock
    with lock(LIVE):
        task_before=task_hash()
        node=shutil.which('node')
        if not node:raise ValueError('node_runtime_missing')
        paths={LIVE/'shifts.py':hooked((LIVE/'shifts.py').read_bytes()),
               LIVE/'shift_data28.py':(HERE/'publisher28.py').read_bytes(),
               CO/'gate/procedures/shift-rules.txt':contextualized((CO/'gate/procedures/shift-rules.txt').read_bytes())}
        package=LIVE/'shift-code28'
        files=list((REPO/'hub/src/jobs/shift-code').glob('*.mjs'))
        files += [REPO/'hub/src/jobs/wrapup.mjs',REPO/'hub/src/jobs/wrapup-style.json',REPO/'hub/src/jobs/errors.mjs',HERE/'project.mjs']
        for path in files:paths[package/path.relative_to(REPO)]=path.read_bytes()
        paths[package/'runtime.json']=(json.dumps({'node':node},indent=2)+'\n').encode()
        row=CO/'claude/MIRROR-LOG-row-R28-SHIFT-DATA.md'
        previous=row.read_bytes() if row.exists() else b''
        paths[row]=previous+('R28 '+dt.datetime.now(dt.timezone.utc).isoformat()+': central DATA context and existing dayplan hook deployed. Queue/KPI/listed mirror integrity/saved-JSON wrapup tables+scores only; original full jobs and JOB LIST unchanged. No task definitions, Claude runs, sends, business API writes or credentials changed. R28 timing overrides older mirrored text. Whole-job matches=0.\n').encode()
        before={p:p.read_bytes() if p.exists() else None for p in paths}
        backup=Path('C:/OmniAgent/round28-backups')/('shift-data28-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
        backup.mkdir(parents=True,exist_ok=False);entries=[]
        for number,(path,old) in enumerate(before.items()):
            item={'path':str(path),'existedBefore':old is not None,'beforeSHA256':sha(old) if old is not None else None}
            if old is not None:
                target=backup/(str(number)+'-'+path.name);target.write_bytes(old)
                if target.read_bytes()!=old:raise ValueError('exact_backup_readback_failed')
                item['backupPath']=str(target);item['backupSHA256']=sha(old)
            else:item['backupPath']=None
            entries.append(item)
        for path,old in before.items():
            if (path.read_bytes() if path.exists() else None)!=old:raise ValueError('concurrent_source_change_preserved')
        # New package first; hook last. Existing scheduled writer shares this lock.
        ordered=[p for p in paths if p!=LIVE/'shifts.py']+[LIVE/'shifts.py']
        for path in ordered:
            path.parent.mkdir(parents=True,exist_ok=True)
            temporary=backup/('install-'+str(ordered.index(path))+'.pending');temporary.write_bytes(paths[path]);temporary.replace(path)
            if path.read_bytes()!=paths[path]:raise ValueError('installed_byte_hash_mismatch')
        for item in entries:item['afterSHA256']=sha(paths[Path(item['path'])])
        task_after=task_hash()
        if task_after!=task_before:raise ValueError('task_definition_changed_externally_during_install')
        receipt={'at':dt.datetime.now(dt.timezone.utc).isoformat(),'installed':True,'underExistingWriterLock':True,
          'JOBLISTUnchanged':True,'taskDefinitionsChanged':False,'ClaudeRun':False,'credentialChanges':False,
          'existingTaskXMLBeforeSHA256':task_before,'existingTaskXMLAfterSHA256':task_after,
          'wholeJobMatches':0,'retirements':0,'entries':entries,'backupDirectory':str(backup)}
        (backup/'receipt.json').write_text(json.dumps(receipt,indent=2),encoding='utf-8')
        (HERE/'evidence/deployment.json').write_text(json.dumps(receipt,indent=2),encoding='utf-8')
        print(json.dumps({'installed':True,'files':len(entries),'backupDirectory':str(backup),'wholeJobMatches':0,'retirements':0}))

if __name__=='__main__':deploy()
