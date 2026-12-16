"""Merge reviewed packet responses into the owner's board; no Graph/mail calls.

Decision text stays in a private input file, never in the source repository.
"""
from pathlib import Path
from datetime import datetime,timezone
import re,shutil
try:from operating_requests26 import read,write
except ModuleNotFoundError:from pc26.operating_requests26 import read,write

def has_draft(row):return bool(str(row.get('draft') or '').strip()) or any(str(o.get('text') or '').strip() for o in row.get('options') or [])

def run(root,decisions,folders=(),backup=None):
 root=Path(root);base=root/'boards/cc';queue=read(base/'replyq-packets.json',{});now=datetime.now(timezone.utc).isoformat();prepared=[];protected=[]
 for ident,decision in decisions.items():
  packet=queue.get('docs',{}).get(ident)
  if not packet:continue
  if packet.get('detailPath'):
   detail=Path(packet['detailPath'])
   expected=(base/'replyq-packet-details26').resolve()
   target=(root/detail).resolve()
   if target.parent!=expected or target.suffix!='.json':raise ValueError('Packet detail must stay in its source directory')
   packet=read(target,{})
  if decision.get('sourceHash')!=packet.get('sourceHash'):raise ValueError('Source changed; review the current packet')
  if packet.get('contextRequired') and not decision.get('sourceReviewed'):raise ValueError('Forwarded/inline source must be reviewed')
  draft=decision.get('draft','');options=decision.get('options') or []
  if len(options)>3 or any(re.search(r'\[|\]|___|\{\{',text) for text in [draft]+[o.get('text','') for o in options]):raise ValueError('Reply must contain complete readable text')
  if not draft and decision.get('needsReply') is not False:raise ValueError('A reply decision needs a filled suggestion')
  folder_path=decision.get('folderPath') or packet.get('job',{}).get('learnedFolder');matches=[f for f in folders if f.get('path')==folder_path]
  folder={'id':matches[0]['id'],'name':matches[0]['path']} if len(matches)==1 else None
  row={'imid':packet.get('imid'),'msgId':packet.get('gid'),'conversationId':packet.get('conversationId'),'subject':packet.get('subject'),
       'from':packet.get('from',{}).get('email'),'fromName':packet.get('from',{}).get('name'),'received':packet.get('received'),
       'gist':decision['gist'],'needsReply':decision.get('needsReply',True),'needsFiling':True,'draft':draft,'options':options,'questions':decision.get('questions',[]),
       'status':'open' if draft else 'no-reply-needed','draftedBy':'Codex R26 / reviewed source packets','draftedAt':now if draft else None,
       'examinedAt':now,'classification':decision.get('classification'),'voiceProfile':'tom-voice-profile.md; learned 2026-12-07T23:45-08:00',
       'sourceHash':packet['sourceHash'],'updatedAt':now}
  if folder:row.update(folder=folder,folderWhy='Reviewed packet context and an existing Outlook folder')
  prepared.append((ident,row))
 # Fetch the latest shared queue after all source/folder/decision validation.
 latest=read(base/'replyq.json',{'docs':{}});lookup={r.get('imid'):(key,r) for key,r in latest.get('docs',{}).items()};applied=[]
 if backup:
  backup=Path(backup);backup.mkdir(parents=True,exist_ok=True)
  for name in ['replyq.json','replymeta.json','replyq-packets.json']:
   path=base/name
   if path.exists():shutil.copy2(path,backup/(name+'.before-reviewed26'))
 for ident,row in prepared:
  key,old=lookup.get(row['imid'],(ident,{}))
  if has_draft(old) or old.get('editedByTom') or old.get('tomEdited') or old.get('draftId') or old.get('draftRequestId') or old.get('filedTo'):
   protected.append(ident);continue
  latest.setdefault('docs',{})[key]={**old,**row};applied.append((ident,row))
 if applied:latest['updatedAt']=now;write(base/'replyq.json',latest)
 confirmed=read(base/'replyq.json',{}).get('docs',{})
 for _,row in applied:
  if not any(r.get('imid')==row['imid'] and r.get('draft')==row['draft'] and r.get('examinedAt')==now for r in confirmed.values()):raise RuntimeError('Suggestion write readback failed')
 packets=read(base/'replyq-packets.json',queue)
 for ident,row in applied:
  current=packets.get('docs',{}).get(ident)
  if current and current.get('sourceHash')==row['sourceHash']:current.update(status='drafted' if row['draft'] else 'no-reply',examinedAt=now)
 packets['waiting']=sum(p.get('status','waiting')=='waiting' for p in packets.get('docs',{}).values());write(base/'replyq-packets.json',packets)
 receipt={'at':now,'writer':'Codex R26 / reviewed private decisions','draftsWritten':sum(bool(row['draft']) for _,row in applied),'noReplyClassifications':sum(not row['draft'] for _,row in applied),'protectedExisting':len(protected),'remainingPackets':packets['waiting'],'mailWrites':0,'graphCalls':0}
 write(base/'reply-reviewed26.json',receipt);return receipt
