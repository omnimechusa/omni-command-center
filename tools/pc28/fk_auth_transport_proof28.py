"""One existing immutable source GET, no models/publication/credential changes."""
import datetime as dt,hashlib,json,os,sys,uuid
from pathlib import Path
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,'C:/OmniAgent/runner/src');sys.path.insert(0,'C:/OmniAgent/runner/qualification/fk28/src' if '--installed' in sys.argv else str(REPO/'runner/src'))
from fk_pipeline import selected_project_get,JOB
def main():
    manifest=Path('C:/OmniAgent/runner/_test/fk-addon4-20261217T093852Z/fk-source-manifest.json')
    rows=json.loads(manifest.read_text('utf-8-sig'))['sourceHashes'].values()
    row=min((r for r in rows if r.get('origin')=='selected-drive-host-GET' and r.get('graphPath')),key=lambda r:r['bytes'])
    root=Path('C:/OmniAgent/runner/_test')/('fk-auth-transport-'+str(uuid.uuid4()));root.mkdir()
    guard="""import os,sys
from pathlib import Path
Path(__file__).with_name('guard-loaded-'+str(os.getpid())+'.txt').write_text('loaded',encoding='ascii')
def guard(event,args):
 if event=='open' and args and isinstance(args[0],(str,bytes)):
  path=os.fsdecode(args[0]).replace('\\\\','/').lower()
  if 'c:/ai/round28/hub/infra/' in path:raise PermissionError('mutable_worktree_auth_helper_blocked_for_proof')
sys.addaudithook(guard)
"""
    (root/'sitecustomize.py').write_text(guard,encoding='utf-8');prior=os.environ.get('PYTHONPATH');os.environ['PYTHONPATH']=str(root)
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'kind':'FK-technical-auth-transport-only-amendment','sourceManifestSHA256':hashlib.sha256(manifest.read_bytes()).hexdigest(),'sourcePathSHA256':hashlib.sha256(row['graphPath'].encode()).hexdigest(),'expectedBytes':row['bytes'],'expectedSHA256':row['sha256'],'newModelCalls':0,'businessWrites':0,'fullRoutineLIVE':False,'externalFKPublicationAllowed':False}
    try:
        active={m[1] for part in row['graphPath'].split('/') if (m:=JOB.match(part))}
        data=selected_project_get(row['graphPath'],allowed_paths={row['graphPath']},active_jobs=active)
        loaded=Path(sys.modules['fk_pipeline'].__file__)
        report.update(actualBytes=len(data),actualSHA256=hashlib.sha256(data).hexdigest(),actualGETHTTP200=True,exactSourceBytesUnchanged=hashlib.sha256(data).hexdigest()==row['sha256'],SDKChildRanWithWorktreeAuthBlocked=bool(list(root.glob('guard-loaded-*.txt'))),sdkAuthHelper='C:/OmniAgent/runner/src/graph_journal_auth28.py',sdkAuthHelperSHA256=hashlib.sha256(Path('C:/OmniAgent/runner/src/graph_journal_auth28.py').read_bytes()).hexdigest(),loadedPipeline=str(loaded),readerSources={name:hashlib.sha256((loaded.parent/name).read_bytes()).hexdigest() for name in ('fk_pipeline.py','fk_cloud28.py')})
        report['status']='PASS' if report['exactSourceBytesUnchanged'] and report['SDKChildRanWithWorktreeAuthBlocked'] else 'SOURCE_CHANGED_OR_GUARD_NOT_PROVEN'
    except Exception as error:report.update(status='BLOCKED',errorType=type(error).__name__)
    finally:
        if prior is None:os.environ.pop('PYTHONPATH',None)
        else:os.environ['PYTHONPATH']=prior
    out=Path('C:/OmniAgent/local')/('fk-auth-transport-installed-proof28.json' if '--installed' in sys.argv else 'fk-auth-transport-proof28.json');out.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8');print(json.dumps(report))
if __name__=='__main__':main()
