'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r/g,'');
const app=read('app.js'),actions=read('app2.js'),compose=read('app4.js');
const ctx={esc:t=>t.replaceAll('&','&amp;').replaceAll('<','&lt;'),CCSignature:{cleanBody:t=>t},revSigHtml:()=>'<footer>signature</footer>'};
vm.createContext(ctx);
vm.runInContext(actions.match(/^const noWeekend = .*$/m)[0]+'\n'+app.slice(app.indexOf('function parseTaskDueDate'),app.indexOf("document.addEventListener('input',previewTaskDate)")),ctx);
const dates=[
 ['2026-12-21','2026-12-21',['Today','call TONIGHT']],
 ['2026-12-21','2026-12-22',['tomorrow','Tuesday','tue','Tues.','pickup on tuesday']],
 ['2026-12-21','2026-12-29',['next Tuesday','NEXT tue']],
 ['2026-12-21','2026-12-28',['Monday','Mon','next week','12/28','12/28/26','12-28','Dec 28','December 28th','SAT','Sunday','12/27/2026']],
 ['2026-12-21','2026-12-24',['Thu','thur','thurs','in 3 days']],
 ['2026-12-21','2027-01-04',['in 2 weeks','by 1/2','on 1/2']],
 ['2026-12-21','2027-01-14',['the 14th','on the 14th']],
 ['2026-12-21','2026-12-25',['end of the week','Friday','fri']],
 ['2026-12-21','2026-12-31',['end of the month']],
 ['2026-12-21','2027-12-20',['dec 20','12/20']],
 ['2026-12-25','2026-12-28',['tomorrow','Saturday','Sun','next week']],
 ['2026-12-27','2026-12-28',['today','TONIGHT','mon']],
 ['2026-12-27','2027-01-05',['next Tuesday']],
 ['2026-12-31','2027-01-01',['tomorrow','end of week']],
 ['2026-01-31','2026-02-02',['end of the month','tomorrow']],
 ['2026-12-21','2027-03-04',['due 3/4']],
 ['2026-12-21','2027-05-10',['for 5/8']],
 ['2026-12-21',null,['order 1/2','3/4','5/8','3/4" pipe','pipe 1/2','12/28 amps','3 tons','12-28 ton','price $12/28','call 206-555-0128','1234 Main Street','12-28 st','job 12/28','PO 12-28','PO #12/28','we may need parts','May I call?','2/30','11/31','tomorrow or Friday','12/28/20261','20 amps','order 5/8 fittings','12/28 inch pipe']]
];
let total=0;
for(const [today,expected,inputs]of dates)for(const input of inputs){
 assert.equal(ctx.parseTaskDueDate(input,today),expected,input);total++;
}
for(const file of ['app.js','app2.js','app5.js','team24.js']){
 const rows=read(file).split('\n').filter(l=>l.includes('id="newTask"'));
 assert(rows.length);for(const line of rows)assert(line.includes('id="newDue"')&&/tadd|addTask/.test(line));
}
const style='font-family:Aptos,Aptos_EmbeddedFont,Aptos_MSFontService,Calibri,Helvetica,sans-serif; font-size:11pt; color:rgb(0,0,0)';
vm.runInContext(actions.slice(actions.indexOf('const mailBodyStyle'),actions.indexOf('\n',actions.indexOf('const htmlBody')))+'\n'+compose.slice(compose.indexOf('function revHtml'),compose.indexOf('async function mRev()')),ctx);
for(const expr of ["htmlBody('a<&\\nb\\nc\\n\\nd')","revHtml('a<&\\nb\\nc\\n\\nd','https://example.org')"]){
 const html=vm.runInContext(expr,ctx);assert(html.includes('a&lt;&amp;<br>b<br>c'));
 const blocks=html.match(/<p\b[^>]*>/g);assert(blocks.length>=2);
 for(const block of blocks)assert(block.includes(style),block);
}
for(const [file,pattern]of Object.entries({
 'app4.js':/text \? htmlBody\(/,'app4.js#reviews':/content:revHtml\(/,'app19.js':/bodyHtml:htmlBody\(/,
 'app27.js':/content:htmlBody\(/,'app31-closeout.js':/content:htmlBody\(.+mailBodyStyle/,'app31-uniforms.js':/content:htmlBody\(/,
 'app34.js':/content:htmlBody\(/,'cc-ui/email.js':/content:htmlBody\(/,'lib/user-send26.js':/htmlBody\(CCSignature/,'lib/sales-send31.js':/content:htmlBody\(/,
 'tools/flows19.py':/@concat\(outputs\('Compose'\)\?\['bodyHtml'\],body\('Create_reply19'\)/})){
 const text=read(file.split('#')[0]);assert.match(text,pattern,file);
 for(const line of text.split('\n').filter(s=>/contentType:\s*['"]HTML['"]/.test(s)))assert(/htmlBody\(|revHtml\(|CCSignature.reply\(/.test(line),file);
}
const finance=read('cc-ui/finance.js');
for(const word of ['privateOwner()','payoutRows','source.ids','payCards','Balance owed','Paid year to date','Paid quarter to date','No payment found','Paid by vendor payment','Owed since','Month to date','Christmas','Quarterly','Employer taxes','Company cost','notReady','Jobs left out'])assert(finance.includes(word),word);
assert(!finance.includes('Earlier Joyce reports'));
for(const token of ['calendar_extras','payroll-hour-types','payrollHourTypeId','deletedDateTime','dispatch_end=end+timedelta(days=28)','while cursor<end'])assert(read('tools/pc27/buildops_ui.py').includes(token));
for(const token of ['Previous week','Next week','offset===-2','offset===4','calendarFailed','savedDispatch'])assert(read('cc-ui/ops.js').includes(token));
assert(app.slice(app.indexOf('function rememberDOM33'),app.indexOf('function scheduleRouteRefresh12')).includes('[data-week-family]'));
assert(read('app24.js').includes('answered.has(g.top.conversationId)'));
assert(read('cc-ui/email.js').includes('Your sent message'));
for(const token of ['separator','setPointerCapture','ArrowLeft','ArrowRight','panelWidth.','ondblclick','desktop.matches'])assert(read('cc-ui/design39.js').includes(token));
console.log(total+' typed dates, mail pathways and Round 45 contracts passed');
