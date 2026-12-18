"""Merge actual enrolled PC source metadata into staging; never stores a key."""
import importlib.util
import argparse
import json
from pathlib import Path
import sys
from datetime import datetime, timezone

ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('heartbeat_setup28',ROOT/'hub/infra/provision28.py')
setup=importlib.util.module_from_spec(spec);spec.loader.exec_module(setup)
EVID=Path('C:/OmniAgent/runner/evidence28/heartbeat28')
APP='/subscriptions/'+setup.SUB+'/resourceGroups/'+setup.RG+'/providers/Microsoft.Web/sites/'+setup.FUNCTION+'/slots/staging'


def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--observer',action='store_true');parser.add_argument('--metadata',type=Path);args=parser.parse_args()
    metadata=args.metadata or (EVID/'observer' if args.observer else EVID)
    metadata=metadata.resolve()
    if not metadata.is_relative_to(EVID.resolve()):raise RuntimeError('Registration metadata must remain under reviewed heartbeat evidence')
    definitions=json.loads((metadata/('HUB_SOURCE_DEFINITIONS.merge.json' if args.observer else 'HUB_SOURCE_DEFINITIONS.json')).read_text('utf-8-sig'))
    machines=json.loads((metadata/'HUB_MACHINE_SOURCES.merge.json').read_text('utf-8-sig'))
    if set(machines)!={'DESKTOP-8GPDPU7'}:raise RuntimeError('Unexpected machine enrollment')
    machine=machines['DESKTOP-8GPDPU7']
    if machine.get('secretName')!='pc-heartbeat-key' or set(machine.get('sources',[]))!=set(definitions):raise RuntimeError('Source/key-reference binding differs from the reviewed actual snapshot')
    values=setup.arm('POST',APP+'/config/appsettings/list?api-version=2023-12-01')['properties']
    if values.get('HUB_WRITE_MODE','staging')!='staging' or values.get('HUB_ALERTS_ENABLED')=='1':raise RuntimeError('Registration requires isolated staging with alerts off')
    current_defs=json.loads(values.get('HUB_SOURCE_DEFINITIONS','{}'));current_machines=json.loads(values.get('HUB_MACHINE_SOURCES','{}'))
    prior=current_machines.get('DESKTOP-8GPDPU7',{})
    if prior and prior.get('secretName')!=machine['secretName']:raise RuntimeError('Existing machine uses another secret; no credential enrollment changed')
    new_ids=sorted(set(definitions)-set(current_defs))
    current_defs.update(definitions)
    current_machines['DESKTOP-8GPDPU7']={**prior,**machine,'sources':sorted(set(prior.get('sources',[]))|set(machine['sources']))}
    values.update(HUB_SOURCE_DEFINITIONS=json.dumps(current_defs,separators=(',',':')),HUB_MACHINE_SOURCES=json.dumps(current_machines,separators=(',',':')))
    setup.arm('PUT',APP+'/config/appsettings?api-version=2023-12-01',{'properties':values})
    receipt={'at':datetime.now(timezone.utc).isoformat(),'target':'staging','taskSources':len(definitions)-(1 if args.observer else 0),'totalSources':len(definitions),'observerSourceId':'pc-scheduler-observer-desktop-8gpdpu7' if args.observer else None,'addedSources':new_ids,'allOtherMachineDefinitionsPreserved':True,'keyValueReadOrPersisted':False,'cadenceVerified':sum(d.get('cadenceVerified') is True for d in definitions.values()),'cadenceUnknownOrCalendar':sum(d.get('cadenceVerified') is not True for d in definitions.values()),'taskDefinitionsChanged':False,'alertsEnabled':False}
    (metadata/'cloud-registration.json').write_text(json.dumps(receipt,indent=2),encoding='utf-8')
    print(json.dumps(receipt))


if __name__=='__main__':
    try:main()
    except Exception as error:
        print(str(error) if isinstance(error,RuntimeError) else type(error).__name__+'; sensitive diagnostics suppressed',file=sys.stderr)
        raise SystemExit(1)
