const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('app5.js','utf8'),start=source.indexOf('async function fieldDropPhotos1204'),end=source.indexOf('function fieldMedia1204',start);
assert(start>=0&&end>start);
const target={id:'report-record',visit_id:'visit-true',job_no:'9260395',date:'2026-12-16'};
async function read(photos,report=target,mode='service'){
  const ctx={URL,fieldDropManifests15:new Map(),spJSON:async()=>({photos})};
  vm.createContext(ctx);vm.runInContext(source.slice(start,end),ctx);
  return ctx.fieldDropPhotos1204(report,mode);
}
async function propagated(report,kind='service'){
  const app=fs.readFileSync('app17.js','utf8'),from=app.indexOf('async function visitReports17('),to=app.indexOf('V.service_reports=',from);
  const job={jobId:'job',jobNumber:'9260395',jobType:kind};
  const ctx={todayYMD:()=>'2026-12-23',reportForms:async()=>new Map(),boardRead18:async()=>({}),CCUI:{headerFacts:()=>'',bubbles:()=>'',PhotoBox:html=>'<div class="photo-box53">'+html+'</div>',shortDate:v=>v},L:{serviceIndex17:async()=>({reports:[report]})},reportJob17:()=>job,X:{},window:{},dayS:v=>v,
    esc:v=>String(v??'').replaceAll('&','&amp;').replaceAll('"','&quot;'),source1204:()=>''};
  vm.createContext(ctx);vm.runInContext(app.slice(from,to),ctx);
  const html=await ctx.visitReports17(kind),match=html.match(/data-visit-photos27="([^"]*)"/);
  assert(match,'Actual report renderer must emit lazy photo metadata');
  return JSON.parse(match[1].replaceAll('&quot;','"').replaceAll('&amp;','&'));
}
(async()=>{
  const file='2026-12-16_9260395_svc_01.jpg',unknown={id:'report-record',job_no:'9260395',date:'2026-12-16'};
  for(const kind of ['service','maintenance','construction']){
    for(const alias of ['visit_id','visitId']){
      const metadata=await propagated({id:'report-record',[alias]:'visit-true',date:target.date},kind);
      assert.equal(metadata[alias],'visit-true');assert.equal(metadata.id,'report-record');
      if(kind!=='construction')assert.equal((await read([{file,visit_id:'visit-true'}],metadata))[0].photoScope,'visit');
    }
    const metadata=await propagated({id:'report-record',date:target.date},kind);
    assert(!('visit_id' in metadata));assert(!('visitId' in metadata));
    assert.equal((await read([{file,visit_id:'visit-true'}],metadata))[0].photoScope,'job-day');
  }
  for(const targetAlias of ['visit_id','visitId'])for(const photoAlias of ['visit_id','visitId']){
    const report={...unknown,[targetAlias]:'visit-true'};
    assert.equal((await read([{file,[photoAlias]:'visit-true',reportId:'different-report'}],report))[0].photoScope,'visit');
    assert.equal((await read([{file,[photoAlias]:'other-visit',reportId:'report-record'}],report)).length,0);
  }
  // Neither report.id nor photo.reportId can substitute for an explicit target visit.
  assert.equal((await read([{file,visit_id:'report-record'}],unknown))[0].photoScope,'job-day');
  assert.equal((await read([{file,visit_id:'visit-true'}],unknown))[0].photoScope,'job-day');
  assert.equal((await read([{file,visit_id:'visit-true',reportId:'report-record'}],unknown))[0].photoScope,'report');
  assert.equal((await read([{file,reportId:'report-record'}]))[0].photoScope,'report');
  assert.equal((await read([{file,reportId:'different-report'}],unknown))[0].photoScope,'job-day');
  assert.equal((await read([{file,visit_id:'a',visitId:'visit-true'}])).length,0);
  const conflicting=await propagated({...unknown,visit_id:'a',visitId:'visit-true'});
  assert.equal(conflicting.visit_id,'a');assert.equal(conflicting.visitId,'visit-true');
  assert.equal((await read([{file,reportId:'report-record'}],conflicting)).length,0);
  assert.equal((await read([{file,visit_id:'visit-true',visitId:'visit-true'}]))[0].photoScope,'visit');
  for(const badFile of ['2026-12-16_9260396_svc_01.jpg','2026-12-15_9260395_svc_01.jpg']){
    assert.equal((await read([{file:badFile,visit_id:'visit-true'}],unknown)).length,0);
  }
  assert.equal((await read([{file:'2026-12-16_26119_fr_abcdef_01.jpg'}],{id:'abcdef-full-report',job_no:'26119',date:'2026-12-16'},'field'))[0].photoScope,'report');
  const url='https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/photo.jpg';
  assert.equal((await read([],{...target,photos:[{url,visit_id:'other-visit'}]})).length,0);
  assert.equal((await read([],{...target,photos:[{url,visitId:'visit-true'}]}))[0].photoScope,'visit');
  if(process.argv[2]){
    const manifest=JSON.parse(fs.readFileSync(process.argv[2],'utf8'));
    assert.equal(manifest.photos.length,1);assert.equal(manifest.photos[0].visit_id,'visit-true');
    const metadata=await propagated({...unknown,visit_id:'visit-true'});
    assert.equal((await read(manifest.photos,metadata))[0].photoScope,'visit');
    assert.equal((await read(manifest.photos,unknown))[0].photoScope,'job-day');
    assert.equal((await read(manifest.photos,{...unknown,visitId:'other-visit'})).length,0);
  }
  console.log('PASS actual app17 metadata to app5: visit aliases, report scope, unknown-target job/day fallback, conflicts and mismatches'+(process.argv[2]?'; installed writer manifest compatibility':''));
})().catch(error=>{console.error(error);process.exitCode=1});
