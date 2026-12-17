"""Fixed owner/staging QBO shadow probe; never changes business data or PC auth.

The only external accounting mutation is normal OAuth refresh-token rotation,
persisted by the deployed worker only in the new Key Vault. Accounting is GET-only.
"""
import datetime as dt
import importlib.util
import json
from pathlib import Path
import subprocess
import uuid

ROOT = Path(__file__).resolve().parents[1]
EVIDENCE = Path('C:/OmniAgent/local/qbo-shadow28')


def module(name, path):
    spec = importlib.util.spec_from_file_location(name, path)
    value = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(value)
    return value


def pc_snapshot():
    script = r"""$ErrorActionPreference='Stop';$names=@('Omni QBO live','Omni AR Latest','OmniAgent P&L by class');$rows=@(foreach($n in $names){$t=Get-ScheduledTask -TaskPath '\' -TaskName $n;$i=Get-ScheduledTaskInfo -TaskPath '\' -TaskName $n;[pscustomobject]@{task=$n;state=[string]$t.State;last=$i.LastRunTime.ToString('o');result=$i.LastTaskResult;next=$i.NextRunTime.ToString('o')}});$running=@(Get-CimInstance Win32_Process|Where-Object {$_.Name -match '^python(w)?\.exe$' -and $_.CommandLine -match '(?:qbolive|plclass|ar_latest|ar-latest)\.py\b'}|ForEach-Object {$_.ProcessId});[pscustomobject]@{tasks=$rows;producerProcessIds=$running}|ConvertTo-Json -Depth 4"""
    result = subprocess.run(['powershell', '-NoProfile', '-NonInteractive', '-Command', script], capture_output=True, text=True, timeout=45)
    if result.returncode:
        raise RuntimeError('Actual PC Scheduler/process preflight failed')
    value = json.loads(result.stdout)
    now = dt.datetime.now(dt.timezone.utc)
    if value['producerProcessIds'] or any(row['state'] != 'Ready' or row['result'] != 0 for row in value['tasks']):
        raise RuntimeError('A PC accounting writer is not idle/successful; no refresh attempted')
    if any(dt.datetime.fromisoformat(row['next']) < now + dt.timedelta(minutes=30) for row in value['tasks']):
        raise RuntimeError('A PC accounting trigger is too near for a bounded shadow window')
    return value


def main():
    EVIDENCE.mkdir(exist_ok=True)
    before = pc_snapshot()
    setup = module('qbo_setup28', ROOT/'hub/infra/provision28.py')
    accept = module('qbo_accept28', ROOT/'tools/accept-live28.py')
    api = accept.Live()
    me = accept.check(api.request('GET', '/v1/me')).json()
    if not me.get('capabilities', {}).get('staging') or 'qbo-finance' not in me['capabilities'].get('manualJobs', []):
        raise RuntimeError('Deployed owner/staging fixed-job admission is not ready')
    app = '/subscriptions/'+setup.SUB+'/resourceGroups/'+setup.RG+'/providers/Microsoft.Web/sites/'+setup.FUNCTION+'/slots/staging'
    settings = setup.arm('POST', app+'/config/appsettings/list?api-version=2023-12-01')['properties']
    if settings.get('HUB_WRITE_MODE') != 'staging' or settings.get('HUB_ALERTS_ENABLED') == '1':
        raise RuntimeError('This helper requires isolated staging and alerts off')
    now = dt.datetime.now(dt.timezone.utc)
    attempt = EVIDENCE/('attempt-'+now.strftime('%Y%m%dT%H%M%SZ')+'-'+uuid.uuid4().hex[:6])
    attempt.mkdir()
    approval = {'approvedAt': now.isoformat(), 'until': (now+dt.timedelta(minutes=20)).isoformat(), 'pcSnapshot': before, 'accountingMethods': ['GET'], 'pcTasksChanged': False, 'productionWrites': False}
    (attempt/'idle-window-approval.json').write_text(json.dumps(approval, indent=2), encoding='utf-8')
    (EVIDENCE/'latest-attempt.json').write_text(json.dumps({'path': str(attempt)}, indent=2), encoding='utf-8')
    definitions = json.loads(settings.get('HUB_SOURCE_DEFINITIONS', '{}'))
    definitions.setdefault('qbo-finance', {'path': None, 'cadenceSeconds': None, 'cadenceVerified': False, 'writer': 'Hub fixed QBO manual shadow comparison; production writer remains on the PC', 'optional': False})
    settings.update(HUB_SOURCE_DEFINITIONS=json.dumps(definitions, separators=(',', ':')), HUB_SERVICE_INDEX_SHADOW_PROOF_APPROVED='1', HUB_QBO_PC_OVERLAP_APPROVED='1', HUB_QBO_PC_IDLE_APPROVED_AT=approval['approvedAt'], HUB_QBO_PC_IDLE_UNTIL=approval['until'])
    setup.arm('PUT', app+'/config/appsettings?api-version=2023-12-01', {'properties': settings})
    # Recreate the HTTP client after the coordinated config restart; no auth
    # material is written by this helper and every operation has a unique ID.
    result = {'approval': approval, 'runs': []}
    try:
        for number in (1, 2):
            snapshot = pc_snapshot()
            operation = 'qbo28-'+now.strftime('%Y%m%dT%H%M%SZ')+'-'+str(number)+'-'+uuid.uuid4().hex[:8]
            result['inFlightOperationId'] = operation
            (attempt/'actual-runs.private.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
            response = api.session.post(api.base+'/v1/actions/job-run', json={'job': 'qbo-finance', 'operationId': operation}, timeout=(10, 210))
            try:
                payload = response.json()
            except ValueError:
                payload = {'error': {'code': 'non_json_response'}}
            record = {'number': number, 'operationId': operation, 'http': response.status_code, 'before': snapshot, 'result': payload, 'after': pc_snapshot()}
            result['runs'].append(record)
            result.pop('inFlightOperationId', None)
            (attempt/'actual-runs.private.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
            (EVIDENCE/'actual-runs.private.json').write_text(json.dumps(result, indent=2), encoding='utf-8')
            print(json.dumps({'run': number, 'operationId': operation, 'http': response.status_code, 'published': payload.get('published'), 'comparisons': [{key: row.get(key) for key in ['exactMatch', 'businessFieldsMatch', 'businessFieldDifferenceCount', 'referenceStableDuringRun']} for row in payload.get('comparisons', [])], 'errorCode': payload.get('error', {}).get('code')}), flush=True)
            if response.status_code != 200:
                raise RuntimeError('Shadow run failed; preserve this operation and repair its actual root before another run')
            comparisons = payload.get('comparisons', [])
            if len(comparisons) != 5 or any(not row.get('businessFieldsMatch') or not row.get('referenceStableDuringRun') for row in comparisons):
                raise RuntimeError('Actual five-file parity did not pass; inspect the full private diff before another run')
    finally:
        # Close only this bounded invocation gate; all other settings and all
        # source registrations, timers and rollout controls are retained.
        current = setup.arm('POST', app+'/config/appsettings/list?api-version=2023-12-01')['properties']
        current['HUB_QBO_PC_OVERLAP_APPROVED'] = '0'
        current['HUB_QBO_PC_IDLE_UNTIL'] = approval['approvedAt']
        setup.arm('PUT', app+'/config/appsettings?api-version=2023-12-01', {'properties': current})


if __name__ == '__main__':
    main()
