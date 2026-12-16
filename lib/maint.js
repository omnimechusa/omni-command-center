(function(root){
 'use strict';
 const docs=j=>Object.entries(j?.docs||{}).filter(([,v])=>!v._deleted).map(([id,v])=>({id,...v}));
 function flags(trips,agreements){return {late:trips.filter(t=>t.lane==='late'),ordering:trips.filter(t=>t.needsOrder),sold:agreements.filter(a=>a.noTripsEver)};}
 function needs(trips,agreements){const f=flags(trips,agreements);return f.late.length+f.ordering.length+f.sold.length;}
 function awaitingApproval(quote){
  if(quote.approvedDate||quote.declinedDate)return false;
  const internal=String(quote.internalApprovalStatus||'').replace(/[ _-]/g,'').toLowerCase();
  if(['noreviewneeded','approved','declined','rejected','cancelled','canceled'].includes(internal))return false;
  const status=String(quote.status||'').replace(/[ _-]/g,'').toLowerCase();
  if(/^(approved|declined|rejected|cancelled|canceled|accepted|sold)$/.test(status))return false;
  return quote.requiresApproval===true||quote.needsApproval===true||/^(pending|pendingapproval|awaitingapproval|needsreview|awaitingreview|reviewrequired)$/.test(internal)||/^(pendingapproval|awaitingapproval|needsapproval|pendingreview|awaitingreview)$/.test(status);
 }
 function parts(trips,raw,today){
  if(!raw)return null;const out=[];
  for(const trip of trips.filter(t=>t.needsOrder&&['late','unscheduled','scheduled'].includes(t.lane))){
   const agreement=raw.docs?.[trip.agreementId];if(!agreement){out.push({item:'Parts list missing for this agreement',tripId:trip.id,job:trip.job,agreement:trip.agreement,visit:trip.next||trip.due||today,confidence:'unknown',verify:true,annual:false});continue;}
   const units=agreement.items?[{name:agreement.name,items:agreement.items}]:(Array.isArray(agreement.units)?agreement.units:Object.values(agreement.units||{}));
   for(const unit of units)for(const item of unit.items||unit.lines||[]){
    if(item.ordered||item.received||item.missing===false)continue;
    const when=trip.next||trip.due||today;
    out.push({...item,tripId:trip.id,job:trip.job,agreement:trip.agreement,unit:unit.name||unit.unit||'',visit:when,
      orderBy:new Date(Date.parse(when+'T12:00:00Z')-21*864e5).toISOString().slice(0,10),
      verify:item.confidence==='unknown',annual:/annual/i.test(item.cadence||'')});
   }
  }const seen=new Set();return out.sort((a,b)=>a.visit.localeCompare(b.visit)).filter(p=>{if(!p.annual)return true;const key=[p.agreement,p.unit,p.item,p.size,p.spec].join('|');if(seen.has(key))return false;seen.add(key);return true;});
 }
 function matchOriginal(callback,jobs){const id=callback.originalJobId||callback.parentJobId||callback.relatedJobId;return id?jobs.find(j=>j.id===id||j.jobId===id)||null:null;}
 root.CCMaint={docs,flags,needs,parts,matchOriginal,awaitingApproval};
})(globalThis);
