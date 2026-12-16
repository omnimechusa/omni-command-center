"""Publish a small shared source-status record; never grant team access to gate/."""
from datetime import datetime,timezone
from pathlib import Path
import json
try:from operating_requests26 import read,write
except ModuleNotFoundError:from pc26.operating_requests26 import read,write

def run(root):
 root=Path(root);events=[]
 def visit(value):
  if isinstance(value,dict):
   if value.get('job')=='permit-check' and value.get('status') in {'failed','done'}:events.append(value)
   for item in value.values():visit(item)
  elif isinstance(value,list):
   for item in value:visit(item)
 visit(read(root/'gate/shift-journal.json',{}))
 latest=max(events,key=lambda row:row.get('at',''),default={});failed=latest.get('status')=='failed'
 note=latest.get('note','')
 why=('The last permit-check failed while reading its project runbooks; the writer kept the last good data.' if failed and ('doc' in note.lower() or 'runbook' in note.lower()) else 'The last permit-check failed; the writer kept the last good data.' if failed else 'The permit-check writer has not published a newer snapshot.')
 result={'checkedAt':datetime.now(timezone.utc).isoformat(),'source':'permits/desk-data.json','writer':'Morning shift / permit-check (weekdays 05:30 PT)','lastWriterResult':latest.get('status','not recorded'),'lastWriterAt':latest.get('at'),'reason':why}
 write(root/'boards/permits/source-status26.json',result);return result
