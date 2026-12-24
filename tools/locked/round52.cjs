'use strict';
// Synthetic only. All browser I/O is intercepted; no live records or mail are used.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const P=require('../../lib/sales31.js');
function fixture(day='2026-12-23'){
 const calls=Array.from({length:10},(_,i)=>({id:'c'+i,order:10-i,company:'Fixture company '+i,person:'Call person '+i,phone:i?'Contact (206) 555-0100':'no number found',pastDue:i===0,covers:[{followupId:'call-followup-'+i,bidId:'bid-'+i,job:'Fixture bid '+i},{job:'Fixture running job '+i}],status:'open'}));
 const emails=Array.from({length:5},(_,i)=>({id:'e'+i,company:'Fixture email company '+i,person:'Email person '+i,to:'fixture'+i+'@customer.example',subject:'Fixture subject '+i,body:'The plans are ready. Please confirm the access date.',topics:[{label:'Plans',sentence:'The plans are ready.'},{label:'Access',sentence:'This sentence does not exist.'}],covers:['followup-'+i],status:'ready'}));
 return {schemaVersion:1,updatedAt:'fixture-version',day,byPerson:{Tom:{calls,emails},Lucas:{calls:structuredClone(calls),emails:structuredClone(emails)}}};
}
function privateFixture(){return {schemaVersion:1,day:'2026-12-23',calls:Array.from({length:10},(_,i)=>({id:'c'+i,status:'open',outcome:null,open:i?[]:[{kind:'invoice',ref:'PRIVATE-INVOICE-FIXTURE',name:'Synthetic late invoice',due:'2026-11-01'}]})),emails:Array.from({length:5},(_,i)=>({id:'e'+i,status:'waiting on Tom'}))};}
const file=fixture(),money=privateFixture(),tom=P.daily(file,'Tom',file.day,money);
assert.equal(tom.calls.length,10);assert.equal(tom.emails.length,5);assert.deepEqual(tom.counts,{calls:10,emails:5});
assert.equal(tom.calls[0].id,'c0','file order beats numeric order');assert.equal(tom.calls[0].invoices[0].ref,'PRIVATE-INVOICE-FIXTURE');
assert.equal(P.daily(file,'Lucas','2026-12-23',money).away,true);
const lucas=P.daily(fixture('2027-01-04'),'Lucas','2027-01-04',money);assert.equal(lucas.calls.length,10);assert(lucas.calls.every(r=>r.invoices.length===0));
assert.equal(P.daily(file,'Jack',file.day).calls.length,0);
assert.equal(P.phone('no number found'),'');assert.equal(P.phone('Jane (206) 555-0100'),'2065550100');assert.equal(P.phone('123456789012'),'');
const topics=file.byPerson.Tom.emails[0].topics,body=file.byPerson.Tom.emails[0].body;
assert.deepEqual(P.removeTopic(body,topics[0]),{body:' Please confirm the access date.',manual:false});
assert.deepEqual(P.removeTopic(body,topics[1]),{body,manual:true});assert(P.removeTopic('The plans are ready. The plans are ready.',topics[0]).manual);
assert(P.removeTopic('The plans are ready.',{label:'plans'}).manual);
const both=fixture();both.byPerson.Tom.emails.unshift({...both.byPerson.Tom.emails[0],...both.byPerson.Tom.calls[0],to:'fixture@customer.example',body:'Fixture.'});assert(P.daily(both,'Tom',both.day).emails.every(r=>r.person!=='Call person 0'));
const capped=fixture();capped.byPerson.Tom.calls.push({id:'c-extra',person:'Extra',company:'Extra',covers:[]});capped.byPerson.Tom.emails.push({id:'e-extra',person:'Extra email',company:'Extra',covers:[]});assert.equal(P.daily(capped,'Tom',capped.day).calls.length,10);assert.equal(P.daily(capped,'Tom',capped.day).emails.length,5);
const contaminated=fixture();contaminated.invoiceAmount='PRIVATE-VALUE';contaminated.byPerson.Tom.calls[0].covers.push({kind:'invoice',amount:'PRIVATE-VALUE',job:'PRIVATE-INVOICE'});contaminated.byPerson.Tom.calls[0].covers[0].amount='PRIVATE-VALUE';assert(!JSON.stringify(P.cleanOutreach(contaminated)).includes('PRIVATE-VALUE'));assert(!JSON.stringify(P.cleanOutreach(contaminated)).includes('PRIVATE-INVOICE'));
const row=tom.emails[0];assert.match(P.sendBlock(row,tom,''),/address/);assert.match(P.sendBlock(row,tom,'person@omnimechusa.com'),/outside Omni/);assert.match(P.sendBlock({...row,...tom.calls[0]},tom,row.to),/call list/);assert.match(P.sendBlock(row,tom,row.to,true),/already got/);
for(const status of ['sent','skip','draft in Outlook'])assert(P.sendBlock({...row,status},tom));
assert(P.daily(fixture('2026-12-21'),'Tom','2026-12-23').stale);assert(!P.daily(fixture('2026-12-28'),'Tom','2026-12-23').stale);
for(const date of ['2026-12-24','2026-12-25','2026-12-26','2026-12-27','2027-01-01'])assert.equal(P.daily(fixture(date),'Tom',date).calls.length,0,date);
assert.equal(P.nextWork('2026-12-23'),'2026-12-28');assert.throws(()=>P.cleanOutreach(null));
assert.equal(P.pacificDay('2026-12-24T02:00:00Z'),'2026-12-23');
const statusFile=fixture();statusFile.byPerson.Tom.calls[0].status='done';statusFile.byPerson.Tom.emails[0].status='skip';money.emails[1].status='sent';assert.deepEqual(P.daily(statusFile,'Tom',statusFile.day,money).counts,{calls:9,emails:3});
for(const item of ['app31-sales.js','lib/sales31.js','lib/sales-send31.js'])assert(read(item).includes('52')||item==='lib/sales31.js');
assert(read('package.json').includes('node tools/locked/round52.cjs'));assert(read('tools/pc31/sales_actions31.py').includes('outreach_target'));
for(const id of 'ABCDEFGH')assert(read('RULES.md').includes('- R52-'+id+' |'));

