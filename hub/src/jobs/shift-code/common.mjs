import {createHash} from 'node:crypto';
export class SourceBlocked extends Error { constructor(code){super(code);this.code=code;} }
export const hash=value=>createHash('sha256').update(Buffer.isBuffer(value)?value:typeof value==='string'?value:JSON.stringify(value)).digest('hex');
export function requireSource(source,name,{now,maxAgeMs=7200000}={}){
 if(!source||source.complete!==true||source.errors?.length)throw new SourceBlocked(name+'_incomplete');
 if(now){const t=Date.parse(source.checkedAt),at=Date.parse(now);if(!Number.isFinite(t)||!Number.isFinite(at)||!Number.isFinite(maxAgeMs)||maxAgeMs<=0||t>at||at-t>=maxAgeMs)throw new SourceBlocked(name+'_stale');}
 return source;
}
export function day(value){
 const date=typeof value==='string'?new Date(value+'T00:00:00Z'):null;
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!date||!Number.isFinite(date.getTime())||date.toISOString().slice(0,10)!==value)throw new SourceBlocked('invalid_calendar_date');
 return value;
}
export const daysBetween=(a,b)=>(Date.parse(day(a)+'T00:00:00Z')-Date.parse(day(b)+'T00:00:00Z'))/86400000;
export function canonical(value){if(Array.isArray(value))return value.map(canonical);if(value&&typeof value==='object'&&!Buffer.isBuffer(value))return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));return value;}
export const valueHash=value=>hash(canonical(value));
export function artifact(path,value,{format='json'}={}){
 if(typeof path!=='string'||path.startsWith('/')||path.includes('\\')||path.split('/').includes('..')||/^[a-z]+:/i.test(path))throw new SourceBlocked('artifact_path_invalid');
 const data=format==='json'?Buffer.from(JSON.stringify(value,null,2)+'\n'):Buffer.from(value);
 return {path,data,sha256:hash(data),bytes:data.length};
}
export function disposition(job,implemented,blockers=[]){return {job,implemented,blockers,actualPublishedMatches:0,retireJOBLIST:false,liveWritesAllowed:false};}
