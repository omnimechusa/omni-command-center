"""Inactive qualification source install. No routine/job/task binding changes."""
import ast,datetime as dt,hashlib,json,sys
from pathlib import Path
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,'C:/OmniAgent/runner/src')
from storage import lock
def sha(raw):return hashlib.sha256(raw).hexdigest()
def main():
    proof=json.loads(Path('C:/OmniAgent/local/fk-auth-transport-proof28.json').read_text('utf-8-sig'))
    if proof.get('status')!='PASS':raise ValueError('actual_transport_proof_required')
    root=Path('C:/OmniAgent/runner/qualification/fk28/src');root.mkdir(parents=True,exist_ok=True)
    backup=Path('C:/OmniAgent/round28-backups')/('fk-auth-bundle-'+dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'));backup.mkdir(parents=True,exist_ok=False)
    report={'kind':'technical-transport-only-inactive-qualification-install','newModelCalls':0,'tasksChanged':False,'businessWrites':0,'technicalTransportPASS':True,'technicalCoveragePASS':False,'fullRoutineLIVE':False,'publicationBoundary':'3c CO-only; external Field Information/Field Knowledge writes blocked. Existing Claude publisher may finish under existing procedure.','actualSourceBytesProof':'C:/OmniAgent/local/fk-auth-transport-proof28.json','liveRoutineBindingsChanged':False,'priorInstallAttempt':'No mutations: live runner/src has neither FK file. Exact replacement refused; no fabricated original backup.','files':[]}
    plans=[]
    with lock(Path('C:/OmniAgent/runner/locks/field-knowledge-delta.lock'),timeout=.1):
        for source in sorted((REPO/'runner/src').glob('fk*.py')):
            new=source.read_bytes();ast.parse(new);target=root/source.name;old=target.read_bytes() if target.exists() else None
            if source.name in {'fk_pipeline.py','fk_cloud28.py'} and b'C:/AI/round28/hub/infra/provision28.py' in new:raise ValueError('mutable_auth_dependency_not_removed')
            if old==new:continue
            path=backup/(source.name+'.before') if old is not None else None
            if path:path.write_bytes(old)
            report['files'].append({'path':str(target),'backup':str(path) if path else None,'backupType':'exact-before-edit' if path else 'new-file-no-prior-version','beforeSHA256':sha(old) if old is not None else None,'afterSHA256':sha(new)})
            plans.append((target,new))
        (backup/'amendment.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        for target,new in plans:target.write_bytes(new)
        report['allInstalledHashesMatch']=all(sha(Path(row['path']).read_bytes())==row['afterSHA256'] for row in report['files'])
        (backup/'amendment.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        Path('C:/OmniAgent/local/fk-auth-installed28.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'inactiveQualificationFilesInstalled':len(plans),'receipt':str(backup/'amendment.json'),'liveRoutineBindingsChanged':False}))
if __name__=='__main__':main()
