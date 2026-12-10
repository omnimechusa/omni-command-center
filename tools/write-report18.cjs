// Public review report contains schema descriptions/counts, never private values.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.join(require('node:os').homedir(),'Omni Mechanical Inc/OmniMech - Documents/Open Construction Projects/Claude outputs'),folder=path.join(root,'cc-fixes-1204/shots-18'),coverage=JSON.parse(fs.readFileSync(path.join(folder,'coverage-18.json'),'utf8'));
assert.equal(coverage.failures,0,'Only publish a passing final coverage report');
const descriptions={
 command:'identity/seat, sender, subject, timestamps, status, task/chat text, actions, due/person, message/draft/thread content, links, counts and source metadata',
 wrap:'every cell title, text, note, chip and source reference; action owner/due/history, section/group counts and scoring details',
 construction:'job/customer/crew, status, hours and cost/budgets, margins, target/report dates, flags, report text/photos/links, source metadata and actions',
 service:'service/maintenance job and visit identities, tech metrics, scores/targets, report text/photos, status/dates, material rows, flags, source links and actions',
 sales:'bid/job/opportunity, estimator/GC/customer, due/follow-up/sent dates, proposal/status/amount, notes, CRM/filing records, folder links and actions',
 finance:'account/customer/vendor, amounts/balances, ages/buckets/due dates, MTD/last month/YTD/plan, cash projections, scorecard/paymix detail, source timestamps and actions',
 marketing:'week/channel, full post copy, photo/source selections, brief/idea/finding text, status/evidence/owner, review email/recipient/signature, positioning and source dates',
 tools:'all rendered tool input labels, result/table cells, totals, saved runs, source/catalog metadata and controls; 18-case numeric/input/record gate',
 bonus:'employee/department, points/possible/percent/targets, work/job detail, recommendations, adjustments, pool and review history'
};
const total=coverage.routes.reduce((n,r)=>n+r.fields,0),wrapFields=coverage.wrapRows.reduce((n,r)=>n+r.fields,0),escape=s=>String(s).replaceAll('|','<br>').replaceAll('\n',' ');
let table='\nCoverage: **'+coverage.routes.length+' old routes; '+total+' rendered data fields; '+coverage.wrapRows.length+' distinct wrap-up rows / '+wrapFields+' cell fields; zero missing fields, rows or links.** Each field has a numbered SHA-256 mapping and rendered-home result in [private coverage evidence](https://omnimechusa.sharepoint.com/sites/OmniMech/Shared%20Documents/Open%20Construction%20Projects/Claude%20outputs/cc-fixes-1204/shots-18/coverage-18.json). Source values remain in the private frozen fixtures. Tables include removed routes as well as retained routes.\n\n';
table+='| v49 main / sub-tab or wrap section | Rendered field schema | Compared fields | New home(s) | Result |\n|---|---|---:|---|---|\n';
for(const r of coverage.routes)table+='| '+escape(r.from+' · '+r.label)+' | '+(descriptions[r.from.split('/')[0]]||'all rendered data, controls, records and source metadata')+' | '+r.fields+' | '+escape(r.home)+' | PASS |\n';
for(const r of coverage.wrapRows)table+='| Wrap-Up / '+escape(r.section)+' / row '+r.row+' | Cell title, text, note, chips and all original source references | '+r.fields+' | '+escape(r.home)+' | PASS |\n';
table+='\n| Artifact view | Comparison | Missing app information / fix | Result |\n|---|---|---|---|\n| cc/jobboard | 12 artifact/app × mode/width cases; identical rendered-field hashes | Fixed delayed Construction callback overriding Service mode; all original full reports/performance/review information retained | PASS |\n| cc/scorecard | Existing artifact port assets unchanged; every v49 rendered field mapped with same data | No additional loss; full original view retained | PASS |\n| cc/paymix | Existing artifact port assets unchanged; every v49 rendered field mapped with same data | No additional loss; fee and department detail retained | PASS |\n| cc/content | Five independent action/record contracts plus photo/copy/other-choice checks | Added native Graph photo resource bridge; original content view and copy retained | PASS |\n';
const file=path.resolve('REPORT-18.md'),old=fs.readFileSync(file,'utf8').split('<!-- COVERAGE-18 -->')[0];fs.writeFileSync(file,old+'<!-- COVERAGE-18 -->\n'+table);
const out=path.join(root,'cc-fixes-1204');for(const name of ['REPORT-18.md','CLAUDE-TODO-18.md'])fs.copyFileSync(name,path.join(out,name));
console.log(JSON.stringify({routes:coverage.routes.length,fields:total,wrapRows:coverage.wrapRows.length,wrapFields,failures:coverage.failures}));
