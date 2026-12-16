"""Apply explicitly authorized two-writer compatibility repair with backups/hashes."""
from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,difflib

root=Path(__file__).resolve().parents[1]
board=root/'tools/pc26/board_views.py'
source=board.read_text(encoding='utf-8-sig')
needle="'description':visit.get('description'),'on_route'"
replacement="'description':'\\n\\n'.join(dict.fromkeys(x for x in [visit.get('description'),raw.get('issueDescription')] if x)),'on_route'"
assert source.count(needle)==1
source=source.replace(needle,replacement)
live_ui=Path('C:/OmniAgent/maint/buildops_ui.py')
ui=live_ui.read_text(encoding='utf-8-sig')
needle_ui="job.get('property',{}).get('companyName')"
assert ui.count(needle_ui)==1
ui=ui.replace(needle_ui,"(job.get('property') or {}).get('companyName')")
compile(source,str(board),'exec');compile(ui,str(live_ui),'exec')
board.write_text(source,encoding='utf-8')
(root/'tools/pc27/buildops_ui.py').write_text(ui,encoding='utf-8')
receipt={'at':datetime.now(timezone.utc).isoformat(),'authorization':'User explicitly authorized immediate two-file deployment, backups and hashes; no task changes.','files':[]}
backup_dir=Path('C:/OmniAgent/round27-backups')/('compatibility-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
backup_dir.mkdir(parents=True)
for live,text in [(Path('C:/OmniAgent/maint/board_views.py'),source),(live_ui,ui)]:
    before=live.read_bytes();backup=backup_dir/live.name;backup.write_bytes(before)
    temporary=live.with_name(live.name+'.compat27.tmp');temporary.write_text(text,encoding='utf-8');temporary.replace(live)
    receipt['files'].append({'file':str(live),'backup':str(backup),'beforeSha256':hashlib.sha256(before).hexdigest(),'afterSha256':hashlib.sha256(live.read_bytes()).hexdigest()})
patch=root/'tools/pc27/deployment.patch';content=patch.read_text()
for name,text in [('board_views.py',source),('buildops_ui.py',ui)]:
    original=(Path('C:/OmniAgent/round27-backups')/(name+'.before27')).read_text(encoding='utf-8-sig')
    diff=''.join(difflib.unified_diff(original.splitlines(True),text.splitlines(True),fromfile='before/'+name,tofile='after/'+name,n=0))
    start=content.index('--- before/'+name+'\n');end=content.find('--- before/',start+4)
    content=content[:start]+diff+('' if end<0 else content[end:])
patch.write_text(content,encoding='utf-8')
destination=root/'docs/evidence-27/compatibility-deployment.json';destination.write_text(json.dumps(receipt,indent=2))
print(json.dumps(receipt,indent=2))
