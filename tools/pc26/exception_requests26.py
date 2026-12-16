"""Project validated per-person requests to the owner's Bonus inbox. No API calls."""
from pathlib import Path
from datetime import datetime,timezone
import json,os,uuid
PEOPLE={'lucas':'lucas.barker@omnimechusa.com','josh':'josh.beggs@omnimechusa.com','jack':'jack@omnimechusa.com','tim':'timmitchell@omnimechusa.com'}
OWNERS={'tcm@omnimechusa.com','engineering@omnimechusa.com'}
def read(path,default):
 try:return json.loads(path.read_text(encoding='utf-8-sig'))
 except FileNotFoundError:return default
def run(root=None):
 root=Path(root or Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs')
 target=root/'boards/jobboard/exception-requests.json';old=read(target,{'requests':[]});rows={r['id']:r for r in old.get('requests',[])};rejected=0
 for person,email in {**PEOPLE,'cc':'tcm@omnimechusa.com'}.items():
  for file in (root/'boards'/person/'exception-requests').glob('*.json'):
   try:
    r=read(file,{})
    if str(uuid.UUID(file.stem))!=r.get('id') or r.get('requested_by') not in (OWNERS if person=='cc' else {email}) or r.get('status')!='pending' or r.get('review_area') not in {'Construction','Service'} or not isinstance(r.get('job'),str) or not 0<len(r['job'])<=120 or not isinstance(r.get('note'),str) or len(r['note'])>4000:raise ValueError('Invalid request identity/shape')
    datetime.fromisoformat(r['requested_at'].replace('Z','+00:00'))
    existing=rows.get(r['id'])
    if existing and existing.get('requested_by')!=r['requested_by']:raise ValueError('Request id collision')
    rows[r['id']]={**r,'source_person':person,'status':existing.get('status','pending') if existing else 'pending'}
   except (ValueError,KeyError,TypeError):rejected+=1
 for file in (root/'boards/cc/exception-decisions').glob('*.json'):
  try:
   d=read(file,{});r=rows.get(d.get('id'))
   if not r or str(uuid.UUID(file.stem))!=d.get('id') or d.get('decided_by') not in OWNERS or d.get('status') not in {'approved','denied'}:raise ValueError('Invalid decision')
   if d.get('decided_at','')>=r.get('requested_at',''):r.update(status=d['status'],decided_by=d['decided_by'],decided_at=d['decided_at'])
  except (ValueError,TypeError):rejected+=1
 body={'updatedAt':datetime.now(timezone.utc).isoformat(),'writer':'Existing Omni Parking Ingest / exception_requests26.py','requests':sorted(rows.values(),key=lambda r:r.get('requested_at',''),reverse=True),'rejectedFiles':rejected}
 target.parent.mkdir(parents=True,exist_ok=True);tmp=target.with_suffix('.r26.tmp');tmp.write_text(json.dumps(body,indent=2),encoding='utf-8');os.replace(tmp,target)
 return {'requests':len(rows),'pending':sum(r.get('status')=='pending' for r in rows.values()),'rejectedFiles':rejected,'checkedAt':body['updatedAt']}
