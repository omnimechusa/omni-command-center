const assert=require('node:assert/strict'),p=require('../lib/pages31.js');
assert.deepEqual(p.photos({photos:['a','b'],photo:'a',photoUrl:'https://example.test/c',images:[{path:'d'}]}),['a','b','d','https://example.test/c']);
assert.equal(p.period({OrderDate:'2026-09-04'}),'2026 Q3');assert(!p.realUniform({EmployeeName:'Recovery Test1'}));assert(p.realUniform({EmployeeName:'Lucas Barker'}));assert.equal(p.systemStatus({status:'fixed'}).label,'Resolved');assert.equal(p.systemStatus({needsTom:'Approve the fix'}).why,'Approve the fix');
console.log('PASS photo union/dedupe, order periods, test exclusion and plain system status.');
