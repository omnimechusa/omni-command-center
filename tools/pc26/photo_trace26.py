"""Index actual exported content photos; never invent a filename or replace a source ID."""
import json, os, tempfile
from pathlib import Path
from datetime import datetime, timezone

def run(root):
    folder=Path(root)/'boards/content'; target=folder/'phototrace.json'
    data=json.loads(target.read_text(encoding='utf-8-sig'))
    files=data.setdefault('files',{}); added=0
    for photo in folder.glob('photo-*'):
        if photo.suffix.lower() not in ('.jpg','.jpeg','.png','.webp') or not photo.is_file():continue
        key=photo.stem.removeprefix('photo-').lower()
        if key in files:continue
        relative='Open Construction Projects/Claude outputs/boards/content/'+photo.name
        files[key]={'item':relative,'name':photo.name,'dir':'Claude outputs/boards/content','at':datetime.fromtimestamp(photo.stat().st_mtime,timezone.utc).isoformat()}
        added+=1
    if added:
        data['updatedAt']=datetime.now(timezone.utc).isoformat()
        with tempfile.NamedTemporaryFile(mode='w',encoding='utf-8',dir=folder,delete=False) as stream:
            json.dump(data,stream,indent=1);name=stream.name
        os.replace(name,target)
    return {'added':added,'files':len(files),'source':'Existing photo-* exports only; existing source IDs preserved'}
