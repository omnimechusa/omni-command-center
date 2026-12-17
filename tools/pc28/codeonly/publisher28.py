"""Installed dayplan DATA hook. No auth, models, tasks, sends or business API writes.

Only gate/code-data28/** is published. Prior business outputs are never touched.
Saved canonical wrapup JSON is rendered anew and explicitly NOT a source refresh.
"""
import datetime as dt
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

MARKER='R28 SHIFT DATA COMPONENTS V1'
MAX_SOURCE=4_000_000
TABLES=('jobs','grid','upcoming','ready','needs','orders','permits','leads','notes','lists','due_seen')

def sha(raw):return hashlib.sha256(raw).hexdigest()
def encoded(value):return (json.dumps(value,ensure_ascii=False,indent=2)+'\n').encode()
def read(path):
    path=Path(path)
    if path.stat().st_size>MAX_SOURCE:raise ValueError('bounded_source_limit')
    raw=path.read_bytes();return json.loads(raw.decode('utf-8-sig')),raw

def source(root,path,raw,asof=None):
    return {'path':str(Path(path).relative_to(root)).replace('\\','/'),'sha256':sha(raw),'bytes':len(raw),
            'asOf':asof,'mtimeUTC':dt.datetime.fromtimestamp(Path(path).stat().st_mtime,dt.timezone.utc).isoformat()}

def fresh(stamp,reference,seconds=7200):
    try:
        t=dt.datetime.fromisoformat(stamp.replace('Z','+00:00'))
        return t.tzinfo is not None and 0<=(reference-t).total_seconds()<seconds
    except (ValueError,TypeError,AttributeError):return False

def project(package,mode,value,options=None):
    config=json.loads((package/'runtime.json').read_text(encoding='utf-8'))
    process=subprocess.run([config['node'],str(package/'tools/pc28/codeonly/project.mjs')],
         input=json.dumps({'mode':mode,'input':value,'options':options or {}}),capture_output=True,text=True,encoding='utf-8',timeout=35)
    if process.returncode:raise ValueError('code_projection_failed_'+mode)
    try:result=json.loads(process.stdout)
    except ValueError:raise ValueError('code_projection_invalid_JSON') from None
    if result.get('ok') is not True:raise ValueError('code_projection_rejected_'+mode)
    return result['result']

