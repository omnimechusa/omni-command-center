"""Fixed deterministic projections to repo-private review files ONLY.

Not a live publisher, scheduler, model runner or arbitrary API utility.
"""
import argparse
import datetime
import hashlib
import json
from pathlib import Path
import re
import sys
sys.dont_write_bytecode=True
from prove import project
from workbook_draft import write_private
ROOT=Path(__file__).resolve().parent
MODES={'wrapup':'wrapup/wrapup.html','employees':'employee-sync/operations.json',
       'folder':'folder-sync/plan.json','folder-queue':'folder-sync/complete-queue.json',
       'upload-plan':'folder-sync/upload-plan.json','manual-delta':'folder-sync/manual-delta.json',
       'drift':'revision-drift/plan.json','fk':'field-knowledge/work-plan.json','bids':'bid-refresh/plan.json','closeout':'closeout/plan.json'}

def main():
    p=argparse.ArgumentParser();p.add_argument('--mode',choices=MODES,required=True)
    p.add_argument('--input',required=True,help='JSON path relative to private/')
    p.add_argument('--run-id',required=True);a=p.parse_args()
    if not re.fullmatch('[a-z0-9-]{1,60}',a.run_id):raise ValueError('review_run_ID_invalid')
    root=(ROOT/'private').resolve();source=(root/a.input).resolve()
    if not source.is_relative_to(root) or source.suffix!='.json' or source.stat().st_size>4_000_000:raise ValueError('private_input_path_invalid')
    request=json.loads(source.read_text(encoding='utf-8-sig'))
    value=project(a.mode,request['input'],request.get('options',{}))
    raw=value.encode('utf-8') if a.mode=='wrapup' else (json.dumps(value,indent=2,ensure_ascii=False)+'\n').encode('utf-8')
    path=MODES[a.mode];write_private('review/'+a.run_id+'/'+path,raw)
    manifest={'mode':a.mode,'scope':'private_projection_only','sourceSHA256':hashlib.sha256(source.read_bytes()).hexdigest(),
       'candidateRelativePath':path,'candidateSHA256':hashlib.sha256(raw).hexdigest(),'candidateBytes':len(raw),
       'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'actualPublication':False,'businessWrites':False,
       'mailSends':False,'taskChanges':False,'wholeJobMatchedPublications':0}
    write_private('review/'+a.run_id+'/manifest.json',(json.dumps(manifest,indent=2)+'\n').encode())
    print(json.dumps(manifest))

if __name__=='__main__':main()
