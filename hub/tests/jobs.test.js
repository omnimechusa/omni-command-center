import {buildMaintenance,quoteProjection,createMaintenanceCandidate} from '../src/jobs/maintenance.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildServiceIndex} from '../src/jobs/service-index.mjs';
import {validateServiceIndex,validateManifest} from '../src/jobs/contracts.mjs';
import {catalog} from '../src/jobs/catalogs.mjs';
import {createRunner,eligibleForCutover,healthStatus} from '../src/jobs/runtime.mjs';
import {JobBlocked} from '../src/jobs/errors.mjs';
import {externalReaders} from '../src/jobs/external-readers.mjs';
import {extractAging,extractBalance,invoiceAging,classMargins,attachCredits,money} from '../src/jobs/qbo.mjs';
import {servicePhotoName,fieldPhotoName,mergeManifest,nearDuplicate,explicitVisit,servicePhotoBatch,fieldMediaIndex} from '../src/jobs/photos.mjs';
import {gateStatus,gateFromSources,buildDayplan,detectChanges} from '../src/jobs/shifts.mjs';
import {renderWrapup,validatePublishedWrapup} from '../src/jobs/wrapup.mjs';
import {createJobs,registerTimers,csvRows,paths} from '../src/jobs/integration.mjs';
const now='2026-12-17T02:00:00Z';
test('service v61 keys, nulls, department classification and Pacific dates',()=>{
 const result=validateServiceIndex(buildServiceIndex({updatedAt:now,jobs:[{id:'job',customIdentifier:'9260001',departments:[{name:'Commercial Construction'}]},{id:'m',customIdentifier:'M1',serviceAgreementId:'agreement'}],visits:[{id:'visit',jobId:'job',startTime:Date.parse('2026-12-17T02:00:00Z')/1000,technicianReport:{text:'Unicode \u2603'}}]}));
 assert.equal(result.jobs[0].projectId,null);assert.equal(result.jobs[0].jobType,'construction');assert.equal(result.jobs[1].jobType,'maintenance');assert.deepEqual(result.jobs[0].visitDates,['2026-12-16']);assert.equal(result.reports[0].text,'{"text": "Unicode \\u2603"}');assert(!Object.hasOwn(result.reports[0],'visit_id'));
 assert.throws(()=>validateServiceIndex({...result,extra:true}),/service.index_(?:contract|schema_invalid)/);
});
test('catalog refuses duplicate/unstable/partial pages and arbitrary endpoints',async()=>{
 const pages=[{items:[{id:'a'}],totalCount:2},{items:[{id:'b'}],totalCount:2}];let i=0;assert.equal((await catalog(async()=>pages[i++],'/v1/projects')).length,2);
 await assert.rejects(catalog(async()=>({items:[],totalCount:2}),'/v1/jobs'),/catalog_incomplete/);
 await assert.rejects(catalog(async()=>({items:[{id:'a'}],totalCount:2}),'/v1/jobs'),/catalog_duplicate/);
 await assert.rejects(catalog(async()=>({items:[]}),'/v1/../../write'),/endpoint_invalid/);
});
function harness(stage=async()=>{},extra={}){const data=new Map(),health=[],delays=[];return {data,health,delays,run:createRunner({lease:{runExclusive:async(k,fn)=>fn()},state:{get:async k=>data.get(k),put:async(k,v)=>data.set(k,v)},health:{record:async(k,v)=>health.push(v)},publisher:{stage},sleep:async n=>delays.push(n),now:()=>new Date(now),...extra})};}
const job=(build=async()=>({rows:1,outputs:[{path:'approved.json',value:{id:'real'},validate:()=>{}}]}))=>({id:'candidate',paths:['approved.json'],build});
test('timer retries three times, freezes stage bytes, persists idempotency and lastGood',async()=>{
 let stages=0,builds=0;const hashes=[];const h=harness(async batch=>{hashes.push(batch.outputs[0].sha256);if(++stages<4)throw Error('private token NEVER LOG');});
 const j=job(async()=>{builds++;return {outputs:[{path:'approved.json',value:{build:builds},validate:()=>{}}]};});
 const first=await h.run(j,'scheduled-1');assert.equal(first.status,'staged');assert.equal(first.attempts,4);assert.equal(builds,1);assert.equal(new Set(hashes).size,1);assert.deepEqual(h.delays,[1000,2000,4000]);assert.equal((await h.run(j,'scheduled-1')).status,'duplicate');assert.equal(stages,4);
 const bad=await h.run(job(async()=>{throw Error('SECRET');}),'scheduled-2');assert.equal(bad.status,'failed');assert.equal(bad.error,'job_failed');assert.equal(h.data.get('jobs/candidate').lastGood,new Date(now).toISOString());assert(!JSON.stringify(bad).includes('SECRET'));
});
test('validation and fencing block publication; health failure does not undo good output',async()=>{
 let stages=0;const h=harness(async()=>{stages++;});const result=await h.run(job(async()=>({outputs:[{path:'forbidden.json',value:{},validate:()=>{}}]})),'x');assert.equal(result.error,'output_path_not_allowlisted');assert.equal(stages,0);
 const failedHealth=harness(async()=>{},{health:{record:async()=>{throw Error();}}});assert.equal((await failedHealth.run(job(),'one')).healthPending,true);assert.equal((await failedHealth.run(job(),'one')).status,'duplicate');
});
test('two real-source comparisons alone cannot authorize cutover',()=>{
 assert.equal(eligibleForCutover([{actual:true,match:true},{actual:true,match:true}]),false);
 const proof={actual:true,published:true,match:true,schemaValid:true,sourceAsOf:now,outputHashes:{'a.json':'hash'}};
 assert.equal(eligibleForCutover([{...proof,pcRunId:'a',hubRunId:'1'},{...proof,pcRunId:'b',hubRunId:'2'}]),true);
 assert.equal(healthStatus({lastGood:now},3600000,new Date('2026-12-17T05:00:00Z')).red,true);assert.equal(healthStatus({lastGood:'invalid'},3600000,new Date(now)).red,true);assert.equal(healthStatus({lastRun:now,error:'failed',firstFailureAt:now},3600000,new Date(now)).alertEligible,false);
});
test('KV-only QBO rotation is locked, persisted before GET and no PC/file APIs exist',async()=>{
 const events=[],values={'qbo-client-id':'id','qbo-client-secret':'secret','qbo-realm-id':'realm','qbo-refresh-token':'old'};
 const {qbo}=externalReaders({qboPCOverlapApproved:true,secrets:{getSecret:async key=>({value:values[key]}),setSecret:async(key,value)=>{assert.equal(key,'qbo-refresh-token');assert.equal(value,'rotated');events.push('persist');}},lease:{runExclusive:async(key,fn)=>{events.push(key);return fn();}},fetcher:async(url,options)=>{
  if(url.includes('/tokens/bearer')){assert.equal(options.method,'POST');events.push('refresh');return {ok:true,json:async()=>({access_token:'ACCESS',refresh_token:'rotated'})};}
  assert.equal(options.method,'GET');assert(events.includes('persist'));events.push('GET');return {ok:true,json:async()=>({Header:{}})};
 }});
 await qbo.withSession(r=>r.getReport('BalanceSheet',{}));assert.deepEqual(events,['qbo-token-refresh','refresh','persist','GET']);
 const blocked=externalReaders({secrets:{},lease:{}});await assert.rejects(blocked.qbo.withSession(()=>{}),/overlap_not_coordinated/);
});
test('KV persistence failure stops accounting GET and unsafe QBO routes are refused',async()=>{
 let gets=0;const {qbo}=externalReaders({qboPCOverlapApproved:true,lease:{runExclusive:async(k,fn)=>fn()},secrets:{getSecret:async()=>({value:'fixture'}),setSecret:async()=>{throw Error();}},fetcher:async(url,opts)=>{if(opts.method==='GET')gets++;return {ok:true,json:async()=>({access_token:'a',refresh_token:'b'})};}});
 await assert.rejects(qbo.withSession(r=>r.getReport('BalanceSheet',{})),/not_persisted/);assert.equal(gets,0);
});
test('BuildOps exposes only constrained GETs and auth POST; secret material is not returned',async()=>{
 const calls=[];const readers=externalReaders({secrets:{getSecret:async key=>({value:key==='buildops-tenant-live'?'tenant':'secret'})},fetcher:async(url,options)=>{calls.push([url,options.method]);return {ok:true,json:async()=>url.endsWith('/token')?{access_token:'PRIVATE',expires_in:9000}:{items:[],totalCount:0}};}});
 assert.deepEqual(await readers.buildOps.get('/v1/opportunities?page=0&page_size=1'),{items:[],totalCount:0});assert.equal(calls[0][1],'POST');assert.equal(calls[1][1],'GET');await assert.rejects(readers.buildOps.get('https://attacker/'),/route_refused/);
});
test('aging, invoice-only buckets, credits and bank book cash preserve v61 distinctions',()=>{
 const report={Columns:{Column:[{ColTitle:'Name'},{ColTitle:'Current'},{ColTitle:'61-90'},{ColTitle:'Total'}]},Rows:{Row:[{Header:{ColData:[{value:'Customer'}]},Summary:{ColData:[{value:''},{value:'100'},{value:'20'},{value:'120'}]}},{group:'GrandTotal',Summary:{ColData:[{value:''},{value:'100'},{value:'20'},{value:'120'}]}}]}};
 assert.equal(extractAging(report,'over60').over60,20);assert.equal(extractAging(report,'over60').total,120);assert.equal(extractAging(report,'over60').check,true);
 const detail={Columns:{Column:['Type','Due Date','Open Balance','Customer'].map(ColTitle=>({ColTitle}))},Rows:{Row:[{type:'Data',ColData:['Invoice','2026-09-01','100','C'].map(value=>({value}))},{type:'Data',ColData:['Payment','2026-09-01','-20','C'].map(value=>({value}))}]}};
 assert.equal(invoiceAging(detail,'2026-12-16').invoiceDetailTotal,100);assert.equal(invoiceAging(detail,'2026-12-16').over60,100);
 assert.deepEqual(attachCredits([{name:'C',total:100,over60:100}],[{UnappliedAmt:10,CustomerRef:{name:'C'}}],[{Balance:5,CustomerRef:{name:'C'}}])[0].credits,15);
 const balance={Rows:{Row:[{Header:{ColData:[{value:'Bank Accounts'}]},Rows:{Row:[{type:'Data',ColData:[{value:'Checking'},{value:'200'}]},{type:'Data',ColData:[{value:'Payments to deposit'},{value:'50'}]}]}}]}};
 assert.equal(extractBalance(balance).bookCash,200);assert.equal(extractBalance(balance).paymentsToDeposit,50);
});
test('class margin invalid period and unreconciled gross profit fail closed',()=>{
 const report={Header:{ReportBasis:'Cash',StartPeriod:'2026-12-01',EndPeriod:'2026-12-16'}};assert.throws(()=>classMargins(report,'2026-12-01','2026-12-16'),/basis_or_period/);
});
test('photo legacy names, explicit relations, manifest order and large hash safety',()=>{
 assert.equal(servicePhotoName({taken:'2026-12-16',job:'9260001',counter:1,id:'attachment'}),'2026-12-16_9260001_svc_01.jpg');assert.equal(fieldPhotoName({taken:'2026-12-16',project:'26119',report:'abcdef-uuid',ordinal:2}),'2026-12-16_26119_fr_abcdef_02.jpg');
 assert.equal(explicitVisit({visitId:'a',visit_id:'b'}),null);assert.equal(explicitVisit({id:'attachment',reportId:'report'}),null);assert.equal(explicitVisit({visit_id:'explicit'}),'explicit');
 assert.equal(nearDuplicate('18446744073709551615',['18446744073709551614']),true);assert.throws(()=>nearDuplicate(Number.MAX_SAFE_INTEGER+2,[]),/hash_precision/);
 const old={file:'old.jpg',job:'job',taken:'2026-12-16',src:'job attachment'},fresh={file:'new.jpg',job:'job',taken:'2026-12-15',src:'job attachment',visit_id:'real'};
 const m=mergeManifest({oldPhotos:[old],newPhotos:[fresh],contactSheets:[],since:1,now});assert.equal(m.photos[0].file,'old.jpg');assert.equal(m.photos[1].visit_id,'real');assert.equal(m.photos[1].n,2);assert(!Object.hasOwn(old,'n'));assert.equal(m.newThisRun,1);assert.equal(validateManifest(m),m);
});
test('photo exporter refuses unproven public source before network or image processing',async()=>{await assert.rejects(servicePhotoBatch({sourceProof:{actual:false}}),/not_proven/);await assert.rejects(servicePhotoBatch({sourceProof:{actual:true,publicEndpoint:'/verified',complete:true}}),/codec_not_proven/);});
test('media index preserves PC texts and report/photo attribution with no inferred visit',async()=>{
 const m=await fieldMediaIndex({reports:[{id:'report',date:'2026-12-16',job_no:'26119',photos:[{name:'one.jpg',webUrl:'https://example.test/image'}]}],files:[],crewTexts:{'26119|2026-12-16':[{text:'original PC source'}]},textStatus:'old backup as of source date',now,cutoff:'2026-12-01'});
 assert.equal(m.docs['26119|2026-12-16'].photos[0].reportId,'report');assert.equal(m.docs['26119|2026-12-16'].texts[0].text,'original PC source');assert(!Object.hasOwn(m.docs['26119|2026-12-16'].photos[0],'visit_id'));
});
test('gates fail open for stale/missing/incomplete sources and keep prior baseline',()=>{
 assert.equal(gateStatus(null,now).has_work,true);assert.equal(gateStatus({checked_at:'2026-12-16T20:00:00Z',complete:true,has_work:false},now).has_work,true);assert.equal(gateStatus({checked_at:now,complete:true,has_work:false},now).has_work,false);
 const baseline={source:{a:'hash'}};assert.deepEqual(gateFromSources({sources:[],baseline,now}).baseline,baseline);
 const source={id:'source',complete:true,checkedAt:now,files:[{id:'a',fingerprint:'hash'}]};assert.equal(gateFromSources({sources:[source],baseline,now}).gate.has_work,false);source.files[0].fingerprint='changed';assert.equal(gateFromSources({sources:[source],baseline,now}).gate.has_work,true);assert.equal(detectChanges({complete:true,files:[]},{a:'old'}).changes[0].kind,'removed');
});
test('dayplan follows explicit existing day/month rules and missing gate runs',()=>{
 const plan=buildDayplan({timezone:'America/Los_Angeles',shifts:{morning:'05:30'},jobs:[{job:'permit-check',shift:'morning',days:[2],gate:'permits'},{job:'quarterly-financing',shift:'morning',days:[2],months:[1],scheduled_work:true}]},{},now);
 assert.equal(plan.date,'2026-12-16');assert.equal(plan.jobs.length,1);assert.equal(plan.jobs[0].has_work,true);assert.equal(plan.jobs[0].blocked,true);
});
export const wrapFixture={asof:'2026-12-16',_today:'2026-12-16',week:'Week fixture',prepared:'Prepared fixture',jobs:[{job:'26119',crew:'Crew',s:'new',label:'New',r:'ok',rl:'Ready'}],grid:[{name:'Crew',days:[{j:'26119',t:'Site',new:true}]}],days:['MON'],upcoming:[],lists:[{who:'Tom',items:[['Do work',1,'2026-12-16']]}],ready:[],needs:[],orders:[],permits:[],leads:[],notes:[],mat_kind:{},sources:'Actual sources required'};
test('wrapup renders all legacy sections, keeps list markers and requires score before publication',()=>{
 const html=renderWrapup(wrapFixture,{today:'2026-12-16',listBase:'https://example.test/Lists/'});assert(html.includes('NEXT WEEK ON THE BOARD'));assert(html.includes('SITE READINESS'));assert(html.includes('HOW WE&#x27;RE SCORED'));assert(html.includes('<!--LISTS-START-->'));assert(!html.includes('ZZLINKZZ'));assert.throws(()=>validatePublishedWrapup(html),/publish_contract/);assert.throws(()=>renderWrapup(wrapFixture,{today:'2026-12-20',listBase:'https://example.test/Lists/'}),/stale_data/);validatePublishedWrapup(renderWrapup(wrapFixture,{today:'2026-12-16',listBase:'https://example.test/Lists/',scoreHTML:'<div>TEAM SCORE</div>'}));
});
test('CSV and timer registration preserve configuration with no default enabled jobs',()=>{
 assert.equal(csvRows('"Job/Project #","Report dept"\r\n"26119","Commercial, Construction"')[0]['Report dept'],'Commercial, Construction');assert.throws(()=>csvRows('a\n"broken'),/unclosed/);
 const registered=[];const app={timer:(id,spec)=>registered.push({id,spec})};registerTimers(app,{run:()=>{},jobs:[{id:'service-index'}],schedules:{}});assert.equal(registered.length,0);
 registerTimers(app,{run:()=>{},jobs:[{id:'service-index'}],schedules:{'service-index':'0 0 * * * *'},enabled:['service-index']});assert.equal(registered[0].spec.runOnStartup,false);assert.equal(registered[0].spec.useMonitor,true);assert.equal(paths.service,'Open Construction Projects/Claude outputs/boards/service/jobs-index.json');assert.equal(createJobs({}).length,5);
});

