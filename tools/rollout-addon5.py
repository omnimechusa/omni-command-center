"""Post-merge release of existing seats only. Default is read-only. No secret/token output."""
import argparse,importlib.util,json,pathlib,subprocess,uuid,requests
ROOT=pathlib.Path(__file__).resolve().parents[1]
sp=importlib.util.spec_from_file_location('live28',ROOT/'tools/accept-live28.py');live=importlib.util.module_from_spec(sp);sp.loader.exec_module(live)
def run():
 p=argparse.ArgumentParser();p.add_argument('--apply',action='store_true');a=p.parse_args();gate=json.loads((ROOT/'hub/rollout28-gates.json').read_text())
 pr=json.loads(subprocess.check_output(['gh','api','repos/omnimechusa/omni-command-center/pulls/38'],text=True));ready=gate.get('ready') is True and all(c['status']=='PASS' for c in gate['checks'])
 if not ready or not pr.get('merged'):
  print(json.dumps({'rollout':'HELD','ready':ready,'PR38merged':bool(pr.get('merged')),'profilesChanged':0}));return 2
 api=live.Live(base='https://omni-hub-f6df4a.azurewebsites.net');me=live.check(api.request('GET','/v1/me')).json();assert me['capabilities']['staging'] is False
 version=requests.get('https://omnimechusa.github.io/omni-command-center/version.json',headers={'Cache-Control':'no-cache'},timeout=30).json();assert version['version']==62
 entries=live.check(api.read(live.ROOT+'people','list')).json()['value'];profiles=[]
 for item in entries:
  name=item.get('name','')
  if not name.endswith('@omnimechusa.com.json'):continue
  original=live.check(api.read(live.ROOT+'people/'+name)).json();email=name[:-5]
  assert original.get('email',email).lower()==email
  profiles.append((email,original))
 assert len(profiles)>=2
 result={'merge':pr['merge_commit_sha'],'apply':a.apply,'profiles':[]}
 for email,original in sorted(profiles,key=lambda x:(x[0]!='tcm@omnimechusa.com',x[0])):
  row={'email':email,'result':'plan-only','role':original.get('role')};result['profiles'].append(row)
  if not a.apply:continue
  try:
   response=live.check(api.request('POST','/v1/actions/profile-rollout',json={'email':email,'hub':'on','operationId':'release-'+uuid.uuid4().hex}));assert response.json().get('staging') is False
   checked=live.check(api.read(live.ROOT+'people/'+email+'.json')).json();assert checked=={**original,'hub':'on'}
   row['result']='v62-profile-read-back-pass'
  except Exception:
   try:
    live.check(api.request('POST','/v1/actions/profile-rollout',json={'email':email,'hub':'off','operationId':'fallback-'+uuid.uuid4().hex}));row['result']='v61-fallback';row['reason']='Profile release/load check failed; exact access locks retained'
   except Exception:
    row['result']='UNVERIFIED';row['reason']='Release and per-person rollback could not be confirmed; no success claimed'
 dest=pathlib.Path('C:/OmniAgent/local/addon5/production-rollout.json');dest.write_text(json.dumps(result,indent=2),encoding='utf-8');print(json.dumps(result));return 0
if __name__=='__main__':raise SystemExit(run())
