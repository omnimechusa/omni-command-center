// Read-only current synced-file / delegated mailbox audit. Private evidence only.
process.env.CC_LIVE_SYNC='1';
process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-22';
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const {chromium}=require('playwright'),h=require('./parity-local.cjs');
const roots={v49:process.env.CC_V49_ROOT||'C:/AI/round22-v49',v55:path.resolve(__dirname,'..')};
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost'),m=u.pathname.match(/^\/(v49|v55)\/(.*)$/);if(!m)return res.writeHead(404).end();const rel=decodeURIComponent(m[2]||'index.html');let bytes=rel==='mock.js'?Buffer.from('/* read-only adapter */'):await fs.readFile(path.join(roots[m[1]],rel));if(rel==='app.js')bytes=Buffer.from(bytes.toString().replace('const DEMO =','let DEMO ='));res.setHeader('Content-Type',{'.js':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.webmanifest':'application/manifest+json'}[path.extname(rel)]||'application/octet-stream');res.end(bytes);}catch{res.writeHead(404).end();}});
const reads=new Set(),faults=[];
const mailboxCache=new Map();let mailboxQueue=Promise.resolve();
async function io(ns,r){
 // File writes go only to parity-local's isolated TEMP overlay, never SharePoint.
 // Native tools save their display state on mount; permit that local-only save.
 if(r.op==='mail'||r.op==='calendar'){
  if(r.args?.method&&r.args.method!=='GET')throw Error('Read-only mailbox audit');
  const p=r.args.p;
  if(!mailboxCache.has(p)){
   const request=mailboxQueue.catch(()=>{}).then(async()=>{const reply=await fetch('http://127.0.0.1:9122',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({path:p})});const value=await reply.json();if(!reply.ok)throw Error(value.error);return value;});mailboxQueue=request;mailboxCache.set(p,request);
  }
  return mailboxCache.get(p);
 }
 if(r.relative)reads.add(r.relative);
 try{return await h.io(ns,r);}catch(e){faults.push({op:r.op,path:r.relative,error:String(e).slice(0,220)});throw e;}
}
async function boot(browser,build){
 const page=await browser.newPage({viewport:{width:1440,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.exposeFunction('__localIO',r=>io(build,r));await page.addInitScript(h.bootstrap);await page.addInitScript(()=>window.__parityAutoExpand18=false);
 await page.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await page.goto('http://127.0.0.1:'+server.address().port+'/'+build+'/?demo');await page.waitForFunction(()=>window.MOCK);
 await page.evaluate(async()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=scopedToken=writeToken=async()=> 'read-only-adapter';await syncToolCatalog();await wrapModel();if(window.CCProfiles)CCProfiles.set({...CCProfiles.roles.owner,role:'owner',email:account.username,boardOf:account.username,mailbox:account.username,finance:true},account.username);});
 return {page,errors};
}
async function content(page){
 await page.waitForTimeout(150);
 if(await page.locator('[data-ccview],#native-tool').count()){
  for(let n=0;n<40;n++){
   const loading=await page.evaluate(()=>[...document.querySelectorAll('[data-ccview],#native-tool')].some(n=>/^Loading/.test((n.shadowRoot?.textContent||n.textContent).trim())));
   if(!loading)break;await page.waitForTimeout(250);
  }
  await page.waitForTimeout(1000);
 }
 return page.evaluate(()=>{
  const root=document.querySelector('#view'),roots=[root,document.querySelector('#sheet:not([hidden]) #sheetbody'),...[...root.querySelectorAll('*')].map(n=>n.shadowRoot).filter(Boolean),...[...root.querySelectorAll('iframe')].map(n=>n.contentDocument?.body).filter(Boolean)].filter(Boolean);
  const out=[];for(const r of roots){const w=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){if(n.parentElement?.closest('script,style,.source-top18,.cc-route-asof'))continue;const text=n.textContent.replace(/\s+/g,' ').trim();if(text)out.push({tag:n.parentElement.tagName,kind:n.parentElement.closest('button,a,input,select,textarea')?'control':n.parentElement.closest('th,td')?'table':n.parentElement.closest('.kpi')?'number':n.parentElement.closest('.card')?'card':'text',text});}}
  return {fields:out,text:out.map(x=>x.text).join(' '),errors:roots.flatMap(r=>[...r.querySelectorAll('.err')].map(n=>n.textContent)),overflow:document.documentElement.scrollWidth>innerWidth,feeds:window.CCRestore22?[...CCRestore22.feedRecords.values()]:[],route:cur.tab+'/'+sub(),controls:roots.flatMap(r=>[...r.querySelectorAll('button,a,input,select,textarea')].map(n=>({tag:n.tagName,text:n.innerText||n.getAttribute('placeholder')||n.getAttribute('aria-label')||'',data:{...n.dataset}})))};
 });
}
async function direct(page,r){await page.evaluate(async({tab,key})=>{cur.tab=tab;cur.sub[tab]=key;await render();},r);return content(page);}
async function clickable(page,route){
 const [tab,key]=route.split('/');
 const main=page.locator('#tabs [data-tab="'+tab+'"]');if(!await main.count())throw Error('Main tab not clickable: '+tab);await main.click();
 await page.waitForFunction(tab=>cur.tab===tab,tab);await page.waitForTimeout(100);
 const sub=page.locator('#sub [data-s="'+key+'"]');if(!await sub.count())throw Error('Sub-tab not clickable: '+route);await sub.click();
 await page.waitForFunction(()=>!document.querySelector('#refresh.spin'),null,{timeout:60000});
 if(route==='command/email'&&await page.locator('[data-x="olderDrafts18"]').count()){
  await page.locator('[data-x="olderDrafts18"]').click();await page.waitForFunction(()=>!document.querySelector('#sheet').hidden);const result=await content(page);result.olderDraftsClicked=true;await page.locator('#sheetclose').click();return result;
 }
 return content(page);
}
const homes={command:{inbox:'command/email',drafts:'command/email'},construction:{service:'service/jobs',permits:'permits/permits',insp:'permits/insp',permitdesk:'permits/portals',spflags:'construction/spend',sprecs:'construction/spend'},service:{leadtime:'service/materials',maintenance:'service/jobs',reports:'service/jobs',bonus:'bonus/service',spflags:'service/spend',sprecs:'service/spend'},sales:{bidboard:'sales/act'},finance:{tools:'hr/tools'},marketing:{uniforms:'hr/uniforms'},bonus:{review:'bonus/construction'},tools:{proposal:'sales/act',catalog:'sales/act',quotes:'sales/act',electrical:'tools/elec',leadtime:'construction/leadtime',jobboard:'construction/kpis',permits:'permits/portals'}};
function home(r){return homes[r.tab]?.[r.key]||r.tab+'/'+r.key;}
async function main(){
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch(),result={at:new Date().toISOString(),source:'Current synced SharePoint outputs; live delegated tcm mailbox GETs; adapter session is not browser sign-in',baseline:[],current:[],comparisons:[],screenshots:[]};
 if(process.argv.includes('--candidate-only')){const previous=JSON.parse(await fs.readFile(path.join(h.report,'audit-22.json'),'utf8'));result.baseline=previous.baseline;result.screenshots=previous.screenshots.filter(r=>r.build==='v49');result.v49PageErrors=previous.v49PageErrors;if(process.env.CC_AUDIT_ROUTES)result.current=previous.current.filter(r=>!process.env.CC_AUDIT_ROUTES.split(',').includes(r.dest));}
 try{
  for(const build of ['v49','v55']){
   if(process.argv.includes('--candidate-only')&&build==='v49')continue;
   const {page,errors}=await boot(browser,build);
   let routes=await page.evaluate(()=>Object.keys(TABS).flatMap(tab=>subsOf(tab).map(([key,label])=>({tab,key,label}))));
   if(process.env.CC_AUDIT_ROUTES)routes=routes.filter(r=>process.env.CC_AUDIT_ROUTES.split(',').includes(r.tab+'/'+r.key));
   if(build==='v49'){
    for(const route of routes){try{const c=await direct(page,route);result.baseline.push({...route,...c,home:home(route)});console.log(build,route.tab+'/'+route.key,c.fields.length,c.errors.length,c.overflow?'OVERFLOW':'');if(c.errors.length)console.log(JSON.stringify(c.errors));}catch(e){result.baseline.push({...route,error:e.message,home:home(route)});console.log('FAIL',build,route.tab+'/'+route.key,e.message);}}
   }else{
    const targets=[...new Set([...result.baseline.map(home),...routes.map(r=>r.tab+'/'+r.key)])].filter(dest=>!process.env.CC_AUDIT_ROUTES||process.env.CC_AUDIT_ROUTES.split(',').includes(dest));
    for(const dest of targets){try{const c=await clickable(page,dest);await page.setViewportSize({width:390,height:844});await page.waitForTimeout(60);const mobile=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,offenders:[...document.querySelectorAll('#view *')].filter(n=>{const r=n.getBoundingClientRect();return r.width>0&&r.right>innerWidth+1&&!n.closest('.dispatch-scroll21,.tblwrap6,.table-wrap')}).slice(0,12).map(n=>({tag:n.tagName,class:n.className,width:n.getBoundingClientRect().width}))}));await page.setViewportSize({width:1440,height:900});result.current.push({dest,...c,mobile});console.log(build,dest,c.fields.length,c.errors.length,c.overflow?'OVERFLOW':'',mobile.overflow?'MOBILE-OVERFLOW':'');if(c.errors.length)console.log(JSON.stringify(c.errors));}catch(e){result.current.push({dest,error:e.message});console.log('FAIL',build,dest,e.message);}await fs.writeFile(path.join(h.report,'audit-22.json'),JSON.stringify(result,null,2));}
   }
   result[build+'PageErrors']=errors;
   for(const size of [{width:390,height:844},{width:430,height:932},{width:1440,height:900}]){
    await page.setViewportSize(size);await direct(page,{tab:'command',key:'today'});await page.evaluate(()=>window.scrollTo(0,0));const name=build+'-'+size.width+'x'+size.height+'.png';await page.screenshot({path:path.join(h.report,name)});
    const layout=await page.evaluate(()=>{const rect=s=>document.querySelector(s).getBoundingClientRect().toJSON();return {tabs:rect('#tabs'),header:rect('#top'),brand:rect('.brand'),refresh:rect('#refresh'),logo:rect('.cc-brand-mark'),direction:getComputedStyle(document.querySelector('#tabs')).flexDirection,overflow:document.documentElement.scrollWidth>innerWidth,icons:document.querySelectorAll('#tabs i,#tabs .main-icon21').length};});result.screenshots.push({build,...size,name,layout});
   }
   await page.close();await fs.writeFile(path.join(h.report,'audit-22.json'),JSON.stringify(result,null,2));
  }
  for(const old of result.baseline){const current=result.current.find(r=>r.dest===home(old));result.comparisons.push({route:old.tab+'/'+old.key,home:home(old),baselineFields:old.fields?.length||0,currentFields:current?.fields?.length||0,missing:old.fields?.filter(f=>!(current?.text||'').includes(f.text)).map(f=>({kind:f.kind,hash:hash(f.text),text:f.text}))||[],error:current?.error||null});}
  result.readPaths=[...reads];result.sourceFaults=faults;await fs.writeFile(path.join(h.report,'audit-22.json'),JSON.stringify(result,null,2));console.log('PRIVATE REPORT',path.join(h.report,'audit-22.json'));
 }finally{await browser.close();server.close();h.server.close();}
}
main().catch(e=>{console.error(e.stack);server.close();h.server.close();process.exitCode=1;});
