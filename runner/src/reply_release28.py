"""Read-only public client release admission; no model or business output writes."""
from datetime import datetime,timezone
import hashlib
import json
from urllib.request import Request,urlopen
from consumer28 import occurrence,latest,append_row,all_events,canonical
from journal import PT,event
from storage import update

VERSION_URL='https://omnimechusa.github.io/omni-command-center/version.json'
ASSETS=('app2.js','app18.js','app24.js','lib/command24.js')


def asset_hash(raw):
    # Public HTTP bodies are compared byte-for-byte with approved Git blobs.
    # Never strip a BOM or normalize line endings/whitespace after download.
    return hashlib.sha256(raw).hexdigest()


def read_public(url):
    request=Request(url,headers={'Cache-Control':'no-cache','Accept':'application/json,text/javascript'})
    with urlopen(request,timeout=8) as response:
        if response.geturl()!=url:raise ValueError('release_redirect_not_allowed')
        data=response.read(2*1024*1024+1)
    if len(data)>2*1024*1024:raise ValueError('release_asset_size_invalid')
    return data


def check_release(config,read=read_public):
    result={'allowed':False,'checkedAt':datetime.now(timezone.utc).isoformat(),'minimumVersion':62,
        'productionUIAccepted':False,'newModelCalls':0,'businessWrites':0}
    if not isinstance(config,dict) or config.get('minimumVersion')!=62 or config.get('versionUrl')!=VERSION_URL or set(config.get('publicGitBlobSHA256',{}))!=set(ASSETS) or config.get('assetSha256')!=config.get('publicGitBlobSHA256'):
        return {**result,'reason':'reply_release_gate_missing_or_unbound'}
    try:
        document=json.loads(read(VERSION_URL).decode('utf-8-sig'));version=document.get('version')
        if isinstance(version,bool) or not isinstance(version,int):raise ValueError('invalid_release_version')
        result['liveVersion']=version
        if version<62:return {**result,'reason':'TOM_merge_v62_required_current_client_v'+str(version)}
        if document.get('shell')!='omni-cc-v'+str(version):raise ValueError('release_shell_mismatch')
        observed={name:asset_hash(read(VERSION_URL.rsplit('/',1)[0]+'/'+name)) for name in ASSETS}
        result['observedAssetSha256']=observed
        if observed!=config['publicGitBlobSHA256']:return {**result,'reason':'live_client_assets_differ_from_reviewed_v62'}
        return {**result,'allowed':True,'productionUIAccepted':True,'reason':'live_release_and_reviewed_folder_renderers_match',
            'clientInstalledAcceptance':False}
    except Exception as error:
        return {**result,'reason':'release_GET_unavailable_or_invalid_'+type(error).__name__}


def blocked_handoff(path,job,run_id,gate,now=None):
    """An actual preflight refusal is NOT a started job or a claimed writer."""
    now=now or datetime.now(timezone.utc);day=now.astimezone(PT).date().isoformat()
    try:key=occurrence(job,day,at=now)
    except ValueError:return {'written':False,'reason':'scheduled_occurrence_not_due'}
    def add(document):
        if latest(document,key):return {'written':False,'reason':'existing_occurrence_preserved','occurrence':key}
        for row in all_events(document):
            if canonical(row.get('job',''))==canonical(job) and row.get('date')==day and not row.get('occurrence') and row.get('status') in ('started','claimed','handoff_claimed'):
                return {'written':False,'reason':'legacy_active_claim_preserved','occurrence':key}
        base=event(canonical(job),'failed',run_id,gate['reason'],now,owner='pc-codex',occurrence=key,
            sourceAudit={'releaseGate':gate},executionStarted=False,modelInvoked=False,businessWrites=0)
        append_row(document,base)
        append_row(document,{**base,'status':'handoff','handoffTo':'claude','retryPolicy':'next_Claude_first_claim_only'})
        return {'written':True,'occurrence':key,'started':False,'claimCreated':False}
    return update(path,add,default={'events':[]})
