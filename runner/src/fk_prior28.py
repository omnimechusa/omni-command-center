"""Bounded source-only canonical prior selector. No file mutation or publisher."""
import json
from pathlib import Path
from policy import Blocked
from fk_mailcoverage28 import context_only_fact


def select_mail_priors(items,catalog,work,invoke,*,timeout=120):
    numbers=[r['unit'] for r in items];known={r['path']:r for r in catalog}
    if len(set(numbers))!=len(numbers) or not numbers or len(numbers)>13:raise Blocked('FK_prior_selector_unit_inventory')
    if any(not p.startswith(('Jobs/','Company/')) or '..' in p.split('/') or '\\' in p for p in known):raise Blocked('FK_prior_catalog_path_invalid')
    schema={'type':'object','additionalProperties':False,'required':['complete','units'],'properties':{
      'complete':{'type':'boolean'},'units':{'type':'array','minItems':len(numbers),'maxItems':len(numbers),'items':{
       'type':'object','additionalProperties':False,'required':['unit','disposition','priorPaths','sourceEvidence'],
       'properties':{'unit':{'type':'integer','enum':numbers},'disposition':{'type':'string','enum':['field_update','office_identity_only','scope_unresolved']},
        'priorPaths':{'type':'array','items':{'type':'string','enum':list(known)}},
        'sourceEvidence':{'type':'array','items':{'type':'object','additionalProperties':False,'required':['sourceId','firstLine','lastLine'],
         'properties':{'sourceId':{'type':'string'},'firstLine':{'type':'integer'},'lastLine':{'type':'integer'}}}}}}}}}
    payload=[]
    for row in items:
        payload.append({'unit':row['unit'],'facts':row['facts'],'sources':[{'id':s['id'],'subject':s.get('subject',''),
         'lines':[{'n':i+1,'text':line} for i,line in enumerate(s['text'].splitlines(keepends=True))]} for s in row['item']['sources']]})
    prompt=('No tools. Select ACTUAL existing canonical Field Knowledge prior files relevant to each complete supplied mail source. '
      'This is a read-only source-scope/prior selection, not a write or acceptance. Return every requested unit exactly once. '
      'No Claude answer/postimage is supplied. Never invent a job ID, guide filename, source fact or award. '
      'A metadata-only unawarded Bid delivered notification containing only project/trade identity may be office_identity_only. '
      'Technical dimensions, quantities, diagnosis, site access, permits, field logistics, equipment removal, responsibilities and holds are field facts, not automatically office administration. '
      'For genuine field facts select relevant actual job digests or general company field guides, using source names/context and the canonical catalog. '
      'This does not assert the prior already covers the fact: actual full prior bytes will be read before composition/audit. '
      'If the source cannot be grounded to an allowed useful prior, return scope_unresolved, never a guessed target. '
      'Cite exact source line bounds supporting the decision.\n'+json.dumps({'units':payload,'canonicalCatalog':catalog},ensure_ascii=False))
    runtime,value=invoke(prompt,'gpt-5.6-luna',Path(work),timeout=timeout,schema=schema)
    if runtime.get('exitCode') or runtime.get('timedOut') or runtime.get('toolEvents') or not isinstance(value,dict) or value.get('complete') is not True:raise Blocked('FK_prior_selector_runtime_or_scope_incomplete')
    results=value.get('units',[])
    if len(results)!=len(numbers) or len({r.get('unit') for r in results})!=len(numbers) or {r.get('unit') for r in results}!=set(numbers):raise Blocked('FK_prior_selector_incomplete_inventory')
    indexed={r['unit']:r for r in items};verified=[]
    for decision in results:
        row=indexed[decision['unit']];paths=decision.get('priorPaths',[])
        if len(set(paths))!=len(paths) or not set(paths)<=set(known):raise Blocked('FK_prior_selector_noncanonical_path')
        if decision['disposition']=='field_update' and not paths:raise Blocked('FK_prior_selector_missing_field_prior')
        sources={s['id']:s for s in row['item']['sources']};evidence=decision.get('sourceEvidence',[])
        if not evidence:raise Blocked('FK_prior_selector_evidence_missing')
        exact=[]
        for cite in evidence:
            source=sources.get(cite['sourceId']);a,b=cite['firstLine'],cite['lastLine']
            if source is None or type(a) is not int or type(b) is not int:raise Blocked('FK_prior_selector_evidence_invalid')
            lines=source['text'].splitlines(keepends=True)
            if not 1<=a<=b<=len(lines):raise Blocked('FK_prior_selector_evidence_invalid')
            exact.append({**cite,'quote':''.join(lines[a-1:b])})
        if decision['disposition']=='office_identity_only':
            contexts=[{'sourceId':s['id'],'subject':s.get('subject',''),'text':s['text']} for s in sources.values()]
            if not all(context_only_fact(f,contexts) for f in row['facts']):raise Blocked('FK_prior_selector_cannot_waive_technical_fact')
        verified.append({**decision,'sourceEvidence':exact,'actualPriorBytesNotYetRead':True,'unitAccepted':False})
    return {'runtime':runtime,'decisions':verified,'whole103Qualified':False}
