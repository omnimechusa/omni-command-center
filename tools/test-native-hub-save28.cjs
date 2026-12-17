// Real native host + existing published tool sources + actual local Hub core.
// Identities, initial runs and persistence are synthetic; no external requests/writes.
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),crypto=require('node:crypto'),{pathToFileURL}=require('node:url'),{chromium}=require('playwright');
(async()=>{
 const root=process.cwd(),out=process.env.CC_EVIDENCE28||'C:/OmniAgent/local/frontend/_test/native-host-core28',imp=f=>import(pathToFileURL(path.join(root,'hub/src',f)).href);
 const [{Actions},{MemoryPersistence,FileStore},{HubError},{BOARDS},{PEOPLE}]=await Promise.all(['actions.js','store.js','errors.js','config.js','profiles.js'].map(imp));
 await fs.mkdir(out,{recursive:true});const server=http.createServer((_q,r)=>{r.setHeader('Content-Type','text/html');r.end('<main><div id="host"></div></main>');});await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch(),results=[];
 const owner={email:'tcm@omnimechusa.com',role:'owner',finance:true},profiles=[owner,...Object.entries(PEOPLE).map(([dataRoot,p])=>({...p,dataRoot})),{email:'new.person+board@omnimechusa.com',role:'service',dataRoot:'people/new.person+board@omnimechusa.com'}];
 try{for(const profile of profiles){
  const persistence=new MemoryPersistence(),graph={read:async()=>{throw new HubError(404,'missing','Synthetic baseline missing');},put:async()=>{throw Error('Production writes forbidden');}},store=new FileStore({graph,persistence,staging:true}),actions=new Actions({store,persistence}),writes=[],errors=[];
  const page=await browser.newPage();await page.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());page.on('pageerror',e=>errors.push(e.message));
  const own=profile===owner?null:profile.dataRoot,base=BOARDS+(own?'/'+own+'/tools':''),pricing={type:'fixture',total:1,inputs:'synthetic pricing baseline',by:profile.email,ts:1},initial={docs:{legacy:pricing},seededFrom:'synthetic baseline',updatedAt:'2026-12-17T00:00:00.000Z'};
  await store.write(base+'/pipe/runs.json',Buffer.from(JSON.stringify(initial)),null);
  await page.exposeFunction('__nativeRead28',async relative=>{
   const full='Open Construction Projects/Claude outputs/'+relative;
   try{return (await store.read(full)).bytes.toString('utf8');}catch(e){if(e.status!==404)throw e;}
   if(/\/runs\.json$/.test(relative))return '{"docs":{}}';
   if(own&&relative.startsWith('boards/'+own+'/'))throw Error('404 synthetic own file absent');
   for(const source of [path.join(root,'shared21'),path.join(process.env.USERPROFILE,'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs')])try{return await fs.readFile(path.join(source,relative),'utf8');}catch(e){if(e.code!=='ENOENT')throw e;}
   throw Error('404 published tool source unavailable');
  });
  await page.exposeFunction('__nativeWrite28',async(relative,content)=>{
   const full='Open Construction Projects/Claude outputs/'+relative;let version;try{version=(await store.read(full)).meta.eTag;}catch(e){if(e.status!==404)throw e;}
   const result=await actions.perform(profile,'file',{path:full,content,ifMatch:version,operationId:crypto.randomUUID()});const reload=await store.json(full);assert.deepEqual(reload.docs,JSON.parse(content).docs);writes.push({path:full,ok:result.ok,nativeRows:Object.values(reload.docs||{}).filter(x=>x.source==='native-host').length});
  });
  await page.exposeFunction('__nativeError28',message=>errors.push(message));await page.goto('http://127.0.0.1:'+server.address().port);for(const script of ['lib/tool-shell21.js','lib/incentives21.js','lib/native-tools.js'])await page.addScriptTag({path:path.join(root,script)});
  // heatwise/codes have preserved legacy endpoints but no current native HTML;
  // electrical is an actual host alias to elec. Matrix test covers all13 names.
  for(const key of profile===owner?['pipe','plumb','duct','elec','electrical','hpwh','credits','rebates','loadcalc','qr','permits']:['pipe']){
   const prior=writes.length;await page.evaluate(async({key,own,email})=>{document.querySelector('#host').remove();const host=document.createElement('div');host.id='host';document.querySelector('main').append(host);await CCNativeTool.mount(key,host,{read:__nativeRead28,write:__nativeWrite28,user:email,userRoot:own,error:e=>__nativeError28(String(e.message||e))});},{key,own,email:profile.email});
   await page.waitForFunction(()=>!!document.querySelector('#host').shadowRoot?.querySelector('.tool-body')?.innerText?.trim());
   const deadline=Date.now()+(key==='electrical'?1500:8000);while(writes.length===prior&&!errors.length&&Date.now()<deadline)await page.waitForTimeout(100);
   assert.equal(errors.length,0,JSON.stringify({actor:own||'owner',key,errors}));if(key==='electrical')assert(Object.values((await store.json(base+'/elec/runs.json')).docs).some(r=>r.source==='native-host'),'Alias must retain/dedupe existing elec capture');else assert(writes.length>prior,'Automatic native capture did not save: '+key);
   if(key==='pipe'){const before=writes.length;await page.evaluate(()=>{const shadow=document.querySelector('#host').shadowRoot,control=shadow.querySelector('input:not([type=hidden])');if(control){control.value='2';control.dispatchEvent(new Event('input',{bubbles:true}));}else throw Error('Pipe source has no actual input');});const limit=Date.now()+8000;while(writes.length===before&&!errors.length&&Date.now()<limit)await page.waitForTimeout(100);assert(writes.length>before,'Input change did not persist');assert.deepEqual((await store.json(base+'/pipe/runs.json')).docs.legacy,pricing);}
   results.push({actor:own||'owner',key,automaticCaptureAndReload:true,inputChangeAndLegacyPricingPreserved:key==='pipe',aliasDeduplicated:key==='electrical',writePaths:[...new Set(writes.slice(prior).map(x=>x.path))]});
  }
  assert.equal(errors.length,0);await page.close();
 }}finally{await browser.close();await new Promise(r=>server.close(r));}
 const proof={at:new Date().toISOString(),kind:'Actual native host, actual published HTML, actual Actions/FileStore memory overlay; no Azure/live save',automaticCaptureDisabled:false,results,externalRequestsAllowed:false,productionWrites:false};await fs.writeFile(path.join(out,'proof.json'),JSON.stringify(proof,null,2));console.log(JSON.stringify({mounts:results.length,pipeInputRoundTrips:results.filter(x=>x.key==='pipe').length,status:'PASS',evidence:out}));
})().catch(e=>{console.error(e);process.exitCode=1;});
