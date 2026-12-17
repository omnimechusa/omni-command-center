const {emailCardProof,replyPredictorPrelude,observeReplyAssets}=require('./reply-boot28.cjs');
const {inspectSourceErrors}=require('./browser-errors28.cjs');
// Real Hub JWT transport harness. Token input is stdin, a named pipe, or inherited
// environment only; tokens/response bodies never enter receipts, traces or disk.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),net=require('node:net');
const {spawnSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'..'),AUD='api://f6df4acf-9197-40db-a065-b3fe92ac7bb8';
async function tokenInput(){
 if(process.argv.includes('--azure-cli')){const result=spawnSync(process.env.ComSpec||'cmd.exe',['/d','/s','/c','az account get-access-token --subscription f84cdcfc-23df-4903-8720-565585fa7f8e --resource '+AUD+' --query accessToken --output tsv'],{encoding:'utf8',windowsHide:true,timeout:30000,stdio:['ignore','pipe','pipe']});if(result.status!==0||!result.stdout.trim())throw Error('Existing tcm tenant-only Azure CLI session did not provide a Hub token; no CC-consent conclusion.');return result.stdout.trim();}
 const inherited=process.env.OMNI_HUB_TOKEN;delete process.env.OMNI_HUB_TOKEN;if(inherited)return inherited.trim();
 const pipe=process.env.OMNI_HUB_TOKEN_PIPE;
 if(pipe){if(!/^\\\\\.\\pipe\\OmniHub28-[a-z0-9-]+$/i.test(pipe))throw Error('Expected a local OmniHub28 named pipe.');return new Promise((resolve,reject)=>{const s=net.connect(pipe),chunks=[];s.setTimeout(15000,()=>s.destroy(Error('Token pipe timed out.')));s.on('data',x=>{chunks.push(x);if(Buffer.concat(chunks).length>32768)s.destroy(Error('Token input too large.'));});s.on('end',()=>resolve(Buffer.concat(chunks).toString().trim()));s.on('error',reject);});}
 if(process.stdin.isTTY)throw Error('No in-memory Hub JWT input. Supply stdin, OMNI_HUB_TOKEN_PIPE, or inherited OMNI_HUB_TOKEN.');
 let raw='';for await(const chunk of process.stdin){raw+=chunk;if(raw.length>32768)throw Error('Token input too large.');}if(!raw.trim())throw Error('No Hub JWT supplied.');return raw.trim();
}
function claims(token){let c;try{c=JSON.parse(Buffer.from(token.split('.')[1],'base64url'));}catch{throw Error('Invalid Hub JWT input.');}if(c.aud!==AUD||c.tid!=='f84cdcfc-23df-4903-8720-565585fa7f8e'||!String(c.scp||'').split(' ').includes('access_as_user')||Number(c.exp)*1000<Date.now()+60000)throw Error('Hub JWT audience, tenant, scope or lifetime mismatch.');const email=String(c.preferred_username||c.upn||c.unique_name||'').toLowerCase();if(email!=='tcm@omnimechusa.com')throw Error('This owner harness requires the existing tcm Hub JWT.');return {email};}
async function main(){
 const jwt=await tokenInput(),identity=claims(jwt),base=process.env.HUB28_BASE||'https://omni-hub-f6df4a-staging.azurewebsites.net';
 if(!['https://omni-hub-f6df4a.azurewebsites.net','https://omni-hub-f6df4a-staging.azurewebsites.net'].includes(base))throw Error('Only the two configured Hub hosts are allowed.');
 const receipt={at:new Date().toISOString(),base,identity:identity.email,source:'real supplied Hub JWT; server verifies signature',probe:[],browser:null,writes:false};
 async function probe(p){const r=await fetch(base+p,{headers:{Authorization:'Bearer '+jwt},signal:AbortSignal.timeout(30000)});receipt.probe.push({route:p.split('?')[0],status:r.status,staging:r.headers.get('x-hub-staging')});if(!r.ok)throw Error('Hub '+p.split('?')[0]+' returned '+r.status);return r;}
 const me=await (await probe('/v1/me')).json();if(me.profile?.email!==identity.email)throw Error('Verified Hub profile mismatch.');
 receipt.profile={role:me.profile.role,hub:me.profile.hub,staging:me.capabilities?.staging,fileRulesPresent:!!me.capabilities?.fileWrites};
 for(const relative of process.env.HUB28_HEALTH_ONLY==='1'?[]:['boards/mgmt/todos.json','boards/uniform/lines.json','boards/uniform/archive.json']){
  const r=await probe('/v1/feeds/file?'+new URLSearchParams({path:'Open Construction Projects/Claude outputs/'+relative,op:'json'}));const value=await r.json();receipt.probe.at(-1).rows=Object.keys(value.docs||{}).length;
 }
 const initialHealth=await (await probe('/v1/health')).json();const healthId=process.env.HUB28_HEALTH_SOURCE;receipt.healthProof=healthId?initialHealth.sources?.find(r=>r.id===healthId)||null:null;if(healthId&&(!receipt.healthProof||receipt.healthProof.status!=='red'||!receipt.healthProof.lastGood))throw Error('Expected real red diagnostic Health source with retained lastGood.');const unauth=await fetch(base+'/v1/me',{signal:AbortSignal.timeout(30000)});receipt.noJwtStatus=unauth.status;if(unauth.status!==401)throw Error('Hub must reject the missing JWT.');
 if(process.env.HUB28_BROWSER!=='1')return receipt;
 const {chromium}=require('playwright'),localPolicy=process.env.HUB28_LOCAL_POLICY==='1',expected=process.env.HUB28_EXPECT_MODE||'off';if(!['on','off'].includes(expected))throw Error('HUB28_EXPECT_MODE must be on or off.');const liveMode=me.profile.hub===true||me.profile.hub==='on'?'on':'off';if(liveMode!==expected&&!localPolicy)throw Error('Live profile mode does not match the explicitly expected rollout mode.');
 // Same app sources; no cloud UI automation, persisted auth state, HAR, video or trace.
 const server=http.createServer(async(req,res)=>{try{const url=new URL(req.url,'http://localhost'),file=path.resolve(ROOT,'.'+url.pathname);if(file!==ROOT&&!file.startsWith(ROOT+path.sep))throw Error('outside app');const target=url.pathname==='/'?path.join(ROOT,'index.html'):file;res.setHeader('Content-Type',({'.js':'text/javascript','.html':'text/html','.css':'text/css','.json':'application/json'})[path.extname(target)]||'application/octet-stream');res.end(await fs.promises.readFile(target));}catch{res.writeHead(404).end();}});
 await new Promise(r=>server.listen(8765,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port,browser=await chromium.launch(),personalScopes=[],hubStatuses=[],graphShared=[];
 try{
  const context=await browser.newContext({serviceWorkers:'block',hasTouch:true}),page=await context.newPage(),pageErrors=[];
  page.on('pageerror',e=>pageErrors.push(String(e.message).slice(0,400)));
  await page.addInitScript(({jwt,email,aud})=>{
   const account={username:email,homeAccountId:'in-memory-real-hub-owner'};
   window.__hub28Scopes=[];
   window.msal={InteractionRequiredAuthError:class extends Error{},PublicClientApplication:class{
    async initialize(){}async handleRedirectPromise(){return null;}getActiveAccount(){return account;}getAllAccounts(){return [account];}setActiveAccount(){}
    async acquireTokenSilent({scopes}){const hub=!!window.CCHub28?.enabled();window.__hub28Scopes.push({scopes:[...scopes],hub,page:window.CCHubRoute28?.()||'bootstrap'});if(hub&&scopes.some(s=>/^(Files|Sites)\./i.test(s)))throw Error('Unexpected file/site Graph consent in Hub mode.');if(scopes.length===1&&scopes[0]===aud+'/access_as_user')return {accessToken:jwt};return {accessToken:'personal-graph-stub-no-live-graph-token'};}
    async acquireTokenRedirect(){throw Error('Real browser consent is not available in this transport harness.');}
   }};
  },{jwt,email:identity.email,aud:AUD});
  const library=path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents'),ids=new Map();
  function meta(relative,stat){const id='fixture-'+require('node:crypto').createHash('sha256').update(relative).digest('hex');ids.set(id,relative);return {id,name:path.posix.basename(relative),size:stat.size||0,eTag:'"local-readonly-'+Number(stat.mtimeMs||0)+'"',...(stat.isDirectory()?{folder:{}}:{file:{mimeType:relative.endsWith('.json')?'application/json':'text/plain'}})};}
  async function graphFixture(route,u){
   if(route.request().method()!=='GET')throw Error('Off-page legacy fixture blocked a mutation.');
   const p=decodeURIComponent(u.pathname).slice('/v1.0'.length),m=p.match(/^\/drives\/([^/]+)\/(root:\/(.*)|items\/([^/]+)(.*))$/);if(!m)return route.fulfill({contentType:'application/json',body:'{"value":[]}'});
   const tail=m[3]||'',op=(tail.match(/:\/(content|children)$/)||m[5]?.match(/^\/(content|children)$/))?.[1],relative=m[3]?tail.replace(/:(?:\/(content|children))?$/,''):ids.get(m[4]);
   if(!relative||relative.split('/').includes('..'))return route.fulfill({status:404,contentType:'application/json',body:'{"error":{"message":"Legacy fixture unavailable"}}'});
   const file=path.resolve(library,relative);if(!file.startsWith(library+path.sep))throw Error('Legacy fixture escapes selected library.');
   try{const stat=await fs.promises.stat(file);if(op==='content')return route.fulfill({contentType:relative.endsWith('.json')?'application/json':/\.png$/.test(relative)?'image/png':'text/plain',body:await fs.promises.readFile(file)});
    if(op==='children'){const entries=await fs.promises.readdir(file,{withFileTypes:true}),value=[];for(const e of entries){const rel=relative+'/'+e.name;value.push(meta(rel,{size:0,isDirectory:()=>e.isDirectory()}));}return route.fulfill({contentType:'application/json',body:JSON.stringify({value})});}
    return route.fulfill({contentType:'application/json',body:JSON.stringify(meta(relative,stat))});
   }catch{return route.fulfill({status:404,contentType:'application/json',body:'{"error":{"message":"Legacy fixture unavailable"}}'});}
  }
  page.on('response',r=>{const u=new URL(r.url());if(u.origin===base)hubStatuses.push({path:u.pathname,source:u.searchParams.get('path')||u.searchParams.get('itemId')||null,status:r.status()});});
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin===origin){
    if(u.pathname.endsWith('/lib/msal-browser.min.js'))return route.fulfill({contentType:'text/javascript',body:'/* in-memory Hub-token delivery; not real MSAL sign-in */'});
    if(u.pathname==='/app24.js'&&process.env.HUB28_EMAIL_CARD_PROOF==='1'){
     const prefix=replyPredictorPrelude;
     return route.fulfill({contentType:'text/javascript',body:prefix+'\n'+fs.readFileSync(path.join(ROOT,'app24.js'),'utf8')});
    }
    if(u.pathname==='/config.js'){const text=fs.readFileSync(path.join(ROOT,'config.js'),'utf8');return route.fulfill({contentType:'text/javascript',body:text+'\nObject.assign(OMNI_CONFIG.hub,'+JSON.stringify({baseUrl:base,bootstrap:true,deploymentVerified:true,teamChecksPassed:false})+');'});}
    return route.continue();
   }
   if(u.origin===base){
    if(u.pathname==='/v1/me'&&route.request().method()==='GET'&&localPolicy){const response=await route.fetch();if(!response.ok())return route.fulfill({response});const value=await response.json();value.profile.hub='on';console.log(JSON.stringify({harness:'local-profile-flag-only',identity:value.profile.email,hub:value.profile.hub}));return route.fulfill({status:response.status(),headers:Object.fromEntries(Object.entries(response.headers()).filter(([k])=>!['content-encoding','content-length','transfer-encoding'].includes(k.toLowerCase()))),body:JSON.stringify(value)});}
    if(!['GET','OPTIONS'].includes(route.request().method()))throw Error('This real-source UI harness is read-only; main owns actual write tests.');
    return route.continue();
   }
   if(u.hostname==='graph.microsoft.com'){
    const shared=/^\/v1\.0\/(drives|sites|me\/drive|users\/[^/]+\/drive)/.test(u.pathname);
    if(shared){const active=await page.evaluate(()=>({hub:CCHub28.enabled(),page:window.CCHubRoute28?.()}));graphShared.push({...active,path:u.pathname.split('/').slice(0,3).join('/')});if(active.hub)return route.abort();return graphFixture(route,u);}
    return route.fulfill({contentType:'application/json',body:JSON.stringify(u.pathname==='/v1.0/me'?{mail:identity.email,displayName:'Hub transport harness'}:{value:[]})});
   }
   return route.abort();
  });
  const checks=[],touches=[],emailCards=[],replyBoot=[];const assetObserver=process.env.HUB28_EMAIL_CARD_PROOF==='1'?observeReplyAssets(page,ROOT):null;
  for(const width of process.env.HUB28_ALL_ROUTES==='1'?[390,1440]:[1440]){
   assetObserver?.reset();await page.setViewportSize({width,height:width===390?844:1000});
   await page.goto(origin+'/');await page.waitForFunction(()=>window.CCProfiles?.profile&&window.CCHub28?.status.remoteAt>0,null,{timeout:60000});if(await page.evaluate(()=>CCHub28.enabled())!==(expected==='on'))throw Error('Frontend effective default mode differs: '+JSON.stringify(await page.evaluate(()=>({status:CCHub28.status,profileHub:CCProfiles.profile?.hub,verified:OMNI_CONFIG.hub.deploymentVerified}))));
   await page.evaluate(async()=>{await syncToolCatalog();await render();});
   await page.evaluate(()=>{window.__hub28SourceErrors=[];const prior=window.CCError24;window.CCError24=e=>{window.__hub28SourceErrors.push({message:String(e?.message||e).slice(0,500),status:e?.status,path:e?.requestPath,source:e?.sourceName});return prior(e);};});
   let routes=process.env.HUB28_ALL_ROUTES==='1'?await page.evaluate(()=>{paintNav();return [...document.querySelectorAll('#tabs [data-tab]')].flatMap(n=>subsOf(n.dataset.tab).filter(([s])=>CCProfiles.allowedTab(n.dataset.tab,s)).map(([s])=>[n.dataset.tab,s])).concat(subsOf('admin').map(([s])=>['admin',s]));}):[['command','today'],['command','admin'],['hr','uniforms'],['tools','loadcalc'],['construction','leadtime'],['service','reports']];
   if(process.env.HUB28_ROUTES)routes=routes.filter(r=>process.env.HUB28_ROUTES.split(',').includes(r.join('/')));
   for(const [tab,subtab] of routes){
    let timeout;try{
     await Promise.race([page.evaluate(async({tab,subtab})=>{window.__hub28SourceErrors=[];cur.tab=tab;cur.sub[tab]=subtab;await render();},{tab,subtab}),new Promise((_,reject)=>timeout=setTimeout(()=>reject(Error('Route render exceeded 45 seconds')),45000))]);
     await page.waitForTimeout(tab==='tools'||subtab==='review'?800:150);
     const state=await page.evaluate(()=>{const roots=[view,...[...view.querySelectorAll('*')].map(n=>n.shadowRoot).filter(Boolean)],texts=roots.map(r=>r===view?view.innerText:r.querySelector('.tool-body')?.innerText||[...r.children].filter(n=>!['STYLE','SCRIPT'].includes(n.tagName)).map(n=>n.innerText||'').join(' '));for(const frame of view.querySelectorAll('iframe'))try{texts.push(frame.contentDocument?.body?.innerText||'');}catch{}return {route:cur.tab+'/'+sub(),hub:CCHub28.enabled(),content:texts.some(t=>t.trim().length>0),shadowHosts:roots.length-1,errors:roots.reduce((n,r)=>n+r.querySelectorAll('.actionable-error24').length,0),couldNotRefresh:roots.some(r=>[...r.querySelectorAll('.err,.actionable-error24')].some(n=>/Could not refresh/i.test(n.innerText))),overflow:document.documentElement.scrollWidth>innerWidth+1,loading:roots.some(r=>!!r.querySelector('.loading')),spinner:!!document.querySelector('#refresh.spin'),sourceErrors:window.__hub28SourceErrors};});Object.assign(state,await page.evaluate(inspectSourceErrors));state.errors=state.errorCount;checks.push({width,...state});
     console.log(JSON.stringify({width,route:state.route,errors:state.errors,loading:state.loading,couldNotRefresh:state.couldNotRefresh,sourceErrors:state.sourceErrors}));
     if(state.route==='command/email'&&process.env.HUB28_EMAIL_CARD_PROOF==='1'){try{emailCards.push(await emailCardProof(page,width));}catch(e){emailCards.push({width,status:'FAIL',reason:e.message});}}
     if(state.route==='admin/health'&&healthId){const target=receipt.healthProof.path||receipt.healthProof.id;const row=page.locator('#view tbody tr').filter({hasText:target}).first();await row.scrollIntoViewIfNeeded();const cells=await row.locator('td').allTextContents();if(cells[1]!=='red'||!cells.includes(receipt.healthProof.lastGood))throw Error('Native Health did not render actual red/lastGood diagnostic row.');state.healthDiagnostic={sourceId:healthId,status:cells[1],lastGood:receipt.healthProof.lastGood,native:true};if(process.env.CC_EVIDENCE28)await row.screenshot({path:path.join(process.env.CC_EVIDENCE28,'hub28-health-red-row-'+width+'.png')});}
     if(state.route==='admin/health'&&process.env.HUB28_OBSERVER_PROOF==='1'){
      state.observerProof=[];
      const selected=initialHealth.sources.filter(r=>['awaiting-observation','running-unverified'].includes(r.status)||/observer|archive|coo/i.test(JSON.stringify({id:r.id,writer:r.writer,task:r.sourceTask})));
      for(const source of selected){
       const target=source.path||source.id,row=page.locator('#view tbody tr').filter({hasText:target}).first();
       if(!await row.count())throw Error('Registered observer/task Health row missing: '+source.id);
       await row.evaluate(n=>n.scrollIntoView({block:'center'}));const cells=await row.locator('td').allTextContents();
       state.observerProof.push({sourceId:source.id,apiStatusAtBootstrap:source.status,renderedStatus:cells[1],lastRun:cells[2],writerLastGood:cells[3],lastGood:cells[4],observation:source.observation||null});
       if(process.env.CC_EVIDENCE28)await row.screenshot({path:path.join(process.env.CC_EVIDENCE28,'hub28-observer-'+width+'-'+source.id.replace(/[^a-z0-9_-]/gi,'_').slice(0,110)+'.png')});
      }
      state.renderedStatusCounts=await page.locator('#view tbody tr').evaluateAll(rows=>rows.reduce((out,r)=>{const status=r.cells[1]?.textContent||'';out[status]=(out[status]||0)+1;return out;},{}));
     }
     Object.assign(checks.at(-1),state);
     if(process.env.CC_EVIDENCE28&&['command/today','command/email','construction/field','construction/week','hr/uniforms','admin/health','construction/review'].includes(state.route))await page.screenshot({path:path.join(process.env.CC_EVIDENCE28,'hub28-real-'+width+'-'+tab+'-'+subtab+'.png'),fullPage:false});
    }catch(e){checks.push({width,route:tab+'/'+subtab,content:false,error:e.message});console.log(JSON.stringify({width,route:tab+'/'+subtab,error:e.message}));}finally{clearTimeout(timeout);}
   }
   if(assetObserver)replyBoot.push(await assetObserver.snapshot(width,identity.email));
   if(process.env.HUB28_TOUCH==='1'){
    const exercise=async(name,fn)=>{if(process.env.HUB28_HEALTH_ONLY==='1'&&!['gear-health','health-retry'].includes(name))return;try{touches.push({width,name,status:'PASS',...await fn()});}catch(e){touches.push({width,name,status:'FAIL',reason:e.message});console.log(JSON.stringify({width,touch:name,error:e.message}));}finally{await page.evaluate(()=>{document.getElementById('sheet').hidden=true;if(window.CCLightbox?.close)window.CCLightbox.close();else{const b=document.getElementById('cc-lightbox');if(b)b.hidden=true;}}).catch(()=>{});}};
    async function tap(locator){await locator.evaluate(n=>{for(let p=n.parentElement;p;p=p.parentElement)if(p.tagName==='DETAILS')p.open=true;n.scrollIntoView({block:'center',inline:'center'});window.__hub28TapCleanup?.();const proof={touch:0,click:0,trusted:true};window.__hub28Tap=proof;const selector=n.id?'#'+CSS.escape(n.id):n.dataset.s?'#sub [data-s=\"'+CSS.escape(n.dataset.s)+'\"]':n.dataset.path?'[data-x=\"'+CSS.escape(n.dataset.x)+'\"][data-path=\"'+CSS.escape(n.dataset.path)+'\"]':'[data-x=\"'+CSS.escape(n.dataset.x)+'\"][data-id=\"'+CSS.escape(n.dataset.id||'')+'\"]';const targetSelector=n.id||n.dataset.s||n.dataset.path||n.hasAttribute('data-id')?selector:'[data-x=\"'+CSS.escape(n.dataset.x)+'\"]';const listeners=[];for(const type of ['touchstart','click']){const listener=e=>{if(e.target?.closest?.(targetSelector)){proof[type==='click'?'click':'touch']++;proof.trusted&&=e.isTrusted;}};window.addEventListener(type,listener,true);listeners.push([type,listener]);}window.__hub28TapCleanup=()=>listeners.forEach(([type,listener])=>window.removeEventListener(type,listener,true));});await page.waitForTimeout(100);const uncovered=await locator.evaluate(n=>{const r=n.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return n===hit||n.contains(hit);});if(!uncovered)throw Error('Tap target overlaps another element.');await locator.tap({timeout:10000});const proof=await page.evaluate(()=>{window.__hub28TapCleanup?.();return window.__hub28Tap;});if(proof.touch!==1||!proof.trusted)throw Error('Expected one trusted touch: '+JSON.stringify(proof));return proof;}
    async function show(tab,key){await page.evaluate(async({tab,key})=>{cur.tab=tab;cur.sub[tab]=key;await render();},{tab,key});}
    async function swipe(x,y,dx,dy){const c=await context.newCDPSession(page);await c.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});for(let i=1;i<=8;i++){await c.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+dx*i/8,y:y+dy*i/8}]});await page.waitForTimeout(25);}await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await c.detach();await page.waitForTimeout(150);}
    await exercise('gear-health',async()=>{await show('command','today');const proof=await tap(page.locator('#boards-admin18'));await page.waitForFunction(()=>cur.tab==='admin');await tap(page.locator('#sub [data-s="health"]'));await page.waitForFunction(()=>cur.tab==='admin'&&sub()==='health'&&!document.querySelector('#refresh.spin'));const rows=await page.locator('#view tbody tr').count();if(!rows)throw Error('Health did not show its source rows.');return {proof,rows};});
    await exercise('health-retry',async()=>{await show('admin','health');const refreshed=page.waitForResponse(r=>r.url()===base+'/v1/health'&&r.request().method()==='GET',{timeout:30000});const proof=await tap(page.locator('#view [data-x="hubHealth28"]'));const response=await refreshed;if(!response.ok())throw Error('Health Retry HTTP '+response.status());await page.waitForFunction(()=>!document.querySelector('#refresh.spin'));return {proof,httpStatus:response.status(),rows:await page.locator('#view tbody tr').count()};});
    await exercise('dispatch-details',async()=>{await show('construction','week');const visit=page.locator('#view [data-x="visit27"]').first();if(!await visit.count())return {status:'BLOCKED',reason:'No published visit button is available.'};const proof=await tap(visit);await page.waitForFunction(()=>!document.getElementById('sheet').hidden);const sheetInside=await page.locator('#sheetbody').evaluate(n=>{const r=n.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1;});if(!sheetInside)throw Error('Dispatch detail sheet extends outside the viewport.');return {proof,sheetInside};});
    await exercise('actual-photo-viewer-swipe-close',async()=>{await show('construction','field');const photo=page.locator('#view [data-x="fieldPhoto1204"]').first();if(!await photo.count())return {status:'BLOCKED',reason:'Published Field Report has no photo button.'};const proof=await tap(photo);await page.waitForFunction(()=>document.querySelector('#cc-lightbox:not([hidden]) img')?.naturalWidth>0,null,{timeout:25000});const loaded=await page.locator('#cc-lightbox img').evaluate(n=>({width:n.naturalWidth,height:n.naturalHeight})),before=await page.locator('.cc-lb-count').innerText();if(process.env.CC_EVIDENCE28)await page.screenshot({path:path.join(process.env.CC_EVIDENCE28,'hub28-photo-open-'+width+'.png')});await page.evaluate(()=>{window.__hub28OriginalRender=render;window.__hub28OverlayRenders=0;render=async function(...a){window.__hub28OverlayRenders++;return window.__hub28OriginalRender(...a);};});try{await swipe(Math.min(width-60,290),400,-150,0);await page.waitForFunction(()=>document.querySelector('#cc-lightbox:not([hidden]) img')?.naturalWidth>0&&!/Loading photo/.test(document.querySelector('.cc-lb-count')?.textContent||''),null,{timeout:25000});const nextDecoded=await page.locator('#cc-lightbox img').evaluate(n=>({width:n.naturalWidth,height:n.naturalHeight}));const after=await page.locator('.cc-lb-count').innerText();await swipe(Math.min(width/2,190),300,0,160);const hidden=await page.locator('#cc-lightbox').isHidden(),renders=await page.evaluate(()=>window.__hub28OverlayRenders);if(!hidden||renders)throw Error('Photo close swipe refreshed the board or left the viewer open.');if(process.env.CC_EVIDENCE28)await page.screenshot({path:path.join(process.env.CC_EVIDENCE28,'hub28-photo-after-swipe-'+width+'.png')});return {proof,loaded,nextDecoded,before,after,closed:hidden,overlayRefreshes:renders};}finally{await page.evaluate(()=>render=window.__hub28OriginalRender);}});
   }
   personalScopes.push(...await page.evaluate(()=>window.__hub28Scopes));
  }
  receipt.browser={replyBoot,checks,touches,emailCardProof:emailCards,pageErrors,graphShared,hubStatuses,scopeAudit:personalScopes,expectedMode:expected,localRolloutFlagOverride:localPolicy,personalGraph:'empty fixtures; no live personal token',msal:'in-memory delivery of supplied JWT; not live CC sign-in',cors:'real browser requests from http://127.0.0.1:8765; no Hub forwarding',legacyGraph:'read-only local selected-file fixtures ONLY while page Hub off; no live delegated Graph token'};
  if(emailCards.some(x=>x.status==='FAIL')||touches.some(x=>x.status==='FAIL')||graphShared.some(x=>x.hub)||pageErrors.length||checks.some(x=>!x.content||x.loading||x.spinner||x.overflow||x.couldNotRefresh||expected==='on'&&(!x.hub||x.errors)))throw Object.assign(Error('Hub browser checks failed.'),{receipt});
 }finally{await browser.close();await new Promise(r=>server.close(r));}
 return receipt;
}
main().then(receipt=>{if(process.env.CC_EVIDENCE28){const p=path.resolve(process.env.CC_EVIDENCE28);fs.mkdirSync(p,{recursive:true});fs.writeFileSync(path.join(p,'hub28-live-sanitized.json'),JSON.stringify(receipt,null,2));}console.log(JSON.stringify({at:receipt.at,base:receipt.base,profile:receipt.profile,probe:receipt.probe,noJwtStatus:receipt.noJwtStatus,browser:receipt.browser?{expectedMode:receipt.browser.expectedMode,checks:receipt.browser.checks,touches:receipt.browser.touches,pageErrors:receipt.browser.pageErrors.length,hubRequests:receipt.browser.hubStatuses.length,sharedGraphOnHubPages:receipt.browser.graphShared.filter(x=>x.hub).length,cors:receipt.browser.cors,msal:receipt.browser.msal}:null,writes:receipt.writes}));}).catch(e=>{if(e.receipt&&process.env.CC_EVIDENCE28)fs.writeFileSync(path.join(process.env.CC_EVIDENCE28,'hub28-live-sanitized.json'),JSON.stringify(e.receipt,null,2));console.error(JSON.stringify({status:'NOT VERIFIED',reason:e.message,routes:e.receipt?.browser?.checks?.length,failures:e.receipt?.browser?.checks?.filter(x=>x.errors||x.loading||x.error)}));process.exitCode=1;});
