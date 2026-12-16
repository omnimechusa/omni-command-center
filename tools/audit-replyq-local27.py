"""Agent-selected reversible exact-file OneDrive hydration diagnostic; no content writes or conflict restore."""
import json, os, subprocess, hashlib
from pathlib import Path
from datetime import datetime, timezone

base=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/boards/cc'
out=Path(__file__).resolve().parents[1]/'docs/evidence-27/compatibility-replyq-local.json'
def inspect(path,attempt=True):
    result={'path':str(path),'at':datetime.now(timezone.utc).isoformat()}
    try:
        stat=path.stat();result.update(bytes=stat.st_size,mtimeNs=stat.st_mtime_ns,attributes=stat.st_file_attributes,attributesHex=hex(stat.st_file_attributes))
        if attempt:
            raw=path.read_bytes();value=json.loads(raw.decode('utf-8-sig'))
            result.update(readable=True,sha256=hashlib.sha256(raw).hexdigest(),topType=type(value).__name__,keys=list(value) if isinstance(value,dict) else None,docsCount=len(value.get('docs',{})) if isinstance(value,dict) else None)
    except (OSError,ValueError) as error:result.update(readable=False,errorType=type(error).__name__,errno=getattr(error,'errno',None),winerror=getattr(error,'winerror',None),reason=str(error))
    return result

result={'authorization':'Agent-selected reversible local hydration within requested refresh diagnosis; no content restore. Pin suggested by coordinating agent; not an explicit user pin instruction.','before':[inspect(base/'replyq.json'),inspect(base/'replyq-packets.json')],'conflictMetadata':[inspect(p,False) for p in base.glob('replyq-DESKTOP-*.json')]}
out.write_text(json.dumps(result,indent=2))
pin=subprocess.run(['attrib','+p','-u',str(base/'replyq.json')],capture_output=True,text=True)
result['pin']={'command':['attrib','+p','-u',str(base/'replyq.json')],'exitCode':pin.returncode,'stdout':pin.stdout,'stderr':pin.stderr}
result['after']=[inspect(base/'replyq.json'),inspect(base/'replyq.json')]
out.write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
