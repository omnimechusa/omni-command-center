"""READ ONLY: current Ideas cloud/local hashes and ETags; no publication/claim."""
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime,timezone
import hashlib,importlib.util,json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
from urllib.parse import quote
FILES=('boards/parking/items.json','boards/parking/from-others27.json',
       'boards/parking/suggested27.json','boards/parking/review27.json')


def main():
    import requests
    work=Path('C:/OmniAgent/local/runner/_test/ideas28-addon4-ready-gpt6')
    receipt=json.loads((work/'receipt.json').read_text(encoding='utf-8'))
    root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    spec=importlib.util.spec_from_file_location('selected_host','C:/AI/round28/hub/infra/provision28.py')
    helper=importlib.util.module_from_spec(spec);spec.loader.exec_module(helper)
    token=helper.graph_token()  # existing selected-site authorization, memory only
    drive='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
    def check(relative):
        client=requests.Session();client.trust_env=False;client.headers['Authorization']='Bearer '+token
        path='Open Construction Projects/Claude outputs/'+relative
        url='https://graph.microsoft.com/v1.0/drives/'+drive+'/root:/'+quote(path,safe='/')
        metadata=client.get(url,timeout=30);metadata.raise_for_status()
        content=client.get(url+':/content',timeout=30);content.raise_for_status()
        second=client.get(url,timeout=30);second.raise_for_status()
        expected=receipt['diff']['fileCAS'][relative];cloud=hashlib.sha256(content.content).hexdigest()
        local=hashlib.sha256((root/relative).read_bytes()).hexdigest()
        stable=metadata.json()['eTag']==second.json()['eTag']
        result={'path':relative,'httpStatus':content.status_code,'etag':second.json()['eTag'],
            'etagStableDuringRead':stable,'expectedSHA256':expected,'cloudSHA256':cloud,
            'localSHA256':local,'cloudAndLocalMatchCandidateCAS':stable and cloud==expected==local}
        if relative!=FILES[-1]:result['liveRows']=len(content.json().get('docs',{}))
        if cloud!=expected:
            old=json.loads((work/'fresh-read/staged/files'/relative).read_text(encoding='utf-8-sig'))
            result['changedBusinessDocs']=content.json().get('docs')!=old.get('docs')
        return result
    rows=list(ThreadPoolExecutor(max_workers=4).map(check,FILES))
    result={'at':datetime.now(timezone.utc).isoformat(),'kind':'read-only publication preflight, NOT a commit or occurrence',
        'files':rows,'allFreshCASReadbacksMatch':all(r['cloudAndLocalMatchCandidateCAS'] for r in rows),
        'cloudWrites':False,'journalChanged':False,'jobEnabled':False,
        'publicationBoundary':'Existing publisher uses per-file local CAS/WAL; this does not claim an atomic cloud transaction. Main must recheck at commit and use current ETags for direct Graph writes.'}
    (work/'publication-preflight.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(result))


if __name__=='__main__':
    try:main()
    except Exception as error:
        print(json.dumps({'status':'preflight_failed','errorClass':type(error).__name__,'writes':False}));sys.exit(1)
