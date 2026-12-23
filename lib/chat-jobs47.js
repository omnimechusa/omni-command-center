/* Both open lists share a partition. Only the exporter decides membership. */
(function(root){
 'use strict';
 const old=/\(\s*old\s*[-–—]\s*see new chat\s*\)/i;
 const held=/^hold superseded\s*[-–—]/i;
 const prefix=/^(?:(?:hold superseded|done|holding)\s*[-–—]|\d{1,2}-\d{1,2}-\d{2}\b)\s*/i;
 const display=value=>String(value||'').replace(/[✓✔✅]\uFE0F?\s*(?:ENG|TCM)\s*\d{1,2}[-/]\d{1,2}(?:[-/]\d{2,4})?/gi,'').trim();
 function title(value){
  let s=display(value);
  const obsolete=old.test(s)||held.test(s.replace(/^\d{1,2}-\d{1,2}-\d{2}\s+/,''));
  s=s.replace(old,'').trim();
  while(prefix.test(s))s=s.replace(prefix,'');
  const key=s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  return {key,obsolete,separate:!key||/^(?:new chat$|untitled$|old unfinished work from archived chats\b|ideas from archived chats\b)/.test(key)};
 }
 const stamp=w=>Date.parse(w.up)||0;
 const seat=w=>String(w.seat||'').toLowerCase().split('@')[0];
 function group(items,active){
  const buckets=new Map(),primary=seat({seat:active});
  const rank=w=>Number(title(w.n).obsolete)*2+Number(seat(w)!==primary);
  for(const w of items){
   const t=title(w.n),key=t.separate?'id:'+w.id:t.key;
   if(!buckets.has(key))buckets.set(key,[]);
   const groups=buckets.get(key);
   let line=groups.find(rows=>!rows.some(r=>seat(r)===seat(w)&&r.n===w.n));
   if(!line){line=[];groups.push(line);}
   line.push(w);
  }
  return [...buckets.values()].flat().map(rows=>{
   const [current,...others]=rows.slice().sort((a,b)=>rank(a)-rank(b)||stamp(b)-stamp(a));
   const newest=rows.reduce((a,b)=>stamp(b)>stamp(a)?b:a);
   return {...current,up:newest.up,copies:[current,...others]};
  });
 }
 function link(id){return 'https://claude.ai/'+(id.startsWith('cse_')?'cowork/':'chat/')+encodeURIComponent(id);}
 function status(row){
  if(row.archived||/^archived?$/i.test(row.s))return 'Archive requested';
  if(/^(done|closed|complete)$/i.test(row.s))return 'Done';
  return '';
 }
 function remaining(row,items,date){
  const entry=items?.[row.id];
  const stale=Date.parse(entry?.asOf)<stamp(row);
  return "What's left: "+(entry?.left?entry.left+(stale?' ('+date(entry.asOf)+')':''):'not written yet');
 }
 const api={display,title,group,link,status,remaining};
 root.CCChatJobs47=api;
 if(typeof module==='object')module.exports=api;
})(globalThis);
