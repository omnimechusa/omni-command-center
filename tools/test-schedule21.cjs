const assert=require('node:assert/strict'),s=require('../lib/schedule21');
for(const source of ['2026-12-07T10:00:00-08:00','2026-03-08T01:59:00-08:00','2026-11-01T01:59:00-07:00']){
 const next=s.nextRefresh(source,'2026-11-16');assert(Date.parse(next)>Date.parse(source));
}
assert.equal(s.nextRefresh('2026-12-07T20:00:00Z','2026-11-16'),'2026-12-08T00:15:00.000Z');
console.log('PASS: next_refresh strictly follows source, including PST/PDT boundaries');
