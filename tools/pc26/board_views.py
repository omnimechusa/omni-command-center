"""Presentation projections from existing local Finance/visit/timecard exports. No API pulls."""
import sys
sys.dont_write_bytecode=True
import argparse,csv,hashlib,json,math,re
from datetime import datetime,date,timedelta,timezone
from pathlib import Path
from zoneinfo import ZoneInfo
from openpyxl import load_workbook
from runtime21 import AGENT,OUTPUT,SYNC,atomic,fail,lock,log,read
HOME=AGENT/'board-views';PT=ZoneInfo('America/Los_Angeles')
DEPARTMENTS=('Commercial Construction','Residential Construction','Commercial Service','Residential Service')
def department(value):
 value=str(value or '').replace('/Maintenance','').strip()
 return value if value in DEPARTMENTS else None
def number(value):
 if value is None or isinstance(value,bool) or str(value).strip()=='':return None
 try:result=float(value)
 except (ValueError,TypeError):return None
 return result if math.isfinite(result) else None
def ratio(a,b):return round(a/b*100,2) if a is not None and b is not None and b!=0 else None
def docs(value):return [dict(row,id=key) for key,row in value.get('docs',{}).items() if isinstance(row,dict) and not row.get('_deleted')]
def local_time(value):
 if value is None or value=='':return None
 try:
  if isinstance(value,(int,float)):return datetime.fromtimestamp(value/1000 if value>1e11 else value,PT)
  parsed=datetime.fromisoformat(str(value).replace('Z','+00:00'))
  return parsed.replace(tzinfo=PT) if parsed.tzinfo is None else parsed.astimezone(PT)
 except (ValueError,TypeError,OverflowError):return None
def assignments(visit):
 if visit.get('assignmentSource','').startswith('GET /v1/visits/{id}?include=technicians'):
  return [{'id':n.strip(),'name':n.strip()} for n in str(visit.get('technicianName','')).split(';') if n.strip()] if visit.get('assignmentStatus')=='assigned' else []
 for key in ('assignedTechnicians','assignedEmployees','technicians','employees','assignedTo','technician'):
  if key not in visit:continue
  rows=visit[key];rows=rows if isinstance(rows,list) else [rows] if rows else []
  people=[]
  for person in rows:
   if not isinstance(person,dict):continue
   person=person.get('employee') or person
   name=person.get('displayName') or person.get('name') or person.get('fullName') or ' '.join(filter(None,[person.get('firstName'),person.get('lastName')]))
   if name:people.append({'id':str(person.get('id') or person.get('employeeId') or name),'name':name})
  return people
 name=visit.get('technicianName') or visit.get('assignedTechnicianName')
 if name and name.casefold() not in ('unknown','unassigned'):return [{'id':part.strip(),'name':part.strip()} for part in name.split(';') if part.strip()]
 return []
