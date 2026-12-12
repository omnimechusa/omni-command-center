const assert=require('node:assert/strict'),ops=require('../lib/operations21.js');
const feed={departments:{'Commercial Service':{periods:{ytd:{billings:100,billed_hours:10,field_hours:20,margin_dollars:20,margin_revenue:100}}},'Residential Service':{periods:{ytd:{billings:200,billed_hours:90,field_hours:100,margin_dollars:60,margin_revenue:200}}}}};
const metrics=ops.metrics(feed,'Service','ytd');assert.equal(metrics.billings,300);assert.equal(metrics.efficiency,100/120*100);assert.equal(metrics.margin_pct,80/300*100);assert.equal(ops.metrics(feed,'Service','qtd').margin,null);
const visits={visits:[{id:'a',department:'Commercial Service',scheduled_local:'2026-12-10T09:00:00-08:00',people:[{id:'x',name:'Tech'},{id:'x',name:'Tech'}]},{id:'b',department:'Residential Service',scheduled_local:'2026-12-10T10:00:00-08:00',people:[]}]};
const matrix=ops.matrix(visits,'Service');assert.equal(matrix.length,2);assert.equal(matrix[0].days['2026-12-10'].length,1);assert.equal(matrix[1].id,'unknown');
assert.equal(ops.timecards({people:[{cards:[{rows:[{department:'Commercial Service'},{department:null},{department:'Commercial Construction'}]}]}]},'Service')[0].cards[0].rows.length,3);
console.log('PASS C: weighted metrics, missing-period safety, people/day placement, unassigned retention and timecard scope');

const jobs=ops.dispatchMatrix({visits:[...visits.visits.map(v=>({...v,job_id:'job-one',job_number:'9260001',property:'Sample site'}))]},'Service','job');assert.equal(jobs.length,1);assert.equal(jobs[0].days['2026-12-10'].length,2);assert.equal(ops.dispatchMatrix({...visits,person_layout_ready:true},'Service').length,2);

assert.equal(ops.dispatchMatrix(visits,'Service').length,2); // Person layout is the default, even before source verification.

// Exercise the real Time Cards renderer with a synthetic changed entry and zero allocation.
const vm=require('node:vm'),fs=require('node:fs'),source=fs.readFileSync(require.resolve('../app21c.js'),'utf8'),context={store:{get:()=>({})},esc:value=>String(value??'').replaceAll('<','&lt;'),visitStamp21:value=>value,tbl:(head,rows)=>[head.join('|'),...rows.map(r=>r.join('|'))].join('\n'),source1204:(url,label)=>label};
vm.createContext(context);vm.runInContext(source.slice(source.indexOf('function timecardCard21('),source.indexOf('async function timecardsView21(')),context);
const rendered=context.timecardCard21({id:'synthetic',period_start:'2026-12-06',period_end:'2026-12-12',rows:[{work_date:'2026-12-07',clocked_start:'06:00',clocked_end:'14:00',recorded_start:'06:00',recorded_end:'14:15',clocked_hours:8,changed_hours:8.25,reported_hours:8.25,timestamps_changed:true,delta_minutes:15,editor_name:'<Manager>',edited_at:'2026-12-07',allocated_hours:0,variance_text:'Does not match allocation',scheduled_start:'07:00',scheduled_end:'15:00',scheduled_hours:8}]});
for(const expected of ['Clocked original','Changed to','CHANGED','8.25 h','0.00 h','&lt;Manager>','Scheduled','07:00'])assert.ok(rendered.includes(expected),expected);
assert.ok(!rendered.includes('Not in export'));assert.ok(!rendered.includes('Editor name unavailable'));
