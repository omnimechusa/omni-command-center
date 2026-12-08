const fs=require('node:fs'),assert=require('node:assert/strict');
const text=fs.readFileSync('docs/parity-1206.md','utf8'),rows=text.split('\n').filter(line=>/^\| /.test(line)).slice(1);
assert(!text.includes('Source index'));assert(!text.includes('PARTIAL'));
for(const row of rows){const cells=row.split('|').slice(1,-1).map(s=>s.trim());assert.equal(cells.length,4);assert(['SAME','DIFFERENT'].includes(cells[2]),cells[0]);assert(cells[1]&&cells[3]);}
for(const section of ['Command','Wrap-Up','Construction','Service','Sales','Finance','Marketing','Tools','Install'])assert(rows.some(row=>row.includes(section)),section);
console.log(`PASS parity inventory: ${rows.length} user-facing action rows; all SAME or DIFFERENT with a reason; no source-symbol index`);
