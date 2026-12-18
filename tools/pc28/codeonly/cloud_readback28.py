"""Selected-site normal certificate helper, GET-only hash readback. No payload logs."""
import concurrent.futures
import contextlib
import datetime as dt
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import time
import sys
sys.dont_write_bytecode=True
HERE=Path(__file__).resolve().parent;REPO=HERE.parents[2]
CO=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
DRIVE='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
def sha(raw):return hashlib.sha256(raw).hexdigest()

def main():
    target=HERE/'evidence/cloud-publication-readback.json'
    if target.exists():raise SystemExit('STOP: cloud readback already recorded; inspect receipt')
    with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
        spec=importlib.util.spec_from_file_location('normal_cert_helper',REPO/'hub/infra/provision28.py')
        m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);token=m.graph_token()
    publication=json.loads((HERE/'evidence/installed-publication.json').read_text())
    relative=[r['path'] for r in publication['artifacts']]
    relative+=['gate/procedures/shift-rules.txt','claude/MIRROR-LOG-row-R28-SHIFT-DATA.md','gate/dayplan.json']
    def get(rel):
        path=CO/rel;expected=sha(path.read_bytes())
        url='https://graph.microsoft.com/v1.0/drives/'+DRIVE+'/root:/'+m.requests.utils.quote('Open Construction Projects/Claude outputs/'+rel,safe='/')+':/content'
        attempts=[]
        for attempt in [1,2]:
            try:
                response=m.requests.get(url,headers={'Authorization':'Bearer '+token},timeout=30)
                actual=sha(response.content) if response.status_code==200 else None
                item={'attempt':attempt,'HTTP':response.status_code,'sha256':actual,'matches':actual==expected}
            except Exception as error:item={'attempt':attempt,'HTTP':None,'errorClass':type(error).__name__,'matches':False}
            attempts.append(item)
            if item['matches']:break
            if attempt==1:time.sleep(5)
        return {'path':rel,'localSHA256':expected,'attempts':attempts,'matches':attempts[-1]['matches']}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:rows=list(pool.map(get,relative))
    del token
    receipt={'at':dt.datetime.now(dt.timezone.utc).isoformat(),'GETOnly':True,'normalExistingAuth':True,
       'source':'actual OneDrive/SharePoint publication by installed writer; normal selected-site remote certificate GET verification',
       'files':rows,'allExactHashMatches':all(r['matches'] for r in rows),'maxAttempts':2,'furtherRetries':0,
       'wholeJobMatchedPublications':0,'ClaudeRun':False,'businessAPIWrites':False,'credentialChanges':False}
    target.write_text(json.dumps(receipt,indent=2),encoding='utf-8')
    print(json.dumps({'remoteFiles':len(rows),'HTTP200ExactHashMatches':sum(r['matches'] for r in rows),'allExactHashMatches':receipt['allExactHashMatches'],'wholeJobMatches':0}))
    if not receipt['allExactHashMatches']:raise SystemExit(1)

if __name__=='__main__':main()
