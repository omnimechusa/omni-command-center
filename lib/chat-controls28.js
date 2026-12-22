/* Owner chat controls. No network, credentials, or team-policy changes. */
(function(root){
 'use strict';
 const seats=['tcm@omnimechusa.com','engineering@omnimechusa.com'];
 const defaults={seat:'all',sort:'updated',query:''};
 function preferences(value){return {seat:['all',...seats].includes(value?.seat)?value.seat:'all',sort:['updated','created','name','project'].includes(value?.sort)?value.sort:'updated',query:typeof value?.query==='string'?value.query.slice(0,300):''};}
 function select(rows,value){const p=preferences(value),q=p.query.trim().toLowerCase(),stamp=v=>Date.parse(v)||0;
  return rows.filter(row=>{
   const copies=row.copies||[row];
   return (p.seat==='all'||copies.some(r=>String(r.seat||'').toLowerCase().includes(p.seat)))&&
    (!q||copies.some(r=>[r.n,r.p,r.seat].join(' ').toLowerCase().includes(q)));
  }).sort((a,b)=>{
   const primary=p.sort==='name'?String(a.n||'').localeCompare(String(b.n||'')):p.sort==='project'?String(a.p||'').localeCompare(String(b.p||'')):stamp(p.sort==='created'?b.created:b.up)-stamp(p.sort==='created'?a.created:a.up);
   return primary||stamp(b.up)-stamp(a.up)||String(a.id).localeCompare(String(b.id));
  });
 }
 function failures(meta){return Object.entries(meta?.seatStatus||{}).filter(([,v])=>v?.ok===false).map(([seat,v])=>({seat,reason:v.reason||'Export unavailable',sourceAsOf:v.sourceAsOf||meta?.seatUpdatedAt?.[seat]||null}));}
 const api={seats,defaults,preferences,select,failures};root.CCChatControls28=api;if(typeof module==='object')module.exports=api;
})(globalThis);
