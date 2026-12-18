import {createRemoteJWKSet,importSPKI,jwtVerify} from 'jose';
import {TENANT,AUDIENCE} from './config.js';
import {HubError,requireThat} from './errors.js';
const issuer='https://login.microsoftonline.com/'+TENANT+'/v2.0';
const v1issuer='https://sts.windows.net/'+TENANT+'/';
export function createAuthenticator(cfg,{keySet}={}){
 let keys=keySet;
 if(!keys&&cfg.authMode==='entra')keys=createRemoteJWKSet(new URL('https://login.microsoftonline.com/'+TENANT+'/discovery/v2.0/keys'),{timeoutDuration:5000,cooldownDuration:30000,cacheMaxAge:3600000});
 let testKey;
 return async function authenticate(headers){
  const value=headers.get('authorization')||'';
  requireThat(/^Bearer [A-Za-z0-9_.-]+$/.test(value)&&value.length<20000,401,'invalid_token','A valid Omni Hub access token is required.');
  try{
   if(cfg.authMode==='test'){
    requireThat(cfg.local&&cfg.testPublicKey,503,'unsafe_config','Signed local test key is not configured.');
    testKey||=await importSPKI(cfg.testPublicKey,'RS256');
   }
   const {payload,protectedHeader}=await jwtVerify(value.slice(7),cfg.authMode==='test'?testKey:keys,{algorithms:['RS256'],audience:AUDIENCE,issuer:[issuer,v1issuer],requiredClaims:['exp','iat','nbf','tid','oid','sub','scp'],clockTolerance:30});
   requireThat(protectedHeader.alg==='RS256'&&payload.tid===TENANT&&payload.aud===AUDIENCE,401,'invalid_token','Token tenant or audience is invalid.');
   requireThat(payload.iss===(payload.ver==='1.0'?v1issuer:issuer),401,'invalid_token','Token version and issuer do not match.');
   requireThat(typeof payload.scp==='string'&&payload.scp.split(' ').includes('access_as_user'),403,'missing_scope','Delegated access_as_user scope is required.');
   const upn=String(payload.preferred_username||payload.upn||'').toLowerCase();
   requireThat(/^[a-z0-9][a-z0-9._+-]{0,63}@omnimechusa\.com$/.test(upn),403,'unknown_identity','A recognized company UPN is required.');
   requireThat(!payload.upn||!payload.preferred_username||payload.upn.toLowerCase()===payload.preferred_username.toLowerCase(),401,'invalid_token','Conflicting token identity claims.');
   return {upn,oid:payload.oid,tenant:payload.tid};
  }catch(error){if(error instanceof HubError)throw error;throw new HubError(401,'invalid_token','Token signature, issuer or validity is invalid.');}
 };
}
