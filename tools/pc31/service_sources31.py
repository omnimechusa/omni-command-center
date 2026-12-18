"""Read-only source projections for Warranty and Closeout. No business-system mutations."""
import csv,datetime,json,pathlib,math,collections,os
from urllib.parse import quote
from concurrent.futures import ThreadPoolExecutor
PT=__import__('zoneinfo').ZoneInfo('America/Los_Angeles')
def read(path,default):
 try:return json.loads(pathlib.Path(path).read_text(encoding='utf-8-sig'))
 except FileNotFoundError:return default
def write(path,value):
 path=pathlib.Path(path);path.parent.mkdir(parents=True,exist_ok=True);raw=json.dumps(value,ensure_ascii=False,allow_nan=False).encode();temp=path.with_suffix('.json.tmp');temp.write_bytes(raw);os.replace(temp,path);assert path.read_bytes()==raw
def number(value):
 try:
  n=float(value);return n if math.isfinite(n)else None
 except (ValueError,TypeError):return None
def warranty(root,agent=pathlib.Path('C:/OmniAgent')):
 root=pathlib.Path(root);now=datetime.datetime.now(datetime.timezone.utc);raw=read(root/'boards/maint/callbacks.json',{});by_number={str(r.get('customIdentifier')or r.get('jobNumber')):r for r in raw.get('docs',{}).values()};periods={};docs={}
 for key,folder in [('month','p_this_month'),('quarter','p_this_quarter'),('year','p_ytd')]:
  file=agent/'scorecard/work/out'/folder/'callbacks.csv'
  if not file.exists():periods[key]={'available':False,'reason':'Existing scorecard '+folder+'/callbacks.csv has not been published'};continue
  with file.open(encoding='utf-8-sig')as stream:rows=list(csv.DictReader(stream))
  excluded=[r for r in rows if r.get('install')=='(excluded)'];rows=[r for r in rows if r.get('install')!='(excluded)'];totals={k:sum(number(r[k])or 0 for r in rows)if all(number(r.get(k))is not None for r in rows)else None for k in ['hours','cost']};asof=datetime.datetime.fromtimestamp(file.stat().st_mtime,datetime.timezone.utc).isoformat();periods[key]={'available':True,'count':len(rows),**totals,'sourceUpdatedAt':asof,'source':str(file),'excluded':len(excluded)}
  for r in rows:
   no=r['warranty_job'];job=by_number.get(no,{});ident=job.get('id')or no;doc=docs.setdefault(ident,{'id':ident,'number':no,'jobName':job.get('jobName')or job.get('customerPropertyName')or r.get('property'),'type':job.get('jobTypeName'),'department':'; '.join(d.get('name','')for d in job.get('departments',[])),'status':job.get('status'),'issue':job.get('issueDescription')or r.get('issue'),'periods':{},'originalNumber':None});original=r.get('install','');doc['originalNumber']=original if original and not original.startswith('(')else doc['originalNumber'];doc['relationship']=r.get('confidence');doc['periods'][key]={k:number(r.get(k))for k in ['hours','cost','materials']}
 # Operating jobs not worked this period still retain their real identity/status.
 for job in by_number.values():
  ident=job.get('id');docs.setdefault(ident,{'id':ident,'number':str(job.get('customIdentifier')or job.get('jobNumber')),'jobName':job.get('jobName')or job.get('customerPropertyName'),'type':job.get('jobTypeName'),'department':'; '.join(d.get('name','')for d in job.get('departments',[])),'status':job.get('status'),'issue':job.get('issueDescription'),'periods':{},'originalNumber':job.get('originalNumber'),'originalProjectId':job.get('originalProjectId'),'originalJobId':job.get('originalJobId')})
 links=read(root/'boards/maint/callback-links27.json',{}).get('docs',{})
 for ident,link in links.items():
  if ident in docs:
   for key in ['originalNumber','originalJobId','originalProjectId','relationship','linkedAt']:
    if key in link:docs[ident][key]=link[key]
 visits=read(root/'boards/maint/visits.json',{}).get('docs',{})
 for visit in visits.values()if isinstance(visits,dict)else visits:
  doc=docs.get(visit.get('jobId'))
  if doc and(visit.get('techReport')or visit.get('technicianReport')):doc.setdefault('visits',[]).append({'date':visit.get('scheduledFor')or visit.get('startTime'),'text':visit.get('techReport')or visit.get('technicianReport'),'technician':visit.get('technicianName')or visit.get('assigned')})
 score=read(agent/'scorecard/work/raw.json',{});times={str(t.get('id',i)):t for i,t in enumerate(score.get('timesheets',[])+read(agent/'scorecard/work/ts_prior.json',[]))};bytech={}
 for period,start in [('month',now.astimezone(PT).date().replace(day=1)),('quarter',now.astimezone(PT).date().replace(month=((now.astimezone(PT).month-1)//3)*3+1,day=1)),('year',now.astimezone(PT).date().replace(month=1,day=1))]:
  techs={}
  for t in times.values():
   ident=str(t.get('jobId'));doc=docs.get(ident)
   if not doc or period not in doc['periods']or t.get('hourTypeAbbreviation')not in {'RT','OT','DT','Shop','Training'}:continue
   value=t.get('actualStartTime')
   try:day=datetime.datetime.fromtimestamp(float(value)/(1000 if float(value)>1e11 else 1),datetime.timezone.utc).astimezone(PT).date()if isinstance(value,(int,float))else datetime.datetime.fromisoformat(str(value).replace('Z','+00:00')).astimezone(PT).date()
   except(ValueError,TypeError,OverflowError):continue
   if not start<=day<=now.astimezone(PT).date():continue
   name=t.get('employeeName')or'Name not supplied';row=techs.setdefault(name,{'jobs':set(),'hours':0});row['jobs'].add(ident);hours=number(t.get('duration'))
   if hours is not None:row['hours']+=hours
  bytech[period]=[{'name':name,'count':len(r['jobs']),'hours':round(r['hours'],2)}for name,r in sorted(techs.items())]
 result={'updatedAt':now.isoformat(),'sourceUpdatedAt':min((p['sourceUpdatedAt']for p in periods.values()if p.get('available')),default=None),'writer':'Existing scorecard exports projected by Omni CC Parking Ingest','cadenceHours':2,'periods':periods,'byTech':bytech,'docs':docs,'method':'Same scorecard callback CSVs; excluded installs omitted; no cost is inferred for missing periods.'};write(root/'boards/maint/warranty31.json',result);return {'jobs':len(docs),'periods':{k:v.get('count')for k,v in periods.items()}}

SITE='omnimechusa.sharepoint.com,7bc82254-4195-49cb-82f9-ad8d1de6b3b0,94891a94-15b5-4ec5-b59a-fa0fd72dcc21';DRIVE='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
class SelectedRead31:
 def __init__(self):
  import requests,sys
  sys.path.insert(0,'C:/OmniAgent/common');from selected_token31 import graph_token
  self.session=requests.Session();self.session.headers['Authorization']='Bearer '+graph_token()
 def get(self,path):
  if not(path.startswith('/sites/'+SITE+'/lists/')or path.startswith('/drives/'+DRIVE+'/root:/Open%20Construction%20Projects/')):raise ValueError('Closeout read path refused')
  response=self.session.get('https://graph.microsoft.com/v1.0'+path,timeout=45)
  if response.status_code==404:return None
  response.raise_for_status();return response.json()
 def pages(self,path):
  while path:
   data=self.get(path)
   if data is None:return
   yield from data.get('value',[]);nexturl=data.get('@odata.nextLink');path=nexturl.removeprefix('https://graph.microsoft.com/v1.0')if nexturl else None
def closeout(root,graph=None):
 root=pathlib.Path(root);graph=graph or SelectedRead31();now=datetime.datetime.now(datetime.timezone.utc).isoformat();jobs=list(graph.pages('/sites/'+SITE+'/lists/ae8ef132-608f-4e4b-8496-534aac7765db/items?$expand=fields&$top=200'));items=list(graph.pages('/sites/'+SITE+'/lists/3b3faa02-a039-4e3a-9444-d1702f9b457f/items?$expand=fields&$top=200'));byjob=collections.defaultdict(list)
 for item in items:
  f=item['fields'];byjob[str(f.get('JobNo'))].append({'id':item['id'],'title':f.get('Title'),'section':f.get('Section'),'status':f.get('Status'),'modified':f.get('Modified'),'folderPath':f.get('FolderPath')})
 def project(item):
  f=item['fields'];no=str(f.get('JobNo')or'');folder=str(f.get('FolderPath')or'').strip('/');folder=folder if folder.startswith('Open Construction Projects/')else'Open Construction Projects/'+folder
  if '..'in pathlib.PurePosixPath(folder).parts or '\\'in folder:raise ValueError('Closeout folder path refused')
  base='/drives/'+DRIVE+'/root:/'+quote(folder,safe='/');meta=graph.get(base+':?$select=id,webUrl,name');children=list(graph.pages(base+'/Closeouts:/children?$select=id,name,webUrl,file,folder&$top=200'))if meta else[];documents=[{'id':r['id'],'name':r['name'],'url':r['webUrl']}for r in children if isinstance(r.get('file'),dict)];closefolder=graph.get(base+'/Closeouts:?$select=id,webUrl,name')if meta else None
  for final in children:
   if 'folder'in final and final.get('name','').lower().replace(' ','')in {'99finalpackage','finalpackage'}:
    finalfiles=graph.pages(base+'/Closeouts/'+quote(final['name'],safe='')+':/children?$select=id,name,webUrl,file&$top=200')
    documents.extend({'id':r['id'],'name':r['name'],'url':r['webUrl']}for r in finalfiles if isinstance(r.get('file'),dict))
  flags=byjob[no];missing=[r for r in flags if str(r.get('status','')).lower()not in {'complete','completed','received','done','not required','n/a'}];maintenance=next((r for r in flags if 'maintenance'in str(r.get('section','')).lower()),None)
  import re
  package=next((d for d in documents if re.search(r'closeout.*(?:package|documents|docs)|(?:full|complete).*closeout',d['name'],re.I)and not re.search(r'cover|title|section',d['name'],re.I)and d['name'].lower().endswith('.pdf')),None)
  return {'id':item['id'],'number':no,'name':f.get('Title'),'stage':f.get('Stage'),'progress':number(f.get('PctComplete')),'progressAsOf':f.get('PctUpdated'),'sourceModified':f.get('Modified'),'folderPath':folder,'folderUrl':meta.get('webUrl')if meta else None,'closeoutFolderUrl':closefolder.get('webUrl')if closefolder else None,'closeoutFolderId':closefolder.get('id')if closefolder else None,'folderId':meta.get('id')if meta else None,'packageStatus':f.get('PackageStatus'),'maintenanceNeeded':maintenance in missing if maintenance else None,'items':flags,'missing':missing,'documents':documents,'package':package,'folderReason':None if meta else'Listed SharePoint job folder is missing or moved; original list path retained.'}
 with ThreadPoolExecutor(max_workers=6)as pool:rows=list(pool.map(project,jobs))
 result={'updatedAt':now,'writer':'Omni CC Parking Ingest / Closeout Jobs and Closeout Items Graph GET','cadenceHours':1,'source':'SharePoint Closeout Jobs + Closeout Items; page percentages are source values, never inferred','docs':{r['id']:r for r in rows}};write(root/'boards/operations/closeout31.json',result);return {'jobs':len(rows),'items':len(items),'withFolders':sum(bool(r['folderUrl'])for r in rows),'withCloseouts':sum(bool(r['closeoutFolderUrl'])for r in rows)}
def run(root):
 from job_money31c import run as job_money31c
 return {'warranty':warranty(root),'closeout':closeout(root),'moneyRules':job_money31c(root)}
