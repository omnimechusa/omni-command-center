"""Authorized central metadata prelude only; no task/fire/login/feed execution."""
from datetime import datetime,timezone
import hashlib
import json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).parent.resolve()
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
RULES=CO/'gate/procedures/shift-rules.txt'
MIRROR=CO/'claude/MIRROR-LOG-row-R28-TRIGGER-HISTORY.md'
MARKER='R28 NATIVE TRIGGER HISTORY SOURCE PRELUDE V1'
PRELUDE='''R28 NATIVE TRIGGER HISTORY SOURCE PRELUDE V1 - once at START of each existing native Morning, Midday and Evening shift, BEFORE business work, job claims or per-job skips/delegation.
This is the small central 3b source-intake exception: native trigger metadata has no available normal PC API. It is NOT a new Claude job, extra run, model judgment, task-definition change or permission to execute/change a trigger. Run it even when later gates skip or delegate all listed jobs; do not repeat it for each job.
1. Use the existing native list_triggers tool for ONE logical enumeration of ENABLED tasks, following EVERY continuation page until exhausted. Request/read metadata only. Do not fetch task configuration/prompts, credentials, headers or secret values. Do not try a PC routine bearer, claude.ai task endpoints, a paid API key, password, new login or new credential. No trigger fire/enable/disable/edit.
2. Normalize ONLY actual returned metadata into gate/trigger-history.json in Claude outputs, using the existing SharePoint connector and normal file-write method. Shape: {"schemaVersion":1,"generatedAt":"<actual collection/write time in UTC ISO 8601 ending Z>","complete":true,"tasks":[{"id":"<actual id>","name":"<actual name>","enabled":true,"last_run":{"status":null,"fired_at":null,"finished_at":null,"failure_reason":null}}],"observations":[]}. Populate last_run fields ONLY from native returned metadata. Preserve real status/failure values; normalize actual timezone-aware timestamps to UTC. Unknown, unavailable or never-returned values stay null; never infer a start, finish, duration, failure, success or run from a file mtime, schedule, PC task result or current time. No configuration, prompts, model inputs, auth data, tokens or secrets belong in this feed.
3. complete=true is permitted ONLY when ALL pages of the enabled-task enumeration succeeded and every returned enabled task is included. Do not cap the current tasks list, silently truncate it or turn a partial page into complete coverage. On a page/tool/normalization failure, publish complete=false with only actually collected task metadata; preserve prior observations and record the actual collection blocker in the existing shift journal. If publication itself fails, report that failure; do not claim a fresh feed or rewrite a previous generatedAt as success.
4. Preserve valid bounded prior observations if the feed already exists. Keep only prior normalized task id, observedAt and last_run metadata; strip any other/private fields. Retain at most the latest 7 distinct real last_run observations per task, at most 256 observations total, within the preceding 14 days. Deduplicate exact task/run/status/timestamp observations. Preserve their real observedAt timestamps; never synthesize old history, invent earlier runs or copy configuration/prompts. A prior feed snapshot may become an observation only with its actual recorded generatedAt, not a guessed time. These limits apply to historical observations ONLY, never to the current all-page tasks collection.
5. Read back/verify the saved file's schemaVersion, actual generatedAt, completeness, task count and hash via a small metadata check; do not reread a large file into context. PC trigger_audit28 owns ALL duration/dead-run/history math and findings. The PC To Do 05:45 slot requires this source to be complete and no more than 30 minutes old; the native Morning 05:30 shift supplies it first. Missing, future-dated, incomplete or stale input blocks the PC audit and follows the existing original-occurrence handoff; it is never evidence of a clean audit. Midday/Evening refresh the same feed at their existing starts. Preserve all other source, safety, journal, quiet and JOB LIST rules below.
Deployment is not collection proof. The first actual metadata write/readback remains pending the existing 2026-12-17 05:30 PT native Morning shift; do not claim tonight's deployment tested native list_triggers or produced a real trigger-history feed.

'''

def amend(raw):
    if MARKER.encode() in raw:raise ValueError('Prelude already present; do not duplicate or overwrite')
    anchor=b'GATE AND JOURNAL - read before any job.'
    if raw.count(anchor)!=1:raise ValueError('Central rule anchor changed; preserve source and re-review')
    newline='\r\n' if b'\r\n' in raw else '\n'
    addition=PRELUDE.replace('\n',newline).encode('utf-8')
    result=raw.replace(anchor,addition+anchor,1)
    if result[result.index(b'==== JOB LIST'):]!=raw[raw.index(b'==== JOB LIST'):]:raise ValueError('JOB LIST changed')
    if result.replace(addition,b'',1)!=raw:raise ValueError('Unexpected change outside prelude')
    return result

def main():
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--install',action='store_true');args=p.parse_args()
    old=RULES.read_bytes();new=amend(old);date=datetime.now().astimezone().date().isoformat()
    row=('| '+date+' | R28 central 3b / native trigger metadata source | Existing Morning/Midday/Evening shift START now performs one all-page enabled list_triggers metadata read and writes schemaVersion 1 gate/trigger-history.json. PC owns audit math; freshness <=30 minutes. No new job/run/definition/login/credential; all JOB LIST and individual procedures retained. First actual write/readback pending 2026-12-17 05:30 PT, not proven by deployment. | gate/procedures/shift-rules.txt; gate/trigger-history.json (future source, not created by installer) |\n').encode()
    e=HERE/'evidence-fallback28';e.mkdir(exist_ok=True);(e/'shift-rules.trigger-prelude.candidate.txt').write_bytes(new)
    receipt={'mode':'installed' if args.install else 'prepared','marker':MARKER,
       'rulesBeforeSHA256':hashlib.sha256(old).hexdigest(),'rulesAfterSHA256':hashlib.sha256(new).hexdigest(),
       'jobListUnchanged':True,'otherRuleBytesUnchanged':True,'individualProceduresChanged':False,
       'newTaskOrClaudeRun':False,'taskDefinitionsChanged':False,'credentialChanges':False,
       'nativeMetadataReadPerformed':False,'triggerFeedWritten':False,'firstActualWrite':'PENDING 2026-12-17 05:30 PT',
       'mirrorLogRow':str(MIRROR),'feedSchemaVersion':1,'maxFreshnessSeconds':1800}
    if args.install:
        sys.path.insert(0,'C:/OmniAgent/shifts');from runtime21 import lock
        with lock(Path('C:/OmniAgent/shifts')):
            if RULES.read_bytes()!=old:raise ValueError('Concurrent rules edit; install refused')
            if MIRROR.exists():raise ValueError('Existing mirror row preserved; inspect before changing it')
            backup=Path('C:/OmniAgent/round28-backups')/('trigger-prelude28-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True,exist_ok=False)
            original=backup/'shift-rules.txt';original.write_bytes(old)
            if original.read_bytes()!=old:raise ValueError('Exact backup failed')
            receipt['backup']={'path':str(original),'sha256':hashlib.sha256(old).hexdigest()}
            temp=RULES.with_name(RULES.name+'.trigger-prelude28.pending');temp.write_bytes(new);temp.replace(RULES)
            MIRROR.write_bytes(row)
            if RULES.read_bytes()!=new or MIRROR.read_bytes()!=row:raise ValueError('Installed readback mismatch')
            receipt['readbackVerified']=True;receipt['mirrorRowSHA256']=hashlib.sha256(row).hexdigest()
            (backup/'receipt.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    (e/'trigger-prelude-installation.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    print(json.dumps(receipt))

if __name__=='__main__':main()
