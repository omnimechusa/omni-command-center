"""Enroll the independent broker and actual changed task deadlines on staging.

No key values, task changes, job launches or business writes. The retired
staging diagnostic's persisted health/audit evidence is retained.
"""
import argparse
from datetime import datetime, timezone
import hashlib
import importlib.util
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
RUNNER = Path('C:/OmniAgent/runner')
EVIDENCE = RUNNER/'evidence28/heartbeat28/broker'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--apply', action='store_true')
    if not parser.parse_args().apply:
        print('Use --apply after the read-only browser harness is quiescent.')
        return
    handoff = json.loads((EVIDENCE/'handoff.json').read_text('utf-8-sig'))
    collector = RUNNER/'heartbeat28.py'
    before = collector.read_bytes()
    patched = (EVIDENCE/'heartbeat28.py.prepared').read_bytes()
    if sha(before) not in {handoff['collectorBeforeSHA256'], handoff['collectorPreparedSHA256']}:
        raise RuntimeError('Collector changed after reviewed preparation; refuse overwrite')
    if sha(patched) != handoff['collectorPreparedSHA256']:
        raise RuntimeError('Prepared collector digest differs')
    compile(patched.decode('utf-8-sig'), 'heartbeat28.py.prepared', 'exec')
    config_path = RUNNER/'heartbeat28-config.stage.json'
    config_before = config_path.read_bytes()
    config = json.loads(config_before.decode('utf-8-sig'))
    sid = handoff['sourceId']
    if config['machine'] != 'DESKTOP-8GPDPU7' or config['secretName'] != 'pc-heartbeat-key':
        raise RuntimeError('Unexpected existing machine enrollment')
    spec = importlib.util.spec_from_file_location('setup28', ROOT/'hub/infra/provision28.py')
    setup = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(setup)
    app = '/subscriptions/'+setup.SUB+'/resourceGroups/'+setup.RG+'/providers/Microsoft.Web/sites/'+setup.FUNCTION+'/slots/staging'
    values = setup.arm('POST', app+'/config/appsettings/list?api-version=2023-12-01')['properties']
    if values.get('HUB_WRITE_MODE') != 'staging' or values.get('HUB_ALERTS_ENABLED') == '1':
        raise RuntimeError('Registration requires isolated staging with alerts off')
    definitions = json.loads(values.get('HUB_SOURCE_DEFINITIONS', '{}'))
    machines = json.loads(values.get('HUB_MACHINE_SOURCES', '{}'))
    machine = machines['DESKTOP-8GPDPU7']
    if machine['secretName'] != config['secretName']:
        raise RuntimeError('Server machine key reference differs')
    task_script = "Get-ScheduledTask | Where-Object {$_.TaskName -like 'Omni Codex *'} | ForEach-Object {[pscustomobject]@{name=$_.TaskName;limit=$_.Settings.ExecutionTimeLimit}} | ConvertTo-Json -Compress"
    task_read = subprocess.run(['powershell', '-NoProfile', '-Command', task_script], capture_output=True, text=True, timeout=30)
    if task_read.returncode:
        raise RuntimeError('Actual task deadline inventory unavailable')
    tasks = json.loads(task_read.stdout)
    spec = importlib.util.spec_from_file_location('heartbeat28', collector)
    heartbeat = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(heartbeat)
    deadlines = {}
    for task in tasks:
        source_id = heartbeat.source_id({'folder': '\\', 'name': task['name']})
        if source_id not in definitions:
            raise RuntimeError('Actual task has no existing source registration')
        seconds = heartbeat.seconds(task['limit'])
        if not seconds or seconds > 8*3600:
            raise RuntimeError('Actual task deadline is unbounded or unexpected')
        definitions[source_id]['executionDeadlineSeconds'] = int(seconds)
        deadlines[source_id] = int(seconds)
    definitions[sid] = handoff['sourceDefinition']
    machine['sources'] = sorted(set(machine['sources']) | {sid})
    diagnostic = 'r28-staging-health-proof-20261216'
    # This was our temporary test registration, not a feed or stored record.
    retired = definitions.pop(diagnostic, None)
    for entry in machines.values():
        entry['sources'] = [source for source in entry.get('sources', []) if source != diagnostic]
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    backup = Path('C:/OmniAgent/local/heartbeat-broker28')/stamp
    backup.mkdir(parents=True, exist_ok=False)
    (backup/'heartbeat28.py.before').write_bytes(before)
    (backup/'heartbeat-config.before.json').write_bytes(config_before)
    values['HUB_SOURCE_DEFINITIONS'] = json.dumps(definitions, separators=(',', ':'))
    values['HUB_MACHINE_SOURCES'] = json.dumps(machines, separators=(',', ':'))
    setup.arm('PUT', app+'/config/appsettings?api-version=2023-12-01', {'properties': values})
    actual = setup.arm('POST', app+'/config/appsettings/list?api-version=2023-12-01')['properties']
    if actual['HUB_SOURCE_DEFINITIONS'] != values['HUB_SOURCE_DEFINITIONS'] or actual['HUB_MACHINE_SOURCES'] != values['HUB_MACHINE_SOURCES']:
        raise RuntimeError('Server registration readback differs; local collector unchanged')
    collector.write_bytes(patched)
    config['sources'] = sorted(set(config['sources']) | {sid})
    config_path.write_text(json.dumps(config, indent=2)+'\n', encoding='utf-8')
    if sha(collector.read_bytes()) != handoff['collectorPreparedSHA256']:
        raise RuntimeError('Installed collector readback differs')
    result = {'at': datetime.now(timezone.utc).isoformat(), 'sourceId': sid,
              'registered': True, 'collectorSHA256': sha(patched),
              'actualTaskDeadlines': deadlines, 'diagnosticRegistrationRetired': retired is not None,
              'storedDiagnosticRecordsDeleted': False, 'keyValueRead': False,
              'taskDefinitionsChanged': False, 'productionFlagsChanged': False,
              'backup': str(backup), 'naturalDeliveryVerified': False}
    (backup/'receipt.json').write_text(json.dumps(result, indent=2)+'\n')
    Path('C:/OmniAgent/local/broker-health-registration28.json').write_text(json.dumps(result, indent=2)+'\n')
    print(json.dumps(result))


if __name__ == '__main__':
    main()
