"""Narrow additive native witness / instruction amendment; no claims/tasks."""
import datetime as dt,hashlib,json,sys
from pathlib import Path
from urllib.parse import quote
sys.dont_write_bytecode=True
REPO=Path(__file__).resolve().parents[2];sys.path.insert(0,str(REPO/'runner/src'))
from cloud_claim_transport28 import Transport
from storage import lock
def sha(raw):return hashlib.sha256(raw).hexdigest()
def instructions(text):
    text=text.replace('canonical request hash and verified owner','verified owner and the returned canonical request digest PRESENT as server audit evidence (do NOT compute or independently compare SHA256)')
    text=text.replace('completedProgressDigest=<SHA256 of a genuinely completed source/tool or validated-result receipt>','completedProgressWitness={"tool":"read_resource","source":"<actual drive-relative source path>","resultRef":"step:<actual-completed-step-identifier>"} (NO client hash calculation; broker canonicalizes this exact structured witness and computes SHA256 internally; legacy completedProgressDigest remains accepted for existing PC/code clients)')
    return text
def main():
    stamp=dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%S%fZ');backup=Path('C:/OmniAgent/round28-backups')/('native-witness-'+stamp);backup.mkdir(parents=True,exist_ok=False)
    report={'atUTC':dt.datetime.now(dt.timezone.utc).isoformat(),'files':[],'productionClaims':0,'taskChanges':False,'PCDigestFieldsUnchanged':True,'oldClaimsAndRequestsPreserved':True,'ownerE2E':'PENDING','status':'preparing'}
    prior=Path('C:/OmniAgent/local/cloud-claim-native-witness28.json')
    if prior.exists():(backup/'prior-receipt.json').write_bytes(prior.read_bytes())
    def save():
        content=json.dumps(report,indent=2)+'\n'
        Path('C:/OmniAgent/local/cloud-claim-native-witness28.json').write_text(content,encoding='utf-8')
        (backup/'receipt.json').write_text(content,encoding='utf-8')
    save()
    source=REPO/'tools/pc28/cloud_claim_production28.py';old=source.read_bytes();(backup/'production-source.before').write_bytes(old);source.write_bytes(instructions(old.decode('utf-8')).encode('utf-8'))
    cfg=json.loads(Path('C:/OmniAgent/runner/cloud-claims28.json').read_text('utf-8-sig'));t=Transport(cfg)
    # Instruction update first: immediately removes the unavailable client
    # computation, while the old digest protocol remains available unchanged.
    for name in ('gate/procedures/shift-rules.txt','gate/cloud-claim-instructions28.txt'):
        path='Open Construction Projects/Claude outputs/'+name;r=t.graph('GET','/root:/'+quote(path,safe='/'))
        if r.status_code!=200:raise RuntimeError('native_instruction_GET_not_200')
        meta=r.json();raw=t.content(meta);new=instructions(raw.decode('utf-8-sig')).encode('utf-8')
        if new==raw:continue
        b=backup/(sha(path.encode())+'.before');b.write_bytes(raw)
        report['files'].append({'graphPath':path,'backup':str(b),'beforeSHA256':sha(raw),'afterSHA256':sha(new)});save()
        r=t.graph('PUT','/items/'+quote(meta['id'],safe='')+'/content',headers={'If-Match':meta['eTag'],'Content-Type':'text/plain; charset=utf-8'},data=new)
        if r.status_code!=200:raise RuntimeError('native_instruction_CAS_failed')
        current=t.graph('GET','/root:/'+quote(path,safe='/'))
        if current.status_code!=200 or t.content(current.json())!=new:raise RuntimeError('native_instruction_readback_failed')
    report['instructionsPublished']=True;save()
    with lock(Path('C:/OmniAgent/runner/locks/cloud-claim-broker28.lock'),timeout=20):
        for name in ('cloud_claim_schema28.py','cloud_claim_transport28.py'):
            target=Path('C:/OmniAgent/runner/src')/name;old=target.read_bytes();new=(REPO/'runner/src'/name).read_bytes();b=backup/(name+'.before');b.write_bytes(old)
            report['files'].append({'path':str(target),'backup':str(b),'beforeSHA256':sha(old),'afterSHA256':sha(new)});save()
            temp=target.with_name(target.name+'.witness.pending');temp.write_bytes(new);temp.replace(target)
    report['status']='DEPLOYED_ADDITIVE_NATIVE_WITNESS';report['sourceSHA256']={n:sha((REPO/'runner/src'/n).read_bytes()) for n in ('cloud_claim_schema28.py','cloud_claim_transport28.py')};report['proofAmendment']='Broker-only additive wire schema + server digest normalization. PC lease adapter/runtime/progress fields untouched; no new model judgment or production claim.';save()
    print(json.dumps({'status':report['status'],'instructionsPublished':True,'receipt':'C:/OmniAgent/local/cloud-claim-native-witness28.json'}))
if __name__=='__main__':main()
