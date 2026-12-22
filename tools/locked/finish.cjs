'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(f,'utf8');
const rules=read('RULES.md');
const checks={
  "app.js": {
    "A2": "moreRight",
    "A5": "Action flags across tabs",
    "C4": "Mark blocked",
    "F7": "replace('722','720')",
    "M2": "gscImpr28?.toLocaleString"
  },
  "cc-ui/design39.css": {
    "A3": "justify-content:flex-start!important",
    "A6": "76px + env",
    "6a": "--mail-ink",
    "6b": "[data-main-label]",
    "T1": "#needs34-tools{--accent39:var(--neon39)"
  },
  "cc/jobboard/view.js": {
    "A4": "getElementById('dir').hidden",
    "K13": "Date.parse(R.asOf)"
  },
  "app2.js": {
    "C1": "Emails today at last PC count"
  },
  "app24.js": {
    "C2": "incidentKeys.has"
  },
  "cc-ui/design39.js": {
    "K1": "Closed jobs (",
    "C3": "Event date passed",
    "F9": "table:not(.aging-mini)"
  },
  "app31-results.js":{"I1":"go|personalIdeas|drawer18"},
  "app34.js": {
    "I1": "X.personalIdeas",
    "H1": "item.Quantity+=",
    "L2": "agreementFollow.length",
    "F8": "collection-age",
    "P2": "portals.match",
    "T2": "r.job?.meta?.jobName",
    "M3": "received.get(row.title)"
  },
  "app3.js": {
    "K2": "reportAge: last ? dd(String(last).slice(0,10),t)",
    "K11": "g.label.replace",
    "B1": "M.markers.filter(m=>m.m!==m.v)"
  },
  "app18.js": {
    "K3": "budget",
    "F6": "qbo:'QBO change log'",
    "P1": "Embedded Permit Desk unavailable",
    "P3": "past(i)?'Result needed'"
  },
  "app31-construction.js": {
    "K4": "CCService31.warrantySummary(feed,rows)"
  },
  "app31-service.js": {
    "K5": "Visit report PDF",
    "S5": "materials cost with no labor hours"
  },
  "app21c.js": {
    "K6": "margin_pct>60",
    "S6": "Payment Mix as of"
  },
  "app31-closeout.js": {
    "K7": "Math.min(percent,100)"
  },
  "app27.js": {
    "K8": "aliases={quicktin",
    "K9": "once under All",
    "S4": "Review for closeout"
  },
  "app31-timecards.js": {
    "K10": "!g.holiday&&g.date<=todayYMD()",
    "S2": "pill bad\" data-tone35=\"red\">Overlapping time"
  },
  "app17.js": {
    "K12": "Number(qty).toFixed(2)"
  },
  "app35.js": {
    "S3": "CCMaint.cycles(m.trips)",
    "H2": "Willhoite"
  },
  "cc-ui/ops.js": {
    "S1": "new Set(String(visit.description"
  },
  "cc-ui/finance.js": {
    "B2": "Gross commissions paid this quarter",
    "F4": "row.amounts?.[col]<0",
    "3b": "privateCommissions"
  },
  "app31-sales.js": {
    "L1": "amounts.size===1"
  },
  "app5.js": {
    "F1": "Open invoices in aging detail",
    "T1": "Open full page"
  },
  "app4.js": {
    "F2": "QuickBooks balance, as of",
    "M1": "kpi(pend.length, 'Waiting on you'",
    "4": "boardRead18('finance/qbo/bank-accounts26.json')"
  },
  "app31-billing.js": {
    "F3": "Invoice totals include tax",
    "F5": "sub()==='score'"
  },
  "tools/locked/frame.cjs": {
    "0": "replaced frame"
  }
};
for(const [file,tests] of Object.entries(checks)){
  const code=read(file);
  for(const [id,term] of Object.entries(tests)){
    assert(rules.includes('- R41-'+id+' | '),id);
    assert(code.includes(term),file+' R41-'+id);
  }
}
assert(!/bank-home35|Open-Bank-Feed-Chrome35/.test(['app4.js','app34.js','app35.js','lib/bank26.js'].map(read).join('')));
assert(rules.includes('R41-3a')&&rules.includes('Saturday mornings'));
const clock=require('../../lib/timecards31');
const segment=(job,a,b)=>({work_date:'2026-01-01',job_number:job,clocked_start:'2026-01-01T'+a+':00Z',clocked_end:'2026-01-01T'+b+':00Z'});
const items=clock.groups({id:'sample'},{id:1,rows:[segment('a','09:00','12:00'),segment('a','09:00','12:00'),segment('b','11:00','14:00'),segment('c','10:30','10:30')]});
assert.equal(items.length,2);
assert(items.every(r=>r.overlap&&r.uniqueDayHours===5&&r.visible.length===1));
const ops=require('../../lib/operations21');
const visits=[' Tech One','TECH  one  '].map((name,id)=>({id,department:'Service',people:[{id,name}],scheduled_local:'2026-01-01T09:00'}));
assert.equal(ops.matrix({visits},'Service').length,1);
const source=read('cc-ui/finance.js');
async function verifyDrive(){
  let reads=0;
  const seat={email:'team',owner:()=>true,stable:()=>{}};
  const ctx={CCProfiles:seat,CCOwner22:{tom:'owner',boardIdentity:()=>'owner'},URL,
    g:async(path,opt)=>{reads++;assert(path.startsWith('/me/drive/root:/Omni%20Board%20Private/payroll-2026.json?'));assert.equal(opt.cache,'no-store');if(!path.endsWith('?$select=id,content.downloadUrl'))return {};return {'@microsoft.graph.downloadUrl':'https://sample-my.sharepoint.com/mock'};},
    fetch:async(url,opt)=>{assert.equal(opt.credentials,'omit');assert.equal(opt.cache,'no-store');return {ok:true,json:async()=>({meta:{pulled:'example',expected:2},payslips:[{type:'BONUS'},{type:'COMMISSION',id:'mock',employee:'example',gross:1,pay_date:'2026-01-01'}]})}}};
  vm.runInNewContext(source.slice(source.indexOf('async function privateCommissions'),source.indexOf('V.bonus_commissions =')),ctx);
  assert.equal(await ctx.privateCommissions(2026),null);assert.equal(reads,0);
  seat.email='owner';assert.equal((await ctx.privateCommissions(2026)).slips.length,1);
  seat.stable=()=>{throw Error('seat changed')};await assert.rejects(ctx.privateCommissions(2026),/seat changed/);
}
verifyDrive().then(()=>console.log('Round 41 ownership, overlap, roster and private-drive checks passed.'));

