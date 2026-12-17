import {sha256} from './runtime.mjs';
export function canonical(value){if(Array.isArray(value))return '['+value.map(canonical).join(',')+']';if(value&&typeof value==='object')return '{'+Object.keys(value).sort().map(k=>JSON.stringify(k)+':'+canonical(value[k])).join(',')+'}';return JSON.stringify(value);}
export function allFieldDiff(expected,actual,path='$',differences=[]){
  if(Object.is(expected,actual))return differences;
  const a=expected&&typeof expected==='object',b=actual&&typeof actual==='object';
  if(!a||!b||Array.isArray(expected)!==Array.isArray(actual)){differences.push({path,kind:'value_changed'});return differences;}
  for(const key of new Set([...Object.keys(expected),...Object.keys(actual)])){
    const next=Array.isArray(expected)?path+'['+key+']':path+'.'+key;
    if(!Object.hasOwn(expected,key))differences.push({path:next,kind:'added'});else if(!Object.hasOwn(actual,key))differences.push({path:next,kind:'missing'});else allFieldDiff(expected[key],actual[key],next,differences);
  }return differences;
}
export function compareLegacy(expected,actual){
  const differences=allFieldDiff(expected,actual),content=differences.filter(d=>d.path!=='$.updatedAt');
  return {exactMatch:differences.length===0,businessFieldsMatch:content.length===0,allFieldDifferenceCount:differences.length,businessFieldDifferenceCount:content.length,differences,metadataPolicy:'Only $.updatedAt is separated as exporter run metadata; raw all-field differences are retained, never erased.',pcUpdatedAt:expected.updatedAt,candidateUpdatedAt:actual.updatedAt,pcCanonicalSHA256:sha256(Buffer.from(canonical(expected))),candidateCanonicalSHA256:sha256(Buffer.from(canonical(actual)))};
}
