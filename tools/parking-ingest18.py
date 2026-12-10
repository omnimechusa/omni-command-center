"""Seed SPDB parking from the instruction copy and phone inbox. Never delete inputs."""
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re

def ingest(root):
    out=root/'boards/parking/items.json';out.parent.mkdir(parents=True,exist_ok=True)
    value=json.loads(out.read_text(encoding='utf-8-sig')) if out.exists() else {'docs':{}}
    now=datetime.now(timezone.utc).isoformat()
    source=root/'claude-code/PARKING-LOT.md';lines=source.read_text(encoding='utf-8-sig').splitlines() if source.exists() else []
    personal=False
    for line in lines:
        if line.startswith('#'):personal='personal' in line.lower()
        if not re.search(r'^\s*[-*]\s+(?:IDEA|OPEN)\b',line):continue
        key='seed-'+sha256(line.encode()).hexdigest()[:20]
        value['docs'].setdefault(key,{'title':line.strip('-* '),'text':line,'kind':'personal' if personal else 'business','lane':'idea' if 'IDEA' in line else 'parked','createdAt':now,'source':'Org Instructions PARKING-LOT'})
    inbox=root/'boards/parking/inbox';inbox.mkdir(parents=True,exist_ok=True)
    for file in sorted(inbox.iterdir()):
        if file.suffix.lower() not in {'.txt','.md'} or not file.is_file():continue
        text=file.read_text(encoding='utf-8-sig');key='phone-'+sha256((file.name+text).encode()).hexdigest()[:20]
        value['docs'].setdefault(key,{'title':text.splitlines()[0].lstrip('# ') if text else file.stem,'text':text,'kind':'personal' if 'personal' in file.name.lower() else 'business','lane':'idea','createdAt':datetime.fromtimestamp(file.stat().st_mtime,timezone.utc).isoformat(),'source':'phone note '+file.name})
    value['docs']={k:v for k,v in value['docs'].items() if not (
        k.startswith('seed-') and v.get('source')=='Org Instructions PARKING-LOT'
        and v.get('text','').startswith('Ongoing feed:'))}
    value['updatedAt']=now;tmp=out.with_suffix('.tmp');tmp.write_text(json.dumps(value,indent=1),encoding='utf-8');tmp.replace(out)
    return len(value['docs'])
if __name__=='__main__':
    root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
    print('Parking cards:',ingest(root))
