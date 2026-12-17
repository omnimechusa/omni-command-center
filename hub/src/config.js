import {requireThat} from './errors.js';
export const TENANT='f84cdcfc-23df-4903-8720-565585fa7f8e';
export const CLIENT='f6df4acf-9197-40db-a065-b3fe92ac7bb8';
export const AUDIENCE='api://'+CLIENT;
export const SITE='omnimechusa.sharepoint.com,7bc82254-4195-49cb-82f9-ad8d1de6b3b0,94891a94-15b5-4ec5-b59a-fa0fd72dcc21';
export const ROOT='Open Construction Projects/Claude outputs';
export const BOARDS=ROOT+'/boards';
export function config(env=process.env){
 const azure=!!(env.WEBSITE_INSTANCE_ID||env.WEBSITE_HOSTNAME||env.IDENTITY_ENDPOINT||env.MSI_ENDPOINT||env.CONTAINER_APP_NAME);
 const local=env.HUB_LOCAL_TEST==='1'&&env.NODE_ENV==='test'&&!azure;
 const authMode=env.HUB_AUTH_MODE||'entra',storageMode=env.HUB_STORAGE_MODE||'azure';
 requireThat(!['test'].includes(authMode)||local,503,'unsafe_config','Test authentication is restricted to explicit local tests.');
 requireThat(storageMode!=='memory'||local,503,'unsafe_config','Memory storage is restricted to explicit local tests.');
 requireThat(['entra','test'].includes(authMode)&&['azure','memory'].includes(storageMode),503,'invalid_config','Unknown authentication/storage mode.');
 requireThat(!env.HUB_TENANT_ID||env.HUB_TENANT_ID===TENANT,503,'invalid_config','Unexpected tenant.');
 requireThat(!env.HUB_AUDIENCE||env.HUB_AUDIENCE===AUDIENCE,503,'invalid_config','Unexpected audience.');
 requireThat(!env.HUB_SITE_ID||env.HUB_SITE_ID===SITE,503,'invalid_config','Only the selected OmniMech site is supported.');
 const staging=env.HUB_WRITE_MODE!=='production';
 requireThat(env.HUB_WRITE_MODE===undefined||['staging','production'].includes(env.HUB_WRITE_MODE),503,'invalid_config','Unknown write mode.');
 requireThat(!local||staging,503,'unsafe_config','Local tests cannot enable production writes.');
 const origins=(env.HUB_ALLOWED_ORIGINS||'https://omnimechusa.github.io').split(',').map(s=>s.trim()).filter(Boolean);
 requireThat(origins.every(s=>s!=='*'&&/^https?:\/\//.test(s)),503,'invalid_config','CORS requires exact origins.');
 return {tenant:TENANT,clientId:CLIENT,audience:AUDIENCE,siteId:SITE,azure,local,authMode,storageMode,staging,origins,ownerFallbackOn:env.HUB_OWNER_FALLBACK_ON==='1',
   testPublicKey:env.HUB_TEST_PUBLIC_KEY_PEM,driveId:env.HUB_DRIVE_ID||'',keyId:env.HUB_GRAPH_KEY_ID||'',certificateThumbprint:env.HUB_GRAPH_CERT_SHA256||'',
   keyVaultUrl:env.HUB_KEY_VAULT_URL||'',managedIdentityClientId:env.AZURE_CLIENT_ID,
   tableUrl:env.HUB_TABLE_URL||'',auditTable:env.HUB_AUDIT_TABLE||'HubAudit',healthTable:env.HUB_HEALTH_TABLE||'HubHealth',
   blobUrl:env.HUB_BLOB_URL||'',overlayContainer:env.HUB_OVERLAY_CONTAINER||'hub-staging',auditContainer:env.HUB_AUDIT_CONTAINER||'hub-audit',
   machines:JSON.parse(env.HUB_MACHINE_SOURCES||'{}'),sourceDefinitions:JSON.parse(env.HUB_SOURCE_DEFINITIONS||'{}'),manualJobs:JSON.parse(env.HUB_MANUAL_JOB_IDS||'[]'),alertsEnabled:env.HUB_ALERTS_ENABLED==='1',alertSecretName:env.HUB_ALERT_WEBHOOK_SECRET||'teams-alert-webhook',maxBytes:16*1024*1024};
}
