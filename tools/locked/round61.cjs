/* R61: synthetic only. Host executes this contract; no real Microsoft traffic.
 * Timing output describes the repeat-read fixture below, not a live-data audit.
 * Full-route first-load evidence remains a separate PR gate in SCOPE-61.md. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),read=f=>fs.readFileSync(path.join(root,f),'utf8').replace(/^\uFEFF/,'').replace(/\r/g,'');
const take=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i);assert(i>=0&&j>i,a);return s.slice(i,j);};
const app=read('app.js'),sales=read('app31-sales.js');
const start=take(app,'const CCStart61=window.CCStart61=','window.fetch=async function');
const retry=take(app,'const profileTransient61=','window.CCSignIn = async function').replace('wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))','wait=ms=>window.__wait61(ms)');
const diagnostic=take(app,'function profileDiagnostic22(){','const profileTransient61=');
const recoveryRender=take(read('app22.js'),'const renderBefore22=render;','const feedRoutes22=');
const transport=take(app,'const enc = p =>','const board = f =>');
const folds=take(app,'function foldKey61(','const staleNote =');
const sourceNotice=take(read('app24.js'),' function sourceFailures60(',' X.retrySources60=');
const callRequest=take(sales,' // CALL LIST WORDS',' let dailyState=null;');
const loadDaily=take(sales,' async function loadDaily(){',' async function dailySave(');
const html=take(sales,' function dailyHtml(state){',' async function panel(');
const pkg=JSON.parse(read('package.json'));

assert(pkg.scripts['test:locked'].split(' && ').includes('node tools/locked/round61.cjs'));
assert.equal(pkg.scripts['test:locked'].split('node tools/locked/round61.cjs').length,2);
for(const id of [1,2,3])assert(read('RULES.md').includes('- R61-'+id+' |'));
assert(app.includes('profileRead61 || r.status !== 429'));
assert(app.includes("r.headers.get('Retry-After')"));
assert(!read('app22.js').includes("view.insertAdjacentHTML('afterbegin','<article class=\"card flag\"><b>Owner recovery"));
assert(read('app31-results.js').includes('|buildCallList61|'),'Opening Claude is navigation, with no result write');

(async()=>{
 const browser=await chromium.launch(),evidence=[];
 try{for(const width of [1440,390]){
  const page=await browser.newPage({viewport:{width,height:800},serviceWorkers:'block'});
  await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><body class="cc-design" data-frame39="command"><header id="top"></header><main id="view"></main><aside id="sheet" hidden></aside></body>'}));
  await page.goto('https://board.example/');
  await page.addStyleTag({content:read('styles.css')+read('round24.css')+read('cc-ui/core.css')+read('cc-ui/design39.css')});
  await page.addScriptTag({content:read('lib/teams21.js')+read('lib/profiles18.js')+read('lib/sales31.js')});
  await page.evaluate(()=>{
   window.__policy61=CCProfiles;
   window.CCProfiles={epoch:1,cacheKey:'fake-owner',email:'tcm@omnimechusa.com',profile:CCTeams21.ownerProfile('tcm@omnimechusa.com'),owner(){return this.profile?.role==='owner';},set(p,email){this.profile=p;this.email=email;this.cacheKey=email;this.epoch++;},stable(epoch,value){if(epoch!==this.epoch)throw Error('Account changed');return value;},projectText:(_,v)=>v,savedProfile:__policy61.savedProfile};
   window.C={paths:{boards:'Open Construction Projects/Claude outputs/boards'},driveId:'fake'};
   window.ROOT='fake';window.GRAPH='https://graph.microsoft.com/v1.0';window.DEMO=false;
   window.cur={tab:'command'};window.sub=()=> 'today';window.liveBusy=()=>false;window.render=async()=>{};
   window.CCOwner22={backup:()=>false};
   window.view=document.getElementById('view');window.X={};window.P=CCSalesPolicy31;
   window.dailyPerson=()=>CCProfiles.owner()?'Tom':CCProfiles.profile.name;window.day52=()=>window.__day61;
   window.tomBoard=()=>CCProfiles.owner();window.callBoard=()=>true;window.canEdit=()=>false;
   window.callCard=()=>'';window.emailCard=()=>'';
   window.esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
   window.source1204=(url,label)=>'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>';
   window.toast=v=>window.__toast61=v;window.sheet=v=>document.getElementById('sheet').innerHTML=v;
   window.mem={};window.errorId=0;window.errors=new Map();window.dfmt=v=>String(v);
   window.button=(label,action,extra)=>'<button data-x="'+action+'" '+extra+'>'+label+'</button>';
   window.__waits61=[];window.__wait61=async ms=>{__waits61.push(ms);};window.__day61='2026-12-28';
   window.__response61={schemaVersion:1,day:__day61,calls:[],emails:[]};
   window.__reads61=[];window.__live61=0;window.__max61=0;window.__bytes61=0;window.__admitted61=0;window.__admittedMax61=0;
   // Fake Microsoft 365: each response takes 400 ms, with six server slots.
   window.__serverBusy61=0;window.__serverQueue61=[];
   window.__fake61=async(path)=>{
    await new Promise(resolve=>{const enter=()=>{__serverBusy61++;resolve();};if(__serverBusy61<6)enter();else __serverQueue61.push(enter);});
    __reads61.push(path);__live61++;__max61=Math.max(__max61,__live61);
    try{await new Promise(resolve=>setTimeout(resolve,400));
     if(path.includes('?$select=size'))return {size:path.includes('large.json')?500001:100};
     const text=JSON.stringify(__response61);__bytes61+=new TextEncoder().encode(text).length;
     return {text:async()=>text};
    }finally{__live61--;__serverBusy61--;__serverQueue61.shift()?.();}
   };
  });
  await page.addScriptTag({content:start+transport+folds+sourceNotice+diagnostic+'let profileLoadFailure22=null;'+retry+'\nwindow.g=p=>CCStart61.read(async()=>{__admitted61++;__admittedMax61=Math.max(__admitted61,__admittedMax61);try{return await __fake61(p);}finally{__admitted61--;}});'});
  await page.addScriptTag({content:read('lib/layout21.js')+read('cc-ui/core.js')});
  await page.addScriptTag({content:'const outreachPath=()=>"outreach.json",moneyPath=()=>"money.json";'+callRequest+'let dailyState=null;'+loadDaily+html+'window.__loadDaily61=loadDaily;window.__dailyHtml61=dailyHtml;window.__needsCall61=needsCallList61;window.__words61=CALL_LIST_WORDS61;'});
  await page.evaluate(()=>{window.render=async()=>{view.innerHTML='<section data-call-today55><h2>Call today</h2><p>Saved synthetic information</p></section>'+(profileLoadFailure22?.transient61?CCSourceFailures60([{name:'Board profile',error:{status:0,requestPath:'fake/profile.json'}}]):'');};});
  await page.addScriptTag({content:recoveryRender});
  const profiles=await page.evaluate(async()=>{
   const result=[];
   for(const status of [0,429,500,502,599,401,403,404]){
    let reads=0;__waits61=[];
    try{await retryProfile61(async()=>{reads++;throw Object.assign(Error('Synthetic failure'),{status,retryAfter61:status===429?2000:0});});}catch{}
    result.push({status,reads,waits:[...__waits61]});
   }
   let once=0;__waits61=[];await retryProfile61(async()=>{if(!once++)throw Object.assign(Error('Failed to fetch'),{status:0});return {};});
   const safe=__policy61.savedProfile({email:CCTeams21.people.lucas.email,role:'owner',finance:true,tabs:{finance:['cash'],bonus:['review']}},CCTeams21.people.lucas.email);
   const wrong=__policy61.savedProfile({email:CCTeams21.people.jack.email},CCTeams21.people.lucas.email);
   return {result,once,safe,wrong};
  });
  for(const r of profiles.result){assert.equal(r.reads,[401,403,404].includes(r.status)?1:4);assert.deepEqual(r.waits,[401,403,404].includes(r.status)?[]:r.status===429?[2000,3000,8000]:[1000,3000,8000]);}
  assert.equal(profiles.once,2);assert.equal(profiles.safe.role,'sales');assert.equal(profiles.safe.finance,false);assert(!profiles.safe.tabs.bonus);assert.equal(profiles.wrong,null);

  // Real profile loader retains last good, emits no diagnostic after recovery,
  // and aggregates exhausted network failures into the R60 single notice.
  const recovery=await page.evaluate(async()=>{
   const actual=spJSON,email='tcm@omnimechusa.com',saved=CCTeams21.ownerProfile(email),out=[];
   sessionStorage.setItem('omni.r61.profile.'+email,JSON.stringify(saved));
   for(const scenario of ['once','four','forbidden']){
    let n=0;profileLoadFailure22=null;
    spJSON=async()=>{n++;if(scenario==='once'&&n>1)return saved;throw Object.assign(Error('Synthetic profile failure'),{status:scenario==='forbidden'?403:0});};
    await loadProfile61(email);
    const transient=profileLoadFailure22?.transient61;
    await render();
    out.push({scenario,n,saved:CCProfiles.profile.name,notice:view.querySelectorAll('.source-batch60').length,diagnostic:view.querySelectorAll('.profile-error22').length,after:!view.querySelector('.profile-error22')||view.querySelector('[data-call-today55]').compareDocumentPosition(view.querySelector('.profile-error22'))===Node.DOCUMENT_POSITION_FOLLOWING});
   }spJSON=actual;return out;
  });
  assert.deepEqual(recovery.map(r=>[r.n,r.notice,r.diagnostic]),[[2,0,0],[4,1,0],[1,0,1]]);assert(recovery.every(r=>r.saved==='Tom'&&r.after));

  // The baseline uses the former exact spText owner: each consumer reads its
  // content anew. Eighteen fixture files have three consumers and twelve closed
  // badge-only reads. After uses the actual shared spText/size gate owner above.
  const timing=await page.evaluate(async()=>{
   const paths=Array.from({length:18},(_,i)=>'fake/area-'+i+'.json');
   const reset=()=>{__reads61=[];__bytes61=0;__max61=0;__admittedMax61=0;};
   reset();let at=performance.now();
   const before=async p=>{const r=await __fake61(spItem(p)+'/content');return CCProfiles.projectText(p,await r.text());};
   await Promise.all([...paths.flatMap(p=>[before(p),before(p),before(p)]),...Array.from({length:12},(_,i)=>before('badge-'+i+'.json'))]);
   const baseline={requests:__reads61.length,bytes:__bytes61,usableMs:performance.now()-at,max:__max61};
   reset();CCStart61.begin();CCStart61.rendering=true;CCStart61.ready=false;CCStart61.repaint=()=>{};at=performance.now();
   await Promise.all(paths.flatMap(p=>[spJSON(p),spJSON(p),spJSON(p)]));
   const cold={requests:__reads61.length,bytes:__bytes61,usableMs:performance.now()-at,max:__admittedMax61};
   const reads=[...__reads61];reset();CCStart61.begin();CCStart61.rendering=true;at=performance.now();
   await Promise.all(paths.map(p=>spJSON(p)));
   const saved={usableMs:performance.now()-at};
   await Promise.allSettled([...CCStart61.files.values()]);await new Promise(resolve=>setTimeout(resolve,1500));
   reset();CCStart61.begin();CCStart61.rendering=true;
   const deferred=await spJSON('fake/large.json').then(()=>false,e=>e.deferred61===true);
   const noLargeContent=__reads61.every(p=>!p.includes('/content'));
   cur.tab='construction';CCStart61.begin();await spJSON('fake/large.json');const opened=__reads61.some(p=>p.includes('/content'));cur.tab='command';
   return {baseline,cold,saved,reads,deferred,noLargeContent,opened};
  });
  assert(timing.cold.requests<=timing.baseline.requests*2/3,'at least one third fewer first-load requests');
  assert(timing.cold.max<=16&&timing.baseline.max<=16);assert(timing.cold.usableMs<6000);assert(timing.saved.usableMs<2000);
  assert.equal(new Set(timing.reads).size,timing.reads.length,'each metadata/content URL once per refresh');
  assert(timing.deferred&&timing.noLargeContent&&timing.opened);evidence.push({width,fixture:'18 files, three consumers, 12 closed badge reads',before:timing.baseline,after:timing.cold,saved:timing.saved});
  const isolation=await page.evaluate(async()=>{
   CCStart61.rendering=true;CCStart61.begin();__response61={revision:1};await spJSON('fake/check.json');
   CCStart61.validating=1;__response61={revision:2};const fresh=await spJSON('fake/check.json');CCStart61.validating=0;
   CCStart61.slots.clear();CCStart61.lastSlots.clear();let finishA,finishB;
   const a=new Promise(resolve=>finishA=resolve),b=new Promise(resolve=>finishB=resolve);
   const first=CCStart61.slot('independent A',()=>a,'saved A');CCStart61.slot('independent B',()=>b,'saved B');finishA('fresh A');
   await CCStart61.slots.get(CCProfiles.cacheKey+'|independent A').pending;
   const one=CCStart61.slot('independent A',()=>a,'saved A'),two=CCStart61.slot('independent B',()=>b,'saved B');finishB('fresh B');
   return {first,one,two,revision:fresh.revision};
  });
  assert.deepEqual(isolation,{first:'saved A',one:'fresh A',two:'saved B',revision:2},'card independence and transaction cache bypass');

  const teams=await page.evaluate(async()=>{
   const out=[],actual=spJSON;CCStart61.rendering=false;
   for(const who of ['lucas','jack','tim','josh','tom'])for(const day of ['2027-01-02','2027-01-03','2027-01-04'])for(const shape of ['missing','old','current','flat']){
    const email=who==='tom'?'tcm@omnimechusa.com':CCTeams21.people[who].email;CCProfiles.set(who==='tom'?CCTeams21.ownerProfile(email):CCTeams21.profile(who),email);__day61=day;
    spJSON=async p=>{if(p==='outreach.json')return {schemaVersion:1,day,byPerson:{Tom:{calls:[],emails:[]}}};if(p==='money.json')return {schemaVersion:1,day,calls:[],emails:[]};if(shape==='missing')throw Object.assign(Error('missing'),{status:404});const f={schemaVersion:1,day:shape==='old'?'2027-01-01':day,calls:[],emails:[]};return shape==='flat'?f:{...f,byPerson:{[dailyPerson()]:{calls:[],emails:[]}}};};
    const state=await __loadDaily61();view.innerHTML=__dailyHtml61(state);CCUI.frameCards(view,'needs');placeCallListNote61();CCUI.sizeCards(view);
    const expected=who!=='tom'&&(who!=='lucas'||day>='2027-01-03')&&['old','missing'].includes(shape);
    const card=view.querySelector('[data-build-call-list61]'),button=card?.querySelector('[data-x="buildCallList61"]'),note=card?.querySelector('[data-call-list-note61]');
    out.push({who,day,shape,expected,cards:view.querySelectorAll('[data-build-call-list61]').length,buttons:card?[...card.querySelectorAll('button')].filter(b=>b.getClientRects().length&&getComputedStyle(b).visibility!=='hidden'&&getComputedStyle(b).display!=='none').length:0,words:view.textContent,noteBelow:!expected||note.getBoundingClientRect().top>=button.getBoundingClientRect().bottom,sideways:document.documentElement.scrollWidth>innerWidth+1});
   }
   // Click the actual action. Intercept helper-created links, clipboard only.
   const email=CCTeams21.people.jack.email;CCProfiles.set(CCTeams21.profile('jack'),email);__day61='2027-01-04';
   const clicked=[],copy=[];const original=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){clicked.push(this.href);};Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async text=>copy.push(text)}});
   await X.buildCallList61();HTMLAnchorElement.prototype.click=original;spJSON=actual;
   return {out,clicked,copied:copy[0],words:__words61,toast:__toast61};
  });
  for(const r of teams.out){assert.equal(r.cards,r.expected?1:0,JSON.stringify(r));assert.equal(r.buttons,r.expected?1:0);assert(r.noteBelow);assert(!r.sideways);if(r.expected)for(const words of ['No call list for today. Want Claude to build it?','Build my call list','Uses your own mail and jobs.'])assert(r.words.includes(words));}
  assert.deepEqual(teams.clicked,['https://claude.ai/new']);assert.equal(teams.copied,teams.words);assert.equal(teams.toast,'Paste it in');
  const priority=await page.evaluate(async()=>{
   CCStart61.route='older';const entered=[],release=[];
   const work=(name,rank)=>CCStart61.read(()=>new Promise(resolve=>{entered.push(name);release.push(resolve);}),rank);
   const pending=Array.from({length:18},(_,i)=>work('older '+i,1));await Promise.resolve();await Promise.resolve();
   CCStart61.route='open';pending.push(work('open secondary',1),work('open calls',0));release.shift()();
   for(let i=0;i<5;i++)await Promise.resolve();const next=entered[16];
   while(entered.length<20||CCStart61.busy){release.shift()?.();for(let i=0;i<5;i++)await Promise.resolve();}
   await Promise.all(pending);return next;
  });assert.equal(priority,'open calls','open-page critical reads precede older queued work');
  const foldsState=await page.evaluate(()=>{view.innerHTML='<details id="one" open><summary>Saved fold (2)</summary><p>Synthetic content</p></details><div style="height:2000px"></div>';scrollTo(0,100);const folds=rememberFolds61(view),y=scrollY;view.innerHTML='<details id="one"><summary>Saved fold (3)</summary><p>New synthetic content</p></details><div style="height:2000px"></div>';restoreFolds61(view,folds);scrollTo(0,y);return {open:view.querySelector('details').open,y,now:scrollY};});
  assert(foldsState.open);assert.equal(foldsState.now,foldsState.y);
  await page.close();
 }}finally{await browser.close();}
 console.log('R61 fake repeat-read fixture before/after (requests, bytes, usable time): '+JSON.stringify(evidence));
 console.log('R61-1 through R61-3: fake owner contracts at 1440 and 390. Host must attach full-route performance and visual evidence separately.');
})().catch(error=>{console.error(error);process.exitCode=1;});
