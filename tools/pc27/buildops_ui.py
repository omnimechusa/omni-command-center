"""Read-only Dispatch/Labor projection using the existing bo credentials. No browser auth."""
import sys
sys.dont_write_bytecode=True
import argparse,json,urllib.request,urllib.error
from datetime import datetime,timedelta,timezone
from pathlib import Path
from urllib.parse import urlencode,urlsplit
from zoneinfo import ZoneInfo
from runtime21 import AGENT,OUTPUT,AuthExpired,atomic,fail,lock,log,read
PT=ZoneInfo('America/Los_Angeles');HOME=AGENT/'maint';CACHE=HOME/'ui-fields.json'
HOSTS={'edge.live.buildops.com','labor.live.buildops.com'}
TIME_FIELDS=('id','employeeId','initialStartTime','initialEndTime','updatedStartTime','updatedEndTime','duration','roundedDuration','rounding','managedByEmployeeId','updatedDateTime','eventId','eventType','jobId','projectId','status')

def request(bo,host,path,body=None):
 if host not in HOSTS or not path.startswith('/'):raise ValueError('buildops_host_denied')
 if body is not None and (host!='edge.live.buildops.com' or path!='/dispatch/v1/dispatch-events/search'):raise ValueError('buildops_write_denied')
 try:
  headers={'Authorization':'Bearer '+bo.tok(),'tenantId':bo._creds()['BUILDOPS_TENANT_LIVE'],'Content-Type':'application/json'}
  req=urllib.request.Request('https://'+host+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
  with urllib.request.urlopen(req,timeout=60) as response:return json.load(response)
 except urllib.error.HTTPError as error:
  if error.code in (401,403):raise AuthExpired('auth_expired') from None
  raise RuntimeError('buildops_ui_http_'+str(error.code)+'_'+path.split('?')[0]) from None

def pages(call,path,params):
 result=[];seen=set();page=0
 while True:
  value=call(path+'?'+urlencode(dict(params,page=page,page_size=100)))
  if not isinstance(value,dict) or not isinstance(value.get('items'),list):raise ValueError('labor_response_shape_changed')
  rows=value['items']
  for row in rows:
   if not row.get('id') or row['id'] in seen:raise ValueError('labor_duplicate_or_missing_id')
   seen.add(row['id']);result.append(row)
  if not value.get('links',{}).get('nextPage'):
   if value.get('totalCount',len(result))!=len(result):raise ValueError('labor_incomplete_page')
   return result
  if not rows:raise ValueError('labor_empty_continuation')
  page+=1

def epoch(value):
 if value is None or value=='':return None
 try:
  result=float(value)
  return result/1000 if result>1e11 else result
 except (ValueError,TypeError):return datetime.fromisoformat(str(value).replace('Z','+00:00')).timestamp()

def iso(value):return datetime.fromtimestamp(epoch(value),PT).isoformat() if value is not None and value!='' else None
def name(row):return row.get('name') or ' '.join(filter(None,(row.get('firstName'),row.get('lastName')))) or row['id']
def dept(value):
 value=str(value or '').replace('/Maintenance','').replace('/Maintennace','').strip()
 return value if value in ('Commercial Construction','Residential Construction','Commercial Service','Residential Service') else value

def holiday_marks39(dispatch):
 # Publish dates only. Employee lists and other absences stay private.
 counts={}
 for event in dispatch.get('nonVisitEvents',[]) or []:
  if event.get('_deleted') or event.get('isActive') is False or event.get('deletedDateTime'):continue
  if str(event.get('name','')).strip().casefold()!='holiday' or str(event.get('status','')).casefold() in ('cancelled','canceled','deleted'):continue
  start=iso(event.get('plannedStartTimeUTC'))
  if start:counts[start[:10]]=counts.get(start[:10],0)+1
 return [{'title':'Holiday','date':day,'event_type':'Holiday','assignments':count} for day,count in sorted(counts.items())]

def calendar_extras(bo,dispatch,employees,departments,events,sunday):
 from collections import Counter,defaultdict
 start=(sunday-timedelta(days=14)).date().isoformat()
 stop=(sunday+timedelta(days=35)).date().isoformat()
 if not all(isinstance(dispatch.get(k),list) for k in ('manDays','visits','nonVisitEvents')):raise ValueError('dispatch incomplete')
 status,value=bo.get('/v1/payroll-hour-types',tries=1)
 if status!=200 or len(value['items'])!=value['totalCount']:raise ValueError('hour types incomplete')
 types={r['id']:r['hourTypeAbbreviation'] for r in value['items']}
 names={r['id']:name(r)for r in employees}
 counts=defaultdict(Counter);marked=set()
 regular=defaultdict(Counter);weeks=defaultdict(set)
 for visit in events:
  day=visit['scheduled_local'][:10]
  if day>=sunday.date().isoformat():continue
  for worker in visit['people']:
   for lane in ('Construction','Service'):
    if visit['department'].endswith(lane) or lane=='Service' and visit['department']=='Maintenance':
     regular[worker['id']][lane]+=1
     weeks[worker['id']].add(datetime.fromisoformat(day).isocalendar()[:2])
 lanes={'Construction':[],'Service':[]}
 for v in events:
  if start<=v['scheduled_local'][:10]<stop:
   for person in v['people']:
    for lane in lanes:
     if v['department'].endswith(lane):counts[person['id']][lane]+=1
 for r in dispatch['nonVisitEvents']:
  if r.get('_deleted') or r.get('deletedDateTime') or r.get('isActive') is False or r.get('cancelled') or str(r.get('status')).lower() in ('cancelled','canceled','deleted'):continue
  title=str(r.get('name') or '').strip()
  holiday=title.casefold()=='holiday'
  when=iso(r['plannedStartTimeUTC'])
  if not start<=when[:10]<stop:continue
  person=r.get('employeeId') or r.get('assignedEntityId')
  label=names[person]
  if label.upper().strip()=='UNASSIGNED PROJECTS':continue
  tag=types[r['payrollHourTypeId']] if r.get('payrollHourTypeId') else None
  entry=dict(name=label,start=when,end=iso(r['plannedEndTimeUTC']),type=tag if tag in ('PTO','UPTO') else title or 'Non-billable')
  choices=counts[person].most_common()
  dep=choices[0][0] if choices and (len(choices)==1 or choices[0][1]>choices[1][1]) else dept(departments.get(r.get('departmentId')))
  if holiday:
   key=(person,when[:10])
   if key in marked:continue
   home=dept(departments.get(r.get('departmentId')))
   lane=next((k for k in lanes if home.endswith(k)),None)
   if not lane:
    # Office/Overhead includes field staff. Require recurring dispatch history.
    if len(weeks[person])<4:continue
    lane=regular[person].most_common(1)[0][0]
   marked.add(key)
   lanes[lane].append(dict(entry,type='Holiday'))
   continue
  for lane in [k for k in lanes if dep.endswith(k)] or lanes:lanes[lane].append(entry)
 return dict(fromDay=start,until=stop,nonBillable=lanes)

def normalize_dispatch(payload,employees,departments,projects,jobs):
 names={r['id']:name(r) for r in employees};result=[]
 for kind in ('manDays','visits'):
  for row in payload.get(kind,[]):
   if row.get('_deleted') or row.get('deletedDateTime') or row.get('isActive') is False:continue
   if kind=='manDays':
    ids={row.get('employeeId')}|{r.get('employeeId') for r in row.get('manDayEmployees',[]) if r.get('status') not in ('Cancelled','Canceled')}
    start=row.get('startDateTime');end=row.get('endDateTime');project=projects.get(row.get('projectId'),{})
    number=row.get('projectNumber') or project.get('number');title=row.get('projectName') or project.get('name');job={};dep=departments.get(row.get('departmentId'))
    if not dep:
     project_department=project.get('department');dep=project_department.get('name') or project_department.get('tagName') if isinstance(project_department,dict) else project_department
   else:
    ids={row.get('technicianId')}|{r.get('mappedEntityId') for key in ('primaryTechs','extraTechs') for r in (row.get(key) or {}).get('items',[])}|{r.get('employee',{}).get('id') for r in (row.get('schedules') or {}).get('items',[]) if r.get('status') not in ('Cancelled','Canceled')}
    job=row.get('job') or {};job=dict(jobs.get(job.get('id'),{}),**job);start=row.get('scheduledFor');end=None
    # Dispatch publishes a duration for service visits, not a planned endTime (actual work).
    import re
    duration=re.fullmatch(r'([\d.]+) minutes',str(row.get('minimumDuration','')))
    if duration and start is not None:end=epoch(start)+float(duration[1])*60
    number=job.get('jobNumber') or job.get('customIdentifier');title=job.get('jobName') or job.get('customerPropertyName') or (job.get('property') or {}).get('companyName') or ('Job #'+str(number or 'unavailable'));dep=row.get('departmentName') or departments.get(row.get('departmentId'))
   if not start:raise ValueError('dispatch_scheduled_start_missing')
   if not dep:raise ValueError('dispatch_department_unresolved')
   ids.discard(None);ids.discard('')
   result.append({'id':row['id'],'event_type':'ProjectVisit' if kind=='manDays' else 'JobVisit','job_id':job.get('id'),'project_id':row.get('projectId'),'job_number':number,'job_name':title,'department':dept(dep),'scheduled_local':iso(start),'scheduled_end_local':iso(end),'scheduled_hours':(epoch(end)-epoch(start))/3600 if end is not None else None,'people':[{'id':i,'name':names.get(i,i)} for i in sorted(ids)],'description':'\n\n'.join(dict.fromkeys(x for x in [row.get('description'),job.get('issueDescription')] if x)),'status':row.get('status'),'visit_number':row.get('visitNumber'),'customer':job.get('customerName'),'property':(job.get('property') or {}).get('companyName'),'on_route':row.get('onRoute'),'delayed':row.get('delayed'),'delay_reason':row.get('delayedReason'),'on_hold':row.get('onHold'),'hold_reason':row.get('onHoldReason'),'start':row.get('startTime'),'end':row.get('endTime'),'tech_report':row.get('techReport'),'minimum_duration_raw':row.get('minimumDuration'),'actual_duration_raw':row.get('actualDuration'),'report_links':[]})
 return result

def event_types(people,dispatch):
 labels={}
 for event in dispatch.get('nonVisitEvents',[]):
  name=str(event.get('name') or '').strip().lower()
  kind=next((v for token,v in [('upto','UPTO'),('unpaid','UPTO'),('pto','PTO'),('holiday','Holiday'),('parts','Parts run'),('supply pickup','Parts run'),('time off','Time off'),('vacation','Vacation'),('sick','Sick time'),('orientation','Orientation'),('training','Training'),('meeting','Meeting')] if token in name),'Non-job time')
  if event.get('id'):labels[event['id']]=kind
 for person in people:
  for card in person.get('cards',[]):
   for row in card.get('rows',[]):
    if row.get('action')=='NonBillableEvent':row['event_type']=labels.get(row.get('event_id'),'Non-job time')
 return people

def timecards(entries,payroll,events,employees,index):
 names={r['id']:name(r) for r in employees};by_event={v['id']:v for v in events};allocated={};people={}
 for row in payroll:allocated.setdefault(row['timeEntryId'],[]).append(row)
 for entry in entries:
  if entry.get('initialEndTime') is None or entry.get('updatedEndTime') is None:continue # active clock is not a finished card
  person=entry['employeeId'];event=by_event.get(entry.get('eventId'));initial_start=epoch(entry['initialStartTime']);initial_end=epoch(entry['initialEndTime']);start=epoch(entry['updatedStartTime']);end=epoch(entry['updatedEndTime'])
  if min(initial_end-initial_start,end-start)<0:raise ValueError('labor_negative_interval')
  day=datetime.fromtimestamp(start,PT).date();week=day-timedelta(days=(day.weekday()+1)%7)
  paid=sum(float(r['duration']) for r in allocated[entry['id']]) if entry['id'] in allocated else None;duration=float(entry['duration'])
  assignment_matches=bool(event and any(p['id']==person for p in event['people']))
  if event and (entry.get('projectId')!=event.get('project_id') or entry.get('jobId')!=event.get('job_id')):raise ValueError('time_entry_dispatch_entity_mismatch')
  job=next((j for j in index.get('jobs',[]) if j.get('jobId')==entry.get('jobId') and entry.get('jobId')),{});number=event.get('job_number') if event else job.get('jobNumber')
  links=[{'url':r.get('url'),'id':r.get('id')} for r in index.get('reports',[]) if r.get('url') and entry.get('jobId') and r.get('jobId')==entry['jobId'] and str(r.get('date',''))[:10]==day.isoformat() and str(r.get('author','')).strip().casefold()==names.get(person,'').casefold()]
  actor=entry.get('managedByEmployeeId');changed=initial_start!=start or initial_end!=end
  row={'id':entry['id'],'work_date':day.isoformat(),'job_number':number,'job_id':entry.get('jobId'),'job_name':event.get('job_name') if event else job.get('property'),'department':event.get('department') if event else dept(job.get('department')),'reported_hours':duration/3600,'recorded_start':iso(start),'recorded_end':iso(end),'clocked_start':iso(initial_start),'clocked_end':iso(initial_end),'clocked_hours':(initial_end-initial_start)/3600,'changed_hours':(end-start)/3600,'timestamps_changed':changed,'delta_minutes':((end-start)-(initial_end-initial_start))/60,'allocated_hours':paid/3600 if paid is not None else None,'variance':duration!=paid if paid is not None else None,'variance_text':("Doesn't match with the "+format(paid/3600,'.2f')+'h allocated in payroll hour types.') if paid is not None and duration!=paid else 'Matches allocated payroll hours' if paid is not None else 'No payroll allocation recorded','variance_basis':'Exact BuildOps duration vs linked payroll-hour duration; no tolerance or threshold.','editor_id':actor,'editor_name':names.get(actor),'edited_at':entry.get('updatedDateTime'),'scheduled_hours':event.get('scheduled_hours') if assignment_matches else None,'schedule_status':'linked_dispatch_event' if assignment_matches else 'Dispatch assignment differs from time-entry employee' if event else 'No linked scheduled dispatch event','scheduled_start':event.get('scheduled_local') if assignment_matches else None,'scheduled_end':event.get('scheduled_end_local') if assignment_matches else None,'event_id':entry.get('eventId'),'visit_reports':links,'action':entry.get('eventType')}
  cards=people.setdefault(person,{'id':person,'name':names.get(person,person),'cards':{}})['cards'];key=week.isoformat()
  card=cards.setdefault(key,{'id':person+':'+key,'period_start':key,'period_end':(week+timedelta(days=6)).isoformat(),'rows':[],'received':None,'source_url':'https://live.buildops.com/timesheets?'+urlencode({'employeeId':person,'view':'week'}),'source_file':None})
  card['rows'].append(row)
  if entry.get('updatedDateTime') and (not card['received'] or entry['updatedDateTime']>card['received']):card['received']=entry['updatedDateTime']
 for person in people.values():person['cards']=sorted(person['cards'].values(),key=lambda c:c['period_start'],reverse=True)[:11]
 return sorted(people.values(),key=lambda p:p['name'])

def collect(bo,now=None,requester=None,days=77,raw_target=None):
 now=now or datetime.now(PT);call=requester or (lambda host,path,body=None:request(bo,host,path,body))
 # Existing read-only public client supplies the employee id/name space; no new auth path.
 employees=[];page=0
 while True:
  status,value=bo.get('/v1/employees?'+urlencode({'page':page,'page_size':100}),tries=1)
  if status in (401,403) or (status==0 and any(k in str(value).lower() for k in ('http error 401','http error 403','invalid_client','invalid_grant'))):raise AuthExpired('auth_expired')
  if status!=200:raise RuntimeError('employees_http_'+str(status))
  rows=value.get('items',[]) if isinstance(value,dict) else value
  employees.extend({k:r.get(k) for k in ('id','name','firstName','lastName','isActive','userTitle')} for r in rows)
  if not rows or not isinstance(value,dict) or len(employees)>=value.get('totalCount',len(employees)):break
  page+=1
 start=(now-timedelta(days=days)).replace(hour=0,minute=0,second=0,microsecond=0);start-=timedelta(days=(start.weekday()+1)%7)
 end=(now+timedelta(days=7)).replace(hour=0,minute=0,second=0,microsecond=0);end-=timedelta(days=(end.weekday()+1)%7)
 dispatch_end=end+timedelta(days=28)
 body={'techIds':[r['id'] for r in employees],'startDateTime':int(start.timestamp()),'endDateTime':int(dispatch_end.timestamp())-1,'startDateTimeInCompanyTimezone':int(start.timestamp()),'endDateTimeInCompanyTimezone':int(dispatch_end.timestamp())-1}
 dispatch=call('edge.live.buildops.com','/dispatch/v1/dispatch-events/search',body)
 raw=read(AGENT/'scorecard/work/raw.json');departments={r['id']:r.get('tagName') or r.get('name') for r in raw['departments']};projects={r['id']:r for r in raw['projects']};jobs={r['id']:r for r in raw['jobs']}
 events=normalize_dispatch(dispatch,employees,departments,projects,jobs);entries=[];payroll=[]
 for employee in employees:
  ident=employee['id'];get=lambda path:call('labor.live.buildops.com',path)
  cursor=start
  while cursor<end:
   stop=min(cursor+timedelta(days=28),end) # Labor explicitly limits each request to 31 days.
   params={'dateStart':cursor.astimezone(timezone.utc).isoformat(),'dateEnd':(stop-timedelta(milliseconds=1)).astimezone(timezone.utc).isoformat()}
   entries.extend({k:r.get(k) for k in TIME_FIELDS} for r in pages(get,'/v1/time-entries/employee/'+ident+'/datetimerange',params))
   payroll.extend({k:r.get(k) for k in ('id','timeEntryId','duration')} for r in pages(get,'/v1/payroll-hour-entries/employee/'+ident+'/datetimerange/',params))
   cursor=stop
 if raw_target:atomic(raw_target,{'entries':entries,'payroll':payroll,'events':events,'employees':employees,'source_updated_at':now.isoformat()})
 index=read(OUTPUT/'boards/service/jobs-index.json')
 return {'version':1,'source_updated_at':now.isoformat(),'events':events,'calendar':calendar_extras(bo,dispatch,employees,departments,events,end-timedelta(days=7)),'markouts':holiday_marks39(dispatch),'people':event_types(timecards(entries,payroll,events,employees,index),dispatch),'source':'BuildOps Dispatch search and Labor time-entry/payroll records; existing hourly PC pull; no rates or GPS exported'}

def run(dry=False,target=None):
 if dry:
  print('WOULD reuse bo auth once in memory; read employee roster; POST read-only Dispatch search for all employees/11 prior weeks plus current week; GET paginated Labor initial/updated entries and linked payroll allocations per employee; exact-id schedule joins and editor lookup; preserve good cache on failure; no schedule/auth/write in dry-run.');return 0
 target=target or CACHE
 if target!=CACHE and not target.resolve().is_relative_to((AGENT/'round21-proof').resolve()):raise ValueError('private_proof_path_required')
 with lock(AGENT/'buildops-ui'):
  sys.path.insert(0,str(AGENT/'common'));import bo
  value=collect(bo,raw_target=target.with_suffix('.source.json') if target!=CACHE else None);changed=atomic(target,value);log(AGENT/'buildops-ui',f'UI fields captured; {len(value["events"])} dispatch events; {len(value["people"])} people; changed={changed}; no source mutation')
 return 0
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--dry-run',action='store_true');p.add_argument('--output',type=Path);a=p.parse_args()
 try:sys.exit(run(a.dry_run,a.output))
 except Exception as error:
  if not a.dry_run and not a.output and CACHE.exists():
   previous=read(CACHE);previous['calendarFailed']=True;atomic(CACHE,previous)
  sys.exit(fail(AGENT/'buildops-ui',error,a.dry_run))
