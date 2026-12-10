"""Bounded BuildOps GET enrichment. Never infer an assignee from author/audit/timesheets."""
import datetime as dt
from zoneinfo import ZoneInfo
PT=ZoneInfo('America/Los_Angeles')

def scheduled(value):
 if isinstance(value,(int,float)) and value:return dt.datetime.fromtimestamp(value/1000 if value>1e11 else value,PT)
 if isinstance(value,str) and value:
  try:
   parsed=dt.datetime.fromisoformat(value.replace('Z','+00:00'))
   return parsed.replace(tzinfo=PT) if parsed.tzinfo is None else parsed.astimezone(PT)
  except ValueError:pass
 return None

def assignment(detail):
 for key in ('assignedTechnicians','assignedEmployees','technicians','employees','assignedTo','technician'):
  if key not in detail:continue
  rows=detail[key]
  if rows is None:return 'unknown',None,'unknown'
  if not isinstance(rows,list):rows=[rows]
  if not rows:return 'unassigned',None,'unassigned'
  names=[];ids=[]
  for row in rows:
   if isinstance(row,dict):
    row=row.get('employee') or row
    name=row.get('displayName') or row.get('name') or row.get('fullName') or ' '.join(filter(None,[row.get('firstName'),row.get('lastName')]))
    if name:names.append(name)
    if row.get('id') or row.get('employeeId'):ids.append(row.get('id') or row.get('employeeId'))
  return '; '.join(names) or 'unknown',';'.join(ids) or None,'assigned' if names else 'unknown'
 name=detail.get('technicianName') or detail.get('assignedTechnicianName')
 return (name,detail.get('technicianId'),'assigned') if name else ('unknown',detail.get('technicianId'),'unknown')

def enrich_visits(visits,get,today=None):
 today=today or dt.datetime.now(PT).date();window={today,today+dt.timedelta(days=1)}
 audit={'window':[today.isoformat(),(today+dt.timedelta(days=1)).isoformat()],'detailReads':0,'assigned':0,'unassigned':0,'unknown':0,'failedReads':0}
 for visit in visits:
  when=scheduled(visit.get('scheduledFor'))
  if not when or when.date() not in window:continue
  audit['detailReads']+=1;status,detail=get('/v1/visits/'+visit['id'])
  visit['scheduledLocal']=when.isoformat(timespec='minutes')
  if status==200 and isinstance(detail,dict):name,ident,state=assignment(detail)
  else:name,ident,state='unknown',None,'unknown';audit['failedReads']+=1
  visit.update(technicianName=name,technicianId=ident,assignmentStatus=state,assignmentSource='GET /v1/visits/{id}'+(' · assigned technician not returned' if state=='unknown' else ''))
  audit[state]+=1
 return audit
