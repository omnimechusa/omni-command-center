"""Read exact Claude project runbooks into the existing SharePoint sync root.

No Claude run, project write, credential replacement or scheduled-task change.
"""
from pathlib import Path
from datetime import datetime,timezone,timedelta
import hashlib,json,os,sys

TARGETS={
 'CloseOut Documents':['skills/omni-closeout-package/SKILL.md', 'package-build-standard-v3.md', 'daikincity-library-api.md', 'manufacturer-warranty-process.md', 'STATE.md', 'tools/build_multi.py', 'tools/cover_letter.py', 'startup-commissioning-09.md', 'library-file-ops.md', 'buildops-integration.md', 'tools/build_package.py', 'tools/split_package.py', 'tools/trim_manual.py', 'tools/make_warranties.py'],
 'Permit Application Agent':['WEEKLY-CHECK-V5.md','STATE.md'],
 'BuildOps Entry & Admin':['runbook-sop-sync.md'],
 'Proposal Engine':['MASTER-INSTRUCTIONS.md','Profile-Tom.md','Profile-Lucas.md','Filing-Rules-v2.md'],
}

def atomic(path,text):
 path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
 temporary=path.with_name(path.name+'.r26.tmp')
 temporary.write_text(text,encoding='utf-8',newline='\n');os.replace(temporary,path)
 if path.read_text(encoding='utf-8')!=text:raise OSError('Project copy readback mismatch')

def publish(root,get,at=None):
 at=at or datetime.now(timezone.utc);base=Path(root)/'gate/project-docs'
 projects=get('/projects');projects=projects if isinstance(projects,list) else projects.get('projects',projects.get('data',[]))
 results=[]
 for name,names in TARGETS.items():
  try:
   matches=[p for p in projects if p.get('name')==name]
   if len(matches)!=1:raise ValueError('Project name missing or ambiguous')
   project=matches[0];ident=project.get('uuid') or project['id']
   documents=get('/projects/'+ident+'/docs');documents=documents if isinstance(documents,list) else documents.get('docs',documents.get('data',[]))
   selected=[]
   for filename in names:
    records=[d for d in documents if d.get('file_name') in (filename,'claude/'+filename)]
    if len(records)!=1 or not isinstance(records[0].get('content'),str) or not records[0]['content'].strip():raise ValueError('Required document missing, empty or ambiguous: '+filename)
    selected.append((filename,records[0]['content'],records[0].get('updated_at') or records[0].get('created_at')))
   if name=='Proposal Engine':
    info=get('/projects/'+ident)
    # Live rules are not MASTER-INSTRUCTIONS history. Preserve only project-info fields.
    safe={k:info[k] for k in ['uuid','name','description','prompt_template','instructions','updated_at'] if k in info}
    if not any(safe.get(k) for k in ['prompt_template','instructions']):raise ValueError('Live Proposal Engine instructions not returned')
    selected.append(('project-info.json',json.dumps(safe,ensure_ascii=False,indent=1),info.get('updated_at')))
   # Validate every required file before replacing any file for this project.
   files=[]
   for filename,content,source_date in selected:
    destination=base/name/filename;atomic(destination,content)
    files.append({'file':name+'/'+filename,'sha256':hashlib.sha256(content.encode('utf-8')).hexdigest(),'bytes':len(content.encode('utf-8')),'sourceDate':source_date})
   results.append({'project':name,'ok':True,'files':files})
  except Exception as error:
   results.append({'project':name,'ok':False,'error':str(error)[:250]})
 receipt={'checkedAt':at.isoformat(),'ok':all(r['ok'] for r in results),'writer':'Existing Omni shift dayplan / project_docs26.py; Claude GET only','projects':results}
 atomic(base/'manifest26.json',json.dumps(receipt,ensure_ascii=False,indent=1))
 if receipt['ok']:atomic(base/'last-success26.json',json.dumps({'at':at.isoformat()},indent=1))
 return receipt

def run(root,force=False):
 root=Path(root);at=datetime.now(timezone.utc)
 from zoneinfo import ZoneInfo
 local=at.astimezone(ZoneInfo('America/Los_Angeles'))
 try:last=datetime.fromisoformat(json.loads((root/'gate/project-docs/last-success26.json').read_text(encoding='utf-8-sig'))['at'])
 except (OSError,ValueError,KeyError):last=None
 due=not last or at-last>timedelta(hours=26) or local.hour>=18 and last.astimezone(local.tzinfo).date()!=local.date()
 if not force and not due:return {'ok':True,'skipped':'Already copied; nightly/catch-up cadence'}
 sys.path.insert(0,'C:/OmniAgent/command-center24')
 from chat_export24 import secret
 import requests
 credential=secret('TCM')
 with requests.Session() as session:
  session.cookies.set('sessionKey',credential['sessionKey'],domain='claude.ai')
  def get(path):
   response=session.get('https://claude.ai/api/organizations/'+credential['organization']+path,timeout=45,allow_redirects=False)
   if response.status_code!=200:raise RuntimeError('Claude GET '+path.split('/docs')[0]+' HTTP '+str(response.status_code))
   return response.json()
  return publish(root,get,at)

if __name__=='__main__':
 root=Path.home()/'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'
 result=run(root,'--force' in sys.argv)
 print(json.dumps({'ok':result['ok'],'projects':[{'project':r['project'],'ok':r['ok'],'files':len(r.get('files',[])),'error':r.get('error')} for r in result.get('projects',[])]}))
 sys.exit(0 if result['ok'] else 1)