def build(root,reference,*,package=None,agent=Path('C:/OmniAgent'),projector=None):
    root=Path(root);agent=Path(agent)
    package=Path(package) if package else Path(__file__).with_name('shift-code28')
    call=projector or (lambda mode,value,options=None:project(package,mode,value,options))
    artifacts={};index={'schemaVersion':1,'writer':MARKER,'checkedAt':reference.isoformat(),
       'wholeJobPublishedMatches':0,'retireJobs':False,'sourceAcquisitionComplete':False,
       'rules':{'MTWReadyByPT':'14:15','MTWExistingPASendPT':'14:30','ThuFri':'unchanged current central rules'},
       'components':{},'jobs':readiness()}

    def put(name,value,src,scope):
        relative='gate/code-data28/'+name
        payload={'schemaVersion':1,'checkedAt':reference.isoformat(),'source':src,'scope':scope,
                 'sourceAcquisitionComplete':False,'wholeJobComplete':False,'data':value}
        artifacts[relative]=payload
        return {'path':relative,'sha256':sha(encoded(payload)),'bytes':len(encoded(payload))}

    def blocked(name,error):
        index['components'][name]={'ready':False,'blocked':True,'lastGoodRetained':True,
          'reason':str(error) if type(error) is ValueError else type(error).__name__}

    try:
        gate_path=root/'gate/folder-sync.json';gate,raw=read(gate_path)
        try:
            gate_time=dt.datetime.fromisoformat(gate['checked_at'].replace('Z','+00:00'))
            if gate_time.tzinfo is None or gate_time>reference:raise ValueError()
        except (KeyError,ValueError,TypeError):raise ValueError('folder_gate_timestamp_missing_invalid_or_future') from None
        state,state_raw=read(agent/'gate/folder-sync-state.json')
        queue=call('folder-queue',{'gate':gate,'pendingWork':state.get('pending_work',[])})
        src=source(root,gate_path,raw,gate.get('checked_at'));src['fullStateSHA256']=sha(state_raw)
        record=put('folder-queue.json',queue,src,'complete_queue_recovery_only_no_upload_or_whole_manual_watch')
        index['components']['folder-queue']={'ready':True,'blocked':False,'records':len(queue),'source':src,'artifact':record,'matchedComponentRuns':2,
           'sourceFresh2h':fresh(gate.get('checked_at'),reference),'currentSourceDiscoveryProved':False,
           'instruction':'Recovered source queue only. Verify source hashes and acquire new manual/attachment changes under original job; age never authorizes a skip.'}
    except Exception as error:blocked('folder-queue',error)

    try:
        # Bounded direct KPI leaves only. Never raw27, Bidding Jobs or media caches.
        batches=[];files_count=0
        for folder in sorted(root.parent.iterdir()):
            if not re.match(r'^9\d{6}(?!\d)',folder.name) or not folder.is_dir():continue
            kpi=folder/'KPI Reports'
            if not kpi.is_dir():continue
            rows=[]
            for file in kpi.iterdir():
                if not file.is_file() or file.name.startswith('~$') or file.name.lower() in {'desktop.ini','thumbs.db'}:continue
                stat=file.stat();rows.append(['KPI Reports/'+file.name,file.name,stat.st_size,stat.st_mtime])
                if len(rows)>500:raise ValueError('KPI_leaf_limit_500_per_folder')
            if not rows:continue
            batches.append({'folder':folder.name,'files':rows,'duplicateCandidates':call('kpi',rows)})
            files_count+=len(rows)
            if len(batches)>=8:break
        if not batches:raise ValueError('KPI_no_actual_direct_files')
        src={'path':'Open Construction Projects/<numbered jobs>/KPI Reports','asOf':reference.isoformat(),
             'sha256':sha(encoded(batches)),'coverage':'at_most_8_folders_direct_leaf_metadata_only','completeManualCoverage':False}
        record=put('folder-kpi.json',batches,src,'bounded_KPI_metadata_only_no_delete')
        index['components']['folder-kpi']={'ready':True,'blocked':False,'files':files_count,'folders':len(batches),'artifact':record,'source':src,'matchedComponentRuns':2}
    except Exception as error:blocked('folder-kpi',error)

    try:
        path=root/'gate/project-docs/manifest26.json';manifest,raw=read(path);contents={}
        for item in manifest['projects']:
            for row in item.get('files',[]):
                relative=Path(row['file'])
                if relative.is_absolute() or '..' in relative.parts or ':' in row['file']:raise ValueError('mirror_path_invalid')
                file=root/'gate/project-docs'/relative
                if file.stat().st_size>MAX_SOURCE:raise ValueError('mirror_source_limit')
                contents[row['file']]=file.read_bytes().decode('utf-8')
        result=call('mirror',{'manifest':manifest,'contents':contents,'now':reference.isoformat(),'maxAgeMs':7*86400000})
        if not result['ok']:raise ValueError('mirror_listed_bytes_mismatch')
        src=source(root,path,raw,manifest['checkedAt'])
        record=put('mirror-integrity.json',result,src,'listed_file_integrity_not_complete_discovery_or_semantic_drift')
        index['components']['mirror-integrity']={'ready':True,'blocked':False,'files':len(result['files']),'source':src,'artifact':record,
             'fresh2h':fresh(manifest['checkedAt'],reference),'matchedComponentRuns':2,'semanticDriftComplete':False}
    except Exception as error:blocked('mirror-integrity',error)

    try:
        base=root/'wrapup/project-docs';candidates=[]
        for path in sorted(base.glob('newsletter-data-*.json.md')):
            data,raw=read(path)
            try:asof=dt.date.fromisoformat(data['asof'])
            except (KeyError,ValueError,TypeError):continue
            candidates.append((asof,path.name,path,data,raw))
        if not candidates:raise ValueError('wrapup_no_canonical_JSON')
        _,_,path,data,raw=max(candidates,key=lambda item:(item[0],item[1]))
        if not isinstance(data.get('scores'),list):raise ValueError('wrapup_score_source_missing')
        # Exact LISTV from the compared canonical newsletter-render.py.md, not a guessed link.
        result=call('wrapup-data',data,{'today':reference.date().isoformat(),
                    'listBase':'https://omnimechusa.sharepoint.com/sites/OmniMech/Lists/Construction%20ToDos/'})
        src=source(root,path,raw,data['asof']);records=[]
        for key in TABLES:
            if key in data:records.append(put('wrapup/table-'+key+'.json',data[key],src,'saved_canonical_table_not_fresh_source_acquisition'))
        records.append(put('wrapup/score-math.json',result['scores'],src,'code_recomputed_scores_from_saved_canonical_counts_not_evidence_audit'))
        records.append(put('wrapup/render-draft.json',{'html':result['html'],'htmlSHA256':sha(result['html'].encode()),'bytes':len(result['html'].encode())},src,
                           'new_code_render_of_saved_JSON_not_rebuilt_business_sources_not_live_wrapup_html'))
        index['components']['wrapup']={'ready':True,'blocked':False,'source':src,'artifacts':records,'matchedComponentRuns':2,
          'HTMLBytes':len(result['html'].encode()),'HTMLSHA256':sha(result['html'].encode()),'sourceRefreshProved':False,
          'instruction':'Reuse only matching unchanged source sections; refresh business sources and narrative under original job. Changed counts require code rerender; never copy this draft as a fresh full rebuild.'}
    except Exception as error:blocked('wrapup',error)

    artifacts['gate/code-data28/index.json']=index
    return artifacts

