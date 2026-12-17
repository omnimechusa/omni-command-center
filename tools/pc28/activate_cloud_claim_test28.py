"""Amend installed broker sources; enable ONLY isolated owner-probe transport."""
import datetime as dt,hashlib,json,sys,uuid
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'runner/src'))
from storage import lock
from cloud_claim_schema28 import TEST_PREFIX
from install_cloud_claim28 import task_xml,sha,REPO
def main():
    proof=json.loads(Path('C:/OmniAgent/local/cloud-claim-final-proof28.json').read_text('utf-8-sig'))
    required=['testJournalCreated','authoritativeRead','realKVSignatureVerified','immutableConflictDenied','actualProgressRenewed','oneTestSTART','legacyTokenPreserved','remoteETagChanged','appCreatedRequestDenied']
    if not all(proof['steps'].get(k) is True for k in required) or proof['steps'].get('actualCASClaimWinners')!=1:raise ValueError('actual_isolated_proof_incomplete')
    cfg=json.loads(Path('C:/OmniAgent/runner/_test/cloud-claim-final28.json').read_text('utf-8-sig'))
    if cfg['root']!=proof['testRoot'] or not cfg['root'].startswith(TEST_PREFIX):raise ValueError('test_binding_mismatch')
    cfg.update(enabled=True,allowedOps=['probe'],maxRequests=4)
    receipt_path=Path('C:/OmniAgent/local/cloud-claim-install28.json');prior=json.loads(receipt_path.read_text('utf-8-sig'))
    snapshot=Path('C:/OmniAgent/round28-backups')/('cloud-claim-probe-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));snapshot.mkdir(parents=True,exist_ok=False)
    files=[];plans=[]
    with lock(Path('C:/OmniAgent/runner/locks/cloud-claim-broker28.lock'),timeout=.1):
        before_xml=task_xml()
        for row in prior['files']:
            target=Path(row['path']);old=target.read_bytes()
            if sha(old)!=row['afterSHA256']:raise ValueError('installed_source_changed_by_other_owner_do_not_overwrite')
            if target.name=='cc_queue_watch.py':continue
            new=(REPO/'runner/src'/target.name).read_bytes()
            if old==new:continue
            backup=snapshot/(target.name+'.before');backup.write_bytes(old)
            files.append({'path':str(target),'backup':str(backup),'backupType':'exact-before-edit','beforeSHA256':sha(old),'afterSHA256':sha(new)});plans.append((target,new))
        target=Path('C:/OmniAgent/runner/cloud-claims28.json');old=target.read_bytes();new=(json.dumps(cfg,indent=2)+'\n').encode()
        backup=snapshot/(target.name+'.before');backup.write_bytes(old)
        files.append({'path':str(target),'backup':str(backup),'backupType':'exact-before-edit','beforeSHA256':sha(old),'afterSHA256':sha(new)});plans.append((target,new))
        result={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'files':files,'scope':'isolated test namespace probe only','productionEnabled':False,'priorInstallReceipt':str(receipt_path),'taskXMLBeforeSHA256':sha(before_xml)}
        (snapshot/'amendment.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
        for target,new in plans:target.write_bytes(new)
        result.update(allFileHashesReadbackMatch=all(sha(Path(r['path']).read_bytes())==r['afterSHA256'] for r in files),taskXMLAfterSHA256=sha(task_xml()))
        result['taskDefinitionUnchanged']=result['taskXMLBeforeSHA256']==result['taskXMLAfterSHA256']
        (snapshot/'amendment.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
        Path('C:/OmniAgent/local/cloud-claim-probe-install28.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
        if not result['allFileHashesReadbackMatch'] or not result['taskDefinitionUnchanged']:raise ValueError('install_readback_mismatch')
    statepath=Path('C:/OmniAgent/local/cloud-claim-current28.json');state=json.loads(statepath.read_text('utf-8-sig'));identity=str(uuid.uuid4())
    state.update(checkedAtUTC=dt.datetime.now(dt.timezone.utc).isoformat(),exists=True,availability='ISOLATED_TEST_PROBE_ONLY_PRODUCTION_OFF',GraphETagSupported=True,GraphETagAssessment='Actual isolated concurrent CAS, immutable receipt and progress renewal readback passed; no production claim',sourceFixNeeded=True,productionReady=False,ownerCreatedM365E2E=False,brokerFocusedTestsPass=24,actualProof='C:/OmniAgent/local/cloud-claim-final-proof28.json',probeInstallReceipt='C:/OmniAgent/local/cloud-claim-probe-install28.json',implementationStatus='Existing queue source hook installed; isolated probe-only config enabled. No task fired. Await actual owner-created M365 probe and natural existing task tick. Production remains blocked pending authoritative writer seams/current release admission/trusted Cloud receipt validation.',exactCloudCallableInterfaceOrNull={'scope':'isolated test probe only','connector':'SharePoint','dataset':'https://omnimechusa.sharepoint.com/sites/OmniMech','createOperation':'CreateFile','folderPath':'/Shared Documents/'+cfg['root']+'/requests','name':identity+'.json','body':{'schemaVersion':1,'requestId':identity,'op':'probe'},'pollOperation':'GetFileContentByPath','pollPath':'/Shared Documents/'+cfg['root']+'/receipts/'+identity+'.json','inferContentType':False,'pollTimeoutSeconds':240,'requiredCreator':'TCM or engineering through existing delegated M365 connector; payload identity forbidden','nativeWrapperToolNameVerified':False})
    statepath.write_text(json.dumps(state,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'scope':'isolated probe only','receipt':str(snapshot/'amendment.json'),'taskDefinitionUnchanged':True,'productionClaims':0,'mainNeedsOwnerM365Probe':True}))
if __name__=='__main__':main()
