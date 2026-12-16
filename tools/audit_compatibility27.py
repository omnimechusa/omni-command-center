"""Read-only v60/source audit. Writes sanitized evidence only inside this checkout.

Never imports a deployed writer, opens credentials, calls APIs or runs a task.
Literal inventory is conservative (includes write/config references); callsites
and dynamic expressions are retained so it is not mistaken for runtime coverage.
"""
import ast, hashlib, json, re, subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = '5edb09b'
OUT = ROOT / 'docs/evidence-27/compatibility-audit.json'

def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT).decode('utf-8-sig')

def shape(v, depth=0):
    if depth > 3: return type(v).__name__
    if isinstance(v, dict):
        # Arbitrary record IDs must not enter the evidence.
        return {k: ({'count':len(x),'valueShapes':unique_shapes(list(x.values()),depth+1)} if k in ('docs','items','chats','documents') and isinstance(x,dict) else shape(x,depth+1)) for k,x in v.items()}
    if isinstance(v,list): return {'count':len(v),'elementShapes':unique_shapes(v,depth+1)}
    return type(v).__name__

def unique_shapes(values,depth):
    result=[]
    for value in values:
        item=shape(value,depth)
        if item not in result:result.append(item)
        if len(result)>=12:break
    return result

def main():
    files=git('ls-tree','-r','--name-only',BASE).splitlines()
    entrypoints=[f for f in files if f.endswith(('.html','.js')) and not f.startswith(('tools/','docs/','review/','shared21/')) and not f.endswith(('.min.js',))]
    literals=[];calls=[]
    for file in entrypoints:
        source=git('show',BASE+':'+file)
        for n,line in enumerate(source.splitlines(),1):
            for match in re.finditer(r'''["'`]([^"'`\r\n]*?\.(?:json|csv|html|xlsx|md|txt)(?:[^"'`\r\n]*))["'`]''',line):
                value=match[1]
                if len(value)<350:literals.append({'file':file,'line':n,'expression':value})
            if re.search(r'\b(?:spJSON|spText|boardRead18|opsRead21|opsRead24|rpcOp|fetch|board|dbRead|data)\s*\(',line):
                calls.append({'file':file,'line':n,'source':line})
    deployment=json.loads((ROOT/'docs/evidence-27/pc-deployment.json').read_text(encoding='utf-8-sig'))
    hashes=[]
    for record in deployment['existingFiles']+deployment['newModules']:
        path=Path(record.get('file',record.get('installed','')))
        expected=record.get('afterSha256',record.get('sha256'))
        actual=hashlib.sha256(path.read_bytes()).hexdigest() if path.exists() else None
        normalized=hashlib.sha256(path.read_text(encoding='utf-8-sig').encode()).hexdigest() if path.exists() else None
        hashes.append({'path':str(path),'expected':expected,'actual':actual,'matchesReceipt':actual==expected,'normalizedLfSha256':normalized,'matchesReceiptAfterLfNormalization':normalized==expected})
    co=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    paths=['boards/dispatch/week.json','boards/timecards/people.json','boards/metrics/departments.json','boards/metrics/team-departments.json','boards/leadtime/items.json','boards/leadtime/pos.json','boards/uniform/lines.json','boards/construction/todo-state.json','boards/service/todo-state.json','boards/jobboard/exception-requests.json','boards/parking/items.json','boards/cc/chats.json','assistant/notes-new27.json','assistant/texts-all27.json','boards/operations/drive-requests27.json','boards/leadtime/job-status27.json','boards/leadtime/po-links27.json','boards/maint/callback-matches27.json','boards/parking/raw27/index.json','boards/cc/chat-history27/index.json','boards/field/source-status27.json']
    feeds=[]
    for relative in paths:
        path=co/relative
        if not path.exists():feeds.append({'path':str(path),'exists':False});continue
        raw=path.read_bytes()
        try:description=shape(json.loads(raw.decode('utf-8-sig')))
        except (ValueError,UnicodeError) as error:description={'error':type(error).__name__}
        feeds.append({'path':str(path),'exists':True,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'shape':description})
    observed=[];browser_path=OUT.with_name('compatibility-browser-v60.json')
    if browser_path.exists():
        browser=json.loads(browser_path.read_text())
        for relative in sorted({r['path'] for r in browser['reads'] if r['op'] in ('read','mirror')}):
            routes=sorted({r['person']+':'+r['route'] for r in browser['reads'] if r['path']==relative})
            path=co.parent.parent/relative
            item={'path':str(path),'relative':relative,'routes':routes}
            try:
                raw=path.read_bytes();item.update(bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest())
                if path.suffix=='.json':item['shape']=shape(json.loads(raw.decode('utf-8-sig')))
                else:item['shape']='file bytes ('+path.suffix+'); not a JSON contract'
            except (OSError,ValueError,UnicodeError) as error:item['readError']=str(error)
            observed.append(item)
    result={'at':datetime.now(timezone.utc).isoformat(),'baseline':git('rev-parse',BASE).strip(),'scope':'All non-vendored production JS/HTML at baseline, conservative literals and complete read-wrapper callsite lines; dynamic paths require manual review. Live file shapes are point-in-time, writers remain active.','files':entrypoints,'literals':literals,'callsites':calls,'deploymentHashes':hashes,'liveFeedShapes':feeds,'browserObservedPaths':observed}
    OUT.write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps({'output':str(OUT),'sourceFiles':len(entrypoints),'literalReferences':len(literals),'callsites':len(calls),'receiptHashMismatches':sum(not x['matchesReceipt'] for x in hashes),'feedShapes':len(feeds)}))

if __name__=='__main__':main()
