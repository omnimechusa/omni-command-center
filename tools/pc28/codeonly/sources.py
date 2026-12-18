"""Single bounded read-only source check. No grant, token or business mutation."""
import contextlib
import datetime
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import sys
sys.dont_write_bytecode=True
ROOT=Path(__file__).parent.resolve()

def main():
    meta={'at':datetime.datetime.now(datetime.timezone.utc).isoformat(),'writes':False,'credentialsChanged':False,'stepAttempt':2,'priorFailure':'attempt1 syntax failed before any API call','maxFailures':2}
    try:
        sys.path.insert(0,'C:/OmniAgent/common');import bo
        rows=[];total=None
        with contextlib.redirect_stdout(io.StringIO()):
            for page in range(10):
                status,data=bo.get('/v1/employees?page='+str(page)+'&page_size=50',tries=1)
                if status!=200:break
                if not isinstance(data,dict) or not isinstance(data.get('items'),list):raise ValueError('employee_payload_shape')
                if total is None:total=data.get('totalCount')
                if not isinstance(total,int) or data.get('totalCount')!=total:raise ValueError('employee_total_missing_or_changed')
                rows.extend(data['items'])
                if len(rows)>=total:break
        complete=status==200 and total==len(rows)
        minimal=[{k:r.get(k) for k in ['id','firstName','lastName','name','email','isActive','status'] if k in r} for r in rows]
        raw=json.dumps({'checkedAt':meta['at'],'complete':complete,'activeOnly':bool(rows) and all(r.get('isActive') is True for r in rows),'totalCount':total,'rows':minimal},indent=2).encode()
        (ROOT/'private/active-employees.json').write_bytes(raw)
        meta['employees']={'HTTP':status,'rows':len(rows),'totalCount':total,'complete':complete,'itemKeys':list(rows[0]) if rows else [],'rowsWithExplicitEmail':sum(bool(r.get('email')) for r in rows),'rowsExplicitInactive':sum(r.get('isActive') is False for r in rows),'privateSHA256':hashlib.sha256(raw).hexdigest()}
    except Exception as e:meta['employees']={'available':False,'errorClass':type(e).__name__,'attempts':1}
    try:
        spec=importlib.util.spec_from_file_location('existing_selected_site_auth','C:/AI/round28/hub/infra/provision28.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
        token=m.graph_token()
        response=m.requests.get('https://graph.microsoft.com/v1.0/sites/omnimechusa.sharepoint.com:/sites/OMNI-HR',headers={'Authorization':'Bearer '+token},params={'$select':'id,displayName'},timeout=30)
        meta['OMNI_HR']={'HTTP':response.status_code,'attempts':1,'auth':'normal existing selected-site certificate helper','bodyLogged':False}
        if response.status_code==200:
            site=response.json()['id'];lst=m.requests.get('https://graph.microsoft.com/v1.0/sites/'+site+'/lists',headers={'Authorization':'Bearer '+token},params={'$select':'id,displayName'},timeout=30)
            matches=[x for x in lst.json().get('value',[]) if x.get('displayName')=='ToolAccounts'] if lst.ok else []
            meta['ToolAccounts']={'catalogHTTP':lst.status_code,'matches':len(matches)}
            if len(matches)==1:
                url='https://graph.microsoft.com/v1.0/sites/'+site+'/lists/'+matches[0]['id']+'/items?$expand=fields&$top=200';accounts=[]
                for page in range(10):
                    r=m.requests.get(url,headers={'Authorization':'Bearer '+token},timeout=30)
                    if not r.ok:break
                    d=r.json();accounts.extend({'id':x['id'],**x.get('fields',{})} for x in d.get('value',[]));url=d.get('@odata.nextLink')
                    if not url:break
                value={'checkedAt':meta['at'],'complete':r.status_code==200 and not url,'rows':accounts};blob=json.dumps(value,indent=2).encode();(ROOT/'private/tool-accounts.json').write_bytes(blob)
                meta['ToolAccounts'].update({'itemsHTTP':r.status_code,'rows':len(accounts),'complete':value['complete'],'privateSHA256':hashlib.sha256(blob).hexdigest()})
        del token
    except Exception as e:meta['OMNI_HR']={'available':False,'errorClass':type(e).__name__,'attempts':1}
    (ROOT/'evidence/source-api-availability.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf-8');print(json.dumps(meta))

if __name__=='__main__':main()
