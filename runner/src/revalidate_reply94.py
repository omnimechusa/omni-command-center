"""Full-source regression of all 94 actual judgments; no new model/network call."""
import argparse
import copy
from datetime import datetime,timezone
import json
from pathlib import Path
import re
import subprocess
from contracts import validate_reply_batch
from policy import Blocked
from replies import folders,META,QUEUE,PACKETS,merge_candidate,render_reply
from reply_pipeline import snapshot_dependencies,voice_metrics
from reply_quality import enforce_filing,filing_search,folder_evidence,job_path,financial_packet,literal_job_numbers
from sources import Sources
from storage import atomic,encoded,digest


def latest_candidate(sources,records,envelopes,old_inventory,signature):
    """Private-only merge over latest queue; retain original record/source CAS."""
    documents={rel:sources.json(rel) for rel in (QUEUE,PACKETS,META)}
    inventory,_=folders(sources,documents[META]);by_id={v['id']:k for k,v in inventory.items()}
    views=[];rows=[];deferred=[]
    for envelope in envelopes:
        view=copy.deepcopy(envelope['source']);key=view['packetId']
        if key.startswith('replay-'):continue
        row=copy.deepcopy(next(r for r in records if r['packetId']==key))
        old=old_inventory.get(row['folderKey'])
        row['folderKey']=by_id.get(old['id'],'') if old else ''
        row=enforce_filing(row,view,inventory)
        view['folderCandidates']=filing_search(view['packet'],inventory)['candidates']
        validate_reply_batch({'records':[row],'complete':True,'blockers':[]},[view],set(inventory))
        views.append(view);rows.append(row)
    collection={'packets':views,'queue':documents[QUEUE],'meta':documents[META],
        'packetDocument':documents[PACKETS],'skipped':[],'blockers':[],
        'now':datetime.now(timezone.utc).isoformat()}
    candidate,evidence,conflicts=merge_candidate(collection,rows,documents[QUEUE],documents[PACKETS],
        'gpt-6-luna',signature,inventory,current_meta=documents[META])
    changed={r['recordId'] for r in evidence}
    preserved=all(candidate[QUEUE]['docs'].get(k)==v for k,v in documents[QUEUE].get('docs',{}).items() if k not in changed)
    if not preserved:raise Blocked('latest_queue_unrelated_record_changed')
    for rel,value in candidate.items():atomic(sources.workspace/'_test/candidate'/rel,encoded(value))
    return {'privateOnly':True,'latestQueueRecords':len(documents[QUEUE].get('docs',{})),
        'recordsMerged':len(evidence),'conflictsPreservedNotOverwritten':conflicts,
        'unrelatedRecordsPreserved':preserved,'fileCAS':{rel:sources.receipts[rel]['sha256'] for rel in documents},
        'folderInventory':len(inventory),'queueSource':sources.receipts[QUEUE],
        'productionWrites':0,'candidateRoot':str(sources.workspace/'_test/candidate')}


