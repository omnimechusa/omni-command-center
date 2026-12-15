process.env.CC_LIVE_SYNC='1';process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-23';
const assert=require('node:assert/strict'),fs=require('node:fs/promises'),path=require('node:path'),{chromium}=require('playwright'),h=require('./parity-local.cjs');
(async()=>{
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+h.server.address().port,b=await chromium.launch();
 try{for(const width of [390,1440]){
  const p=await b.newPage({viewport:{width,height:900}}),errors=[];p.on('pageerror',e=>{errors.push(e.message);console.error('PAGE ERROR',e.stack)});await p.exposeFunction('__localIO',r=>h.io('account23-'+width,r));await p.addInitScript(h.bootstrap);await p.addInitScript(()=>window.__parityAutoExpand18=false);await p.goto(origin+'/app/?demo');await p.waitForFunction(()=>window.CCStorage23&&document.querySelector('#tabs [data-tab=ideas]'));
  await p.evaluate(()=>{
   DEMO=false;window.__interactive23=[];window.__next23='tcm@omnimechusa.com';window.__clears23=0;
   pca={acquireTokenSilent:async()=>({accessToken:'adapter-token'}),loginRedirect:async request=>{window.__interactive23.push(request);account={username:window.__next23};CCProfiles.set(null,account.username);profileLoadFailure22=null;await render();},clearCache:async()=>{window.__clears23++;},logoutRedirect:async request=>{window.__logoutAccount23=request.account.username;request.onRedirectNavigate(null);}};
   account={username:'omuser03@omnimechusa.com'};CCProfiles.set(null,account.username);profileLoadFailure22=null;
  });
  await p.evaluate(()=>render());assert.match(await p.locator('#view').innerText(),/This account \(omuser03@omnimechusa.com\) isn’t set up/);assert.equal(await p.locator('.profile-error22').count(),0);await p.screenshot({path:path.resolve('docs/evidence-23/v56-'+width+'-admin-not-setup.png')});
  await p.locator('#switch-not-setup23').click();await p.waitForFunction(()=>CCProfiles.email==='tcm@omnimechusa.com'&&!document.body.classList.contains('account-blocked23'));assert.equal(await p.evaluate(()=>window.__interactive23[0].prompt),'select_account');
  await p.locator('#account-chip23').click();assert(await p.locator('#switch-account23').isVisible());assert(await p.locator('#sign-out23').isVisible());await p.locator('#sign-out23').click();await p.waitForFunction(()=>document.querySelector('#signin'));assert.equal(await p.evaluate(()=>window.__logoutAccount23),'tcm@omnimechusa.com');assert.equal(await p.evaluate(()=>window.__clears23),1);
  await p.evaluate(()=>window.__next23='engineering@omnimechusa.com');await p.locator('#signin').click();await p.waitForFunction(()=>CCProfiles.email==='engineering@omnimechusa.com');assert((await p.evaluate(()=>window.__interactive23)).every(r=>r.prompt==='select_account'));
  await p.evaluate(()=>{
   const original=window.fetch;window.__denySnapshot23=false;window.__denyRegistry23=false;
   window.fetch=async(input,opt)=>{const url=String(typeof input==='string'?input:input.url);if(/\/users\//.test(url)||window.__denySnapshot23&&url.includes('assistant/todo-snapshot')||window.__denyRegistry23&&url.includes('infrastructure/feeds23'))return new Response(JSON.stringify({error:{message:'Controlled access denied'}}),{status:window.__denyRegistry23&&url.includes('infrastructure/feeds23')?404:403,headers:{'Content-Type':'application/json'}});return original(input,opt);};Object.keys(mem).forEach(k=>delete mem[k]);
  });
  for(const [tab,key] of [['command','today'],['command','email'],['hr','uniforms'],['ideas','parking']]){
   await p.evaluate(async({tab,key})=>{cur.tab=tab;cur.sub[tab]=key;await render()},{tab,key});
   assert.equal(await p.locator('.profile-error22').count(),0,tab+'/'+key);assert(await p.locator('#tabs').isVisible());
   if(key==='email'){assert(await p.locator('.mailbox-grant22').count()>0);assert.match(await p.locator('#view').innerText(),/Email: access denied \(403\).*\/users\//s);}
   if(key==='uniforms'||tab==='ideas')assert.equal(await p.locator('#view .mailbox-grant22').count(),0);
   assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false,tab+'/'+key+' overflow');
   await p.screenshot({path:path.resolve('docs/evidence-23/v56-'+width+'-backup-'+key+'.png')});
  }
  await p.evaluate(async()=>{window.__denySnapshot23=true;window.__denyRegistry23=true;Object.keys(mem).forEach(k=>delete mem[k]);cur.tab='command';cur.sub.command='todo';await render();});assert.match(await p.locator('#view').innerText(),/To Do snapshot: access denied \(403\)/);assert.equal(await p.locator('.profile-error22').count(),0);
  await p.evaluate(async()=>{cur.sub.command='feeds';await render();});const text=await p.locator('#view').innerText();assert(text.includes('Failed requests this session')&&text.includes('engineering@omnimechusa.com')&&text.includes('404'));assert.equal(await p.locator('.profile-error22').count(),0);assert.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS account/source browser: admin rejection -> chooser -> tcm -> account logout -> engineering, header menu at 390/1440, source-only mailbox/calendar/snapshot/registry failures with request log, no recovery/overflow');
 }finally{await b.close();h.server.close();}
})().catch(e=>{console.error(e);h.server.close();process.exitCode=1;});
