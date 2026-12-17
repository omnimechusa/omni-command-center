import test from 'node:test';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {generateKeyPair,SignJWT,exportSPKI,createLocalJWKSet,exportJWK} from 'jose';
import {config,TENANT,AUDIENCE,BOARDS,SITE} from '../src/config.js';
import {createAuthenticator} from '../src/auth.js';
import {createApp} from '../src/app.js';
import {resolveProfile,authorizeRead,filterContent,PEOPLE,isOwner,ownDataRoot,allowedTab} from '../src/profiles.js';
import {MemoryPersistence,FileStore,AzurePersistence} from '../src/store.js';
import {HubError} from '../src/errors.js';
import {Health,machineAuthenticator} from '../src/health.js';
import {SelectedSiteGraph,graphTokenProvider} from '../src/graph.js';
import {localServer} from '../src/server.js';
import {createAlertDispatcher} from '../src/alerts.js';
import {contractStatus,contractManifest,validateWrite,validateFeed} from '../src/contracts.js';

const pair=await generateKeyPair('RS256',{modulusLength:2048}),publicKey=await exportSPKI(pair.publicKey);
const env={NODE_ENV:'test',HUB_LOCAL_TEST:'1',HUB_AUTH_MODE:'test',HUB_STORAGE_MODE:'memory',HUB_TEST_PUBLIC_KEY_PEM:publicKey};
const cfg=config(env),issuer='https://login.microsoftonline.com/'+TENANT+'/v2.0';
const profiles=Object.entries(PEOPLE).map(([id,p])=>[BOARDS+'/people/'+p.email+'.json',{...p,dataRoot:id,hub:'off'}]);
const serviceFixture=()=>structuredClone(contractManifest.feeds.find(feed=>feed.id==='service-index').fixture);
async function token(upn='tcm@omnimechusa.com',claims={},key=pair.privateKey){const now=Math.floor(Date.now()/1000);return new SignJWT({tid:TENANT,oid:'test-oid',sub:'test-sub',scp:'access_as_user',preferred_username:upn,ver:'2.0',iss:issuer,aud:AUDIENCE,nbf:now-1,iat:now,exp:now+600,...claims}).setProtectedHeader({alg:'RS256',kid:'fixture'}).sign(key);}
class FixtureGraph {
 constructor(entries=[]){this.files=new Map([...profiles,...entries].map(([p,v])=>[p,Buffer.isBuffer(v)?v:Buffer.from(typeof v==='string'?v:JSON.stringify(v))]));this.reads=[];this.puts=[];}
 async drive(){return 'selected-drive';}
 async meta(path){if(!this.files.has(path))throw new HubError(404,'not_found','Missing fixture.');return {id:'id-'+Buffer.from(path).toString('base64url'),path,name:path.split('/').at(-1),size:this.files.get(path).length,eTag:'"baseline"',file:{mimeType:'application/json'}};}
 async read(path){this.reads.push(path);return {bytes:this.files.get(path),meta:await this.meta(path)};}
 async list(path){return [...this.files.keys()].filter(p=>p.startsWith(path+'/')&&!p.slice(path.length+1).includes('/')).map(p=>({path:p,id:p,name:p.split('/').at(-1),file:{},size:this.files.get(p).length}));}
 async resolveItem(id){return {path:id==='private'?BOARDS+'/finance/pl_class.json':BOARDS+'/dispatch/week.json'};}
 async put(...args){this.puts.push(args);throw Error('Production mutation attempted.');}
}
function fixture(entries=[],persistence=new MemoryPersistence(),overrides={}){
 const graph=new FixtureGraph(entries),store=new FileStore({graph,persistence,staging:true}),app=createApp({cfg,store,persistence,...overrides});
 return {...app,graph,store,persistence,async request(path,options={}){const auth=options.token===null?null:options.token||await token(options.upn);const headers={...(auth?{authorization:'Bearer '+auth}:{}),...(options.body!==undefined?{'content-type':'application/json'}:{}),...options.headers};const request=new Request('http://localhost'+path,{method:options.method|| (options.body!==undefined?'POST':'GET'),headers,...(options.body!==undefined?{body:JSON.stringify(options.body)}:{})});return app.handle(request);}};
}
const feed=path=>'/v1/feeds/file?'+new URLSearchParams({path,op:'json'});
const realUI=createRequire(import.meta.url),actualLead=realUI('../../lib/leadtime.js'),actualOps=realUI('../../lib/ops-todo24.js');

test('fixed QBO shadow job requires configured owner staging admission before its adapter',async()=>{
 let calls=0;
 const jobInvoker=async input=>{calls++;assert.equal(input.job,'qbo-finance');return {jobId:input.job,productionWrites:false};};
 const enabled=fixture([],new MemoryPersistence(),{cfg:{...cfg,manualJobs:['qbo-finance']},jobInvoker});
 const body={job:'qbo-finance',operationId:'qbo-bound-admission'};
 assert.equal((await enabled.request('/v1/actions/job-run',{upn:PEOPLE.lucas.email,body})).status,403);
 assert.equal((await enabled.request('/v1/actions/job-run',{body:{...body,job:'arbitrary'}})).status,403);
 assert.equal((await enabled.request('/v1/actions/job-run',{body:{...body,source:'untrusted'}})).status,403);
 assert.equal(calls,0);
 assert.equal((await enabled.request('/v1/actions/job-run',{body})).status,200);assert.equal(calls,1);
 assert.equal((await fixture([],new MemoryPersistence(),{jobInvoker}).request('/v1/actions/job-run',{body})).status,403);
 assert.equal((await fixture([],new MemoryPersistence(),{cfg:{...cfg,staging:false,manualJobs:['qbo-finance']},jobInvoker}).request('/v1/actions/job-run',{body})).status,403);
 assert.equal(calls,1);
});

function actualBrowserProfiles(){
 const context=vm.createContext({});
 for(const name of ['teams21.js','profiles18.js'])vm.runInContext(readFileSync(new URL('../../lib/'+name,import.meta.url),'utf8'),context);
 return context;
}

test('Engineering explicit future self-board matches actual v61 role presets without owner/Finance expansion',async()=>{
 const email='engineering@omnimechusa.com';
 for(const role of ['service','construction','sales','custom']){
  const stored={email,role,boardOf:email,mailbox:'self',name:'Engineering',hub:'on',finance:true,tabs:{bonus:['*'],finance:['pl']}};
  const browser=actualBrowserProfiles();browser.CCProfiles.set(stored,email);
  const profile=await resolveProfile({upn:email},async()=>stored);
  assert.equal(profile.role,role);assert.equal(isOwner(profile),false);assert.equal(profile.boardOf,email);assert.equal(profile.hub,'on');
  assert.deepEqual(profile.tabs,JSON.parse(JSON.stringify(browser.CCProfiles.profile.tabs)));
  assert.equal(profile.finance,browser.CCProfiles.profile.finance);assert.deepEqual(profile.dataScope,JSON.parse(JSON.stringify(browser.CCProfiles.profile.dataScope)));
  assert.equal(ownDataRoot(profile),'people/'+email);assert.equal(authorizeRead(profile,BOARDS+'/people/'+email+'/settings.json'),BOARDS+'/people/'+email+'/settings.json');
  for(const path of ['cc/settings.json','finance/pl_class.json','spend/decisions.json','jobboard/exclusions.json'])assert.throws(()=>authorizeRead(profile,BOARDS+'/'+path),e=>e.status===403);
  if(role==='custom')for(const path of ['dispatch/week.json','timecards/people.json','metrics/team-departments.json','service/jobs-index.json'])assert.throws(()=>authorizeRead(profile,BOARDS+'/'+path),e=>e.status===403);
 }
 const own=await resolveProfile({upn:email},async()=>({email,role:'construction',boardOf:'self',mailbox:email,dataRoot:'engineering'}));assert.equal(own.dataRoot,'engineering');assert.equal(own.role,'construction');
 for(const stored of [undefined,{email,role:'owner',finance:true},{email,role:'construction',mailbox:'self'},{email,role:'unsupported',boardOf:email,mailbox:'self'},{email,role:'service',boardOf:email,mailbox:'tcm@omnimechusa.com'},{email,role:'service',boardOf:email,mailbox:'self',dataRoot:'cc'}]){
  const profile=await resolveProfile({upn:email},async()=>stored);assert.equal(isOwner(profile),true);assert.equal(profile.boardOf,'tcm@omnimechusa.com');
 }
 const tom=await resolveProfile({upn:'tcm@omnimechusa.com'},async()=>({email:'tcm@omnimechusa.com',role:'service',boardOf:'self',mailbox:'self'}));assert.equal(isOwner(tom),true);
});

test('unknown UPN needs a valid exact site profile and remains within its non-owner role/root ceiling',async()=>{
 const email='new.person+board@omnimechusa.com',stored={email,name:'New Person',role:'custom',mailbox:'self',tabs:{command:['today','todo'],tools:['*'],finance:['score','paymix']},finance:'scorecard-payment-mix',hub:true,hubPages:{'command/today':'on',role:'owner'},dataScope:{departments:['Finance']},admin:true};
 let read;const p=await resolveProfile({upn:email},async path=>{read=path;return stored;});assert.equal(read,BOARDS+'/people/'+email+'.json');assert.equal(p.role,'custom');assert.equal(p.dataRoot,undefined);assert.equal(ownDataRoot(p),'people/'+email);assert.equal(p.admin,undefined);assert.deepEqual(p.dataScope,{departments:[]});assert.deepEqual(p.hubPages,{'command/today':'on'});
 assert.equal(allowedTab(p,'finance','score'),true);assert.equal(allowedTab(p,'finance','pl'),false);assert.equal(allowedTab(p,'bonus'),false);
 for(const patch of [{email:'other@omnimechusa.com'},{role:'owner'},{role:'unknown'},{dataRoot:'lucas'},{dataRoot:'cc'},{dataRoot:'../cc'},{dataRoot:'people/other@omnimechusa.com'},{boardOf:'tcm@omnimechusa.com'},{mailbox:'tcm@omnimechusa.com'},{finance:true},{tabs:{bonus:['*']}},{tabs:{construction:['act']}},{tabs:{finance:['pl']}},{tabs:[]}])await assert.rejects(resolveProfile({upn:email},async()=>({...stored,...patch})),e=>e.status===403);
 for(const unavailable of [()=>{throw new HubError(404,'not_found','Missing');},()=>{throw new HubError(503,'unavailable','Read failed');},()=>undefined])await assert.rejects(resolveProfile({upn:email},unavailable),e=>e.status===403);
 const f=fixture([[BOARDS+'/people/'+email+'.json',stored]]);assert.equal((await f.request('/v1/me',{upn:email})).status,200);
 const path=BOARDS+'/people/'+email+'/tool-runs/pipe/save.json';let response=await f.request('/v1/actions/file',{upn:email,body:{path,content:{value:'own tool save'},operationId:'new-profile-tool'}});assert.equal(response.status,200,JSON.stringify(response.jsonBody));
 for(const escaped of [path.replace('new.person+board','newXpersonnboard'),BOARDS+'/cc/tool-runs/pipe/save.json'])assert.equal((await f.request('/v1/actions/file',{upn:email,body:{path:escaped,content:{value:'forbidden'},operationId:'cross-root'}})).status,403);
 assert.equal((await f.request('/v1/actions/file',{upn:email,body:{path:BOARDS+'/people/other@omnimechusa.com.json',content:{email:'other@omnimechusa.com',role:'custom',mailbox:'self'},operationId:'no-profile-admin'}})).status,403);
 assert.equal((await f.request('/v1/personal/migration',{upn:email})).status,200);assert.equal(f.graph.puts.length,0);
 const me=await f.request('/v1/me',{upn:email});assert.deepEqual(me.jsonBody.capabilities.writes.requestKinds,[]);assert.deepEqual(me.jsonBody.capabilities.writes.legacyFiles,[]);
 for(const kind of ['ops-requests','leadtime-requests','callback-link-requests','uniform-requests','exception-requests'])assert.equal((await f.request('/v1/actions/file',{upn:email,body:{path:BOARDS+'/people/'+email+'/'+kind+'/12345678-1234-4234-8234-123456789abc.json',content:{id:'12345678-1234-4234-8234-123456789abc',status:'pending',by:email,requested_by:email,review_area:'Construction',area:'construction'},operationId:'forbidden-'+kind}})).status,403);
});

