// Browser executes the actual native host against explicit FAKE tool HTML and local Hub memory.
// No real source content, production endpoints, credentials or job/task changes.
const assert=require('node:assert/strict'),http=require('node:http'),path=require('node:path'),fs=require('node:fs/promises');
const {chromium}=require('playwright');
(async()=>{
 const {runFixture,seats,fallbackSeat,nativeTools,ROOT}=await import('./native-run-fixture28.mjs');
 const server=http.createServer((_req,res)=>{res.setHeader('content-type','text/html; charset=utf-8');res.end('<main><div id="host"></div></main>');});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;const proof=[];
 try{
  browser=await chromium.launch();
  for(const seat of [...seats,fallbackSeat].filter(s=>!process.env.NATIVE_RUN_SEAT28||(s.fallback?'fallback':s.id)===process.env.NATIVE_RUN_SEAT28))for(const tool of nativeTools){
   const canonical=tool==='electrical'?'elec':tool;
   const f=runFixture(seat,{bomSource:true,tool}),page=await browser.newPage(),errors=[],writes=[];await f.prepareFakeMigration();const originalSource=Buffer.from(f.sourceBytes);
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:'+server.address().port)?route.continue():route.abort());
   await page.exposeFunction('__readRun28',async p=>{
    if(p==='boards/cc/tools/'+canonical+'/index.html.txt')return '<!doctype html><html><body><label>FAKE café Δ 🧰<input id="FAKE_INPUT" name="length" value="café Δ 🧰"></label><select id="FAKE_SELECT" name="unit"><option>Δ</option></select><textarea id="FAKE_TEXT" name="note">FAKE 🧰</textarea><p id="result">FAKE tool result Δ 🧰</p></body></html>';
    return f.read(p);
   });
   await page.exposeFunction('__hubRequest28',async(url,options)=>{const u=new URL(url);const result=await f.request(u.pathname+u.search,options.body?JSON.parse(options.body):undefined);if(u.pathname==='/v1/actions/file')writes.push({path:JSON.parse(options.body).path,status:result.status});return {status:result.status,headers:result.headers,body:result.jsonBody?JSON.stringify(result.jsonBody):typeof result.body==='string'?result.body:Buffer.from(result.body||'').toString('utf8')};});
   await page.goto('http://127.0.0.1:'+server.address().port);
   for(const script of ['lib/teams21.js','lib/profiles18.js','lib/tool-shell21.js','lib/native-tools.js','lib/hub28.js'])await page.addScriptTag({path:path.resolve(script)});
   await page.evaluate(async({seat,ROOT,tool,canonical})=>{
    window.runErrors28=[];CCProfiles.set(seat.fallback?{email:seat.email,role:'construction',boardOf:seat.email,mailbox:'self',...CCTeams21.rolePreset('construction')}:CCTeams21.forIdentity(seat.email),seat.email);
    window.OMNI_CONFIG={paths:{boards:ROOT+'/boards'},hub:{mode:'on',deploymentVerified:true,teamChecksPassed:true,baseUrl:location.origin,scope:'api://FAKE/access_as_user'}};
    window.fetch=async(url,options={})=>{const r=await window.__hubRequest28(String(url),{method:options.method||'GET',body:options.body});return new Response(r.body,{status:r.status,headers:r.headers});};
    await CCHub28.initialize({account:()=>({username:seat.email}),pca:()=>({acquireTokenSilent:async()=>({accessToken:'FAKE-no-credential'})}),storage:{getItem:()=>null,setItem:()=>{}},redirectUri:()=>location.href});
    await CCNativeTool.mount(tool,document.getElementById('host'),{user:seat.email,...(seat.id==='owner'?{}:{userRoot:seat.id}),read:p=>p==='boards/cc/tools/'+canonical+'/index.html.txt'?window.__readRun28(p):CCHub28.file(ROOT+'/'+p,'text'),write:(p,value)=>CCHub28.put(ROOT+'/'+p,value),error:e=>window.runErrors28.push(e.message)});
   },{seat,ROOT,tool,canonical});
   await page.waitForFunction(()=>window.runErrors28.length||document.getElementById('host').shadowRoot.querySelector('input'),null,{timeout:10000});
   // Keep product automatic capture enabled. Wait for the real record->load->save chain.
   for(let attempt=0;attempt<50&&!writes.length;attempt++)await page.waitForTimeout(100);
   assert(writes.length>0,seat.id+' automatic capture must actually save; '+JSON.stringify(await page.evaluate(()=>window.runErrors28)));assert(writes.every(x=>x.status===200));
   assert.deepEqual(await page.evaluate(()=>window.runErrors28),[]);
   const saved=await f.store.json(f.path),rows=Object.values(saved.docs).filter(r=>r.source==='native-host');assert.equal(rows.length,1);
   assert.equal(rows[0].user,seat.email);assert(Array.isArray(rows[0].inputs));assert(rows[0].outputs.includes('Δ 🧰'));
   for(const [id,row]of Object.entries(f.seed.docs))assert.deepEqual(saved.docs[id],row);
   assert.equal(saved.seededFrom,f.seed.seededFrom);
   const reloaded=await page.evaluate(async p=>JSON.parse(await CCHub28.file(p,'text')),f.path);assert.deepEqual(reloaded,saved);assert.equal(f.graph.puts,0);
   assert.deepEqual(f.sourceBytes,originalSource);assert.equal(f.sourceBytes.subarray(0,3).toString('hex'),'efbbbf');
   const refused=await page.evaluate(async({p,doc})=>{doc.docs.FAKE_BAD={source:'native-host',inputs:'wrong',outputs:'FAKE',user:'fixture@example.invalid',time:'2026-01-01T00:00:00Z'};try{await CCHub28.put(p,JSON.stringify(doc));return false;}catch(e){return e.status===400;}},{p:f.path,doc:structuredClone(saved)});
   assert.equal(refused,true);assert.deepEqual(await f.store.json(f.path),saved);
   const deniedPaths=[ROOT+'/boards/cc/tools/'+canonical+'/runs.json',...(seat.id==='owner'?[]:[ROOT+'/boards/'+(seat.id==='lucas'?'josh':'lucas')+'/tools/'+canonical+'/runs.json'])];
   for(const denied of deniedPaths){assert.equal((await f.coreSave(denied,saved)).status,403);const clientDenied=await page.evaluate(async({p,doc})=>{try{await CCHub28.put(p,JSON.stringify(doc));return false;}catch{return true;}},{p:denied,doc:saved});assert.equal(clientDenied,true);}
   assert.deepEqual(errors,[]);proof.push({seat:seat.fallback?'FAKE fallback profile':seat.id,tool,status:'PASS',automaticCaptureEnabled:true,actualNativeHost:true,actualHubBrowserBridge:true,actualCoreHandler:true,toolBody:'explicitly FAKE',migrationReceipt:'explicitly FAKE completed local fixture',saveReload:true,calculatorRowsRetained:true,unicodeRetained:true,bomSourceReadableAndOriginalBytesRetained:true,malformedBrowserWriteRefusedLastGoodRetained:true,productionWrites:0});await page.close();if(tool==='permits')console.log('PASS 13 native tools/aliases: '+(seat.fallback?'FAKE fallback profile':seat.id));
  }
  if(process.env.CC_EVIDENCE28){await fs.mkdir(process.env.CC_EVIDENCE28,{recursive:true});await fs.writeFile(path.join(process.env.CC_EVIDENCE28,'native-run-save28.json'),JSON.stringify({proof,productionWrites:0,externalNetwork:false},null,2));}
  console.log('PASS '+proof.length+' actual native auto-capture -> local Hub save/reload cases; 13 names/aliases; foreign/CC denied; FAKE bodies only.');
 }finally{await browser?.close();await new Promise(r=>server.close(r));}
})().catch(e=>{console.error(e);process.exitCode=1;});
