"""Publish exactly the two typed shared source projections; verify cloud readback."""
import importlib.util,json,pathlib,requests,hashlib
spec=importlib.util.spec_from_file_location('p28','C:/AI/round28/hub/infra/provision28.py');setup=importlib.util.module_from_spec(spec);spec.loader.exec_module(setup);session=requests.Session();session.headers['Authorization']='Bearer '+setup.graph_token();root=pathlib.Path('C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs');prefix='https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz/root:/Open Construction Projects/Claude outputs/';proof=[]
for relative in ['boards/maint/warranty31.json','boards/operations/closeout31.json']:
 data=(root/relative).read_bytes();value=json.loads(data)
 if not isinstance(value.get('docs'),dict)or len(data)>8*1024*1024 or not value.get('updatedAt'):raise ValueError('Operating projection shape')
 if relative.endswith('closeout31.json')and any(set(row)&{'finance','bonus','payroll','cash','ar','ap','billing','laborCost','materialsCost'}for row in value['docs'].values()):raise ValueError('Financial data must not enter the shared closeout feed')
 endpoint=prefix+relative+':';meta=session.get(endpoint,timeout=45)
 if meta.status_code not in(200,404):raise RuntimeError('Projection metadata unavailable')
 response=session.put(endpoint+'/content',data=data,headers={'Content-Type':'application/json',**({'If-Match':meta.json()['eTag']}if meta.status_code==200 else{'If-None-Match':'*'})},timeout=60)
 if response.status_code not in(200,201):raise RuntimeError('Projection PUT '+str(response.status_code))
 checked=session.get(endpoint+'/content',timeout=60)
 if checked.status_code!=200 or checked.content!=data:raise RuntimeError('Projection cloud readback failed')
 proof.append({'path':relative,'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'rows':len(value['docs']),'remoteBytesEqual':True})
pathlib.Path('C:/OmniAgent/local/round31/service-cloud31.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))
