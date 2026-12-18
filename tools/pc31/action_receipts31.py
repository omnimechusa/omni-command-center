"""Publish minimal per-person action receipts; contains no requests, finance or bonus data."""
from pathlib import Path
from datetime import datetime,timezone
PEOPLE={'lucas':'lucas.barker@omnimechusa.com','josh':'josh.beggs@omnimechusa.com','jack':'jack@omnimechusa.com','tim':'timmitchell@omnimechusa.com'}
def projections(receipt):
 at=receipt.get('updatedAt') or datetime.now(timezone.utc).isoformat();result={}
 for person,email in PEOPLE.items():
  docs={}
  for key,row in receipt.get('docs',{}).items():
   prefix=person+'/'
   if not key.startswith(prefix)or row.get('actor')!=person:continue
   identity=key[len(prefix):]
   if not identity or '/'in identity:continue
   status=row.get('status','pending')
   docs[identity]={'id':identity,'by':email,'actor':person,'status':status,'complete':status in {'applied','saved','confirmed'},'at':row.get('at',at),**({'reason':str(row['reason'])[:180]}if row.get('reason')else{})}
  result[person]={'schemaVersion':31,'updatedAt':at,'writer':'Existing Parking Ingest / team_requests27.py','docs':docs}
 return result
def publish(root,receipt,write):
 for person,value in projections(receipt).items():write(Path(root)/'boards/operations/results31'/(person+'.json'),value)
