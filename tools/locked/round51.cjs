'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=p=>fs.readFileSync(p,'utf8');
const check=(p,...keys)=>keys.forEach(k=>assert(read(p).includes(k),p+' '+k));
const ctx={window:{},esc:String,todayYMD:()=> '2026-12-23'};
vm.runInNewContext(read('cc-ui/core.js'),ctx);
const ui=ctx.window.CCUI;
assert.equal(ui.displayDates('Due 2026-12-22 / 2018-01-30'),'Due Tue 12/22 / Tue 1/30/18');
assert.equal(ui.shortDate('2026-12-22',true),'Tue 12/22/26');
const tc=require('../../lib/timecards31.js');
function lunches(spans){
 const rows=spans.map(([a,b,job_number],id)=>({id,job_number,work_date:'2026-12-22',clocked_start:new Date(a*60000).toISOString(),clocked_end:new Date(b*60000).toISOString()}));
 return tc.groups({id:'p'},{id:'day',rows}).filter(x=>x.possibleMissedLunch).length;
}
assert.equal(lunches([[0,300,'1'],[300,400,'Holiday']]),0);
assert.equal(lunches([[0,170,'1'],[170,301,'2']]),1);
assert.equal(lunches([[0,170,'1'],[200,500,'2']]),0);
assert.equal(lunches([[0,165,'1'],[120,300,'2']]),0);
check('app24.js','incidentName','jobNames','repair-approvals','repair-results','Power Automate denied read access','Approval needed','g.alert');
check('app24.js','task.due<=todayYMD()','core.salesNeeds(bids,todayYMD())');
check('app34.js','days1204(todayYMD(),-60)','command-cleared','DONE|DECISION','Later completion');
check('cc-ui/design39.js','job.card.dataset.jobStatus','closed.open=false','data-ar-note','Instagram and Facebook','logo33');
check('cc-ui/board.js','cardFacts','admin','kpis','table,li');
check('tools/pc27/buildops_ui.py',"event_types(timecards","row['event_type']","Non-job time");
check('app17.js','CCUI.PhotoBox','No visit coverage','data-visit-body','reportViewport','getComputedStyle');
check('app27.js','Old POs to close out','90*86400000','old:()=>table(oldRows)');
check('cc-ui/design39.css','[data-form-id]','[data-field-thumb]','[data-x=fieldPhoto1204][hidden]{display:none!important}','[data-command-task]','drawer-panel18 .addrow');
check('cc-ui/email.js','Find contact','No contact on file','No email found','greeting(card.dataset.given)');
check('app31-sales.js','Bid thread','Job folder','BuildOps');
check('app18.js','checkedPortal','portalState','data-hours-over','data-cost-over');
check('app2.js','mailMeta34','pc26?.received');
check('app.js','paintedAt','cached.person','routeGeneration33','socialViews28==null');
check('cc-ui/finance.js','Unpaid share');
for(const line of read('RULES.md').split('\n'))if(line.includes(' | OPEN | '))assert(line.includes('R51 L1'));
for(const id of 'ABCDEFGHIJKL')check('RULES.md','- R51-'+id+' |');
const pc='C:/OmniAgent/';
if(fs.existsSync(pc+'incidents/repair_requests.py')){
 check(pc+'incidents/repair_requests.py','finishedAt','approvedAt','next_shift','repair-requests','shift_result');
 check(pc+'private/buildops-forms40/forms_refresh.py','range(2)','monotonic()+60','BuildOps is signed out','BuildOps page was slow');
 check(pc+'runner/src/ideas_pipeline.py','skippedSources');
 check(pc+'runner/src/reply_pipeline.py','quoted verbatim','direct question');
 check(pc+'manager-kpis/manager_kpis.py','PO before buying','Billing handoff','Progress billings on time');
 const plan=process.env.USERPROFILE+'/Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs/gate/dayplan.json';
 if(fs.existsSync(plan)){
  const names=vm.runInNewContext('('+read('app24.js').split('const jobNames=')[1].split(';')[0]+')');
  for(const row of JSON.parse(read(plan).replace(/^\uFEFF/,'')).jobs)assert(names[row.job],'Unknown scheduled job '+row.job);
 }
 for(const name of ['final','service-final','construction-final']){
  const log=pc+'local/proof/51/'+name+'.log';
  if(fs.existsSync(log))assert.doesNotMatch(read(log).replace(/\0/g,''),/^ISO |^routeError/m);
 }
}
console.log('Round 51 date, work intervals, source, route and privacy contracts passed.');
