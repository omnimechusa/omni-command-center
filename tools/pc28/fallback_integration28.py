"""Existing shifts task integration. No trigger, auth, send or standalone runner."""
from datetime import datetime
from pathlib import Path
import fallback_gates28 as gates

def receipts(journal,date):
    result={}
    def consider(event):
        if not isinstance(event,dict) or event.get('status')!='done':return
        bound=event.get('gateInput28')
        if not isinstance(bound,dict) or bound.get('writer')!='central-start-capture28' or bound.get('date')!=date:return
        if not isinstance(bound.get('jobKey'),str) or '--' not in bound['jobKey']:return
        if not all(isinstance(bound.get(k),str) and len(bound[k])==64 for k in ['inputFingerprint','sourceFingerprint','rulesSHA256']):return
        result[bound['jobKey']]={**bound,'status':'done','at':event.get('at')}
    if isinstance(journal,list):
        for event in journal:consider(event)
        return result
    for event in journal.get('events',[]):consider(event)
    day_state=journal.get('days',{}).get(date,{})
    if isinstance(day_state,list):
        for event in day_state:consider(event)
        return result
    for shift,state in day_state.items():
        if not isinstance(state,dict):continue
        for name,event in state.get('jobs',{}).items():
            if not isinstance(event,dict) or event.get('status')!='done':continue
            bound=event.get('gateInput28')
            if not isinstance(bound,dict) or bound.get('writer')!='central-start-capture28':continue
            if bound.get('date')!=date or bound.get('jobKey')!=shift+'--'+name:continue
            # An old plain DONE stamp never becomes a fingerprint receipt.
            if not all(isinstance(bound.get(k),str) and len(bound[k])==64 for k in ['inputFingerprint','sourceFingerprint','rulesSHA256']):continue
            result[bound['jobKey']]={**bound,'status':'done','at':event.get('at')}
    return result

def prepare(config,root,reference,journal):
    reference=reference.astimezone(gates.PT)
    return gates.prepare_publication(config,root,reference,receipts(journal,reference.date().isoformat()))

def bind_start(prior,job_name,shift,config,gate_dir,now,read):
    """Capture only a fresh, complete published gate at an actual new START.

    Existing START/DONE stamps are never retroactively bound. A job which starts
    with incomplete coverage is still run, but cannot earn an unchanged skip.
    """
    if prior.get('status'):return prior
    key=shift+'--'+job_name
    row=next((j for j in config['jobs'] if j['job']==job_name and j['shift']==shift),None)
    if not row:return prior
    try:g=read(Path(gate_dir)/(row['gate']+'.json'))
    except (OSError,ValueError):return prior
    if not isinstance(g,dict) or not gates.fresh(g.get('checked_at'),now) or g.get('complete') is not True or g.get('blocked') is True or g.get('rulesSHA256')!=config['rulesSHA256']:
        return prior
    if g.get('job')!=job_name or g.get('shift')!=shift:return prior
    if not all(isinstance(g.get(k),str) and len(g[k])==64 for k in ['inputFingerprint','sourceFingerprint']):return prior
    return {**prior,'gateInput28':{'writer':'central-start-capture28','capturedAt':now.isoformat(),
       'date':now.astimezone(gates.PT).date().isoformat(),'jobKey':key,
       'inputFingerprint':g['inputFingerprint'],'sourceFingerprint':g['sourceFingerprint'],
       'rulesSHA256':g['rulesSHA256']}}
