/* Own-drive personal state and a separate company-action outbox. No mail sends. */
'use strict';
(() => {
 const folders=new Map(),shared=new Set();
 const hub=()=>window.CCHub28?.enabled();
 const base=()=>hub()?spItem(CCHub28.personalRoot()).slice(0,-1):'/me/drive/root:/Apps/Omni Command Center/'+encodeURIComponent(CCProfiles.email);
 const valid=name=>{if(!/^[a-z][a-z0-9-]{0,70}$/i.test(name))throw Error('Invalid personal app file name');return name;};
 const path=col=>base()+'/'+valid(col)+'.json:';
 async function create(parent,name){
  const key=CCProfiles.email+'|'+parent+'/'+name;if(folders.has(key))return folders.get(key);
  const promise=(async()=>{try{return await gw(parent+'/children',{method:'POST',body:{name,folder:{},'@microsoft.graph.conflictBehavior':'fail'}},['Files.ReadWrite'],'Creating your app folder');}catch(e){if(e.status!==409&&!/409|nameAlreadyExists/.test(e.message))throw e;return null;}})();folders.set(key,promise);
  try{return await promise;}catch(e){folders.delete(key);throw e;}
 }
 async function ensure(){if(hub())return CCHub28.ensurePersonal();for(const [parent,name] of [['/me/drive/root','Apps'],['/me/drive/root:/Apps:','Omni Command Center'],['/me/drive/root:/Apps/Omni Command Center:',CCProfiles.email]])await create(parent,name);}
 async function read(col){if(hub())return CCHub28.personalRead(col);try{const value=await g(path(col)+'/content');return typeof value==='string'?safeJSON(value):value;}catch(e){if(e.status===404||/404|itemNotFound/.test(e.message))return {docs:{},__missing:true};throw e;}}
 async function write(col,value){const epoch=CCProfiles.epoch;await ensure();CCProfiles.stable(epoch);await gw(path(col)+'/content',{method:'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(value)},['Files.ReadWrite'],'Saving your own app state');const confirmed=await read(col);CCProfiles.stable(epoch);if(hub()?!CCHub28.confirms(confirmed.docs,value.docs):confirmed.updatedAt!==value.updatedAt)throw Error('The saved personal state did not confirm this change');return confirmed;}
 function virtual(relative){const parts=String(relative).split('/');if(parts.some(p=>!p||p==='.'||p==='..'||/[\\:]/.test(p)))throw Error('Invalid own-drive app path');return {parts,prefix:parts.length>1?['Files']:[]};}
 function filePath(relative){const p=virtual(relative);return base()+'/'+[...(hub()?[]:p.prefix),...p.parts].map(encodeURIComponent).join('/')+':';}
 async function fileWrite(relative,content){if(hub()){const p=virtual(relative);await ensure();let parent=CCHub28.personalRoot();for(const name of p.parts.slice(0,-1)){parent+='/'+name;await CCHub28.folder(parent);}await CCHub28.put(CCHub28.personalRoot()+'/'+p.parts.join('/'),content);return true;}const epoch=CCProfiles.epoch,p=virtual(relative);await ensure();let parent=base();for(const name of [...p.prefix,...p.parts.slice(0,-1)]){CCProfiles.stable(epoch);await create(parent+':',name);parent+='/'+encodeURIComponent(name);}CCProfiles.stable(epoch);await gw(filePath(relative)+'/content',{method:'PUT',body:content},['Files.ReadWrite'],'Saving your own tool file');CCProfiles.stable(epoch);return true;}
 async function fileRead(relative){if(hub())return CCHub28.personalReadFile(relative);const value=await g(filePath(relative)+'/content');return typeof value==='string'?value:JSON.stringify(value);}
 async function queue(kind,record){
  if(hub())return CCHub28.queuePersonal(kind,record);
  const epoch=CCProfiles.epoch;
  if(CCProfiles.owner())throw Error('Owner actions use the normal shared writer');
  if(!['ops-requests','exception-requests','leadtime-requests','callback-link-requests','uniform-requests'].includes(kind))throw Error('Unknown company action');
  if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(record.id||'')||![record.by,record.requested_by].includes(CCProfiles.email))throw Error('The request must name your signed-in identity');
  await ensure();CCProfiles.stable(epoch);await create(base()+':','Requests');CCProfiles.stable(epoch);await create(base()+'/Requests:',kind);CCProfiles.stable(epoch);
  // Only business requests are readable by Tom. Mail, tasks and settings stay private.
  const key=CCProfiles.email;
  if(!shared.has(key)){
   const item=await g(base()+'/Requests:?$select=id');
   CCProfiles.stable(epoch);await gw('/me/drive/items/'+encodeURIComponent(item.id)+'/invite',{method:'POST',body:{recipients:[{email:'tcm@omnimechusa.com'}],roles:['read'],requireSignIn:true,sendInvitation:false}},['Files.ReadWrite'],'Allowing the existing PC writer to read company-action requests');CCProfiles.stable(epoch);shared.add(key);
  }
  const target=base()+'/Requests/'+kind+'/'+record.id+'.json:';
  await gw(target+'/content',{method:'PUT',headers:{'If-None-Match':'*','Content-Type':'application/json'},body:JSON.stringify(record)},['Files.ReadWrite'],'Queuing your company action');
  const raw=await g(target+'/content'),check=typeof raw==='string'?safeJSON(raw):raw;
  CCProfiles.stable(epoch);if(check.id!==record.id)throw Error('The company-action request was not confirmed');return {pending:true,id:record.id};
 }
 async function fileList(relative){
  const parts=relative?virtual(relative).parts:[],target=base()+(parts.length?(hub()?'/':'/Files/')+parts.map(encodeURIComponent).join('/'):'');
  try{const result=await g(target+':/children?$top=999&$select=name,id,size,folder,file');return (result.value||[]).map(row=>({name:row.name,type:row.folder?'folder':'file',size:row.size||0,id:row.id,uri:'file:///own27/'+encodeURIComponent(CCProfiles.email)+'/'+encodeURIComponent([...parts,row.name].join('/'))}));}catch(error){if(error.status===404||missing(error))return [];throw error;}
 }
 const originalRpc=rpcOp;
 rpcOp=async function(op,args){
  if(!CCProfiles.owner()&&op==='readUri'&&String(args.uri||'').startsWith('file:///own27/')){
   const match=String(args.uri).match(/^file:\/\/\/own27\/([^/]+)\/(.+)$/);if(!match||decodeURIComponent(match[1])!==CCProfiles.email)throw Error('This tool file belongs to another account');
   const relative=decodeURIComponent(match[2]);virtual(relative);CCProfiles.assertRead(ROOT+'/boards/'+CCProfiles.profile.dataRoot+'/'+relative);return fileRead(relative);
  }
  if(!CCProfiles.owner()&&op==='list'){
   const prefix='boards/'+CCProfiles.profile?.dataRoot+'/',relative=String(args.path||'');
   if(relative.startsWith(prefix)){CCProfiles.assertRead(ROOT+'/'+relative);const own=await fileList(relative.slice(prefix.length)),old=await originalRpc(op,args).catch(error=>{if(![403,404].includes(error.status))throw error;console.warn('[Previous tool saves unavailable]',error.status);return [];});return [...own,...(old||[]).filter(row=>!own.some(current=>current.name===row.name))];}
  }
  if(!CCProfiles.owner()&&op==='write'){
   const prefix='boards/'+CCProfiles.profile?.dataRoot+'/',relative=String(args.path||'');
   if(relative.startsWith(prefix)){const match=relative.slice(prefix.length).match(/^(ops-requests|exception-requests)\/([a-f0-9-]{36})\.json$/i);if(match){const value=JSON.parse(args.content);CCProfiles.assertRead(ROOT+'/'+relative,{method:'PUT',body:value});if(value.id!==match[2])throw Error('Company-action file identity mismatch');return queue(match[1],value);}CCProfiles.assertRead(ROOT+'/'+relative,{method:'PUT'});return fileWrite(relative.slice(prefix.length),args.content);}
  }
  return originalRpc(op,args);
 };
 const originalText=spText;spText=async function(path,cache){if(!CCProfiles.owner()&&CCProfiles.profile){const prefix=C.paths.boards+'/'+(CCProfiles.profile.dataRoot||'people/'+CCProfiles.email)+'/';if(path.startsWith(prefix)){try{return await fileRead(path.slice(prefix.length));}catch(e){if(hub()||e.status!==404&&!missing(e))throw e;}}}return originalText(path,cache);};
 window.CCTeamDrive27={base,path,ensure,read,write,queue,fileRead,fileWrite,filePath,fileList};
})();
