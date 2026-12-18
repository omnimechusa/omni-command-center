"""Deploy only the new draft request adapter/model; keep PC task definitions unchanged."""
import pathlib,datetime,json,hashlib,ast
ROOT=pathlib.Path(__file__).resolve().parents[2];dest=pathlib.Path('C:/OmniAgent/command-center24');backup=pathlib.Path('C:/OmniAgent/local/round31/construction-before')/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True);proof=[]
for source,name in [('tools/pc31/closeout_requests31.py','closeout_requests31.py'),('tools/pc31/action_receipts31.py','action_receipts31.py'),('lib/closeout31.js','closeout-model31.cjs'),('tools/pc27/team_requests27.py','team_requests27.py')]:
 data=(ROOT/source).read_bytes();target=dest/name
 if target.exists()and target.read_bytes()==data:continue
 if target.exists():(backup/name).write_bytes(target.read_bytes())
 if name.endswith('.py'):ast.parse(data.decode('utf-8-sig'))
 target.write_bytes(data);assert target.read_bytes()==data;proof.append({'file':str(target),'sha256':hashlib.sha256(data).hexdigest()})
pathlib.Path('C:/OmniAgent/local/round31/construction-pc-deploy31.json').write_text(json.dumps({'backups':str(backup),'files':proof},indent=2));print(json.dumps({'changed':len(proof),'backups':str(backup)}))