def readiness():
    return {
      'bid-refresh-evening':{'state':'not_deployed_full_data','blockers':['fresh_complete_Outlook_folder_scan_and_full_due_alert_match_missing; history-only match does not authorize applying dates']},
      'bid-refresh':{'state':'not_deployed_full_data','blockers':['same_bid_scan_gap; card_CRM_judgment_retained']},
      'lucas-filing':{'state':'existing_qualified_PC_runner_retained','blockers':['this_hook_does_not_move_mail_or_replace_owner_admission']},
      'folder-manual-watch':{'state':'deployed_queue_and_bounded_KPI_data','blockers':['complete_remote_attachment_listing_and_full_manual_CONFIRMED_LIKELY_CONFLICT_review_not_proved']},
      'closeout-weekly':{'state':'planner_tested_source_blocked','blockers':['canonical_closeout_refresh.py_closeout_browser.js_and_list_field_bindings_missing; real_page_percent_required']},
      'closeout-builder':{'state':'PDF_source_blocked','blockers':['actual_package_templates_and_applicability_bookmark_link_contract_missing']},
      'tool-purchase':{'state':'source_blocked','blockers':['OMNI_HR_HTTP403; complete_ToolAccounts_source_missing','actual_workbook_Separated_sheet_missing','external_soffice_recalc_not_on_PATH_zero_error_proof_missing']},
      'quarterly-financing':{'state':'source_contract_blocked','blockers':['actual_customer_GreenSky_Optimus_EGIA_current_plans_and_financing_plans_doc_missing; QBO_totals_not_same_output']},
      'field-knowledge-delta':{'state':'source_blocked','blockers':['complete_manual_Inbox_manifest_and_all_project_email_revisions_missing; no_verified_DONE_baseline']},
      'sop-sync':{'state':'deployed_listed_mirror_integrity_only','blockers':['complete_STATE_locked_decisions_setup_docs_skills_memory_and_acknowledged_baseline_missing']},
      'pe-drift':{'state':'deployed_listed_mirror_integrity_only','blockers':['full_live_instruction_source_discovery_and_acknowledged_baseline_missing; semantic_comparison_retained']},
      'wrapup-mon-wed':{'state':'deployed_saved_source_tables_scores_render_draft','blockers':['fresh_all_business_source_acquisition_and_narrative_still_required; no_whole_job_match']},
      'wrapup-thu':{'state':'deployed_saved_source_tables_scores_render_draft','blockers':['current_meeting_dispatch_PO_mail_list_acquisition_and_narrative_required']},
      'wrapup-fri':{'state':'deployed_saved_source_tables_scores_render_draft','blockers':['mandatory_full_Friday_business_source_refresh_and_narrative_required']},
    }

def publish(root,reference,atomic):
    # Called only from existing plan writer, inside its existing lock, never dispatch.
    artifacts=build(root,reference)
    for relative,value in artifacts.items():atomic(Path(root)/relative,value)
    return {'index':'gate/code-data28/index.json','checkedAt':reference.isoformat(),
            'artifacts':len(artifacts),'readyComponents':[name for name,row in artifacts['gate/code-data28/index.json']['components'].items() if row['ready']],
            'wholeJobPublishedMatches':0,'retireJobs':False}
