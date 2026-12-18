"""Receipt-backed failure usage and append-only historical corrections.

CSV keeps its six columns. A correction is metadata, not another job execution:
its numeric runtime is zero; its tokens are the previously uncounted delta.
reconciled_rows applies its reference to recover per-run/model accounting.
No model, auth, network, journal, task or business-output operations exist here.
"""
import csv
from datetime import datetime,timezone
import io
import json
import math
from pathlib import Path
import re
import os
from storage import atomic,digest,encoded,lock

FIELDS=('date','job','model','runtime','tokens','result')
CORRECTION='USAGE_CORRECTION '
TOOL_TYPES={'command_execution','mcp_tool_call','web_search','file_change'}


def row_id(row):return digest(json.dumps({k:row.get(k,'') for k in FIELDS},sort_keys=True,separators=(',',':')).encode())


def summarize(workspace,home):
    result={'models':[],'model':'not_invoked','tokens':None,'knownTokens':0,'modelRuntimeSeconds':0,
        'runtimeReceipts':0,'completedCalls':0,'unknownAttempts':0,'receiptManifest':[],
        'verifiedCompletedReceipts':True,'completeAccounting':True}
    if not workspace:return result
    work=Path(workspace).resolve();private=(Path(home)/'_test').resolve()
    if not work.is_relative_to(private):raise ValueError('usage_workspace_outside_private_root')
    models=set();known=0;known_count=0;runtime=0.0
    folders={p.parent for pattern in ('runtime.json','stdout.jsonl','stderr.txt') for p in (work/'model').rglob(pattern)}
    for folder in sorted(folders):
        if not folder.resolve().is_relative_to(work):raise ValueError('usage_receipt_outside_workspace')
        receipt=folder/'runtime.json';stdout=folder/'stdout.jsonl'
        try:
            raw=receipt.read_bytes();value=json.loads(raw.decode('utf-8-sig'))
            model=value['model'];seconds=value['runtimeSeconds']
            if not isinstance(model,str) or not re.fullmatch(r'[A-Za-z0-9_.:+/-]{1,100}',model):raise ValueError()
            if isinstance(seconds,bool) or not isinstance(seconds,(int,float)) or not math.isfinite(seconds) or seconds<0:raise ValueError()
        except (OSError,ValueError,TypeError,KeyError):
            result['unknownAttempts']+=1;result['verifiedCompletedReceipts']=False;continue
        models.add(model);runtime+=seconds;result['runtimeReceipts']+=1
        entry={'path':receipt.relative_to(work).as_posix(),'sha256':digest(raw)}
        usage=value.get('usage');valid_tokens=isinstance(usage,dict) and all(type(usage.get(k)) is int and usage[k]>=0 for k in ('input_tokens','output_tokens'))
        if valid_tokens:known+=usage['input_tokens']+usage['output_tokens'];known_count+=1
        else:result['completeAccounting']=False
        try:
            stream=stdout.read_bytes();events=[json.loads(line) for line in stream.decode('utf-8-sig').splitlines() if line.strip()]
            if any(not isinstance(e,dict) or not isinstance(e.get('item',{}),dict) for e in events):raise ValueError()
            turns=[e for e in events if e.get('type')=='turn.completed']
            tools=sum(e.get('item',{}).get('type') in TOOL_TYPES for e in events)
            clean=(type(value.get('exitCode')) is int and value['exitCode']==0 and value.get('timedOut') is False
                and value.get('toolEvents')==0 and tools==0 and len(turns)==1 and valid_tokens
                and turns[0].get('usage')==usage)
            entry['stdoutSHA256']=digest(stream)
        except (OSError,ValueError,TypeError):clean=False
        if clean:result['completedCalls']+=1
        else:result['verifiedCompletedReceipts']=False
        result['receiptManifest'].append(entry)
    result.update(models=sorted(models),model='+'.join(sorted(models)) if models else 'attempted_unknown' if folders else 'not_invoked',
        knownTokens=known,tokens=known if known_count else None,modelRuntimeSeconds=round(runtime,3))
    if result['unknownAttempts']:result['completeAccounting']=False
    result['receiptManifestSHA256']=digest(encoded(result['receiptManifest']))
    return result


def failure_usage(home,args,runtime,reason,now,writer):
    """Account only this invocation's explicit workspace, never a latest glob."""
    workspace=getattr(args,'_usage_workspace',None)
    summary=summarize(workspace,home)
    already=getattr(args,'_usage_recorded',False)
    detail=reason
    if summary['runtimeReceipts'] or summary['unknownAttempts']:
        detail+='; usage_receipts='+str(summary['runtimeReceipts'])+'; completed_calls='+str(summary['completedCalls'])
        if not summary['completeAccounting']:detail+='; usage_partial_known_only'
    if already:detail='POST_ACCOUNTED_FAILURE '+detail
    writer(home,args.job,summary['model'],0 if already else runtime,
        None if already else summary['tokens'],detail,now)
    summary.update(reasonCode=reason,elapsedSeconds=runtime,alreadyAccounted=already,
        extraElapsedSecondsRecorded=0 if already else runtime,extraTokensRecorded=None if already else summary['tokens'])
    if workspace:atomic(Path(workspace)/'failure-usage.json',encoded(summary))
    return summary


