"""Pacific-day received email counts, all folders, excluding Tom's own sends.

GET-only Graph. Existing PC cadence; never sends or changes mailbox contents.
"""
from datetime import datetime,timedelta,time,timezone
from zoneinfo import ZoneInfo
from pathlib import Path
import json,os
PT=ZoneInfo('America/Los_Angeles')
def bounds(day):
 return tuple(datetime.combine(d,time(),PT).astimezone(timezone.utc).isoformat() for d in [day,day+timedelta(days=1)])
def run(mail,root,at=None):
 at=at or datetime.now(timezone.utc);today=at.astimezone(PT).date();path=Path(root)/'boards/cc/mailstats.json'
 try:document=json.loads(path.read_text(encoding='utf-8-sig'))
 except FileNotFoundError:document={'docs':{}}
 row=document.setdefault('docs',{}).setdefault('days',{});days=row.setdefault('days',{});reads=0
 for age in range(31):
  day=today-timedelta(days=age);key=day.isoformat()
  if age and isinstance(days.get(key),int):continue
  start,end=bounds(day)
  result=mail.request('GET','/me/messages',params={'$count':'true','$top':1,'$select':'id','$filter':"receivedDateTime ge "+start+" and receivedDateTime lt "+end+" and from/emailAddress/address ne 'tcm@omnimechusa.com'"},headers={'ConsistencyLevel':'eventual'})
  count=result.get('@odata.count')
  if type(count) is not int or count<0:raise ValueError('Graph did not return a verified day count; old file retained')
  days[key]=count;reads+=1
 row.update(checkedAt=at.isoformat(),writer='Existing Omni Parking Ingest / mailstats26.py GET-only')
 document['updatedAt']=at.isoformat();path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_suffix('.r26.tmp');tmp.write_text(json.dumps(document,indent=2),encoding='utf-8');os.replace(tmp,path)
 return {'checkedAt':at.isoformat(),'days':len(days),'graphReads':reads,'today':days[today.isoformat()]}
