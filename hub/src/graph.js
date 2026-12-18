import {createHash,randomUUID} from 'node:crypto';
import {ManagedIdentityCredential} from '@azure/identity';
import {CryptographyClient} from '@azure/keyvault-keys';
import {SITE,TENANT,CLIENT} from './config.js';
import {encodedPath,normalizePath} from './paths.js';
import {HubError,requireThat} from './errors.js';

export const managedCredential=cfg=>cfg.managedIdentityClientId?new ManagedIdentityCredential({clientId:cfg.managedIdentityClientId}):new ManagedIdentityCredential();
export function graphTokenProvider(cfg,{credential,cryptoClient,fetcher=fetch,now=()=>Date.now()}={}){
 requireThat(/^https:\/\/[^/.]+\.vault\.azure\.net\/?$/.test(cfg.keyVaultUrl)&&cfg.keyId.startsWith(cfg.keyVaultUrl.replace(/\/$/,'')+'/keys/'),503,'graph_config','A Key Vault key in the configured vault is required.');
 requireThat(/^[A-Za-z0-9_-]{43}$/.test(cfg.certificateThumbprint),503,'graph_config','The certificate SHA256 thumbprint must be base64url.');
 const signer=cryptoClient||new CryptographyClient(cfg.keyId,credential||managedCredential(cfg));
 let cached,pending;
 return async()=>{
  if(cached&&cached.until>now()+60000)return cached.token;
  if(pending)return pending;
  pending=(async()=>{
   const at=Math.floor(now()/1000),endpoint='https://login.microsoftonline.com/'+TENANT+'/oauth2/v2.0/token';
   const header={alg:'PS256',typ:'JWT','x5t#S256':cfg.certificateThumbprint};
   const claims={aud:endpoint,iss:CLIENT,sub:CLIENT,jti:randomUUID(),nbf:at-5,iat:at,exp:at+300};
   const encode=v=>Buffer.from(JSON.stringify(v)).toString('base64url');const unsigned=encode(header)+'.'+encode(claims);
   // Nonexportable certificate key never leaves Key Vault. sign takes a SHA256 digest.
   let signed;try{signed=await signer.sign('PS256',createHash('sha256').update(unsigned).digest());}catch{throw new HubError(503,'key_vault_unavailable','Remote certificate signing is unavailable.');}
   const assertion=unsigned+'.'+Buffer.from(signed.result).toString('base64url');
   let response;try{response=await fetcher(endpoint,{method:'POST',body:new URLSearchParams({client_id:CLIENT,scope:'https://graph.microsoft.com/.default',grant_type:'client_credentials',client_assertion_type:'urn:ietf:params:oauth:client-assertion-type:jwt-bearer',client_assertion:assertion}),signal:AbortSignal.timeout(15000)});}catch{throw new HubError(503,'graph_auth_unavailable','Graph application authentication is unavailable.');}
   if(!response.ok)throw new HubError(503,'graph_auth_unavailable','Graph application authentication was refused.');
   const data=await response.json();requireThat(typeof data.access_token==='string'&&Number.isFinite(Number(data.expires_in)),503,'graph_auth_unavailable','Graph token response is incomplete.');
   cached={token:data.access_token,until:now()+Number(data.expires_in)*1000};return cached.token;
  })().finally(()=>{pending=null;});return pending;
 };
}
export class SelectedSiteGraph {
 constructor(cfg,{token,fetcher=fetch,sleep=ms=>new Promise(r=>setTimeout(r,ms))}={}){this.cfg=cfg;this.token=token||graphTokenProvider(cfg);this.fetcher=fetcher;this.sleep=sleep;this.drivePromise=null;}
 async call(path,options={}){
  requireThat(path.startsWith('/sites/'+encodeURIComponent(SITE)+'/')||this.driveId&&path.startsWith('/drives/'+encodeURIComponent(this.driveId)+'/'),503,'graph_scope','Graph route is outside the selected site drive.');
  const method=options.method||'GET';requireThat(['GET','PUT','POST'].includes(method),503,'graph_scope','Unsupported Graph method.');
  if(method!=='GET')requireThat(this.cfg.staging===false,503,'staging_guard','Staging must not write production SharePoint.');
  if(method==='POST')requireThat(path.endsWith(':/children'),503,'graph_scope','Only selected-drive folder creation is supported.');
  for(let attempt=0;attempt<=3;attempt++){
   let response;
   try{response=await this.fetcher('https://graph.microsoft.com/v1.0'+path,{...options,method,headers:{...options.headers,authorization:'Bearer '+await this.token()},redirect:'manual',signal:AbortSignal.timeout(30000)});}catch(error){if(error instanceof HubError)throw error;if(attempt<3){await this.sleep(250*2**attempt);continue;}throw new HubError(503,'graph_unavailable','The selected SharePoint source is unavailable.');}
   if([429,500,502,503,504].includes(response.status)&&attempt<3){const delay=Math.min(10000,Math.max(250,Number(response.headers.get('retry-after'))*1000||250*2**attempt));await this.sleep(delay);continue;}
   if(response.status===404)throw new HubError(404,'not_found','The selected file is not present.');
   if([409,412].includes(response.status))throw new HubError(409,'version_conflict','The file changed; refresh before saving.');
   if(!response.ok&&![301,302,303,307,308].includes(response.status))throw new HubError(response.status===403?503:503,'graph_unavailable',response.status===403?'The Hub application cannot access the selected site.':'The selected SharePoint source returned an error.');
   return response;
  }
 }
 async drive(){
  if(!this.drivePromise)this.drivePromise=(async()=>{
   const response=await this.call('/sites/'+encodeURIComponent(SITE)+'/drive?$select=id,driveType');const value=await response.json();
   requireThat(typeof value.id==='string'&&(!this.cfg.driveId||this.cfg.driveId===value.id),503,'drive_mismatch','Configured drive does not match the selected site document drive.');this.driveId=value.id;return value.id;
  })().catch(error=>{this.drivePromise=null;throw error;});
  return this.drivePromise;
 }
 async meta(path){const drive=await this.drive(),canonical=normalizePath(path);const response=await this.call('/drives/'+encodeURIComponent(drive)+'/root:/'+encodedPath(canonical)+'?$select=id,name,size,eTag,lastModifiedDateTime,file,folder,parentReference');return {...await response.json(),path:canonical};}
 async resolveItem(id){
  requireThat(typeof id==='string'&&/^[A-Za-z0-9!_.-]{1,200}$/.test(id),400,'invalid_item','Invalid selected-drive item ID.');
  const drive=await this.drive();const response=await this.call('/drives/'+encodeURIComponent(drive)+'/items/'+encodeURIComponent(id)+'?$select=id,name,size,eTag,lastModifiedDateTime,file,folder,parentReference');const value=await response.json();
  const parent=value.parentReference;
  requireThat(parent?.driveId===drive&&typeof parent.path==='string'&&parent.path.includes('root:'),403,'foreign_item','Item is not in the selected site drive.');
  let prefix=parent.path.slice(parent.path.indexOf('root:')+5).replace(/^\//,'');
  // Graph metadata paths may encode spaces. Decode that trusted metadata exactly once,
  // then run the same traversal/ambiguity guard used for explicit paths.
  if(/%[0-9a-f]{2}/i.test(prefix)){try{prefix=decodeURIComponent(prefix);}catch{throw new HubError(503,'invalid_item_path','Selected-drive item metadata path cannot be resolved.');}}
  return {...value,path:normalizePath((prefix?prefix+'/':'')+value.name)};
 }
 async read(path){
  const meta=await this.meta(path);requireThat(!meta.folder,400,'not_file','Use list for a folder.');requireThat(meta.size<=this.cfg.maxBytes,413,'source_too_large','Source exceeds the bounded file read size.');
  let response=await this.call('/drives/'+encodeURIComponent(await this.drive())+'/items/'+encodeURIComponent(meta.id)+'/content');
  if(response.status>=300&&response.status<400){
   const location=response.headers.get('location');let url;try{url=new URL(location);}catch{throw new HubError(503,'invalid_download','Graph did not return a valid content download.');}
   requireThat(url.protocol==='https:'&&/(^|\.)sharepoint\.com$/i.test(url.hostname)&&!url.username&&!url.password,503,'invalid_download','Content redirect is outside SharePoint.');
   try{response=await this.fetcher(url,{redirect:'error',signal:AbortSignal.timeout(30000)});}catch{throw new HubError(503,'download_unavailable','SharePoint file download is unavailable.');}
   if(!response.ok)throw new HubError(503,'download_unavailable','SharePoint file download failed.');
  }
  const declared=Number(response.headers.get('content-length'));requireThat(!declared||declared<=this.cfg.maxBytes,413,'source_too_large','Source exceeds the bounded file read size.');
  const reader=response.body?.getReader();let bytes;
  if(reader){const chunks=[];let count=0;while(true){const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>this.cfg.maxBytes){await reader.cancel();throw new HubError(413,'source_too_large','Source exceeds the bounded file read size.');}chunks.push(Buffer.from(value));}bytes=Buffer.concat(chunks);}
  else bytes=Buffer.from(await response.arrayBuffer());
  requireThat(bytes.length<=this.cfg.maxBytes,413,'source_too_large','Source exceeds the bounded file read size.');return {bytes,meta};
 }
 async list(path){
  const parent=await this.meta(path);requireThat(parent.folder,400,'not_folder','The selected source is not a folder.');const drive=await this.drive();let next='/drives/'+encodeURIComponent(drive)+'/items/'+encodeURIComponent(parent.id)+'/children?$select=id,name,size,eTag,lastModifiedDateTime,file,folder,parentReference&$top=200';const values=[];const seen=new Set();
  while(next){requireThat(!seen.has(next)&&seen.size<100,503,'list_incomplete','Source listing is incomplete.');seen.add(next);const response=await this.call(next);const data=await response.json();requireThat(Array.isArray(data.value),503,'invalid_source','Source listing has an unexpected shape.');values.push(...data.value.map(v=>({...v,path:path+'/'+v.name})));next=null;
   if(data['@odata.nextLink']){const url=new URL(data['@odata.nextLink']);requireThat(url.origin==='https://graph.microsoft.com'&&url.pathname.startsWith('/v1.0/drives/'+encodeURIComponent(drive)+'/items/'+encodeURIComponent(parent.id)+'/children'),503,'graph_scope','Invalid continuation route.');next=url.pathname.slice(5)+url.search;}
  }return values;
 }
 async put(path,bytes,ifMatch){
  requireThat(!this.cfg.staging,503,'staging_guard','Staging cannot write production SharePoint.');
  const drive=await this.drive(),headers={'content-type':path.endsWith('.json')?'application/json':'text/plain',...(ifMatch?{'if-match':ifMatch}:{'if-none-match':'*'})};
  const response=await this.call('/drives/'+encodeURIComponent(drive)+'/root:/'+encodedPath(path)+':/content',{method:'PUT',headers,body:bytes});return {...await response.json(),path};
 }
 async folder(path){const drive=await this.drive(),parts=normalizePath(path).split('/'),name=parts.pop();requireThat(parts.length>0,403,'folder_forbidden','Drive-root folder creation is forbidden.');const response=await this.call('/drives/'+encodeURIComponent(drive)+'/root:/'+encodedPath(parts.join('/'))+':/children',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({name,folder:{},'@microsoft.graph.conflictBehavior':'fail'})});return {...await response.json(),path};}
}
