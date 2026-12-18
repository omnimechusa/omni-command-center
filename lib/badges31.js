/* Routes moved in R31 retain their actionable counts at their new home. */
(function(root){'use strict';
 const value=(counts,key)=>Number.isInteger(counts[key])&&counts[key]>0?counts[key]:0;
 function merged(counts,canEditSales){return {
  construction_materials:value(counts,'construction_leadtime')+value(counts,'construction_spend'),
  service_materials:value(counts,'service_materials_parts31')+value(counts,'service_leadtime')+value(counts,'service_spend'),
  sales_construction:canEditSales?['due','mightbid','followups','submitted','hold'].reduce((n,k)=>n+value(counts,'sales_'+k),0):0,
  sales_service:canEditSales?['jobs','agreements','quotes'].reduce((n,k)=>n+value(counts,'service_'+k),0):0
 };}
 root.CCBadgeHomes31={merged,value};if(typeof module==='object')module.exports=root.CCBadgeHomes31;
})(globalThis);
