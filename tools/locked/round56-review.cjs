/* R56 review corrections: synthetic actual-owner and HTTP request contracts.
 * Host executes. These checks do not certify a live Graph write or private data.
 * Graph content upload supports conflictBehavior=fail for a new name:
 * https://learn.microsoft.com/en-us/graph/api/driveitem-put-content#conflict-handling
 */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
function take(source,start,end){const a=source.indexOf(start),b=source.indexOf(end,a);assert(a>=0&&b>a,start);return source.slice(a,b);}
const native=read('cc/jobboard/view.js'),app=read('app.js');
const nativeOwner=take(native,'  function rvId(', '  function savePdf(');
const workOwner=take(read('app24.js'),' const workOwner56=',' let latestGoodRefresh26');
const plain=v=>JSON.parse(JSON.stringify(v));
const drain=()=>new Promise(resolve=>setImmediate(resolve));

async function reviewContract(){
 const output={innerHTML:''};
 const ctx={console,Date,Promise,setInterval:()=>0,clearInterval(){},
  VROOT:{getElementById:id=>id==='app'?output:null,querySelectorAll:()=>[]},
  ENV:{host:{isConnected:true}},MODE:'review',RV:{st:{},list:'Construction',dbState:'none'},
  BOARD:{review:{quarter:'Q4 2026',asOf:'2026-12-23',people:[],jobs:[]}},
  esc:v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
  jbDb:()=>Promise.resolve(null),weightsHtml:()=>'',
  CCProfiles:{epoch:1,owner:()=>true,stable(epoch){if(epoch!==this.epoch)throw Error('Changed account');}}
 };
 ctx.window=ctx;ctx.addEventListener=()=>{};vm.createContext(ctx);
 vm.runInContext(nativeOwner,ctx); // rvInit returns because the synthetic exclusions are already initialized.
 const people=['Example A','Example B','Example C'].map(emp=>({emp,dept:'Construction',got:80,pos:100,extra:0,bar:50}));
 ctx.BOARD.review.people=people;
 ctx.BOARD.review.jobs=[{key:'synthetic-job',dept:'Construction',name:'Example job',hours:24,
  lines:people.map(p=>({...p,hours:8,pct:80,comp:[['Hours','rough',20,30,0]]}))}];
 const before=JSON.stringify(ctx.BOARD);
 ctx.renderReview();
 assert.equal(ctx.rvPoolCount(ctx.rvScores(null)),3);
 await drain();await drain();
 assert.match(output.innerHTML,/eligibility file missing or invalid; pool membership unchanged/i);
 assert.equal(ctx.rvPoolCount(ctx.rvScores(null)),3,'missing file keeps membership');
 ctx.CCFinance56Bonus={readEligibility:async()=>({people:[{name:'Example A'},{name:'Example B',lastDay:'2026-11-01'},{name:'Example C'}]})};
 ctx.RV_ELIGIBILITY56.checkedAt=0;ctx.renderReview();await drain();await drain();
 const scores=ctx.rvScores(null);
 assert.equal(ctx.rvPoolCount(scores),2,'Review denominator excludes the departed person');
 assert.equal(scores['Example B|Construction'].inn,false);
 assert.equal(scores['Example B|Construction'].pct,80,'points remain intact');
 assert.equal(JSON.stringify(ctx.BOARD),before,'every job line and its hours remain intact');
 assert.match(output.innerHTML,/Pool split now \(both lists\): <strong>2<\/strong>/);
 assert.match(output.innerHTML,/class="rv-person former"[^]*Example B[^]*Left · 2026-11-01 · no bonus or share/);
 assert.match(output.innerHTML,/80 \/ 100/,'job point facts remain visible');
 const hypothetical=ctx.rvScores({id:'synthetic-job|Example B|',job:'synthetic-job',emp:'Example B',phase:''});
 assert.equal(hypothetical['Example B|Construction'].inn,false,'an exclusion never restores eligibility');
 assert.equal(ctx.rvPoolCount(hypothetical),2);
 assert.deepEqual(plain(ctx.RV.st),{},'hypothetical ticks do not persist');
 ctx.BOARD.review.quarter='Q3 2026';
 assert.equal(ctx.rvPoolCount(ctx.rvScores(null)),3,'eligible at the end of an earlier quarter');
 ctx.BOARD.review.quarter='Q4 2026';ctx.RV_ELIGIBILITY56.file.people[1].lastDay='2026-12-31';
 assert.equal(ctx.rvPoolCount(ctx.rvScores(null)),3,'last day on quarter end matches the Bonuses rule');
 ctx.RV_ELIGIBILITY56.file.people[1].eligible=false;
 assert.equal(ctx.rvPoolCount(ctx.rvScores(null)),2,'explicit ineligibility also excludes a share');
 delete ctx.BOARD.review.quarter;delete ctx.BOARD.review.asOf;ctx.renderReview();
 assert.match(output.innerHTML,/quarter end is missing; pool membership unchanged/);
 assert.equal(ctx.rvPoolCount(ctx.rvScores(null)),3);
 ctx.BOARD.review.quarter='Q4 2026';ctx.CCProfiles.epoch=2;ctx.CCProfiles.owner=()=>false;
 ctx.CCFinance56Bonus.readEligibility=async()=>null;ctx.rvLoadEligibility56();await drain();
 assert.equal(ctx.RV_ELIGIBILITY56.file,null,'old private eligibility clears on identity change');
 assert(read('cc-ui/finance.js').includes("readEligibility:()=>ownerData('bonus-eligibility.json')"),'native read uses the guarded Finance owner');
 assert.match(read('cc/jobboard/view.css'),/\.rv-person\.former\{opacity:\.45;filter:grayscale\(1\)\}/);
}

