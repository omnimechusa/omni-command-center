'use strict';
// R53 synthetic browser contract. The worker authors this; the host executes it.
// Fixtures contain no business records. Every request is fulfilled locally or aborted.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const routes={
 construction:['field','visits','forms','todo','checkins','kpis','permits','materials','closeout'],
 service:['dispatch','reports','maintenance','quotes','agreements','callbacks','forms','materials'],
 command:['today','todo','work','personal','incidents','parking','systems','email'],
 sales:['construction','service'],marketing:['site','content','systems','ideas','reviews','leads'],
 hr:['uniforms','tools'],permits:['permits','insp','review'],finance:['score','cash','ar','collections','pl','plan','paymix','log'],
 bonus:['commissions','bonuses','construction','service','managers'],ideas:['parking','others']
};
const reportKinds=new Map([['construction/field','field'],['construction/visits','construction'],['service/reports','service'],['service/maintenance','maintenance']]);
const photos=[0,1,2,3,5,20],longNote='Lossless note sentence. '.repeat(100).slice(0,2000);
const source17=read('app17.js'),source3=read('app3.js'),source5=read('app5.js');
assert(!/morePhotos|X\.fieldMore\s*=/.test(source17+source5));
assert(!/(?:i|index)\s*>=\s*4\s*\?\s*['"]hidden/.test(source17+source5));
assert(!/files\.slice\(0|unique\.slice\(0/.test(source17+source5));
assert(read('package.json').includes('node tools/locked/round53.cjs'));
const version=JSON.parse(read('version.json')).version;
assert(version>=169);
assert(read('lib/update25.js').includes('const BUILD='+version));
assert(read('cc/lib/ccv.js').includes('VER="'+version+'"'));
assert(source17.includes('shared21/')&&source17.includes('?v='+version));
const visitOwner=source17.slice(source17.indexOf('function reportJob17('),source17.indexOf('V.service_reports='));
const observerOwner=source5.slice(source5.indexOf('const fieldImages1204='),source5.indexOf('W.construction_field='));
const viewerOwner=source5.slice(source5.indexOf('X.fieldPhoto1204='),source5.indexOf('const startApp33='));
const mediaOwner=source5.slice(source5.indexOf('function fieldMedia1204('),source5.indexOf('const fieldImages1204='));
const fieldStart=source3.indexOf('V.construction_field = async');
const fieldOwner=source3.slice(fieldStart,source3.indexOf('\n};',fieldStart)+3);
assert(fieldOwner.endsWith('};'),'field renderer extraction');
for(const clipped of ['String(p.lastChangeNote).slice','String(i.notes).slice',"String(j.desc || '').slice"])assert(!source3.includes(clipped),'full card notes: '+clipped);
(async()=>{
 const browser=await chromium.launch();let opened=0;
 try{
  for(const width of [1440,1024,390])for(const theme of ['light','dark']){
   const page=await browser.newPage({viewport:{width,height:900},serviceWorkers:'block'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const url=new URL(route.request().url());
    if(url.origin!=='https://board.example')return route.abort();
    return route.fulfill({contentType:'text/html',body:'<!doctype html><html data-theme="'+theme+'"><body class="cc-design"><main id="view"></main><div id="sheet" hidden><div class="sheetbox"><button id="sheetclose">Close</button><div id="sheetbody"></div></div></div></body></html>'});
   });
   // A real routed origin is required for sessionStorage. Never setContent on about:blank.
   await page.goto('https://board.example/');
   const sheets=[...read('index.html').matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"?]+)/g)].map(m=>m[1]);
   for(const css of sheets)await page.addStyleTag({content:read(css)});
   await page.evaluate(({photos,longNote})=>{
    const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    Object.assign(window,{esc:escape,todayYMD:()=> '2026-12-23',view:document.getElementById('view'),V:{},X:{},L:{},
     cur:{tab:'construction'},sub:()=>window.__section,source1204:()=>'',formsButton:()=>'',reportForms:async()=>new Map(),
     kpi:(v,l)=>'<div class="card kpi">'+v+' '+l+'</div>',dbLoad:async()=>({docs:{}}),missing:()=>false,dayS:v=>v,dts:v=>v,
     days1204:(s,n)=>{const d=new Date(s+'T12:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)},
     sheet:html=>{document.getElementById('sheetbody').innerHTML=html;document.getElementById('sheet').hidden=false;},
     __counts:photos,__note:longNote,__downloads:[],
     spBuf:async path=>{window.__downloads.push(path);return new ArrayBuffer(1)},
     CCPhotoLightbox:{openGroup:(items,index)=>{window.__viewer={count:items.length,index}}}});
    document.getElementById('sheetclose').onclick=()=>document.getElementById('sheet').hidden=true;
    const jobs=photos.map((count,i)=>({jobId:'fixture-job-'+i,jobNumber:'fixture-'+i,property:i?'Fixture report '+i:'',department:'Construction',jobType:'construction',reportIds:['r'+i,'old'+i]}));
    const reports=photos.flatMap((count,i)=>[{id:'r'+i,visitId:'v'+i,jobId:jobs[i].jobId,job_no:jobs[i].jobNumber,job:jobs[i].property,jobNumber:jobs[i].jobNumber,date:'2026-12-23',author:i?'Fixture person':'',text:i===5?longNote:i?'Normal note.':'',photosChecked:true},
     {id:'old'+i,visitId:'old-v'+i,jobId:jobs[i].jobId,job_no:jobs[i].jobNumber,job:jobs[i].property,jobNumber:jobs[i].jobNumber,date:i?'2026-12-22':'',author:i?'Earlier fixture':'',text:'Prior report retained.'}]);
    window.__index={jobs,reports};window.__photos={visits:Object.fromEntries(photos.map((count,i)=>['v'+i,Array.from({length:count},(_,n)=>'2026-12-23/fixture-'+i+'-'+n+'.jpg')])),checked:photos.map((_,i)=>'v'+i)};
    L.serviceIndex17=async()=>structuredClone(__index);L.field=async()=>({reports:structuredClone(reports),updatedAt:'2026-12-23'});
    window.boardRead18=async()=>structuredClone(__photos);
    window.fieldDropPhotos1204=async r=>r.id.startsWith('old')?[]:Array.from({length:photos[Number(r.id.slice(1))]},(_,n)=>({name:'Fixture '+n,reportId:r.id,fullPath:'fixture/'+r.id+'/'+n+'.jpg',thumbnailPath:'fixture/'+r.id+'/'+n+'.jpg'}));
   },{photos,longNote});
   await page.addScriptTag({content:read('cc-ui/core.js')});
   await page.addScriptTag({content:mediaOwner+'\n'+observerOwner+'\n'+viewerOwner+'\n'+visitOwner+'\n'+fieldOwner});
   for(const [area,sections]of Object.entries(routes))for(const section of sections){
    const name=area+'/'+section,kind=reportKinds.get(name);
    await page.evaluate(async({area,section,kind})=>{
     history.replaceState(null,'','/?tab='+area+'&sub='+section);sessionStorage.setItem('r53-fixture-route',area+'/'+section);
     cur.tab=area;window.__section=section;document.body.dataset.frame39=area;view.dataset.compact='';
     if(kind){
      __index.jobs.forEach(j=>j.jobType=kind==='field'?'construction':kind);
      view.innerHTML=kind==='field'?await V.construction_field():await visitReports17(kind);
      // This grouping is the same owner used by cc-ui/board.js for Field Reports.
      if(kind==='field'){
       const grid=document.createElement('div');grid.className='field-grid37';
       view.querySelectorAll('.field-report-current').forEach(card=>grid.append(card));view.append(grid);
      }
     }else{
      const type=area==='command'&&section==='email'?'cc-email-card':area==='command'&&['work','personal'].includes(section)?'chat-card24':'';
      view.innerHTML='<section class="grid38 '+(section==='today'?'needs-board34':'')+'">'+__counts.map((count,i)=>CCUI.ItemCard({
       title:i===0?'':i===5?'Long title '.repeat(40):'Fixture '+i,status:i?'Needs review':'',
       bubbles:CCUI.bubbles([{text:'Job fixture'},{text:i?'Wed 12/23':''},{text:i?'Fixture person':''},{text:'Crew fixture'},{text:'Hours available privately'},{text:'Weather fixture'},{text:count+' photos'},{text:'Amount available privately'},{text:'Due Wed 12/23'},{text:'Fixture city'},{text:'Fixture vendor'},{text:'Source age fixture'}],true),
       body:'<div class="s">Fact one &middot; Fact two</div><p><b>Work completed</b></p><p data-full-note>'+esc(i===5?__note:i?'Normal note.':'')+'</p><p><b>Delays / issues</b></p><p>Fixture issue text</p><p><b>Safety</b></p><p>Fixture safety text</p><p><b>Next steps</b></p><p>Fixture next step</p><details><summary>Previous reports</summary><div data-prior-report>All prior reports</div></details><details><summary>Forms</summary><p>All forms</p></details>'+(type==='cc-email-card'?'<section class="cc-email-incoming"><div class="mailbody">Original message &middot; unchanged</div></section><div class="cc-email-fields"><textarea>Typed draft stays</textarea></div>':''),
       actions:'<button type="button">Open</button>'})).join('')+'</section>';
      if(type)view.querySelectorAll('.card').forEach(c=>c.classList.add(type));
     }
     {const fold=document.createElement('details');fold.open=true;fold.append(document.createElement('summary'),...view.childNodes);view.append(fold);}
     CCUI.frameCards(view,kind?'report':area==='command'&&section==='today'?'needs':'standard');
    },{area,section,kind});
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
    const label=width+' '+theme+' '+name;
    const measured=await page.evaluate(()=>{
     const cards=[...view.querySelectorAll('.card-frame53')].filter(c=>!c.closest('details:not([open])'));
     return {count:cards.length,rects:cards.map(c=>{const r=c.getBoundingClientRect();return {w:r.width,h:r.height,x:r.x,y:r.y}}),overflow:document.documentElement.scrollWidth>innerWidth+1,
      rawFacts:[...view.querySelectorAll('.card-facts53,.card-fact-source53')].some(n=>/\u00b7/.test(n.textContent)),
      photos:[...view.querySelectorAll('.card-photos53 .photo-box53')].map(box=>({count:box.querySelectorAll('img').length,columns:getComputedStyle(box).gridTemplateColumns.split(' ').length,h:box.clientHeight,row:parseFloat(getComputedStyle(box).gridAutoRows),empty:box.querySelector('.photo-empty53')?.getBoundingClientRect().height,scroll:box.scrollHeight,overscroll:getComputedStyle(box).overscrollBehaviorY})),
      textLost:!view.textContent.includes('Fixture')};
    });
    assert.equal(measured.count,6,label+' card count');assert(!measured.overflow,label+' page overflow');assert(!measured.rawFacts,label+' middle-dot facts');
    const first=measured.rects[0];for(const r of measured.rects){assert(Math.abs(r.w-first.w)<=1,label+' equal width');assert(Math.abs(r.h-first.h)<=1,label+' equal height');}
    if(kind){
     assert.equal(new Set(measured.rects.map(r=>Math.round(r.x))).size,width>=900?2:1,label+' report columns');
     assert.deepEqual(measured.photos.map(p=>p.count).sort((a,b)=>a-b),photos,label+' every photo');
     for(const box of measured.photos){assert.equal(box.columns,3,label+' three photo columns');assert(Math.abs(box.h-box.row)<=2,label+' one visible row');assert.equal(box.overscroll,'auto',label+' page chaining');if(box.empty)assert(Math.abs(box.empty-box.h)<=2,label+' empty box size');}
     assert(measured.photos.find(p=>p.count===20).scroll>measured.photos.find(p=>p.count===20).h*6,label+' twenty-photo scroll');
     const photoCheck=await page.evaluate(async()=>{
      const boxes=[...view.querySelectorAll('.card-photos53 .photo-box53')],box=boxes.find(b=>b.querySelectorAll('img').length===20);
      window.__downloads=[];
      const initial=box.querySelectorAll('img[src]').length;
      box.scrollIntoView({block:'center'});
      box.querySelectorAll('[data-field-thumb]').forEach(img=>fieldObserver1204.observe(img));
      await new Promise(r=>setTimeout(r,100));
      const loaded=box.querySelectorAll('img[src]').length;
      box.scrollTop=box.scrollHeight;
      await new Promise(r=>setTimeout(r,100));
      const last=box.querySelector('button:last-child');await X.fieldPhoto1204({...last.dataset},last);
      return {initial,loaded,lastLoaded:!!box.querySelector('button:last-child img').getAttribute('src'),viewer:__viewer};
     });
     assert.equal(photoCheck.initial,0,label+' photos begin deferred');
     assert(photoCheck.loaded>0&&photoCheck.loaded<20,label+' only visible rows requested');
     assert(photoCheck.lastLoaded,label+' final row loads on scroll');
     assert.deepEqual(photoCheck.viewer,{count:20,index:19},label+' viewer includes all twenty photos');
     assert.equal(await page.locator('#view').getByText(/^\+\d+ more$/).count(),0,label+' no photo more buttons');
    }
    const contrast=await page.locator('#view .fact44').evaluateAll(nodes=>{
     const canvas=document.createElement('canvas');canvas.width=canvas.height=1;const ctx=canvas.getContext('2d',{willReadFrequently:true});
     const lum=bytes=>[...bytes].slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((n,v,i)=>n+v*[.2126,.7152,.0722][i],0);
     const probe=document.createElement('span');document.body.append(probe);probe.style.color='var(--surface39)';const surface=getComputedStyle(probe).color;probe.remove();
     return nodes.filter(n=>n.offsetWidth&&n.offsetHeight).map(n=>{const style=getComputedStyle(n);ctx.clearRect(0,0,1,1);ctx.fillStyle=surface;ctx.fillRect(0,0,1,1);ctx.fillStyle=style.backgroundColor;ctx.fillRect(0,0,1,1);const base=lum(ctx.getImageData(0,0,1,1).data);ctx.clearRect(0,0,1,1);ctx.fillStyle=style.color;ctx.fillRect(0,0,1,1);const ink=lum(ctx.getImageData(0,0,1,1).data);return (Math.max(ink,base)+.05)/(Math.min(ink,base)+.05)});
    });
    assert(contrast.length&&contrast.every(r=>r>=4.5),label+' bubble contrast');
    // R54: no loose text on a card outside its title, a bubble, a control or a named exception.
    const loose=await page.evaluate(()=>{const out=[];for(const card of view.querySelectorAll('.card-frame53')){const w=document.createTreeWalker(card,NodeFilter.SHOW_TEXT);while(w.nextNode()){const n=w.currentNode,p=n.parentElement;if(!n.textContent.trim()||!p.offsetWidth)continue;if(!p.closest('.card-title53,.fact44,.note54,button,.btn,summary,label,table,input,textarea,.photo-empty53,.cc-email-incoming,.cc-email-fields'))out.push(n.textContent.trim().slice(0,60));}}return out});
    assert.deepEqual(loose,[],label+' loose text');
    // Every fold opens in the sheet. Compare every neighboring card before and after.
    const folds=await page.locator('#view details[data-card-fold53]>summary').count();
    for(let i=0;i<folds;i++){
     await page.locator('#view details[data-card-fold53]>summary').nth(i).click();
     await page.locator('.card-dialog53').waitFor({state:'visible'});
     assert(await page.locator('[data-card-dialog-body]').textContent(),label+' fold content');
     const after=await page.locator('#view .card-frame53').evaluateAll(cards=>cards.map(c=>({w:c.getBoundingClientRect().width,h:c.getBoundingClientRect().height})));
     after.forEach((r,j)=>{assert(Math.abs(r.w-measured.rects[j].w)<=1,label+' fold width');assert(Math.abs(r.h-measured.rects[j].h)<=1,label+' fold height');});
     await page.locator('[data-card-close53]').click();
    }
    await page.evaluate(()=>{[...view.querySelectorAll('.card-frame53')].find(c=>c.querySelector('.card-notes53')?.textContent.includes(__note)).dataset.longFixture53='';});
    await page.locator('#view [data-long-fixture53] .card-more53').click();
    assert((await page.locator('[data-card-dialog-body]').textContent()).includes(longNote),label+' lossless 2000-character notes');
    await page.locator('[data-card-close53]').click();
    if(name==='command/email'){
     assert.equal(await page.locator('.mailbody').first().textContent(),'Original message \u00b7 unchanged',label+' original email');
     assert.equal(await page.locator('textarea').first().inputValue(),'Typed draft stays',label+' typing box');
    }
    opened++;
   }
   assert.deepEqual(errors,[],width+' '+theme+' browser errors');await page.close();
  }
  // A long list must stay quick. A read and write per card once took 39 seconds for 400 cards.
  {const page=await browser.newPage({viewport:{width:1440,height:900}});await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><body class="cc-design" data-frame39="sales"><main id="view"></main><div id="sheet" hidden></div></body></html>'}));await page.goto('https://board.example/');
  for(const css of ['styles.css','cc-ui/core.css','cc-ui/design39.css'])await page.addStyleTag({content:read(css)});
  await page.evaluate(()=>Object.assign(window,{esc:v=>String(v),todayYMD:()=>'2026-12-23',view:document.getElementById('view')}));await page.addScriptTag({content:read('cc-ui/core.js')});
  const ms=await page.evaluate(()=>{view.innerHTML='<div class="stats38"><div class="card kpi frame39"><div class="v">1</div><div class="l">Label</div></div></div><div class="grid38">'+Array.from({length:400},(_,i)=>'<article class="card"><div class="t">Fixture '+i+'</div><div class="s">One &middot; Two</div><p>Fixture sentence.</p></article>').join('')+'</div>';const t=performance.now();CCUI.frameCards(view,'report');return {ms:performance.now()-t,boxes:view.querySelectorAll('.kpi .photo-box53').length}});
  assert(ms.ms<4000,'400 cards took '+Math.round(ms.ms)+' ms');assert.equal(ms.boxes,0,'number tiles never get a photo box');await page.close();}
  // Native host: section decoration preserves the calculator's original controls and text.
  const page=await browser.newPage();
  await page.route('**/*',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><div id="host"></div>'}));await page.goto('https://board.example/');
  await page.addScriptTag({content:read('lib/native-tools.js')});
  const crane=await page.evaluate(()=>{const root=document.getElementById('host').attachShadow({mode:'open'});root.innerHTML=Array.from('ABCDEFG').map(k=>'<section><h2>'+k+'. Fixture section</h2><input value="fixture"><output>Original calculation output</output></section>').join('');const before=root.textContent;CCNativeTool.craneCards(root);CCNativeTool.craneCards(root);return {cards:root.querySelectorAll('.crane-section53').length,inputs:root.querySelectorAll('input').length,unchanged:before===root.textContent}});
  assert.deepEqual(crane,{cards:7,inputs:7,unchanged:true});await page.close();
  console.log('R53:',opened,'named page-kind fixture opens; actual Field/Visit/Maintenance renderers; both themes and all three widths. Live records and full-route integration require host review.');
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
