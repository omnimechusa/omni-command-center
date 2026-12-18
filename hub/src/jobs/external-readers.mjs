import {JobBlocked} from './errors.mjs';
export async function managedSecrets(cfg){
  if(!/^https:\/\/[^/.]+\.vault\.azure\.net\/?$/.test(cfg.keyVaultUrl||''))throw new JobBlocked('job_key_vault_config_missing');
  const [{SecretClient},{ManagedIdentityCredential}]=await Promise.all([import('@azure/keyvault-secrets'),import('@azure/identity')]);
  const identity=cfg.managedIdentityClientId?new ManagedIdentityCredential({clientId:cfg.managedIdentityClientId}):new ManagedIdentityCredential();
  return new SecretClient(cfg.keyVaultUrl,identity);
}
export function externalReaders({secrets,lease,fetcher=fetch,now=()=>Date.now(),qboPCOverlapApproved=false}){
  let cached,pendingAuth;
  async function secret(name){try{const result=await secrets.getSecret(name);if(!result?.value)throw Error();return result.value;}catch{throw new JobBlocked('job_secret_unavailable');}}
  async function json(url,options={}){
    let result;try{result=await fetcher(url,{...options,redirect:'error',signal:AbortSignal.timeout(30000)});}catch{throw new Error('api_transport_failed');}
    if(!result.ok){const e=new Error('api_request_failed');e.status=result.status;throw e;}return result.json();
  }
  const buildOps={async get(path){
    if(!/^\/v1\/[a-zA-Z0-9_?&=.,%\/-]+$/.test(path)||path.includes('..')||path.startsWith('/v1/auth'))throw new JobBlocked('buildops_route_refused');
    if(!cached||cached.until<now()+60000){
      pendingAuth||=(async()=>{
        const [clientId,clientSecret,tenant]=await Promise.all([secret('buildops-client-id'),secret('buildops-client-secret'),secret('buildops-tenant-live')]);
        const auth=await json('https://public-api.live.buildops.com/v1/auth/token',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({clientId,clientSecret})});
        if(typeof auth.access_token!=='string')throw new JobBlocked('buildops_auth_incomplete');
        cached={token:auth.access_token,tenant,until:now()+Math.min(Number(auth.expires_in)||9000,9000)*1000};
      })().finally(()=>{pendingAuth=null;});
      await pendingAuth;
    }
    try{return await json('https://public-api.live.buildops.com'+path,{method:'GET',headers:{Authorization:'Bearer '+cached.token,tenantId:cached.tenant}});}catch(error){if(error.status===401)cached=null;throw error;}
  }};
  const qbo={async withSession(callback){
    if(!qboPCOverlapApproved)throw new JobBlocked('qbo_pc_refresh_overlap_not_coordinated');
    if(!lease?.runExclusive)throw new JobBlocked('qbo_shared_refresh_lock_missing');
    return lease.runExclusive('qbo-token-refresh',async(fence={})=>{
      const guard=fence.guard||(()=>{});guard();
      const [id,password,realm,refresh]=await Promise.all(['qbo-client-id','qbo-client-secret','qbo-realm-id','qbo-refresh-token'].map(secret));
      const auth=await json('https://oauth.platform.intuit.com/oauth2/v1/tokens/bearer',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(id+':'+password).toString('base64'),'content-type':'application/x-www-form-urlencoded',Accept:'application/json'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:refresh})});
      if(typeof auth.access_token!=='string'||typeof auth.refresh_token!=='string')throw new JobBlocked('qbo_auth_incomplete');
      // Rotation is committed ONLY to the new Key Vault, before accounting GETs.
      try{guard();await secrets.setSecret('qbo-refresh-token',auth.refresh_token);}catch{throw new JobBlocked('qbo_rotated_token_not_persisted');}
      const read=async(path,query)=>{guard();return json('https://quickbooks.api.intuit.com/v3/company/'+encodeURIComponent(realm)+path+'?'+new URLSearchParams({minorversion:'75',...query}),{method:'GET',headers:{Authorization:'Bearer '+auth.access_token,Accept:'application/json'}});};
      return callback({getReport:(name,params)=>{if(!['AgedReceivables','AgedReceivableDetail','AgedPayables','ProfitAndLoss','BalanceSheet'].includes(name))throw new JobBlocked('qbo_report_not_allowlisted');return read('/reports/'+name,params);},query:async(entity,where)=>{
        if(!['Invoice','Payment','CreditMemo','Account'].includes(entity)||where&&!['Balance > \'0\'','AccountType = \'Bank\''].includes(where))throw new JobBlocked('qbo_query_not_allowlisted');
        const rows=[];for(let start=1;start<=1000001;){const statement='select * from '+entity+(where?' where '+where:'')+' startposition '+start+' maxresults 1000';const data=(await read('/query',{query:statement})).QueryResponse;if(!data)throw new JobBlocked('qbo_query_shape');const page=data[entity]===undefined?[]:Array.isArray(data[entity])?data[entity]:[data[entity]];rows.push(...page);start+=page.length;if(page.length<1000||data.totalCount!==undefined&&start>Number(data.totalCount))return rows;}throw new JobBlocked('qbo_query_page_limit');
      }});
    });
  }};
  return {buildOps,qbo};
}
