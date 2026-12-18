// Two legacy SOURCE carriers only. Client credentials remain forbidden everywhere.
// Plaintext exists only in the original SP file, existing KV and transient server RAM.
import {createHash,timingSafeEqual} from 'node:crypto';
import {SecretClient} from '@azure/keyvault-secrets';
import {managedCredential} from './graph.js';
import {safeObject} from './contracts.js';
import {HubError,requireThat} from './errors.js';
import {BOARDS} from './config.js';
const carriers=[BOARDS+'/proposal/bids.json',BOARDS+'/proposal/filing.json'];
const own=(value,key)=>Object.prototype.hasOwnProperty.call(value,key);
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function containsValue(node,value){
 if(typeof node==='string')return node.includes(value);
 return node&&typeof node==='object'&&Object.entries(node).some(([key,item])=>key.includes(value)||containsValue(item,value));
}
export const legacyPlanroomPath=path=>carriers.find(p=>p.toLowerCase()===path.toLowerCase())||null;
export function planroomSecretName(path,id,index,url){
 const canonical=legacyPlanroomPath(path);requireThat(canonical,403,'legacy_carrier_forbidden','Only the two named legacy source carriers are supported.');
 return 'legacy-planroom-link-'+createHash('sha256').update(JSON.stringify([canonical,id,index,url??null])).digest('hex').slice(0,32);
}
function reference(path,id,index,link){return {kind:'key-vault',secretName:planroomSecretName(path,id,index,link.url),purpose:'planroom-link-password'};}
function slots(document){
 const rows=[];
 if(object(document?.docs))for(const [id,row]of Object.entries(document.docs))if(object(row)&&Array.isArray(row.links))for(const [index,link]of row.links.entries()){
  if(object(link)&&(own(link,'password')||own(link,'credentialRef28')))rows.push({id,index,link});
 }
 return rows;
}
const parse=bytes=>{try{return JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,''));}catch{throw new HubError(503,'legacy_source_invalid','Legacy source is not valid JSON.');}};
export function createLegacyPlanroomPolicy({cfg={},getSecret}={}){
 let client;
 async function secret(name){
  try{
   if(!getSecret){requireThat(/^https:\/\/[a-z0-9-]+\.vault\.azure\.net\/?$/i.test(cfg.keyVaultUrl||''),503,'legacy_key_vault_unavailable','The existing configured Key Vault is required.');client||=new SecretClient(cfg.keyVaultUrl,managedCredential(cfg));}
   const value=getSecret?await getSecret(name):(await client.getSecret(name)).value;
   requireThat(typeof value==='string'&&value.length>0,503,'legacy_key_vault_unavailable','The named legacy credential has not been copied to Key Vault.');return value;
  }catch{throw new HubError(503,'legacy_key_vault_unavailable','The named legacy credential is unavailable in the existing Key Vault.');}
 }
 async function projectDocument(path,document){
  if(!legacyPlanroomPath(path))return document;
  const projected=structuredClone(document),knownValues=[];
  for(const {id,index,link}of slots(projected)){
   const ref=reference(path,id,index,link),value=await secret(ref.secretName);knownValues.push(value);
   if(own(link,'password')){
    requireThat(typeof link.password==='string'&&link.password.length>0,503,'legacy_source_credential_invalid','The known source credential shape is unsupported.');
    const a=Buffer.from(value),b=Buffer.from(link.password);
    requireThat(a.length===b.length&&timingSafeEqual(a,b),503,'legacy_copy_required','The current source credential must be copied unchanged to its named Key Vault entry.');
    requireThat(!own(link,'credentialRef28')||equal(link.credentialRef28,ref),503,'legacy_reference_conflict','The source has conflicting credential reference metadata.');
    delete link.password;link.credentialRef28=ref;
   }else requireThat(equal(link.credentialRef28,ref),503,'legacy_reference_conflict','The source credential reference does not match its fixed location.');
  }
  safeObject(projected);
  requireThat(knownValues.every(value=>!containsValue(projected,value)),503,'legacy_source_secret_repeated','A copied source credential also appears outside the known carrier field; projection is refused.');return projected;
 }
 async function projectRead(path,result){
  if(!legacyPlanroomPath(path))return result;
  const document=parse(result.bytes),projected=await projectDocument(path,document);
  if(equal(document,projected))return result;
  const bom=result.bytes.subarray(0,3).equals(Buffer.from([239,187,191]))?'\uFEFF':'';
  const bytes=Buffer.from(bom+JSON.stringify(projected));return {...result,bytes,meta:{...result.meta,size:bytes.length}};
 }
 async function prepareWrite(path,bytes,before,{restoreSourceFields=false}={}){
  if(!legacyPlanroomPath(path))return bytes;
  const submitted=parse(bytes);safeObject(submitted); // Even unchanged/empty client password fields are refused.
  const baseline=parse(before.bytes),expected=await projectDocument(path,baseline),outgoing=structuredClone(submitted);
  const allowed=new Set();
  for(const {id,index,link}of slots(baseline)){
   const known=await secret(reference(path,id,index,link).secretName);
   requireThat(!containsValue(submitted,known),400,'legacy_plaintext_forbidden','Copied planroom credentials cannot be submitted in client document text.');
   const previous=expected.docs[id].links[index],next=submitted.docs?.[id]?.links?.[index];
   requireThat(object(next)&&next.url===previous.url&&equal(next.credentialRef28,previous.credentialRef28),409,'legacy_credential_binding_changed','Existing credential-bearing links and their server references must be retained unchanged.');
   allowed.add(JSON.stringify([id,index]));
   if(restoreSourceFields&&own(link,'password')){delete outgoing.docs[id].links[index].credentialRef28;outgoing.docs[id].links[index].password=link.password;}
  }
  for(const {id,index}of slots(submitted))requireThat(allowed.has(JSON.stringify([id,index])),400,'legacy_reference_forged','Client credential references cannot be introduced or moved.');
  // Staging/audit retain references only. Production restores only exact pre-existing
  // server-held fields in this transient final buffer, under FileStore's current CAS.
  return restoreSourceFields?Buffer.from((bytes.subarray(0,3).equals(Buffer.from([239,187,191]))?'\uFEFF':'')+JSON.stringify(outgoing)):bytes;
 }
 return {projectDocument,projectRead,prepareWrite};
}
