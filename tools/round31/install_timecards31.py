"""Preserve job schedules and feed paths; add only the source employee title."""
import pathlib,datetime,ast,json,hashlib
ROOT=pathlib.Path(__file__).resolve().parents[2];target=pathlib.Path('C:/OmniAgent/maint/buildops_ui.py');text=target.read_text(encoding='utf-8-sig');old=target.read_bytes();backup=pathlib.Path('C:/OmniAgent/local/round31/timecards-before')/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True)
if '# R31-EMPLOYEE-TITLES'not in text:
 text=text.replace("('id','name','firstName','lastName','isActive')","('id','name','firstName','lastName','isActive','userTitle','isTech')",1)
 marker=" names={r['id']:name(r) for r in employees};by_event="
 if marker not in text:raise RuntimeError('Timecard source function changed')
 text=text.replace(marker," # R31-EMPLOYEE-TITLES: classify people from the actual roster, not a charged job.\n titles={r['id']:r.get('userTitle','') for r in employees}\n"+marker,1)
 marker="{'id':person,'name':names.get(person,person),'cards':{}}"
 if marker not in text:raise RuntimeError('Timecard employee source changed')
 text=text.replace(marker,"{'id':person,'name':names.get(person,person),'title':titles.get(person,''),'cards':{}}",1)
ast.parse(text);data=text.encode()
if old!=data:(backup/'buildops_ui.py').write_bytes(old);target.write_bytes(data)
assert target.read_bytes()==data
pathlib.Path('C:/OmniAgent/local/round31/timecard-source-deploy31.json').write_text(json.dumps({'file':str(target),'sha256':hashlib.sha256(data).hexdigest(),'backup':str(backup)},indent=2));print(json.dumps({'changed':old!=data,'backup':str(backup)}))