def dispatch_projection(visits,index,jobs,today):
 jobs_by_id={str(j['jobId']):j for j in index.get('jobs',[]) if j.get('jobId')}
 raw_jobs={str(j.get('id')):j for j in docs(jobs)};records=[];unknown=0
 # BuildOps Dispatch week view runs Sunday through Saturday, in Pacific time.
 start=today-timedelta(days=(today.weekday()+1)%7);end=start+timedelta(days=7)
 for visit in docs(visits):
  when=local_time(visit.get('scheduledLocal') or visit.get('scheduledFor'))
  if not when or not start<=when.date()<end:continue
  linked=jobs_by_id.get(str(visit.get('jobId')),{});raw=raw_jobs.get(str(visit.get('jobId')),{});people=assignments(visit)
  if not people and visit.get('assignmentStatus')!='unassigned':unknown+=1
  report_links=[{'id':r.get('id'),'date':r.get('date'),'author':r.get('author'),'url':r.get('url'),'text':r.get('text')} for r in index.get('reports',[]) if str(r.get('jobId'))==str(visit.get('jobId')) and str(r.get('date',''))[:10]==when.date().isoformat()]
  records.append({'id':visit['id'],'job_id':visit.get('jobId'),'visit_number':visit.get('visitNumber'),'job_number':linked.get('jobNumber') or raw.get('customIdentifier'),'job_name':raw.get('jobName') or linked.get('property') or raw.get('customerPropertyName'),'job_scope':raw.get('issueDescription'),'property':linked.get('property') or raw.get('customerPropertyName'),'customer':linked.get('customer') or raw.get('customerName'),'department':department(visit.get('departmentName')) or department(linked.get('department')),'scheduled_local':when.isoformat(),'people':people,'assignment_status':visit.get('assignmentStatus') or ('assigned' if people else 'unknown'),'assignment_source':visit.get('assignmentSource',''),'status':visit.get('status'),'description':'\n\n'.join(dict.fromkeys(x for x in [visit.get('description'),raw.get('issueDescription')] if x)),'on_route':visit.get('onRoute'),'delayed':visit.get('delayed'),'delay_reason':visit.get('delayedReason'),'on_hold':visit.get('onHold'),'hold_reason':visit.get('onHoldReason'),'start':visit.get('startTime'),'end':visit.get('endTime'),'tech_report':visit.get('techReport'),'minimum_duration_raw':visit.get('minimumDuration'),'actual_duration_raw':visit.get('actualDuration'),'report_links':report_links})
 return {'version':1,'person_layout_ready':visits.get('assignment_verified') is True and any(v['people'] for v in records),'week_start':start.isoformat(),'week_end':(end-timedelta(days=1)).isoformat(),'source_updated_at':visits.get('updatedAt'),'visits':records,'unknown_assignments':unknown,'source':'Existing maint/visits.json + service/jobs-index.json + maint/service-jobs.json; no new pull'}
