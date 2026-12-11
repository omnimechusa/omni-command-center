const assert=require('node:assert/strict'),ops=require('../lib/operations21.js');
const feed={departments:{'Commercial Service':{periods:{ytd:{billings:100,billed_hours:10,field_hours:20,margin_dollars:20,margin_revenue:100}}},'Residential Service':{periods:{ytd:{billings:200,billed_hours:90,field_hours:100,margin_dollars:60,margin_revenue:200}}}}};
const metrics=ops.metrics(feed,'Service','ytd');assert.equal(metrics.billings,300);assert.equal(metrics.efficiency,100/120*100);assert.equal(metrics.margin_pct,80/300*100);assert.equal(ops.metrics(feed,'Service','qtd').margin,null);
const visits={visits:[{id:'a',department:'Commercial Service',scheduled_local:'2026-12-10T09:00:00-08:00',people:[{id:'x',name:'Tech'},{id:'x',name:'Tech'}]},{id:'b',department:'Residential Service',scheduled_local:'2026-12-10T10:00:00-08:00',people:[]}]};
const matrix=ops.matrix(visits,'Service');assert.equal(matrix.length,2);assert.equal(matrix[0].days['2026-12-10'].length,1);assert.equal(matrix[1].id,'unknown');
assert.equal(ops.timecards({people:[{cards:[{rows:[{department:'Commercial Service'},{department:null},{department:'Commercial Construction'}]}]}]},'Service')[0].cards[0].rows.length,3);
console.log('PASS C: weighted metrics, missing-period safety, people/day placement, unassigned retention and timecard scope');

const jobs=ops.dispatchMatrix({visits:[...visits.visits.map(v=>({...v,job_id:'job-one',job_number:'9260001',property:'Sample site'}))]},'Service','job');assert.equal(jobs.length,1);assert.equal(jobs[0].days['2026-12-10'].length,2);assert.equal(ops.dispatchMatrix({...visits,person_layout_ready:true},'Service').length,2);

assert.equal(ops.dispatchMatrix(visits,'Service').length,2); // Person layout is the default, even before source verification.