test('actual Gear New Board writes its generated profile through the owner-only backend and bootstraps the new board',async()=>{
 const source=readFileSync(new URL('../../app18.js',import.meta.url),'utf8'),handler=source.slice(source.indexOf('X.createBoard18=async()=>{'),source.indexOf('X.copySetup18='));
 for(const role of ['service','construction','sales','custom']){
  const email='new.'+role+'@omnimechusa.com',browser=actualBrowserProfiles(),calls=[];let sheets=0;
  browser.CCProfiles.set({email:'tcm@omnimechusa.com',role:'owner',finance:true},'tcm@omnimechusa.com');
  const preset=browser.CCProfiles.roles[role],selected=Object.entries(preset.tabs);
  Object.assign(browser,{X:{},document:{getElementById:id=>({value:id==='board-email18'?email:id==='board-name18'?'New Board':role}),querySelectorAll:selector=>selector.includes('profile-tab18')?selected.map(([tab])=>({dataset:{profileTab18:tab}})):selected.flatMap(([tab,subs])=>subs.map(sub=>({dataset:{main18:tab,profileSub18:sub}})))},account:{username:'tcm@omnimechusa.com'},rpcOp:async(type,body)=>calls.push({type,body}),fetch:async()=>({text:async()=>'Setup {{email}} {{role}}'}),location:{origin:'https://fixture.invalid',pathname:'/board'},esc:String,sheet:()=>sheets++,toast:message=>{throw Error(message);}});
  vm.runInContext(handler,browser);await browser.X.createBoard18();assert.equal(calls.length,1);assert.equal(calls[0].type,'write');assert.equal(calls[0].body.path,'boards/people/'+email+'.json');assert.equal(sheets,1);
  const f=fixture(),path=BOARDS+'/people/'+email+'.json',body=JSON.parse(calls[0].body.content);assert.equal(body.dataRoot,undefined);assert.equal(body.boardOf,undefined);assert.equal(body.mailbox,'self');
  const saved=await f.request('/v1/actions/file',{body:{path,content:calls[0].body.content,operationId:'gear-profile-'+role}});assert.equal(saved.status,200,JSON.stringify(saved.jsonBody));
  const me=await f.request('/v1/me',{upn:email});assert.equal(me.status,200);assert.equal(me.jsonBody.profile.role,role);assert.equal(me.jsonBody.profile.finance,'scorecard-payment-mix');assert.equal(me.jsonBody.profile.hub,false);assert.equal(me.jsonBody.profile.dataRoot,undefined);assert.equal(me.jsonBody.profile.mailbox,'self');assert.equal(isOwner(me.jsonBody.profile),false);
  for(const change of [{role:'owner',finance:true},{dataRoot:'cc'},{tabs:{bonus:['*']}},{tabs:{finance:['pl']}}]){
   const rejected=await f.request('/v1/actions/file',{body:{path,content:{...body,...change},ifMatch:saved.jsonBody.eTag,operationId:'gear-reject-'+role+Object.keys(change)[0]}});assert.equal(rejected.status,400,JSON.stringify(rejected.jsonBody));
  }
  assert.equal(f.graph.puts.length,0);
 }
});

test('verified owner fallback is opt-in, preserves explicit rollback, and never applies to a non-owner profile',async()=>{
 assert.equal(config(env).ownerFallbackOn,false);assert.equal(config({...env,HUB_OWNER_FALLBACK_ON:'1'}).ownerFallbackOn,true);
 for(const email of ['tcm@omnimechusa.com','engineering@omnimechusa.com'])for(const stored of [undefined,{email,role:'owner',finance:true}]){
  assert.equal((await resolveProfile({upn:email},async()=>stored)).hub,false);
  assert.equal((await resolveProfile({upn:email},async()=>stored,undefined,{ownerFallbackOn:true})).hub,true);
 }
 for(const hub of [false,'off',{},'invalid'])assert.equal((await resolveProfile({upn:'engineering@omnimechusa.com'},async()=>({hub}),undefined,{ownerFallbackOn:true})).hub,[false,'off'].includes(hub)?hub:false);
 const f=fixture([],new MemoryPersistence(),{cfg:{...cfg,ownerFallbackOn:true}});const me=await f.request('/v1/me',{upn:'engineering@omnimechusa.com'});assert.equal(me.status,200);assert.equal(me.jsonBody.profile.hub,true);
 const team=await f.request('/v1/me',{upn:PEOPLE.josh.email});assert.equal(team.jsonBody.profile.hub,'off');
 const email='engineering@omnimechusa.com',p=await resolveProfile({upn:email},async()=>({email,role:'construction',boardOf:email,mailbox:'self'}),undefined,{ownerFallbackOn:true});assert.equal(p.role,'construction');assert.equal(p.hub,false);
 const off=fixture([[BOARDS+'/people/engineering@omnimechusa.com.json',{hub:'off'}]],new MemoryPersistence(),{cfg:{...cfg,ownerFallbackOn:true}});assert.equal((await off.request('/v1/me',{upn:email})).jsonBody.profile.hub,'off');
});

