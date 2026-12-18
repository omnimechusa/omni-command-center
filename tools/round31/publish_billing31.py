"""Publish only the owner-only monthly QBO projection and verify it."""
import pathlib,json,sys,requests,math
sys.path.insert(0,'C:/OmniAgent/common');from selected_token31 import graph_token
file=pathlib.Path('C:/Users/Tom Mitchell/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/finance/billing31.json');data=file.read_bytes();value=json.loads(data)
if value.get('accountingWrites')!=0 or set(value.get('periods',{}))!={'current','previous'}or len(data)>100000:raise ValueError('Monthly billing contract')
for row in value['periods'].values():
 if not all(isinstance(row.get(k),(float,int))and math.isfinite(row[k])for k in ['billings','cashReceived']):raise ValueError('No missing monthly total is published as a number')
s=requests.Session();s.headers['Authorization']='Bearer '+graph_token();url='https://graph.microsoft.com/v1.0/drives/b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz/root:/Open Construction Projects/Claude outputs/boards/finance/billing31.json:';meta=s.get(url,timeout=45)
if meta.status_code not in(200,404):raise RuntimeError('Billing metadata HTTP '+str(meta.status_code))
r=s.put(url+'/content',data=data,headers={'Content-Type':'application/json',**({'If-Match':meta.json()['eTag']}if meta.status_code==200 else{'If-None-Match':'*'})},timeout=60);r.raise_for_status();checked=s.get(url+'/content',timeout=60)
if checked.content!=data:raise RuntimeError('Monthly billing cloud readback failed')
proof={'path':'boards/finance/billing31.json','bytes':len(data),'asOf':value['updatedAt'],'remoteBytesEqual':True,'accountingWrites':0};pathlib.Path('C:/OmniAgent/local/round31/billing-cloud31.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof))
