// Pure preparation for the existing trusted publisher; it never publishes.
import {buildLegacyCandidates,legacyPaths} from './index.mjs';
import {blocked} from './values.mjs';
const root='Open Construction Projects/Claude outputs/boards/finance/';
export const allQboOutputPaths=[root+'qbo/live.json',root+'department-margins.json',root+'qbo/bank-accounts26.json',legacyPaths.ar,legacyPaths.plClass];
export function prepareAllQboOutputs(existing,packet){
 if(!Array.isArray(existing?.outputs)||existing.outputs.length!==3)blocked('existing_three_outputs_required');
 const prior=existing.outputs.map(o=>o.path);if(new Set(prior).size!==3||allQboOutputPaths.slice(0,3).some(p=>!prior.includes(p)))blocked('unexpected_existing_output_path');
 const legacy=buildLegacyCandidates(packet);
 const validation=path=>value=>{
  if(!value||typeof value!=='object')blocked('legacy_output_object');
  if(path===legacyPaths.ar){if(!value.detail?.buckets||!value.summary?.buckets||!value.balance||!Number.isInteger(value.detail.invoiceCount)||!Number.isInteger(value.detail.creditCount))blocked('legacy_AR_shape');}
  else if(path===legacyPaths.plClass){for(const k of ['mtd','lm','ytd'])if(!Array.isArray(value.periods?.[k]?.rows)||!value.periods[k].check)blocked('legacy_PL_shape');}
 };
 return {...existing,outputs:[...existing.outputs,...legacy.outputs.map(o=>({...o,validate:validation(o.path)}))],
  legacyCoverage:legacy.coverage,legacyBlockers:legacy.blockers,publicationAuthorized:false,
  requiresMainIntegrationReview:true,automaticCutoverAllowed:false};
}
