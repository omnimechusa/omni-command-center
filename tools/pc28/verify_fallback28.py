"""Verify two repo candidates against unchanged actual PC planning functions.

Code-only differential proof: supplied same candidate gate snapshots, not two live
PC executions, source completeness proof, publication proof or quota savings.
"""
from datetime import datetime
import hashlib
import json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
import fallback_gates28 as g
from test_fallback_gates28 import legacy_plan,original_planner_bytes
import ast

def differences(a,b,path='$'):
    if type(a)!=type(b):return [path]
    if isinstance(a,dict):
        result=[]
        for k in sorted(a.keys()|b.keys()):
            result.extend([path+'.'+k] if k not in a or k not in b else differences(a[k],b[k],path+'.'+k))
        return result
    if isinstance(a,list):
        result=[path+'.length'] if len(a)!=len(b) else []
        for i,(x,y) in enumerate(zip(a,b)):result.extend(differences(x,y,f'{path}[{i}]'))
        return result
    return [] if a==b else [path]

def main():
    folder=Path(__file__).parent/'evidence-fallback28'
    text=(g.SOURCE_ROOT/'gate/procedures/shift-rules.txt').read_text(encoding='utf-8-sig')
    config=g.parse_rules(text,json.loads(Path('C:/OmniAgent/shifts/shifts-config.json').read_text()))
    results=[];runs=[]
    for n in [1,2]:
        p=folder/f'candidate-run{n}.json';run=json.loads(p.read_text());runs.append(run)
        if run['rulesSHA256']!=config['rulesSHA256']:raise ValueError('Rule source changed; rerun both candidates')
        checked=datetime.fromisoformat(run['checked_at'])
        comparisons=[]
        for date,candidate in run['dayplans'].items():
            at=datetime.combine(datetime.fromisoformat(date).date(),checked.astimezone(g.PT).timetz())
            gate_values=run['gates'] if not candidate['provisional'] else {
                g.key(j):g.evaluate(j,[],None,checked,config['rulesSHA256'],provisional=True) for j in config['jobs']}
            reference=legacy_plan(config,at,gate_values)
            reference.update(checked_at=checked.isoformat(),provisional=candidate['provisional'])
            paths=differences(candidate,reference)
            comparisons.append({'date':date,'allFieldDifferencePaths':paths,'exactValueMatch':not paths,
                                'jobs':len(candidate['jobs']),'originalOrderPreserved':not paths})
        results.append({'run':n,'candidateSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),
                        'comparisons':comparisons})
    raw=differences(runs[0],runs[1])
    # These are only observation clocks. Every raw path is retained in evidence.
    clock_paths=[p for p in raw if p.endswith('.checked_at') or p.endswith('.source_checked_at')]
    content=[p for p in raw if p not in clock_paths]
    coverage=[]
    for j in config['jobs']:
        coverage.append({'jobKey':g.key(j),'dayRule':j['dayRule'],'procedure':j['procedure'],
                         'days':{date:g.applicable(j,datetime.fromisoformat(date))
                                 for date in ['2026-12-16','2026-12-17','2026-12-23']}})
    old_namespace={}
    # Original rules module contains only imports/constants/pure functions.
    old_source=Path('C:/OmniAgent/shifts/shift_rules26.py').read_text()
    exec(compile(old_source,'actual-PC-rule-parser','exec'),old_namespace)
    old_config=old_namespace['parse'](text,json.loads(Path('C:/OmniAgent/shifts/shifts-config.json').read_text()))
    old_keys={g.key(j) for j in old_config['jobs']}
    omissions=[g.key(j) for j in config['jobs'] if g.key(j) not in old_keys]
    result={'mode':'code-only differential; unchanged actual PC functions with same gate snapshots',
       'runs':results,'betweenRuns':{'rawExactMatch':not raw,'allRawDifferencePaths':raw,
          'observationClockDifferencePaths':clock_paths,'otherDifferencePaths':content},
       'rosterCount':len(config['jobs']),'coverageEveryRosterEntry':coverage,
       'actualLegacyParserRosterCount':len(old_config['jobs']),'actualLegacyParserOmissions':omissions,
       'originalPCPlannerSHA256':hashlib.sha256(original_planner_bytes()).hexdigest(),
       'candidateCodeSHA256':hashlib.sha256(Path(g.__file__).read_bytes()).hexdigest(),
       'livePCJobRuns':0,'livePublications':0,'taskChanges':0,'actualQuotaSavingsProven':False}
    p=folder/'verification.json';p.write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'verification':str(p),'twoCodeOnlyMatches':all(c['exactValueMatch'] for r in results for c in r['comparisons']),
                      'rosterCount':len(config['jobs']),'betweenRunsRawDifferences':len(raw),
                      'betweenRunsNonClockDifferences':len(content),'livePublications':0}))
    if content or any(not c['exactValueMatch'] for r in results for c in r['comparisons']):raise SystemExit(1)

if __name__=='__main__':main()