test('actual PC maintenance transforms retain overdue/PO/quarter/agreement and quote rules',()=>{
 const jobs=[{id:'j',customIdentifier:'9260001',serviceAgreementId:'a',status:'Scheduled',dueDate:'2026-12-01',departments:[{id:'service',name:'Commercial Service'}]}];
 const value=buildMaintenance({jobs,visits:[],agreements:[{id:'a',startDate:'2026-12-01',endDate:'2027-01-01'}],agreementTypes:[],purchaseOrders:[{jobId:'j',status:'Void'}],today:'2026-12-16',updatedAt:now});
 assert.equal(value.trips.docs.j.lane,'late');assert.equal(value.trips.docs.j.ordered,false);assert.equal(value.trips.docs.j.needsOrder,true);assert.equal(value.trips.docs.j.inThisQ,true);assert.equal(value.agreements.docs.a.isNew,true);assert.equal(value.agreements.docs.a.expiring,true);
 const quotes=quoteProjection({jobs,quotes:[{id:'keep',status:'Sent',departmentId:'service'},{id:'skip',status:'Draft',departmentId:'service'}],updatedAt:now});assert.deepEqual(Object.keys(quotes.docs),['keep']);
});

test('parallel jobs/visits GETs share one in-memory BuildOps auth request',async()=>{
 let auth=0,gets=0;const readers=externalReaders({secrets:{getSecret:async()=>({value:'fixture'})},fetcher:async(url,options)=>{if(url.endsWith('/auth/token')){auth++;return {ok:true,json:async()=>({access_token:'private',expires_in:9000})};}gets++;return {ok:true,json:async()=>({items:[],totalCount:0})};}});
 await Promise.all([readers.buildOps.get('/v1/jobs?page=0&limit=100'),readers.buildOps.get('/v1/visits?page=0&page_size=100')]);assert.equal(auth,1);assert.equal(gets,2);
});

