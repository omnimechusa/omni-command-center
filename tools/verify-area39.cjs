'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const file=process.argv[2];
const rows=JSON.parse(fs.readFileSync(file,'utf8'));
const seen=new Set(),sizes=new Map();
for(const r of rows){
 const id=r.area+'-'+r.key+'-'+r.width;
 assert(!seen.has(id),id);seen.add(id);
 assert(fs.statSync(path.join(path.dirname(file),id+'.png')).size>5000,id);
 assert.equal(r.header[3],64,id+' header');
 assert.equal(r.nav[1],64,id+' nav');
 assert.equal(r.body,r.width,id+' overflow');
 assert(!r.error&&!r.empty&&!r.unequal&&r.statsFirst&&!r.diagnostics,id+' content');
 if(r.area==='tools')assert.equal(r.frames,0,id+' embedded tool');
 const pos=r.content.slice(0,3);if(sizes.has(r.width))assert.deepEqual(pos,sizes.get(r.width),id+' position');
 sizes.set(r.width,pos);
 if(r.area==='command'&&r.key==='email')assert(r.reply>0,id+' suggestions');
}
assert.equal(sizes.size,2);for(const r of rows)assert(seen.has(r.area+'-'+r.key+'-'+(r.width===390?1440:390)));
console.log('PASS',rows.length,'captures',Object.fromEntries(sizes));
