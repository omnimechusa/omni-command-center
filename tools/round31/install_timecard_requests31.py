"""Deploy the narrow approval adapter/model before its existing collector."""
import pathlib,datetime,ast,json,hashlib
ROOT=pathlib.Path(__file__).resolve().parents[2];dest=pathlib.Path('C:/OmniAgent/command-center24');backup=pathlib.Path('C:/OmniAgent/local/round31/timecard-requests-before')/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True);proof=[]
for source,name in [('tools/pc31/timecard_requests31.py','timecard_requests31.py'),('lib/timecards31.js','timecards-model31.cjs'),('tools/pc27/team_requests27.py','team_requests27.py')]:
 data=(ROOT/source).read_bytes();target=dest/name;old=target.read_bytes()if target.exists()else b''
 if old==data:continue
 if name.endswith('.py'):ast.parse(data.decode('utf-8-sig'))
 if old:(backup/name).write_bytes(old)
 target.write_bytes(data);assert target.read_bytes()==data;proof.append({'file':str(target),'sha256':hashlib.sha256(data).hexdigest()})
pathlib.Path('C:/OmniAgent/local/round31/timecard-requests-deploy31.json').write_text(json.dumps({'backups':str(backup),'files':proof},indent=2));print(json.dumps({'changed':len(proof),'backups':str(backup)}))
