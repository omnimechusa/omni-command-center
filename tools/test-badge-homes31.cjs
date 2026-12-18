const assert=require('node:assert/strict'),p=require('../lib/badges31.js');
const input={construction_leadtime:3,construction_spend:4,service_materials_parts31:2,service_leadtime:5,service_spend:6,sales_due:1,sales_mightbid:2,sales_followups:3,sales_submitted:0,sales_hold:4,service_jobs:5,service_agreements:2,service_quotes:3};
assert.deepEqual(p.merged(input,true),{construction_materials:7,service_materials:13,sales_construction:10,sales_service:10});
assert.equal(p.merged(input,false).sales_construction,0);assert.equal(p.merged(input,false).sales_service,0);assert.equal(p.merged({},true).construction_materials,0);assert.equal(p.value({a:'?'},'a'),0);
console.log('PASS moved Materials/Sales counts retained, informational rows omitted, view-only Sales has no action count.');
