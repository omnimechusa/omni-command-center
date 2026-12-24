/* Round 56 synthetic owner contracts. Host executes; no live records or services.
 * The source owners run at a routed origin, three widths, both themes and 4x CPU.
 * This does not certify private file coverage or actual signed-in route integration. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const take=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start);assert(start>=0&&end>start,a);return s.slice(start,end);};
const finance=read('cc-ui/finance.js'),permits=read('app18.js'),work=read('app24.js');
const permitOwner=take(permits,'const permitState56=','V.permits_review=');
const inspectionOwner=take(permits,'V.permits_insp=async()=>','\n');
const workOwner=take(work,' const workOwner56=',' let latestGoodRefresh26');
assert(read('package.json').includes('node tools/locked/round56.cjs'));
assert.equal(JSON.parse(read('version.json')).version,181);
assert(finance.includes("ownerData('bonus-eligibility.json')"));
assert(finance.includes("ownerData('bonus-history.json')"));
assert(!finance.includes("dbUpdate('hr'"),'no shared HR writes');
assert(finance.includes("current.version!==edit.source.version"));
assert(workOwner.includes("headers['If-Match']=current.etag"));
assert(workOwner.includes('30000')&&workOwner.includes('!document.hidden'));

(async()=>{
 const browser=await chromium.launch();let cases=0;
 try{
  for(const width of [1440,1024,390])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height:1000},serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin==='https://board.example'&&url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body class="cc-design" data-frame39="finance"><nav id="sub"></nav><main id="view"></main><div id="sheet"><div id="sheetbody"></div></div></body>'});
    if(url.origin==='https://board.example'&&url.pathname.startsWith('/fonts/'))return route.fulfill({body:fs.readFileSync(path.join(root,url.pathname.slice(1))),contentType:'font/woff2'});
    return route.abort();
   });
   await page.goto('https://board.example/');
   const session=await page.context().newCDPSession(page);await session.send('Emulation.setCPUThrottlingRate',{rate:4});
   await page.evaluate(theme=>{
    document.documentElement.dataset.theme=theme;
    window.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    window.todayYMD=()=> '2026-12-23';window.money=n=>'$'+Number(n).toFixed(2);window.kpi=(n,t)=>'<div>'+n+' '+t+'</div>';window.fact18=(k,v)=>v?'<div>'+k+' '+v+'</div>':'';window.inspectionDate18=i=>({date:i.date||'',source:'inspection date'});window.permitStatus=v=>String(v||'').replaceAll('_',' ');
    window.account={username:'owner@example.invalid'};window.CCOwner22={tom:account.username,boardIdentity:()=>account.username};
    window.CCProfiles={profile:{},email:account.username,epoch:1,owner:()=>true,allowedTab:()=>true,stable:e=>{if(e!==CCProfiles.epoch)throw Error('Account changed');}};
    window.V=new Proxy({},{get:(o,k)=>o[k]||async function(){return '';}});window.X={};
    window.subsOf=()=>[];window.home18=(a,b)=>[a,b];window.CCHomes18={};window.cur={tab:'finance',sub:{finance:'pl',admin:'work'}};window.sub=()=>cur.sub[cur.tab];
    window.store={values:{},get:(k,d)=>Object.hasOwn(store.values,k)?store.values[k]:d,set:(k,v)=>store.values[k]=v};
    window.CCRouteCache33={invalidate(){}};window.view=document.getElementById('view');
    window.sheet=html=>document.getElementById('sheetbody').innerHTML=html;window.toast=()=>{};
    window.privateFiles={};window.fileVersions={};window.g=async(url,options={})=>{
      const match=url.match(/Omni%20Board%20Private\/(.*?)(?:\?|:\/content|$)/),key=match?.[1];
      if(!key)throw Error('Unexpected synthetic path');
      if(options.method==='PUT'){
        const current=fileVersions[key]||'0';if(options.headers['If-Match']!==current)throw Object.assign(Error('Conflict'),{status:412});
        privateFiles[key]=JSON.parse(options.body);fileVersions[key]='v'+(Number(current.slice(1)||0)+1);return {};
      }
      if(!Object.hasOwn(privateFiles,key))throw Object.assign(Error('Missing fixture'),{status:404});
      return {id:key,eTag:fileVersions[key]||'v1','@microsoft.graph.downloadUrl':'https://fixture-my.sharepoint.com/'+encodeURIComponent(key)};
    };
    window.fetch=async url=>new Response(JSON.stringify(privateFiles[decodeURIComponent(new URL(url).pathname.slice(1))]),{headers:{'Content-Type':'application/json'}});
    const keys=['mtd','lm','qtd','lq','ytd','ly'];window.report={periods:Object.fromEntries(keys.map((key,i)=>[key,{dateRange:key+' fixture',rows:[{section:'Income',name:'Revenue',amounts:{Service:200+i*40,Total:200+i*40}},{section:'Cost of Goods Sold',name:'Jobs',amounts:{Service:50+i*3,Total:50+i*3}},{section:'Expenses',name:'Example line',amounts:{Service:20+i,Total:20+i}}]}]))};
    window.L={pl:async()=>report};window.render=async()=>{view.innerHTML=await V.finance_pl();};window.ROOT='Fixture';window.opsRead21=async()=>({visits:[]});window.board=p=>p;window.spJSON=async()=>{throw Object.assign(Error('Missing fixture'),{status:404});};
   },theme);
   await page.addStyleTag({content:read('cc-ui/core.css')});await page.addStyleTag({content:read('cc-ui/design39.css')});
   await page.addScriptTag({content:read('cc-ui/core.js')});await page.addScriptTag({content:finance});
   await page.evaluate(()=>render());
   const snapshots=[];
   for(const key of ['mtd','lm','qtd','lq','ytd','ly']){
    await page.selectOption('[data-pl-period56]',key);await page.waitForSelector('[data-period="'+key+'"]');
    snapshots.push(await page.locator('.pl-ratio56').allTextContents());
    assert.equal(await page.locator('.pl-ratio56').count(),2);
   }
   assert.equal(new Set(snapshots.map(x=>JSON.stringify(x))).size,6,'every selected set of figures changes');
   assert((await page.evaluate(()=>CCFinance56.periodRange('ly','2027-01-02'))).startsWith('2026-01-01'),'prior year boundary');
   await page.evaluate(()=>{report.periods.mtd.rows=[];store.set('plPeriod56','mtd');return render();});
   assert.match(await page.locator('#view').innerText(),/missing or empty.*since/i);assert.equal(await page.locator('.finance-number56').count(),0);
   const bonus=await page.evaluate(()=>{
    const rows=[{estimate:true,quarterEnd:'2026-12-31',date:'2027-02-01',pools:[301,0,0],total:301,sums:{'Example A':100,'Example B':101,'Example C':100}}];
    const original=JSON.stringify(rows),file={people:[{name:'Example A',groups:['field']},{name:'Example B',groups:['field'],lastDay:'2026-11-01'},{name:'Example C',groups:['field']}]};
    const changed=CCFinance56Bonus.apply(rows,file),missing=CCFinance56Bonus.apply(rows,null);
    return {sums:changed.rows[0].sums,originalPreserved:JSON.stringify(rows)===original,missingUnchanged:missing.rows===rows,warning:missing.warning};
   });
   assert.deepEqual(bonus.sums,{'Example A':151,'Example C':150});assert(bonus.originalPreserved&&bonus.missingUnchanged&&bonus.warning);
   await page.evaluate(()=>{
    const names=Array.from({length:6},(_,i)=>'Example '+i),rows=[{start:'2026-12-01',end:'2026-12-15',sums:Object.fromEntries(names.map(n=>[n,0])),owed:{},slips:[],estimate:false}];
    view.innerHTML=CCFinance56Bonus.cards(names,rows,{slips:[]});CCUI.frameCards(view);
   });
   const labels=await page.locator('.commission-person56').evaluateAll(cards=>cards.map(c=>[...c.querySelectorAll('.commission-facts56 b')].map(n=>n.textContent)));
   assert.equal(labels.length,6);for(const line of labels)assert.deepEqual(line,['Pending payment','Month to date','Balance owed','Quarter to date','Year to date','Paid last year']);
   assert(!(await page.locator('#view').innerText()).includes('Building'));
   await page.evaluate(()=>{view.innerHTML=Array.from({length:5},(_,i)=>CCFinance56Bonus.managerCard({name:'Example manager '+i,role:'Role',markers:[],pending:[]},{history:[]})).join('');});
   assert.deepEqual(await page.locator('.manager-person h3').allTextContents(),Array.from({length:5},(_,i)=>'Example manager '+i));
   await page.addScriptTag({content:permitOwner+inspectionOwner});
   await page.evaluate(async()=>{L.permits=async()=>({permits:{a:{permitNumber:'A'},b:{permitNumber:'B',jobStatus:'Canceled'}},inspections:{passed:{permitId:'a',status:'passed',date:'2026-12-24'},failed:{permitId:'a',status:'failed',date:'2026-12-23'},canceled:{permitId:'b',status:'failed'}}});view.innerHTML=await V.permits_insp();});
   assert.equal(await page.locator('[data-inspection56]').first().getAttribute('data-inspection56'),'failed');assert.equal(await page.locator('[data-inspection56]').count(),2);
   assert(await page.locator('[data-inspection56="passed"]').evaluate(n=>n.classList.contains('good')));
   for(const key of ['people','licenses','onboarding','reviews','training','library','timeoff','positions','vans','survey']){
    await page.evaluate(async key=>{view.innerHTML=await V['hr_'+key]();},key);
    assert.match(await page.locator('#view').innerText(),/missing|no records/i,key+' works empty');assert(await page.locator('[data-x="hrEdit56"]').count(),key+' Add');
   }
   await page.evaluate(()=>X.hrEdit56({page:'people'}));await page.locator('#hr-form56 input[name="name"]').fill('Example private record');await page.evaluate(()=>X.hrSave56());
   assert.equal(await page.evaluate(()=>privateFiles['hr/people.json'].records[0].name),'Example private record');
   await page.evaluate(()=>X.hrEdit56({page:'people'}));await page.evaluate(()=>fileVersions['hr/people.json']='changed');
   assert.match(await page.evaluate(async()=>{try{await X.hrSave56();return '';}catch(e){return e.message;}}),/changed elsewhere/);
   await page.addScriptTag({content:read('lib/content33.js')});
   await page.evaluate(()=>{
    window.CCPages31={photos:p=>p.photos||[]};window.dbWrite=()=>{};window.dbLoad=async()=>({docs:{post:{id:'post',channel:'Facebook',title:'Example post',body:'The real fixture words',photos:['https://example.invalid/photo.jpg'],link:'https://example.invalid/details',status:'pending'}}});window.docsOf=v=>Object.entries(v.docs||{}).map(([id,r])=>({id,...r}));
    window.board=p=>p;window.spItem=p=>p;window.spJSON=async()=>({});window.dts=v=>v||'';window.postCard=p=>'<article class="card"><h3>'+esc(p.title)+'</h3><img alt="Example photo"><details><summary>Post text</summary><p>'+esc(p.body)+'</p></details><div class="acts"><button>Edit</button></div></article>';
   });
   await page.addScriptTag({content:read('app33-content.js')});
   await page.evaluate(async()=>view.innerHTML=await V.marketing_content());
   assert.match(await page.locator('.post-words56').innerText(),/The real fixture words/);assert.equal(await page.locator('.content-post56 img').count(),1);assert.equal(await page.locator('.post-link56 a').first().getAttribute('href'),'https://example.invalid/details');assert(!(await page.locator('.publishing-status56').evaluate(n=>n.open)));
   await page.evaluate(()=>{
    cur.tab='command';cur.sub.command='status';window.owner=()=>true;window.waiting=[{id:'one',createdAt:'2026-12-22',brief:{what:'First fixture'}},{id:'two',createdAt:'2026-12-23',brief:{what:'Second fixture'}}];window.priority={front:[],version:0};window.priorityTag='v1';
    window.spItem=p=>p;window.pageItems1204=async p=>(p.includes('/inbox/')?waiting.map(r=>({name:r.id+'.json',file:{}})):p.includes('/running/')?[{name:'running.json',file:{}}]:[{name:'done.json',file:{}}]);
    window.spJSON=async p=>p.endsWith('priority.json')?structuredClone(priority):p.endsWith('workers.json')?{workers:[{name:'Example worker',on:true}]}:p.endsWith('usage.json')||p.endsWith('usage-daily.json')?{workers:{}}:p.includes('/inbox/')?waiting.find(r=>p.endsWith(r.id+'.json')):p.includes('/running/')?{id:'run',title:'Running fixture',startedAt:'2026-12-23'}:{id:'done',summary:'Done fixture',finishedAt:'2026-12-23'};
    window.g=async()=>({eTag:priorityTag});window.gw=async(p,o)=>{if(o.headers['If-Match']!==priorityTag)throw Error('Conflict');priority=JSON.parse(o.body);priorityTag='v2';};window.render=async()=>view.innerHTML=await V.command_status();
   });
   await page.addScriptTag({content:read('lib/layout21.js')});await page.addScriptTag({content:workOwner});await page.evaluate(()=>render());
   assert.match(await page.locator('#view').innerText(),/Workers.*Example worker.*Working now.*Running fixture.*Waiting in order.*Last 10 finished.*Done fixture/s);
   await page.evaluate(()=>X.workFront56({id:'two'}));assert.deepEqual(await page.evaluate(()=>priority.front),['two']);assert.equal(await page.evaluate(()=>priority.version),1);
   await page.evaluate(()=>{cur.tab='finance';return render();});
   assert.deepEqual(errors,[],'uncaught owner errors');cases++;await page.close();
  }
 }finally{await browser.close();}
 console.log('Round 56 synthetic owner contracts:',cases,'width/theme cases. Live-data and full-route review remain host gates.');
})().catch(e=>{console.error(e);process.exitCode=1;});
