"""Conditional publication of the ONE authorized Ideas 3b routing amendment.

Reuses main's existing selected-site auth helper in memory. No grant, app config,
credential, job/task, judgment output, or other cloud path can be changed here.
"""
from pathlib import Path
import hashlib,importlib.util,json,sys
sys.dont_write_bytecode=True
from urllib.parse import quote


def main():
    import requests
    evidence=Path('C:/OmniAgent/local/runner/_test/ideas28-addon4-audit')
    proof=json.loads((evidence/'central-ideas-3b.json').read_text(encoding='utf-8'))
    expected=proof['beforeSHA256'];new=(evidence/'shift-rules.after-ideas-3b.txt').read_bytes()
    if hashlib.sha256(new).hexdigest()!=proof['afterSHA256']:raise RuntimeError('Reviewed transport artifact changed')
    spec=importlib.util.spec_from_file_location('main_selected_source','C:/AI/round28/hub/infra/provision28.py')
    helper=importlib.util.module_from_spec(spec);spec.loader.exec_module(helper)
    session=requests.Session();session.trust_env=False
    session.headers['Authorization']='Bearer '+helper.graph_token()
    drive='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
    path='Open Construction Projects/Claude outputs/gate/procedures/shift-rules.txt'
    url='https://graph.microsoft.com/v1.0/drives/'+drive+'/root:/'+quote(path,safe='/')
    metadata=session.get(url,timeout=30);metadata.raise_for_status()
    old=session.get(url+':/content',timeout=30);old.raise_for_status()
    current=hashlib.sha256(old.content).hexdigest();wrote=False
    if current!=proof['afterSHA256']:
        if current!=expected:raise RuntimeError('Concurrent central cloud edit; no write performed')
        response=session.put(url+':/content',data=new,headers={'If-Match':metadata.json()['eTag'],'Content-Type':'text/plain; charset=utf-8'},timeout=30)
        if not response.ok:raise RuntimeError('Conditional central source publication HTTP '+str(response.status_code))
        wrote=True
    check=session.get(url+':/content',timeout=30);check.raise_for_status()
    if check.content!=new:raise RuntimeError('Cloud routing readback differs; preserve evidence and investigate')
    result={'path':path,'cloudConditionalWrite':wrote,'cloudReadbackMatches':True,
            'beforeSHA256':current,'afterSHA256':proof['afterSHA256'],
            'ideasProcedureChanged':False,'threeCChanged':False,'tasksChanged':False,
            'ideasJobActivated':False,'businessJudgmentsPublished':False}
    (evidence/'central-ideas-3b-cloud-publication.json').write_text(json.dumps(result,indent=2),encoding='utf-8')
    print(json.dumps(result))


if __name__=='__main__':main()
