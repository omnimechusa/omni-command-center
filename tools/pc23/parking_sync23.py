"""Add new dated project parking blocks to the existing parking ingest job."""
import json,re,hashlib,os,tempfile
from pathlib import Path
from datetime import datetime,timezone

def sync(root):
    root=Path(root);source=root/'claude/PARKING-LOT.md';target=root/'boards/parking/items.json'
    if not source.exists():return 0
    text=source.read_text(encoding='utf-8-sig');blocks=re.split(r'(?=^#{1,4}\s+20\d\d-\d\d-\d\d\b)',text,flags=re.M);added=0
    for block in blocks:
        lines=block.strip().splitlines()
        if not lines or not re.match(r'^#{1,4}\s+20\d\d-\d\d-\d\d',lines[0]):continue
        key='project-'+hashlib.sha256(block.strip().encode()).hexdigest()[:20]
        value=json.loads(target.read_text(encoding='utf-8-sig')) if target.exists() else {'docs':{}}
        if key in value['docs']:continue
        now=datetime.now(timezone.utc).isoformat();title=next((l.lstrip('-* ').strip() for l in lines[1:] if l.strip()),lines[0].lstrip('# '))
        value['docs'][key]={'title':title,'text':block.strip(),'kind':'personal' if 'personal' in lines[0].lower() else 'business','lane':'parked' if 'parked' in lines[0].lower() else 'idea','createdAt':now,'source':'claude/PARKING-LOT.md','sourceDate':re.search(r'20\d\d-\d\d-\d\d',lines[0])[0]}
        value['updatedAt']=now;target.parent.mkdir(parents=True,exist_ok=True)
        with tempfile.NamedTemporaryFile(mode='w',encoding='utf-8',dir=target.parent,delete=False) as stream:json.dump(value,stream,ensure_ascii=False);temp=stream.name
        os.replace(temp,target);added+=1
    return added