def metrics_projection(summary,pl,paymix,status,today,margins=None):
 result={'version':1,'scorecard_as_of':status.get('at') or status.get('ranAt'),'departments':{},'missing':[]}
 for dep in DEPARTMENTS:
  periods={}
  for name,score_key in [('mtd','this_month'),('qtd','this_quarter'),('ytd','ytd')]:
   matches=[r for r in summary if r.get('period')==score_key and r.get('part')=='Total' and department(r.get('department'))==dep]
   if len(matches)>1:raise ValueError('duplicate_scorecard_department_period')
   row=matches[0] if matches else {};field=number(row.get('field_hours'));billed=number(row.get('billed_hours'))
   item={'billings':number(row.get('revenue')),'field_hours':field,'billed_hours':billed,'billing_efficiency_pct':ratio(billed,field),'scorecard_range':[row.get('period_start'),row.get('period_end')],'margin_dollars':None,'margin_pct':None,'margin_revenue':None,'margin_as_of':None,'margin_range':None,'margin_reason':None}
   period=pl.get('periods',{}).get(name)
   if period:
    item['margin_as_of']=period.get('asOf');item['margin_range']=period.get('dateRange')
    item['margin_reason']='Current department margins are not published yet; last Finance '+name.upper()+' P&L: '+str(period.get('dateRange'))+' as of '+str(period.get('asOf'))+'.'
   else:item['margin_reason']='Current department margins are not published yet; Finance has no '+name.upper()+' P&L export.'
   if item['margin_reason']:result['missing'].append({'department':dep,'period':name,'metric':'margin','reason':item['margin_reason']})
   periods[name]=item
  payment=[r for r in paymix.get('rows',[]) if department(r.get('department'))==dep]
  if len(payment)>1:raise ValueError('duplicate_payment_department')
  payment=payment[0] if payment else {};card=number(payment.get('card_fees'));ach=number(payment.get('ach_fees'));collected=number(payment.get('collected'));fees=card+ach if card is not None and ach is not None else None
  result['departments'][dep]={'periods':periods,'cost_to_get_paid':{'fees':round(fees,2) if fees is not None else None,'pct':ratio(fees,collected),'collected':collected,'source_window':'Existing Payment Mix export; no monthly/quarterly breakdown supplied'}}
 if margins:
  expected={'mtd':today.replace(day=1),'qtd':today.replace(month=((today.month-1)//3)*3+1,day=1),'ytd':today.replace(month=1,day=1)}
  for period,start in expected.items():
   source=margins.get('periods',{}).get(period,{})
   try:aligned=source.get('start')==start.isoformat() and start<=date.fromisoformat(source.get('end',''))<=today
   except ValueError:aligned=False
   if not aligned:continue
   for dep in DEPARTMENTS:
    incoming=source.get('departments',{}).get(dep);item=result['departments'][dep]['periods'][period]
    if not incoming:continue
    item.update(margin_dollars=number(incoming.get('margin_dollars')),margin_pct=number(incoming.get('margin_pct')),margin_revenue=number(incoming.get('income')),margin_as_of=source.get('as_of') or margins.get('asOf'),margin_range=source['start']+' through '+source['end'],margin_reason=incoming.get('reason'))
  result['missing']=[{'department':dep,'period':key,'metric':'margin','reason':item['margin_reason']} for dep,value in result['departments'].items() for key,item in value['periods'].items() if item['margin_reason']]
 result['payment_meta']=[{'label':r.get('label'),'value':r.get('value')} for r in paymix.get('meta',[]) if r.get('label') in ('Updated','Input')]
 result['method']='Billings and billed/field hours: existing Finance Scorecard Total rows. Efficiency = billed hours / field hours. Gross margin = Finance P&L Income minus Cost of Goods Sold, using its own Income denominator. Fees = existing Payment Mix card_fees + ach_fees. No rates or raw account details exported.'
 return result
def team_metrics_projection(full):
 # Finance guard: teammates may consume Scorecard + Payment Mix, never P&L-derived values.
 result={'version':1,'scorecard_as_of':full.get('scorecard_as_of'),'departments':{},'missing':[],'payment_meta':full.get('payment_meta',[]),'method':'Existing Finance Scorecard billings and billed/field hours; existing Payment Mix fees. P&L margin data is withheld by the team Finance allowlist.'}
 for dep,value in full['departments'].items():
  periods={}
  for key,item in value['periods'].items():
   period={k:item.get(k) for k in ('billings','field_hours','billed_hours','billing_efficiency_pct','scorecard_range')}
   period.update(margin_dollars=None,margin_pct=None,margin_revenue=None,margin_as_of=None,margin_range=None,margin_reason='Team Finance access is limited to Scorecard and Payment Mix; P&L margins are not fetched.')
   periods[key]=period
  result['departments'][dep]={'periods':periods,'cost_to_get_paid':{k:value['cost_to_get_paid'].get(k) for k in ('fees','pct','collected','source_window')}}
 return result

def timecard_projection(items,index,sync):
 people={};jobs_by_number={}
 for job in index.get('jobs',[]):jobs_by_number.setdefault(str(job.get('jobNumber')),[]).append(job)
 files=0
 for report in sorted(docs(items),key=lambda r:str(r.get('received','')),reverse=True):
  if report.get('kind')!='timecard':continue
  relative=Path(str(report.get('file','')).replace('\\','/'))
  allowed=OUTPUT/'boards/reports/files';path=(sync/relative).resolve()
  if not path.is_relative_to(allowed.resolve()):raise ValueError('timecard_file_outside_existing_report_folder')
  book=load_workbook(path,read_only=True,data_only=True);grouped={}
  try:
   for sheet in book:
    rows=iter(sheet.iter_rows(values_only=True));header=next(rows,None)
    if not header:continue
    labels=[str(v or '').strip() for v in header]
    required=['Day of Work Date','Employee Code','Employee Name','Duration (hrs)','Action Start Time','Action End Time','Tech Action','Project Number']
    if not all(k in labels for k in required):raise ValueError('timecard_header_changed_no_guessed_columns')
    for values in rows:
     row=dict(zip(labels,values));name=str(row.get('Employee Name') or '').strip()
     if not name:continue
     ident=str(row.get('Employee Code') or name);day=local_time(row.get('Day of Work Date'));job_number=str(row.get('Project Number') or '').strip();matches=jobs_by_number.get(job_number,[]);job=matches[0] if len(matches)==1 else None
     links=[{'id':r.get('id'),'url':r.get('url'),'date':r.get('date'),'text':r.get('text')} for r in index.get('reports',[]) if job and str(r.get('jobId'))==str(job.get('jobId')) and str(r.get('date',''))[:10]==(day.date().isoformat() if day else '') and str(r.get('author','')).strip().casefold()==name.casefold()]
     entry={'work_date':day.date().isoformat() if day else None,'job_number':job_number or None,'job_id':job.get('jobId') if job else None,'job_name':job.get('property') if job else None,'department':department(job.get('department')) if job else None,'reported_hours':number(row.get('Duration (hrs)')),'recorded_start':row.get('Action Start Time').isoformat() if isinstance(row.get('Action Start Time'),datetime) else str(row.get('Action Start Time') or ''),'recorded_end':row.get('Action End Time').isoformat() if isinstance(row.get('Action End Time'),datetime) else str(row.get('Action End Time') or ''),'action':row.get('Tech Action'),'approval':row.get('Approval Status'),'clocked_hours':None,'manual_hours':None,'manual_edit_status':'not_in_source','scheduled_hours':None,'visit_reports':links}
     grouped.setdefault(ident,{'name':name,'rows':[]})['rows'].append(entry)
  finally:book.close()
  files+=1
  for ident,group in grouped.items():
   dates_in_card=[r['work_date'] for r in group['rows'] if r['work_date']]
   card={'id':report['id'],'received':report.get('received'),'source_url':report.get('webUrl'),'source_file':report.get('file'),'period_start':min(dates_in_card) if dates_in_card else None,'period_end':max(dates_in_card) if dates_in_card else None,'rows':group['rows']}
   people.setdefault(ident,{'id':ident,'name':group['name'],'cards':[]})['cards'].append(card)
 for person in people.values():person['cards'].sort(key=lambda c:(c.get('period_end') or '',c.get('received') or ''),reverse=True)
 return {'version':1,'source_updated_at':items.get('updatedAt'),'source_reports':files,'people':sorted(people.values(),key=lambda p:p['name']),'limitations':['Original clock punches and manual-edit audit history are not included in the saved reports.','Per-person scheduled hours are not included in the saved reports.','Visit links require an exact job, work date and author match; unmatched rows retain their source workbook link.']}
def readable_dispatch27(event, metadata, index):
 linked=next((j for j in index.get('jobs',[]) if str(j.get('jobId'))==str(event.get('job_id'))),{})
 event['property']=event.get('property') or metadata.get('property') or linked.get('property')
 event['customer']=event.get('customer') or metadata.get('customer') or linked.get('customer')
 title=event.get('job_name') or '';scope=metadata.get('job_scope') or ''
 if title and (title==scope or len(title)>120 or '\n' in title or re.search(r'\bNTE\b',title,re.I)):
  event['source_job_name']=title
  event['job_name']=event.get('property') or metadata.get('job_name') or ('Job #'+str(event.get('job_number') or 'unavailable'))
  event['description']='\n\n'.join(dict.fromkeys(x for x in [event.get('description'),scope,title] if x))
 elif scope and scope!=event.get('description'):
  event['description']='\n\n'.join(dict.fromkeys(x for x in [event.get('description'),scope] if x))
 return event

def apply_ui_fields(dispatch,timecards,ui,index):
 start=date.fromisoformat(dispatch['week_start']);end=date.fromisoformat(dispatch['week_end'])
 metadata={str(v['id']):v for v in dispatch['visits']}
 events=[dict(v) for v in ui['events'] if start<=date.fromisoformat(v['scheduled_local'][:10])<=end]
 canonical={str(v['id']):v for v in dispatch['visits'] if v.get('assignment_source','').startswith('GET /v1/visits/{id}?include=technicians')}
 for event in events:
  match=canonical.get(str(event['id']))
  if match:
   event['people']=match['people'];event['assignment_status']=match['assignment_status'];event['assignment_source']='GET /v1/visits/{id}?include=technicians'
 for event in events:
  readable_dispatch27(event,metadata.get(str(event['id']),{}),index)
  event['report_links']=[{'id':r.get('id'),'date':r.get('date'),'author':r.get('author'),'url':r.get('url'),'text':r.get('text')} for r in index.get('reports',[]) if event.get('job_id') and r.get('jobId')==event['job_id'] and str(r.get('date',''))[:10]==event['scheduled_local'][:10]]
 dispatch.update(visits=events,person_layout_ready=True,unknown_assignments=sum(not v['people'] and v.get('assignment_status')!='unassigned' for v in events),source_updated_at=ui['source_updated_at'],source=ui['source'])
 # Keep original report access and older saved cards; do not add their hours to live entries.
 people=__import__('copy').deepcopy(ui['people']);by_name={}
 for person in people:by_name.setdefault(person['name'].strip().casefold(),[]).append(person)
 for legacy in timecards['people']:
  matches=by_name.get(legacy['name'].strip().casefold(),[])
  if len(matches)>1:raise ValueError('ambiguous_employee_name_for_legacy_report')
  if not matches:continue # UI roster owns operational cards; original reports remain in the saved reports view.
  person=matches[0]
  for old in legacy['cards']:
   overlap=[c for c in person['cards'] if old.get('period_end') and c['period_start']<=old['period_end'] and c['period_end']>=old.get('period_start','')]
   if len(overlap)==1:
    overlap[0].setdefault('original_reports',[]).append({'url':old.get('source_url'),'file':old.get('source_file')})
   else:person['cards'].append(old)
  person['cards'].sort(key=lambda c:(c.get('period_end') or '',c.get('received') or ''),reverse=True)
 timecards.update(people=people,source_updated_at=ui['source_updated_at'],comparison_ready=True,limitations=[],source=ui['source'])
 return dispatch,timecards

def build(output=OUTPUT,today=None,ui_source=None):
 today=today or datetime.now(PT).date();boards=output/'boards';index=read(boards/'service/jobs-index.json')
 dispatch=dispatch_projection(read(boards/'maint/visits.json'),index,read(boards/'maint/service-jobs.json'),today)
 with (boards/'finance/scorecard/summary.csv').open(encoding='utf-8-sig',newline='') as stream:summary=list(csv.DictReader(stream))
 metrics=metrics_projection(summary,read(boards/'finance/pl_class.json'),read(boards/'finance/paymix-pc.json'),read(boards/'finance/scorecard/status.json'),today,read(boards/'finance/department-margins.json') if (boards/'finance/department-margins.json').exists() else None)
 timecards=timecard_projection(read(boards/'reports/items.json'),index,SYNC)
 source=ui_source or AGENT/'maint/ui-fields.json'
 if source.exists():
  ui=read(source)
  dispatch,timecards=apply_ui_fields(dispatch,timecards,ui,index)
  dispatch['markouts']=ui.get('markouts',[])
 return {'dispatch/week.json':dispatch,'metrics/departments.json':metrics,'metrics/team-departments.json':team_metrics_projection(metrics),'timecards/people.json':timecards}
def run(dry=False,target=None,ui_source=None):
 with lock(HOME,dry):
  payloads=build(ui_source=ui_source);destination=target or OUTPUT/'boards'
  if dry:
   print('WOULD project existing local exports only: '+str(len(payloads['dispatch/week.json']['visits']))+' week visits, '+str(len(payloads['metrics/departments.json']['departments']))+' Finance departments, '+str(len(payloads['timecards/people.json']['people']))+' timecard people; 0 API pulls; no writes')
   print('WOULD show '+str(payloads['dispatch/week.json']['unknown_assignments'])+' unknown visit assignments and '+str(len(payloads['metrics/departments.json']['missing']))+' unavailable margin period/department combinations; clocked/changed comparison ready='+str(payloads['timecards/people.json'].get('comparison_ready',False)))
  else:
   changed=sum(atomic(destination/key,value) for key,value in payloads.items());log(HOME,f'projected {len(payloads)} shared views from existing files; {changed} changed; destination={destination}; 0 API pulls')
 return 0
if __name__=='__main__':
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--dry-run',action='store_true');p.add_argument('--output-dir',type=Path);p.add_argument('--ui-source',type=Path);a=p.parse_args()
 try:sys.exit(run(a.dry_run,a.output_dir,a.ui_source))
 except Exception as error:sys.exit(fail(HOME,error,a.dry_run))
