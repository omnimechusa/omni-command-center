"""Audit-only formatter amendment: preserve originals, verify artifacts, no resend."""
from pathlib import Path
import hashlib,json,os,sqlite3,sys
sys.path.insert(0,'C:/OmniAgent/dispatch/vendor30')
from contracts import validate
from host import Services,digest,fresh_json,now,target_path

def main():
    cfg=json.loads(Path('C:/OmniAgent/dispatch/config.json').read_text(encoding='utf-8-sig'));state=Path(cfg['stateRoot']);services=Services(cfg)
    folder=sorted(state.glob('R30-*'))[-1];run=json.loads((folder/'qualification.private.json').read_text())['run'];changes=[]
    with sqlite3.connect(state/'dispatch30.sqlite3') as db:
        db.row_factory=sqlite3.Row;rows=db.execute('SELECT * FROM jobs WHERE id LIKE ?',(run+'%',)).fetchall()
    for row in rows:
        path=Path(row['receipt']);before=path.read_bytes();value=json.loads(before.decode('utf-8'));outputs=value['outputs']
        if not any(p.startswith('[DRAFT] ') for p in outputs):validate(value,'done');continue
        job=json.loads(Path(row['source_dest']).read_text(encoding='utf-8-sig'));allowed={target_path(job,p) for p in job['outputs']};canonical=[];verified=[]
        for output in outputs:
            if not output.startswith('[DRAFT] ') or ' | https://' not in output:raise RuntimeError('Unknown historical formatter; preserve it')
            target=output[len('[DRAFT] '):].split(' | ',1)[0]
            if target not in allowed:raise RuntimeError('Historical output not in original job allowlist')
            source=Path(row['workspace'])/Path(target).name;raw=source.read_bytes();item=services.graph.get_path(target)
            record=services.graph.verify(item,target,digest(raw),len(raw));verified.append(record);canonical.append(target)
        amended={**value,'outputs':canonical};validate(amended,'done')
        archive=state/'amendments'/row['id'];archive.mkdir(parents=True,exist_ok=True)
        prior=archive/'receipt-before-path-amendment.json'
        if prior.exists():raise RuntimeError('Original receipt archive already exists; do not overwrite')
        os.rename(path,prior);fresh_json(path,amended)
        change={'at':now(),'id':row['id'],'reason':'User contract correction: done.outputs contains paths only, no human label or URL','fieldsChanged':['outputs'],'originalSHA256':digest(before),'originalReceipt':str(prior),'amendedSHA256':digest(path.read_bytes()),'verifiedArtifacts':verified,'newModelRuns':0,'newTeamsPosts':0}
        fresh_json(archive/'amendment-evidence.private.json',change);changes.append(change)
    save=folder/'path-amendments.private.json';save.write_text(json.dumps(changes,indent=2),encoding='utf-8')
    print(json.dumps({'amendedReceipts':len(changes),'originalsPreserved':True,'artifactsLiveReadbackVerified':True,'newTeamsPosts':0}))

if __name__=='__main__':main()
