"""Publish the bounded, nonfinancial PO projection and verify cloud bytes."""
import importlib.util,json,pathlib,requests,hashlib
file=pathlib.Path('C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/operations/po-descriptions31.json');data=file.read_bytes();value=json.loads(data)
if len(data)>8*1024*1024 or set(value)!={'updatedAt','writer','cadenceHours','docs'}:raise ValueError('PO projection shape')
allowed={'po','poDescription','poDescriptionFull','poLines','poDescriptionSource','poDescriptionMissingReason'}
for key,row in value['docs'].items():
 if str(key)!=row['po']or set(row)!=allowed:raise ValueError('PO projection contains unexpected fields')
 for line in row['poLines']:
  if set(line)!={'description','quantity','text'}:raise ValueError('PO line shape')
spec=importlib.util.spec_from_file_location('p28','C:/AI/round28/hub/infra/provision28.py');setup=importlib.util.module_from_spec(spec);spec.loader.exec_module(setup);session=requests.Session();session.headers['Authorization']='Bearer '+setup.graph_token();endpoint='https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz/root:/Open Construction Projects/Claude outputs/boards/operations/po-descriptions31.json:'
meta=session.get(endpoint,timeout=45)
if meta.status_code not in(200,404):raise RuntimeError('PO publish metadata '+str(meta.status_code))
headers={'Content-Type':'application/json',**({'If-Match':meta.json()['eTag']}if meta.status_code==200 else{'If-None-Match':'*'})};response=session.put(endpoint+'/content',data=data,headers=headers,timeout=60)
if response.status_code not in(200,201):raise RuntimeError('PO publish '+str(response.status_code))
check=session.get(endpoint+'/content',timeout=60)
if check.status_code!=200 or check.content!=data:raise RuntimeError('PO cloud readback failed')
proof={'bytes':len(data),'sha256':hashlib.sha256(data).hexdigest(),'rows':len(value['docs']),'asOf':value['updatedAt'],'remoteBytesEqual':True};pathlib.Path('C:/OmniAgent/local/round31/po-cloud31.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))
