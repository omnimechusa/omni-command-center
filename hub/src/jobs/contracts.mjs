import {readFileSync} from 'node:fs';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import {JobBlocked} from './errors.mjs';
const ajv=new Ajv({allErrors:false,strict:true,strictRequired:false});
addFormats(ajv);
const validators=Object.fromEntries(['service-index','photo-manifest','fieldreports-media','qbo-live'].map(name=>[name,ajv.compile(JSON.parse(readFileSync(new URL('./schemas/v1/'+name+'.json',import.meta.url))))]));
export function validateLegacy(name,value){if(!validators[name]?.(value))throw new JobBlocked(name+'_schema_invalid');return value;}
// JSON Schema stays alongside jobs, within this worker's reserved tree. v61 fields are unchanged.
export const serviceIndexSchema={type:'object',required:['updatedAt','source','jobs','reports'],additionalProperties:false,properties:{updatedAt:{type:'string'},source:{const:'BuildOps Public API (GET only)'},jobs:{type:'array',items:{type:'object',required:['jobNumber','jobId','projectId','department','jobType','buildOpsJobType','customer','property','visitDates','reportIds']}},reports:{type:'array',items:{type:'object',required:['id','jobId','jobNumber','date','author','text','url','kind']}}}};
export const photoManifestSchema={type:'object',required:['pulledAt','since','count','newThisRun','contactSheets','problems','photos']};
const jobKeys=['jobNumber','jobId','projectId','department','jobType','buildOpsJobType','customer','property','visitDates','reportIds'];
const reportKeys=['id','jobId','jobNumber','date','author','text','url','kind'];
function exactKeys(row,keys){return row&&Object.keys(row).length===keys.length&&keys.every(k=>Object.hasOwn(row,k));}
export function validateServiceIndex(value){
  validateLegacy('service-index',value);
  if(!exactKeys(value,serviceIndexSchema.required)||typeof value.updatedAt!=='string'||Number.isNaN(Date.parse(value.updatedAt))||value.source!==serviceIndexSchema.properties.source.const||!Array.isArray(value.jobs)||!Array.isArray(value.reports))throw new JobBlocked('service_index_contract');
  for(const row of value.jobs)if(!exactKeys(row,jobKeys)||!row.jobId||typeof row.jobNumber!=='string'||!['service','maintenance','construction'].includes(row.jobType)||!Array.isArray(row.visitDates)||!Array.isArray(row.reportIds))throw new JobBlocked('service_job_contract');
  for(const row of value.reports)if(!exactKeys(row,reportKeys)||row.kind!=='visit'||typeof row.text!=='string'||typeof row.date!=='string')throw new JobBlocked('service_report_contract');
  return value;
}
export function validateManifest(value){
  validateLegacy('photo-manifest',value);
  if(!exactKeys(value,photoManifestSchema.required)||!Array.isArray(value.photos)||value.count!==value.photos.length||!Array.isArray(value.contactSheets)||!Array.isArray(value.problems)||!Number.isInteger(value.newThisRun)||value.newThisRun<0||value.newThisRun>value.count)throw new JobBlocked('photo_manifest_contract');
  for(const row of value.photos)if(typeof row.file!=='string'||/[\\/]/.test(row.file)||!Number.isInteger(row.n)||!row.job||!row.taken||!['job attachment','field report'].includes(row.src))throw new JobBlocked('photo_row_contract');
  return value;
}
