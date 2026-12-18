/* Source-shape adapters used by the remaining native pages. */
(function(root){'use strict';
 const rows=v=>Array.isArray(v)?v:Object.entries(v?.docs||{}).filter(([k,r])=>!k.startsWith('_')&&r&&typeof r==='object').map(([id,r])=>({id,...r}));
 function photos(p){return [...new Set([...(Array.isArray(p.photos)?p.photos:[]),...(Array.isArray(p.images)?p.images:[]),p.photo,p.photoUrl,p.image].map(x=>typeof x==='string'?x:x?.url||x?.path||x?.name).filter(Boolean))];}
 const period=r=>{const d=String(r.OrderDate||r.Created||'').slice(0,10);return /^\d{4}-\d{2}/.test(d)?d.slice(0,4)+' Q'+Math.ceil(Number(d.slice(5,7))/3):'Undated';};
 const realUniform=r=>!!r.EmployeeName&&!/\b(test|qa|recovery)\b/i.test(r.EmployeeName);
 function systemStatus(r){const done=/^(done|fixed|closed|resolved|dismissed)$/i.test(r.status||'');return {done,label:done?'Resolved':r.needsTom?'Needs your decision':/progress|doing|working/i.test(r.status||'')?'In progress':'Needs review',why:done?'Completed in the source.':r.needsTom||r.firstStep||r.why||'Review this finding and choose the next step.'};}
 root.CCPages31={rows,photos,period,realUniform,systemStatus};if(typeof module==='object')module.exports=root.CCPages31;
})(globalThis);