test('actual native rebate submit writes its exact immutable actor-scoped request shape',async()=>{
 const html=readFileSync(new URL('../../shared21/boards/cc/tools/rebates/index.html.txt',import.meta.url),'utf8'),script=html.match(/<script>([\s\S]*?)<\/script>/i)[1],id='12345678-1234-4234-8234-123456789abc';let submit;const calls=[];
 const nodes=new Map(),document={getElementById(name){if(!nodes.has(name))nodes.set(name,{value:name==='address'?'123 Synthetic Street, Seattle WA 98101':'',addEventListener(kind,fn){if(name==='lookup'&&kind==='submit')submit=fn;}});return nodes.get(name);}};
 vm.runInNewContext(script,{document,window:{OmniIncentives:{}},SPDB:{open:()=>({transport:{write:async(path,body)=>calls.push({path,body}),personalRead:async()=>null}})},crypto:{randomUUID:()=>id},Date,setTimeout:()=>1,clearTimeout:()=>{}});
 await submit({preventDefault(){}});assert.equal(calls.length,1);assert.equal(calls[0].path,'boards/incentives/requests/'+id+'.json');const content=JSON.parse(calls[0].body);
 for(const [root,upn] of [['cc','tcm@omnimechusa.com'],['lucas',PEOPLE.lucas.email]]){
  const f=fixture(),path=BOARDS+'/'+root+'/incentives/requests/'+id+'.json',operationId='native-incentive-'+root;
  const saved=await f.request('/v1/actions/file',{upn,body:{path,content:calls[0].body,operationId}});assert.equal(saved.status,200,JSON.stringify(saved.jsonBody));assert.deepEqual(await f.store.json(path),content);assert.equal((await f.persistence.operation(operationId,upn)).who,upn);assert.equal(f.graph.puts.length,0);
  const overwrite=await f.request('/v1/actions/file',{upn,body:{path,content:{...content,address:'Another address'},ifMatch:saved.jsonBody.eTag,operationId:operationId+'-overwrite'}});assert.equal(overwrite.status,409);assert.deepEqual(await f.store.json(path),content);
 }
 const f=fixture();assert.equal((await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/cc/incentives/requests/'+id+'.json',content}})).status,403);
 for(const bad of [{...content,by:'someone-else'},{...content,address:'first\nsecond'},{...content,request_id:'87654321-1234-4234-8234-123456789abc'}])assert.equal((await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/lucas/incentives/requests/'+id+'.json',content:bad}})).status,400);
});

test('actual native save serializer can save Permit Desk config/runs within exported rules',async()=>{
 const source=readFileSync(new URL('../../shared21/boards/cc/code/addons/native-tools21.txt',import.meta.url),'utf8'),fileFor=source.match(/    const fileFor = .*;/)[0].trim(),save=source.match(/    const save = async .*;/)[0].trim(),writes=[];
 const context=vm.createContext({Date,subscriptions:new Map(),write:async(path,body)=>writes.push({path,body})});vm.runInContext(fileFor+'\n'+save+'\nglobalThis.nativeSave=save;',context);
 for(const col of ['config','runs']){
  const registered=contractManifest.feeds.find(feed=>feed.path===BOARDS+'/permits/'+col+'.json');
  const document=registered?structuredClone(registered.fixture):{docs:{fixture:{label:'Synthetic saved permit configuration'}}};
  await context.nativeSave('permits',col,document);const generated=writes.at(-1),path=BOARDS+'/'+generated.path.slice('boards/'.length),f=fixture();
  const saved=await f.request('/v1/actions/file',{body:{path,content:generated.body}});assert.equal(saved.status,200,JSON.stringify(saved.jsonBody));assert.deepEqual(await f.store.json(path),JSON.parse(generated.body));assert.equal(f.graph.puts.length,0);
 }
});

test('Azure overlay CAS refuses a newly discovered existing blob without its exact ETag',async()=>{
 const path=BOARDS+'/lucas/settings.json',uploads=[],scope={overlay:async()=>({bytes:Buffer.from('{"docs":{"original":{"value":"kept"}}}'),meta:{eTag:'"newer-overlay"'}}),overlayBlobs:{getBlockBlobClient:()=>({upload:async(content,size,options)=>{uploads.push(options);return {etag:'"saved"'};}})}};
 for(const version of [null,undefined,'"old-overlay"'])await assert.rejects(AzurePersistence.prototype.putOverlay.call(scope,path,Buffer.from('{}'),version),e=>e.status===409);
 assert.equal(uploads.length,0);await AzurePersistence.prototype.putOverlay.call(scope,path,Buffer.from('{}'),'"newer-overlay"');assert.deepEqual(uploads[0].conditions,{ifMatch:'"newer-overlay"'});
 scope.overlay=async()=>null;await AzurePersistence.prototype.putOverlay.call(scope,path,Buffer.from('{}'),null);assert.deepEqual(uploads[1].conditions,{ifNoneMatch:'*'});
});

test('declared dynamic photo contracts validate new writer dates without breaking unverified legacy reads',()=>{
 const entry=contractManifest.patterns.find(row=>row.id==='dated-photo-manifest'),path='Marketing/Social Media/BuildOps Photos/2030-01-02/manifest.json';
 assert.equal(contractStatus(path).id,entry.id);assert.equal(contractStatus(path).sourceValidated,false);validateWrite(path,structuredClone(entry.fixture));assert.throws(()=>validateWrite(path,{}),e=>e.code==='contract_failed');
 const legacy={oldUnverifiedShape:true};assert.equal(validateFeed(path,legacy,{mode:'read'}),legacy);assert.equal(contractStatus('Marketing/Social Media/BuildOps Photos/unrelated/config.json').registered,false);
});

test('team private migration uses actual adapter files/device envelope and preserves originals without company replay',async()=>{
 const f=fixture(),upn=PEOPLE.lucas.email,settings={docs:{theme:{value:'dark'}}},device={docs:{todoList:{listId:'synthetic-list'}}},tool={docs:{fixture:{label:'Synthetic saved tool'}}},pending={id:'12345678-1234-4234-8234-123456789abc',by:upn,actor:'lucas',status:'pending',area:'service',itemId:'fixture-job',change:{action:'asked'}};
 const body={files:[{relative:'settings.json',content:JSON.stringify(settings)},{relative:'Files/tools/permits/config.json',content:JSON.stringify(tool)},{relative:'Requests/leadtime-requests/'+pending.id+'.json',content:JSON.stringify(pending)}],deviceSettings:device,legacyConfirmedEmpty:false,operationId:'migration-real-envelope'},original=JSON.stringify(body);
 assert.equal((await f.request('/v1/personal/migration',{upn})).jsonBody.status,'required');const r=await f.request('/v1/actions/migrate-personal',{upn,body});assert.equal(r.status,200,JSON.stringify(r.jsonBody));assert.equal(r.jsonBody.status,'complete');assert.equal(r.jsonBody.pendingRequestsReplayed,false);
 assert.deepEqual(await f.store.json(BOARDS+'/lucas/settings.json'),{docs:{...settings.docs,...device.docs}});assert.deepEqual(await f.store.json(BOARDS+'/lucas/tools/permits/config.json'),tool);assert.deepEqual(await f.store.json(BOARDS+'/lucas/leadtime-requests/'+pending.id+'.json'),pending);assert.equal(JSON.stringify(body),original);assert.equal(f.graph.puts.length,0);assert(!f.graph.reads.includes(BOARDS+'/leadtime/items.json'));
 assert.equal((await f.request('/v1/personal/migration',{upn})).jsonBody.status,'complete');assert.equal((await f.request('/v1/personal/migration?upn=someone-else',{upn})).status,400);assert.equal((await f.request('/v1/personal/migration')).status,403);
 const replay=await f.request('/v1/actions/migrate-personal',{upn,body});assert.equal(replay.status,200);assert.deepEqual(replay.jsonBody,r.jsonBody);
});

test('migration conflicts, alias collisions and foreign paths stop before copying anything; active own profile is supported',async()=>{
 const upn=PEOPLE.lucas.email;
 for(const body of [
  {files:[{relative:'settings.json',content:'{"docs":{"theme":{"value":"drive"}}}'}],deviceSettings:{docs:{theme:{value:'device'}}}},
  {files:[{relative:'Files/tools/permits/config.json',content:'{"docs":{}}'},{relative:'tools/permits/config.json',content:'{"docs":{}}'}]},
  {files:[{relative:'../cc/settings.json',content:'{"docs":{}}'}]},
  {files:[{relative:'settings.json',content:'{"docs":{}}'},{relative:'Files/code/procedure.txt',content:'not supported'}]},
 ]){const f=fixture(),r=await f.request('/v1/actions/migrate-personal',{upn,body:{deviceSettings:null,legacyConfirmedEmpty:false,operationId:'migration-denied',...body}});assert(r.status>=400,JSON.stringify(r.jsonBody));assert.equal(f.persistence.overlays.size,0);assert.equal(f.graph.puts.length,0);}
 const f=fixture();f.graph.files.set(BOARDS+'/people/'+upn+'.json',Buffer.from(JSON.stringify({...PEOPLE.lucas,dataRoot:'lucas',hub:true})));const r=await f.request('/v1/actions/migrate-personal',{upn,body:{files:[],deviceSettings:null,legacyConfirmedEmpty:true,operationId:'active-migration'}});assert.equal(r.status,200);assert.equal(r.jsonBody.status,'empty');assert.equal(f.graph.puts.length,0);
});

test('incomplete private migration resumes byte-identical copies and audit confirmation failure never reports complete',async()=>{
 const f=fixture(),upn=PEOPLE.lucas.email,body={files:[{relative:'settings.json',content:'{"docs":{"theme":{"value":"dark"}}}'},{relative:'Files/tools/permits/config.json',content:'{"docs":{"fixture":{"value":1}}}'}],deviceSettings:null,legacyConfirmedEmpty:false,operationId:'partial-private'};
 const native=f.store.write.bind(f.store);let failCopy=true;f.store.write=async(path,...args)=>{if(failCopy&&path.endsWith('/tools/permits/config.json'))throw new HubError(503,'overlay_unavailable','Synthetic interrupted copy.',path);return native(path,...args);};
 assert.equal((await f.request('/v1/actions/migrate-personal',{upn,body})).status,503);assert.equal((await f.request('/v1/personal/migration',{upn})).jsonBody.status,'incomplete');const preserved=(await f.store.meta(BOARDS+'/lucas/settings.json')).eTag;failCopy=false;
 const audit=f.persistence.audit.bind(f.persistence);let failAudit=true;f.persistence.audit=async(id,actor,event)=>{if(failAudit&&event.status==='completed'){failAudit=false;throw new HubError(503,'audit_unavailable','Synthetic final audit outage.');}return audit(id,actor,event);};
 assert.equal((await f.request('/v1/actions/migrate-personal',{upn,body:{...body,operationId:'partial-private-audit'}})).status,503);assert.equal((await f.request('/v1/personal/migration',{upn})).jsonBody.status,'incomplete');
 const resumed=await f.request('/v1/actions/migrate-personal',{upn,body:{...body,operationId:'partial-private-resume'}});assert.equal(resumed.status,200,JSON.stringify(resumed.jsonBody));assert.equal(resumed.jsonBody.status,'complete');assert.equal((await f.store.meta(BOARDS+'/lucas/settings.json')).eTag,preserved);assert.equal(f.graph.puts.length,0);
});

test('actual current UI Lead Times model: ten actions roundtrip and exact audited undo',async()=>{
 const path=BOARDS+'/leadtime/items.json',who='tcm@omnimechusa.com',at=new Date(Date.now()-1000).toISOString(),day=at.slice(0,10);
 const row={id:'fixture-lead',item:'Synthetic equipment',job:'12345 Synthetic job',po:'PO-fixture',stage:'ordered',status:'NOT RECEIVED',eta:day,notes:[{text:'Original fixture note'}],sourceOnly:{retained:true}};
 const nextDate=new Date(day+'T12:00:00Z');do{nextDate.setUTCDate(nextDate.getUTCDate()+1);}while([0,6].includes(nextDate.getUTCDay()));
 const cases=[{action:'asked'},{action:'eta',value:nextDate.toISOString().slice(0,10)},{action:'received'},{action:'complete'},{action:'cancelled'},...[1,7,14,30].map(value=>({action:'push',value})),{action:'note',value:'Synthetic acceptance note'}];
 for(const [i,change] of cases.entries()){
  const before={docs:{[row.id]:row,unrelated:{item:'Preserve',job:'54321 Other',unknownOriginal:17}},sourceMetadata:'retained'},f=fixture([[path,before]]),content=structuredClone(before);
  content.docs[row.id]=actualLead.change(row,change,who,at,day);content.updatedAt=at;
  assert.equal(content.docs[row.id].who,who);
  const saved=await f.request('/v1/actions/file',{body:{path,content,ifMatch:'"baseline"',operationId:'actual-lead-'+i}});
  assert.equal(saved.status,200,JSON.stringify({change,error:saved.jsonBody}));
  assert.deepEqual(await f.store.json(path),content);assert.equal(f.graph.puts.length,0);
  const audit=await f.persistence.operation('actual-lead-'+i,who);assert.equal(audit.who,who);assert.equal(audit.actor,'tcm');
  const restored=await f.request('/v1/actions/restore',{body:{restoreOf:'actual-lead-'+i,ifMatch:saved.jsonBody.eTag,operationId:'undo-actual-lead-'+i}});
  assert.equal(restored.status,200,JSON.stringify(restored.jsonBody));assert.deepEqual(await f.store.json(path),before);
 }
});

test('actual operating UI model owner short actors survive file and typed actions',async()=>{
 for(const email of ['tcm@omnimechusa.com','engineering@omnimechusa.com'])for(const area of ['construction','service']){
  const actor=email.split('@')[0],path=BOARDS+'/'+area+'/todo-state.json',before={docs:{}},f=fixture([[path,before]]),revision='actual-ops-'+actor+'-'+area;
  const content=actualOps.change(before,'fixture-task',{status:'done'},{email,actor,at:new Date(Date.now()-1000).toISOString(),revision});
  const saved=await f.request('/v1/actions/file',{upn:email,body:{path,content,ifMatch:'"baseline"',operationId:revision}});
  assert.equal(saved.status,200,JSON.stringify(saved.jsonBody));let doc=await f.store.json(path);assert(actualOps.valid(doc,email,actor));assert.equal(doc.docs['fixture-task'].revision,revision);
  const typed=await f.request('/v1/actions/operating',{upn:email,body:{area,itemId:'fixture-task',patch:{status:'open'},ifMatch:saved.jsonBody.eTag,operationId:revision+'-typed'}});
  assert.equal(typed.status,200,JSON.stringify(typed.jsonBody));doc=await f.store.json(path);assert(actualOps.valid(doc,email,actor));assert.equal(doc.by,email);
  const audit=await f.persistence.operation(revision,email);assert.equal(audit.who,email);assert.equal(audit.actor,actor);assert.equal(f.graph.puts.length,0);
 }
});

test('actual CCQueue email request shape preserves qAdd metadata and never sends mail',async()=>{
 realUI('../../lib/queue.js');const path=BOARDS+'/cc/inbox.json',f=fixture([[path,{seededFrom:'Synthetic legacy seed',docs:{old:{kind:'ask',title:'Original fixture',status:'new',text:'Preserve old'}}}]]),at=new Date(Date.now()-1000).toISOString();
 for(const [i,kind] of ['email','newchat'].entries()){
  const before=await f.store.json(path),meta=await f.store.meta(path),content=structuredClone(before);
  content.docs['email-'+i]=globalThis.CCQueue.request({kind,was:'email',ref:'<synthetic-message>',title:'Email: fixture',text:'Draft only',proj:'Org Instructions',project:'Org Instructions',projectId:'fixture-project'},'tcm@',at);content.updatedAt=at;
  const r=await f.request('/v1/actions/file',{body:{path,content,ifMatch:meta.eTag,operationId:'actual-email-'+i}});assert.equal(r.status,200,JSON.stringify(r.jsonBody));
  const saved=await f.store.json(path);for(const [key,value] of Object.entries(content.docs['email-'+i]))assert.deepEqual(saved.docs['email-'+i][key],value);assert.deepEqual(saved.docs.old,before.docs.old);
 }
 assert.equal(f.graph.puts.length,0);
});

test('actual Lead Times field/review models preserve legacy metadata and team normalization',async()=>{
 const who='tcm@omnimechusa.com',at=new Date(Date.now()-1000).toISOString(),day=at.slice(0,10),path=BOARDS+'/leadtime/items.json';
 const row={id:'fixture-lead',item:'Synthetic equipment',job:'12345 Fixture',po:'fixture',stage:'requested',status:'NEEDS REVIEW',candidateFingerprint:'synthetic',needsJobNumber:true,notes:[]};
 const cases=[{action:'field',key:'qty',value:'2.5'},{action:'field',key:'po',value:'fixture-new'},{action:'review-dismiss'},{action:'wrong-job',value:'54321 Synthetic destination'}];
 for(const [i,change] of cases.entries()){
  const before={docs:{[row.id]:row}},f=fixture([[path,before]]),content={docs:{[row.id]:actualLead.change(row,change,who,at,day)},updatedAt:at};
  const r=await f.request('/v1/actions/file',{body:{path,content,ifMatch:'"baseline"',operationId:'actual-extra-'+i}});assert.equal(r.status,200,JSON.stringify({change,error:r.jsonBody}));assert.deepEqual(await f.store.json(path),content);
 }
 const old={id:'fixture-lead',item:'Synthetic equipment',job:'12345 Fixture',po:'fixture',stage:'ordered',status:'NOT RECEIVED',board:'construction'},f=fixture([[path,{docs:{[old.id]:old}}]]);
 const content={docs:{[old.id]:actualLead.change(old,{action:'received'},PEOPLE.lucas.email,at,day)},updatedAt:at};const r=await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path,content,ifMatch:'"baseline"'}});assert.equal(r.status,200,JSON.stringify(r.jsonBody));assert.equal((await f.store.json(path)).docs[old.id].receivedBy,PEOPLE.lucas.email);
 const forbidden=structuredClone(content);forbidden.docs[old.id].vendor='foreign edit';const denied=await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path,content:forbidden,ifMatch:r.jsonBody.eTag}});assert.equal(denied.status,400);assert.match(denied.jsonBody.error.reason,/vendor/);assert.equal(denied.jsonBody.error.source,path);
});