async function browserChecks(){
 const {chromium}=require('playwright'),browser=await chromium.launch();
 try{
  for(const width of [1440,390])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'}),errors=[];page.on('pageerror',e=>errors.push(e.message));
   // A real origin gives the page sessionStorage, as on the live board. Everything else stays blocked.
   await page.route('**/*',r=>r.request().url()==='https://board.example/'?r.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="'+theme+'"><body class="cc-design" data-frame39="sales"><main id="view"></main><div id="sheet" hidden></div></body></html>'}):r.abort());
   await page.goto('https://board.example/');
   for(const css of ['styles.css','cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(css)});
   await page.evaluate(({file,privateFile})=>{
    const NativeDate=Date;window.__clock='2026-12-23T20:00:00Z';window.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:[window.__clock]));}static now(){return +new NativeDate(window.__clock);}};
    window.__files={'ROOT/boards/proposal/outreach.json':file,'ROOT/assistant/money-list.json':privateFile};window.__reads=[];window.__writes=[];window.__mail=[];window.__revision=0;window.__queue=[];
    window.__followups={docs:Object.fromEntries(Array.from({length:5},(_,i)=>['followup-'+i,{id:'followup-'+i,job:'Legacy fixture job '+i,estimator:'Tom',status:'waiting',step:'3',sent_date:'2026-12-22',next_date:'2026-12-23',contact:{email:'fixture'+i+'@customer.example'}}]))};
    const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const values=new Map(),profiles={epoch:1,email:'tcm@omnimechusa.com',profile:{name:'Tom',role:'owner',finance:true},roles:{},owner(){return this.profile.role==='owner'&&this.profile.finance===true;},stable(epoch){if(epoch!==this.epoch)throw Error('Account changed');},assertRead(){},allowedTab(){return true;},get cacheKey(){return this.email;}};
    Object.assign(window,{esc:escape,CCProfiles:profiles,view:document.getElementById('view'),cur:{tab:'sales'},sub:()=> 'construction',TABS:{sales:[],service:[]},subsOf:()=>[],home18:(a,b)=>[a,b],CCHomes18:{},CCSalesPolicy31:null,
     store:{get:(k,f)=>values.has(k)?values.get(k):f,set:(k,v)=>values.set(k,v)},mem:{},BADGE:{},W:{},X:{fu:async()=>{}},V:{sales_followups:async()=>'<details><summary>Closed out</summary>Existing history</details>',sales_act:async()=>'',sales_due:async()=>'',sales_submitted:async()=>'',sales_hold:async()=>'',sales_mightbid:async()=>''},
     dbWrite:async(key,col,mutate)=>{const doc=structuredClone(__followups);await mutate(doc.docs,new Date().toISOString());window.__followups=doc;return doc;},dbLoad:async(key,col)=>col==='followups'?structuredClone(__followups):({docs:{}}),docsOf:d=>Object.entries(d.docs||{}).map(([id,r])=>({...r,id})),L:{followups:async()=>structuredClone(__followups)},fuLists:(rows,who)=>({all:rows.filter(r=>who==='All'||r.estimator===who),due:[],up:[]}),fLive:()=>true,fDue:()=>true,
     fuCard:r=>'<article class="card"><div class="t">'+escape(r.job)+'</div></article>',kpi:(n,t)=>'<span>'+n+' '+t+'</span>',CCError24:e=>escape(e.message),
     C:{paths:{boards:'ROOT/boards'}},ROOT:'ROOT',money:n=>String(n),todayYMD:()=>new Date().toISOString().slice(0,10),
     leadDrawer18:(kind,html)=>'<div class="drawer-shell18" data-drawer18="leads-'+kind+'"><div class="drawer-main18">'+html+'</div><button class="drawer-edge18 btn" data-x="drawer18">Leads</button></div>',
     render:async()=>{view.innerHTML=await V.sales_construction();},toast:()=>{},sheet:html=>{document.getElementById('sheet').innerHTML=html;document.getElementById('sheet').hidden=false;},
     tomSignature:{load:async()=>'<p>Fixture signature</p>'},CCTeamData24:{signature:async()=>'<p>Fixture team signature</p>'},CCSignature:{preview:s=>s,cleanBody:s=>s},htmlBody:escape,
     CCTeamDrive27:{queue:async(kind,request)=>{__queue.push({kind,request});return {pending:true};}},bgBadges:async()=>{},CCOwner22:{backup:()=>false,graphPath:p=>p},CCAuth23:{acquire:async()=> 'fixture'},pca:{},account:{},authRedirectUri:()=>'',GRAPH:'https://graph.example',WRITE_SCOPES:[],
     spItem:p=>p,spJSON:async p=>{__reads.push(p);if(!__files[p])throw Object.assign(Error('Missing fixture'),{status:404});return structuredClone(__files[p]);},missing:e=>e.status===404,
     g:async()=>({eTag:String(__revision)}),gw:async(p,opt)=>{if(opt.headers['If-Match']!==String(__revision))throw Object.assign(Error('Version changed'),{status:412});const name=p.replace(/\/content$/,'');__files[name]=JSON.parse(opt.body);__writes.push(name);__revision++;},
     dbUpdate:async(key,col,id,patch)=>{Object.assign(__followups.docs[id],patch);return {docs:__followups.docs};},requestFailure23:()=>Error('Fixture Graph failure')});
    window.fetch=async(url,opt)=>{const p=url.replace(GRAPH,'');if(p.endsWith('/send')&&!CCSalesSend31.authorize(p,{...opt,userSend31:true}))throw Error('Missing one-use permit');__mail.push({p,opt});return {ok:true,status:p.endsWith('/send')?202:201,json:async()=>({id:'fixture-draft-'+__mail.length,webLink:'https://outlook.office.com/mail/fixture-draft-'+__mail.length})};};
    document.addEventListener('click',event=>{const b=event.target.closest('[data-x]');if(b&&X[b.dataset.x]){event.preventDefault();Promise.resolve(X[b.dataset.x](b.dataset,b,b.closest('.card'))).catch(e=>{window.__actionError=e.message;});}});
   },{file:fixture(),privateFile:privateFixture()});
   for(const js of ['cc-ui/core.js','lib/sales31.js','lib/owner-requests27.js','app31-sales.js','lib/sales-send31.js'])await page.addScriptTag({content:read(js)});
   await page.evaluate(()=>render());
   assert.equal(await page.locator('[data-daily-call52]').count(),10);assert.equal(await page.locator('[data-daily-email52]').count(),5);
   assert.equal(await page.locator('.daily-all52').getAttribute('open'),null);assert.equal(await page.locator('[href="tel:2065550100"]').count(),9);
   assert((await page.locator('.daily-outreach52').innerText()).includes('PRIVATE-INVOICE-FIXTURE'));
   const layout=await page.evaluate(()=>{const cards=[...view.querySelectorAll('[data-daily-call52],[data-daily-email52]')],buttons=[...view.querySelectorAll('.daily-outreach52 button')],submitted=view.querySelector('[data-page="submitted"]'),handle=view.querySelector('.drawer-edge18'),a=submitted.getBoundingClientRect(),b=handle.getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth,small:buttons.some(b=>b.getBoundingClientRect().height<44),outside:cards.some(c=>{const r=c.getBoundingClientRect();return r.left<0||r.right>innerWidth+1;}),overlap:a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top};});
   assert.equal(layout.overflow,false,width+' '+theme);assert.equal(layout.small,false);assert.equal(layout.outside,false);if(width===390)assert.equal(layout.overlap,false,'Leads clear of Submitted');
   const first=page.locator('[data-daily-email52="e0"]');
   await first.locator('[data-x="dailyTopic52"]').first().click();assert.equal(await first.locator('textarea').inputValue(),' Please confirm the access date.');
   await first.locator('[data-x="dailyTopic52"]').first().click();assert.match(await first.locator('[data-daily-message52]').innerText(),/Take this out by hand/);
   await page.locator('[data-daily-call52="c0"] [data-x="dailyTalk52"]').click();await page.locator('#daily-outcome52').fill('Synthetic call result');await page.locator('#daily-date52').fill('2026-12-28');await page.locator('#sheet [data-x="dailyCall52"]').click();await page.waitForFunction(()=>__files['ROOT/boards/proposal/outreach.json'].byPerson.Tom.calls[0].status==='done');
   assert.equal(await page.evaluate(()=>__files['ROOT/assistant/money-list.json'].calls[0].outcome.text),'Synthetic call result');assert.equal(await page.evaluate(()=>Object.hasOwn(__files['ROOT/boards/proposal/outreach.json'].byPerson.Tom.calls[0],'outcome')),false);await page.evaluate(()=>{document.getElementById('sheet').hidden=true;});
   await page.evaluate(()=>{__files['ROOT/assistant/money-list.json'].emails[1].status='sent';__files['ROOT/boards/proposal/outreach.json'].byPerson.Tom.emails[2].status='skip';__files['ROOT/boards/proposal/outreach.json'].byPerson.Tom.emails[3].status='draft in Outlook';return render();});
   for(const id of ['e1','e2','e3'])assert.equal(await page.locator('[data-daily-email52="'+id+'"] [data-x="dailySend52"]').count(),0);
   await page.locator('[data-daily-email52="e4"] [data-x="dailySkip52"]').click();await page.waitForFunction(()=>__files['ROOT/boards/proposal/outreach.json'].byPerson.Tom.emails[4].status==='skip');assert.equal(await page.evaluate(()=>__mail.length),0);
   // A real browser tap on the fixture card sends through an intercepted API exactly once.
   await page.locator('[data-daily-email52="e0"] [data-x="dailySend52"]').click();await page.waitForFunction(()=>__files['ROOT/boards/proposal/outreach.json'].byPerson.Tom.emails[0].status==='sent');
   await page.waitForFunction(()=>__followups.docs['followup-0'].last_touch);assert.equal(await page.evaluate(()=>__mail.filter(r=>r.p.endsWith('/send')).length),1);
   await page.evaluate(()=>render());assert.equal(await page.locator('[data-daily-email52="e0"] [data-x="dailySend52"]').count(),0);
   // No private request or retained invoice details after an account change.
   await page.evaluate(async()=>{CCProfiles.email='lucas.barker@omnimechusa.com';CCProfiles.profile={name:'Lucas',role:'sales',dataRoot:'lucas'};CCProfiles.epoch++;CCProfileChanged();__reads=[];await render();});
   assert.match(await page.locator('.daily-outreach52').innerText(),/Tom has these until you're back 1\/3/);assert.equal(await page.evaluate(()=>__reads.some(p=>p.includes('money-list.json'))),false);assert.equal(await page.evaluate(()=>JSON.stringify(CCDailySales52.state()).includes('PRIVATE-INVOICE-FIXTURE')),false);
   await page.evaluate(async()=>{CCProfiles.email='viewer@omnimechusa.com';CCProfiles.profile={name:'Jack',role:'custom'};CCProfiles.epoch++;CCProfileChanged();const f=__files['ROOT/boards/proposal/outreach.json'];f.byPerson.Jack=structuredClone(f.byPerson.Tom);await render();});assert.equal(await page.locator('.daily-outreach52 button').count(),0);assert.equal(await page.locator('.daily-outreach52 input:not([readonly]),.daily-outreach52 textarea:not([readonly])').count(),0);
   await page.evaluate(async()=>{__clock='2026-12-25T20:00:00Z';await render();});assert.match(await page.locator('.daily-outreach52').innerText(),/No calls or emails today/);
   await page.evaluate(async()=>{__files['ROOT/boards/proposal/outreach.json']=null;await render();});assert.equal(await page.locator('.daily-all52').getAttribute('open'),'');assert.match(await page.locator('#view').innerText(),/daily follow-up list could not be read/);
   assert.deepEqual(errors,[]);assert.equal(await page.evaluate(()=>window.__actionError||''),'');await page.close();
  }
 }finally{await browser.close();}
}
browserChecks().then(()=>console.log('Round 52 synthetic data, privacy, status, compose and 1440/390 light/dark browser contracts passed.')).catch(e=>{console.error(e);process.exitCode=1;});
