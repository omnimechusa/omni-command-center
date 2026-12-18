"""Normal PC mailgraph session; scope metadata only, isolated probe if granted.

Never reads cache/config files, logs/copies a token, requests another scope or
changes identity. This is delegated Graph proof, NOT native connector proof.
"""
import base64,datetime as dt,json,sys,uuid
from pathlib import Path
from urllib.parse import quote
sys.dont_write_bytecode=True
sys.path.insert(0,'C:/OmniAgent/common')
import mailgraph
OUTPUT=Path('C:/OmniAgent/local/cloud-claim-delegated-probe28.json')
def session_metadata(graph):
    # Internal normal-session inspection; only scp/oid leave this function.
    claims=json.loads(base64.urlsafe_b64decode(graph.session.headers['Authorization'].split(' ')[1].split('.')[1]+'==='))
    return {'scp':sorted(set(claims.get('scp','').split())),'oid':claims.get('oid')}
def main():
    state=json.loads(Path('C:/OmniAgent/local/cloud-claim-current28.json').read_text('utf-8-sig'));interface=state['exactCloudCallableInterfaceOrNull']
    root=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'))['root']
    if '/dispatch/test/claims28/' not in root:raise ValueError('isolated_probe_only')
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'nativeConnectorE2E':False,'productionJournalWrites':0,'newScopeRequests':False,'newLogin':False,'requestWritten':False}
    try:
        with mailgraph.open_graph(dry_run=False) as graph:
            metadata=session_metadata(graph);report['existingTokenScopes']=metadata['scp']
            grant=set(metadata['scp'])&{'Files.ReadWrite','Files.ReadWrite.All','Sites.ReadWrite.All'}
            if not grant:
                report.update(status='blocked-existing-normal-helper-token-has-no-file-write-grant',missingGrant='Files.ReadWrite or Files.ReadWrite.All or Sites.ReadWrite.All (no request made)')
            else:
                me=graph.request('GET','/me',params={'$select':'id,userPrincipalName'})
                if me.get('id')!='3a25348c-cf47-46fe-ba1a-dd457e6b2c97' or me.get('id')!=metadata['oid'] or me.get('userPrincipalName','').lower()!='tcm@omnimechusa.com':raise ValueError('normal_helper_identity_not_verified_owner')
                identity=str(uuid.uuid4());body={'schemaVersion':1,'requestId':identity,'op':'probe'}
                sys.path.insert(0,'C:/OmniAgent/runner/src')
                from graph_journal28 import DRIVE
                item=graph.request('PUT','/drives/'+DRIVE+'/root:/'+quote(root+'/requests/'+identity+'.json',safe='/')+':/content',payload=body,headers={'If-None-Match':'*'})
                creator=item.get('createdBy',{}).get('user',{}).get('id');modifier=item.get('lastModifiedBy',{}).get('user',{}).get('id')
                if creator!=me['id'] or modifier!=me['id']:raise ValueError('actual_Graph_creator_modifier_not_verified_owner')
                report.update(status='owner-delegated-Graph-probe-created-await-natural-task-receipt',requestWritten=True,requestId=identity,requestPath=root+'/requests/'+identity+'.json',receiptPath=root+'/receipts/'+identity+'.json',creatorVerified=True,modifierVerified=True)
    except Exception as error:report.update(status='blocked',errorType=type(error).__name__)
    OUTPUT.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({k:v for k,v in report.items() if k not in {'requestPath','receiptPath'}}))
if __name__=='__main__':main()