test('legacy decision UPN actor and operating date clear retain their distinct UI contracts',async()=>{
 const path=BOARDS+'/cc/dispatch-state27.json',email='tcm@omnimechusa.com',f=fixture([[path,{docs:{}}]]),at=new Date(Date.now()-1000).toISOString();
 const r=await f.request('/v1/actions/file',{body:{path,content:{docs:{fixture:{action:'dismiss',until:null,actor:email}},updatedAt:at},ifMatch:'"baseline"'}});assert.equal(r.status,200,JSON.stringify(r.jsonBody));assert.equal((await f.store.json(path)).docs.fixture.actor,email);
 const op=await f.request('/v1/actions/operating',{body:{area:'service',itemId:'fixture-task',patch:{due:''},operationId:'actual-clear-date'}});assert.equal(op.status,200,JSON.stringify(op.jsonBody));assert(actualOps.valid(await f.store.json(BOARDS+'/service/todo-state.json'),email,'tcm'));
});

test('strict signed JWT checks tenant audience time signature delegated scope and identity',async()=>{
 const authenticate=createAuthenticator(cfg);
 const headers=async claims=>new Headers({authorization:'Bearer '+await token(undefined,claims)});
 assert.equal((await authenticate(await headers({}))).upn,'tcm@omnimechusa.com');
 for(const claims of [{tid:'other'},{aud:'https://graph.microsoft.com'},{exp:1},{nbf:Math.floor(Date.now()/1000)+600},{iss:'https://evil.invalid'},{upn:'lucas.barker@omnimechusa.com'}])await assert.rejects(authenticate(await headers(claims)),e=>e.status===401);
 await assert.rejects(authenticate(await headers({scp:'User.Read'})),e=>e.status===403);
 const other=await generateKeyPair('RS256');await assert.rejects(authenticate(new Headers({authorization:'Bearer '+await token(undefined,{},other.privateKey)})),e=>e.status===401);
 await assert.rejects(authenticate(new Headers({'x-user':'tcm@omnimechusa.com'})),e=>e.status===401);
});
test('real validation mode accepts signed v1 issuer and exact audience via JWKS, no bypass',async()=>{
 const jwk=await exportJWK(pair.publicKey);jwk.kid='fixture';const authenticate=createAuthenticator({...cfg,authMode:'entra',local:false},{keySet:createLocalJWKSet({keys:[jwk]})});
 const jwt=await token('tcm@omnimechusa.com',{ver:'1.0',iss:'https://sts.windows.net/'+TENANT+'/',upn:'tcm@omnimechusa.com'});
 assert.equal((await authenticate(new Headers({authorization:'Bearer '+jwt}))).tenant,TENANT);
});
test('Azure environment cannot activate test tokens or memory storage',()=>{
 for(const key of ['WEBSITE_INSTANCE_ID','WEBSITE_HOSTNAME','IDENTITY_ENDPOINT','MSI_ENDPOINT','CONTAINER_APP_NAME'])assert.throws(()=>config({...env,[key]:'set'}),e=>e.code==='unsafe_config');
 assert.throws(()=>config({...env,HUB_WRITE_MODE:'production'}));assert.throws(()=>config({...env,HUB_SITE_ID:'other-site'}));
});

