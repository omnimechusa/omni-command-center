import {createHash} from 'node:crypto';
import {BOARDS} from './config.js';
import {isOwner,authorizeRead,ownDataRoot} from './profiles.js';
import {normalizePath} from './paths.js';
import {fileWriteRules} from './actions.js';
import {safeObject,validateWrite} from './contracts.js';
import {HubError,requireThat} from './errors.js';
const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
const sha=value=>createHash('sha256').update(value).digest('hex');
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export class PersonalMigration {
 constructor({store,persistence,now=()=>new Date()}){Object.assign(this,{store,persistence,now});}
 root(profile){requireThat(!isOwner(profile),403,'personal_forbidden','This operation belongs to the authenticated team profile only.');return BOARDS+'/'+ownDataRoot(profile);}
 async read(path){try{return await this.store.read(path);}catch(error){if(error.status===404)return null;throw error;}}
 async status(profile){
  const path=this.root(profile)+'/_migration28.json',saved=await this.read(path);if(!saved)return {status:'required',staging:this.store.staging,source:'existing-own-drive-and-device',originalsRetained:true};
  let value;try{value=JSON.parse(saved.bytes.toString());}catch{throw new HubError(503,'migration_status_invalid','Migration receipt is unreadable.',path);}
  requireThat(value.kind==='personal-migration-v1'&&value.upn===profile.email,503,'migration_status_invalid','Migration receipt does not match this identity.',path);
  if(['complete','empty'].includes(value.status)){const operation=await this.persistence.operation(value.operationId,profile.email);if(operation?.status!=='completed')value.status='incomplete';}
  return {status:value.status,at:value.at,operationId:value.operationId,fileCount:value.fileCount,staging:this.store.staging,originalsRetained:true,pendingRequestsReplayed:false,...(value.reason?{reason:value.reason}:{})};
 }
 async import(profile,input){
  const root=this.root(profile),marker=root+'/_migration28.json';
  requireThat(object(input)&&Object.keys(input).every(k=>['files','deviceSettings','legacyConfirmedEmpty','operationId'].includes(k))&&Array.isArray(input.files)&&input.files.length<=500&&/^[A-Za-z0-9_-]{1,80}$/.test(input.operationId||'')&&typeof input.legacyConfirmedEmpty==='boolean',400,'invalid_migration','Submit a bounded explicit migration manifest.');
  safeObject(input);const rules=fileWriteRules(profile),plan=new Map();let total=0;
  const add=(relative,content)=>{
   requireThat(typeof relative==='string'&&typeof content==='string',400,'invalid_migration','Each legacy file requires a relative name and text content.');
   relative=normalizePath(relative);if(relative.startsWith('Files/'))relative=relative.slice(6);else if(relative.startsWith('Requests/'))relative=relative.slice(9);
   const path=normalizePath(root+'/'+relative);authorizeRead(profile,path);
   requireThat(rules.paths.includes(path)||rules.patterns.some(pattern=>new RegExp(pattern).test(path))||rules.textPatterns.some(pattern=>new RegExp(pattern).test(path)),400,'migration_path_unsupported','Legacy file needs an explicit supported destination; originals remain retained.',path);
   requireThat(!plan.has(path),409,'migration_alias_conflict','Two legacy names map to the same destination; review them without overwriting either.',path);
   const bytes=Buffer.from(content);total+=bytes.length;requireThat(bytes.length<=2*1024*1024&&total<=8*1024*1024,413,'migration_too_large','Legacy import exceeds its bounded review size.');
   if(path.endsWith('.json')){let document;try{document=JSON.parse(content.replace(/^\uFEFF/,''));}catch{throw new HubError(400,'invalid_json','Legacy JSON must parse before any copy is made.',path);}safeObject(document);validateWrite(path,document);
    const request=path.match(/\/(ops-requests|exception-requests|leadtime-requests|callback-link-requests|uniform-requests)\/([a-f0-9-]{36})\.json$/i);
    if(request)requireThat(object(document)&&document.id===request[2]&&[document.by,document.requested_by].includes(profile.email)&&(!document.actor||document.actor===profile.dataRoot),403,'actor_mismatch','Legacy request must belong to the authenticated actor.',path);
   }
   plan.set(path,{path,bytes});
  };
  for(const file of input.files){requireThat(object(file)&&Object.keys(file).every(k=>['relative','content'].includes(k)),400,'invalid_migration','Legacy file manifest fields are invalid.');add(file.relative,file.content);}
  if(input.deviceSettings!==null&&input.deviceSettings!==undefined){
   const device=input.deviceSettings;requireThat(object(device)&&object(device.docs),400,'invalid_migration','Device settings require their original docs map.');
   const path=root+'/settings.json',existing=plan.get(path);let merged=structuredClone(device);
   if(existing){const cloud=JSON.parse(existing.bytes.toString().replace(/^\uFEFF/,''));requireThat(object(cloud.docs),400,'invalid_migration','Legacy settings require their original docs map.',path);
    for(const key of Object.keys(device.docs))requireThat(!Object.hasOwn(cloud.docs,key)||same(cloud.docs[key],device.docs[key]),409,'migration_settings_conflict','Device and drive settings disagree; both originals are retained.',path);
    merged={...device,...cloud,docs:{...device.docs,...cloud.docs}};
    // Unknown top-level metadata must not be silently dropped by a merge.
    for(const key of Object.keys(device).filter(k=>k!=='docs'&&k!=='updatedAt'))requireThat(!Object.hasOwn(cloud,key)||same(cloud[key],device[key]),409,'migration_settings_conflict','Device and drive metadata disagree; both originals are retained.',path);
    plan.delete(path);total-=existing.bytes.length;
   }
   add('settings.json',JSON.stringify(merged));
  }
  requireThat(plan.size>0?!input.legacyConfirmedEmpty:input.legacyConfirmedEmpty,400,'migration_empty_unconfirmed','An empty legacy store requires an explicit empty confirmation.');
  const manifest=[...plan.values()].map(({path,bytes})=>({path,sha256:sha(bytes),size:bytes.length})),digest=sha(JSON.stringify(manifest));
  const oldOperation=await this.persistence.operation(input.operationId,profile.email);if(oldOperation){requireThat(oldOperation.digest===digest,409,'operation_conflict','Migration operation ID belongs to different input.');if(oldOperation.status==='completed')return oldOperation.result;throw new HubError(409,'migration_incomplete','Previous migration is incomplete; inspect it before retrying with a new operation ID.',marker);}
  // Preflight every destination before the first write. Copies only fill absent paths.
  for(const entry of plan.values()){const old=await this.read(entry.path);requireThat(!old||old.bytes.equals(entry.bytes),409,'migration_destination_conflict','Destination already differs; neither original will be overwritten.',entry.path);entry.existing=!!old;}
  const markerBefore=await this.read(marker),current=markerBefore?JSON.parse(markerBefore.bytes.toString()):null;
  if(current?.status==='complete'||current?.status==='empty'){
   const recorded=await this.persistence.operation(current.operationId,profile.email);
   if(recorded?.status==='completed'){requireThat(current.digest===digest,409,'migration_already_completed','An earlier import has completed; retain later changes for explicit review.',marker);return this.status(profile);}
  }
  const reservation=await this.persistence.reserve(input.operationId,profile.email,digest);requireThat(reservation.fresh,409,'operation_pending','Migration operation is already reserved.');
  const at=this.now().toISOString(),receipt={kind:'personal-migration-v1',upn:profile.email,status:'incomplete',at,operationId:input.operationId,fileCount:plan.size,digest};
  await this.persistence.audit(input.operationId,profile.email,{status:'prepared',path:marker,who:profile.email,actor:profile.dataRoot,when:at,before:null,after:{manifest,deviceSettingsIncluded:input.deviceSettings!=null,pendingRequestsReplayed:false}});
  let markerVersion=markerBefore?.meta.eTag||null;
  try{
   const folders=new Set([root]);for(const path of plan.keys()){let parent=path.slice(0,path.lastIndexOf('/'));while(parent===root||parent.startsWith(root+'/')){folders.add(parent);if(parent===root)break;parent=parent.slice(0,parent.lastIndexOf('/'));}}
   for(const path of [...folders].sort((a,b)=>a.split('/').length-b.split('/').length)){let existing;try{existing=await this.store.meta(path);}catch(error){if(error.status!==404)throw error;}if(existing)requireThat(existing.folder,409,'migration_folder_conflict','An existing file blocks the personal folder; originals are retained.',path);else await this.store.write(path,Buffer.from('{}'),null,{folder:true});}
   markerVersion=(await this.store.write(marker,Buffer.from(JSON.stringify(receipt)),markerVersion)).eTag;
   for(const entry of plan.values())if(!entry.existing){await this.store.write(entry.path,entry.bytes,null);const check=await this.store.read(entry.path);requireThat(check.bytes.equals(entry.bytes),503,'migration_confirmation_failed','Copied bytes did not confirm; migration remains incomplete.',entry.path);}
   receipt.status=plan.size?'complete':'empty';await this.store.write(marker,Buffer.from(JSON.stringify(receipt)),markerVersion);
   const result={status:receipt.status,operationId:input.operationId,fileCount:plan.size,staging:this.store.staging,originalsRetained:true,pendingRequestsReplayed:false};await this.persistence.audit(input.operationId,profile.email,{status:'completed',result});return result;
  }catch(error){await this.persistence.audit(input.operationId,profile.email,{status:'failed',reason:error instanceof HubError?error.code:'migration_copy_failed'});throw error;}
 }
}
