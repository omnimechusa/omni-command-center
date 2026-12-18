"""Publish only the rollover's final structured JSON, never a raw/temp directory copy."""
import json,os
from pathlib import Path

def publish_rollover(source,target,assistant_root):
 source,target,root=map(lambda p:Path(p).resolve(),(source,target,assistant_root))
 history=target.parent==root and target.name=='todo-history.json' and source.name=='todo-history.json'
 action=target.parent==root/'todo-actions' and target.suffix=='.json'
 if not(history or action):raise ValueError('Only final rollover history or To Do action JSON may be published')
 if source.is_symlink() or source.stat().st_size>5_000_000:raise ValueError('Final rollover JSON exceeds its bounded contract')
 value=json.loads(source.read_text(encoding='utf-8-sig'))
 if not isinstance(value,dict):raise ValueError('Final rollover JSON must be an object')
 if action and value.get('action') not in {'create','add','update','complete','move'}:raise ValueError('Unknown To Do action contract')
 # A typed final payload is serialized; no raw file/cache is copied to SharePoint.
 payload=json.dumps(value,ensure_ascii=False,indent=1,allow_nan=False)+'\n'
 temporary=target.with_name(target.name+'.publish31.tmp');temporary.write_text(payload,encoding='utf-8');os.replace(temporary,target)
 if target.read_text(encoding='utf-8')!=payload:raise OSError('Published rollover JSON failed exact readback')
 return target
