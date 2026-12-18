import {createHash} from 'node:crypto';
import {JobBlocked} from './errors.mjs';
import {validateManifest,validateLegacy} from './contracts.mjs';
export const PHOTO_ROOT='Marketing/Social Media/BuildOps Photos';
export const MEDIA_PATH='Open Construction Projects/Claude outputs/boards/cc/fieldreports-media.json';
export function explicitVisit(row){const a=row.visitId,b=row.visit_id;return typeof a==='string'&&a.trim()&&(!b||b===a)?a:typeof b==='string'&&b.trim()&&!a?b:null;}
function safeName(value){if(typeof value!=='string'||!value||/[\\/\x00-\x1f]/.test(value)||value==='.'||value==='..')throw new JobBlocked('photo_source_name_invalid');return value;}
export function photoFolder(day,{archive=false}={}){if(!/^\d{4}-\d{2}-\d{2}$/.test(day))throw new JobBlocked('photo_date_invalid');return PHOTO_ROOT+'/'+(archive?'Archive/'+day.slice(0,7):day);}
export function servicePhotoName({taken,job,counter,id,archiveCollision=false}){safeName(job);if(!Number.isInteger(counter)||counter<1)throw new JobBlocked('photo_counter_invalid');return safeName(taken+'_'+job+'_svc_'+(archiveCollision?safeName(id).slice(0,8):String(counter).padStart(2,'0'))+'.jpg');}
export function fieldPhotoName({taken,project,report,ordinal}){safeName(project);safeName(report);return safeName(taken+'_'+project+'_fr_'+report.slice(0,6)+'_'+String(ordinal).padStart(2,'0')+'.jpg');}
export function nearDuplicate(hash,hashes){if(typeof hash==='number'&&!Number.isSafeInteger(hash)||hashes.some(h=>typeof h==='number'&&!Number.isSafeInteger(h)))throw new JobBlocked('legacy_photo_hash_precision');const h=BigInt(hash);return hashes.slice(-3000).some(other=>{let n=h^BigInt(other),bits=0;while(n){bits++;n&=n-1n;}return bits<=4;});}
export function mergeManifest({oldPhotos=[],newPhotos,contactSheets,problems=[],since,now}){
  const rows=[...oldPhotos.map(r=>({...r})),...newPhotos.map(r=>({...r})).sort((a,b)=>a.taken.localeCompare(b.taken)||a.job.localeCompare(b.job)||a.file.localeCompare(b.file))];
  for(const [i,row] of rows.entries()){row.n=i+1;delete row.dir;}
  return validateManifest({pulledAt:now,since,count:rows.length,newThisRun:newPhotos.length,contactSheets,problems,photos:rows});
}
// API-only service photo candidate. Production stays blocked until ALL prerequisites are proven.
export async function servicePhotoBatch({attachments,jobs,day,since,state,oldPhotos=[],sourceProof,media,now}){
  if(!sourceProof?.actual||!sourceProof?.publicEndpoint||sourceProof?.complete!==true)throw new JobBlocked('public_photo_attachment_source_not_proven');
  if(media?.legacyPillowCompatible!==true)throw new JobBlocked('legacy_photo_codec_not_proven');
  const staged=[],rows=[],next=structuredClone(state),counter=new Map();next.seen??=[];next.hashes??=[];
  const ordered=[...attachments].sort((a,b)=>String(a.job).localeCompare(String(b.job))||a.createdDate-b.createdDate);
  for(const a of ordered){
    const job=jobs[a.job];if(!job||/pulse|glacier/i.test((job.customerPropertyName||'')+' '+(job.customerName||''))||a._deleted||!a.fileUrl||!(a.createdDate>since)||!/\.(jpe?g|png|heic|heif|webp)$/i.test(a.fileName||a.fileUrl)||/signature/i.test(a.type||''))continue;
    const key='att:'+a.id;if(next.seen.includes(key))continue;
    const data=await media.download(a.fileUrl);next.seen.push(key);
    const taken=new Date(Number(a.createdDate)*1000).toISOString().slice(0,10),countKey=a.job+'|'+taken,n=(counter.get(countKey)||0)+1;counter.set(countKey,n);
    const file=servicePhotoName({taken,job:String(a.job),counter:n,id:a.id});
    // Adapter must implement existing EXIF transpose, 8x8 PIL bilinear ahash, <=4 bit dedupe,
    // minimum side 500, RGB thumbnail1600, JPEG85 optimize, PIL edge-variance sharpness.
    const image=await media.process(data,{minSide:500,maxSide:1600,quality:85,optimize:true});
    if(!image||nearDuplicate(image.ahash,next.hashes))continue;
    if(!Buffer.isBuffer(image.bytes)||!Number.isFinite(image.sharp)||image.width<1||image.height<1)throw new JobBlocked('photo_codec_shape');
    next.hashes.push(String(image.ahash));
    const row={file,src:'job attachment',visit_id:explicitVisit(a),job:String(a.job),jobName:job.customerPropertyName||'',city:await media.jobCity(a.job),type:job.jobTypeName||'',taken,stage:a.type==='before'?'before':a.type==='after'?'finished':'',tech:a.createdBy||'',text:(job.issueDescription||'').replace(/\s+/g,' ').slice(0,400),w:image.width,h:image.height,sharp:image.sharp};
    staged.push({path:photoFolder(day)+'/'+file,data:image.bytes});rows.push(row);
  }
  const orderedManifest=mergeManifest({oldPhotos,newPhotos:rows,contactSheets:[],since,now});
  const sheets=await media.contactSheets(orderedManifest.photos,{width:300,columns:5,perSheet:40,quality:80});
  const manifest=mergeManifest({oldPhotos,newPhotos:rows,contactSheets:sheets.map(s=>s.name),since,now});
  for(const sheet of sheets)staged.push({path:photoFolder(day)+'/'+safeName(sheet.name),data:sheet.bytes});
  staged.push({path:photoFolder(day)+'/manifest.json',data:Buffer.from(JSON.stringify(manifest,null,1))});
  return {artifacts:staged,manifest,nextState:next};
}
// Preserve the exact media-index schema and existing PC text content. No new iPhone reader.
export async function fieldMediaIndex({reports,files,crewTexts,textStatus,now,cutoff,thumbnail}){
  if(!crewTexts||!textStatus)throw new JobBlocked('existing_crew_text_source_missing');
  const indexed=new Map();for(const file of files){const key=file.name.toLowerCase();if(!indexed.has(key))indexed.set(key,[]);indexed.get(key).push(file);}
  const docs={};for(const report of reports.filter(r=>r.date>=cutoff)){
    const job=String(report.job_no||report.job),day=report.date,key=job+'|'+day,record=docs[key]??={job,date:day,texts:crewTexts[key]||[],photos:[]};
    for(const photo of report.photos||[]){const name=photo.name||'';if(!name||record.photos.some(p=>p.name===name))continue;const matches=indexed.get(name.toLowerCase())||[],source=matches.length===1?matches[0]:null,item={name,fullUrl:photo.webUrl||'',reportId:String(report.id)};
      if(source){item.fullPath=source.path;if(typeof source.mtimeNs!=='string'||!/^\d+$/.test(source.mtimeNs))throw new JobBlocked('legacy_thumbnail_mtime_ns_missing');const fingerprint=source.path.replaceAll('/','\\')+'|'+source.mtimeNs,path='Open Construction Projects/Claude outputs/boards/cc/fieldreports-thumbnails/'+createHash('sha256').update(fingerprint).digest('hex').slice(0,24)+'.jpg';await thumbnail(source,path,{maxSide:400,quality:80,optimize:true});item.thumbnailPath=path;}
      if(item.fullUrl||item.fullPath)record.photos.push(item);
    }
  }for(const row of Object.values(docs))row._at=now;
  return validateLegacy('fieldreports-media',{updatedAt:now,textStatus,docs});
}
