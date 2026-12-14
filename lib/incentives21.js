/* Shared incentives service. Node/PC owns authenticated reads; browser consumes results. */
(function(root){
 'use strict';
 const levels=['federal','state','county','utility','grant'];
 const equipment={heatpump:/heat.?pump|air.source|ground.source|ductless/i,waterheater:/water.?heat/i,solar:/solar|photovoltaic/i,insulation:/insulat|weatheriz/i,controls:/control|thermostat/i};
 function locationOnly(raw){
  const allowed=['address','latitude','longitude','state','county','county_fips','zip','city'];
  return Object.fromEntries(allowed.filter(k=>['string','number'].includes(typeof raw[k])).map(k=>[k,raw[k]]));
 }
 function normalize(raw){
  if(!raw||!raw.id||!raw.name)throw Error('DSIRE program schema changed');
  const sector=String(raw.sectorObj?.name||''),type=String(raw.typeObj?.name||'');
  const level=/grant/i.test(type)?'grant':/federal/i.test(sector)||/^(US|Federal)$/i.test(raw.stateObj?.abbreviation||'')?'federal':/utility/i.test(sector)?'utility':/local|county|municipal/i.test(sector)?'county':'state';
  const offers=(raw.parameterSets||[]).map(set=>({equipment:(set.technologies||[]).map(t=>t.name),sectors:(set.sectors||[]).map(s=>s.name),
   rules:(set.parameters||[]).filter(p=>p.units==='$'&&Number.isFinite(Number(p.amount))).map(p=>({amount:Number(p.amount),qualifier:String(p.qualifier||''),units:p.units}))}));
  let id='dsire-'+raw.id;
  const irs={'/credits-deductions/energy-efficient-home-improvement-credit':'federal-25c','/credits-deductions/residential-clean-energy-credit':'federal-25d','/credits-deductions/energy-efficient-commercial-buildings-deduction':'federal-179d'};
  try{const u=new URL(raw.websiteUrl);if(/(^|\.)irs\.gov$/i.test(u.hostname)&&irs[u.pathname.replace(/\/$/,'')])id=irs[u.pathname.replace(/\/$/,'')];}catch{}
  return {id,source:'DSIRE Programs API',name:raw.name,agency:raw.administrator||sector,level,
   source_url:raw.websiteUrl||'https://programs.dsireusa.org/',updated:raw.updatedTs||null,deadline:raw.expirationDate||null,
   summary:raw.summary||'',offers,terms:(raw.details||[]).map(d=>({label:d.label,value:d.value})),status:raw.published==='No'?'inactive':'verify',utility:/utility/i.test(sector)?raw.administrator||null:null};
 }
 function merge(api,overrides){
  const rows=new Map();
  for(const row of [...api,...overrides]){
   if(!row.id||!row.source_url)throw Error('Incentive must have an ID and source');
   const prior=rows.get(row.id);
   if(!prior||Date.parse(row.updated||0)>=Date.parse(prior.updated||0))rows.set(row.id,row);
  }
  return [...rows.values()];
 }
 function recommend(rows,{equipmentType='',utility='',sector='',asOf=new Date().toISOString().slice(0,10)}={}){
  const pattern=equipment[equipmentType]||null;
  return rows.map(row=>{
   const expired=row.deadline&&row.deadline<asOf||row.status==='inactive';
   const offers=(row.offers||[]).filter(o=>(!pattern||o.equipment.some(t=>pattern.test(t)))&&(!sector||!o.sectors?.length||o.sectors.some(s=>s.toLowerCase().includes(sector.toLowerCase()))));
   const equipmentMatch=!pattern||offers.length>0||(row.equipment||[]).includes(equipmentType);
   const utilityMatch=!row.utility||row.utility===utility;
   const sectorMatch=!row.sectors?.length||!sector||row.sectors.some(s=>s.toLowerCase()===sector.toLowerCase());
   const sectorUnknown=!!row.sectors?.length&&!sector;
   const rules=offers.flatMap(o=>o.rules||[]),values=rules.filter(r=>/^(max|maximum|fixed|flat)$/i.test(r.qualifier)).map(r=>r.amount);
   const cap=Number.isFinite(row.amount_max)?row.amount_max:values.length?Math.max(...values):null;
   return {...row,recommendation:expired?'expired':row.status==='not_open'?'not_open':!equipmentMatch?'equipment_mismatch':!sectorMatch?'sector_mismatch':!utilityMatch?'verify_utility':sectorUnknown?'verify_sector':'conditional',potential_max:expired||row.status==='not_open'||!equipmentMatch||!utilityMatch||!sectorMatch||sectorUnknown?null:cap};
  });
 }
 function searchSort(rows,{query='',sort='agency'}={}){
  const needle=query.trim().toLowerCase();
  const filtered=rows.filter(r=>!needle||[r.name,r.agency,r.summary,...(r.equipment||[])].join(' ').toLowerCase().includes(needle));
  return filtered.slice().sort((a,b)=>{
   const level=levels.indexOf(a.level)-levels.indexOf(b.level);if(level)return level;
   if(sort==='amount')return (b.potential_max??-Infinity)-(a.potential_max??-Infinity);
   if(sort==='deadline')return (a.deadline||'9999').localeCompare(b.deadline||'9999');
   if(sort==='equipment')return (a.equipment||[]).join().localeCompare((b.equipment||[]).join());
   return String(a.agency).localeCompare(String(b.agency));
  });
 }
 async function getJson(fetcher,url,headers){
  const r=await fetcher(url,{headers,redirect:'error',signal:AbortSignal.timeout(30000)});
  if([401,403].includes(r.status)){const e=Error('auth_expired');e.exitCode=2;throw e;}
  if(!r.ok)throw Error('Incentives source HTTP '+r.status);return r.json();
 }
 async function geocode(address,fetcher=fetch){
  if(typeof address!=='string'||!address.trim()||address.length>240||/[\r\n]/.test(address))throw Error('One address is required; bulk requests are not supported');
  const u=new URL('https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress');
  for(const [k,v] of Object.entries({address,benchmark:'Public_AR_Current',vintage:'Current_Current',format:'json'}))u.searchParams.set(k,v);
  const raw=await getJson(fetcher,u),matches=raw.result?.addressMatches;
  if(!Array.isArray(matches)||matches.length!==1)throw Error('Address is unmatched or ambiguous; correct the address');
  const m=matches[0],county=m.geographies?.Counties?.[0];
  if(!county)throw Error('Census did not return a county');
  return locationOnly({address:m.matchedAddress,latitude:m.coordinates.y,longitude:m.coordinates.x,state:m.addressComponents.state,
   county:county.NAME,county_fips:county.GEOID,zip:m.addressComponents.zip,city:m.addressComponents.city});
 }
 async function programsFor(location,{apiKey,fetcher=fetch}={}){
  if(!apiKey){const e=Error('auth_expired: DSIRE subscription key missing');e.exitCode=2;throw e;}
  if(!location.address||!location.state||!location.county)throw Error('Per-address Census location is required');
  const headers={'x-api-key':apiKey},base='https://api.dsireusa.org/v1';
  const states=await getJson(fetcher,base+'/states?limit=100&offset=0',headers);
  const state=states.data?.find(s=>s.abbreviation===location.state);
  if(!state)throw Error('DSIRE state reference did not match Census');
  const counties=await getJson(fetcher,base+'/counties?limit=100&offset=0&state='+encodeURIComponent(state.id),headers);
  if((counties.meta?.total??counties.data?.length)>100)throw Error('County reference is incomplete; no broad program pull attempted');
  const simple=s=>String(s).replace(/ county$/i,'').toLowerCase();
  const matches=(counties.data||[]).filter(c=>simple(c.name)===simple(location.county));
  if(matches.length!==1)throw Error('DSIRE county reference is ambiguous');
  const result=[],seen=new Set();let offset=0;
  while(true){
   const u=new URL(base+'/programs');u.searchParams.set('state[]',location.state);u.searchParams.set('county[]',matches[0].id);u.searchParams.set('limit','100');u.searchParams.set('offset',String(offset));
   const page=await getJson(fetcher,u,headers);if(!Array.isArray(page.data)||!Number.isInteger(page.meta?.total))throw Error('DSIRE response schema changed');
   for(const raw of page.data){if(seen.has(raw.id))throw Error('DSIRE repeated a page; results incomplete');seen.add(raw.id);result.push(normalize(raw));}
   offset+=page.data.length;if(!page.data.length&&offset<page.meta.total)throw Error('DSIRE pagination ended before total');if(offset>=page.meta.total)break;
  }
  return result;
 }
 async function lookup(address,{apiKey,overrides=[],fetcher=fetch}={}){
  const location=await geocode(address,fetcher),programs=apiKey?await programsFor(location,{apiKey,fetcher}):[];
  const local=overrides.filter(r=>(r.level==='federal'||(r.states||['WA']).includes(location.state))&&(!r.cities?.length||r.cities.some(c=>c.toLowerCase()===location.city?.toLowerCase())));
  return {location,programs:merge(programs,local),checked_at:new Date().toISOString(),coverage:apiKey?'DSIRE + free federal/state sources + maintained utility overrides':'Free federal/state sources + maintained utility overrides',
   coverage_note:apiKey?'':'Utility coverage is partial until a DSIRE subscription key is added.',complete:true};
 }
 const api={locationOnly,normalize,merge,recommend,searchSort,geocode,programsFor,lookup,levels};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.OmniIncentives=api;
})(globalThis);
