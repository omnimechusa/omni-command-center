// Capture v49 before layout edits; replay every rendered field against the same
// frozen, private synced-file fixtures. No business data belongs in Git.
const fs=require('node:fs/promises'),path=require('node:path'),assert=require('node:assert/strict');
if(process.argv.includes('--capture'))process.env.CC_APP_ROOT=path.resolve(__dirname,'../../round18-v49');
process.env.CC_PARITY_OUTPUT='cc-fixes-1204/shots-18';
process.env.CC_FIXTURE_DIR=path.join(require('node:os').tmpdir(),'omni-coverage18-data');
const {chromium}=require('playwright'),h=require('./parity-local.cjs');
const baseline=path.join(require('node:os').tmpdir(),'omni-coverage-18-v49.json');
const hash=s=>require('node:crypto').createHash('sha256').update(String(s)).digest('hex');
function home(tab,key){
 if(tab==='command'&&key==='drafts')return 'command/email|overlay/older-drafts';
 if(tab==='command'&&key==='today')return 'command/today|command/todo|command/work|command/personal|command/incidents|command/email|construction/act|construction/checkins|construction/kpis|construction/leadtime|service/materials|permits/permits|permits/insp|sales/due|sales/followups|finance/ar|marketing/reviews|marketing/content';
 if(tab==='finance'&&key==='act')return 'finance/act|finance/ar|finance/cash';
 if(tab==='sales'&&key==='due')return 'sales/due|sales/submitted';
 const map={
 command:{inbox:'command/email',drafts:'command/email',queue:'command/work',dash:'command/systems',seats:'command/systems',daily:'construction/checkins',timecards:'construction/reports18'},
 construction:{kpis:'construction/kpis|service/jobs|bonus/review',jobs:'construction/kpis',reports:'construction/kpis',service:'service/jobs',review:'bonus/review',permits:'permits/permits',insp:'permits/insp',permitdesk:'permits/portals',thursday:'construction/reports18',spflags:'construction/spend',sprecs:'construction/spend'},
 service:{leadtime:'service/materials',maintenance:'service/reports',bonus:'bonus/review',spflags:'service/spend',sprecs:'service/spend'},
 sales:{crm:'sales/submitted',filing:'sales/submitted',jobs:'construction/kpis',bidboard:'sales/act'},
 finance:{cf:'finance/cash',ap:'finance/ar',plan:'finance/pl',tools:'hr/tools'},
 marketing:{standout:'marketing/site',uniforms:'hr/uniforms'},
 tools:{permits:'permits/portals',leadtime:'construction/leadtime',jobboard:'construction/kpis',dash:'command/systems'}
 };
 if(tab==='wrap'){
  if(key==='myweek')return 'construction/actions|construction/week|construction/leadtime|permits/permits|bonus/review';
  if(/^al-/.test(key))return 'construction/actions';
  if(/team-score|how-we/.test(key))return 'bonus/review';
  if(/permit/.test(key))return 'permits/permits';
  if(/equipment|orders|lead-times/.test(key))return 'construction/leadtime';
  return 'construction/week';
 }
 return map[tab]?.[key]||tab+'/'+key;
}
const normalize=s=>String(s).replace(/\b\d+\s*(?:m|h|hr|hours?|minutes?)\s+ago\b/g,'recent').replace(/\s+/g,' ').trim();
const tokens=s=>normalize(s).toLowerCase().match(/[a-z0-9]+/g)||[];
const tokenCache=new Map();
function present(value,text){if(!tokenCache.has(text))tokenCache.set(text,new Set(tokens(text)));const hay=tokenCache.get(text),needle=tokens(/\bas of\b/i.test(value)?value.replace(/\b\d{1,2}:\d{2}(?::\d{2})?\s*(?:AM|PM)?/gi,''):value);return needle.every((t,i)=>hay.has(t)||(value.length>80&&i===needle.length-1&&t.length>=2&&[...hay].some(h=>h.startsWith(t))));}
async function boot(page,origin,ns){
 await page.exposeFunction('__localIO',req=>h.io(ns,req));await page.addInitScript(h.bootstrap);
 await page.context().route('**/*',r=>r.request().url().startsWith(origin)||/^(blob:|data:)/.test(r.request().url())?r.continue():r.abort());
 await page.goto(origin+'/app/?demo');await page.waitForFunction(()=>window.MOCK);
 await page.evaluate(()=>{DEMO=false;account={username:'tcm@omnimechusa.com'};token=async()=> 'local-test';scopedToken=token;writeToken=token;});
}
async function contents(page){
 await page.waitForTimeout(180);
 if(await page.locator('#native-tool').count())await page.waitForTimeout(1400);
 if(await page.locator('[data-ccview]').count())await page.waitForTimeout(2800);
 return page.evaluate(()=>{
  const host=document.querySelector('#sheet:not([hidden]) #sheetbody')||document.querySelector('#view'),roots=[host,document.querySelector('#source-top18'),...[...host.querySelectorAll('*')].map(x=>x.shadowRoot).filter(Boolean)].filter(Boolean);
  const text=roots.flatMap(root=>{const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),out=[];let n;while(n=walker.nextNode())if(!n.parentElement?.closest('style,script'))out.push(n.textContent);return out;}).join(' ');
  const fields=roots.flatMap(root=>{const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),out=[];let node;
   while(node=walker.nextNode()){if(node.parentElement?.closest('style,script,h1,h2,h3,summary,.cc-route-asof,.cc-source-status,.muted.center,.err,.empty'))continue;const button=node.parentElement?.closest('button');if(button&&!button.classList.contains('card'))continue;const s=node.textContent.replace(/\s+/g,' ').trim();if(s.length>1)out.push(s);}return out;});
  const words=node=>{const walker=document.createTreeWalker(node,NodeFilter.SHOW_TEXT),out=[];let n;while(n=walker.nextNode())if(!n.parentElement?.closest('style,script'))out.push(n.textContent);return out.join(' ');};
  const wrapCards=Object.fromEntries([...host.querySelectorAll('[data-wrap-section18]')].map(section=>[section.dataset.wrapSection18,[...section.querySelectorAll('[data-wrap-row11]')].map(words)]));
  return {text,fields:[...new Set(fields)],wrapCards,evidence:{catalog:typeof toolCatalog==='undefined'?[]:toolCatalog.map(t=>t.id),learned:typeof filingMap18!=='undefined'&&Object.keys(filingMap18?.mapping||{}).length>0,learnedRows:host.querySelectorAll('[data-file-suggestion18]').length,guesses:/guessed from|best guess:/.test(text)},links:[...host.querySelectorAll('a[href],[data-source-href18]')].map(a=>a.getAttribute('href')||a.dataset.sourceHref18),errors:[...host.querySelectorAll('.err')].map(x=>x.textContent)};
 });
}
async function main(){
 await fs.mkdir(h.report,{recursive:true});await new Promise(r=>h.server.listen(0,'127.0.0.1',r));
 const origin='http://127.0.0.1:'+h.server.address().port,browser=await chromium.launch(),capture=process.argv.includes('--capture'),result=[];
 try{
  if(capture){
   const page=await browser.newPage({viewport:{width:1440,height:1000}});await boot(page,origin,'coverage18');
   await page.evaluate(async()=>{await wrapModel();await syncToolCatalog();});
   const routes=await page.evaluate(()=>Object.keys(TABS).flatMap(tab=>subsOf(tab).map(([key,label])=>({tab,key,label}))));
   for(const route of routes){
    await page.evaluate(async({tab,key})=>{cur.tab=tab;cur.sub[tab]=key;await render();},route);
    const output=await contents(page);result.push({...route,home:home(route.tab,route.key),...output});
    console.log('capture',route.tab,route.key,output.fields.length,output.errors.length);
   }
   const wrap=await page.evaluate(()=>WR.model);
   for(const section of wrap.sections)for(const row of section.rows)for(const cell of row)for(const link of cell.links||[]){link.fingerprint=hash(link.h);delete link.h;}
   await fs.writeFile(baseline,JSON.stringify({routes:result,wrap,source:'4eaa82f v49',capturedAt:new Date().toISOString()},null,2));
   for(const width of [1440,390]){await page.setViewportSize({width,height:1000});for(const tab of [...new Set(routes.map(x=>x.tab))]){
    await page.evaluate(async tab=>{cur.tab=tab;cur.sub[tab]=subsOf(tab)[0][0];await render();},tab);await page.screenshot({path:path.join(h.report,tab+'-'+width+'-before.png'),fullPage:true});
   }}
   console.log('Baseline captured privately:',baseline);return;
  }
  const old=JSON.parse(await fs.readFile(baseline,'utf8')),page=await browser.newPage({viewport:{width:1440,height:1000}});await boot(page,origin,'coverage18');
  const byHome=new Map();
  for(const route of old.routes)route.home=home(route.tab,route.key);
  for(const dest of new Set(old.routes.flatMap(x=>x.home.split('|')))){
   console.log('Checking home',dest);
   const [tab,key]=dest.split('/');await page.evaluate(async({tab,key})=>{document.getElementById('sheetclose').click();if(tab==='overlay'){await X.olderDrafts18();return;}cur.tab=tab;cur.sub[tab]=key;await Promise.race([render(),new Promise((_,reject)=>setTimeout(()=>reject(Error('Route render timeout '+tab+'/'+key)),20000))]);}, {tab,key});
   const content=await contents(page);content.linkHashes=content.links.map(hash);delete content.links;byHome.set(dest,content);
  }
  for(const route of old.routes){
   const homes=route.home.split('|').map(h=>byHome.get(h)),next={text:homes.map(x=>x.text).join(' '),errors:homes.flatMap(x=>x.errors)},body=normalize(next.text);
   const replacement=v=>{
    if(route.tab==='command'&&route.key==='email'&&v.startsWith('Suggested folder:')){const e=homes[0].evidence;return e.learned&&e.learnedRows>0&&!e.guesses?'Nightly learned sender/domain/keyword suggestion plus reason':null;}
    if(route.tab==='tools'&&(v==='16'||v==='Bidding tools available')){const ids=homes[0].evidence.catalog;return ids.length===13&&!['permits','leadtime','jobboard','dash'].some(id=>ids.includes(id))?'Catalog count recalculated after entries move to native homes':null;}
    if(route.tab==='finance'&&v==='Waiting on the QuickBooks report emails')return /QuickBooks.*API|API.*QuickBooks/i.test(body)&&/Aging Detail/.test(body)?'Current API / published report availability replaces the old waiting state':null;
    return null;
   };
   const mappings=route.fields.map((value,index)=>({field:index+1,home:route.home,fingerprint:hash(value),replacement:replacement(value),renders:present(value,body)||!!replacement(value)})),missing=route.fields.filter((v,i)=>!mappings[i].renders);
   result.push({from:route.tab+'/'+route.key,label:route.label,home:route.home,fields:route.fields.length,fieldMappings:mappings,missing,sourceErrors:route.errors,targetErrors:next.errors});
  }
  const wrapRows=[];
  for(const section of old.wrap.sections){const dest=home('wrap',section.key),target=byHome.get(dest),body=normalize(target?.text||''),candidates=target?.wrapCards?.[section.key]||[],used=new Set();
   section.rows.forEach((row,index)=>{const fields=row.flatMap(c=>[c.title,c.text,c.note,...c.chips.map(x=>x.t)]).filter(Boolean);const missing=fields.filter(s=>!present(s,body));
    const match=candidates.findIndex((text,i)=>!used.has(i)&&fields.every(s=>present(s,text)));
    if(match<0)missing.push('No distinct rendered row contains every original field');else used.add(match);
    for(const link of row.flatMap(c=>c.links||[]))if(!target.linkHashes.includes(link.fingerprint||hash(link.h)))missing.push('Original source link has no rendered home');
    wrapRows.push({section:section.name,row:index+1,home:dest,fields:fields.length,missing});});
  }
  const failures=result.filter(r=>r.missing.length||r.targetErrors.length),lostRows=wrapRows.filter(r=>r.missing.length);
  const jobboard=JSON.parse(await fs.readFile(path.join(h.report,'jobboard-contract.json'),'utf8'));
  assert.equal(jobboard.length,12);for(const row of jobboard.filter(x=>x.surface==='app'))assert.equal(row.fieldHash,jobboard.find(x=>x.surface==='artifact'&&x.width===row.width&&x.mode===row.mode)?.fieldHash,'Artifact jobboard rendered fields');
  const content=JSON.parse(await fs.readFile(path.join(h.report,'content-contracts.json'),'utf8'));assert.equal(content.length,5);assert(content.every(x=>x.same));
  const unchanged=[];for(const name of ['scorecard','paymix'])for(const file of ['view.html','view.js','view.css']){const relative='cc/'+name+'/'+file,base=require('node:child_process').execFileSync('git',['show','4eaa82f:'+relative],{encoding:'utf8'});assert.equal((await fs.readFile(path.join(__dirname,'..',relative),'utf8')).replaceAll('\r\n','\n'),base.replaceAll('\r\n','\n'));unchanged.push(relative);}
  await fs.writeFile(path.join(h.report,'coverage-18.json'),JSON.stringify({source:old.source,routes:result,wrapRows,artifacts:{jobboardCases:jobboard.length,identicalRenderedFields:true,contentCases:content.length,unchanged},failures:failures.length+lostRows.length},null,2));
  console.log(JSON.stringify({routes:result.length,wrapRows:wrapRows.length,failures:failures.map(x=>({from:x.from,home:x.home,missing:x.missing.slice(0,8)})),lostRows}));
  assert.equal(failures.length+lostRows.length,0,'Coverage lost fields; see private shots-18/coverage-18.json');
 }finally{await browser.close();h.server.close();}
}
module.exports={home,normalize};if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;h.server.close();});