async function priorityContract(){
 let stored=null,etag=null,race='',writes=[],corruptRead=false,renderCount=0;
 const ctx={console,Date,JSON,Set,Promise,URL,Response,ROOT:'Fixture',GRAPH:'https://graph.example/v1.0',DEMO:false,
  owner:()=>true,CCOwner22:{tom:'owner@example.invalid',boardIdentity:()=>ctx.CCProfiles.email,graphPath:p=>p,filePath:p=>p,backup:()=>false},
  CCProfiles:{email:'owner@example.invalid',epoch:1,owner:()=>true,assertRead(){},learn(){},stable(e){if(e!==this.epoch)throw Error('Account changed');}},
  cur:{tab:'command'},sub:()=> 'status',document:{hidden:false,querySelector:()=>null,addEventListener(){}},
  setTimeout:()=>1,clearTimeout(){},esc:v=>String(v??''),
  spItem:p=>'/drives/fixture/root:/'+p+':',
  pageItems1204:async p=>p.includes('/inbox:')?[{name:'one.json',file:{}},{name:'two.json',file:{}}]:[],
  token:async()=> 'synthetic-token',tokenScopes23:s=>s,scopedToken:async()=> 'synthetic-token',sourceName23:()=> 'Fixture',
  requestFailure23:(method,path,status,message)=>Object.assign(Error(message),{status}),V:{},X:{},
  render:async()=>{renderCount++;return ctx.V.command_status();}
 };
 ctx.window=ctx;
 ctx.fetch=async(url,options)=>{
  const u=new URL(url),method=options.method||'GET',headers=options.headers;
  const reply=(status,data)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json'}});
  assert.equal(u.origin,'https://graph.example','no real HTTP');
  if(method==='PUT'){
   writes.push({url,method,headers,body:options.body});
   assert.equal(headers.Authorization,'Bearer synthetic-token','actual gw transport supplies authorization');
   if(race==='create'){stored={front:['one'],version:1};etag='"race"';race='';}
   if(race==='update'){etag='"race-two"';race='';}
   if(headers['If-Match']){
    assert.equal(u.search,'','updates use eTag, without create options');
    if(headers['If-Match']!==etag)return reply(412,{error:{message:'Changed by another writer'}});
   }else{
    assert.equal(u.searchParams.get('@microsoft.graph.conflictBehavior'),'fail','first upload atomically rejects a name conflict');
    if(stored)return reply(409,{error:{message:'Name already exists'}});
   }
   stored=JSON.parse(options.body);etag='"saved-'+stored.version+'"';return reply(201,{eTag:etag});
  }
  if(!stored)return reply(404,{error:{message:'Not found'}});
  if(u.pathname.endsWith('/content'))return reply(200,corruptRead?{...stored,front:[]}:stored);
  return reply(200,{eTag:etag});
 };
 vm.createContext(ctx);
 // Exercise the real g/gw through fetch, rather than a gw that directly stores a value.
 vm.runInContext(take(app,'async function g(path, opt = {}) {','const enc =')+
  take(app,'async function gw(path, opt, scopes, what) {','const PROJECTS ='),ctx);
 ctx.spJSON=async p=>p.endsWith('priority.json')?ctx.g(ctx.spItem(p)+'/content',{cache:'no-store'}):p.endsWith('workers.json')?{workers:[]}:/usage(-daily)?\.json$/.test(p)?{workers:{}}:{id:p.includes('one.json')?'one':'two',createdAt:'2026-12-23'};
 vm.runInContext(read('lib/layout21.js'),ctx);ctx.CCProfiles.allowedTab=()=>true;ctx.CCUI={bubbles:()=>''};
 vm.runInContext(workOwner,ctx);
 await ctx.V.command_status();await ctx.X.workFront56({id:'two'});
 assert.equal(Object.hasOwn(writes[0].headers,'If-Match'),false,'creation sends no fabricated eTag');
 assert.deepEqual(stored.front,['two']);assert.equal(stored.version,1);assert.equal(renderCount,1);
 const firstTag=etag;await ctx.X.workFront56({id:'one'});
 assert.equal(writes[1].headers['If-Match'],firstTag);assert.deepEqual(stored.front,['one','two']);assert.equal(stored.version,2);
 stored=null;etag=null;await ctx.V.command_status();race='create';
 await assert.rejects(()=>ctx.X.workFront56({id:'two'}),e=>e.status===409);
 assert.deepEqual(stored.front,['one'],'concurrent creation is not overwritten');
 await ctx.V.command_status();race='update';
 await assert.rejects(()=>ctx.X.workFront56({id:'two'}),e=>e.status===412);
 assert.deepEqual(stored.front,['one'],'concurrent update is not overwritten');
 await ctx.V.command_status();const count=renderCount;corruptRead=true;
 await assert.rejects(()=>ctx.X.workFront56({id:'two'}),/not confirmed/);
 assert.equal(renderCount,count,'read-back failure is not presented as a completed save');
 ctx.CCProfiles.email='someone@example.invalid';const calls=writes.length;
 await assert.rejects(()=>ctx.X.workFront56({id:'one'}),/owner board/);assert.equal(writes.length,calls);
}

(async()=>{await reviewContract();await priorityContract();console.log('Round 56 review corrections: native eligibility and conditional HTTP upload contracts passed. Live Graph acceptance remains a host gate.');})().catch(e=>{console.error(e);process.exitCode=1;});
