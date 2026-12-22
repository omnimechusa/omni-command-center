'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
require('../../lib/maint.js');
const day='2026-12-21',due=n=>new Date(Date.parse(day)+864e5*n).toISOString().slice(0,10);
for(const [n,color] of [[16,'green'],[15,'amber'],[11,'amber'],[10,'red'],[0,'red'],[-1,'red']]){
 assert.equal(CCMaint.cycle({due:due(n)},day).color,color);
}
const row={agreementId:'a',due:day,visits:[{status:'Scheduled',date:due(20)}]};
assert.equal(CCMaint.cycle(row,day).color,'green');
assert.equal(CCMaint.cycle({visits:[{status:'Unassigned',date:day}],due:day},day).color,'red');
assert.equal(CCMaint.cycle({},day).reason,'No due date');
for(const n of [1,2]){
 const moved={...row,history:{old:day,new:due(n),moved:true}};
 assert.equal(CCMaint.cycle(moved,day).color,'red');
 assert.equal(CCMaint.cycle({...moved,lane:'done'},day),null);
}
const later={agreementId:'a',due:due(1),lane:'done',kind:'Maintenance'};
assert.equal(CCMaint.cycles([row,later],day).older.length,1);
for(const kind of ['Warranty On Maintenance','Service Call'])assert.equal(CCMaint.cycles([row,{...later,kind}],day).older.length,0);
assert.equal(CCMaint.cycles([row,{...later,agreementId:'b'}],day).older.length,0);
for(const active of [true,false])assert.equal(CCMaint.cycles([{...row,skip:{active}}],day).skipped.length,Number(active));

const ops=read('cc-ui/ops.js'),dispatch={};
vm.runInNewContext(ops.slice(ops.indexOf('function dispatchNotice('),ops.indexOf('function weekOnly(')),dispatch);
const week={source_updated_at:day+'T19:05:41-08:00',weeks:Array.from({length:7},()=>[])};
assert.match(dispatch.dispatchNotice(week,new Date(day+'T23:00:00-08:00')),/Last updated 7:05 PM/);
assert.match(dispatch.dispatchNotice(week,new Date(due(1)+'T05:30:00-08:00')),/unavailable/);
assert.match(dispatch.dispatchNotice({...week,calendarFailed:true},new Date(day+'T12:00:00-08:00')),/unavailable/);
assert.match(dispatch.dispatchNotice({...week,weeks:[]}),/unavailable/);
const finance=read('cc-ui/finance.js'),ctx={structuredClone};
vm.runInNewContext(finance.slice(finance.indexOf('  const payKeys='),finance.indexOf('  function weeklyCards'))+
 finance.slice(finance.indexOf('  function billingSummary'),finance.indexOf('  function creditSummary')),ctx);
const ap={days:[{date:day,entries:[{date:day,vendor:'Backup PR'}]}]};
assert.match(ctx.reconcile(ap,null).notes[0],/Estimate/);
const raw={days:[{date:day,entries:[{date:day,vendor:'Direct deposit (PR)'}]}]};
for(const w of [null,{weeks:[],replacesApRows:[]}]){
 const c=ctx.reconcile(raw,w);assert.match(c.notes[0],/retained/);assert.deepEqual(c.days,raw.days);
}
assert(finance.includes('source?.schema===2')&&finance.includes('last?.epoch===epoch'));
const bill=ctx.billingSummary({invoices:[{date:day,number:'test'},{date:day,number:'a'},{date:due(1),number:'b'}],drafts:[{date:day}]},day);
assert.deepEqual([bill.sent.length,bill.ahead.length,bill.drafts.length],[1,1,1]);
const command=read('app6.js'),facts={};
vm.runInNewContext(command.slice(command.indexOf('function taskInfo'),command.indexOf('async function glance6')),facts);
const item=facts.taskInfo({id:'t',dueDateTime:{dateTime:day}},{history:{},ideas:new Set(),queue:new Map()});
assert.equal(item.original,day);assert.equal(item.idea,false);
assert.equal(facts.commandEvent('Visit 12/18, bid due 12/28',day),due(-3));
assert.equal(facts.commandEvent('Bid due 12/28, site visit 12/18',day),due(-3));
assert.equal(facts.commandEvent('Visit soon',day),'');
for(const [file,terms] of Object.entries({
 'app34.js':['command-cleared','Make it a to-do','Pick a date','Move to Ideas','You emailed'],
 'cc-ui/email.js':['answerChoices','data-answer'],
 'app18.js':['Last learned','Over 7 days old','schedule-history'],
 'app35.js':['Older visits still open in BuildOps','Skip it in BuildOps too','Undo'],
 'cc-ui/finance.js':['Drafts in BuildOps','QuickBooks is missing charges','Dated ahead','Last good drafts','weeklyCards','notIncluded','replacesApRows']
}))for(const term of terms)assert(read(file).includes(term),term);