for(const text of ['lastModifiedDateTime,eTag','currentAP()','Board read it:', 'Alvina updated:', 'return count>2','Last good report retained'])assert(source.includes(text),text);

{
 const mail=read('cc-ui/email.js');
 for(const term of ['threadParts','uniqueBody','IntersectionObserver','revokeObjectURL','Show all'])assert(mail.includes(term),term);
 assert(read('app35.js').includes('uniqueBody'));
 const style=read('cc-ui/design39.css');
 assert(style.includes('420px'));assert.equal(style.match(/#F2FF1A/ig).length,1);
 const design=read('cc-ui/design39.js');
 const tone=vm.runInNewContext('('+design.slice(design.indexOf('function tone43('),design.indexOf('function tiles(main)')).trim()+')');
 for(const [input,label,color] of [['-'+String(1),'paid','bad'],['1','paid','good'],['1','overdue','bad'],['1','due soon','watch'],['1','in progress','progress'],['1','count','neutral']])assert.equal(tone(input,label),color);
 // R45 A2-A6 supersede the old single-period half-paid comparison.
 for(const token of ['r.slips.filter(v=>v.date<=today)','checks.filter(s=>s.date>today)',"r.paid?'Part paid':'Not paid'","r.delta=r.slips.length?",'sum(future.map(s=>s.gross))'])assert(source.includes(token),token);
 for(const t of ['weeklyCards','Bank balance / WaFd','Not explained yet','Left after scheduled payments','bridge43','commission','jobPaidSnapshots'])assert(source.includes(t),t);
 assert(read('cc-ui/ops.js').includes("ui.Stats(tiles.join('')) + schedule"));
 assert(read('app24.js').includes('resolvedQueue'));
}

// R44. Verify an inline image is bound to the matching source attachment.
{
 const sig=require('../../lib/signature.js');
 const html='<div id="Signature">Tom Mitchell<img src="cid:logo"></div>';
 const file={contentId:'logo',isInline:true,contentType:'image/png',name:'logo.png',contentBytes:'iVBORw0KGgoAAAANSUhEUg=='};
 assert.equal(sig.usable(html,[]),'');
 assert.equal(sig.usable(html,[{...file,contentId:'wrong'}]),'');
 assert.equal(sig.usable(html.replace('cid:logo','https://invalid.test/pixel'),[file]),'');
 assert.equal(sig.usable(html.replace('<img','<img width="1"'),[file]),'');
 assert.equal(sig.usable(html,[file]),html);
 assert.equal(sig.filesFor(html).length,1);
 assert(sig.preview(html).includes('data:image/png;base64,'));
 assert(!read('cc-ui/design39.js').includes('suggest39')&&!read('cc-ui/email.js').includes('suggest39'));
 assert(read('app24.js').includes('index+1<list.length'));
 for(const text of ['source.checks?.every(Boolean)','Fix in BuildOps','openPeriods(table)','data-commission44','payouts','r.building'])assert(read('cc-ui/finance.js').includes(text),text);
}

{
 const finance=read('cc-ui/finance.js');
 assert(finance.includes('Old invoices, not counted')&&finance.includes('!r.reported&&j.total>0'));
 const pc='C:/OmniAgent/finance-data/commissions43.py';
 if(fs.existsSync(pc)){
  const py=read(pc);
  for(const term of ['2027-01-15','sources(False,True)','amountPreTaxQuoted','abs(targetSum)*.02','2026-08-15','frozenOver','maintenanceTemplateId','missingReport','Old invoice, commission already paid','warranty','sum(sums.values())+held==total'])assert(py.includes(term),term);
 }
}

{
 const cc=read('cc-ui/finance.js'),mail=read('cc-ui/email.js');
 assert(cc.includes('people.map(headerName)')&&cc.includes('sum(Object.values(owed))!==sum(rows.filter'));
 assert(!mail.includes('chance to review the')&&!mail.includes('Where do we stand on')&&mail.includes('threadDraft44'));
 const follow=require('../../lib/sales31.js');
 assert.equal(follow.body({job:'Folder only'}),'');
 assert.equal(follow.body({draft:{body:'Text without a source'}}),'');
 assert.equal(follow.body({conversationId:'x',draft:{conversationId:'y',body:'Wrong thread'}}),'');
}
