// Real synced files are read only. Each surface gets a separate temporary write overlay.
const fs=require('node:fs/promises'), path=require('node:path'),os=require('node:os'),crypto=require('node:crypto'),http=require('node:http');
const {chromium}=require('playwright');
const {spawnSync}=require('node:child_process');
const app=process.env.CC_APP_ROOT||path.resolve(__dirname,'..');
const synced=path.join(os.homedir(),'Omni Mechanical Inc/OmniMech - Documents');
const root='Open Construction Projects/Claude outputs';
const reference=path.join(os.tmpdir(),'omni-parity-1206/artifact-8ef19b64');
const localProof='C:/OmniAgent/local/proof/46';
const folder=path.basename(process.env.CC_PARITY_OUTPUT||'shots-11');
if(!/^[\w-]+$/.test(folder))throw Error('Invalid local evidence directory');
const report=path.join(localProof,folder);
const privateDir=path.join(localProof,'omni-parity-final-'+Date.now());
const archivedJobboard=path.join(os.tmpdir(),'omni-r13-private/jobboard');
const privateJobboard=!process.env.CC_LIVE_SYNC&&require('node:fs').existsSync(archivedJobboard)?archivedJobboard:path.join(synced,'Accounting/Tom/JobBoard/publish');
const registry=new Map([['01GGP5ZUAQ5AQNNAJSKFAZBXMW3DRP67AG',root]]);
const events=[], pages=[], seeds=new Map(),jobboardReads=[];
let mailAttachmentFixture=null;
async function photoRegistry(){try{const data=JSON.parse(await fs.readFile(path.join(synced,root,'boards/content/phototrace.json'),'utf8'));for(const row of Object.values(data.files||{})){if(row.item&&row.name&&row.dir){const rel=row.dir.startsWith('Claude outputs/')?'Open Construction Projects/'+row.dir+'/'+row.name:row.dir.startsWith('Open Construction Projects/')?row.dir+'/'+row.name:row.dir.startsWith('Marketing/')?row.dir+'/'+row.name:'Marketing/Social Media/BuildOps Photos/'+row.dir+'/'+row.name;registry.set(row.item,rel);}}}catch{}}
const safe=(base,p)=>{const full=path.resolve(base,p);if(full!==base&&!full.startsWith(base+path.sep))throw Error('Path escapes test root');return full;};
const id=p=>{const key=crypto.createHash('sha256').update(p).digest('hex').slice(0,34).toUpperCase();registry.set(key,p);return key;};
const text=payload=>({content:[{type:'text',text:typeof payload==='string'?payload:JSON.stringify(payload)}],payload});
async function actual(surface,relative){
 const temp=safe(path.join(privateDir,surface),relative);try{return await fs.readFile(temp)}catch{}
 const frozen=process.env.CC_FIXTURE_DIR?safe(process.env.CC_FIXTURE_DIR,relative):null;
 if(frozen){try{return await fs.readFile(frozen)}catch{}}
 const job=relative.replace(/\/+$/,'').match(/^Accounting\/Tom\/JobBoard\/publish\/([^/]+)\/(.+)$/i);
 let bytes;
 if(job&&!process.env.CC_LIVE_SYNC){try{bytes=await fs.readFile(safe(privateJobboard,job[1]+'/'+job[2]));jobboardReads.push({surface,relative});}catch{}}
 if(!bytes){if(!seeds.has(relative))seeds.set(relative,await fs.readFile(safe(synced,relative)));bytes=seeds.get(relative);}
 if(frozen){await fs.mkdir(path.dirname(frozen),{recursive:true});await fs.writeFile(frozen,bytes);}
 return bytes;
}
async function write(surface,relative,content){
let changes=null;
try{let previous;try{previous=JSON.parse((await actual(surface,relative)).toString('utf8'));}catch{previous={};}const next=typeof content==='string'?JSON.parse(content):content;
const a=previous.docs||previous,b=next.docs||next;changes={};for(const key of new Set([...Object.keys(a),...Object.keys(b)])){if(JSON.stringify(a[key])!==JSON.stringify(b[key]))changes[key]={before:a[key],after:b[key]};}
}catch{}
const file=safe(path.join(privateDir,surface),relative);await fs.mkdir(path.dirname(file),{recursive:true});await fs.writeFile(file,typeof content==='string'?content:JSON.stringify(content));events.push({surface,op:'write',path:relative,content,changes});return true;}
async function list(surface,relative){const clean=relative.replace(/\/+$/,'');const parent='Accounting/Tom/JobBoard/publish';let folder,base;if(clean===parent){folder=process.env.CC_LIVE_SYNC?safe(synced,parent):privateJobboard;base=parent;}else if(/^Accounting\/Tom\/JobBoard\/publish\/\d{4}-\d{2}-\d{2}$/.test(clean)){folder=process.env.CC_LIVE_SYNC?safe(synced,clean):safe(privateJobboard,clean.slice(parent.length+1));base=clean;}else{folder=safe(synced,clean);base=clean;}const entries=await fs.readdir(folder,{withFileTypes:true});return Promise.all(entries.map(async e=>{const rel=base+'/'+e.name;const stat=await fs.stat(safe(folder,e.name));return {name:e.name,id:id(rel),size:stat.size,type:e.isDirectory()?'folder':'file',folder:e.isDirectory()?{}:undefined,file:e.isFile()?{}:undefined};}));}
function locationOf(value){value=decodeURIComponent(String(value));const uri=value.match(/^file:\/\/\/[^/]+\/(.*)$/);if(uri)value=uri[1];if(registry.has(value))return registry.get(value);return value.replace(/^\/+/, '');}
async function mailIO(surface,args={}){
 const relative=root+'/cc-fixes-1204/shots-11/mail-private.json';
 let data;try{data=JSON.parse((await actual(surface,relative)).toString('utf8'));}catch{throw Error('needs signed-in check: private mailbox export absent');}
 const p=decodeURIComponent(args.p||''),u=new URL('https://offline.invalid'+(p||'/'));
 const field=value=>value?.emailAddress?.address||value?.address||value||'';
 let rows=data.messages.filter(x=>!x._deleted);
 const attachmentPath=p.match(/\/messages\/([^/?]+)\/attachments(?:\/([^/?]+)\/\$value)?/);
 if(attachmentPath&&attachmentPath[1]==='parity-thursday-report'&&mailAttachmentFixture){
  if(attachmentPath[2]===mailAttachmentFixture.id)return {__binary:true,base64:mailAttachmentFixture.bytes.toString('base64')};
  return {value:[{id:mailAttachmentFixture.id,name:mailAttachmentFixture.name,contentType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',size:mailAttachmentFixture.bytes.length,isInline:false}]};
 }
 if(attachmentPath)throw Error('Sample attachment requested outside the Thursday report fixture');
 const folder=args.folder||p.match(/\/mailFolders\/([^/?]+)/)?.[1];
 if(folder){const f=data.folders.find(x=>x.id===folder||x.path.toLowerCase()===folder.toLowerCase());rows=rows.filter(x=>x.parentFolderId===f?.id);}
 const filter=u.searchParams.get('$filter')||'',sender=args.sender||filter.match(/from\/emailAddress\/address eq '([^']+)'/)?.[1];
 if(sender&&/sigma/i.test(sender)&&mailAttachmentFixture)rows.unshift({id:'parity-thursday-report',subject:'Daily Reports Weekly · parity fixture',receivedDateTime:new Date().toISOString(),from:{emailAddress:{address:sender,name:'Report fixture'}},hasAttachments:true,webLink:'https://example.invalid/parity-thursday-report'});
 if(sender)rows=rows.filter(x=>String(field(x.from)).toLowerCase()===sender.toLowerCase());
 const after=args.afterDateTime||filter.match(/receivedDateTime ge ([^ ]+)/)?.[1],before=args.beforeDateTime||filter.match(/receivedDateTime lt ([^ ]+)/)?.[1];
 if(after)rows=rows.filter(x=>Date.parse(x.receivedDateTime)>=Date.parse(after));if(before)rows=rows.filter(x=>Date.parse(x.receivedDateTime)<Date.parse(before));
 if(/isRead eq false/.test(filter))rows=rows.filter(x=>x.isRead===false);
 const query=args.query||u.searchParams.get('$search');if(query){const q=query.replace(/^"|"$/g,'').toLowerCase();rows=rows.filter(x=>(x.subject+' '+x.bodyPreview+' '+x.body?.content).toLowerCase().includes(q));}
 const id=args.id||p.match(/\/messages\/([^/?]+)/)?.[1];
 if(id){const row=data.messages.find(x=>x.id===id||x.internetMessageId===id);if(!row)throw Error('Message absent from private snapshot');
  if(args.method&&args.method!=='GET'){const body=typeof args.body==='string'?JSON.parse(args.body):args.body||{};if(/\/move$/.test(p))row.parentFolderId=body.destinationId;else if(args.method==='DELETE')row._deleted=true;else Object.assign(row,body);await write(surface,relative,JSON.stringify(data));return row;}
  return row;
 }
 rows.sort((a,b)=>String(b.receivedDateTime||b.lastModifiedDateTime||'').localeCompare(a.receivedDateTime||a.lastModifiedDateTime||''));
 const offset=Number(args.offset||u.searchParams.get('$skip')||0),limit=Number(args.limit||u.searchParams.get('$top')||100);
 return {value:rows.slice(offset,offset+limit),'@odata.count':rows.length,exportedAt:data.exportedAt,partialSnapshot:true};
}
async function io(surface,{op,relative,content,tool,args={}}){
 if(op==='own-drive33'){
  const p=decodeURIComponent(args.p),method=args.method||'GET',email=String(args.email||'').toLowerCase();if(!/^[a-z0-9.@_-]+$/.test(email))throw Error('403 invalid isolated drive identity');
  const match=p.match(/^\/me\/drive\/root(?::\/(.*?))?(?::)?\/(children|content)(?:\?|$)/);if(!match)throw Error('404 unsupported isolated own-drive operation');
  const own='__own-drive33/'+email+'/'+(match[1]||'');
  if(match[2]==='children'){const body=typeof args.body==='string'?JSON.parse(args.body):args.body||{};if(method==='POST'&&body.folder){if(/[\\/]/.test(body.name))throw Error('403 unsafe folder name');return {id:id(own+'/'+body.name),name:body.name,folder:{}};}return {value:[]};}
  if(method==='PUT'){await write(surface,own,args.body);return {id:id(own)};}
  return JSON.parse((await actual(surface,own)).toString('utf8'));
 }

 if(op==='calendar'){return JSON.parse((await actual(surface,root+'/cc-fixes-1204/shots-11/calendar-private.json')).toString('utf8'));}
 if(op==='stat'){
  const rel=locationOf(relative),stat=await fs.stat(safe(synced,rel));return {eTag:'local-temp-version',id:id(rel),name:path.basename(rel),size:stat.size,lastModifiedDateTime:stat.mtime.toISOString(),folder:stat.isDirectory()?{}:undefined,file:stat.isFile()?{}:undefined};
 }
 if(op==='item'){
  const rel=locationOf(relative);
  if(args.action==='children')return {value:await list(surface,rel)};
  if(args.action==='content')return io(surface,{op:'read',relative:rel});
  return io(surface,{op:'stat',relative:rel});
 }
 if(op==='mail')return mailIO(surface,args);
 if(op==='read'){const bytes=await actual(surface,locationOf(relative));return /\.(?:xlsx?|jpe?g|png|gif|webp|heic)$/i.test(relative)?{base64:bytes.toString('base64')}:bytes.toString('utf8').replace(/^\uFEFF/,'');}
 if(op==='write')return write(surface,locationOf(relative),content);
 if(op==='list')return list(surface,locationOf(relative));
 if(op==='photo'){await photoRegistry();return {base64:(await actual(surface,locationOf(relative))).toString('base64')};}
 if(op==='todo'){
  const relative=root+'/assistant/todo-snapshot.json';const snapshot=JSON.parse((await actual(surface,relative)).toString('utf8').replace(/^\uFEFF/,''));
  const match=args.p.match(/\/me\/todo\/lists\/(.*?)\/tasks(?:\/(.*?))?(?:\?|$)/);
  if(!match){
   if(args.method==='POST'){const body=typeof args.body==='string'?JSON.parse(args.body):args.body;const list={id:'local-list-'+crypto.randomUUID(),...body};snapshot.lists.push({list,tasks:[]});await write(surface,relative,JSON.stringify(snapshot));return list;}
   return {value:snapshot.lists.map(row=>row.list)};
  }
  const list=snapshot.lists.find(row=>row.list.id===match[1]);if(!list)throw Error('Task list is absent from the real snapshot');
  if(args.method&&args.method!=='GET'){
   const body=typeof args.body==='string'?JSON.parse(args.body):args.body||{};let task;
   if(match[2]){task=list.tasks.find(row=>row.id===match[2]);if(!task)throw Error('Task is absent from snapshot');if(args.method==='DELETE')task._deleted=true;else Object.assign(task,body);}
   else {task={id:'local-test-'+crypto.randomUUID(),status:'notStarted',...body};list.tasks.push(task);}
   await write(surface,relative,JSON.stringify(snapshot));return task;
  }
  let tasks=list.tasks.filter(row=>!row._deleted);if(/status ne ['"]completed['"]/i.test(args.p))tasks=tasks.filter(row=>row.status!=='completed');
  return {value:tasks};
 }
 if(op==='mirror'){
  const relative=root+'/'+args.store;
  const raw=JSON.parse((await actual(surface,relative)).toString('utf8').replace(/^\uFEFF/,''));
  if(args.method&&args.method!=='GET'){
   const key=Object.keys(raw.docs).find(key=>String(raw.docs[key].listId)===String(args.id))||('new-'+crypto.randomUUID());
   raw.docs[key]={...(raw.docs[key]||{}),...(typeof args.body==='string'?JSON.parse(args.body):args.body)?.fields,...(args.fields||{})};
   await write(surface,relative,JSON.stringify(raw));return {id:raw.docs[key].listId||key,fields:raw.docs[key]};
  }
  return {value:Object.entries(raw.docs).filter(([k,v])=>!v._deleted).map(([key,v])=>({id:String(v.listId||key.replace(/^[tu]-/,'')),fields:v}))};
 }
 if(op==='mcp'){
  if(tool==='outlook_email_search'){const result=await mailIO(surface,args);const value=result.value.map(m=>({...m,sender:m.from?.emailAddress?.address||'',senderName:m.from?.emailAddress?.name||'',summary:m.bodyPreview}));return {content:value.map(m=>({type:'text',text:JSON.stringify(m)})),payload:value};}
  if(tool==='read_resource'&&args.uri?.startsWith('mail:///messages/'))return text(await mailIO(surface,{id:decodeURIComponent(args.uri.split('/messages/')[1])}));
  if(tool==='read_resource'){
   if(!args.uri?.startsWith('file:///'))throw Error('needs signed-in check: no password-free mail export');
   await photoRegistry();const rel=locationOf(args.uri);if(/\.xlsx?$/i.test(rel)){const bytes=await actual(surface,rel);const code="import sys,io,datetime,openpyxl; w=openpyxl.load_workbook(io.BytesIO(sys.stdin.buffer.read()),data_only=True,read_only=True); s=w['Vendor Balance Detail'] if 'Vendor Balance Detail' in w.sheetnames else w.active; fmt=lambda v:v.strftime('%m/%d/%Y') if isinstance(v,(datetime.date,datetime.datetime)) else '' if v is None else str(v); print('\\n'.join('\\t'.join(fmt(v) for v in r) for r in s.iter_rows(values_only=True)))";const out=spawnSync('py',['-c',code],{input:bytes,maxBuffer:32*1024*1024});if(out.status)throw Error('Workbook export failed');return text(out.stdout.toString('utf8'));}if(/\.(jpe?g|png|webp)$/i.test(rel))return {content:[{type:'image',mimeType:/\.png$/i.test(rel)?'image/png':'image/jpeg',data:(await actual(surface,rel)).toString('base64')}]};try{const rows=await list(surface,rel);return text(rows.map(e=>`${e.name} (${e.type}, ${e.size} bytes) file:///local/${e.id}`).join('\n'));}catch(e){if(e.code!=='ENOTDIR') {try{return text((await actual(surface,rel)).toString('utf8'))}catch{throw Error('404 '+rel)}}return text((await actual(surface,rel)).toString('utf8'));}
  }
  if(tool==='sharepoint_upload_file'){
   const parent=registry.get(args.parentItemId);if(!parent){await write(surface,'__connector__/sharepoint/'+args.parentItemId+'/'+args.filename,args.content);return text({id:id(args.parentItemId+'/'+args.filename)});}
   const rel=parent+'/'+args.filename;await write(surface,rel,args.content);return text({id:id(rel)});
  }
  if(tool==='sharepoint_create_folder'){
   const parent=registry.get(args.parentItemId);if(!parent)throw Error('unresolved source folder ID');
   return text({id:id(parent+'/'+args.name)});
  }
  if(/fire_trigger|outlook_create_draft|outlook_send|outlook_move|todo_|sharepoint_copy_item/i.test(tool)){await write(surface,'__connector__/'+tool+'/'+crypto.randomUUID()+'.json',JSON.stringify(args));return text({id:'local-test-'+crypto.randomUUID(),testOnly:true});}
  events.push({surface,op:'unsupported',tool});
  throw Error(/outlook|mail|calendar|todo/i.test(tool)?'needs signed-in check: mailbox/task API unavailable':'connector data source unavailable offline: '+tool);
 }
 throw Error('Unknown local operation');
}
const bootstrap=()=>{
 // Action parity deliberately opens collapsed lists; visual/default-state tests
 // turn this off before DOMContentLoaded and verify the product defaults.
 window.__parityAutoExpand18=true;
 document.addEventListener('DOMContentLoaded',()=>new MutationObserver(()=>{
  if(window.__parityAutoExpand18===false)return;
  document.querySelectorAll('#view details:not([open])').forEach(d=>{if(!d.closest('[data-spend-history],[data-spend-unassigned],[data-spend-doubtful]'))d.open=true;});
 }).observe(document.body,{childList:true,subtree:true}));
 const mcp={callTool:async(server,tool,args)=>window.__localIO({op:'mcp',tool,args})};
 window.claude={use:async cap=>cap==='mcp'?mcp:cap==='user'?{id:async()=>({id:'local-parity',name:'Local parity'})}:null};
 window.MOCK={graph:async(p,opt={})=>{
  const decoded=decodeURIComponent(p);const m=decoded.match(/root:\/([^?]+)/);
  if(decoded.startsWith('/me/drive/root')&&window.__ownDriveFixture33)return window.__localIO({op:'own-drive33',args:{p:decoded,method:opt.method||'GET',body:opt.body,email:CCProfiles.email}});
  if(/^\/me\/drive\/items\/[^/]+\/invite$/.test(decoded))return window.__localIO({op:'own-invite',args:{p:decoded,body:opt.body}});
  if(decoded==='/me/drive/root/children')return window.__localIO({op:'own-root',args:{p:decoded,body:opt.body}});
  if(m&&decoded.includes(':/thumbnails/')){const relative=m[1].split(':/thumbnails/')[0],value=await window.__localIO({op:'read',relative});return value?.base64?Uint8Array.from(atob(value.base64),c=>c.charCodeAt(0)).buffer:value;}
  if(m){const relative=m[1].replace(/:\/(content|children)$/,'').replace(/:$/,'');if(opt.method&&opt.method!=='GET')return window.__localIO({op:'write',relative,content:opt.body});
   if(decoded.includes(':/children'))return {value:await window.__localIO({op:'list',relative})};
   if(decoded.includes(':/content')){const value=await window.__localIO({op:'read',relative});return value?.base64?Uint8Array.from(atob(value.base64),c=>c.charCodeAt(0)).buffer:value;}
   return window.__localIO({op:'stat',relative});
  }
  const thumbnail=decoded.match(/\/items\/([^/]+)\/thumbnails\/0\/[^/]+\/content$/);
  if(thumbnail){const bytes=await window.__localIO({op:'photo',relative:thumbnail[1]});return Uint8Array.from(atob(bytes.base64),c=>c.charCodeAt(0)).buffer;}
  const itemPath=decoded.match(/\/drives\/[^/]+\/items\/([^/?]+)(?:\/(content|children))?(?:\?|$)/);
  if(itemPath)return window.__localIO({op:'item',relative:itemPath[1],args:{action:itemPath[2]}});
  if(/^\/me\/(?:mailFolders|messages)(?:[/(?]|$)/.test(p)){const value=await window.__localIO({op:'mail',args:{p:decoded,method:opt.method||'GET',body:opt.body}});return value?.__binary?Uint8Array.from(atob(value.base64),c=>c.charCodeAt(0)).buffer:value;}
  if(p.startsWith('/me/calendarView'))return window.__localIO({op:'calendar',args:{p:decoded}});
  if(p.startsWith('/me/todo/lists'))return window.__localIO({op:'todo',args:{p:decoded,method:opt.method||'GET',body:opt.body}});
  if(p.startsWith('/sites/')){
   if(!p.includes('/lists/'))return {id:p.includes('personal')?'local-management':'local-omni'};
   const isMgmt=typeof MGMT!=='undefined'&&decoded.includes('/lists/'+MGMT.list+'/');
   const store=isMgmt?'boards/mgmt/todos.json':decoded.includes('Uniform Order Lines Archive')?'boards/uniform/archive.json':decoded.includes('Uniform Order Lines')?'boards/uniform/lines.json':null;
   if(store){const match=decoded.match(/\/items\/([^/?]+)/);const body=typeof opt.body==='string'?JSON.parse(opt.body):opt.body;return window.__localIO({op:'mirror',args:{store,method:opt.method||'GET',id:match?.[1],body,fields:match?body:undefined}});}
  }
  if(opt.method&&opt.method!=='GET'){const result=await window.__localIO({op:'write',relative:'__connector__/graph/'+encodeURIComponent(p)+'.json',content:typeof opt.body==='string'?opt.body:JSON.stringify(opt.body)});return {id:'local-test-write',testOnly:true};}
  const photo=p.match(/\/items\/([^/]+)\/thumbnails\//);if(photo)return {url:'https://parity.local.invalid/photo/'+photo[1]};
  if(/^\/me\?/.test(p))return {displayName:'Local parity',mail:'tcm@omnimechusa.com'};
  throw Error('needs signed-in check: no password-free Graph export for '+p.split('?')[0]);
 }};
 const networkFetch=window.fetch.bind(window);
 window.fetch=async(input,opt={})=>{
  const url=typeof input==='string'?input:input.url;
  if(url.startsWith('https://graph.microsoft.com/v1.0')){
   const p=url.slice('https://graph.microsoft.com/v1.0'.length);
   try{
    if(/\/createUploadSession$/.test(p)){
     const decoded=decodeURIComponent(p);const relative=decoded.match(/\/items\/(.*)\/createUploadSession$/)?.[1];
     return new Response(JSON.stringify({uploadUrl:location.origin+'/_test-upload?path='+encodeURIComponent(relative)}),{headers:{'Content-Type':'application/json'}});
    }
    const value=await window.MOCK.graph(p,opt);
    return new Response(value instanceof ArrayBuffer?value:typeof value==='string'?value:JSON.stringify(value),{headers:{'Content-Type':value instanceof ArrayBuffer?'application/octet-stream':typeof value==='string'?'text/plain':'application/json'}});
   }catch(error){return new Response(JSON.stringify({error:{message:error.message}}),{status:/ENOENT|404/.test(error.message)?404:403,headers:{'Content-Type':'application/json'}});}
  }
  if(url.startsWith(location.origin+'/_test-upload?')){
   const relative=new URL(url).searchParams.get('path');let content=opt.body;if(content instanceof Uint8Array)content=new TextDecoder().decode(content);
   await window.__localIO({op:'write',relative,content});return new Response('{}',{status:200,headers:{'Content-Type':'application/json'}});
  }
  return networkFetch(input,opt);
 };
};
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{
 const u=new URL(req.url,'http://localhost'),m=u.pathname.match(/^\/(app|artifact)\/(.*)$/);if(!m)return res.writeHead(404).end();
 const surface=m[1],relative=decodeURIComponent(m[2]||'index.html');
 if(relative==='mock.js'){res.setHeader('Content-Type','text/javascript');return res.end('/* local data adapter installed before boot */');}
 let body;
 if(surface==='artifact'&&['chats.json','lastreplies.json','meta.json'].includes(relative))body=await actual(surface,root+'/boards/cc/'+relative);
 else {try{body=await fs.readFile(safe(surface==='app'?app:reference,relative));}catch(error){if(surface==='artifact'&&(relative.startsWith('cc/')||relative.startsWith('boards/lib/')))body=await fs.readFile(safe(app,relative));else throw error;}}
 if(surface==='app'&&relative==='app.js')body=Buffer.from(body.toString().replace('const DEMO =','let DEMO ='));
 if(surface==='artifact'&&relative==='cc/lib/ccv.js')body=Buffer.from(body.toString().replaceAll('#view','#main').replaceAll('getElementById("view")','getElementById("main")'));
 res.setHeader('Content-Type',mime[path.extname(relative)]||'application/octet-stream');
 return res.end(body);
 }catch(e){res.writeHead(404).end();}});
async function main(){await fs.mkdir(report,{recursive:true});await fs.mkdir(privateDir,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;const browser=await chromium.launch();
 try{for(const surface of (process.env.PARITY_SURFACES||'artifact,app').split(','))for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:1000}});page.on('pageerror',e=>console.log(JSON.stringify({surface,width,pageError:e.message}))); await page.exposeFunction('__localIO',request=>io(surface+'-'+width,request));await page.addInitScript(bootstrap);page.on('dialog',d=>d.accept(d.type()==='prompt'?'PARITY TEST':undefined));
  await page.context().route('https://parity.local.invalid/photo/*',async route=>{try{const bytes=await io(surface+'-'+width,{op:'photo',relative:new URL(route.request().url()).pathname.split('/').pop()});await route.fulfill({contentType:'image/jpeg',body:Buffer.from(bytes.base64,'base64')});}catch{await route.fulfill({status:404,body:''});}});
  await page.context().route('**/*',route=>route.request().url().startsWith('https://parity.local.invalid/')?route.fallback():route.request().url().startsWith(origin)||/^https:\/\/(cdn.jsdelivr.net|cdnjs.cloudflare.com|cdn.sheetjs.com|fonts.googleapis.com|fonts.gstatic.com)\//.test(route.request().url())||/^(blob:|data:)/.test(route.request().url())?route.continue():route.abort());
  await page.goto(origin+'/'+surface+'/?demo');await page.waitForTimeout(1500);
  if(surface==='artifact'){
   if(await page.locator('#ccOpenAnyway').count())await page.locator('#ccOpenAnyway').click();
   await page.waitForTimeout(22000);
   await page.locator('#top [data-top="Construction"]').click();
   await page.locator('#subs [data-sub="cm-todo"]').waitFor({timeout:30000});
  }else{
   await page.evaluate(()=>{
    DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-no-credential';scopedToken=async()=> 'local-no-credential';writeToken=async()=> 'local-no-credential';
   });
  }
  let routes=[];
  if(surface==='app')routes=await page.evaluate(()=>Object.keys(TABS).flatMap(tab=>subsOf(tab).map(([sub,label])=>({tab,sub,label}))));
  else {
   const tops=await page.locator('#top [data-top]').evaluateAll(nodes=>nodes.map(n=>n.dataset.top));
   for(const tab of tops){await page.evaluate(tab=>[...document.querySelectorAll('#top [data-top]')].find(n=>n.dataset.top===tab)?.click(),tab);await page.waitForTimeout(150);routes.push(...await page.locator('#subs [data-sub]').evaluateAll((nodes,tab)=>nodes.map(n=>({tab,sub:n.dataset.sub,label:n.textContent})),tab));}
  }
  console.log(JSON.stringify({surface,width,routes:routes.length,sections:surface==='artifact'?await page.evaluate(()=>Object.keys(window.CC_SECTIONS||{})):undefined}));
  const results=[];
  for(const route of routes){try{
   await page.evaluate(()=>{document.getElementById('sheetclose')?.click();document.getElementById('toolclose')?.click();});
   await page.evaluate(async({surface,route})=>{if(surface==='app'){cur.tab=route.tab;cur.sub[route.tab]=route.sub;await render();}else{[...document.querySelectorAll('#top [data-top]')].find(n=>n.dataset.top===route.tab)?.click();[...document.querySelectorAll('#subs [data-sub]')].find(n=>n.dataset.sub===route.sub)?.click();CC.render();}}, {surface,route});await page.waitForTimeout(350);
   const result=await page.evaluate(surface=>{const host=document.querySelector(surface==='app'?'#view':'#main');const shadows=[...host.querySelectorAll('*')].filter(n=>n.shadowRoot).map(n=>[...n.shadowRoot.children].filter(x=>x.tagName!=='STYLE').map(x=>x.innerText||'').join('\n')).join('\n');return {text:(host?.innerText||'')+'\n'+shadows,metrics:document.querySelector(surface==='app'?'.kpis':'#metrics')?.innerText||'',buttons:[...(host?.querySelectorAll('button,a,input,select,textarea')||[])].map(el=>({tag:el.tagName,label:(el.innerText||el.getAttribute('aria-label')||el.getAttribute('placeholder')||'').trim(),data:{...el.dataset},href:el.getAttribute('href'),type:el.type}))};},surface);
   result.buttons=await page.locator((surface==='app'?'#view':'#main')+' :is(button,a,input,select,textarea)').evaluateAll(nodes=>nodes.map(el=>({tag:el.tagName,label:(el.innerText||el.getAttribute('aria-label')||el.getAttribute('placeholder')||'').trim(),data:{...el.dataset},href:el.getAttribute('href'),type:el.type})));
   result.frames=[];for(const frame of page.frames().slice(1)){try{result.frames.push({url:frame.url(),text:await frame.locator('body').innerText({timeout:1000}),buttons:await frame.locator('button').allTextContents()});}catch{}}
   await page.evaluate(()=>window.scrollTo(0,0));const name=[surface,width,route.tab,route.sub].join('-').replace(/[^a-z\d_-]/ig,'_');await page.screenshot({path:path.join(report,name+'.png'),timeout:10000});
   result.actionTests=[];
   const scope=surface==='app'?'#view':'#main';
   // Repeated records share a handler; inventory every record control, exercise each handler/choice.
   const buttons=await page.locator(scope+' button').evaluateAll(nodes=>nodes.map((n,index)=>({index,label:n.textContent.trim(),data:{...n.dataset},visible:!!n.getClientRects().length})));
   const seen=new Set();
   for(const button of buttons){
    if(!button.visible)continue;
    const data=button.data;
    const key=[data.x||data.wa||data.sa||data.fa||data.fr||data.a||data.act||'',button.label.replace(/\d+/g,'#')].join('|');
    if(seen.has(key))continue;seen.add(key);
    const before=events.length;
    try{
     const candidate=page.locator(scope+' button').nth(button.index);
     if(!await candidate.isVisible({timeout:150}))continue;
     await candidate.click({timeout:750,force:true});await page.waitForTimeout(50);
     result.actionTests.push({key,label:button.label,data,status:'clicked',operations:events.slice(before)});
    }catch(error){result.actionTests.push({key,label:button.label,data,status:'unavailable',reason:String(error).slice(0,180),operations:events.slice(before)});}
   }
   results.push({...route,...result});
  }catch(error){results.push({...route,error:String(error)});}}
  await fs.writeFile(path.join(report,`${surface}-${width}-results.json`),JSON.stringify(results,null,2));pages.push({surface,width,routes:results.length,errors:results.filter(r=>r.error).length});await page.close();
 }}finally{await browser.close();server.close();await fs.writeFile(path.join(report,'events.json'),JSON.stringify(events,null,2));await fs.writeFile(path.join(report,'summary.json'),JSON.stringify({pages,privateDir},null,2));}
 console.log(JSON.stringify({pages,tempCopies:privateDir}));}
module.exports={sourceRoot:path.join(synced,root),server,io,bootstrap,report,privateDir,privateJobboard,events,jobboardReads,app,setMailAttachmentFixture(fixture){mailAttachmentFixture=fixture;}};
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;server.close();});
