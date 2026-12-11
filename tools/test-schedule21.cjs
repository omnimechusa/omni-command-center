const assert=require('node:assert/strict'),s=require('../lib/schedule21');
for(const source of ['2026-12-07T10:00:00-08:00','2026-03-08T01:59:00-08:00','2026-11-01T01:59:00-07:00']){
 const next=s.nextRefresh(source,'2026-11-16');assert(Date.parse(next)>Date.parse(source));
}
assert.equal(s.nextRefresh('2026-12-07T20:00:00Z','2026-11-16'),'2026-12-08T00:15:00.000Z');
console.log('PASS: next_refresh strictly follows source, including PST/PDT boundaries');

const reference=Date.parse('2026-12-11T08:00:00Z'),future=s.upcoming('2026-12-07T18:00:00Z','2026-11-16',undefined,reference);assert(Date.parse(future)>reference);assert.equal(future,'2026-12-15T00:15:00.000Z');
