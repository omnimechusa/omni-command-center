import {enrichVisits} from './dispatch-enrichment.mjs';
import {JobBlocked} from './errors.mjs';
// No auth/token access here: main supplies a GET-only adapter with its managed configuration.
export async function catalog(get,endpoint,{size=100,maxPages=2000,pageParameter='page_size'}={}){
  if(!/^\/v1\/[a-z-]+$/.test(endpoint))throw new JobBlocked('catalog_endpoint_invalid');
  const rows=[],seen=new Set();let expected=null;
  for(let page=0;page<maxPages;page++){
    const data=await get(endpoint+'?page='+page+'&'+pageParameter+'='+size);
    const items=Array.isArray(data)?data:data?.items??data?.data;
    if(!Array.isArray(items))throw new JobBlocked('catalog_shape_changed');
    if(data.totalCount!==undefined){if(!Number.isInteger(data.totalCount)||data.totalCount<0)throw new JobBlocked('catalog_total_invalid');if(expected!==null&&expected!==data.totalCount)throw new JobBlocked('catalog_changed_during_read');expected=data.totalCount;}
    if(!items.length){if(expected!==null&&rows.length!==expected)throw new JobBlocked('catalog_incomplete');return rows;}
    for(const row of items){if(!row?.id||seen.has(row.id))throw new JobBlocked('catalog_duplicate_or_unstable_page');seen.add(row.id);rows.push(row);}
    if(expected!==null&&rows.length===expected)return rows;
    if(expected!==null&&rows.length>expected)throw new JobBlocked('catalog_total_mismatch');
  }
  throw new JobBlocked('catalog_page_limit');
}
export async function serviceInputs(buildOps,scorecard={},now=new Date().toISOString()){
  const [jobs,visits]=await Promise.all([catalog(buildOps.get.bind(buildOps),'/v1/jobs',{pageParameter:'limit'}),catalog(buildOps.get.bind(buildOps),'/v1/visits')]);
  const dispatchAudit=await enrichVisits(visits,buildOps.get.bind(buildOps),now);
  return {jobs,visits,scorecard,dispatchAudit};
}
