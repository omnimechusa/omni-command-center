import {SourceBlocked,requireSource,valueHash,hash} from './common.mjs';
/** Deterministic revision detector; a change is NOT an approved semantic fix. */
export function revisionPlan({source,baseline,job,now}){
 requireSource(source,job,{now});if(!Array.isArray(source.files)||!source.coverage?.length)throw new SourceBlocked('revision_source_coverage_missing');
 const current={},items=[];
 for(const file of source.files){
  if(!file.id||!file.role||!/^[a-f0-9]{64}$/.test(file.sha256)||Object.hasOwn(current,file.id))throw new SourceBlocked('revision_identity_or_hash_invalid');
  current[file.id]={sha256:file.sha256,role:file.role};
  if(baseline?.files?.[file.id]?.sha256!==file.sha256||baseline?.files?.[file.id]?.role!==file.role)items.push({id:file.id,role:file.role,kind:baseline?.files?.[file.id]?'changed':'added',sha256:file.sha256});
 }
 for(const id of Object.keys(baseline?.files||{}))if(!Object.hasOwn(current,id))items.push({id,role:baseline.files[id].role,kind:'removed',sha256:baseline.files[id].sha256});
 if(job==='pe-drift'){
  const roles=new Set(source.files.map(f=>f.role));
  if(!roles.has('live_project_instructions')||!roles.has('change_note_history'))throw new SourceBlocked('PE_live_instructions_and_history_are_distinct_required_sources');
  if(source.files.find(f=>f.role==='live_project_instructions').id===source.files.find(f=>f.role==='change_note_history').id)throw new SourceBlocked('PE_same_source_comparison_forbidden');
 }
 return {checked_at:now,job,complete:true,has_work:!baseline||items.length>0,item_count:items.length,items,
   sourceFingerprint:valueHash(current),nextBaseline:{files:current},advanceBaselineOnlyAfterDone:true,
   semanticFixApproved:false,reason:!baseline?'missing_acknowledged_baseline':items.length?'actual_source_revisions':'complete_sources_unchanged'};
}
/** Exact source-mirror integrity, not independent semantic drift acceptance. */
export function verifyMirror({manifest,contents,now,maxAgeMs=7200000}){
 requireSource({complete:manifest.ok===true,checkedAt:manifest.checkedAt},'project_mirror',{now,maxAgeMs});
 const results=[],missingReferences=[];
 for(const project of manifest.projects){
  if(project.ok!==true)throw new SourceBlocked('project_mirror_missing_files');
  for(const file of project.missing||[])missingReferences.push({project:project.project,file});
  for(const file of project.files){
   if(file.file.startsWith('/')||file.file.split('/').includes('..'))throw new SourceBlocked('mirror_file_path_invalid');
   const raw=contents[file.file];results.push({file:file.file,expected:file.sha256,actual:raw===undefined?null:hash(raw),matches:raw!==undefined&&hash(raw)===file.sha256});
  }
 }
 return {checkedAt:now,complete:true,ok:results.every(r=>r.matches),files:results,missingReferences,coversOnlyManifestListedFiles:true,scope:'mirror_integrity_only_not_semantic_drift'};
}
