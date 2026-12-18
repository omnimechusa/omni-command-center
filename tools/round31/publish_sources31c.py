"""Publish exactly the three bounded projections, with identity/shape checks and readback."""
import pathlib,sys,requests,json,hashlib
sys.path.insert(0,'C:/OmniAgent/common');from selected_token31 import graph_token
root=pathlib.Path(r'C:\Users\Tom Mitchell\Omni Mechanical Inc\OmniMech - Documents\Open Construction Projects\Claude outputs');s=requests.Session();s.headers['Authorization']='Bearer '+graph_token();prefix='https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz/root:/Open Construction Projects/Claude outputs/';proof=[]
for relative in ['boards/operations/po-descriptions31.json','boards/operations/job-money31c.json','boards/finance/job-money31c.json']:
 raw=(root/relative).read_bytes();value=json.loads(raw)
 if len(raw)>8*1024*1024 or not isinstance(value.get('docs'),dict)or not value.get('updatedAt'):raise ValueError('Projection shape refused')
 if relative.startswith('boards/operations/')and any(any(k in row for k in ['unitCost','unitPrice','billedToDate','suppliedCost','totalCost'])for row in value['docs'].values()):raise ValueError('Shared operating projection cannot include financial amounts')
 url=prefix+relative+':';meta=s.get(url,timeout=40)
 if meta.status_code not in(200,404):raise RuntimeError('Source metadata '+str(meta.status_code))
 response=s.put(url+'/content',data=raw,headers={'Content-Type':'application/json',**({'If-Match':meta.json()['eTag']}if meta.status_code==200 else{'If-None-Match':'*'})},timeout=60);response.raise_for_status();after=s.get(url+'/content',timeout=60);after.raise_for_status();assert after.content==raw;proof.append({'path':relative,'rows':len(value['docs']),'asOf':value['updatedAt'],'sha256':hashlib.sha256(raw).hexdigest(),'remoteBytesEqual':True})
pathlib.Path('C:/OmniAgent/local/round31/source-publish31c.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))
