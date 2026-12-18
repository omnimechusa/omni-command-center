"""Install source projection on the existing five-minute PC task, gated to hourly."""
import ast,datetime,json,pathlib,hashlib
ROOT=pathlib.Path(__file__).resolve().parents[2];dest=pathlib.Path('C:/OmniAgent/command-center24');backup=pathlib.Path('C:/OmniAgent/local/round31/service-before')/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True);proof=[]
def save(file,raw):
 ast.parse(raw.decode('utf-8-sig'));old=file.read_bytes()if file.exists()else b''
 if old==raw:return
 if old:(backup/file.name).write_bytes(old)
 file.write_bytes(raw);assert file.read_bytes()==raw;proof.append({'file':str(file),'sha256':hashlib.sha256(raw).hexdigest()})
save(pathlib.Path('C:/OmniAgent/common/selected_token31.py'),(ROOT/'tools/pc31/selected_token31.py').read_bytes());save(dest/'sales_actions31.py',(ROOT/'tools/pc31/sales_actions31.py').read_bytes());save(dest/'service_sources31.py',(ROOT/'tools/pc31/service_sources31.py').read_bytes());file=dest/'pc24.py';text=file.read_text(encoding='utf-8-sig')
if '# R31-SERVICE-SOURCES'not in text:
 needle="    state['checkedAt'] = stamp()"
 if needle not in text:raise RuntimeError('Existing writer entry point changed')
 addition="""    # R31-SERVICE-SOURCES: use this task; no new trigger or Claude run.
    if force or not state.get('serviceSourcesAt31') or (at-datetime.fromisoformat(state['serviceSourcesAt31'])).total_seconds()>=3600:
        try:
            from service_sources31 import run as project_service31
            state['serviceSources31']=project_service31(CO)
            state['serviceSourcesAt31']=stamp()
        except Exception as error:
            state['serviceSources31']={'ok':False,'error':type(error).__name__,'reason':str(error)[:180]}
"""
 text=text.replace(needle,addition+needle,1)
save(file,text.encode());pathlib.Path('C:/OmniAgent/local/round31/service-pc-deploy31.json').write_text(json.dumps({'backups':str(backup),'files':proof},indent=2));print(json.dumps({'changed':len(proof),'backups':str(backup)}))
