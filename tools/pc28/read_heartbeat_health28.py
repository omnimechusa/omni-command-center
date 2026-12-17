"""Read back registered stage task health after main's manual sender.

Run only after main confirms alerts OFF. Existing normal TCM login, no token log,
settings mutation, heartbeat POST, hook activation or business-data request.
"""
import argparse,datetime,importlib,json,pathlib,sys
ROOT=pathlib.Path(__file__).resolve().parents[2];sys.path.insert(0,str(ROOT/'tools'))

def when(value):
    if not value:return None
    return datetime.datetime.fromisoformat(value.replace('Z','+00:00')).timestamp()

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--label',choices=['manual','recurring'],default='manual');args=parser.parse_args()
    out=pathlib.Path('C:/OmniAgent/runner/evidence28/heartbeat28')
    definitions=json.loads((out/'HUB_SOURCE_DEFINITIONS.json').read_text(encoding='utf-8'))
    mapping={r['sourceId']:r for r in json.loads((out/'source-map.json').read_text(encoding='utf-8'))}
    local=json.loads((out.parent.parent/'heartbeat-state28.json').read_text(encoding='utf-8'))
    manual=json.loads((out.parent.parent/'heartbeat-last28.json').read_text(encoding='utf-8'))
    live=importlib.import_module('accept-live28');api=live.Live()
    me=live.check(api.request('GET','/v1/me')).json()
    if me.get('capabilities',{}).get('staging') is not True:raise RuntimeError('Not staging; no Health request made')
    result=live.check(api.request('GET','/v1/health')).json();rows={r['id']:r for r in result['sources']};issues=[];selected=[]
    for source in definitions:
        row=rows.get(source)
        if row is None:issues.append({'id':source,'reason':'registered task missing from actual Health'});continue
        selected.append(row);expected=mapping[source];task=row.get('sourceTask') or {};cached=local.get(source,{})
        if task.get('taskName')!=expected['taskPath']+expected['taskName']:issues.append({'id':source,'reason':'sourceTask name differs'})
        if not isinstance(task.get('result'),int) or task.get('state') not in ['Ready','Running','Disabled','Queued','Unknown']:issues.append({'id':source,'reason':'missing/invalid real task result/state'})
        if row.get('rows') is not None:issues.append({'id':source,'reason':'unknown task row count was not null'})
        if row.get('cadenceSeconds')!=definitions[source]['cadenceSeconds']:issues.append({'id':source,'reason':'registered cadence differs'})
        if when(row.get('lastHeartbeat'))!=when(cached.get('observedAt')):issues.append({'id':source,'reason':'heartbeat differs from manual observedAt'})
        if when(row.get('writerLastGood'))!=when(cached.get('lastWriterGood')):issues.append({'id':source,'reason':'server writerLastGood differs from locally observed task provenance; inspect preserved prior history'})
    cfg=json.loads((out.parent.parent/'heartbeat28-config.stage.json').read_text(encoding='utf-8'))
    evidence={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'readOnly':True,'target':'staging','alertsOffConfirmedBy':'main before this probe','trigger':args.label,'collectorResult':manual,'expected':len(definitions),'found':len(selected),'issues':issues,'sources':selected,'globalHealthRedCount':result['red'],'note':'Running/process heartbeat is not business-feed freshness; no LastGood inferred from the readback.','hookEnabled':cfg.get('hookEnabled') is True,'hookActivatedByProbe':False,'heartbeatSentByProbe':False,'settingsChanged':False}
    path=out/('health-readback.private.json' if args.label=='manual' else 'health-readback-recurring.private.json');path.write_text(json.dumps(evidence,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'evidence':str(path),'expected':len(definitions),'found':len(selected),'issues':issues,'collectorSent':manual['sent'],'collectorFailed':manual['failed'],'collectorAt':manual['at'],'hookActivatedByProbe':False}))

if __name__=='__main__':
    try:main()
    except Exception as error:print(type(error).__name__+': read-only heartbeat verification unavailable; token/response diagnostics suppressed',file=sys.stderr);raise SystemExit(1)
