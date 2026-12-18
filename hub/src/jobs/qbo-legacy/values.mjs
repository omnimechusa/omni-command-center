// Pure legacy Decimal/cell semantics. No auth, filesystem, network or clock.
import {JobBlocked} from '../errors.mjs';
export const blocked=code=>{throw new JobBlocked('qbo_legacy_'+code);};
export const key=v=>String(v??'').toLowerCase().replace(/[^a-z0-9]/g,'');
export function cents(value){
 let s=String(value??'').trim().replace(/[$,]/g,'');if(/^\(.*\)$/.test(s))s='-'+s.slice(1,-1);
 const m=s.match(/^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/);if(!m||!(m[2]||m[3]))return null;
 const exp=Number(m[4]||0);if(Math.abs(exp)>100)return null;let n=BigInt((m[2]||'0')+(m[3]||''));const power=2+exp-(m[3]||'').length;
 if(power>=0)n*=10n**BigInt(power);else{const d=10n**BigInt(-power),q=n/d,r=n%d;n=q+(r*2n>d||r*2n===d&&q%2n===1n?1n:0n);}
 if(m[1]==='-')n=-n;if(n>BigInt(Number.MAX_SAFE_INTEGER)||n<BigInt(Number.MIN_SAFE_INTEGER))blocked('amount_range');return Number(n);
}
export const dollars=n=>n/100;
export function day(value){
 if(value instanceof Date)value=value.toISOString().slice(0,10);let s=String(value??'').trim();
 const us=s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{2}|\d{4})$/);if(us){let y=us[3];if(y.length===2)y=(Number(y)>=69?'19':'20')+y;s=y+'-'+us[1].padStart(2,'0')+'-'+us[2].padStart(2,'0');}
 const long=s.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/);if(long){const names=['january','february','march','april','may','june','july','august','september','october','november','december'],name=long[1].toLowerCase(),index=names.findIndex(m=>m===name||m.slice(0,3)===name);if(index>=0)s=long[3]+'-'+String(index+1).padStart(2,'0')+'-'+long[2].padStart(2,'0');}
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s))return null;const t=Date.parse(s+'T00:00:00Z');return Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===s?s:null;
}
export const age=(asOf,due)=>(Date.parse(asOf+'T00:00:00Z')-Date.parse(due+'T00:00:00Z'))/86400000;
export function timestamp(s){if(typeof s!=='string'||!/(?:Z|[+-]\d\d:\d\d)$/.test(s)||!Number.isFinite(Date.parse(s)))blocked('timestamp_required');return s;}
export function grid(report){
 const cols=report?.Columns?.Column;if(!Array.isArray(cols)||!cols.length)blocked('report_columns');
 const rows=[cols.map(c=>c.ColTitle||c.MetaData?.find(m=>m.Name==='ColKey')?.Value||'')];
 const add=cells=>{if(cells?.length)rows.push(Array.from({length:cols.length},(_,i)=>cells[i]?.value??null));};
 function walk(n){add(n.Header?.ColData);add(n.ColData);for(const r of n.Row||n.Rows?.Row||[])walk(r);add(n.Summary?.ColData);}walk(report.Rows||{});return rows;
}
// Intuit aging reports can omit ReportBasis. This is absent/not-applicable,
// never an invented Accrual value. Explicit Cash/null/unknown still fails.
const agingReports=new Set(['AgedReceivables','AgedReceivableDetail','AgedPayables']);
export function requireReport(report,name,today){
 const h=report?.Header,aging=agingReports.has(name);
 if(!day(today)||h?.ReportName!==name||h.EndPeriod!==today)blocked('report_name_date_or_basis');
 const dates=Array.isArray(h.Option)?h.Option.filter(o=>o?.Name==='report_date'):[];
 if(aging&&dates.length&&(dates.length!==1||dates[0].Value!==today))blocked('report_name_date_or_basis');
 if(Object.hasOwn(h,'ReportBasis')){
  if(h.ReportBasis!=='Accrual')blocked('report_name_date_or_basis');
 }else if(!aging||dates.length!==1||dates[0].Value!==today)blocked('report_name_date_or_basis');
 return report;
}