test('alert secret defaults to the provisioned canonical name with explicit override retained',()=>{
 assert.equal(config(env).alertSecretName,'teams-alert-webhook');
 assert.equal(config({...env,HUB_ALERT_WEBHOOK_SECRET:'explicit-fixture-secret'}).alertSecretName,'explicit-fixture-secret');
 assert.equal(config(env).alertsEnabled,false);
});
test('owner bootstrap fallback + engineering boardOf; valid hub flag is preserved, invalid is off',async()=>{
 let source;const p=await resolveProfile({upn:'engineering@omnimechusa.com'},async()=>{throw new HubError(404,'not_found','Missing');},async p=>{source=p;});
 assert.equal(p.boardOf,'tcm@omnimechusa.com');assert.equal(p.hub,false);assert.match(source,/people\/engineering@/);
 for(const hub of [true,false,'on','off'])assert.equal((await resolveProfile({upn:'tcm@omnimechusa.com'},async()=>({hub}))).hub,hub);
 assert.equal((await resolveProfile({upn:'tcm@omnimechusa.com'},async()=>({hub:{role:'owner'}}))).hub,false);
});
test('actual four profiles lock role ceilings and preserve only safe hub settings',async()=>{
 for(const [dataRoot,person] of Object.entries(PEOPLE)){
  const p=await resolveProfile({upn:person.email},async()=>({...person,dataRoot,hub:'on',finance:true,tabs:{bonus:['*'],finance:['pl']},boardOf:'tcm@omnimechusa.com'}));
  assert.equal(p.finance,'scorecard-payment-mix');assert.equal(p.hub,'on');assert.deepEqual(p.tabs.finance,['score','paymix']);assert.equal(p.tabs.bonus,undefined);assert.equal(!!p.tabs.sales,dataRoot==='lucas');
  for(const path of ['finance/pl_class.json','finance/qbo/live.json','spend/flags.json','jobboard/exclusions.json','cc/replyq.json','josh/settings.json'].filter(x=>!x.startsWith(dataRoot+'/')))assert.throws(()=>authorizeRead(p,BOARDS+'/'+path),e=>e.status===403);
 }
 await assert.rejects(resolveProfile({upn:'unknown@omnimechusa.com'},async()=>({role:'owner'})),e=>e.status===403);
});
test('every endpoint authenticates; custom user headers do not authorize',async()=>{
 const f=fixture();for(const path of ['/v1/me','/v1/health','/v1/feeds/paymix'])assert.equal((await f.request(path,{token:null,headers:{'x-user':'tcm@omnimechusa.com'}})).status,401);
});
test('normalization rejects double encoding traversal URLs separators and duplicate query params',async()=>{
 const f=fixture();for(const path of ['../secret',BOARDS+'/../finance/pl.json','https://graph.microsoft.com/v1.0/me',BOARDS+'/%252e%252e/finance','a\\b','a//b','a/./b','a/file.'])assert.equal((await f.request(feed(path))).status,400);
 assert.equal((await f.request('/v1/feeds/file?path=a&path=b')).status,400);
});
test('foreign item IDs are resolved then denied before content reads; drive override refused',async()=>{
 const f=fixture();const response=await f.request('/v1/feeds/file?itemId=private&op=bytes',{upn:PEOPLE.lucas.email});assert.equal(response.status,403);assert(!f.graph.reads.includes(BOARDS+'/finance/pl_class.json'));
 assert.equal((await f.request('/v1/feeds/file?itemId=private&driveId=other')).status,403);
});
test('team binary/text cannot bypass JobBoard projection and bonus stripping',async()=>{
 const path='Accounting/Tom/JobBoard/publish/2026-12-16/board-data.js';const f=fixture([[path,'window.__BOARD__ = '+JSON.stringify({jobs:[{job:'safe',bonus:100,payout:99}],service:{pool:500},scores:{secret:true}})+';']]);
 for(const op of ['bytes','text']){const r=await f.request('/v1/feeds/file?'+new URLSearchParams({path,op}),{upn:PEOPLE.lucas.email});assert.equal(r.status,200);const text=String(r.body);assert(!text.includes('payout'));assert(!text.includes('500'));assert(text.includes('safe'));}
});
test('team metrics canonical ID maps to safe feed and strips all margins for json and bytes',async()=>{
 const path=BOARDS+'/metrics/team-departments.json',value={scorecard_as_of:'2026-12-16',departments:{Service:{periods:{ytd:{billings:100,field_hours:2,billed_hours:1,margin_dollars:50,margin_pct:50}},cost_to_get_paid:{fees:2,collected:100}}}};
 const f=fixture([[path,value]]);const r=await f.request('/v1/feeds/metrics-departments',{upn:PEOPLE.lucas.email});assert.equal(r.status,200);assert.equal(r.jsonBody.scorecard_as_of,'2026-12-16');assert.equal(r.jsonBody.departments.Service.periods.ytd.margin_dollars,undefined);assert.equal(r.jsonBody.departments.Service.periods.ytd.billings,100);
 assert.equal((await f.request(feed(BOARDS+'/metrics/departments.json'),{upn:PEOPLE.lucas.email})).status,403);
 const bytes=await f.request('/v1/feeds/file?'+new URLSearchParams({path,op:'bytes'}),{upn:PEOPLE.lucas.email});assert.equal(bytes.status,200);const projected=JSON.parse(Buffer.from(bytes.body));assert.equal(projected.departments.Service.periods.ytd.margin_dollars,undefined);assert.equal(projected.departments.Service.periods.ytd.billings,100);
});
test('staging action audits actor + before/after, reads overlay and never writes Graph',async()=>{
 const path=BOARDS+'/parking/items.json',before={docs:{idea:{title:'Fixture',text:'Existing',kind:'business',lane:'idea'}}},f=fixture([[path,before]]);const after=structuredClone(before);after.docs.idea.title='Changed';
 const r=await f.request('/v1/actions/file',{body:{path,content:after,ifMatch:'"baseline"',operationId:'op1'}});assert.equal(r.status,200);assert.equal(r.jsonBody.staging,true);assert.equal(f.graph.puts.length,0);
 const read=await f.request(feed(path));assert.equal(read.jsonBody.docs.idea.title,'Changed');assert.equal(read.jsonBody.docs.idea._by,'tcm@omnimechusa.com');const audit=await f.persistence.operation('op1','tcm@omnimechusa.com');assert.equal(audit.status,'completed');assert.deepEqual(audit.before,before);assert.equal(audit.after.docs.idea.title,'Changed');
 const replay=await f.request('/v1/actions/file',{body:{path,content:after,ifMatch:'"baseline"',operationId:'op1'}});assert.equal(replay.status,200);assert.deepEqual(replay.jsonBody,r.jsonBody);
});
test('stale versions and removing existing records are refused',async()=>{
 const path=BOARDS+'/parking/items.json',before={docs:{idea:{title:'Fixture',text:'Existing',kind:'business',lane:'idea'}}},f=fixture([[path,before]]);const after=structuredClone(before);after.docs.idea.title='Changed';
 assert.equal((await f.request('/v1/actions/file',{body:{path,content:after,ifMatch:'"old"'}})).status,409);
 assert.equal((await f.request('/v1/actions/file',{body:{path,content:{docs:{}},ifMatch:'"baseline"'}})).status,400);
 assert.equal(f.persistence.overlays.size,0);
});
test('audit outage blocks mutation before the overlay changes',async()=>{
 const persistence=new MemoryPersistence();persistence.audit=async()=>{throw new HubError(503,'audit_unavailable','Unavailable');};const f=fixture([],persistence);
 const r=await f.request('/v1/actions/file',{body:{path:BOARDS+'/cc/settings.json',content:{docs:{theme:{value:'dark'}}}}});assert.equal(r.status,503);assert.equal(persistence.overlays.size,0);
});
test('team operating patch attributes actual actor and preserves other users records',async()=>{
 const path=BOARDS+'/construction/todo-state.json',before={docs:{other:{id:'other',status:'open',by:'tcm@omnimechusa.com',actor:'tcm',_at:'2026-12-16T18:00:00Z',revision:'existing'}},updatedAt:'2026-12-16T18:00:00Z',by:'tcm@omnimechusa.com',actor:'tcm',changedId:'other'},f=fixture([[path,before]]);
 const r=await f.request('/v1/actions/operating',{upn:PEOPLE.lucas.email,body:{area:'construction',itemId:'task',patch:{status:'done'},operationId:'team-op'}});assert.equal(r.status,200);const value=await f.store.json(path);assert.equal(value.docs.task.by,PEOPLE.lucas.email);assert.equal(value.docs.task.actor,'lucas');assert.deepEqual(value.docs.other,before.docs.other);
 for(const patch of [{actor:'Tom'},{status:'approved'},{due:'not-a-date'}])assert.equal((await f.request('/v1/actions/operating',{upn:PEOPLE.lucas.email,body:{area:'construction',itemId:'task',patch}})).status,400);
});
test('team cannot write owner paths Bonus Finance or foreign per-person state',async()=>{
 const f=fixture();for(const path of ['cc/settings.json','cc/inbox.json','jobboard/exclusions.json','finance/paymix-pc.json','parking/items.json','josh/settings.json','spend/decisions.json'])assert.equal((await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/'+path,content:{docs:{}}}})).status,403);
 const spoof={id:'ca7c20d0-6ea9-4000-a31a-bce4d2bd52b0',by:'tcm@omnimechusa.com',actor:'Tom',status:'pending',area:'service',itemId:'task',patch:{status:'done'}};
 assert.equal((await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/lucas/ops-requests/'+spoof.id+'.json',content:spoof}})).status,403);
});
test('declared contracts reject invalid new output while unverified reads are labeled rather than broken',async()=>{
 const path=BOARDS+'/dispatch/week.json';assert.throws(()=>validateWrite(path,{visits:'wrong'}),e=>e.code==='contract_failed');
 const f=fixture([[path,{visits:'wrong'}]]),r=await f.request('/v1/feeds/dispatch-week');
 if(contractStatus(path).sourceValidated){assert.equal(r.status,503);assert.equal(r.jsonBody.error.code,'contract_failed');assert.equal(r.jsonBody.error.source,path);}
 else{assert.equal(r.status,200);assert.equal(r.headers['x-hub-contract-status'],'registered-unverified');}
 assert.deepEqual(validateFeed(BOARDS+'/unknown/legacy.json',{unexpected:'legacy'}, {mode:'read'}),{unexpected:'legacy'});
});
test('health preserves lastGood, uses source cadences, has honest missing count and filters private sources',async()=>{
 const persistence=new MemoryPersistence();let clock=new Date('2026-12-16T12:00:00Z');const health=new Health({persistence,now:()=>clock});
 await health.record('leadtime-items',{ok:true,rows:7});clock=new Date('2026-12-16T12:05:00Z');await health.record('leadtime-items',{ok:false,rows:7,error:'Writer unavailable'});
 const owner={email:'tcm@omnimechusa.com',role:'owner',finance:true},overview=await health.overview(owner),lead=overview.sources.find(s=>s.id==='leadtime-items');assert.equal(lead.lastGood,'2026-12-16T12:00:00.000Z');assert.equal(lead.status,'red');assert.equal(lead.cadenceSeconds,43200);assert.equal(overview.sources.find(s=>s.id==='reports-items').cadenceSeconds,1800);assert(overview.missing>0);
 const profile=await resolveProfile({upn:PEOPLE.lucas.email},async()=>({...PEOPLE.lucas,dataRoot:'lucas'}));assert(!(await health.overview(profile)).sources.some(s=>s.id==='reply-queue'));
});
test('Graph application JWT is remotely PS256 signed and token response body never leaks',async()=>{
 let signatureInput,assertion;
 const tokenProvider=graphTokenProvider({...cfg,keyVaultUrl:'https://test.vault.azure.net/',keyId:'https://test.vault.azure.net/keys/hub-graph/version',certificateThumbprint:'A'.repeat(43)},{cryptoClient:{async sign(alg,digest){signatureInput={alg,digest};return {result:Buffer.from('signed')};}},fetcher:async(url,options)=>{assertion=options.body.get('client_assertion');return Response.json({access_token:'never-log-this',expires_in:3600});}});
 assert.equal(await tokenProvider(),'never-log-this');assert.equal(signatureInput.alg,'PS256');assert.equal(signatureInput.digest.length,32);const [header,claims]=assertion.split('.').slice(0,2).map(s=>JSON.parse(Buffer.from(s,'base64url').toString()));assert.equal(header['x5t#S256'],'A'.repeat(43));assert.equal(claims.iss,'f6df4acf-9197-40db-a065-b3fe92ac7bb8');
});
test('selected-site drive verification prevents foreign configuration and performs three retries',async()=>{
 let calls=0;const g=new SelectedSiteGraph({...cfg,driveId:'different'},{token:async()=>'fake',sleep:async()=>{},fetcher:async()=>{calls++;return Response.json({id:'actual-selected-drive'});}});await assert.rejects(g.drive(),e=>e.code==='drive_mismatch');assert.equal(calls,1);
 const failed=new SelectedSiteGraph(cfg,{token:async()=>'fake',sleep:async()=>{},fetcher:async()=>{calls++;return new Response('sensitive upstream body',{status:503});}});const start=calls;await assert.rejects(failed.drive(),e=>e.code==='graph_unavailable'&&!e.message.includes('sensitive'));assert.equal(calls-start,4);
});
test('real local HTTP server requires a signed token and exposes raw existing JSON',async t=>{
 const path=BOARDS+'/service/jobs-index.json',value=serviceFixture();value.jobs[0].jobNumber='26136';const f=fixture([[path,value]]),server=localServer(f);await new Promise(r=>server.listen(0,'127.0.0.1',r));t.after(()=>server.close());const root='http://127.0.0.1:'+server.address().port;
 assert.equal((await fetch(root+'/v1/me')).status,401);const r=await fetch(root+'/v1/feeds/service-index',{headers:{authorization:'Bearer '+await token()}});assert.equal(r.status,200);assert.equal((await r.json()).jobs[0].jobNumber,'26136');
});
test('exact audited Spend acceptance undo restores absence without deleting a file',async()=>{
 const path=BOARDS+'/spend/decisions.json',before={docs:{},keys:{},recommendations:{}},f=fixture([[path,before]]),after={docs:{gensco:{status:'ok',who:'Tom',at:new Date().toISOString()}},keys:{gensco:{status:'ok',who:'Tom',at:new Date().toISOString()}},recommendations:{}};
 const saved=await f.request('/v1/actions/spend',{body:{path,content:after,ifMatch:'"baseline"',operationId:'gensco-accept'}});assert.equal(saved.status,200);
 const restored=await f.request('/v1/actions/restore',{body:{restoreOf:'gensco-accept',ifMatch:saved.jsonBody.eTag,operationId:'gensco-undo'}});assert.equal(restored.status,200);assert.deepEqual(await f.store.json(path),before);assert.equal(f.graph.puts.length,0);
 assert.equal((await f.request('/v1/actions/restore',{upn:PEOPLE.lucas.email,body:{restoreOf:'gensco-accept',ifMatch:restored.jsonBody.eTag}})).status,403);
});
test('legacy uniform and Joyce Management mirrors preserve _new/_q without granting another site',async()=>{
 const uniformPath=BOARDS+'/uniform/lines.json',mgmtPath=BOARDS+'/mgmt/todos.json',f=fixture([[uniformPath,{docs:{}}],[mgmtPath,{docs:{task:{listId:12,Title:'Existing task',Status:'New',AssignedTo:'Tom',AssignedEmail:'fixture@example.invalid'}}}]]);
 const line={Title:'Fixture Tee',EmployeeName:'Fixture employee',Department:'Service',GarmentType:'Tee Shirt',Color:'Hi-Vis',Size:'M',Length:'Standard',Quantity:1,OrderDate:'2026-12-16',_new:true};
 const uniform=await f.request('/v1/actions/file',{body:{path:uniformPath,content:{docs:{new1:line}},ifMatch:'"baseline"'}});assert.equal(uniform.status,200);assert.equal((await f.store.json(uniformPath)).docs.new1.addedBy,'tcm@omnimechusa.com');
 const value=await f.store.json(mgmtPath);value.docs.task._q={Status:'Completed'};const management=await f.request('/v1/actions/file',{body:{path:mgmtPath,content:value,ifMatch:'"baseline"'}});assert.equal(management.status,200);const read=await f.request('/v1/lists/management-todos');assert.equal(read.jsonBody.value[0].fields.Status,'Completed');assert.equal(read.jsonBody.mode,'existing-mirror');assert.equal(f.graph.puts.length,0);
 assert.equal((await f.request('/v1/lists/management-todos',{upn:PEOPLE.lucas.email})).status,403);
 assert.equal((await f.request('/v1/lists/arbitrary')).status,404);
});
test('tool folder/text/copy/list/reopen stays in actor root and resolves staging IDs securely',async()=>{
 const f=fixture(),path=BOARDS+'/lucas/tool-runs/loadcalc/result.txt';
 const folder=await f.request('/v1/actions/folder',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/lucas/tool-runs/loadcalc'}});assert.equal(folder.status,200);
 const write=await f.request('/v1/actions/text',{upn:PEOPLE.lucas.email,body:{path,content:'Fixture heat load 12,000 BTU'}});assert.equal(write.status,200);
 const reopened=await f.request('/v1/feeds/file?'+new URLSearchParams({itemId:write.jsonBody.id,op:'text'}),{upn:PEOPLE.lucas.email});assert.equal(reopened.status,200);assert.equal(reopened.body,'Fixture heat load 12,000 BTU');
 assert.equal((await f.request('/v1/feeds/file?'+new URLSearchParams({itemId:write.jsonBody.id,op:'text'}),{upn:PEOPLE.josh.email})).status,403);
 const copied=await f.request('/v1/actions/copy',{upn:PEOPLE.lucas.email,body:{sourcePath:path,path:BOARDS+'/lucas/tool-runs/loadcalc/copy.txt'}});assert.equal(copied.status,200);
 const listed=await f.request('/v1/feeds/file?'+new URLSearchParams({path:BOARDS+'/lucas/tool-runs/loadcalc',op:'list'}),{upn:PEOPLE.lucas.email});assert.equal(listed.jsonBody.value.length,2);
 assert.equal((await f.request('/v1/actions/text',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/cc/tool-runs/loadcalc/forged.txt',content:'not allowed'}})).status,403);
 assert.equal(f.graph.puts.length,0);
});
test('team immutable Lead Times request applies shared model with actual actor',async()=>{
 const path=BOARDS+'/leadtime/items.json',old={item:'Fixture unit',po:'PO123',job:'26136',stage:'ordered',status:'NEEDS DATE',s:'ordered',board:'construction',eta:'',notes:[]},f=fixture([[path,{docs:{unit:old}}]]),id='ca7c20d0-6ea9-4000-a31a-bce4d2bd52b0';
 const request={id,by:PEOPLE.lucas.email,actor:'lucas',status:'pending',requestedAt:new Date().toISOString(),area:'construction',itemId:'unit',change:{action:'asked'}};
 const r=await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/lucas/leadtime-requests/'+id+'.json',content:request}});assert.equal(r.status,200);const data=await f.store.json(path);assert.equal(data.docs.unit.actor,'lucas');assert.equal(data.docs.unit._by,PEOPLE.lucas.email);assert(data.docs.unit.etaAskedAt);
 const replay=await f.request('/v1/actions/file',{upn:PEOPLE.lucas.email,body:{path:BOARDS+'/lucas/leadtime-requests/'+id+'.json',content:request}});assert.equal(replay.status,200);assert.deepEqual(replay.jsonBody,r.jsonBody);
});
test('feed failure health retains lastGood and exact source without misreporting HTTP permissions',async()=>{
 const path=BOARDS+'/service/jobs-index.json',value=serviceFixture();value.updatedAt='2026-12-16T10:00:00Z';const f=fixture([[path,value]]);
 assert.equal((await f.request('/v1/feeds/service-index')).status,200);f.graph.read=async()=>{throw new HubError(503,'graph_unavailable','Source is unavailable.');};
 const failed=await f.request('/v1/feeds/service-index');assert.equal(failed.status,503);assert.equal(failed.jsonBody.error.source,path);assert(failed.jsonBody.error.lastGood);const health=await f.persistence.health();const record=health.find(r=>r.id==='service-index');assert.equal(record.sourceAsOf,'2026-12-16T10:00:00Z');assert(record.lastReadGood);assert.equal(record.lastGood,'');assert.equal(record.lastRun,'');
});
test('alerts wait two real cadences, reserve once per source/day and do not deliver while disabled',async()=>{
 const p=new MemoryPersistence();let sends=0;const current=new Date('2026-12-16T15:00:00Z'),alert=createAlertDispatcher({...cfg,alertsEnabled:true,keyVaultUrl:'https://test.vault.azure.net/',alertSecretName:'test-alert'},{persistence:p,now:()=>current,secretClient:{async getSecret(){return {value:'https://test.logic.azure.com/workflows/test?sig=not-a-real-secret'};}},fetcher:async()=>{sends++;return Response.json({ok:true});}});
 const source={id:'dispatch-week',status:'red',cadenceSeconds:3600,cadenceVerified:true,firstRedAt:'2026-12-16T12:00:00Z',lastGood:'2026-12-16T11:00:00Z',path:BOARDS+'/dispatch/week.json',error:'Writer failed'};
 assert.equal((await alert({...source,firstRedAt:'2026-12-16T14:00:00Z'})).status,'not_due');assert.equal((await alert(source)).status,'sent');assert.equal((await alert(source)).status,'already_attempted');assert.equal(sends,1);
 const disabled=createAlertDispatcher(cfg,{persistence:p,fetcher:async()=>{throw Error('Must not send');}});assert.equal((await disabled(source)).status,'disabled');
});
test('manual job invocation is owner-only, registered, explicitly enabled and staging-only',async()=>{
 let calls=0;const f=fixture([],new MemoryPersistence(),{cfg:{...cfg,manualJobs:['service-index']},jobInvoker:async input=>{calls++;assert.deepEqual(Object.keys(input).sort(),['job','operationId']);return {status:'staged',job:'service-index',outputs:[{path:BOARDS+'/service/jobs-index.json',sha256:'fixture-hash'}]};}});
 const input={job:'service-index',operationId:'manual-one'};
 assert.equal((await f.request('/v1/actions/job-run',{upn:PEOPLE.lucas.email,body:input})).status,403);
 assert.equal((await f.request('/v1/actions/job-run',{body:{...input,path:'arbitrary'}})).status,403);
 assert.equal((await f.request('/v1/actions/job-run',{body:input})).status,200);assert.equal((await f.request('/v1/actions/job-run',{body:input})).status,200);assert.equal(calls,1);
 const audit=await f.persistence.operation('manual-one','tcm@omnimechusa.com');assert.equal(audit.status,'completed');assert.equal(audit.path,'job:service-index');
 const production=fixture([],new MemoryPersistence(),{cfg:{...cfg,staging:false,manualJobs:['service-index']},jobInvoker:async()=>{throw Error('Must not invoke');}});
 assert.equal((await production.request('/v1/actions/job-run',{body:input})).status,403);
 const disabled=fixture();assert.equal((await disabled.request('/v1/actions/job-run',{body:input})).status,403);
});
test('configured PC enrollment accepts old writer provenance without fabricating a fresh run',async()=>{
 const p=new MemoryPersistence(),now=new Date('2026-12-16T15:00:00Z'),health=new Health({persistence:p,now:()=>now,sources:{'pc-task-old':{path:BOARDS+'/maint/visits.json',cadenceSeconds:3600,writer:'Actual hourly task'},'pc-task-manual':{cadenceSeconds:null,writer:'Actual on-demand task'}}});
 await health.record('pc-task-old',{ok:true,at:now.toISOString(),lastWriterRun:'2026-10-01T12:00:00Z',lastWriterGood:'2026-10-01T12:00:00Z',sourceTask:{taskName:'Omni test fixture',result:0,state:'Ready'}});
 let rows=(await health.overview({role:'owner',finance:true,email:'tcm@omnimechusa.com'})).sources;const old=rows.find(r=>r.id==='pc-task-old');assert.equal(old.lastRun,'2026-10-01T12:00:00Z');assert.equal(old.lastHeartbeat,now.toISOString());assert.equal(old.overdue,true);assert.deepEqual(old.sourceTask,{taskName:'Omni test fixture',result:0,state:'Ready'});
 await health.record('pc-task-manual',{ok:true,lastWriterRun:'2026-01-01T12:00:00Z',lastWriterGood:'2026-01-01T12:00:00Z'});rows=(await health.overview({role:'owner',finance:true,email:'tcm@omnimechusa.com'})).sources;assert.equal(rows.find(r=>r.id==='pc-task-manual').overdue,false);
 const auth=machineAuthenticator({...cfg,keyVaultUrl:'https://test.vault.azure.net/',machines:{fixture:{secretName:'fixture-key',sources:['pc-task-old']}}},{secretClient:{async getSecret(){return {value:'local-only-fixture-key'};}}});const headers=new Headers({'x-omni-machine':'fixture','x-omni-machine-key':'local-only-fixture-key'});
 assert.equal((await auth(headers,'pc-task-old')).machine,'fixture');await assert.rejects(auth(headers,'not-enrolled'),e=>e.status===400);await assert.rejects(auth(new Headers({'x-omni-machine':'fixture','x-omni-machine-key':'wrong'}),'pc-task-old'),e=>e.status===401);
});
test('complete legacy catalog is registered, unknown cadence is not fabricated, read 404 retains exact retry source',async()=>{
 const f=fixture();const overview=await f.health.overview({role:'owner',finance:true,email:'tcm@omnimechusa.com'});assert(overview.sources.length>=122);assert(overview.sources.some(s=>s.cadenceSeconds===null));assert(overview.sources.some(s=>s.cadenceSeconds===43200));assert(overview.sources.some(s=>s.status==='unknown'));assert.equal(overview.sources.filter(s=>s.overdue).length,0);
 const path=BOARDS+'/cc/settings.json',missing=await f.request(feed(path));assert.equal(missing.status,404);assert.equal(missing.jsonBody.error.source,path);assert.equal(missing.jsonBody.error.retryable,true);
});
test('legacy DB actor/timestamp save readback is unchanged and forged metadata is refused',async()=>{
 const path=BOARDS+'/cc/ui-decisions24.json',at=new Date().toISOString(),f=fixture([[path,{docs:{}}]]),content={docs:{card:{action:'dismiss',until:null,_at:at,_by:'tcm@omnimechusa.com'}},updatedAt:at};
 const r=await f.request('/v1/actions/file',{body:{path,content,ifMatch:'"baseline"'}});assert.equal(r.status,200);assert.deepEqual(await f.store.json(path),content);
 const forged=structuredClone(content);forged.docs.card._by='someone@omnimechusa.com';const denied=await f.request('/v1/actions/file',{body:{path,content:forged,ifMatch:r.jsonBody.eTag}});assert.equal(denied.status,403);
});
test('me exports the same anchored file-write gates and only safe per-page rollback flags',async()=>{
 const path=BOARDS+'/people/tcm@omnimechusa.com.json',f=fixture([[path,{hub:'on',hubPages:{'command/admin':'off','finance/pl':true,'../escape':'on','service/jobs':{role:'owner'}}}]]);
 const response=await f.request('/v1/me');assert.equal(response.status,200);assert.deepEqual(response.jsonBody.profile.hubPages,{'command/admin':'off','finance/pl':true});
 const rules=response.jsonBody.capabilities.fileWrites;assert(rules.paths.includes(BOARDS+'/mgmt/todos.json'));assert(rules.patterns.every(p=>p.startsWith('^')&&p.endsWith('$')));
 const team=await f.request('/v1/me',{upn:PEOPLE.lucas.email});assert(!team.jsonBody.capabilities.fileWrites.paths.includes(BOARDS+'/cc/settings.json'));assert(team.jsonBody.capabilities.fileWrites.paths.includes(BOARDS+'/lucas/settings.json'));
});
test('repeated readable stale scans retain source-dated last good and first red; optional absent is not red',async()=>{
 const p=new MemoryPersistence();let clock=new Date('2026-12-16T12:00:00Z');const path=BOARDS+'/maint/visits.json',health=new Health({persistence:p,now:()=>clock,sources:{optional:{path:BOARDS+'/cc/settings.json',cadenceSeconds:null,writer:'User-created state',optional:true}}});
 await health.observe('service-visits',path,{ok:false,readable:true,sourceAsOf:'2026-12-01T12:00:00Z',error:'Source is stale'});const initial=(await health.overviewSystem()).sources.find(s=>s.path===path);assert.equal(initial.lastGood,'2026-12-01T12:00:00Z');assert.equal(initial.writerLastGood,null);assert.equal(initial.lastRun,null);
 clock=new Date('2026-12-16T15:00:00Z');await health.observe('file-alias',path,{ok:true,readable:true,sourceAsOf:'2026-12-01T12:00:00Z'});const result=await health.overviewSystem(),stale=result.sources.find(s=>s.path===path);assert.equal(stale.firstRedAt,initial.firstRedAt);assert.equal(stale.status,'red');assert.equal(stale.lastGood,'2026-12-01T12:00:00Z');assert.equal(result.sources.filter(s=>s.path===path).length,1);assert.equal(result.sources.find(s=>s.id==='optional').status,'not-created');
});
test('late read observation cannot clobber newer writer provenance in health storage',async()=>{
 const p=new MemoryPersistence();await p.heartbeat('source',{lastHeartbeat:'2026-12-16T12:00:00Z',lastRun:'2026-12-16T12:00:00Z',lastGood:'2026-12-16T12:00:00Z',sourceTask:'verified task',error:''});
 await p.heartbeat('source',{lastHeartbeat:'',lastRun:'',lastGood:'',lastRead:'2026-12-16T12:01:00Z',lastReadGood:'2026-12-16T12:01:00Z',sourceTask:'',readError:''});const row=await p.healthRecord('source');assert.equal(row.lastRun,'2026-12-16T12:00:00Z');assert.equal(row.lastGood,'2026-12-16T12:00:00Z');assert.equal(row.sourceTask,'verified task');
});
test('every declared fake feed fixture validates and malformed new producer values are refused',()=>{
 assert(contractManifest.feeds.length>=20);
 for(const feed of contractManifest.feeds){assert.doesNotThrow(()=>validateWrite(feed.path,feed.fixture),feed.id);assert.throws(()=>validateWrite(feed.path,undefined),e=>e.code==='contract_failed',feed.id);}
});
test('staging Graph adapter refuses production PUT before token or network access',async()=>{
 let contacted=0;const graph=new SelectedSiteGraph(cfg,{token:async()=>{contacted++;return 'must-not-use';},fetcher:async()=>{contacted++;throw Error('Must not contact Graph');}});
 await assert.rejects(graph.put(BOARDS+'/cc/settings.json',Buffer.from('{}'),null),e=>e.code==='staging_guard');assert.equal(contacted,0);
 await assert.rejects(graph.call('/sites/unselected/drive'),e=>e.code==='graph_scope');assert.equal(contacted,0);
});
test('server item-ID resolution decodes trusted Graph metadata once before path authorization',async()=>{
 const graph=new SelectedSiteGraph(cfg,{token:async()=>'fake',fetcher:async url=>url.includes('/sites/')?Response.json({id:'selected-drive'}):Response.json({id:'item',name:'week.json',parentReference:{driveId:'selected-drive',path:'/drive/root:/Open%20Construction%20Projects/Claude%20outputs/boards/dispatch'}})});
 const item=await graph.resolveItem('item');assert.equal(item.path,BOARDS+'/dispatch/week.json');
});
test('unknown task row counts are null rather than rejected or fabricated as zero',async()=>{
 const p=new MemoryPersistence(),health=new Health({persistence:p,sources:{'pc-task-test':{cadenceSeconds:null,writer:'Observed on-demand task',cadenceVerified:false}}});
 await health.record('pc-task-test',{ok:true,rows:null,lastWriterRun:null,lastWriterGood:null});assert.equal((await p.healthRecord('pc-task-test')).rows,null);
 await health.record('pc-task-test',{ok:true,lastWriterRun:null,lastWriterGood:null});assert.equal((await p.healthRecord('pc-task-test')).rows,null);
 await assert.rejects(health.record('pc-task-test',{ok:true,rows:-1}),e=>e.status===400);
});

test('Health sourceId filters authorized rows/counts and dispatches only that source with real daily dedup logic',async()=>{
 const now=new Date('2026-12-16T12:00:00Z'),persistence=new MemoryPersistence(),sources={'stage-public':{path:BOARDS+'/service/jobs-index.json',cadenceSeconds:1,writer:'Synthetic public diagnostic'},'stage-private':{path:'Open Construction Projects/Claude outputs/gate/staging-alert-test28.json',cadenceSeconds:1,writer:'Synthetic owner-only diagnostic'}},health=new Health({persistence,now:()=>now,sources});
 for(const id of Object.keys(sources))await health.record(id,{ok:false,error:'Synthetic missing source',at:'2026-12-16T11:59:57Z'});
 const sent=[],secretNames=[],alertCfg={...cfg,alertsEnabled:true,keyVaultUrl:'https://fixture.vault.azure.net/'},alert=createAlertDispatcher(alertCfg,{persistence,now:()=>now,secretClient:{async getSecret(name){secretNames.push(name);return {value:'https://fixture.logic.azure.com/workflows/synthetic-only'};}},fetcher:async(url,options)=>{sent.push(JSON.parse(options.body));return new Response('',{status:200});}});
 const f=fixture([[BOARDS+'/people/tcm@omnimechusa.com.json',{hub:false}]],persistence,{cfg:alertCfg,health,alert});
 const one=await f.request('/v1/health?sourceId=stage-public');assert.equal(one.status,200);assert.equal(one.jsonBody.sources.length,1);assert.equal(one.jsonBody.sources[0].id,'stage-public');assert.equal(one.jsonBody.red,1);assert.equal(one.jsonBody.missing,0);assert.equal(one.jsonBody.sources[0].alertStatus,'sent');assert.equal(sent.length,1);assert(!JSON.stringify(sent).includes('stage-private'));assert.deepEqual(secretNames,['teams-alert-webhook']);
 const twice=await f.request('/v1/health?sourceId=stage-public');assert.equal(twice.jsonBody.sources[0].alertStatus,'already_attempted');assert.equal(sent.length,1);
 for(const query of ['sourceId=stage-public&sourceId=stage-private','sourceId=','sourceId=stage-public&scope=all','sourceId=../private'])assert.equal((await f.request('/v1/health?'+query)).status,400);
 for(const id of ['not-registered','constructor','__proto__'])assert.equal((await f.request('/v1/health?sourceId='+id)).status,404);
 const hidden=await f.request('/v1/health?sourceId=stage-private',{upn:PEOPLE.lucas.email}),unknown=await f.request('/v1/health?sourceId=not-registered',{upn:PEOPLE.lucas.email});assert.equal(hidden.status,404);assert.equal(hidden.jsonBody.error.code,unknown.jsonBody.error.code);assert.equal(hidden.jsonBody.error.message,unknown.jsonBody.error.message);assert(!JSON.stringify(hidden.jsonBody).includes('staging-alert-test28.json'));assert(!JSON.stringify(hidden.jsonBody).includes('Synthetic owner-only'));
 const team=await f.request('/v1/health?sourceId=stage-public',{upn:PEOPLE.lucas.email});assert.equal(team.status,200);assert.equal(team.jsonBody.sources.length,1);assert(!Object.hasOwn(team.jsonBody.sources[0],'alertStatus'));assert.equal(sent.length,1);
 const expected=await health.overview({email:'tcm@omnimechusa.com',role:'owner',finance:true}),full=await f.request('/v1/health');assert.equal(full.status,200);assert.deepEqual(full.jsonBody.sources.map(row=>row.id),expected.sources.map(row=>row.id));assert.equal(full.jsonBody.red,expected.red);assert.equal(full.jsonBody.missing,expected.missing);assert(full.jsonBody.sources.every(row=>!Object.hasOwn(row,'alertStatus')));assert.equal(sent.length,2);
});

test('prototype properties never count as registered heartbeat sources',async()=>{
 const health=new Health({persistence:new MemoryPersistence()});for(const id of ['constructor','__proto__','toString'])await assert.rejects(health.record(id,{ok:false}),error=>error.status===400&&error.code==='unknown_source');
});

// Add-on5: genuine owner authentication precedes the staging-only effective profile.
test('owner-operated team acceptance uses actual stored profile and cannot widen locks',async()=>{
 const f=fixture();for(const person of Object.values(PEOPLE)){const r=await f.request('/v1/me',{headers:{'x-omni-acceptance-profile':person.email}});assert.equal(r.status,200);assert.equal(r.jsonBody.profile.email,person.email);assert.equal(r.jsonBody.profile.acceptancePrincipal,'tcm@omnimechusa.com');assert.equal(r.jsonBody.profile.tabs.bonus,undefined);assert.equal((await f.request(feed(BOARDS+'/finance/pl_class.json'),{headers:{'x-omni-acceptance-profile':person.email}})).status,403);}
});
test('team acceptance header refused for production, team caller, unknown profile and missing auth',async()=>{
 const h={'x-omni-acceptance-profile':PEOPLE.lucas.email};assert.equal((await fixture([] ,new MemoryPersistence(),{cfg:{...cfg,staging:false}}).request('/v1/me',{headers:h})).status,403);assert.equal((await fixture().request('/v1/me',{headers:h,upn:PEOPLE.josh.email})).status,403);assert.equal((await fixture().request('/v1/me',{headers:{'x-omni-acceptance-profile':'nobody@omnimechusa.com'}})).status,400);assert.equal((await fixture().request('/v1/me',{headers:h,token:null})).status,401);
});
test('staging effective team operating change has real operator audit and exact undo',async()=>{
 const path=BOARDS+'/construction/todo-state.json',original={docs:{existing:{status:'open',due:'2026-12-20',assignee:'Lucas'}}},f=fixture([[path,original]]),headers={'x-omni-acceptance-profile':PEOPLE.lucas.email};
 const saved=await f.request('/v1/actions/operating',{headers,body:{area:'construction',itemId:'existing',patch:{status:'done'},operationId:'acceptance-team-test'}});assert.equal(saved.status,200);const now=await f.request(feed(path),{headers});assert.equal(now.jsonBody.docs.existing.status,'done');const audit=await f.persistence.auditSnapshot('acceptance-team-test',PEOPLE.lucas.email);assert.equal(audit.who,'tcm@omnimechusa.com');assert.equal(audit.effectiveProfile,PEOPLE.lucas.email);const undo=await f.request('/v1/actions/restore',{headers,body:{restoreOf:'acceptance-team-test',ifMatch:now.headers.etag,operationId:'acceptance-team-undo'}});assert.equal(undo.status,200);assert.deepEqual((await f.request(feed(path),{headers})).jsonBody,original);assert.equal(f.graph.puts.length,0);
});

test('production own-profile migration preserves exact bytes and never writes company operating sources',async()=>{
 const f=fixture([],new MemoryPersistence(),{cfg:{...cfg,staging:false}});f.store.staging=false;const folders=new Set(),oldMeta=f.graph.meta.bind(f.graph);f.graph.meta=async path=>folders.has(path)?{path,id:path,folder:{},eTag:'folder'}:oldMeta(path);f.graph.folder=async path=>{folders.add(path);return f.graph.meta(path);};f.graph.put=async(path,bytes)=>{f.graph.puts.push(path);f.graph.files.set(path,Buffer.from(bytes));return f.graph.meta(path);};const upn=PEOPLE.lucas.email,content='\ufeff{"docs":{"retained":{"label":"Original Unicode \u2713"}}}';f.graph.files.set(BOARDS+'/people/'+upn+'.json',Buffer.from(JSON.stringify({...PEOPLE.lucas,dataRoot:'lucas',hub:true})));
 const r=await f.request('/v1/actions/migrate-personal',{upn,body:{files:[{relative:'settings.json',content}],deviceSettings:null,legacyConfirmedEmpty:false,operationId:'production-own-migration'}});assert.equal(r.status,200,JSON.stringify(r.jsonBody));assert.equal(r.jsonBody.staging,false);assert.equal((await f.store.read(BOARDS+'/lucas/settings.json')).bytes.toString(),content);assert(f.graph.puts.every(p=>p.startsWith(BOARDS+'/lucas/')));assert.equal((await f.request('/v1/personal/migration',{upn})).jsonBody.status,'complete');
});

test('profile rollback changes only authenticated own Hub flag and keeps every access lock',async()=>{const f=fixture(),upn=PEOPLE.lucas.email,path=BOARDS+'/people/'+upn+'.json';const before={...PEOPLE.lucas,dataRoot:'lucas',hub:'on',claudeSeat:upn,todoList:'Tasks',customPreserved:'kept'};f.graph.files.set(path,Buffer.from(JSON.stringify(before)));const other=await f.store.json(BOARDS+'/people/'+PEOPLE.josh.email+'.json');const r=await f.request('/v1/actions/profile-rollback',{upn,body:{reason:'migration-unavailable',operationId:'one-profile-only'}});assert.equal(r.status,200,JSON.stringify(r.jsonBody));assert.deepEqual(await f.store.json(path),{...before,hub:'off'});assert.deepEqual(await f.store.json(BOARDS+'/people/'+PEOPLE.josh.email+'.json'),other);assert.equal(f.graph.puts.length,0);assert.equal((await f.request('/v1/actions/profile-rollback',{upn,body:{reason:'board-load-failed',email:PEOPLE.josh.email}})).status,400);});

test('owner release flips only an existing profile flag; cannot create a board or grant a role',async()=>{const f=fixture(),target=PEOPLE.josh.email,path=BOARDS+'/people/'+target+'.json',before={...PEOPLE.josh,claudeSeat:target,dataRoot:'josh',hub:'off'};f.graph.files.set(path,Buffer.from(JSON.stringify(before)));const r=await f.request('/v1/actions/profile-rollout',{body:{email:target,hub:'on',operationId:'owner-existing-release'}});assert.equal(r.status,200,JSON.stringify(r.jsonBody));assert.deepEqual(await f.store.json(path),{...before,hub:'on'});assert.equal((await f.request('/v1/actions/profile-rollout',{upn:PEOPLE.lucas.email,body:{email:target,hub:'off'}})).status,403);assert.equal((await f.request('/v1/actions/profile-rollout',{body:{email:'not-created@omnimechusa.com',hub:'on'}})).status,409);assert.equal((await f.request('/v1/actions/profile-rollout',{body:{email:target,hub:'on',role:'owner'}})).status,400);assert.equal(f.graph.puts.length,0);});

test('follow-up contract accepts live integer job numbers and existing null/string forms only',()=>{const entry=contractManifest.feeds.find(e=>e.id==='catalog-boards-proposal-followups'),make=v=>{const doc=structuredClone(entry.fixture);const row=Object.values(doc.docs)[0];row.job_no=v;return doc;};for(const value of [26136,'26136',null])assert.doesNotThrow(()=>validateFeed(entry.path,make(value),{mode:'read'}));for(const value of [1.5,-1,{}])assert.throws(()=>validateFeed(entry.path,make(value),{mode:'read'}));});

test('shared field thumbnail reads stay confined to image files and never open owner lists',async()=>{for(const person of Object.values(PEOPLE)){const profile=await resolveProfile({upn:person.email},async()=>({...person,dataRoot:Object.keys(PEOPLE).find(k=>PEOPLE[k].email===person.email)}));assert.equal(authorizeRead(profile,BOARDS+'/cc/fieldreports-thumbnails/abcd.jpg'),BOARDS+'/cc/fieldreports-thumbnails/abcd.jpg');assert.throws(()=>authorizeRead(profile,BOARDS+'/cc/fieldreports-thumbnails/settings.json'));assert.throws(()=>authorizeRead(profile,BOARDS+'/cc/inbox.json'));const c=actualBrowserProfiles();c.CCProfiles.set(c.CCTeams21.forIdentity(person.email),person.email);assert.doesNotThrow(()=>c.CCProfiles.assertRead(BOARDS+'/cc/fieldreports-thumbnails/abcd.jpg'));assert.throws(()=>c.CCProfiles.assertRead(BOARDS+'/cc/fieldreports-thumbnails/abcd.jpg',{method:'PUT'}));assert.throws(()=>c.CCProfiles.assertRead(BOARDS+'/cc/fieldreports-thumbnails/secret.json'));}});