def reconciled_rows(path):
    """Logical job rows; correction metadata never becomes an extra execution."""
    with Path(path).open(encoding='utf-8-sig',newline='') as stream:rows=list(csv.DictReader(stream))
    normal=[];by_id={}
    for row in rows:
        if row['result'].startswith('POST_ACCOUNTED_FAILURE '):continue
        if row['result'].startswith(CORRECTION):
            correction=json.loads(row['result'][len(CORRECTION):]);target=by_id.get(correction['correctsRowSHA256'])
            if target is None:raise ValueError('usage_correction_target_missing')
            target['model']=correction['actualModel'];target['tokens']=str(correction['actualTokens'])
        else:
            copied=dict(row);normal.append(copied);by_id[row_id(row)]=copied
    return normal


def append_correction(home,workspace,original_row,now=None):
    """Append one idempotent correction only after complete receipt verification."""
    home=Path(home);summary=summarize(workspace,home)
    if not (summary['runtimeReceipts']>0 and summary['completedCalls']==summary['runtimeReceipts']
            and summary['verifiedCompletedReceipts'] and summary['completeAccounting'] and not summary['unknownAttempts']):
        raise ValueError('historical_correction_requires_complete_verified_receipts')
    if original_row.get('model')!='not_invoked' or original_row.get('tokens') not in ('','0'):
        raise ValueError('historical_row_not_supported_for_this_correction')
    target_id=row_id(original_row)
    identity=digest(encoded({'target':target_id,'receipts':summary['receiptManifestSHA256']}))
    metadata={'kind':'receipt_backed_usage_correction','correctionId':identity,'correctsRowSHA256':target_id,
        'actualModel':summary['model'],'actualTokens':summary['tokens'],'completedCalls':summary['completedCalls'],
        'originalDate':original_row['date'],'originalOutcomePreserved':True,
        'originalElapsedSeconds':float(original_row['runtime']),'modelRuntimeSeconds':summary['modelRuntimeSeconds'],
        'elapsedDeltaSeconds':0,'receiptManifestSHA256':summary['receiptManifestSHA256'],
        'evidence':'accounting-corrections/'+identity+'.json'}
    path=home/'usage.csv';appended=False
    with lock(home/'usage.lock'):
        before=path.read_bytes()
        reader=csv.DictReader(io.StringIO(before.decode('utf-8-sig')))
        if reader.fieldnames!=list(FIELDS):raise ValueError('usage_csv_schema_not_expected')
        rows=list(reader)
        if sum(row_id(row)==target_id for row in rows)!=1:raise ValueError('usage_original_row_missing_or_ambiguous')
        prior=[json.loads(r['result'][len(CORRECTION):]) for r in rows if r['result'].startswith(CORRECTION)]
        same=[r for r in prior if r['correctsRowSHA256']==target_id]
        if same and (len(same)!=1 or same[0]!=metadata):raise ValueError('usage_correction_conflicts_with_prior')
        if not same:
            output=io.StringIO(newline='');writer=csv.writer(output)
            stamp=(now or datetime.now(timezone.utc)).astimezone(__import__('zoneinfo').ZoneInfo('America/Los_Angeles')).isoformat()
            writer.writerow([stamp,original_row['job'],summary['model'],0,summary['tokens'],
                CORRECTION+json.dumps(metadata,sort_keys=True,separators=(',',':'))])
            payload=(b'' if before.endswith((b'\n',b'\r')) else b'\r\n')+output.getvalue().encode('utf-8')
            with path.open('ab') as stream:stream.write(payload);stream.flush();os.fsync(stream.fileno())
            if not path.read_bytes().startswith(before):raise RuntimeError('usage_history_prefix_changed')
            appended=True
        logical=reconciled_rows(path)
        corrected=[r for r in logical if r['date']==original_row['date'] and r['job']==original_row['job']]
        if len(corrected)!=1 or corrected[0]['model']!=summary['model'] or corrected[0]['tokens']!=str(summary['tokens']):raise RuntimeError('usage_correction_readback_failed')
    evidence={**metadata,'summary':summary,'originalRow':original_row,'workspace':str(workspace),
        'originalHistoryBytesPreserved':True,'correctionAppendedThisCall':appended,
        'logicalRunCountUnchanged':len(logical)==len([r for r in rows if not r['result'].startswith(CORRECTION)]),
        'newModelCalls':0,'originalFailureOutcomeUnchanged':corrected[0]['result']==original_row['result']}
    atomic(home/metadata['evidence'],encoded(evidence))
    return evidence
