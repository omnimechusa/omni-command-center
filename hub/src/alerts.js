import {createHash} from 'node:crypto';
import {SecretClient} from '@azure/keyvault-secrets';
import {managedCredential} from './graph.js';
import {HubError,requireThat} from './errors.js';
// Explicitly off until the owner configures the new Key Vault alert route.
export function createAlertDispatcher(cfg,{persistence,secretClient,fetcher=fetch,now=()=>new Date()}={}){
 let client=secretClient;
 return async function alert(source){
  if(!cfg.alertsEnabled)return {status:'disabled'};
  const cadence=source.cadenceSeconds,baseline=source.firstRedAt||source.lastGood;
  if(source.status!=='red'||!cadence||!source.cadenceVerified||!baseline||now().getTime()-Date.parse(baseline)<2*cadence*1000)return {status:'not_due'};
  requireThat(cfg.keyVaultUrl&&/^[A-Za-z0-9-]{1,127}$/.test(cfg.alertSecretName||''),503,'alert_config','Alert webhook enrollment is unavailable.');
  client||=new SecretClient(cfg.keyVaultUrl,managedCredential(cfg));let secret;try{secret=await client.getSecret(cfg.alertSecretName);}catch{throw new HubError(503,'alert_config','Alert webhook is unavailable.');}
  let url;try{url=new URL(secret.value);}catch{throw new HubError(503,'alert_config','Alert webhook enrollment is invalid.');}
  requireThat(url.protocol==='https:'&&/(^|\.)(?:logic\.azure\.com|api\.powerplatform\.com)$/.test(url.hostname),503,'alert_config','Alert destination is not a Teams workflow endpoint.');
  const day=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(now());
  const identity=source.path||source.id,id='alert-'+createHash('sha256').update(identity).digest('hex').slice(0,24)+'-'+day,digest=createHash('sha256').update(identity+'|'+day).digest('hex');
  const reservation=await persistence.reserve(id,'hub-alert',digest);if(!reservation.fresh)return {status:'already_attempted'};
  await persistence.audit(id,'hub-alert',{status:'prepared',source:source.id,when:now().toISOString(),who:'hub-alert'});
  const text='Omni source '+source.id+' is still unavailable. It affects '+(source.path||'the named board source')+'. Last good: '+(source.lastGood||'not recorded')+'. '+(source.error||'Its writer is overdue.')+' Fix: retry this source in Health; if it stays red, check the named writer or sign-in requirement.';
  try{
   const response=await fetcher(url,{method:'POST',redirect:'error',headers:{'content-type':'application/json'},body:JSON.stringify({type:'message',attachments:[{contentType:'application/vnd.microsoft.card.adaptive',content:{type:'AdaptiveCard',version:'1.4',body:[{type:'TextBlock',text,wrap:true}]}}]}),signal:AbortSignal.timeout(15000)});
   if(!response.ok)throw Error();await persistence.audit(id,'hub-alert',{status:'completed'});return {status:'sent'};
  }catch{await persistence.audit(id,'hub-alert',{status:'failed',reason:'alert_delivery_unconfirmed'});return {status:'delivery_unconfirmed'};}
  // A possibly accepted webhook is never blindly retried; one reserved delivery attempt per source/PT day.
 };
}
