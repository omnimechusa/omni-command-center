import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import {readFileSync,existsSync} from 'node:fs';
import {normalizePath} from './paths.js';
import {HubError,requireThat} from './errors.js';
import {validateCSVStructure} from './text-contracts.js';
import {createArtifactRegistry} from './artifact-contracts.js';
import {fileURLToPath} from 'node:url';
const ajv=new Ajv({allErrors:true,strict:false});
addFormats(ajv);
const schema=name=>JSON.parse(readFileSync(new URL('../schemas/'+name+'-v1.json',import.meta.url),'utf8'));
export const actionEnvelope=ajv.compile(schema('actions'));
const dispatch=ajv.compile(schema('dispatch')),docs=ajv.compile(schema('docs'));
const manifestURL=new URL('../schemas/manifest.v1.json',import.meta.url);
export const contractManifest=existsSync(manifestURL)?JSON.parse(readFileSync(manifestURL,'utf8')):{version:1,complete:false,feeds:[],pending:['Manifest not installed.']};
requireThat(contractManifest.version===1&&Array.isArray(contractManifest.feeds),503,'contract_config','Feed contract manifest must be version 1.');
const artifactRegistry=createArtifactRegistry(contractManifest,fileURLToPath(new URL('../schemas/',import.meta.url)),safeObject);
const registered=new Map();
for(const feed of contractManifest.feeds){
 requireThat(typeof feed.path==='string'&&feed.schema&&['json','text','bytes'].includes(feed.format),503,'contract_config','Registered feed contract lacks its path, format or schema.');
 const path=normalizePath(feed.path);requireThat(!registered.has(path),503,'contract_config','Duplicate registered feed path.');
 if(feed.schemaFile){requireThat(/^feeds-v1\/[a-zA-Z0-9_.-]+\.json$/.test(feed.schemaFile),503,'contract_config','Contract artifact must stay in feeds-v1.');const artifact=JSON.parse(readFileSync(new URL('../schemas/'+feed.schemaFile,import.meta.url),'utf8'));requireThat(JSON.stringify(artifact)===JSON.stringify(feed.schema),503,'contract_config','Inline and versioned feed schema artifacts differ.');}
 registered.set(path,{...feed,validate:ajv.compile(feed.schema)});
}
const registeredPatterns=[];
for(const feed of contractManifest.patterns||[]){
 requireThat(typeof feed.pattern==='string'&&feed.pattern.startsWith('^')&&feed.pattern.endsWith('$')&&feed.schema&&['json','text','bytes'].includes(feed.format),503,'contract_config','Dynamic contract requires an anchored path pattern, format and declared schema.');
 if(feed.schemaFile){requireThat(/^feeds-v1\/[a-zA-Z0-9_.-]+\.json$/.test(feed.schemaFile),503,'contract_config','Dynamic contract artifact must stay in feeds-v1.');const artifact=JSON.parse(readFileSync(new URL('../schemas/'+feed.schemaFile,import.meta.url),'utf8'));requireThat(JSON.stringify(artifact)===JSON.stringify(feed.schema),503,'contract_config','Dynamic inline and versioned schemas differ.');}
 registeredPatterns.push({...feed,match:new RegExp(feed.pattern),validate:ajv.compile(feed.schema)});
}
function registeredFeed(path){
 if(registered.has(path))return registered.get(path);
 const matches=registeredPatterns.filter(feed=>feed.match.test(path));requireThat(matches.length<=1,503,'contract_config','Multiple dynamic contracts match one feed path.',path);return matches[0];
}
export function validateEnvelope(body){requireThat(actionEnvelope(body),400,'invalid_action','Action envelope does not match actions-v1.');}
export function safeObject(value,depth=0){
 requireThat(depth<40,400,'invalid_document','Document nesting is too deep.');
 if(value&&typeof value==='object')for(const [key,item] of Object.entries(value)){
  requireThat(!['__proto__','prototype','constructor'].includes(key),400,'invalid_document','Reserved object keys are not allowed.');safeObject(item,depth+1);
  requireThat(!/^(?:access[_-]?token|refresh[_-]?token|client[_-]?secret|password|sessionKey|api[_-]?key|private[_-]?key)$/i.test(key),400,'credential_field_forbidden','Credential fields must stay in Key Vault, not board documents.');
 }
 if(typeof value==='number')requireThat(Number.isFinite(value),400,'invalid_document','Nonfinite document numbers are not allowed.');
}
export function contractStatus(path){const artifact=artifactRegistry.find(path);if(artifact)return {registered:true,id:artifact.id,format:'artifact',artifact:true,schemaInput:artifact.schemaInput,version:1,sourceValidated:artifact.sourceValidated===true,coverageStatus:artifact.coverageStatus,...(artifact.pattern?{pattern:artifact.pattern}:{})};const feed=registeredFeed(path);return feed?{registered:true,id:feed.id,format:feed.format,version:feed.version||1,sourceValidated:feed.sourceValidated===true,coverageStatus:feed.coverageStatus||'declared-unverified',...(feed.pattern?{pattern:feed.pattern}:{})}:{registered:false,sourceValidated:false,coverageStatus:'unregistered-legacy-source'};}
export function validateArtifactBytes(path,wire){try{return artifactRegistry.validate(path,wire);}catch(error){throw new HubError(400,error.artifactCode||'artifact_contract_failed','Artifact raw bytes failed their declared format contract.');}}
// A writer must meet every declared contract. An unverified/provisional contract cannot break a legacy GET.
export function validateFeed(path,value,{mode='write'}={}){
 if(artifactRegistry.find(path)){validateArtifactBytes(path,value);return value;}
 const feed=registeredFeed(path);let validator;
 if(feed){if(mode==='read'&&feed.sourceValidated!==true)return value;validator=feed.validate;}
 else if(path.endsWith('/dispatch/week.json')&&mode!=='read')validator=dispatch;
 else if(mode!=='read'&&value&&Object.hasOwn(value,'docs'))validator=docs;
 let candidate=value;
 if(feed?.format==='json'&&(Buffer.isBuffer(value)||typeof value==='string')){try{candidate=JSON.parse(value.toString().replace(/^\uFEFF/,''));}catch{throw new HubError(mode==='read'?503:400,'contract_failed','Source is not valid registered JSON.',path);}}
 if(feed?.format==='text'&&Buffer.isBuffer(value))candidate=value.toString('utf8');
 if(feed?.semanticFormat==='csv'){
  try{validateCSVStructure(candidate);}catch{throw new HubError(mode==='read'?503:400,'contract_failed','Source CSV structure failed its declared v1 feed contract.',path);}
 }
 if(validator&&!validator(candidate))throw new HubError(mode==='read'?503:400,'contract_failed','Source failed its declared v1 feed contract.',path);
 return value;
}
export const validateWrite=(path,value)=>validateFeed(path,value,{mode:'write'});