test('broader maintenance candidate uses actual public catalogs and PC Pacific today without enabling a timer',async()=>{
 const queried=[],responses={'jobs':[{id:'j',customIdentifier:'9260001',serviceAgreementId:'a',status:'Scheduled',dueDate:'2026-12-16'}],'visits':[],'service-agreements':[{id:'a'}],'service-agreement-types':[],'purchase-orders':[],'quotes':[]};
 const candidate=createMaintenanceCandidate({buildOps:{async get(route){queried.push(route);const rows=responses[route.match(/^\/v1\/([^?]+)/)[1]];return {items:rows,totalCount:rows.length};}}});
 const built=await candidate.build({now:'2026-12-17T02:00:00Z'});assert.equal(queried.length,6);assert.equal(built.outputs.length,4);assert.equal(built.outputs[0].value.docs.j.inThisQ,true);assert.equal(built.outputs[0].value.updatedAt,'2026-12-17T02:00:00+00:00');assert(candidate.paths.every(p=>p.startsWith('Open Construction Projects/Claude outputs/boards/maint/')));assert(!candidate.paths.some(p=>p.endsWith('/callbacks.json')));
});

test('QBO whitespace money is absent, invalid calendar dates stay unbucketed',()=>{
 assert.equal(money('   '),null);assert.equal(money('$ '),null);
 const report={Columns:{Column:['Type','Due Date','Open Balance','Customer'].map(ColTitle=>({ColTitle}))},Rows:{Row:[{type:'Data',ColData:['Invoice','2026-02-31','10','C'].map(value=>({value}))}]}};
 assert.equal(invoiceAging(report,'2026-12-16').buckets.Unbucketed,10);
});
test('QBO candidate requests the PC Pacific business date at an evening UTC boundary',async()=>{
 const {shared}=await import('./fixtures/qbo-legacy28.mjs');
 const dates=[];const candidate=createJobs({shared:await shared(),qbo:{withSession:async callback=>callback({getReport:async(name,params)=>{dates.push(params.report_date);throw new JobBlocked('test_stop_before_reports');}})}}).find(j=>j.id==='qbo-finance');
 await assert.rejects(candidate.build({now:'2026-12-17T03:00:00Z'}),/test_stop/);assert.deepEqual(dates,['2026-12-16']);
});
