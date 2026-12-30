'use strict';
// Synthetic only. Project Finder sends one email after two taps, and custom dates add up by day.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
for(const id of ['R64-1','R64-2','R64-3'])assert(read('RULES.md').includes('- '+id+' |'));
assert(!/['"]Mail\.Send['"]/.test(read('lib/project-finder.js')),'the page itself never asks for mail rights');
const project=(id,o={})=>({id,name:'Fixture '+id,addr:'1 Main St',city:'Everett',county:'Snohomish',type:'Multifamily',units:50,sf:0,value:0,desc:'Fixture filing',gc:'',score:1,people:[],events:[{kind:'sepa',source:'Fixture',ref:'1',url:'https://example.test/1'}],clock:{from:'2027-02-01',to:'2027-05-01',reachOut:'2026-12-29',state:'Now',why:'Fixture'},emails:[],...o});
const finder={schemaVersion:1,updatedAt:'2026-12-29T12:00:00Z',counts:{},sources:[{name:'Fixture',county:'King',ok:true,records:3,at:'2026-12-29T12:00:00Z'}],projects:[project('a',{emails:[{id:'a-1',to:'dev@builder.example',person:'Pat Example',company:'Builder',role:'Developer or owner',subject:'Fixture mechanical',body:'Hi Pat,\n\nFixture words.'}]}),project('b',{county:'Pierce',name:'Bare <b>job</b>'}),project('c',{county:'King',emails:[{id:'c-1',to:'x@gc.example',person:'Sam',company:'GC',role:'GC',subject:'S',body:'B'}]})]};
(async()=>{const browser=await chromium.launch();try{
 for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:900}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url()==='https://board.example/'?r.fulfill({contentType:'text/html',body:'<!doctype html><html><body class="cc-design" data-frame39="sales"><main id="view"></main><div id="sheet" hidden></div></body></html>'}):r.abort());
  await page.goto('https://board.example/');for(const css of ['styles.css','cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(css)});
  await page.evaluate(finder=>{
   const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),values=new Map([['salesPage31','finder']]);
   const profiles={epoch:1,email:'tcm@omnimechusa.com',profile:{name:'Tom',role:'owner',finance:true},roles:{},isOwner:true,owner(){return this.isOwner;},stable(){},assertRead(){},allowedTab:()=>true,get cacheKey(){return this.email;}};
   const missing=()=>Object.assign(Error('404'),{status:404});window.__files={'B/proposal/finder.json':finder};window.__mail=[];
   Object.assign(window,{esc:e,CCProfiles:profiles,view:document.getElementById('view'),cur:{tab:'sales'},sub:()=>'construction',sBidCard:()=>'',bName:r=>r.name,TABS:{sales:[],service:[]},subsOf:()=>[],home18:(a,b)=>[a,b],CCHomes18:{},store:{get:(k,f)=>values.has(k)?values.get(k):f,set:(k,v)=>values.set(k,v)},mem:{},BADGE:{},W:{},X:{fu:async()=>{}},V:{sales_followups:async()=>'',sales_act:async()=>''},
    dbWrite:async()=>{},dbLoad:async()=>({docs:{}}),docsOf:()=>[],L:{followups:async()=>({docs:{}})},fuLists:()=>({all:[],due:[],up:[]}),fLive:()=>true,fDue:()=>true,fuCard:()=>'',kpi:(n,t)=>'<span>'+n+' '+t+'</span>',CCError24:x=>x.message,C:{paths:{boards:'B'}},ROOT:'R',todayYMD:()=>'2026-12-29',leadDrawer18:(k,h)=>h,toast(){},
    render:async()=>{view.innerHTML=await V.sales_construction();},sheet:h=>{const s=document.getElementById('sheet');s.innerHTML=h;s.hidden=false;},tomSignature:{load:async()=>'<p>Sig</p>'},CCTeamData24:{signature:async()=>'<p>Sig</p>'},CCSignature:{company:s=>s,preview:s=>s,cleanBody:s=>s},htmlBody:e,CCOwner22:{tom:'tcm@omnimechusa.com',boardIdentity:()=>'tcm@omnimechusa.com',backup:()=>false,graphPath:p=>p},CCAuth23:{acquire:async()=>'t'},pca:{},account:{},authRedirectUri:()=>'',GRAPH:'https://graph.example',requestFailure23:()=>Error('x'),armed:()=>true,
    spJSON:async p=>{if(!__files[p])throw missing();return structuredClone(__files[p]);},CCOwnerRequests27:{update:async(p,f)=>{const doc=structuredClone(__files[p]||{});__files[p]=await f(doc)||doc;}}});
   window.fetch=async(url,o)=>{const allowed=o.userSend31!==true||CCSalesSend31.authorize(decodeURIComponent(url.replace(GRAPH,'')),o);if(!allowed)throw Error('no permit');__mail.push([o.method,url.replace(GRAPH,'')]);return {ok:true,status:url.endsWith('/send')?202:201,json:async()=>({id:'m1',webLink:'https://outlook.office.com/x'})};};
  },finder);
  for(const js of ['cc-ui/core.js','lib/sales31.js','app31-sales.js','lib/sales-send31.js','lib/project-finder.js'])await page.addScriptTag({content:read(js)});
  await page.evaluate(()=>render());
  assert.equal(await page.locator('[data-finder-email64]').count(),2);assert((await page.locator('#view').innerHTML()).includes('Bare &lt;b&gt;'));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'no sideways scroll at '+width);
  await page.evaluate(()=>X.finderPick64({key:'finderCounty64',value:'Snohomish'}));assert.equal(await page.locator('[data-finder-email64]').count(),1);
  await page.fill('[data-finder-field64=body]','Hi Pat,\n\nMy own words.');await page.evaluate(()=>X.finderSend64({id:'a-1'}));
  assert.deepEqual(await page.evaluate(()=>__mail),[],'first tap sends nothing');assert((await page.locator('#sheet').innerText()).includes('My own words.'));
  await page.evaluate(()=>document.getElementById('finder-confirm64').click());await page.waitForTimeout(50);assert.deepEqual(await page.evaluate(()=>__mail),[],'a scripted tap sends nothing');
  await page.click('#finder-confirm64');await page.waitForFunction(()=>__files['B/proposal/finder-state.json']?.emails['a-1']?.status==='sent');
  assert.equal(await page.evaluate(()=>__mail.filter(m=>m[1].endsWith('/send')).length),1);
  assert.equal(await page.evaluate(()=>X.finderSend64({id:'a-1'}).then(()=>'opened',e=>e.message)),'This one was already sent.');
  await page.evaluate(()=>{CCProfiles.isOwner=false;return render();});assert.equal(await page.locator('[data-x=finderSend64]').count(),0,'only Tom has Send');
  assert.match(await page.evaluate(()=>X.finderSkip64({id:'c-1'}).then(()=>'',e=>e.message)),/Only Tom/);assert.deepEqual(errors,[]);await page.close();
 }
 // Custom dates: hours, billed share, revenue and people for two days out of three.
 const page=await browser.newPage();await page.setContent('<div id="h"></div>');for(const js of ['boards/lib/d3.min.js','cc/lib/dash.js'])await page.addScriptTag({content:read(js)});
 const days={schemaVersion:1,newestHours:'2026-11-20',unitCols:['Report dept','Job/Project #','Name','Type','Status','BuildOps dept','Moved?','Why this dept','Budget hrs','Lifetime hrs','Billed $ (gross)','Materials $','Billed-hrs method'],units:[['Commercial Service – Repairs','9','Job','Warranty','Closed','Commercial Service','','x','',10,0,0,'$0 billed']],hours:[['2026-11-01',0,2,1],['2026-11-02',0,3,3],['2026-11-05',0,50,50]],other:[],excluded:[['2026-11-02','Commercial Service – Repairs',4]],revenue:[['2026-11-01','Commercial Service – Repairs',100],['2026-11-05','Commercial Service – Repairs',900]],completed:[['2026-11-02','Commercial Service – Repairs',100]],service:[['2026-11-01','Commercial Service – Repairs','A',2,0],['2026-11-02','Commercial Service – Repairs','A',7,0],['2026-11-02','Commercial Service – Repairs','B',1,1]]};
 const head='period,period_label,period_start,period_end,department,part,revenue,field_hours\nytd,Year,2026-01-01,2026-12-31,Commercial Service,Total,1000,55\n';
 await page.evaluate(({days,head,html})=>{window.CC={ccDirect:()=>({read:async k=>k==='days'?JSON.stringify(days):k==='summary'?head:'period\nytd\n'}),errMsg:e=>e.message};const r=document.getElementById('h').attachShadow({mode:'open'});r.innerHTML=html;window.R=r;window.CCV={define:(n,f)=>{const dash=CCDash.make(r,Object.fromEntries(['summary','projects','nonbilled','jobs','openwork','days'].map(k=>[k,{path:k,fmt:k==='days'?'json':'csv'}])),()=>CC);f({R:r,dash,d3,LOC:{}});dash.start();}};},{days,head,html:read('cc/scorecard/view.html')});
 await page.addScriptTag({content:read('cc/scorecard/view.js')});await page.waitForTimeout(150);
 await page.evaluate(()=>{const set=(id,v)=>{const x=R.getElementById(id);x.value=v;x.dispatchEvent(new Event('change'));};set('period','custom');set('from64','2026-11-01');set('to64','2026-11-02');});await page.waitForTimeout(150);
 const text=await page.evaluate(()=>[R.querySelector('table[data-source=summary] tbody tr').innerText,R.querySelector('[data-draw=service-hours64]').innerText]);
 assert.match(text[0],/\$100\s+\$100\s+–\s+5\.00\s+4\.00\s+1\.00\s+80\.0%\s+4\.00/);assert(text[1].includes('10.00 clocked = 5.00 scored below + 4.00 on jobs not billed yet + 1.00 by people not on the service list'));
 console.log('round64 ok');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exit(1);});
