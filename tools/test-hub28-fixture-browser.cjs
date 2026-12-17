const {settlePage}=require('./browser-ready28.cjs');
const {emailCardProof,replyPredictorPrelude,observeReplyAssets}=require('./reply-boot28.cjs');
const {inspectSourceErrors}=require('./browser-errors28.cjs');
// Local fixture transport only. Fake identities and ephemeral test JWTs;
// never deployment, real MSAL/Lucas/iPhone acceptance or production writes.
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),os=require('node:os'),http=require('node:http'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const ROOT=path.resolve(__dirname,'..'),OUT=path.resolve(process.env.CC_EVIDENCE28||'C:/OmniAgent/local/frontend/_test/part4-fixture'),LIB=path.join(os.homedir(),'Omni Mechanical Inc/OmniMech - Documents');
const APP=path.resolve(process.env.CC_APP_ROOT||ROOT),MODE=process.env.HUB28_FIXTURE_MODE||'on';
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
(async()=>{
 await fsp.mkdir(OUT,{recursive:true});
 const imp=f=>import(pathToFileURL(path.join(ROOT,'hub/src',f)).href);
 const [{config,TENANT,AUDIENCE,BOARDS},{createApp},{MemoryPersistence,FileStore},{HubError},{PEOPLE},jose]=await Promise.all([imp('config.js'),imp('app.js'),imp('store.js'),imp('errors.js'),imp('profiles.js'),import(pathToFileURL(require.resolve('jose',{paths:[path.join(ROOT,'hub')]})).href)]);
 const pair=await jose.generateKeyPair('RS256',{modulusLength:2048}),publicKey=await jose.exportSPKI(pair.publicKey),ids=new Map(),sources=new Map(),missing=new Set(),calls=[],graphShared=[],scopes=[],pageErrors=[];
 const sourceStats=new Map(),sourceRoot=path.resolve(process.env.CC_FIXTURE28_SOURCE||path.join(OUT,'source-fixtures'));
 function safe(base,relative){const p=path.resolve(base,relative);if(!p.startsWith(base+path.sep))throw Error('Fixture path outside root');return p;}
 function sourcePath(relative){if(/(?:^|\/)(?:raw27|chat-history27)(?:\/|$)|texts-all27/.test(relative))throw Error('Raw/history cache excluded from UI fixtures');return relative;}
 async function bytes(relative){
  sourcePath(relative);if(process.env.HUB28_FIXTURE_FAIL_SOURCE===relative)throw new HubError(Number(process.env.HUB28_FIXTURE_FAIL_STATUS||403),'fixture_injected_failure','Explicit synthetic source failure; never real authorization.',relative);if(relative.endsWith('/_migration28.json'))throw new HubError(404,'fixture_missing','Migration marker is an explicit memory fixture only.',relative);if(sources.has(relative))return sources.get(relative);
  // Profile identity/flags are explicit fixtures; never adopt live profile flags.
  const person=Object.values(PEOPLE).find(p=>relative===BOARDS+'/people/'+p.email+'.json');
  let b;if(person)b=Buffer.from(JSON.stringify({...person,dataRoot:Object.keys(PEOPLE).find(k=>PEOPLE[k].email===person.email),hub:'on'}));
  else if(relative===BOARDS+'/people/tcm@omnimechusa.com.json')b=Buffer.from('{"hub":"on","email":"tcm@omnimechusa.com","role":"owner","finance":true,"tabs":{},"name":"Fixture owner"}');
  else{
   const frozen=safe(sourceRoot,relative);try{b=await fsp.readFile(frozen);}catch{}
   if(!b){
    const tool=relative.match(/^Open Construction Projects\/Claude outputs\/(boards\/cc\/tools\/.*)$/);
    try{if(tool)try{b=await fsp.readFile(safe(path.join(ROOT,'shared21'),tool[1]));}catch{}if(!b)b=await fsp.readFile(safe(LIB,relative));}
    catch(e){missing.add(relative);throw new HubError(404,'fixture_missing','Explicit local published fixture unavailable.',relative);}
    await fsp.mkdir(path.dirname(frozen),{recursive:true});await fsp.writeFile(frozen,b);
   }
  }
  sources.set(relative,b);sourceStats.set(relative,{bytes:b.length,sha256:hash(b)});return b;
 }
 class FixtureGraph{
  async drive(){return 'fixture-selected';}
  async read(p){return {bytes:await bytes(p),meta:await this.meta(p)};}
  async meta(p){
   let folder=false,size=0;try{size=(await bytes(p)).length;}catch(e){try{folder=(await fsp.stat(safe(LIB,p))).isDirectory();}catch{}if(!folder)throw e;}
   const id='01'+hash(p).slice(0,32).toUpperCase();ids.set(id,p);return {id,path:p,name:p.split('/').at(-1),size,eTag:'"fixture-'+hash(folder?p:await bytes(p))+'"',parentReference:{driveId:'fixture-selected',path:'/drive/root:/'+p.split('/').slice(0,-1).join('/')},...(folder?{folder:{}}:{file:{mimeType:p.endsWith('.json')?'application/json':'text/plain'}})};
  }
  async list(p){let entries;try{entries=await fsp.readdir(safe(LIB,p),{withFileTypes:true});}catch{throw new HubError(404,'fixture_missing','Fixture folder unavailable.',p);}return Promise.all(entries.map(async e=>{const rel=p+'/'+e.name,id='01'+hash(rel).slice(0,32).toUpperCase();ids.set(id,rel);return {id,path:rel,name:e.name,...(e.isDirectory()?{folder:{}}:{file:{},size:(await fsp.stat(safe(LIB,rel))).size})};}));}
  async resolveItem(id){const p=ids.get(id);if(!p)throw new HubError(404,'fixture_item_unknown','No explicit fixture for this item ID.');return this.meta(p);}
  async put(){throw Error('Production write forbidden in fixture harness');}
 }
 let origin,app;const persistence=new MemoryPersistence(),store=new FileStore({graph:new FixtureGraph(),persistence,staging:true});
 const {PersonalMigration}=await imp('personal.js');await new PersonalMigration({store,persistence}).import({...PEOPLE.lucas,dataRoot:'lucas',hub:'off'},{files:[],deviceSettings:null,legacyConfirmedEmpty:true,operationId:'fixture-only-empty-lucas'});
 const server=http.createServer(async(req,res)=>{
  try{
   const u=new URL(req.url,origin||'http://localhost');
   if(u.pathname.startsWith('/fixture-hub/')){
    const body=[];for await(const part of req)body.push(part);const input=new Request(origin+u.pathname.slice('/fixture-hub'.length)+u.search,{method:req.method,headers:req.headers,...(body.length?{body:Buffer.concat(body)}:{})});
    const result=await app.handle(input);let action=null;try{action=body.length?JSON.parse(Buffer.concat(body).toString()):null;}catch{}
    const observed={path:u.pathname,status:result.status,method:req.method,source:u.searchParams.get('path')||action?.path||null};
    if(result.status>=400&&action?.content){try{const doc=typeof action.content==='string'?JSON.parse(action.content):action.content;observed.inputShape={root:Array.isArray(doc)?'array':typeof doc,keys:Array.isArray(doc)?[]:Object.keys(doc||{}),rowKeys:doc?.docs?Object.values(doc.docs).map(r=>Object.keys(r||{})).slice(-3):[]};observed.responseError=result.jsonBody?.error;}catch{}}
    calls.push(observed);
    res.writeHead(result.status,result.headers);return res.end(result.jsonBody!==undefined?JSON.stringify(result.jsonBody):result.body);
   }
   if(u.pathname.endsWith('/lib/msal-browser.min.js')){res.setHeader('content-type','text/javascript');return res.end('/* explicit in-memory test MSAL delivery */');}
   const relative=u.pathname==='/'?'index.html':decodeURIComponent(u.pathname.slice(1)),file=safe(APP,relative);
   res.setHeader('content-type',({'.js':'text/javascript','.json':'application/json','.html':'text/html','.css':'text/css'})[path.extname(file)]||'application/octet-stream');
   let data=await fsp.readFile(file);
   if(relative==='app24.js'&&process.env.HUB28_EMAIL_CARD_PROOF==='1')data=Buffer.concat([Buffer.from(replyPredictorPrelude+'\n'),data]);
   if(relative==='config.js')data=Buffer.from(data.toString()+'\nObject.assign(OMNI_CONFIG,{driveId:"fixture-selected"});OMNI_CONFIG.hub=Object.assign(OMNI_CONFIG.hub||{},'+JSON.stringify({baseUrl:origin+'/fixture-hub',mode:MODE,bootstrap:MODE==='on',deploymentVerified:true,teamChecksPassed:true,profiles:{}})+');');
   res.end(data);
  }catch(e){res.writeHead(404,{'content-type':'text/plain'});res.end('Local fixture unavailable');}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));origin='http://127.0.0.1:'+server.address().port;
 const cfg=config({NODE_ENV:'test',HUB_LOCAL_TEST:'1',HUB_AUTH_MODE:'test',HUB_STORAGE_MODE:'memory',HUB_TEST_PUBLIC_KEY_PEM:publicKey,HUB_ALLOWED_ORIGINS:origin,HUB_DRIVE_ID:'fixture-selected'});app=createApp({cfg,store,persistence});
 const browser=await chromium.launch();const checks=[],screens=[],touches=[],replyBoot=[],emailCards=[];
 try{
  for(const person of ['owner','lucas']){
   const email=person==='owner'?'tcm@omnimechusa.com':PEOPLE.lucas.email,now=Math.floor(Date.now()/1000);
   const token=await new jose.SignJWT({tid:TENANT,oid:'fixture-'+person,sub:'fixture-'+person,scp:'access_as_user',preferred_username:email,ver:'2.0',iss:'https://login.microsoftonline.com/'+TENANT+'/v2.0',aud:AUDIENCE,iat:now,nbf:now-1,exp:now+3600}).setProtectedHeader({alg:'RS256',kid:'fixture'}).sign(pair.privateKey);
   const context=await browser.newContext({serviceWorkers:'block',hasTouch:true});const page=await context.newPage();const assetObserver=process.env.HUB28_EMAIL_CARD_PROOF==='1'?observeReplyAssets(page,APP):null;
   page.on('pageerror',e=>pageErrors.push({person,message:e.message}));
   await page.addInitScript(()=>{let native;Object.defineProperty(window,'CCNativeTool',{configurable:true,get:()=>native,set:value=>{const mount=value.mount;value.mount=function(key,host,io){return mount.call(this,key,host,{...io,recordRuns:false});};native=value;}});});
  await page.addInitScript(({token,email})=>{const a={username:email,homeAccountId:'fixture-'+email};window.__fixtureScopes=[];window.msal={InteractionRequiredAuthError:class extends Error{},PublicClientApplication:class{async initialize(){}async handleRedirectPromise(){return null;}getActiveAccount(){return a;}getAllAccounts(){return[a];}setActiveAccount(){}async acquireTokenSilent({scopes}){window.__fixtureScopes.push({scopes:[...scopes],hub:!!window.CCHub28?.enabled()});return{accessToken:scopes.length===1&&scopes[0].startsWith('api://')?token:'fixture-personal-graph'};}async acquireTokenRedirect(){throw Error('No real consent in fixture harness');}}};},{token,email});
   await context.route('**/*',async route=>{
    const u=new URL(route.request().url());if(u.origin===origin||/^(?:blob|data):/.test(u.protocol))return route.continue();
    if(u.origin==='https://graph.microsoft.com'){
     if(/\/v1\.0\/(?:drives|sites)\b|\/v1\.0\/me\/drive\b/.test(u.pathname)){
      if(MODE==='on')graphShared.push({person,path:u.pathname});
      else{
       try{
        if(route.request().method()!=='GET')return route.fulfill({status:403,contentType:'application/json',body:'{"error":{"message":"Fixture off baseline is read only"}}'});
        const p=decodeURIComponent(u.pathname.slice('/v1.0'.length)),m=p.match(/^\/drives\/fixture-selected\/(?:root:\/(.*?)(?::\/(content|children)|:)?|items\/([^/]+)(?:\/(content|children))?)$/);
        if(m){const rel=m[1]||ids.get(m[3]),op=m[2]||m[4];if(!rel)throw Error('Unknown fixture item');const value=op==='content'?(await store.read(rel)).bytes:op==='children'?{value:await store.list(rel)}:await store.meta(rel);return route.fulfill({contentType:op==='content'&&!rel.endsWith('.json')?'text/plain':'application/json',body:Buffer.isBuffer(value)?value:JSON.stringify(value)});}
        if(p.startsWith('/sites/')){
         if(!p.includes('/lists/'))return route.fulfill({contentType:'application/json',body:JSON.stringify({id:p.includes('/personal/')?'fixture-management':'fixture-omni'})});
         const kind=p.includes('e2570a0f-edd4-449b-8e33-70c2a6c4c0fc')?'management-todos':p.includes('Archive')?'uniform-archive':'uniform-lines';
         const result=await app.handle(new Request(origin+'/v1/lists/'+kind,{headers:{authorization:'Bearer '+token}}));return route.fulfill({status:result.status,contentType:'application/json',body:JSON.stringify(result.jsonBody)});
        }
        return route.fulfill({status:404,contentType:'application/json',body:'{"error":{"message":"404 explicit own-drive fixture not present"}}'});
       }catch{return route.fulfill({status:404,contentType:'application/json',body:'{"error":{"message":"404 explicit fixture not present"}}'});}
      }
     }
     return route.fulfill({contentType:'application/json',body:JSON.stringify(u.pathname==='/v1.0/me'?{mail:email,displayName:'Explicit '+person+' fixture'}:{value:[]})});
    }
    return route.abort();
   });
   for(const width of [390,1440]){
    assetObserver?.reset();await page.setViewportSize({width,height:width===390?844:1000});await page.goto(origin+'/');await page.waitForFunction(mode=>window.CCProfiles?.profile&&(mode==='off'||window.CCHub28?.status.remoteAt>0),MODE,{timeout:45000});
    await page.evaluate(async()=>{await syncToolCatalog();await render();});
    const routes=await page.evaluate(()=>{paintNav();return [...document.querySelectorAll('#tabs [data-tab]')].flatMap(n=>subsOf(n.dataset.tab).filter(([s])=>CCProfiles.allowedTab(n.dataset.tab,s)).map(([s])=>[n.dataset.tab,s])).concat(CCProfiles.owner()?subsOf('admin').map(([s])=>['admin',s]):[]);});
    for(const [tab,sub] of routes){
     if(process.env.HUB28_ROUTES&&!process.env.HUB28_ROUTES.split(',').includes(tab+'/'+sub))continue;
     let timer;try{
      await Promise.race([page.evaluate(async({tab,sub})=>{cur.tab=tab;cur.sub[tab]=sub;await render();},{tab,sub}),new Promise((_,reject)=>timer=setTimeout(()=>reject(Error('fixture route deadline')),30000))]);
      await page.waitForTimeout(tab==='tools'||sub==='review'?800:150);
      const readiness=await settlePage(page);
      const state=await page.evaluate(()=>{const roots=[view,...[...view.querySelectorAll('*')].map(n=>n.shadowRoot).filter(Boolean)],texts=roots.map(r=>r===view?r.innerText:r.querySelector('.tool-body')?.innerText||[...r.children].filter(n=>!['STYLE','SCRIPT'].includes(n.tagName)).map(n=>n.innerText||'').join(' '));for(const frame of view.querySelectorAll('iframe'))try{texts.push(frame.contentDocument?.body?.innerText||'');}catch{}return{route:cur.tab+'/'+sub(),hub:!!window.CCHub28?.enabled(),content:texts.some(t=>t.trim()),errors:roots.reduce((n,r)=>n+r.querySelectorAll('.actionable-error24').length,0),couldNotRefresh:roots.some(r=>[...r.querySelectorAll('.err,.actionable-error24')].some(n=>/Could not refresh/i.test(n.innerText))),spinner:!!document.querySelector('#refresh.spin'),overflow:document.documentElement.scrollWidth>innerWidth+1,healthRegistered:typeof V.admin_health==='function',loading:roots.some(r=>!!r.querySelector('.loading')),lastTransportError:window.CCHub28?.status.lastError};});
      Object.assign(state,await page.evaluate(inspectSourceErrors),{readiness});state.loading=state.loading||readiness.loadingIndicators.length>0||readiness.pendingImages>0||readiness.unresolvedThumbnails>0;state.errors=state.errorCount;checks.push({person,width,...state});if(person==='owner'&&state.route==='command/email'&&process.env.HUB28_EMAIL_CARD_PROOF==='1')emailCards.push(await emailCardProof(page,width));
      if(process.env.HUB28_SCREEN_ALL==='1'||['command/today','command/admin','construction/review','admin/health'].includes(state.route)){const file=person+'-'+width+'-'+tab+'-'+sub+'.png';await page.screenshot({path:path.join(OUT,file)});screens.push(file);}
      if(state.errors||state.couldNotRefresh||state.loading||state.overflow)console.log(JSON.stringify({fixture:true,person,width,...state}));
     }catch(e){checks.push({person,width,route:tab+'/'+sub,error:e.message});}finally{clearTimeout(timer);}
    }
    if(assetObserver)replyBoot.push(await assetObserver.snapshot(width,person));
    if(process.env.HUB28_FIXTURE_TOUCH==='1'){
     try{
      await page.evaluate(async()=>{cur.tab='command';cur.sub.command='today';await render();window.__fixtureTrustedTaps=0;window.addEventListener('touchstart',e=>{if(e.isTrusted)window.__fixtureTrustedTaps++;},true);});
      if(person==='owner'){
       await page.locator('#boards-admin18').tap();await page.waitForFunction(()=>cur.tab==='admin');
       await page.locator('#sub [data-s="health"]').tap();await page.waitForFunction(()=>cur.tab==='admin'&&sub()==='health'&&!document.querySelector('#refresh.spin'));
      }else{
       await page.locator('#tabs [data-tab="service"]').tap();await page.waitForFunction(()=>cur.tab==='service');
       if(await page.evaluate(()=>typeof V.admin_health==='function'||CCProfiles.allowedTab('admin','health')))throw Error('Team Health route exposed');
      }
      const result=await page.evaluate(()=>({trusted:window.__fixtureTrustedTaps,overflow:document.documentElement.scrollWidth>innerWidth+1}));
      if(!result.trusted||result.overflow)throw Error('Touch trust/geometry failed');touches.push({person,width,status:'PASS',...result});
     }catch(e){touches.push({person,width,status:'FAIL',reason:e.message});}
    }
    scopes.push(...await page.evaluate(()=>window.__fixtureScopes));
   }
   await context.close();
  }
 }finally{await browser.close();await new Promise(r=>server.close(r));}
 const failures=checks.filter(x=>x.error||x.hub!==(MODE==='on')||!x.content||x.errors||x.couldNotRefresh||x.spinner||x.loading||x.readiness?.healthLines>1||x.overflow||x.person==='lucas'&&x.healthRegistered);
 const result={kind:'Fixture identities and local ephemeral test JWTs; local core with read-only published fixtures and memory overlay; NOT live Hub/real MSAL/Lucas/iPhone acceptance',at:new Date().toISOString(),automaticRunCapture:'explicitly disabled for read-only acceptance; normal product default unchanged; no run-save acceptance claimed',checks,failures,touches,replyBoot,emailCardProof:emailCards,pageErrors,graphShared,fileScopesWhileHubOn:scopes.filter(r=>r.hub&&r.scopes.some(s=>/^(Files|Sites)\./i.test(s))),hubCalls:calls.length,hubStatuses:calls,missingFixtures:[...missing].sort(),sourceOrigins:'Read-only existing published snapshots/static tool sources, frozen under local evidence; no raw/history cache',sourceHashes:Object.fromEntries(sourceStats),screens,productionWrites:0,fixtureMigration:'Explicit fake Lucas empty-store import in memory only; not a real migration'};
 await fsp.writeFile(path.join(OUT,'fixture-all-routes.json'),JSON.stringify(result,null,2));console.log(JSON.stringify({fixture:true,routes:checks.length,failures:failures.length,pageErrors:pageErrors.length,sharedGraph:graphShared.length,scopeLeaks:result.fileScopesWhileHubOn.length,evidence:OUT}));
 if(failures.length||pageErrors.length||graphShared.length||result.fileScopesWhileHubOn.length||touches.some(t=>t.status!=='PASS'))process.exitCode=1;
})().catch(e=>{console.error('Fixture harness: '+e.message);process.exitCode=1;});
