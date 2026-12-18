/* Shared-file transport only. Personal Microsoft data stays on Graph. */
(function(root){
 'use strict';
 const owners=new Set(['tcm@omnimechusa.com','engineering@omnimechusa.com']);
 const isFileScope=s=>/^(?:Files|Sites)\./i.test(s);
 const migratedProfiles=new Set(),profileFallbacks=new Map();let rolloutGuardUntil=0;let migrationMode=false;let auth=null,remote=null,remoteAt=0,refreshing=null,identity='',generation=0,lastError='',controlError='',controlFailurePath='',me=null;
 const items=new Map(),uploads=new Map(),attempts=new Set(),optionalPresent=new Set();let redirecting=null;let health=null,healthAt=0,lastFailurePath='';
 const config=()=>root.OMNI_CONFIG?.hub||{};
 const email=()=>String(auth?.account()?.username||root.CCProfiles?.email||'').toLowerCase();
 const epoch=()=>root.CCProfiles?.epoch;
 function sync(){const who=email(),key=who+':'+epoch();if(key!==identity){const changedAccount=identity.split(':')[0]!==who;identity=key;generation++;items.clear();uploads.clear();optionalPresent.clear();if(changedAccount){remote=null;remoteAt=0;me=null;}health=null;healthAt=0;lastError='';controlError='';controlFailurePath='';}}
 function pageKey(){try{if(root.CCHubRoute28)return root.CCHubRoute28();const q=new URLSearchParams(root.location?.search||'');return (q.get('tab')||'command')+'/'+(q.get('sub')||'today');}catch{return 'command/today';}}
 function pageMode(){const key=pageKey(),normalize=v=>v===false?'off':v===true?'on':v,local=normalize(config().pages?.[key]),live=normalize(remote?.pages?.[key]);return local==='off'||live==='off'?'off':live||local||'on';}
 function enabled(){
  sync();if(migrationMode||profileFallbacks.has(email()))return false;const c=config(),who=email(),policy=remote||c;
  // The remote control file can turn deployment verification off immediately.
  if(!who||!c.baseUrl||policy.mode==='off'||pageMode()==='off'||policy.deploymentVerified!==true)return false;
  const override=policy.profiles?.[who],mode=override?.hub??override??policy.mode??c.mode;
  if(!owners.has(who)&&policy.teamChecksPassed!==true)return false;
  const page=new URLSearchParams(root.location?.search||'').get('hub');
  return page==='off'?false:mode==='on'&&(page===null||page==='on');
 }
 function base(){const u=new URL(config().baseUrl);if(u.protocol!=='https:'&&!['localhost','127.0.0.1'].includes(u.hostname))throw Error('Hub requires HTTPS.');return u.href.replace(/\/$/,'');}
 function shared(path){const p=String(path).replace(/^https:\/\/graph\.microsoft\.com\/(?:v1\.0|beta)/i,'');return /^\/(?:drives|sites)(?:\/|$)|^\/me\/drive(?:[/:?]|$)|^\/users\/[^/]+\/drive(?:[/:?]|$)/i.test(p);}
 function graphScopes(scopes){return enabled()?scopes.filter(s=>!isFileScope(s)):scopes;}
 async function token(){
  const c=config(),who=email(),scope=c.scope;
  if(!scope||!/^api:\/\/[^/]+\/access_as_user$/.test(scope))throw Error('Hub audience is not configured.');
  const account=auth.account(),requested={account,scopes:[scope]},key=who+'|'+scope;
  try{return (await auth.pca().acquireTokenSilent(requested)).accessToken;}
  catch(e){
   if(!['interaction_required','consent_required','login_required'].includes(e?.errorCode))throw e;
   let tried=attempts.has(key);try{tried=tried||auth.storage.getItem('omni.hub28.consent.'+key);}catch{}
   if(!tried&&!redirecting){attempts.add(key);try{auth.storage.setItem('omni.hub28.consent.'+key,'1');}catch{}
    redirecting=auth.pca().acquireTokenRedirect({...requested,redirectUri:auth.redirectUri()});
    try{await redirecting;}finally{redirecting=null;}
    throw Object.assign(Error('Completing Hub permission approval.'),{redirectPending23:true});
   }
   throw Object.assign(Error('Hub sign-in needs attention. Use Switch account to retry.'),{needsSignIn:true});
  }
 }
 async function network(url,options){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);try{return await root.fetch(url,{...options,signal:controller.signal});}finally{clearTimeout(timer);}}
 async function refreshPolicy(force=false){
  const c=config();if(!c.bootstrap||!c.baseUrl||!auth||(!force&&Date.now()-remoteAt<30000))return;
  if(refreshing)return refreshing;
  refreshing=(async()=>{
   const r=await request('/v1/me',{},true),value=await r.json();sync();
   if(String(value?.profile?.email||'').toLowerCase()!==email())throw Error('Hub profile identity mismatch.');
   const flag=value.profile.hub;
   const mode=flag===true?'on':flag===false?'off':typeof flag==='string'?flag:flag?.mode;
   // No flag is an explicit off. Deployment and team acceptance are local gates.
   const policy={mode:mode==='on'?'on':'off',deploymentVerified:c.deploymentVerified,teamChecksPassed:c.teamChecksPassed,pages:value.profile.hubPages||flag?.pages||{}};
   const before=JSON.stringify(remote);remote=policy;me=value;remoteAt=Date.now();if(value.capabilities?.fileWrites){config().writePaths=[...(value.capabilities.fileWrites.paths||[])];}
   if(before!==JSON.stringify(remote)){generation++;items.clear();uploads.clear();auth?.changed?.();}
  })();
  try{await refreshing;}catch(e){lastError=e.message;controlError=e.message;controlFailurePath='/v1/me';remote={mode:'off',deploymentVerified:false};remoteAt=Date.now();throw e;}finally{refreshing=null;}
 }
 async function request(path,opt={},control=false,optionalMissing=false){
  if(!control&&!enabled())throw Error('Hub is disabled for this profile.');
  sync();const at=identity,gen=generation,principal=email(),bootstrap=control&&path==='/v1/me',access=await token();sync();if(bootstrap?principal!==email():at!==identity||gen!==generation)throw Error('Hub identity changed; retry.');
  let r;for(let attempt=0;attempt<3;attempt++){r=await network(base()+path,{...opt,cache:'no-store',headers:{...opt.headers,Authorization:'Bearer '+access}});sync();if(bootstrap?principal!==email():at!==identity||gen!==generation)throw Error('Hub identity changed; response discarded.');if((opt.method||'GET')!=='GET'||![429,503].includes(r.status)||attempt===2)break;await new Promise(resolve=>setTimeout(resolve,1500*(attempt+1)));}
  sync();if(bootstrap?principal!==email():at!==identity||gen!==generation)throw Error('Hub identity changed; response discarded.');
  if(!r.ok){let detail={};try{detail=(await r.json()).error||{};}catch{}const message=[(detail.source||'Hub')+' ('+r.status+')',detail.reason||detail.message||('request failed ('+r.status+').'),detail.lastGood?'Last good: '+detail.lastGood:''].filter(Boolean).join(' - ');if(config().autoFallback===true&&Date.now()<rolloutGuardUntil&&path.startsWith('/v1/feeds/')&&[403,404,500,502,503,504].includes(r.status)&&!(optionalMissing&&r.status===404)&&!profileFallbacks.has(email()))await fallbackProfile('board-load-failed');if(!(optionalMissing&&r.status===404)){lastFailurePath=path;lastError=message;if(path==='/v1/me'||path==='/v1/health'){controlError=message;controlFailurePath=path;}}throw Object.assign(Error(message),{status:r.status,requestPath:base()+path,sourceName:detail.source||'Hub',lastGood:detail.lastGood,retryable:detail.retryable});}
  if(lastFailurePath===path){lastError='';lastFailurePath='';}if(controlFailurePath===path){controlError='';controlFailurePath='';}return r;
 }
 function clean(path){const p=String(path);if(!p||p.startsWith('/')||p.includes('\\')||p.split('/').some(x=>x==='.'||x==='..')||/[\x00-\x1f?#]/.test(p))throw Error('Invalid Hub file path.');return p;}
 function learn(path,value){if(value?.id)items.set(value.id,path);for(const row of value?.value||[])if(row.id&&row.name)items.set(row.id,path+'/'+row.name);}
 function optionalOwnerState(path){return !!root.CCProfiles?.owner()&&/^Open Construction Projects\/Claude outputs\/boards\/(?:cc\/(?:settings|active|sunk|rlearn|field-actions|incidents-decisions|ui-decisions24|dispatch-state27|field-decisions27|callback-decisions27|checkin-decisions27|chat-refresh)|maint\/callback-links27|(?:construction|service)\/todo-state)\.json$/.test(path||'');}
 function optionalMigratedState(path){if(!migratedProfiles.has(email())||!isPersonal(path))return false;const relative=path.slice(personalRoot().length+1);return /^(?:settings|active|sunk|inbox|rlearn|field-actions|incidents-decisions|ui-decisions24|dispatch-state27|field-decisions27|callback-decisions27|checkin-decisions27|work|parking|chatnames|lastreplies)\.json$/.test(relative);}
 async function feedResponse(path,op,parameters){
  const optional=(optionalOwnerState(path)||optionalMigratedState(path))&&!optionalPresent.has(path);
  try{const response=await request('/v1/feeds/file?'+new URLSearchParams(parameters),{},false,optional);if(optionalOwnerState(path))optionalPresent.add(path);return response;}
  catch(e){if(optional&&e.status===404&&['json','text','bytes'].includes(op))return Response.json({docs:{},__missing:true},{headers:{'X-Omni-Optional-State':'not-created'}});throw e;}
 }
 async function file(path,op='json'){
  sync();const at=identity,gen=generation;
  root.CCProfiles?.assertRead(clean(path));
  const r=await feedResponse(path,op,{path:clean(path),op});
  const value=op==='bytes'?await r.arrayBuffer():op==='text'?await r.text():await r.json();sync();if(at!==identity||gen!==generation)throw Error('Hub identity changed; response discarded.');if(op==='stat'||op==='list')learn(path,value);return value;
 }
 async function utf8(body){
  try{return new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await new Response(body).arrayBuffer());}
  catch{throw Error('This saved file is not valid UTF-8 text. Its original bytes are retained; no replacement was submitted.');}
 }
 async function put(path,body,headers={}){
  sync();const at=identity,gen=generation;
  path=clean(path);if(!allowedWrite(path)&&!allowedWrite(path,'textPatterns'))throw Error('This shared write is not allowlisted for Hub.');
  root.CCProfiles?.assertRead(path,{method:'PUT',body});
  const h=new Headers(headers);if(!h.has('If-Match')&&!h.has('If-None-Match')){try{const meta=await file(path,'stat');if(meta.eTag)h.set('If-Match',meta.eTag);}catch(e){if(e.status!==404)throw e;}}
  if(isPersonal(path))await requireMigration();
  const binary=body instanceof ArrayBuffer||ArrayBuffer.isView(body)||typeof body?.arrayBuffer==='function';
  const text=typeof body==='string'?body:binary?await utf8(body):JSON.stringify(body);let isJSON=true;try{JSON.parse(text);}catch{isJSON=false;}
  const isText=allowedWrite(path,'textPatterns');if(!isJSON&&!isText)throw Error('This tool text write is not allowlisted for Hub.');
  sync();if(at!==identity||gen!==generation)throw Error('Hub identity changed; write discarded.');
  const r=await request(isText?'/v1/actions/text':'/v1/actions/file',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path,content:text,ifMatch:h.get('If-Match')||undefined,operationId:root.crypto.randomUUID()})});
  let saved;try{saved=await r.clone().json();}catch{}sync();if(at!==identity||gen!==generation)throw Error('Hub identity changed; write response discarded.');learn(path,saved);if(optionalOwnerState(path))optionalPresent.add(path);
  if(lastFailurePath==='/v1/feeds/file?'+new URLSearchParams({path,op:'stat'})){lastFailurePath='';lastError='';}
  return r;
 }
 function locate(value){
  const p=String(value).replace(/^https:\/\/graph\.microsoft\.com\/(?:v1\.0|beta)/i,'');
  const own=ownLocation(p);if(own)return own;
  const drive=p.match(/^\/drives\/([^/]+)/);if(!drive)throw Error('Hub cannot resolve this shared resource.');if(drive&&decodeURIComponent(drive[1])!==root.OMNI_CONFIG.driveId)throw Error('Hub drive mismatch.');
  const byPath=p.match(/\/root:\/(.*?):(?=\/|\?|$)(.*)$/);
  if(byPath)return {path:clean(decodeURIComponent(byPath[1])),suffix:byPath[2]};
  const byId=p.match(/\/items\/([^/?]+)(.*)$/);if(byId&&items.has(decodeURIComponent(byId[1])))return {path:items.get(decodeURIComponent(byId[1])),suffix:byId[2]};
  if(byId)return {itemId:decodeURIComponent(byId[1]),suffix:byId[2]};
  throw Error('Hub cannot resolve this shared resource. Refresh its parent folder first.');
 }
 async function listGraph(value,opt={}){
  const p=decodeURIComponent(String(value).replace(/^https:\/\/graph\.microsoft\.com\/(?:v1\.0|beta)/i,'')),method=(opt.method||'GET').toUpperCase();
  const selected='omnimechusa.sharepoint.com,7bc82254-4195-49cb-82f9-ad8d1de6b3b0,94891a94-15b5-4ec5-b59a-fa0fd72dcc21',uniformSite='omnimechusa.sharepoint.com:/sites/OmniMech',managementSite='omnimechusa-my.sharepoint.com:/personal/joyce_aguilar_omnimechusa_com',managementList='e2570a0f-edd4-449b-8e33-70c2a6c4c0fc';
  const bare=p.split('?')[0];if([uniformSite,selected].some(site=>bare==='/sites/'+site)&&method==='GET')return Response.json({id:selected});
  if(bare==='/sites/'+managementSite&&method==='GET'&&root.CCProfiles?.owner())return Response.json({id:'hub-management-mirror'});
  const marker=p.indexOf('/lists/');if(marker<0)throw Error('This SharePoint resource is not a registered Hub list mirror.');
  const site=p.slice('/sites/'.length,marker),tail=p.slice(marker+7),m=tail.match(/^([^/]+)\/items(?:\/([^/?]+)\/fields)?(?:\?.*)?$/);if(!m)throw Error('This SharePoint list operation is not supported.');
  const list=m[1],kind=[uniformSite,selected].includes(site)?list==='Uniform Order Lines'?'uniform-lines':list==='Uniform Order Lines Archive'?'uniform-archive':null:[managementSite,'hub-management-mirror'].includes(site)&&list===managementList?'management-todos':null;
  if(!kind)throw Error('This SharePoint list is not registered for Hub.');
  if(method==='GET')return request('/v1/lists/'+kind);
  if(kind==='uniform-archive')throw Error('Archived uniform orders are read only.');
  if(!['POST','PATCH'].includes(method)||method==='PATCH'&&!m[2]||method==='POST'&&m[2])throw Error('This list write operation is not supported.');
  const body=typeof opt.body==='string'?JSON.parse(opt.body):opt.body,fields=m[2]?body:body?.fields;if(!fields||typeof fields!=='object'||Array.isArray(fields))throw Error('List fields are required.');
  const path=root.OMNI_CONFIG.paths.boards+'/'+(kind==='management-todos'?'mgmt/todos.json':'uniform/lines.json'),document=await file(path,'json');document.docs||={};let id=m[2];
  if(id){id=Object.keys(document.docs).find(k=>String(document.docs[k].listId||k)===id);if(!id)throw Error('List item changed; refresh before editing.');document.docs[id]={...document.docs[id],_q:{...document.docs[id]._q,...fields}};}
  else{id='new-'+root.crypto.randomUUID();document.docs[id]={...fields,_new:true,addedBy:email()};}
  const r=await put(path,document);const result=await r.json();return Response.json({...result,id});
 }
 async function fetchGraph(value,opt={}){
  if(/^\/sites\//.test(String(value).replace(/^https:\/\/graph\.microsoft\.com\/(?:v1\.0|beta)/i,'')))return listGraph(value,opt);
  sync();const at=identity,gen=generation,{path,itemId,suffix}=locate(value),method=(opt.method||'GET').toUpperCase();
  root.CCProfiles?.assertRead(value,opt);
  if(method==='GET'){
   const op=/^\/content(?:\?|$)/.test(suffix)?'bytes':/^\/children(?:\?|$)/.test(suffix)?'list':'stat';
   const response=await feedResponse(path,op,path?{path:clean(path),op}:{itemId,op,driveId:root.OMNI_CONFIG.driveId});
   if(op==='bytes')return response;
   const v=await response.json();sync();if(at!==identity||gen!==generation)throw Error('Hub identity changed; response discarded.');if(path)learn(path,v);else if(v?.id&&v.parentReference?.path&&v.name){const canonical=decodeURIComponent(v.parentReference.path.replace(/^.*root:/,'' )).replace(/^\//,'')+'/'+v.name;items.set(v.id,canonical);}
   if(at!==identity||gen!==generation)throw Error('Hub identity changed; response discarded.');
   return Response.json(v,{headers:{ETag:response.headers.get('ETag')||''}});
  }
  if(!path)throw Error('Read file metadata before writing this Hub item.');
  if(method==='PUT'&&/^\/content(?:\?|$)/.test(suffix))return put(path,opt.body,opt.headers);
  // Preserve the existing optimistic upload-session callers without contacting Graph.
  // The final PUT alone performs a real Hub action; session creation saves nothing.
  if(method==='POST'&&/^\/children(?:\?|$)/.test(suffix)){const body=typeof opt.body==='string'?JSON.parse(opt.body):opt.body;if(!body?.folder||Object.keys(body.folder).length||body['@microsoft.graph.conflictBehavior']!=='fail'||Object.keys(body).some(k=>!['name','folder','@microsoft.graph.conflictBehavior'].includes(k)))throw Error('Invalid Hub folder request.');return Response.json(await folder(path+'/'+safeName(body.name)));}
  if(method==='POST'&&suffix==='/copy'){const body=typeof opt.body==='string'?JSON.parse(opt.body):opt.body;if(body?.parentReference?.driveId!==root.OMNI_CONFIG.driveId)throw Error('Hub copy drive mismatch.');const sourceId=String(value).match(/\/items\/([^/?]+)/)?.[1];if(!sourceId)throw Error('Hub copy requires a selected-drive item ID.');return copy(decodeURIComponent(sourceId),body.parentReference.id,body.name);}
  if(method==='POST'&&suffix==='/createUploadSession'){
   const id=root.crypto.randomUUID();uploads.set(id,{path,headers:opt.headers,identity:at,generation:gen});
   return Response.json({uploadUrl:root.location.origin+'/__hub28-upload/'+id});
  }
  throw Error('Hub supports allowlisted shared PUT only.');
 }
 async function upload(url,opt){if(!enabled())throw Error('Hub disabled; upload discarded.');sync();const id=new URL(url).pathname.split('/').pop(),u=uploads.get(id);uploads.delete(id);if(!u||u.identity!==identity||u.generation!==generation)throw Error('Hub upload session expired.');if(opt.method!=='PUT')throw Error('Invalid Hub upload method.');const body=await utf8(opt.body);try{return await put(u.path,body,u.headers);}catch(e){if([409,412].includes(e.status))return Response.json({error:{message:e.message}},{status:e.status});throw e;}}
 function safeName(name){if(typeof name!=='string'||!name||name==='.'||name==='..'||/[\\/:?#\x00-\x1f]/.test(name))throw Error('Invalid Hub file name.');return name;}
 function personalRoot(){const p=root.CCProfiles?.profile;if(!p||root.CCProfiles.owner())throw Error('This personal store is for the authenticated team profile.');return root.OMNI_CONFIG.paths.boards+'/'+p.dataRoot;}
 function isPersonal(path){return !root.CCProfiles?.owner()&&root.CCProfiles?.profile&&path.startsWith(personalRoot()+'/');}
 function rules(){return me?.capabilities?.fileWrites||null;}
 function matches(path,patterns=[]){return patterns.some(pattern=>typeof pattern==='string'&&pattern.startsWith('^')&&pattern.endsWith('$')&&new RegExp(pattern).test(path));}
 function allowedWrite(path,family='patterns'){
  const r=rules();if(r)return (family==='patterns'&&(r.paths||[]).includes(path))||matches(path,r[family]||[]);
  return family==='patterns'&&Array.isArray(config().writePaths)&&config().writePaths.includes(path);
 }
 async function folder(path){path=clean(path);if(!allowedWrite(path,'folderPatterns'))throw Error('This Hub folder is not allowlisted.');if(root.CCProfiles?.owner()||path!==personalRoot())root.CCProfiles?.assertRead(path,{method:'PUT'});return (await request('/v1/actions/folder',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path,operationId:root.crypto.randomUUID()})})).json();}
 async function ensurePersonal(){await requireMigration();const path=personalRoot();try{const meta=await file(path,'stat');if(!meta.folder)throw Error('Your Hub personal root is not a folder.');return meta;}catch(e){if(e.status!==404)throw e;return folder(path);}}
 function ownLocation(p){
  if(!/^\/me\/drive/.test(p))return null;
  const own=p.match(/^\/me\/drive\/root:\/(.*?):(.*)$/);if(!own)throw Error('Hub does not proxy personal OneDrive. Use the scoped Hub store.');
  const path=decodeURIComponent(own[1]),prefix='Apps/Omni Command Center/'+email();if(path!==prefix&&!path.startsWith(prefix+'/'))throw Error('Hub personal store identity mismatch.');
  let relative=path.slice(prefix.length).replace(/^\//,'');if(relative.startsWith('Files/'))relative=relative.slice(6);if(relative.startsWith('Requests/'))relative=relative.slice(9);
  return {path:personalRoot()+(relative?'/'+relative:''),suffix:own[2]};
 }
 async function migrationStatus(){const value=await (await request('/v1/personal/migration')).json();if(['complete','empty'].includes(value.status))migratedProfiles.add(email());return value;}
 async function requireMigration(){if(root.CCProfiles?.owner())return;let status;try{status=await migrationStatus();}catch(e){if(e.redirectPending23||e.needsSignIn)throw e;throw Object.assign(Error('Hub personal migration is not ready. Your existing drive and device saves are retained; keep Hub off for this profile.'),{needsMigration28:true,status:503,causeStatus:e.status,requestPath:e.requestPath,sourceName:'Hub personal migration'});}if(!['complete','empty'].includes(status.status))throw Object.assign(Error('Saved board settings have not been copied. Normal Microsoft sign-in copies them automatically; v61 is kept if copying cannot finish.'),{needsMigration28:true});}
 async function personalReadFile(relative){
  const path=personalRoot()+'/'+clean(relative);
  try{return await file(path,'text');}catch(e){if(e.status!==404)throw e;await requireMigration();throw e;}
 }
 function confirms(actual,submitted){
  if(submitted===null||typeof submitted!=='object')return actual===submitted;
  if(Array.isArray(submitted))return Array.isArray(actual)&&actual.length===submitted.length&&submitted.every((v,i)=>confirms(actual[i],v));
  return !!actual&&typeof actual==='object'&&Object.entries(submitted).every(([k,v])=>['_at','_by','by','actor','updatedAt'].includes(k)||Object.hasOwn(actual,k)&&confirms(actual[k],v));
 }
 async function personalRead(col){try{return JSON.parse(await personalReadFile(safeName(col)+'.json'));}catch(e){if(e.status===404)return {docs:{},__missing:true};throw e;}}
 async function queuePersonal(kind,record){
  if(!['ops-requests','exception-requests','leadtime-requests','callback-link-requests','uniform-requests'].includes(kind)||!record?.id||![record.by,record.requested_by].includes(email()))throw Error('Invalid Hub company request.');
  const path=personalRoot()+'/'+kind+'/'+safeName(record.id)+'.json';
  const r=await put(path,record,{'If-None-Match':'*'});const result=await r.json();return {pending:true,id:record.id,operationId:result.operationId,staging:result.staging};
 }
 async function pathForItem(id){
  if(items.has(id))return items.get(id);
  const meta=await (await request('/v1/feeds/file?'+new URLSearchParams({itemId:String(id),op:'stat',driveId:root.OMNI_CONFIG.driveId}))).json();
  if(meta.parentReference?.driveId!==root.OMNI_CONFIG.driveId||!meta.parentReference?.path?.includes('root:'))throw Error('Hub metadata does not identify this selected-drive item path.');
  const parent=decodeURIComponent(meta.parentReference.path.split('root:')[1]).replace(/^\//,'');const path=clean((parent?parent+'/':'')+safeName(meta.name));items.set(id,path);return path;
 }
 async function copy(itemId,parentId,name){
  if(!root.CCProfiles?.owner())throw Error('Team tool copy is not allowed.');
  if(!rules()?.copyPatterns?.length)throw Error('Hub copy rules are not available; refresh before copying.');
  if(typeof itemId!=='string'||typeof parentId!=='string'||!itemId||!parentId)throw Error('Selected-drive source and parent IDs are required.');
  return request('/v1/actions/copy',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({itemId,parentId,name:safeName(name),operationId:root.crypto.randomUUID()})});
 }
 async function migratePersonal(){
  if(root.CCProfiles?.owner()||me?.profile?.role==='owner')throw Error('Migration requires your own team profile.');
  if(migrationMode)throw Error('Personal migration is already running.');migrationMode=true;try{
  const verified=await (await request('/v1/me',{},true)).json();if(verified.profile?.email!==email())throw Error('Personal migration requires the verified owner of this team profile.');
  const who=email(),at=epoch(),start='/me/drive/root:/Apps/Omni Command Center/'+encodeURIComponent(who),files=[];let bytes=0;
  async function walk(parent,relative=''){
   let u=parent+':/children?$top=200';const seen=new Set();
   while(u){if(seen.has(u)||seen.size>=100)throw Error('Migration listing is incomplete.');seen.add(u);let result;try{result=await g(u);}catch(e){if(e.status===404)return;throw e;}
    if(who!==email()||at!==epoch())throw Error('Migration identity changed.');
    for(const row of result.value||[]){const rel=relative+safeName(row.name);if(row.folder)await walk(parent+'/'+encodeURIComponent(row.name),rel+'/');else{
     if(files.length>=500||Number(row.size)>2097152)throw Error('Migration exceeds its review limit; no partial import was submitted.');
     const response=await g(parent+'/'+encodeURIComponent(row.name)+':/content',{raw:true}),content=await utf8(await response.arrayBuffer());bytes+=new TextEncoder().encode(content).length;if(bytes>8388608)throw Error('Migration exceeds its review limit; nothing was imported.');files.push({relative:rel,content});
    }}u=result['@odata.nextLink']||null;if(u){const next=new URL(u);if(next.origin!=='https://graph.microsoft.com'||!next.pathname.startsWith('/v1.0/me/drive/'))throw Error('Invalid migration continuation.');u=parent+':/children'+next.search;}
   }
  }
  await walk(start);if(who!==email()||at!==epoch())throw Error('Migration identity changed.');
  let deviceSettings=null;try{const raw=root.localStorage?.getItem('omni.personal27.'+encodeURIComponent(who));if(raw)deviceSettings=JSON.parse(raw);}catch{throw Error('Device settings cannot be read; migration was not submitted.');}
  const result=await (await request('/v1/actions/migrate-personal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({files,deviceSettings,legacyConfirmedEmpty:files.length===0&&!deviceSettings,operationId:root.crypto.randomUUID()})},true)).json();if(['complete','empty'].includes(result.status))migratedProfiles.add(who);return result;
  }finally{migrationMode=false;}
 }
 async function fallbackProfile(reason){
  const who=email();profileFallbacks.set(who,reason);try{auth.storage.setItem('omni.hub28.fallback.'+who,reason);}catch{}
  try{await request('/v1/actions/profile-rollback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({reason,operationId:root.crypto.randomUUID()})},true);}catch{/* Device stays on legacy transport even while the server is unavailable. */}
  remote={mode:'off',deploymentVerified:false};
  if(config().legacyFallbackUrl&&root.location?.replace){const target=new URL(config().legacyFallbackUrl,root.location.href);if(target.origin===root.location.origin)root.location.replace(target.href);}
 }
 async function verifyDeviceSettings(){
  let device=null;try{const raw=root.localStorage?.getItem('omni.personal27.'+encodeURIComponent(email()));if(raw)device=JSON.parse(raw);}catch{throw Error('Device settings could not be checked; originals retained.');}
  if(!device)return;if(!device.docs||typeof device.docs!=='object')throw Error('Device settings need review; originals retained.');
  const cloud=await file(personalRoot()+'/settings.json');for(const [key,value]of Object.entries(device)){if(key==='updatedAt')continue;if(key==='docs'){for(const [id,row]of Object.entries(value))if(JSON.stringify(cloud.docs?.[id])!==JSON.stringify(row))throw Error('Device and Hub settings differ; originals retained for review.');}else if(JSON.stringify(cloud[key])!==JSON.stringify(value))throw Error('Device metadata differs; originals retained for review.');}
 }
 async function initialize(options){auth=options;try{const saved=auth.storage.getItem('omni.hub28.fallback.'+email());if(['migration-unavailable','board-load-failed'].includes(saved))profileFallbacks.set(email(),saved);}catch{}await refreshPolicy(true).catch(async e=>{if(e.redirectPending23)throw e;if(config().autoFallback===true&&root.CCTeams21?.forIdentity(email()))await fallbackProfile('board-load-failed');});if(!enabled()){if(config().deploymentVerified===true&&config().legacyFallbackUrl&&me&&([false,'off'].includes(me.profile?.hub)||profileFallbacks.has(email()))&&root.location?.replace){const target=new URL(config().legacyFallbackUrl,root.location.href);if(target.origin===root.location.origin)root.location.replace(target.href);}return null;}if(!me)me=await (await request('/v1/me')).json();if(String(me?.profile?.email||'').toLowerCase()!==email())throw Error('Hub profile identity mismatch.');if(root.CCProfiles?.set&&!root.CCProfiles.profile)root.CCProfiles.set(me.profile,email());if(me?.profile?.role!=='owner'&&config().autoMigrate===true){try{const status=await migrationStatus();if(!['complete','empty'].includes(status.status))await migratePersonal();await verifyDeviceSettings();}catch(e){lastError='Saved settings were retained; this board returned to the previous file transport: '+e.message;await fallbackProfile('migration-unavailable');return null;}}rolloutGuardUntil=Date.now()+300000;return me;}
 async function getHealth(force=false,diagnostic=false){
  if(!enabled()&&!diagnostic)return null;if(!force&&Date.now()-healthAt<60000)return health;
  health=await (await request('/v1/health',{},diagnostic)).json();healthAt=Date.now();return health;
 }
 function installUI(){
  if(!root.document||typeof render!=='function')return;
  const healthView=async()=>{
   if(!root.CCProfiles?.owner())return '';
   let h;try{h=await getHealth(true,true);}catch(e){return '<h2>Health</h2>'+err(e)+'<button class="btn" data-x="hubHealth28">Retry</button>';}
   const task=r=>{try{return typeof r.sourceTask==='string'?JSON.parse(r.sourceTask):r.sourceTask||{};}catch{return {};}};
   const writer=r=>r.writer||task(r).taskName||null,result=r=>r.error||r.readError||(Number.isInteger(task(r).result)?'Task result '+task(r).result+'; '+(task(r).state||'Unknown'):'Writer result not recorded');
   const cadence=r=>Number.isFinite(r.cadenceSeconds)&&r.cadenceSeconds>0?r.cadenceSeconds+' seconds'+(r.cadenceVerified===true?'':' (unverified)'):r.cadenceVerified===true&&r.cadenceSeconds!==undefined?'On change':'Unknown (unverified)';
   const rows=h?.sources||[],cell=v=>'<td>'+esc(v===null||v===undefined||v===''?'Not recorded':v)+'</td>';
   return '<style>#view tr.hub-health-red28,#view tr.hub-health-red28 td{background:#4c1b23;color:#ffe0e4;box-shadow:inset 3px 0 #f36f82}#view .hub-health-status28[data-status="red"]{color:#ff9bab;font-weight:700}</style><h2>Health</h2><div class="acts"><button class="btn pri" data-x="hubHealth28">Retry</button><span>'+rows.length+' sources</span></div><p>'+esc(h?.at||'Health date not recorded')+'</p><div class="tbl"><table class="t6"><thead><tr>'+['Source','Status','Last writer run','Writer last good','Source last good','Source as of','Cadence','Writer','Rows','Result'].map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr class="hub-health-row28'+(r.status==='red'?' hub-health-red28':'')+'" data-status="'+esc(r.status||'unknown')+'" data-source-id="'+esc(r.id||r.path||'')+'">'+cell(r.path||r.sourcePath||r.id)+'<td><span class="hub-health-status28" data-status="'+esc(r.status||'unknown')+'">'+esc(r.status||'unknown')+'</span></td>'+cell(r.lastRun)+cell(r.writerLastGood)+cell(r.lastGood)+cell(r.sourceAsOf||r.asOf)+cell(cadence(r))+cell(writer(r))+cell(r.rows)+cell(result(r))+'</tr>').join('')+'</tbody></table></div>';
  };
  const beforeNav=paintNav;paintNav=function(...args){if(root.CCProfiles?.owner())V.admin_health=healthView;else delete V.admin_health;return beforeNav(...args);};
  X.hubHealth28=async()=>{if(!root.CCProfiles?.owner())return;healthAt=0;await render();};
  root.setInterval(()=>{void refreshPolicy().catch(()=>{});},30000);
  const before=render;render=async function(...args){await refreshPolicy().catch(()=>{});const result=await before(...args);const owner=root.CCProfiles?.owner();
   const menu=document.getElementById('account-menu23');let migrate=document.getElementById('hub-migrate28');if(!owner&&root.CCProfiles?.profile&&!enabled()&&config().bootstrap&&config().deploymentVerified&&menu&&!migrate){migrate=document.createElement('button');migrate.id='hub-migrate28';migrate.className='btn';migrate.textContent='Move saved settings to Hub';migrate.onclick=async()=>{migrate.disabled=true;try{const result=await migratePersonal();toast(result.status==='complete'||result.status==='empty'?'Saved settings copied to Hub; originals retained.':'Migration needs review; original saves retained.');}catch(e){toast(e.message);}finally{migrate.disabled=false;}};menu.append(migrate);}else if(owner||enabled())migrate?.remove();
   document.getElementById('hub-redline28')?.remove();
   if(owner&&cur.tab==='command'&&sub()==='today'){
    await getHealth().catch(()=>{});
    // Concurrent renders may finish the shared health read together. Replace only
    // after that await and recheck navigation so one current-page line survives.
    if(!root.CCProfiles?.owner()||cur.tab!=='command'||sub()!=='today')return result;
    document.querySelectorAll('#hub-redline28').forEach(n=>n.remove());
    const count=enabled()&&Number.isInteger(health?.red)&&health.red>0?health.red:null;
    if(controlError||count!==null){const n=document.createElement('div');n.id='hub-redline28';n.className='hub-health-line28';n.dataset.hubState28=controlError?'source-error':'health';n.style.cssText='font-size:12px;line-height:1.3;margin:3px 0;color:#ef8796';
     if(controlError){n.setAttribute('role','alert');const reason=document.createElement('span');reason.textContent='Hub status unavailable: '+controlError+' ';n.append(reason);const retry=document.createElement('button');retry.className='btn';retry.textContent='Retry';retry.style.cssText='font-size:12px;padding:1px 5px;min-height:0';retry.onclick=async()=>{healthAt=0;await refreshPolicy(true).catch(()=>{});await render();};n.append(retry);}
     else{const link=document.createElement('a');link.href='#admin-health';link.textContent=count+' sources red';link.style.cssText='color:inherit;text-decoration:underline';link.onclick=e=>{e.preventDefault();if(root.CCProfiles?.owner())go('admin','health');};n.append(link);}view.prepend(n);}
   }return result;
  };
 }
 root.CCHub28={fallbackProfile,enabled,shared,graphScopes,refreshPolicy,initialize,file,put,folder,copy,allowedWrite,confirms,personalRoot,ensurePersonal,personalRead,personalReadFile,queuePersonal,migratePersonal,migrationStatus,getHealth,listGraph,fetchGraph,upload,token,installUI,get status(){return {enabled:enabled(),page:pageKey(),pageMode:pageMode(),rolloutMode:remote?.mode||config().mode,identity:email(),lastError,remoteAt};}};
 if(typeof module==='object')module.exports=root.CCHub28;
})(globalThis);
