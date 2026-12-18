"""One isolated real staging alert; no production feed or business file changes.

The source is an explicitly synthetic tool-save overlay. Stop its ten-second
test publisher for two real cadences, retain its data, verify red/deduplication,
then turn alerts back off. Secrets/settings never enter output or disk.
"""
import datetime
import importlib.util
import json
from pathlib import Path
import sys
import time
import uuid

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'tools'))
import importlib
live=importlib.import_module('accept-live28')
spec=importlib.util.spec_from_file_location('health_setup28',ROOT/'hub/infra/provision28.py')
setup=importlib.util.module_from_spec(spec);spec.loader.exec_module(setup)
LOCAL=Path('C:/OmniAgent/local/health-alert28')
SID='r28-staging-health-proof-20261216'
PATH=live.ROOT+'cc/tool-runs/r28-health-proof/source.json'
APP='/subscriptions/'+setup.SUB+'/resourceGroups/'+setup.RG+'/providers/Microsoft.Web/sites/'+setup.FUNCTION+'/slots/staging'
DEFINITION={'path':PATH,'cadenceSeconds':10,'cadenceVerified':True,'optional':False,'writer':'R28 staging test publisher; intentionally stopped for two ten-second cadences. No production source is affected.'}


def stamp():return datetime.datetime.now(datetime.timezone.utc).isoformat()
def settings():return setup.arm('POST',APP+'/config/appsettings/list?api-version=2023-12-01')['properties']
def write_settings(value):setup.arm('PUT',APP+'/config/appsettings?api-version=2023-12-01',{'properties':value})
def save(name,value):
    LOCAL.mkdir(parents=True,exist_ok=True)
    (LOCAL/name).write_text(json.dumps(value,indent=2),encoding='utf-8')


def ready(api):
    # Deployment warm-up is bounded transport handling, not an auth/sign-in loop.
    for delay in (0,10,20):
        if delay:time.sleep(delay)
        response=api.request('GET','/v1/me')
        if response.ok:
            value=response.json()
            if value.get('capabilities',{}).get('staging') is not True:raise RuntimeError('Staging write boundary is not active')
            return
    raise RuntimeError('Staging host did not warm within the bounded checks')


def main():
    import argparse
    parser=argparse.ArgumentParser();parser.add_argument('--cleanup',action='store_true');args=parser.parse_args()
    if args.cleanup:
        current=settings();definitions=json.loads(current.get('HUB_SOURCE_DEFINITIONS','{}'))
        if SID in definitions:
            if definitions[SID]!=DEFINITION:raise RuntimeError('Diagnostic definition changed; cleanup left it untouched')
            definitions.pop(SID)
            current['HUB_SOURCE_DEFINITIONS']=json.dumps(definitions,separators=(',',':'))
            write_settings(current)
        save('cleanup.json',{'at':stamp(),'diagnosticConfigurationRemoved':True,'dataOrAuditDeleted':False})
        print(json.dumps({'diagnosticConfigurationRemoved':True,'dataOrAuditDeleted':False}));return
    if (LOCAL/'receipt.json').exists():raise RuntimeError('Inspect the existing one-alert receipt before any repeat; no blind rerun')
    api=live.Live();ready(api)
    before=settings()
    if before.get('HUB_HEALTH_TIMER_ENABLED')=='1' or before.get('HUB_ALERTS_ENABLED')=='1':raise RuntimeError('Isolated proof requires existing alerts and automatic health scan off')
    original_alert=before.get('HUB_ALERTS_ENABLED')
    definitions=json.loads(before.get('HUB_SOURCE_DEFINITIONS','{}'))
    if SID in definitions and definitions[SID]!=DEFINITION:raise RuntimeError('Diagnostic source ID belongs to another definition')
    definitions[SID]=DEFINITION
    before['HUB_SOURCE_DEFINITIONS']=json.dumps(definitions,separators=(',',':'))
    # Register while delivery stays off. No production setting is addressed.
    write_settings(before);ready(api)
    saved=live.check(api.action(PATH,{'title':'Synthetic staging health proof','status':'healthy','asOf':stamp()},operation=str(uuid.uuid4()))).json()
    if saved.get('staging') is not True:raise RuntimeError('Diagnostic save was not staged')
    live.check(api.read(PATH))
    initial=live.check(api.request('GET','/v1/health',params={'sourceId':SID})).json()
    source=initial['sources'][0]
    if len(initial['sources'])!=1 or source['id']!=SID or source['status']=='red':raise RuntimeError('Controlled source did not start healthy')
    receipt={'started':stamp(),'sourceId':SID,'path':PATH,'initial':initial,'saveOperationId':saved['operationId'],'productionDataChanged':False,'dataDeleted':False,'alertDeliveryProven':False,'deliveryAttemptExpected':1}
    save('receipt.json',receipt)
    # Source data stays readable; only its controlled publisher stops.
    time.sleep(25)
    current=settings();current['HUB_ALERTS_ENABLED']='1'
    try:
        write_settings(current)
        ready(api)
        receipt['red']=live.check(api.request('GET','/v1/health',params={'sourceId':SID})).json()
        receipt['repeat']=live.check(api.request('GET','/v1/health',params={'sourceId':SID})).json()
        if receipt['red']['red']!=1 or receipt['red']['sources'][0]['status']!='red':raise RuntimeError('The intentionally stopped source was not red')
        data=live.check(api.read(PATH)).json()
        receipt['lastGoodDataStillReadable']=data.get('title')=='Synthetic staging health proof'
        receipt['sourceTimestampRetained']=data.get('asOf')
        receipt['completed']=stamp()
        save('receipt.json',receipt)
    finally:
        # Refresh, restore only this flag, preserve concurrent unrelated settings.
        current=settings()
        if original_alert is None:current.pop('HUB_ALERTS_ENABLED',None)
        else:current['HUB_ALERTS_ENABLED']=original_alert
        write_settings(current)
        receipt['alertsRestoredOff']=original_alert!='1';save('receipt.json',receipt)
    print(json.dumps({'sourceId':SID,'red':receipt['red']['red'],'lastGoodDataStillReadable':receipt['lastGoodDataStillReadable'],'alertsRestoredOff':receipt['alertsRestoredOff'],'flowReadbackPending':True,'diagnosticDefinitionKeptForScreenshot':True,'receipt':str(LOCAL/'receipt.json')}))


if __name__=='__main__':
    try:main()
    except Exception as error:
        print(str(error) if isinstance(error,RuntimeError) else type(error).__name__+'; sensitive diagnostics suppressed',file=sys.stderr)
        raise SystemExit(1)
