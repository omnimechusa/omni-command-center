import {requireSource,SourceBlocked,valueHash} from './common.mjs';
/** Existing changed.json + complete project/mail revisions -> work plan, no digest writes.
 * A filesystem-only scan is insufficient under the current every-shift procedure.
 */
export function fieldKnowledgeWorkPlan({scan,projectDocs,email,done,now}){
 const blockers=[],items=[];
 try{
  requireSource({complete:scan?.complete===true,checkedAt:scan?.asOf},'FK_manuals_and_Inbox',{now});
  if(!Array.isArray(scan.newJobs)||!Array.isArray(scan.inbox)||!scan.changed||typeof scan.changed!=='object'||Array.isArray(scan.changed))throw new SourceBlocked('FK_changed_manifest_shape');
  for(const name of scan.newJobs)items.push({source:'manuals',kind:'new_job',id:name});
  for(const [name,files] of Object.entries(scan.changed)){
   if(!Array.isArray(files))throw new SourceBlocked('FK_changed_files_shape');
   for(const file of files)items.push({source:'manuals',kind:'changed_file',id:name+'/'+file});
  }
  for(const id of scan.inbox)items.push({source:'inbox',kind:'pending',id});
 }catch(error){blockers.push(error.code||'FK_scan_unreadable');}
 const revisions={};
 for(const [name,source] of [['projectDocs',projectDocs],['email',email]]){
  try{
   requireSource(source,'FK_'+name,{now});
   if(!Array.isArray(source.revisions))throw new SourceBlocked('FK_'+name+'_revision_manifest_missing');
   revisions[name]={};
   for(const row of source.revisions){
    if(typeof row.id!=='string'||!row.id||typeof row.version!=='string'||!row.version||Object.hasOwn(revisions[name],row.id))throw new SourceBlocked('FK_'+name+'_revision_identity_invalid');
    revisions[name][row.id]=row.version;
    if(done?.revisions?.[name]?.[row.id]!==row.version)items.push({source:name,kind:'new_or_changed',...row});
   }
   for(const id of Object.keys(done?.revisions?.[name]||{}))if(!Object.hasOwn(revisions[name],id))items.push({source:name,kind:'removed',id});
  }catch(error){blockers.push(error.code||'FK_'+name+'_unreadable');}
 }
 return {checked_at:now,complete:!blockers.length,blocked:!!blockers.length,has_work:!!blockers.length||!done||items.length>0,
  reason:blockers.length?'FK_required_sources_unavailable':!done?'FK_missing_DONE_baseline':items.length?'FK_actual_changed_inputs':'FK_complete_sources_unchanged',
  blockers,items,item_count:items.length,inputFingerprint:valueHash({scan,projectDocs,email}),
  nextDONE:{revisions},advanceOnlyAfterVerifiedDone:true,digestPublication:false,projectPush:false};
}
