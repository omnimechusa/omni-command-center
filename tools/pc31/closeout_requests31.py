"""Turn one identity-checked operating request into the existing COO draft workflow."""
import pathlib,json,datetime,re,subprocess
PEOPLE={'lucas':'lucas.barker@omnimechusa.com','josh':'josh.beggs@omnimechusa.com','jack':'jack@omnimechusa.com','tim':'timmitchell@omnimechusa.com'}
def enqueue(root,request,person,model=pathlib.Path('C:/OmniAgent/command-center24/closeout-model31.cjs')):
 root=pathlib.Path(root)
 if person not in PEOPLE or set(request)!={'id','by','actor','requestedAt','status','jobId'}or request['by']!=PEOPLE[person]or request['actor']!=person or request['status']!='pending' or not re.fullmatch(r'[a-f0-9-]{36}',request['id']):raise ValueError('Closeout request identity or shape')
 at=datetime.datetime.fromisoformat(request['requestedAt'].replace('Z','+00:00'))
 if at.tzinfo is None or at>datetime.datetime.now(datetime.timezone.utc):raise ValueError('Closeout request date')
 source=json.loads((root/'boards/operations/closeout31.json').read_text(encoding='utf-8-sig'));job=source.get('docs',{}).get(request['jobId'])
 if not job:raise ValueError('Choose an existing Closeout Jobs row')
 ident='cc-closeout31-'+request['id'];code="const fs=require('fs'),m=require(process.argv[1]),v=JSON.parse(fs.readFileSync(0,'utf8'));process.stdout.write(JSON.stringify(m.job(v.row,v.actor,v.id,v.at)))";built=subprocess.run(['node','-e',code,str(model)],input=json.dumps({'row':job,'actor':request['by'],'id':ident,'at':request['requestedAt']}),text=True,capture_output=True,check=True,timeout=20);value=json.loads(built.stdout);filename=at.astimezone(datetime.timezone.utc).strftime('%Y%m%d-%H%M-')+ident+'.json';target=root/'dispatch/inbox'/filename;target.parent.mkdir(parents=True,exist_ok=True)
 existing=next((p for p in [target,root/'dispatch/running'/filename,root/'dispatch/done'/(ident+'.json')]if p.exists()),None)
 if existing:
  old=json.loads(existing.read_text(encoding='utf-8-sig'))
  if old.get('brief')and old!=value:raise ValueError('Closeout request already exists with different contents')
 else:
  with target.open('x',encoding='utf-8')as stream:json.dump(value,stream,ensure_ascii=False)
 return ident
def reconcile(root,receipt):
 root=pathlib.Path(root)
 for row in receipt.get('docs',{}).values():
  if row.get('kind')!='closeout-requests'or row.get('status')!='queued'or not re.fullmatch(r'cc-closeout31-[a-f0-9-]{36}',row.get('jobId','')):continue
  file=root/'dispatch/done'/(row['jobId']+'.json')
  if not file.exists():continue
  value=json.loads(file.read_text(encoding='utf-8-sig'))
  if value.get('id')!=row['jobId']:continue
  if value.get('status')=='done':row.update(status='applied',summary=str(value.get('summary',''))[:600],outputs=value.get('outputs',[]))
  elif value.get('status')in {'blocked','failed'}:row.update(status='rejected',reason=str(value.get('needs_tom')or value.get('summary')or'Closeout worker did not finish')[:600],outputs=value.get('outputs',[]))
