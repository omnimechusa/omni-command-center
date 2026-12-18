"""Extend the existing QBO read session; no task, consent or account change."""
import pathlib,datetime,ast,json,hashlib
ROOT=pathlib.Path(__file__).resolve().parents[2];dest=pathlib.Path('C:/OmniAgent/qbolive');backup=pathlib.Path('C:/OmniAgent/local/round31/billing-before')/datetime.datetime.now().strftime('%Y%m%d-%H%M%S');backup.mkdir(parents=True,exist_ok=True);proof=[]
def save(file,data):
 ast.parse(data.decode('utf-8-sig'));old=file.read_bytes()if file.exists()else b''
 if old==data:return
 if old:(backup/file.name).write_bytes(old)
 file.write_bytes(data);assert file.read_bytes()==data;proof.append({'file':str(file),'sha256':hashlib.sha256(data).hexdigest()})
save(dest/'billing31.py',(ROOT/'tools/pc31/billing31.py').read_bytes());file=dest/'qbolive.py';text=file.read_text(encoding='utf-8-sig')
if '# R31-MONTHLY-BILLING'not in text:
 marker='    ar = extract_aging(ar_report, "over60")'
 if marker not in text:raise RuntimeError('QBO snapshot source changed')
 code='''    # R31-MONTHLY-BILLING: reuse this access token, preserve last good on failure.
    billing_health31 = {'ok':False,'reason':'Monthly invoice/payment pull did not finish'}
    try:
        from billing31 import pull as pull_billing31
        monthly31 = pull_billing31(access, realm, lambda a,r,e,w: query_entities(a,r,e,w,query_get=query_get), today, now_iso())
        write_snapshot(monthly31, OUTPUT.parent.parent / 'billing31.json')
        billing_health31 = {'ok':True,'at':monthly31['updatedAt']}
    except Exception as error:
        billing_health31 = {'ok':False,'reason':'Monthly invoice/payment queries failed; last good totals retained','error':type(error).__name__}
        log_error('monthly billing retained last-good: '+type(error).__name__)

'''
 text=text.replace(marker,code+marker,1);text=text.replace('return {"asOf": now_iso(), "source": "qbo-api", "ar": ar, "ap": ap,','return {"asOf": now_iso(), "source": "qbo-api", "billing31Status": billing_health31, "ar": ar, "ap": ap,',1)
save(file,text.encode());pathlib.Path('C:/OmniAgent/local/round31/billing-deploy31.json').write_text(json.dumps({'backups':str(backup),'files':proof},indent=2));print(json.dumps({'changed':len(proof),'backups':str(backup)}))