const pc='C:/OmniAgent/';
for(const [file,tokens] of Object.entries({
 'voice_learner/learn.py':['No automation marker','Three or more recipients','iPhone footer','learner-status.json','pc voice learner start'],
 'incidents/pull_incidents.py':['reconcile_shifts','gate/shift-fallback','later(job,start)','Partial fallback'],
 'maint/pull.py':['record_schedule','Incomplete maintenance snapshot','schedule-history.json']
})){
 if(fs.existsSync(pc+file))for(const token of tokens)assert(read(pc+file).includes(token),file+' '+token);
}
assert(read('tools/parity-local.cjs').includes("const report=path.join(localProof,folder)"));
function unsafe(source){
 const synced=/OneDrive|Omni Board Private|SharePoint|Claude outputs|cc-fixes-1204/i;
 const output=/\.screenshot\(|writeFile(?:Sync)?\(|\.write_(?:bytes|text)\(|\.save\(|\.to_csv\(|Out-File|Set-Content|Copy-Item/i;
 const paths=new Set();
 for(const line of source.split(/[;\n]/)){
   const assign=line.match(/(?:^|\s|,)(\w+)\s*=\s*(?:path\.(?:join|resolve)\(|Path\(|['"])/);
   if(assign&&synced.test(line.split(/,\s*\w+=/)[0]))paths.add(assign[1]);
   if(output.test(line)&&(synced.test(line.split(/,\s*JSON\.stringify/)[0])||[...paths].some(key=>line.includes('('+key+',')||line.includes('('+key+')')||line.includes(key+'.write_'))))return true;
 }
 return false;
}
assert(unsafe("fs.writeFileSync('OneDrive/output',data)"));
for(const name of fs.readdirSync('tools',{recursive:true})){
 if(!/(?:^|[\\/])(?:test|capture|proof|screenshot|audit)[^\\/]*\.(?:py|js|cjs|mjs|ps1)$/i.test(name))continue;
 assert(!unsafe(read(path.join('tools',name))),name+' writes to a sync path');
}

(async()=>{
 const browser=await require('playwright').chromium.launch({headless:true});
 try{
 const page=await browser.newPage({viewport:{width:1920,height:900}});
 await page.setContent('<body class="cc-design" data-frame39="service"><div id="jump-rail35"></div><main id="view"><aside class="drawer-panel18"></aside><aside class="chat-side26"></aside></main></body>');
 await page.addStyleTag({content:read('cc-ui/design39.css')});
 const design=read('cc-ui/design39.js');
 await page.addScriptTag({content:"const all=(root,sel)=>[...root.querySelectorAll(sel)],sides=[[0,0,230],[0,0,300]],shown={};"+design.slice(design.indexOf('function columns44()'),design.indexOf(' const desktop=matchMedia'))});
 for(const width of [240,300,480,640]){
 const checks=await page.evaluate(width=>{
   const panels=document.querySelectorAll('aside,#jump-rail35');
   for(const panel of panels){
    panel.style.setProperty('width',width+'px','important');
    panel.innerHTML=['grid38','grid39','manager-grid','results-scroll31','stats38'].map(k=>'<div style="display:grid" class="'+k+'"><article><span>'+('word'.repeat(35))+'</span></article><article>next</article></div>').join('');
   }
   columns44();
   return [...panels].flatMap(p=>[...p.children].map(g=>[getComputedStyle(g).gridTemplateColumns.split(' ').length,g.scrollWidth<=g.clientWidth+1]));
 },width);
 for(const check of checks)assert.deepEqual(check,[1,true],'Panel width '+width);
 }
 }finally{await browser.close();}
 console.log('Round 46 contracts and panel widths passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
