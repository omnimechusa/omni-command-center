const assert=require('node:assert/strict'),p=require('./financial-privacy32.cjs');
assert(p.findings('REPORT.md','Company billings this month: $1,234.56').length);
assert(p.findings('REPORT.md','Invoice billings | 1,234.56').length);
assert(p.findings('boards/finance/billing31.json','{}').length);
assert(p.findings('raw27/input.json','{}').length);
assert.equal(p.findings('tools/pricer.js','const rate=11.71; const carry=rate*1.15;').length,0);
assert.equal(p.findings('REPORT.md','Monthly billing evidence lives in authenticated SharePoint.').length,0);
console.log('PASS financial-data rejection and legitimate pricing/source-code exceptions.');

assert.equal(p.findings('publish.py','Monthly billing contract\nif status in (200,404): pass').length,0);

assert(p.findings('REPORT.md','Company billings this month: 123456.78').length);

assert(p.findings('test-company.cjs',"QBO monthly billings; const expected='1,234.56';").length);
assert.deepEqual(p.incomingHeads('refs/heads/clean '+ 'a'.repeat(40)+' refs/heads/clean '+ '0'.repeat(40)+'\nrefs/heads/stale '+ 'b'.repeat(40)+' refs/heads/stale '+ 'c'.repeat(40)),['a'.repeat(40),'b'.repeat(40)]);
assert(p.messageFindings('Monthly company cash: $1,234.56').length);
