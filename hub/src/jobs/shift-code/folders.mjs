import {SourceBlocked,requireSource,day} from './common.mjs';
import {isDeepStrictEqual} from 'node:util';
const DATE=/(20\d{2})[-_.]?(\d{2})[-_.]?(\d{2})/;
const localDay=seconds=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(seconds*1000));
function isoWeek(date){const d=new Date(date+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+4-(d.getUTCDay()||7));const y=d.getUTCFullYear();return [y,Math.ceil((((d-new Date(Date.UTC(y,0,1)))/86400000)+1)/7)];}
/** Exact PC kpi_dupes policy: same report + ISO week, newest report date/mtime. */
export function kpiDuplicates(files){
 const groups=new Map();
 for(const [relative,name,size,mtime] of files){
  if(!relative.toLowerCase().startsWith('kpi reports/'))continue;
  const match=DATE.exec(name);let date;
  try{date=match?day(match.slice(1).join('-')):localDay(mtime);}catch{date=localDay(mtime);}
  const dot=name.lastIndexOf('.'),base=dot<0?name:name.slice(0,dot),ext=dot<0?'':name.slice(dot).toLowerCase();
  const kind=base.replace(new RegExp(DATE.source,'g'),'').toLowerCase().replace(/[\s_-]+/g,' ').trim()+ext;
  const key=JSON.stringify([kind,...isoWeek(date)]);if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({date,mtime,relative});
 }
 const out=[];
  for(const rows of groups.values())if(rows.length>1){rows.sort((a,b)=>b.date.localeCompare(a.date)||b.mtime-a.mtime);out.push(...rows.slice(1).map(r=>r.relative));}
 return out.sort();
}
/** Original folder_sync.main output, from COMPLETE normalized local/remote reads. */
export function folderPlan({folders,files,attachments,attachmentFields=[],asOf,localComplete,remoteComplete,errors=[],unmatchedReasons={}}){
 requireSource({complete:localComplete,errors},'local_folder_listing');
 requireSource({complete:remoteComplete,errors},'attachment_listing');
 const missing={},deletes={},unmatched=[];let nloc=0;
 for(const [number,names] of Object.entries(folders)){
  if(!Object.hasOwn(attachments,number)){
   if(!Object.hasOwn(unmatchedReasons,number)||typeof unmatchedReasons[number]!=='string')throw new SourceBlocked('attachment_job_coverage_missing');
   unmatched.push(...names.map(name=>`${name} (${unmatchedReasons[number]||'no BuildOps job'})`));continue;
  }
  const have=new Map();
  for(const a of attachments[number])for(const name of new Set([a.name,a.file,a.orig||'']))if(name){const low=name.toLowerCase();if(!have.has(low))have.set(low,new Set());have.get(low).add(a.size??null);}
  for(const folder of names){
   if(!Array.isArray(files[folder]))throw new SourceBlocked('local_folder_files_missing');
   const rows=files[folder];nloc+=rows.length;const absent=[];
   for(const [relative,name,size] of rows){
    let sizes=have.get(name.toLowerCase());if(sizes===undefined&&relative.includes('/'))sizes=have.get((relative.split('/')[0]+' - '+name).toLowerCase());
    if(sizes===undefined||(!sizes.has(null)&&!sizes.has(size)))absent.push(relative);
   }
   if(absent.length)missing[folder]=absent;
   const duplicates=kpiDuplicates(rows);if(duplicates.length)deletes[folder]=duplicates;
  }
 }
 const lists=Object.values(attachments);
 return {asOf,mode:'dry-run (no uploads, no deletes)',counts:{jobFolders:Object.values(folders).reduce((n,a)=>n+a.length,0),matched:Object.entries(folders).reduce((n,[id,a])=>n+(Object.hasOwn(attachments,id)?a.length:0),0),localFiles:nloc,missing:Object.values(missing).reduce((n,a)=>n+a.length,0),deleteCandidates:Object.values(deletes).reduce((n,a)=>n+a.length,0),unmatched:unmatched.length,sizeKnown:lists.some(a=>a.some(r=>r.size!==null&&r.size!==undefined)),buildopsAttachments:lists.reduce((n,a)=>n+a.length,0)},attachmentFields,missing,deleteCandidates:deletes,unmatchedFolders:unmatched};
}
export function manualChanges({current,baseline,now}){
 requireSource(current,'manual_manifest',{now});if(!Array.isArray(current.files))throw new SourceBlocked('manual_manifest_files_missing');
 const next={},changes=[];
 for(const row of current.files){if(!row.id||!row.sha256||Object.hasOwn(next,row.id))throw new SourceBlocked('manual_identity_or_hash_invalid');next[row.id]=row.sha256;if(baseline?.[row.id]!==row.sha256)changes.push({id:row.id,kind:Object.hasOwn(baseline||{},row.id)?'changed':'new',sha256:row.sha256});}
 for(const id of Object.keys(baseline||{}))if(!Object.hasOwn(next,id))changes.push({id,kind:'removed',sha256:baseline[id]});
 return {checked_at:now,complete:true,has_work:!baseline||changes.length>0,items:changes,item_count:changes.length,classification:'retrieval_only_CONFIRMED_LIKELY_CONFLICT_stays_review',nextBaseline:next,baselineMayAdvanceOnlyAfterDone:true};
}
/** Existing PC complete_queue, including capped/full-state consistency. */
export function recoverFolderQueue(gate,pendingWork){
 let rows=gate.items;
 if(!Array.isArray(rows)||gate.complete!==true||gate.blocked===true)throw new SourceBlocked('folder_gate_incomplete_or_blocked');
 if(gate.truncated){
  if(!Array.isArray(pendingWork)||pendingWork.length!==gate.item_count||!isDeepStrictEqual(pendingWork.slice(0,rows.length),rows))throw new SourceBlocked('full_folder_gate_state_does_not_match_capped_file');
  rows=pendingWork;
 }else if((gate.item_count??rows.length)!==rows.length)throw new SourceBlocked('folder_gate_count_mismatch');
 for(const row of rows)if(!row||typeof row!=='object'||Object.keys(row).sort().join(',')!=='id,kind,version')throw new SourceBlocked('folder_gate_item_schema_changed');
 return structuredClone(rows);
}
export function uploadPlan({gate,pendingWork,local}){
 const rows=recoverFolderQueue(gate,pendingWork);requireSource(local,'upload_local_metadata');
 const uploads=[],candidates=[],reviews=[],seen=new Set();
 for(const item of rows){
  if(['attachment_remote_only','kpi_duplicate'].includes(item.kind)){
   (item.kind==='kpi_duplicate'?candidates:reviews).push({...item,action:'human_review_only_never_delete'});continue;
  }
  if(item.kind!=='attachment_missing')throw new SourceBlocked('folder_gate_unknown_kind');
  if(!/^(?:2\d{4}|9\d{6})\/(?!\/)/.test(item.id)||item.id.includes('\\')||item.id.includes(':')||item.id.split('/').includes('..'))throw new SourceBlocked('folder_gate_unsafe_relative_path');
  const file=local.files[item.id];if(!file||file.isFile!==true||file.size!==item.version)throw new SourceBlocked('folder_source_missing_or_size_changed');
  const job=item.id.split('/')[0],relative=item.id.slice(job.length+1);
  if(!Array.isArray(local.duplicates[job]))throw new SourceBlocked('folder_duplicate_scan_missing');
  if(!seen.has(job)){seen.add(job);for(const r of [...local.duplicates[job]].sort())candidates.push({id:job+'/'+r,kind:'same_report_same_iso_week',action:'human_review_only_never_delete'});}
  if(local.duplicates[job].includes(relative))continue;
  uploads.push({id:item.id,job,path:file.path,size:file.size,destination:job.length===5?'project Files':'job attachment'});
 }
 return {uploads,candidates,reviews};
}