def app_proof(rows,app,inventory):
    source=app.read_text('utf-8')
    functions=source[source.index('function rqTpl('):source.index('V.command_email =')]
    grouping=source[source.index('  groups.forEach(gp => { const c = gp.top;'):source.index('  const gSunk =')]
    js=r'''const fs=require('fs'),vm=require('vm'),i=JSON.parse(fs.readFileSync(0,'utf8'));
const ctx={RQ:{opt:{},ans:{},edit:{},cards:{},groups:{},fe:{}},normSubj:s=>String(s||''),esc:x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),dts:()=>'',sinkBtn:()=>''};
vm.createContext(ctx);vm.runInContext(i.functions,ctx);let errors=[],proof=[],states=0;
for(const row of i.rows){ctx.c={...row,imid:row.packetId,status:'open',body:'Private full source retained separately'};
 for(let opt=0;opt<Math.max(1,row.options.length);opt++)for(const mode of ['unanswered','filled','idk']){
  ctx.RQ.opt[row.packetId]=opt;ctx.RQ.ans[row.packetId]=Object.fromEntries(row.questions.map(q=>[q.id,mode==='filled'?{v:'Confirmed facts supplied by Tom'}:mode==='idk'?{idk:true}:{}]));
  const text=vm.runInContext('rqFill(c)',ctx),greetings=text.match(/\b(?:Hi|Hey|Hello)\s+[^,\n!?]{1,36}[,!]/gi)||[];states++;
  if(greetings.length>1)errors.push({id:row.packetId,mode,opt,reason:'duplicate_greeting'});
  if(row.questions.length&&(mode==='idk'||mode==='unanswered')&&text!==row.draft)errors.push({id:row.packetId,mode,opt,reason:'IDK_or_unanswered_changed_whole_draft'});
  if(mode==='filled'&&row.questions.length&&(!text.includes('Confirmed facts supplied by Tom')||/let me check|need to confirm|I need to check/i.test(text)))errors.push({id:row.packetId,mode,opt,reason:'fill_kept_unknown_fallback'});
  const html=vm.runInContext("rqCard(c,'fixture',[])",ctx);
  if(!row.folderKey&&(/data-x="rqfile"/.test(html)||!/data-x="rqelse"/.test(html)))errors.push({id:row.packetId,mode,opt,reason:'blank_card_manual_filing_incompatible'});
  if(row.folderKey&&!/data-x="rqfile"/.test(html))errors.push({id:row.packetId,mode,opt,reason:'confident_folder_file_button_missing'});
  proof.push({packetId:row.packetId,mode,opt,text,greetings:greetings.length});
 }
 {
  ctx.groups=[{top:{...ctx.c,draftedBy:'pc-codex/gpt-6-luna'},rest:[{folder:{id:'unsafe-thread',name:'Wrong prior job'}}]}];ctx.n=0;
  ctx.learn=[{sender:'',folderId:'unsafe-sender',folderName:'Wrong learned job'}];ctx.FOLDERS_NOW=()=>[];ctx.fpPredict=()=>({folder:{id:'unsafe-guess',name:'Wrong guessed job'},why:'matched subject',alts:[]});
  vm.runInContext(i.grouping,ctx);
  if(!row.folderKey&&ctx.groups[0].top.folder?.id)errors.push({id:row.packetId,reason:'actual_UI_resurrected_history_folder'});
  if(row.folderKey&&ctx.groups[0].top.folder?.id!==row.folder.id)errors.push({id:row.packetId,reason:'actual_UI_replaced_confident_folder'});
 }
}
process.stdout.write(JSON.stringify({records:i.rows.length,states,errors,proof}));'''
    cards=[{**row,**({'folder':{'id':inventory[row['folderKey']]['id'],'name':inventory[row['folderKey']]['path']}} if row['folderKey'] else {})} for row in rows]
    r=subprocess.run(['node','-e',js],input=json.dumps({'functions':functions,'grouping':grouping,'rows':cards}),text=True,encoding='utf-8',capture_output=True,timeout=30)
    if r.returncode:raise Blocked('actual_app_replay_failed:'+r.stderr[:1100])
    return json.loads(r.stdout)


def current_wrapper_proof(rows,envelopes,inventory,signature,work):
    packets={e['source']['packetId']:e['source']['packet'] for e in envelopes}
    cards=[{**r,'subject':packets[r['packetId']].get('subject',''),
        'conversationId':packets[r['packetId']].get('conversationId',''),
        **({'folder':{'id':inventory[r['folderKey']]['id'],'name':inventory[r['folderKey']]['path']}} if r['folderKey'] else {})} for r in rows]
    script=Path(__file__).resolve().parents[1]/'tests/replay_reply_ui28.cjs'
    result=subprocess.run(['node',str(script)],input=json.dumps({'cards':cards,'signature':signature}),
        text=True,encoding='utf-8',capture_output=True,timeout=90)
    if result.returncode:raise Blocked('actual_current_wrapper_browser_replay_failed:'+result.stderr[:1200])
    value=json.loads(result.stdout);atomic(work/'current-wrapper-browser.private.json',encoded(value))
    return value


