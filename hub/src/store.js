import {createHash,randomUUID} from 'node:crypto';
import {TableClient} from '@azure/data-tables';
import {BlobServiceClient} from '@azure/storage-blob';
import {managedCredential} from './graph.js';
import {HubError,requireThat} from './errors.js';
import {validateWrite} from './contracts.js';
const hash=value=>createHash('sha256').update(value).digest('hex');
const same=(left,right)=>left===right;
function mergeHealth(previous={},incoming={}){
 const next={...previous,...incoming},time=v=>Date.parse(v)||0;
 for(const key of ['lastRun','lastGood','lastHeartbeat','lastRead','lastReadGood','lastSourceGood'])if(time(previous[key])>time(incoming[key]))next[key]=previous[key];
 if(time(previous.lastHeartbeat)>time(incoming.lastHeartbeat)){next.error=previous.error||'';next.sourceTask=previous.sourceTask||'';}
 if(time(previous.lastRead)>time(incoming.lastRead)){next.readError=previous.readError||'';next.readMissing=previous.readMissing||false;next.sourceAsOf=previous.sourceAsOf||'';}
 if(next.error||next.readError)next.firstRedAt=[previous.firstRedAt,incoming.firstRedAt].filter(Boolean).sort((a,b)=>time(a)-time(b))[0]||'';else next.firstRedAt='';
 delete next.etag;delete next.timestamp;delete next.id;return next;
}
export class MemoryPersistence {
 constructor(){this.overlays=new Map();this.operations=new Map();this.healthRecords=new Map();}
 async overlay(path){return this.overlays.get(path)||null;}
 async overlayItem(id){return [...this.overlays.values()].find(v=>v.meta.id===id)?.meta||null;}
 async listOverlays(path){return [...this.overlays.entries()].filter(([p])=>p.startsWith(path+'/')&&!p.slice(path.length+1).includes('/')).map(([,v])=>v);}
 async putOverlay(path,bytes,version,{folder=false}={}){
  const old=this.overlays.get(path);if(old&&!same(old.meta.eTag,version))throw new HubError(409,'version_conflict','The staging file changed; refresh before saving.');
  const meta={path,id:'hub-'+hash(path),name:path.split('/').at(-1),size:bytes.length,...(folder?{folder:{}}:{file:{mimeType:path.endsWith('.json')?'application/json':'text/plain'}}),eTag:'"hub-'+randomUUID()+'"',lastModifiedDateTime:new Date().toISOString()};const value={bytes:Buffer.from(bytes),meta};this.overlays.set(path,value);return meta;
 }
 async reserve(id,actor,digest){const key=hash(actor+'|'+id);const old=this.operations.get(key);if(old){requireThat(old.digest===digest,409,'operation_conflict','Operation ID was already used for a different action.');return {fresh:false,...old};}this.operations.set(key,{id,actor,digest,status:'pending'});return {fresh:true};}
 async operation(id,actor){return this.operations.get(hash(actor+'|'+id))||null;}
 async auditSnapshot(id,actor){const row=await this.operation(id,actor);return row?{...row,before:row.before,after:row.after}:null;}
 async audit(id,actor,event){const key=hash(actor+'|'+id);const old=this.operations.get(key);this.operations.set(key,{...old,...event});}
 async health(){return [...this.healthRecords.values()];}
 async heartbeat(id,row){const old=this.healthRecords.get(id)||{};this.healthRecords.set(id,{...mergeHealth(old,row),id});}
 async healthRecord(id){return this.healthRecords.get(id)||null;}
}
export class AzurePersistence {
 constructor(cfg,{credential,tableClient,healthClient,blobService}={}){
  requireThat(/^https:\/\/[^/.]+\.table\.core\.windows\.net\/?$/.test(cfg.tableUrl)&&/^https:\/\/[^/.]+\.blob\.core\.windows\.net\/?$/.test(cfg.blobUrl),503,'storage_config','Managed identity storage endpoints are required.');
  const identity=credential||managedCredential(cfg);this.auditTable=tableClient||new TableClient(cfg.tableUrl,cfg.auditTable,identity);this.healthTable=healthClient||new TableClient(cfg.tableUrl,cfg.healthTable,identity);const blobs=blobService||new BlobServiceClient(cfg.blobUrl,identity);this.overlayBlobs=blobs.getContainerClient(cfg.overlayContainer);this.auditBlobs=blobs.getContainerClient(cfg.auditContainer);
 }
 async overlay(path){
  const blob=this.overlayBlobs.getBlockBlobClient(hash(path)+'.json');
  try{const properties=await blob.getProperties();const result=await blob.downloadToBuffer(0,undefined,{conditions:{ifMatch:properties.etag}});const value=JSON.parse(result.toString());return {bytes:Buffer.from(value.content,'base64'),meta:{...value.meta,eTag:properties.etag}};}catch(error){if(error.statusCode===404)return null;throw new HubError(503,'overlay_unavailable','Staging overlay is unavailable.');}
 }
 async overlayItem(id){try{const blob=this.overlayBlobs.getBlockBlobClient(id.slice(4)+'.json'),properties=await blob.getProperties(),bytes=await blob.downloadToBuffer(0,undefined,{conditions:{ifMatch:properties.etag}}),value=JSON.parse(bytes.toString());return {...value.meta,eTag:properties.etag};}catch(error){if(error.statusCode===404)return null;throw new HubError(503,'overlay_unavailable','Staging item metadata is unavailable.');}}
 async listOverlays(path){
  const values=[];try{for await(const item of this.overlayBlobs.listBlobsFlat({includeMetadata:true})){const p=item.metadata?.path?Buffer.from(item.metadata.path,'base64url').toString():'';if(p.startsWith(path+'/')&&!p.slice(path.length+1).includes('/')){const value=await this.overlay(p);if(value)values.push(value);}}return values;}catch{throw new HubError(503,'overlay_unavailable','Staging overlay listing is unavailable.');}
 }
 async putOverlay(path,bytes,version,{folder=false}={}){
  const old=await this.overlay(path);const blob=this.overlayBlobs.getBlockBlobClient(hash(path)+'.json');
  requireThat(!old||typeof version==='string'&&version===old.meta.eTag,409,'version_conflict','The staging file changed; refresh before saving.');
  const meta={path,id:'hub-'+hash(path),name:path.split('/').at(-1),size:bytes.length,...(folder?{folder:{}}:{file:{mimeType:path.endsWith('.json')?'application/json':'text/plain'}}),lastModifiedDateTime:new Date().toISOString()};
  const content=JSON.stringify({meta,content:bytes.toString('base64')});
  try{const response=await blob.upload(content,Buffer.byteLength(content),{conditions:old?{ifMatch:version}:{ifNoneMatch:'*'},metadata:{path:Buffer.from(path).toString('base64url')},blobHTTPHeaders:{blobContentType:'application/json'}});return {...meta,eTag:response.etag};}catch(error){if([409,412].includes(error.statusCode))throw new HubError(409,'version_conflict','The staging file changed; refresh before saving.');throw new HubError(503,'overlay_unavailable','Staging save is unavailable.');}
 }
 async reserve(id,actor,digest){
  const row={partitionKey:hash(actor),rowKey:hash(id),id,actor,digest,status:'pending',at:new Date().toISOString()};
  try{await this.auditTable.createEntity(row);return {fresh:true};}catch(error){if(error.statusCode!==409)throw new HubError(503,'audit_unavailable','Audit storage is unavailable; nothing was written.');}
  try{const old=await this.auditTable.getEntity(row.partitionKey,row.rowKey);requireThat(old.digest===digest,409,'operation_conflict','Operation ID was already used for a different action.');return {fresh:false,...old,result:old.result?JSON.parse(old.result):undefined};}catch(error){if(error instanceof HubError)throw error;throw new HubError(503,'audit_unavailable','Audit operation lookup is unavailable.');}
 }
 async operation(id,actor){try{const value=await this.auditTable.getEntity(hash(actor),hash(id));return {...value,result:value.result?JSON.parse(value.result):undefined};}catch(error){if(error.statusCode===404)return null;throw new HubError(503,'audit_unavailable','Audit operation lookup is unavailable.');}}
 async auditSnapshot(id,actor){const row=await this.operation(id,actor);if(!row?.snapshot)return null;try{const content=await this.auditBlobs.getBlockBlobClient(row.snapshot).downloadToBuffer();requireThat(hash(content)===row.snapshotSha256,503,'audit_integrity','Audit snapshot integrity check failed.');return {...row,...JSON.parse(content.toString())};}catch(error){if(error instanceof HubError)throw error;throw new HubError(503,'audit_unavailable','Audit snapshot is unavailable.');}}
 async audit(id,actor,event){
  const {before,after,...summary}=event;const row={partitionKey:hash(actor),rowKey:hash(id),...summary};
  try{
   if(before!==undefined||after!==undefined){
    const content=JSON.stringify({before,after});const blobName=hash(actor)+'/'+hash(id)+'.json';
    // Snapshot references keep Azure Table entities within per-property limits.
    await this.auditBlobs.getBlockBlobClient(blobName).upload(content,Buffer.byteLength(content),{blobHTTPHeaders:{blobContentType:'application/json'}});
    row.snapshot=blobName;row.snapshotSha256=hash(content);
   }
   if(row.result)row.result=JSON.stringify(row.result);await this.auditTable.updateEntity(row,'Merge');
  }catch{throw new HubError(503,'audit_unavailable','Audit confirmation is unavailable; inspect the operation before retrying.');}
 }
 async health(){try{const result=[];for await(const row of this.healthTable.listEntities())result.push({...row,id:row.rowKey});return result;}catch{throw new HubError(503,'health_unavailable','Health storage is unavailable.');}}
 async healthRecord(id){try{return await this.healthTable.getEntity('sources',id);}catch(error){if(error.statusCode===404)return null;throw new HubError(503,'health_unavailable','Source health lookup is unavailable.');}}
 async heartbeat(id,row){
  for(let attempt=0;attempt<4;attempt++){
   const previous=await this.healthRecord(id);const next={...Object.fromEntries(Object.entries(mergeHealth(previous||{},row)).filter(([,value])=>value!==null&&value!==undefined)),partitionKey:'sources',rowKey:id};
   try{if(previous)await this.healthTable.updateEntity(next,'Replace',{etag:previous.etag});else await this.healthTable.createEntity(next);return;}catch(error){if([409,412].includes(error.statusCode)&&attempt<3)continue;throw new HubError(503,'health_unavailable','Heartbeat storage is unavailable.');}
  }
 }
}
export class FileStore {
 constructor({graph,persistence,staging=true}){this.graph=graph;this.persistence=persistence;this.staging=staging;}
 async rawRead(path){if(this.staging){const value=await this.persistence.overlay(path);if(value){requireThat(!value.meta.folder,400,'not_file','Use list for a folder.');return value;}}return this.graph.read(path);}
 async read(path){const result=await this.rawRead(path);return this.legacyPlanroomPolicy?this.legacyPlanroomPolicy.projectRead(path,result):result;}
 async json(path){const {bytes}=await this.read(path);try{return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));}catch{throw new HubError(503,'invalid_source','Source JSON has an invalid shape.',path);}}
 async meta(path){if(this.staging){const value=await this.persistence.overlay(path);if(value)return value.meta;}return this.graph.meta(path);}
 async list(path){let values=[];try{values=await this.graph.list(path);}catch(error){if(!(this.staging&&error.status===404))throw error;}
  if(this.staging)for(const value of await this.persistence.listOverlays(path)){values=values.filter(v=>v.path!==value.meta.path);values.push(value.meta);}return values;
 }
 async write(path,bytes,version,options={}){
  if(!options.folder&&!options.auditedRestore)validateWrite(path,bytes);
  if(!options.folder&&this.legacyPlanroomPolicy){
   // The policy is a no-op outside the two exact carriers. A second read on those
   // carriers pins the hidden fields to the same version already approved by Actions.
   const {legacyPlanroomPath}=await import('./legacy-planroom-credentials28.js');
   if(legacyPlanroomPath(path)){
    let before;try{before=await this.rawRead(path);}catch(error){if(error.status!==404)throw error;before={bytes:Buffer.from('{"docs":{}}'),meta:{}};}
    requireThat(!before.meta.eTag||version===before.meta.eTag,409,'version_conflict','The credential-bearing source changed; refresh before saving.');
    bytes=await this.legacyPlanroomPolicy.prepareWrite(path,bytes,before,{restoreSourceFields:!this.staging});
    if(!options.auditedRestore)validateWrite(path,bytes);
   }
  }
  return this.staging?this.persistence.putOverlay(path,bytes,version,options):options.folder?this.graph.folder(path):this.graph.put(path,bytes,version);
 }
 async resolveItem(id){if(this.staging&&/^hub-[a-f0-9]{64}$/.test(id)){const meta=await this.persistence.overlayItem(id);if(meta)return meta;throw new HubError(404,'not_found','The staging item is not present.');}return this.graph.resolveItem(id);}
}
