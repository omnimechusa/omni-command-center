"""Deploy only qualified additive Sales PC changes; preserve byte-for-byte backups."""
import ast,datetime,hashlib,json,pathlib,shutil
ROOT=pathlib.Path(__file__).resolve().parents[2];LOCAL=pathlib.Path('C:/OmniAgent/local/round31');stamp=datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup=LOCAL/'sales-before'/stamp;backup.mkdir(parents=True,exist_ok=True)
def digest(data):return hashlib.sha256(data).hexdigest()
receipts=[]
def deploy(target,data):
 old=target.read_bytes()if target.exists()else b''
 if old==data:return
 if old:(backup/target.name).write_bytes(old)
 ast.parse(data.decode('utf-8-sig'));target.write_bytes(data)
 if target.read_bytes()!=data:raise RuntimeError('PC deploy readback failed')
 receipts.append({'file':str(target),'before':digest(old),'after':digest(data),'backup':str(backup/target.name)if old else None})
target=pathlib.Path('C:/OmniAgent/followups/followups.py');source=target.read_text(encoding='utf-8-sig')
old='done = set(map(str, d.get("skipped_steps") or []))';new='done = set(map(str, (d.get("skipped_steps") or []) + (d.get("board_sent_steps") or [])))'
old2='step_plan(sd, set(map(str, old.get("skipped_steps") or [])))';new2='step_plan(sd, set(map(str, (old.get("skipped_steps") or []) + (old.get("board_sent_steps") or []))))'
if old not in source and new not in source:raise RuntimeError('Follow-up source changed; re-inspect before deploying')
if old2 not in source and new2 not in source:raise RuntimeError('Quote step source changed; re-inspect before deploying')
source=source.replace(old,new).replace(old2,new2);deploy(target,source.encode('utf-8'));(ROOT/'tools/pc31/followups31.py').write_bytes(target.read_bytes())
for relative in ['tools/pc31/sales_actions31.py','tools/pc27/team_requests27.py']:
 deploy(pathlib.Path('C:/OmniAgent/command-center24')/pathlib.Path(relative).name,(ROOT/relative).read_bytes())
(LOCAL/'sales-pc-deploy31.json').write_text(json.dumps({'at':stamp,'receipts':receipts},indent=2));print(json.dumps({'deployed':len(receipts),'backups':str(backup),'files':[r['file']for r in receipts]}))
