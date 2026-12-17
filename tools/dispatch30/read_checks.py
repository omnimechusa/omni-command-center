"""Read-only existing-auth verification. No interactive auth or write endpoints."""
from pathlib import Path
import argparse,json,sys

def sent(marker,since):
    sys.path.insert(0,'C:/OmniAgent/common')
    import mailgraph,requests
    token=mailgraph._token(interactive=False)
    url='https://graph.microsoft.com/v1.0/me/mailFolders/sentitems/messages'
    params={'$filter':'sentDateTime ge '+since,'$select':'subject,sentDateTime','$top':100}
    inspected=matched=pages=0
    while url and pages<20:
        if not url.startswith('https://graph.microsoft.com/v1.0/'):raise RuntimeError('Foreign Sent nextLink refused')
        r=requests.get(url,headers={'Authorization':'Bearer '+token},params=params,timeout=45,allow_redirects=False)
        if r.status_code!=200:raise RuntimeError('Readonly Sent HTTP '+str(r.status_code))
        data=r.json();pages+=1
        for row in data.get('value',[]):
            inspected+=1;matched+=marker.casefold() in row.get('subject','').casefold()
        url=data.get('@odata.nextLink');params=None
    return {'method':'GET only','sentInspected':inspected,'markerMatches':matched,'complete':not url,'pages':pages}

def flows(marker,since):
    sys.path.insert(0,'C:/OmniAgent/fieldknowledge')
    import flow_tom,requests
    from urllib.parse import urlparse
    base=flow_tom.base+'/70816fb1-6e27-47e0-871c-bddfd5b6b903'
    rows=flow_tom.api.call('GET',base+'/runs?api-version=2016-11-01&$top=100').get('value',[])
    matches=[]
    for row in rows:
        props=row.get('properties',{})
        if props.get('startTime','')<since:continue
        name=row['name'];detail=flow_tom.api.call('GET',base+'/runs/'+name+'?api-version=2016-11-01')
        props=detail.get('properties',{});trigger=props.get('trigger',{});uri=(trigger.get('outputsLink') or trigger.get('inputsLink') or {}).get('uri')
        payload={}
        if uri:
            u=urlparse(uri)
            if u.scheme!='https' or not (u.hostname.endswith('.logic.azure.com') or u.hostname.endswith('.powerplatform.com') or u.hostname.endswith('.powerplatformusercontent.com') or u.hostname=='api.flow.microsoft.com'):continue
            r=requests.get(uri,timeout=30,allow_redirects=False)
            if r.status_code==200:
                try:payload=r.json()
                except ValueError:pass
        encoded=json.dumps(payload)
        if marker not in encoded:continue
        actions=flow_tom.api.call('GET',base+'/runs/'+name+'/actions?api-version=2016-11-01').get('value',[])
        action_states=[{'name':a.get('name'),'status':a.get('properties',{}).get('status')} for a in actions]
        matches.append({'runId':name,'status':props.get('status'),'start':props.get('startTime'),'actions':action_states,'text':_line(payload)})
    return {'method':'GET only','matches':matches}

def _line(value):
    if isinstance(value,dict):
        if value.get('type')=='TextBlock':return value.get('text','')
        for child in value.values():
            found=_line(child)
            if found:return found
    if isinstance(value,list):
        for child in value:
            found=_line(child)
            if found:return found
    return ''

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('kind',choices=['sent','flows']);p.add_argument('--marker',required=True);p.add_argument('--since',required=True);args=p.parse_args()
    try:print(json.dumps(globals()[args.kind](args.marker,args.since)))
    except Exception as error:print(json.dumps({'errorType':type(error).__name__,'complete':False,'morning_click':'Open the existing signed-in Graph/Flow connection and restore read-only access; no sign-in was attempted.'}));sys.exit(1)