def run(prior,corrections,output_root,skills):
    prior=Path(prior);corrections=Path(corrections)
    work=Path('C:/OmniAgent/runner/_test')/('reply94-addon4-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
    sources=Sources(output_root,work);deps=snapshot_dependencies(sources,skills)
    inv_source=Sources(prior/'inventory-source/staged/files',work/'inventory-source')
    inventory,_=folders(inv_source,inv_source.json(META))
    originals=json.loads((prior/'all-adjudications.private.json').read_text('utf-8'))
    changes={r['packetId']:r for r in json.loads((corrections/'model_drafts/all-validated-records.json').read_text('utf-8'))}
    records=[];comparisons=[];errors=[];envelopes=[]
    for value in originals:
        key=value['packetId'];path=corrections/'source-packets'/(key+'.json')
        if not path.exists():path=prior/'source-packets'/(key+'.json')
        envelope=json.loads(path.read_text('utf-8'));view=envelope['source'];old=changes.get(key,value['record']);packet=view['packet']
        view['folderCandidates']=filing_search(packet,inventory)['candidates']
        row=enforce_filing(old,view,inventory)
        if not packet.get('body') or view.get('missingSources'):errors.append({'packetId':key,'reason':'missing_full_source'})
        try:validate_reply_batch({'records':[row],'complete':True,'blockers':[]},[view],set(inventory))
        except Blocked as e:errors.append({'packetId':key,'reason':str(e)})
        folder=inventory.get(row['folderKey']);proof=folder_evidence(packet,folder,inventory) if folder else {'allowed':True,'kind':'below-confidence-blank'}
        if folder and not proof['allowed']:errors.append({'packetId':key,'reason':'unsupported_folder'})
        if folder and job_path(folder) and financial_packet(packet) and not literal_job_numbers(packet):errors.append({'packetId':key,'reason':'billing_job_without_literal_job_number'})
        if any(old[k]!=row[k] for k in ('needsReply','gist','draft')):errors.append({'packetId':key,'reason':'unapproved_nonfiling_substance_change'})
        records.append(row);envelopes.append(envelope)
        comparisons.append({'packetId':key,'sourcePacket':str(path),'sourcePacketSha256':digest(path.read_bytes()),
            'oldFolderKey':old['folderKey'],'folderKey':row['folderKey'],'folderPath':folder['path'] if folder else '',
            'proof':proof,'needsReplyPreserved':old['needsReply']==row['needsReply'],'draftPreserved':old['draft']==row['draft'],
            'fullSourceCharacters':len(packet.get('body','')),'financial':financial_packet(packet),
            'questions':len(row['questions']),'questionAnchorWholeDraft':all(q['anchorText']==row['draft'] for q in row['questions'])})
        atomic(work/'source-packets'/(key+'.json'),encoded(envelope))
        if len(records)%20==0:print(json.dumps({'reviewedFullSources':len(records),'of':94}),flush=True)
    if len(records)!=94 or len({r['packetId'] for r in records})!=94:raise Blocked('full_94_coverage_required')
    latest=latest_candidate(sources,records,envelopes,inventory,deps['signature']['html'])
    atomic(work/'latest-queue-preservation.json',encoded(latest))
    app=app_proof(records,Path(__file__).resolve().parents[2]/'app2.js',inventory);errors.extend(app['errors'])
    wrapper=current_wrapper_proof(records,envelopes,inventory,deps['signature']['html'],work)
    current=[r for r in wrapper['results'] if r['version']=='patched-v62']
    for result in current:errors.extend({**e,'width':result['width'],'engine':'actual-Chromium-DOM'} for e in result['errors'])
    baseline=[r for r in wrapper['results'] if r['version']=='production-v61-immutable-baseline']
    if not baseline or not all(r['errors'] for r in baseline):errors.append({'reason':'v61_negative_control_did_not_reproduce_unsafe_heuristics'})
    atomic(work/'actual-app-proof.private.json',encoded(app));atomic(work/'comparisons.private.json',encoded(comparisons))
    atomic(work/'model_drafts/all-validated-records.json',encoded(records))
    voice=voice_metrics(records)
    from qualification import code_hashes
    from reply_release28 import ASSETS,VERSION_URL,asset_hash
    app_path=Path(__file__).resolve().parents[2]/'app2.js'
    wire_receipt=Path('C:/OmniAgent/runner/proofs/main-reply-wire-hashes28.json')
    wire=json.loads(wire_receipt.read_text('utf-8-sig'));assets={r['file']:r for r in wire['assets']}
    if set(assets)!=set(ASSETS) or not wire.get('sourceQAUnchanged'):raise Blocked('approved_wire_binding_missing')
    for name,row in assets.items():
        if asset_hash((app_path.parent/name).read_bytes())!=row['workingTreeSHA256']:raise Blocked('wire_binding_working_tree_QA_changed:'+name)
        blob=subprocess.run(['git','show',':'+name],cwd=app_path.parent,capture_output=True,check=True).stdout
        if asset_hash(blob)!=row['publicGitBlobSHA256']:raise Blocked('approved_staged_git_blob_changed:'+name)
    expected={name:assets[name]['publicGitBlobSHA256'] for name in ASSETS}
    release={'minimumVersion':62,'versionUrl':VERSION_URL,'assetSha256':expected,'publicGitBlobSHA256':dict(expected),
        'workingTreeSHA256':{name:assets[name]['workingTreeSHA256'] for name in ASSETS},
        'hashMode':'sha256-exact-downloaded-bytes','wireBindingReceipt':str(wire_receipt),'wireBindingReceiptSHA256':digest(wire_receipt.read_bytes())}
    summary={'job':'reply-drafts','mode':'full-94-source-regression','model':'gpt-6-luna','records':94,
        'historicalRecords':sum(r['packetId'].startswith('replay-') for r in records),'currentReviewRecords':len(changes),
        'folderInventory':len(inventory),'retainedConfidentFolders':sum(bool(r['folderKey']) for r in records),
        'blankBelowConfidence':sum(not r['folderKey'] for r in records),
        'wrongFolderFindings':sum(e['reason'] in ('unsupported_folder','billing_job_without_literal_job_number','actual_UI_resurrected_history_folder') for e in errors),
        'unsupportedRetainedSuggestions':sum(e['reason'] in ('unsupported_folder','billing_job_without_literal_job_number') for e in errors),
        'uiRestoredUnsupportedFolders':sum(e['reason']=='actual_UI_resurrected_history_folder' for e in errors),
        'doubleGreetingFindings':sum(e['reason']=='duplicate_greeting' for e in errors),'actualAppStates':app['states'],
        'errors':errors,'currentCandidateVoice':voice,'signatureExactSource':True,'signatureSha256':deps['signatureSha256'],
        'codeHashes':code_hashes('reply-drafts'),'app2Sha256':digest(app_path.read_bytes()),
        'currentWrapperReplay':{'sourceHashes':wrapper['sourceHashes'],'engine':'Chromium DOM; isolated real renderer functions, not full app boot or real iOS acceptance',
            'widths':[r['width'] for r in current],'recordsPerWidth':94,'states':sum(r['states'] for r in current),
            'errors':sum(len(r['errors']) for r in current),'predictorCalls':sum(r['predictorCalls'] for r in current),
            'productionUIAccepted':False,'clientReleaseGate':'v62 must be merged/deployed and available to client before automatic activation'},
        'productionV61':{'commit':wrapper['v61BaselineCommit'],'negativeControlFailures':sum(len(r['errors']) for r in baseline),
            'dataOnlySuppressionAvailable':False,'basis':'v61 app24 calls core with a fixed argument set; core prioritizes history, then draft/model/predictor. No provenance or opt-out field is consumed; app18 fills blanks and alts. No fake IDs, Inbox sentinels, or business metadata tricks used.'},
        'clientReleaseGate':release,'runtime':[],'activationAllowed':False,'productionUIAccepted':False,
        'currentSourcesComplete':not latest['conflictsPreservedNotOverwritten'] and latest['recordsMerged']==18,
        'latestQueuePreservation':latest,'actualModelRecords':94,
        'comparisonBasis':'76 actual last-Claude rows and 18 full-source current rows independently adjudicated in prior real gpt-6 run; accepted bodies/obligations preserved, conservative filing and whole-body question repair only.',
        'priorAdjudicationsSha256':digest((prior/'all-adjudications.private.json').read_bytes()),
        'mainReviewed18CorrectionsSha256':digest((corrections/'model_drafts/all-validated-records.json').read_bytes()),
        'sourceHashes':sources.receipts,'realInputsReviewed':True,'newModelCalls':0,'productionWrites':0,
        'all94SourceAndNormalCompatibilityPass':not errors,'qualityAcceptance':False,'substanceMatch':False,
        'nextGate':'Fresh live-input candidate/CAS, final review binding, existing Interactive task activation only after actual UI preserves blank filing.'}
    atomic(work/'summary.json',encoded(summary));atomic(work/'receipt.json',encoded({**summary,'diff':summary}))
    print(json.dumps({'workspace':str(work),**{k:summary[k] for k in ('records','retainedConfidentFolders','blankBelowConfidence','wrongFolderFindings','doubleGreetingFindings','actualAppStates','all94SourceAndNormalCompatibilityPass')},'errors':errors[:10]}),flush=True)
    return summary


if __name__=='__main__':
    from run import OUTPUT,SKILLS
    p=argparse.ArgumentParser();p.add_argument('--prior',required=True);p.add_argument('--corrections',required=True);a=p.parse_args()
    run(a.prior,a.corrections,OUTPUT,SKILLS)
