"""Authoritative active-job field metadata via existing selected-site cert helper.

No credential export; metadata GET only. The worker never visits non-numbered
job roots, skipped pricing/HR/media directories, or reads any document body.
"""
import concurrent.futures
import contextlib
import datetime as dt
import importlib.util
import io
import json
from pathlib import Path
import re
import subprocess
import sys

DRIVE='b!VCLIe5VBy0mC-a2NHeazsJQaiZS1FcVOtZr6D9ctzCESTSZyOy4oTYdaKpuoncaz'
JOB=re.compile(r'^(2\d{4}|9\d{6})(?!\d)')
SKIP={'quotes','proposals and change orders','change orders','receipts and packers','bidding jobs','accounting','admin','hr','photos','field uploads','old project files','closed jobs'}
FIELD={'project manual','job manual','controls manuals','safety','sssp & fpp','kpi reports','drawings',"iom's",'submittals',"rfi's",'schedules'}
PRIVATE=re.compile(r'(?i:portal[-_ ]?logins|credentials|passwords|bonus[-_ ]?rubric|payroll|w-?9)')

def metadata_snapshot(get):
    """get accepts only host-built drive-relative folder paths, returns all pages."""
    root='Open Construction Projects';jobs=[]
    for item in get(root):
        match=JOB.match(item.get('name',''))
        if match and 'folder' in item:
            if '/' in item['name'] or '\\' in item['name']:raise ValueError('FK_cloud_job_name_invalid')
            jobs.append((match[1],item['name']))
    def walk(job):
        number,name=job;sources=[];queue=[(root+'/'+name,False)];visited=set()
        while queue:
            path,in_field=queue.pop()
            if path in visited:raise ValueError('FK_cloud_folder_cycle')
            visited.add(path)
            for item in get(path):
                child=item.get('name','')
                if not child or '/' in child or '\\' in child or child in {'.','..'}:raise ValueError('FK_cloud_child_name_invalid')
                if 'folder' in item:
                    if child.casefold() in SKIP or child.startswith('_'):continue
                    queue.append((path+'/'+child,in_field or child.casefold() in FIELD))
                elif in_field and 'file' in item and not PRIVATE.search(child) and not child.startswith('~$') and child.lower() not in {'desktop.ini','thumbs.db'}:
                    sources.append({'graphPath':path+'/'+child,'relative':(path+'/'+child)[len(root)+1:],
                      'mtime':dt.datetime.fromisoformat(item['lastModifiedDateTime'].replace('Z','+00:00')).timestamp(),
                      'bytes':item['size'],'cloudETag':item.get('eTag'),'cloudItemId':item['id']})
        return {'job':number,'folder':name,'sources':sources,'foldersListed':len(visited)}
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:rows=list(pool.map(walk,sorted(jobs,key=lambda job:job[1])))
    return {'writer':'FK_actual_selected_site_active_field_metadata_v1','checkedAt':dt.datetime.now(dt.timezone.utc).isoformat(),
       'complete':True,'jobs':rows,'sourceFiles':sum(len(row['sources']) for row in rows),'folderMetadataGETs':1+sum(row['foldersListed'] for row in rows)}

def current_snapshot():
    """SDK child owns signing/auth. Parent receives metadata only, never tokens."""
    python=Path('C:/OmniAgent/runner/.venv28/Scripts/python.exe')
    process=subprocess.run([str(python),'-B',str(Path(__file__).resolve()),'--worker'],capture_output=True,timeout=480)
    if process.returncode:
        try:
            detail=json.loads(process.stderr.decode('utf-8'));reason=detail.get('reason',detail.get('errorClass','SDK_child_failed'))
            if not re.fullmatch('[A-Za-z0-9_:]+',reason):reason='SDK_child_failed'
        except (ValueError,UnicodeError):reason='SDK_child_failed'
        raise RuntimeError('FK_authoritative_cloud_inventory_failed:'+reason)
    return json.loads(process.stdout.decode('utf-8'))

def worker():
    with contextlib.redirect_stdout(io.StringIO()),contextlib.redirect_stderr(io.StringIO()):
        sys.path.insert(0,'C:/OmniAgent/runner/src')
        from graph_journal_auth28 import graph_token
        import requests
        token=graph_token()['access_token']
    def get(path):
        if path!='Open Construction Projects' and not JOB.match(path.split('/')[1]):raise ValueError('FK_metadata_root_not_active_job')
        url='https://graph.microsoft.com/v1.0/drives/'+DRIVE+'/root:/'+requests.utils.quote(path,safe='/')+':/children?$top=200&$select=id,name,folder,file,lastModifiedDateTime,size,eTag'
        values=[];seen=set()
        while url:
            if url in seen or not url.startswith('https://graph.microsoft.com/v1.0/'):raise ValueError('FK_metadata_pagination_invalid')
            seen.add(url);response=requests.get(url,headers={'Authorization':'Bearer '+token},timeout=30)
            if response.status_code!=200:raise ValueError('FK_metadata_HTTP_'+str(response.status_code))
            data=response.json();values.extend(data['value']);url=data.get('@odata.nextLink')
        return values
    try:result=metadata_snapshot(get)
    except Exception as error:
        reason=str(error) if re.fullmatch('FK_[A-Za-z0-9_]+',str(error)) else type(error).__name__
        sys.stderr.write(json.dumps({'errorClass':type(error).__name__,'reason':reason}));raise SystemExit(2)
    del token;sys.stdout.buffer.write(json.dumps(result,ensure_ascii=False).encode('utf-8'))

if __name__=='__main__':
    sys.dont_write_bytecode=True
    if sys.argv[1:]!=['--worker']:raise SystemExit('fixed metadata worker only')
    worker()
