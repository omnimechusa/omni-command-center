'use strict';
// Synthetic only. Review requests carry the office signature, never the owner's name, title, email or cell.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8'),S=require('../../lib/signature.js');
assert(read('RULES.md').includes('- R65-1 |'));
const line=(t,tag='p')=>'<'+tag+' style="color:rgb(18,79,26)"><i>'+t+'</i></'+tag+'>';
const sig='<div id="Signature">'+['Thank you!','Like working with us? <a href="https://example.test/r">Leave us a review!</a>'].map(t=>line(t)).join('')+line('Tom Mitchell','div')+line('President')+line('<a href="mailto:TCM@omnimechusa.com">TCM@OmniMechUSA.com</a>')+line('O-(425)906-7700')+line('M-(425)555-0100')+
 line('Service requests: Service@OmniMechUSA.com')+'<div><img src="cid:logo1" width="120" height="60"></div>'+line('For all things Mechanical, Think OMNI!')+line('Well Being Notice: Receiving this email outside of')+line('working hours? Please')+line('respond at a time that works for you!')+line('***Contents are for the addressee***')+'</div>';
const file={contentId:'logo1',isInline:true,contentType:'image/png',contentBytes:'iVBORw0KGgoAAAA',name:'logo.png'};
assert(S.usable(sig,[file]));
const out=S.company(sig),words=out.replace(/<[^>]+>/g,' ');
for(const gone of [/Tom/,/Mitchell/,/President/,/tcm@/i,/555-0100/,/Well Being/,/working hours/])assert(!gone.test(out),String(gone));
for(const kept of ['Quality Control &amp; Customer Success Team','Omni Mechanical Inc.','O-(425)906-7700','Service@OmniMechUSA.com','Leave us a review!','Think OMNI!','addressee'])assert(words.includes(kept),kept);
assert(out.includes('rgb(18,79,26)')&&out.includes('cid:logo1'),'colors and logo stay');assert.equal(S.filesFor(out).length,1,'the logo file goes with it');
assert.equal(S.company(''),'');
assert.throws(()=>S.company('<div id="Signature"><p>Tom Mitchell, President</p></div>'),/Nothing sent/,'an unknown layout never sends with his name on it');
assert(read('app4.js').includes('function revSigHtml() { return CCSignature.company(tomSignature.current()); }'));
console.log('round65 ok');
