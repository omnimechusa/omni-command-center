const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
const app=fs.readFileSync('app.js','utf8'),adapter=fs.readFileSync('lib/hub28.js','utf8');
const board='Open Construction Projects/Claude outputs/boards/',file=board+'leadtime/items.json';
function fixture({on=true,person='tcm@omnimechusa.com',team=false,search=''}={}){
 const state={calls:[],tokens:[],redirects:0,changed:0,documents:new Map()},session=new Map();let actor={username:person};
 const c={URL,URLSearchParams,Response,Headers,TextDecoder,TextEncoder,crypto:crypto.webcrypto,console,setTimeout,clearTimeout,AbortController,
  location:{origin:'https://board.example.test',href:'https://board.example.test/',search},
  OMNI_CONFIG:{driveId:'selected',hub:{mode:on?'on':'off',deploymentVerified:true,teamChecksPassed:team,baseUrl:'https://hub.example.test',scope:'api://f6df4acf-9197-40db-a065-b3fe92ac7bb8/access_as_user',writePaths:[file]}},
  fetch:async(url,opt={})=>{
   state.calls.push({url:String(url),...opt});if(state.respond)return state.respond(String(url),opt);
   if(String(url).endsWith('/v1/me'))return Response.json({profile:c.CCTeams21.forIdentity(actor.username),capabilities:state.capabilities||{staging:true}});
   if(String(url).endsWith('/v1/personal/migration'))return Response.json({status:state.migrationStatus||'complete'});
   if(String(url).endsWith('/v1/actions/migrate-personal'))return Response.json({status:'complete',staging:true});
   if(String(url).endsWith('/v1/actions/folder'))return Response.json({id:'hub-folder',folder:{},staging:true});
   if(String(url).endsWith('/v1/actions/copy'))return Response.json({ok:true,staging:true});
   if(String(url).includes('/v1/feeds/file')){const u=new URL(url),op=u.searchParams.get('op'),name=u.searchParams.get('path');if(op==='stat'&&state.documents.has(name))return Response.json({id:'known',eTag:'v1'});if(op==='list'&&state.documents.size)return Response.json({value:[...state.documents.keys()].filter(k=>k.startsWith(name+'/')&&!k.slice(name.length+1).includes('/')).map(k=>({id:'saved-'+k,name:k.slice(name.length+1),size:state.documents.get(k).length,file:{}}))});if(op!=='stat'&&state.documents.has(name))return new Response(state.documents.get(name),{headers:{'content-type':name.endsWith('.json')?'application/json':'text/plain'}});return Response.json(op==='stat'?{id:'known',eTag:'v1',...(/\.[a-z]+$/i.test(name||'')?{}:{folder:{}})}:op==='list'?{value:[{id:'child',name:'items.json'}]}:{docs:{x:{id:'x'}}},{headers:{ETag:'v1'}});}
   if(/\/v1\/actions\/(file|text)$/.test(String(url))){const body=JSON.parse(opt.body);state.documents.set(body.path,typeof body.content==='string'?body.content:JSON.stringify(body.content));return Response.json({ok:true,eTag:'v2',staging:true});}
   return Response.json({value:[],graph:true});
  }};c.window=c;vm.createContext(c);
 for(const f of ['lib/teams21.js','lib/profiles18.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
 c.CCProfiles.set(c.CCTeams21.forIdentity(person),person);vm.runInContext(adapter,c);
 const pca={acquireTokenSilent:async r=>{state.tokens.push(r);if(state.tokenError)throw state.tokenError;return {accessToken:'hub-test-token'};},acquireTokenRedirect:async()=>{state.redirects++;}};
 const init=()=>c.CCHub28.initialize({account:()=>actor,pca:()=>pca,storage:{getItem:k=>session.get(k),setItem:(k,v)=>session.set(k,v)},redirectUri:()=>c.location.href,changed:()=>state.changed++});
 c.CCOwner22={filePath:x=>x,graphPath:x=>x,backup:()=>false};c.DEMO=false;c.GRAPH='https://graph.microsoft.com/v1.0';c.sourceName23=()=>'';c.requestFailure23=(m,p,s)=>Object.assign(Error('Graph '+s),{status:s});c.token=async path=>{state.tokens.push({graph:path});return 'graph-test-token';};
 vm.runInContext(app.slice(app.indexOf('async function g(path'),app.indexOf('const enc =')),c);
 c.tokenScopes23=x=>x;c.scopedToken=async scopes=>{state.tokens.push({graphScopes:scopes});return 'graph-write-test';};
 vm.runInContext(app.slice(app.indexOf('async function gw(path'),app.indexOf('const PROJECTS =')),c);
 return {c,state,init,switchTo(who){actor={username:who};c.CCProfiles.set(c.CCTeams21.forIdentity(who),who);}};
}
(async()=>{
 let f=fixture({on:false});await f.init();assert.equal(f.state.calls.length,0);
 await f.c.g('/drives/selected/root:/'+file+':/content');assert.equal(f.state.calls[0].url,'https://graph.microsoft.com/v1.0/drives/selected/root:/'+file+':/content');assert.equal(f.state.tokens[0].graph.includes('/drives/'),true);
 await f.c.gw('/drives/selected/root:/'+file+':/content',{method:'PUT',body:{docs:{}}},['Files.ReadWrite.All']);assert.equal(f.state.calls.at(-1).method,'PUT');assert.equal(f.state.calls.at(-1).body,'{"docs":{}}');assert.equal(f.state.tokens.at(-1).graphScopes[0],'Files.ReadWrite.All');
 f=fixture();await f.init();assert.equal(f.c.CCHub28.enabled(),true);
 const result=await f.c.g('/drives/selected/root:/'+file+':/content');assert(result.docs.x);
 await f.c.g('/me/messages');assert(f.state.calls.at(-1).url.includes('graph.microsoft.com/v1.0/me/messages'));
 assert(f.state.tokens.filter(t=>t.scopes).every(t=>t.scopes.length===1&&t.scopes[0].startsWith('api://')));
 assert(!f.state.calls.some(x=>x.url.includes('graph.microsoft.com')&&x.url.includes('/drives/')));
 await f.c.gw('/drives/selected/root:/'+file+':/content',{method:'PUT',body:{docs:{}},headers:{'If-Match':'v1'}},['Files.ReadWrite.All']);const action=JSON.parse(f.state.calls.at(-1).body);assert.equal(action.ifMatch,'v1');assert.equal(typeof action.operationId,'string');assert.deepEqual(Object.keys(action).sort(),['content','ifMatch','operationId','path']);
 await assert.rejects(f.c.CCHub28.put(board+'cc/active.json',{}),/allowlisted/);
 await assert.rejects(f.c.CCHub28.fetchGraph('/drives/other/root:/'+file+':/content'),/drive mismatch/);
 await assert.rejects(f.c.CCHub28.fetchGraph('/sites/selected/lists/foo/items'),/not registered/);
 await assert.rejects(f.c.CCHub28.file('../secret'),/Invalid/);
 await f.c.CCHub28.fetchGraph('/drives/selected/root:/'+file+':?$select=id');
 const session=await (await f.c.CCHub28.fetchGraph('/drives/selected/items/known/createUploadSession',{method:'POST',headers:{'If-Match':'v1'}})).json();
 const before=f.state.calls.length;assert.equal((await f.c.CCHub28.upload(session.uploadUrl,{method:'PUT',body:new TextEncoder().encode('{"docs":{}}')})).status,200);assert.equal(f.state.calls.length,before+1);
 f=fixture({person:'lucas.barker@omnimechusa.com'});await f.init();assert.equal(f.c.CCHub28.enabled(),false,'teams gated before acceptance');
 f=fixture({person:'lucas.barker@omnimechusa.com',team:true});await f.init();assert.equal(f.c.CCHub28.enabled(),true);
 await assert.rejects(f.c.CCHub28.file(board+'cc/replyq.json'),/does not permit/);
 await assert.rejects(f.c.CCHub28.put(file,{}),/does not permit/);
 await f.c.CCHub28.file(board+'dispatch/week.json');assert(!f.state.calls.some(x=>x.url.includes('graph.microsoft.com')));
 f=fixture({search:'?hub=off'});await f.init();assert.equal(f.c.CCHub28.enabled(),false);
 f=fixture({on:false,search:'?hub=on'});await f.init();assert.equal(f.c.CCHub28.enabled(),false,'query cannot bypass rollout');
 f=fixture();await f.init();f.c.OMNI_CONFIG.hub.bootstrap=true;f.state.respond=async()=>Response.json({profile:{email:'tcm@omnimechusa.com',hub:'off'}});await f.c.CCHub28.refreshPolicy(true);assert.equal(f.c.CCHub28.enabled(),false,'master off wins over profile');assert.equal(f.state.changed,1);assert(f.state.calls.at(-1).url.endsWith('/v1/me'));assert.equal(f.state.calls.at(-1).headers.Authorization,'Bearer hub-test-token');
 f=fixture();f.c.OMNI_CONFIG.hub.bootstrap=true;f.c.OMNI_CONFIG.hub.mode='off';f.state.respond=async()=>Response.json({profile:{email:'tcm@omnimechusa.com',hub:'on'}});await f.init();assert.equal(f.c.CCHub28.enabled(),true);f.c.CCProfiles.set(f.c.CCTeams21.ownerProfile('tcm@omnimechusa.com'),'tcm@omnimechusa.com');assert.equal(f.c.CCHub28.enabled(),true,'profile load epoch retains same-account control flag');
 f.state.respond=async()=>Response.json({error:{message:'control down'}},{status:503});await assert.rejects(f.c.CCHub28.refreshPolicy(true));assert.equal(f.c.CCHub28.enabled(),false,'unavailable authenticated control rolls back');
 for(const person of ['josh.beggs@omnimechusa.com','jack@omnimechusa.com','timmitchell@omnimechusa.com']){f=fixture({person,team:true});await f.init();await assert.rejects(f.c.CCHub28.file(board+'cc/replyq.json'),/does not permit/);await assert.rejects(f.c.CCHub28.put(file,{}),/does not permit/);}
 f=fixture();await f.init();f.state.tokenError=Object.assign(Error('consent'),{errorCode:'interaction_required'});await assert.rejects(f.c.CCHub28.token(),e=>e.redirectPending23);for(let i=0;i<3;i++)await assert.rejects(f.c.CCHub28.token(),e=>e.needsSignIn);assert.equal(f.state.redirects,1);
 f=fixture();await f.init();let release;f.state.respond=()=>new Promise(r=>release=r);const pending=f.c.CCHub28.file(file);await new Promise(r=>setImmediate(r));f.switchTo('engineering@omnimechusa.com');release(Response.json({docs:{private:true}}));await assert.rejects(pending,/identity changed/);
 f=fixture();await f.init();
 vm.runInContext(app.slice(app.indexOf('const fetchBefore23='),app.indexOf('const store =')),f.c);
 await f.c.fetch('https://graph.microsoft.com/v1.0/drives/selected/root:/'+file+':/content');
 assert(!f.state.calls.some(x=>x.url.includes('graph.microsoft.com')),'raw legacy fetch intercepted before network');
 await assert.rejects(f.c.fetch('https://board.example.test/__hub28-upload/expired',{method:'PUT',body:'{}'}),/expired/);const blockedCount=f.state.calls.length;f.c.OMNI_CONFIG.hub.mode='off';await assert.rejects(f.c.fetch('https://board.example.test/__hub28-upload/expired',{method:'PUT',body:'{}'}),/disabled/);assert.equal(f.state.calls.length,blockedCount,'rollback never posts pending upload bytes to the board host');f.c.OMNI_CONFIG.hub.mode='on';
 await f.c.fetch('https://graph.microsoft.com/v1.0/me/calendarView');assert(f.state.calls.at(-1).url.includes('/me/calendarView'));
 f=fixture();await f.init();f.c.CCHub28.enabled();f.state.respond=async()=>Response.json({error:{source:'dispatch',lastGood:'2026-12-15',reason:'source unavailable',retryable:true}},{status:503});
 await assert.rejects(f.c.CCHub28.file(file),e=>e.lastGood==='2026-12-15'&&e.retryable);assert(f.c.CCHub28.status.lastError.includes('dispatch'));
 f=fixture();await f.init();f.c.CCAuth23=require('../lib/auth23.js');f.c.SCOPES=['User.Read','Files.Read.All'];f.c.account={username:'tcm@omnimechusa.com'};f.c.teamSeat26=()=>false;f.c.CCOwner22.backup=()=>true;
 vm.runInContext(app.slice(app.indexOf('function tokenScopes23('),app.indexOf('let quotaMemoryAuth23=')),f.c);
 assert.deepEqual(Array.from(f.c.tokenScopes23(f.c.SCOPES,true,'/users/tcm/messages')),['Mail.ReadWrite']);
 f.c.account.username='engineering@omnimechusa.com';assert.deepEqual(Array.from(f.c.tokenScopes23(f.c.SCOPES,true,'/users/tcm/messages')),['Mail.ReadWrite.Shared']);
 assert.deepEqual(Array.from(f.c.tokenScopes23(['Files.Read.All','Sites.Read.All','Mail.ReadWrite'])),['Mail.ReadWrite']);
 assert.throws(()=>f.c.tokenScopes23(f.c.SCOPES,false,'/drives/selected/root'),/Hub audience/);
 f=fixture();f.c.OMNI_CONFIG.hub.bootstrap=true;let bootstrapRelease;f.state.respond=()=>new Promise(r=>bootstrapRelease=r);const boot=f.init();await new Promise(r=>setImmediate(r));f.c.CCProfiles.set(f.c.CCTeams21.ownerProfile('tcm@omnimechusa.com'),'tcm@omnimechusa.com');bootstrapRelease(Response.json({profile:{email:'tcm@omnimechusa.com',hub:'on'}}));await boot;assert.equal(f.c.CCHub28.enabled(),true,'same-account v61 profile registration during /me bootstrap is safe');
 f=fixture();await f.init();f.state.respond=async()=>Response.json({error:{source:'optional-state',reason:'not present'}},{status:404});await assert.rejects(f.c.CCHub28.file(file),e=>/404/.test(e.message)&&e.status===404);
 f=fixture();await f.init();f.c.document={};f.c.V={};f.c.X={};f.c.render=async()=>{};f.c.paintNav=()=>{};f.c.setInterval=()=>0;f.c.CCHub28.installUI();f.c.paintNav();assert.equal(typeof f.c.V.admin_health,'function');f.switchTo('lucas.barker@omnimechusa.com');f.c.paintNav();assert.equal(f.c.V.admin_health,undefined,'team never registers Health renderer');
 // Every-page safety: Management stays on v61; global rollback beats page on.
 f=fixture();f.c.OMNI_CONFIG.hub.pages={'command/admin':'off'};await f.init();f.c.CCHubRoute28=()=> 'command/admin';assert.equal(f.c.CCHub28.enabled(),false);await f.c.g('/drives/selected/root:/'+file+':/content');assert(f.state.calls.at(-1).url.includes('graph.microsoft.com'));
 f.c.CCHubRoute28=()=> 'hr/uniforms';assert.equal(f.c.CCHub28.enabled(),true);await f.c.g('/drives/selected/root:/'+file+':/content');assert(f.state.calls.at(-1).url.includes('hub.example.test'));
 f.c.OMNI_CONFIG.hub.bootstrap=true;f.state.respond=async()=>Response.json({profile:{email:'tcm@omnimechusa.com',hub:'on',hubPages:{'hr/uniforms':false}}});await f.c.CCHub28.refreshPolicy(true);assert.equal(f.c.CCHub28.enabled(),false);
 f.c.CCHubRoute28=()=> 'service/dispatch';assert.equal(f.c.CCHub28.enabled(),true);
 f.state.respond=async()=>Response.json({profile:{email:'tcm@omnimechusa.com',hub:'off',hubPages:{'service/dispatch':'on'}}});await f.c.CCHub28.refreshPolicy(true);assert.equal(f.c.CCHub28.enabled(),false);
 f=fixture();f.state.capabilities={fileWrites:{paths:[],patterns:[],copyPatterns:['^Open Construction Projects/Claude outputs/boards/cc/tool-runs/.*\\.txt$']}};await f.init();await f.c.CCHub28.copy('selected-source','selected-parent','copy.txt');assert.deepEqual(Object.keys(JSON.parse(f.state.calls.at(-1).body)).sort(),['itemId','name','operationId','parentId']);assert(!f.state.calls.some(x=>x.url.includes('graph.microsoft.com')));await assert.rejects(f.c.CCHub28.copy('selected-source','selected-parent','../escape.txt'),/Invalid/);
 // Strict list aliases use selected-site mirrors, including the outside-site Management queue.
 f=fixture();f.c.OMNI_CONFIG.paths={boards:board.slice(0,-1)};
 f.state.capabilities={fileWrites:{paths:[board+'mgmt/todos.json',board+'uniform/lines.json'],patterns:[]}};await f.init();
 const site=await(await f.c.CCHub28.fetchGraph('/sites/omnimechusa.sharepoint.com:/sites/OmniMech?$select=id')).json();assert(site.id.includes('7bc82254'));
 await f.c.CCHub28.fetchGraph('/sites/'+site.id+'/lists/Uniform%20Order%20Lines/items?$expand=fields&$top=500');assert(f.state.calls.at(-1).url.endsWith('/v1/lists/uniform-lines'));
 const mg=await(await f.c.CCHub28.fetchGraph('/sites/omnimechusa-my.sharepoint.com:/personal/joyce_aguilar_omnimechusa_com?$select=id')).json();assert.equal(mg.id,'hub-management-mirror');
 await f.c.CCHub28.fetchGraph('/sites/'+mg.id+'/lists/e2570a0f-edd4-449b-8e33-70c2a6c4c0fc/items/x/fields',{method:'PATCH',body:{Status:'Completed'}});assert.equal(JSON.parse(f.state.calls.at(-1).body).path,board+'mgmt/todos.json');
 await assert.rejects(f.c.CCHub28.fetchGraph('/sites/foreign/lists/e2570a0f-edd4-449b-8e33-70c2a6c4c0fc/items'),/not registered/);
 assert(!f.state.calls.some(x=>x.url.includes('graph.microsoft.com')));
 // New Hub-on personal/tool compatibility uses only the selected-site store.
 f=fixture({person:'lucas.barker@omnimechusa.com',team:true});
 const own=board+'lucas',escaped=own.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 f.state.capabilities={fileWrites:{paths:[own+'/settings.json'],patterns:['^'+escaped+'/tool-runs/[a-z0-9_-]+/[a-zA-Z0-9_.-]+\\.json$','^'+escaped+'/(?:ops-requests|uniform-requests)/[a-f0-9-]+\\.json$'],textPatterns:['^'+escaped+'/tool-runs/[a-z0-9_-]+/[a-zA-Z0-9_.-]+\\.txt$'],folderPatterns:['^'+escaped+'(?:/tool-runs(?:/[a-z0-9_-]+)?)?$']}};
 await f.init();f.c.ROOT='Open Construction Projects/Claude outputs';f.c.C=f.c.OMNI_CONFIG;f.c.C.paths={boards:board.slice(0,-1)};f.c.safeJSON=JSON.parse;f.c.missing=e=>e.status===404;f.c.rpcOp=async()=>[];f.c.spText=async()=>'';f.c.spItem=p=>'/drives/selected/root:/'+p.split('/').map(encodeURIComponent).join('/')+':';
 vm.runInContext(fs.readFileSync('lib/team-drive27.js','utf8'),f.c);
 await f.c.CCTeamDrive27.write('settings',{docs:{theme:{v:'unchanged'}},updatedAt:'2026-12-17'});
 assert(f.state.documents.has(own+'/settings.json'));
 await f.c.CCTeamDrive27.fileWrite('tool-runs/loadcalc/saved.json','{"docs":{},"updatedAt":"2026-12-17"}');
 await f.c.CCTeamDrive27.fileWrite('tool-runs/loadcalc/notes.txt','saved tool text');
 assert.equal(await f.c.CCTeamDrive27.fileRead('tool-runs/loadcalc/notes.txt'),'saved tool text');
 const list=await f.c.CCTeamDrive27.fileList('tool-runs/loadcalc');assert(list.some(x=>x.name==='saved.json'));
 await f.c.CCTeamDrive27.queue('uniform-requests',{id:'12345678-1234-4123-8123-123456789abc',by:'lucas.barker@omnimechusa.com',status:'pending'});
 assert(!f.state.calls.some(x=>x.url.includes('graph.microsoft.com')),'Hub-on settings/tool/request paths never touch OneDrive');
 assert(!f.state.tokens.some(x=>x.graph||x.graphScopes),'Hub-on personal state never requests Graph scopes');
 assert.deepEqual(Array.from(f.c.CCHub28.graphScopes(['Files.Read','Files.ReadWrite','Files.Read.All','Sites.ReadWrite.All','Mail.ReadWrite','Tasks.ReadWrite'])),['Mail.ReadWrite','Tasks.ReadWrite']);
 f.state.respond=async()=>Response.json({error:{message:'not present'}},{status:404});await assert.rejects(f.c.CCHub28.personalRead('missing-settings'),e=>e.needsMigration28&&e.status===503,'missing migration API must never become empty personal state');f.state.respond=null;
 f.state.migrationStatus='pending';await assert.rejects(f.c.CCHub28.put(own+'/settings.json',{}),e=>e.needsMigration28);
 f=fixture({on:false,person:'lucas.barker@omnimechusa.com'});await f.init();await f.c.CCHub28.migratePersonal();const migrated=JSON.parse(f.state.calls.at(-1).body);assert.equal(migrated.legacyConfirmedEmpty,true);assert.deepEqual(migrated.files,[]);assert.equal(f.state.calls.at(-1).headers.Authorization,'Bearer hub-test-token');
 // Binary transport must preserve valid UTF-8 and refuse replacement decoding.
 f=fixture();await f.init();await f.c.CCHub28.put(file,new TextEncoder().encode('{"docs":{}}'));
 assert.equal(JSON.parse(f.state.calls.at(-1).body).content,'{"docs":{}}');
 await f.c.CCHub28.fetchGraph('/drives/selected/root:/'+file+':?$select=id');
 const invalidSession=await(await f.c.CCHub28.fetchGraph('/drives/selected/items/known/createUploadSession',{method:'POST'})).json();
 const postsBefore=f.state.calls.filter(r=>r.method==='POST').length;
 await assert.rejects(f.c.CCHub28.upload(invalidSession.uploadUrl,{method:'PUT',body:new Uint8Array([0xc3,0x28])}),/not valid UTF-8/);
 assert.equal(f.state.calls.filter(r=>r.method==='POST').length,postsBefore);
 f=fixture();await f.init();f.state.respond=async url=>url.includes('/v1/feeds/file')?Response.json({error:{message:'missing new file'}},{status:404}):Response.json({ok:true,id:'new-saved-id',staging:true});
 const savedResponse=await f.c.CCHub28.put(file,'{"docs":{}}');assert.equal((await savedResponse.json()).id,'new-saved-id','metadata learning does not consume caller response');
 assert.equal(f.c.CCHub28.status.lastError,'','successful new-file save clears its expected stat-404');
 await f.c.CCHub28.fetchGraph('/drives/selected/items/new-saved-id/content',{method:'PUT',body:'{"docs":{}}'});
 assert.equal(JSON.parse(f.state.calls.at(-1).body).path,file,'newly returned ID retains its exact canonical path');
 f=fixture({on:false,person:'lucas.barker@omnimechusa.com'});await f.init();
 const original='\uFEFF{"docs":{"language":{"value":"mañana"}}}',originalBytes=new TextEncoder().encode(original);
 f.c.g=async(p,opt={})=>p.includes(':/children')?{value:[{name:'settings.json',size:originalBytes.length,file:{}}]}:new Response(originalBytes);
 await f.c.CCHub28.migratePersonal();assert.equal(JSON.parse(f.state.calls.at(-1).body).files[0].content,original,'migration retains BOM and Unicode exactly');
 f.c.g=async(p,opt={})=>p.includes(':/children')?{value:[{name:'settings.json',size:2,file:{}}]}:new Response(new Uint8Array([0xc3,0x28]));
 const importsBefore=f.state.calls.filter(r=>r.url.endsWith('/v1/actions/migrate-personal')).length;
 await assert.rejects(f.c.CCHub28.migratePersonal(),/not valid UTF-8/);
 assert.equal(f.state.calls.filter(r=>r.url.endsWith('/v1/actions/migrate-personal')).length,importsBefore);
 // Management is available through its selected-site mirror, with page rollback optional.
 f=fixture();f.c.CCHubRoute28=()=> 'command/admin';await f.init();assert.equal(f.c.CCHub28.enabled(),true);
 const {fileWriteRules}=await import('../hub/src/actions.js');
 f.state.capabilities={fileWrites:fileWriteRules({email:'tcm@omnimechusa.com',role:'owner',finance:true})};
 f.state.respond=async url=>Response.json(url.endsWith('/v1/me')?{profile:{...f.c.CCTeams21.forIdentity('tcm@omnimechusa.com'),hub:'on'},capabilities:f.state.capabilities}:{value:[]});
 f.c.OMNI_CONFIG.hub.bootstrap=true;await f.c.CCHub28.refreshPolicy(true);
 assert.equal(f.c.CCHub28.allowedWrite(board+'mgmt/todos.json'),true);
 assert.deepEqual(Array.from(f.c.CCHub28.graphScopes(['Files.Read.All','Sites.Read.All','Mail.ReadWrite','Tasks.ReadWrite'])),['Mail.ReadWrite','Tasks.ReadWrite']);
 await f.c.CCHub28.fetchGraph('/sites/hub-management-mirror/lists/e2570a0f-edd4-449b-8e33-70c2a6c4c0fc/items?$expand=fields');
 assert(f.state.calls.at(-1).url.endsWith('/v1/lists/management-todos'));
 assert(!f.state.calls.some(r=>r.url.includes('graph.microsoft.com')));
 // Actual boot begins with no team profile; verified server policy must be installed before own-drive guarding.
 f=fixture({person:'lucas.barker@omnimechusa.com',team:true});f.c.CCProfiles.set(null,'lucas.barker@omnimechusa.com');f.c.OMNI_CONFIG.hub.autoMigrate=true;f.state.migrationStatus='required';f.c.g=async()=>{assert.equal(f.c.CCProfiles.profile.email,'lucas.barker@omnimechusa.com');return {value:[]};};await f.init();assert.equal(f.c.CCHub28.enabled(),true);
 // Add-on5: first Microsoft sign-in imports exact own saves before enabling Hub; failure retains legacy transport.
 f=fixture({person:'lucas.barker@omnimechusa.com',team:true});f.c.OMNI_CONFIG.hub.autoMigrate=true;f.state.migrationStatus='required';let reads=0;f.c.g=async()=>{reads++;assert.equal(f.c.CCHub28.enabled(),false,'legacy read is OFF transport');return {value:[]};};await f.init();assert.equal(reads,1);assert(f.state.calls.some(r=>r.url.endsWith('/v1/actions/migrate-personal')));assert.equal(f.c.CCHub28.enabled(),true);
 f=fixture({person:'lucas.barker@omnimechusa.com',team:true});f.c.OMNI_CONFIG.hub.autoMigrate=true;f.state.migrationStatus='required';f.c.g=async()=>{throw Object.assign(Error('own drive unavailable'),{status:403});};assert.equal(await f.init(),null);assert.equal(f.c.CCHub28.enabled(),false);assert(f.c.CCHub28.status.lastError.includes('retained'));assert(!f.state.calls.some(r=>r.url.endsWith('/v1/actions/migrate-personal')));f.c.OMNI_CONFIG.hub.autoMigrate=false;f.switchTo('josh.beggs@omnimechusa.com');await f.init();assert.equal(f.c.CCHub28.enabled(),true,'one person failure does not switch another person off');
 const configured=vm.runInNewContext(fs.readFileSync('config.js','utf8')+';window.OMNI_CONFIG',{window:{}});assert.equal(configured.hub.mode,'off');assert.equal(configured.hub.deploymentVerified,false);assert.equal(configured.hub.teamChecksPassed,false);
 assert.equal(Object.hasOwn(configured.hub.pages,'command/admin'),false,'no end-user requirement forces Management off');
 // Never-created exact optional state is empty only for404;403 and loss of
 // a previously present file remain errors, including first-write denial.
 const optionalState=board+'cc/callback-decisions27.json';
 f=fixture();await f.init();f.state.respond=async()=>Response.json({error:{source:optionalState,message:'not created'}},{status:404});
 assert.equal((await f.c.CCHub28.file(optionalState)).__missing,true);assert.equal(f.c.CCHub28.status.lastError,'');
 assert.equal((await(await f.c.CCHub28.fetchGraph('/drives/selected/root:/'+optionalState+':/content')).json()).__missing,true);
 await assert.rejects(f.c.CCHub28.file(file),e=>e.status===404,'Required source404 remains a failure.');
 f=fixture();await f.init();f.state.respond=async()=>Response.json({error:{source:optionalState,message:'permission denied'}},{status:403});
 await assert.rejects(f.c.CCHub28.file(optionalState),e=>e.status===403);assert.match(f.c.CCHub28.status.lastError,/403/);
 f=fixture();await f.init();await f.c.CCHub28.file(optionalState);f.state.respond=async()=>Response.json({error:{message:'later missing'}},{status:404});
 await assert.rejects(f.c.CCHub28.file(optionalState),e=>e.status===404,'Previously present state must not silently become empty.');
 f=fixture();f.state.capabilities={fileWrites:{paths:[optionalState],patterns:[]}};await f.init();
 f.state.respond=async(url,opt={})=>Response.json({error:{source:optionalState,message:opt.method==='POST'?'write denied':'not created'}},{status:opt.method==='POST'?403:404});
 await assert.rejects(f.c.CCHub28.put(optionalState,{docs:{decision:{action:'dismiss'}}}),e=>e.status===403);assert(!f.state.documents.has(optionalState));assert.match(f.c.CCHub28.status.lastError,/403/);
 // Exact applied eight-name migration contract, with declared native shapes.
 // This proves frontend transport; it does not claim the current server exports it.
 const legacyNames=['work','chatnames','chats-meta','chats','lastreplies','field-actions','incidents-decisions','replyq'];
 const ownLegacy=board+'lucas',legacyPaths=legacyNames.map(n=>ownLegacy+'/'+n+'.json');
 const {contractManifest}=await import('../hub/src/contracts.js');
 const nativeLegacy=legacyNames.map(name=>structuredClone(contractManifest.patterns.find(c=>new RegExp(c.pattern).test(ownLegacy+'/'+name+'.json')).fixture));
 const legacyContents=nativeLegacy.map((document,i)=>(i===0?'\uFEFF':'')+JSON.stringify(i===0?{...document,fixtureLanguage:'ma\u00f1ana'}:document));
 f=fixture({on:false,person:'lucas.barker@omnimechusa.com'});
 f.state.capabilities={staging:true,fileWrites:{paths:legacyPaths,patterns:[]}};await f.init();
 f.c.g=async(p,opt={})=>p.includes(':/children')?{value:legacyNames.map((name,i)=>({name:name+'.json',size:new TextEncoder().encode(legacyContents[i]).length,file:{}}))}:new Response(new TextEncoder().encode(legacyContents[legacyNames.findIndex(n=>p.endsWith('/'+n+'.json:/content'))]));
 await f.c.CCHub28.migratePersonal();
 const manifest=JSON.parse(f.state.calls.at(-1).body);assert.equal(manifest.files.length,8);
 legacyNames.forEach((name,i)=>{assert.equal(manifest.files[i].relative,name+'.json');assert.equal(manifest.files[i].content,legacyContents[i]);});
 assert.equal(manifest.legacyConfirmedEmpty,false);
 f=fixture({person:'lucas.barker@omnimechusa.com',team:true});
 f.state.capabilities={fileWrites:{paths:legacyPaths,patterns:[],folderPatterns:['^'+ownLegacy.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$']}};await f.init();
 f.c.ROOT='Open Construction Projects/Claude outputs';f.c.C=f.c.OMNI_CONFIG;f.c.C.paths={boards:board.slice(0,-1)};f.c.safeJSON=JSON.parse;f.c.missing=e=>e.status===404;f.c.rpcOp=async()=>[];f.c.spText=async()=>'';f.c.spItem=p=>'/drives/selected/root:/'+p.split('/').map(encodeURIComponent).join('/')+':';
 vm.runInContext(fs.readFileSync('lib/team-drive27.js','utf8'),f.c);
 for(const [index,name] of legacyNames.entries()){const document=nativeLegacy[index];await f.c.CCTeamDrive27.write(name,document);const saved=await f.c.CCTeamDrive27.read(name);assert.equal(JSON.stringify(saved),JSON.stringify(document),'Native '+name+' shape retained');}
 await assert.rejects(f.c.CCHub28.put(ownLegacy+'/unknown.json',{docs:{}}),/not allowlisted/);
 await assert.rejects(f.c.CCHub28.put(board+'jack/work.json',{docs:{}}));
 assert(!f.state.calls.some(r=>r.url.includes('graph.microsoft.com')),'All eight Hub-on collections stay off personal/shared Graph.');
 assert(!f.state.tokens.some(r=>r.graph||r.graphScopes),'No Files/Sites or other Graph token is requested by these Hub-on collections.');
 console.log('PASS Hub28: off Graph parity, Hub-only shared transport, separate audience, allowlist/ETag writes, upload bridge, owner/team isolation, rollout/query rollback gates, consent loop guard, account-switch response rejection; eight exact own-root collection transport and byte-preserved OFF import manifest. Applied core mapping is locally tested separately; this is synthetic frontend transport, not a deployed/live migration claim.');
})().catch(e=>{console.error(e);process.exitCode=1;});
