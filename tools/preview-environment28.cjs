// Pure ARM response validation. No Azure/network operations or hostname synthesis.
const assert=require('node:assert/strict'),fs=require('node:fs');
const PR=/^[1-9][0-9]{0,10}$/;
function expectedSite(env){
 assert(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(env.AZURE_SUBSCRIPTION_ID||''),'Valid configured subscription required');
 for(const key of ['AZURE_RESOURCE_GROUP','AZURE_SWA_NAME'])assert(/^[a-z0-9._()-]{1,90}$/i.test(env[key]||''),'Valid configured '+key+' required');
 return '/subscriptions/'+env.AZURE_SUBSCRIPTION_ID+'/resourceGroups/'+env.AZURE_RESOURCE_GROUP+'/providers/Microsoft.Web/staticSites/'+env.AZURE_SWA_NAME;
}
function swaOrigin(value){
 assert.equal(typeof value,'string');const u=new URL(value);
 assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!u.search&&!u.hash&&u.pathname==='/'&&/^[a-z0-9-]+(?:\.[a-z0-9-]+)*\.azurestaticapps\.net$/.test(u.hostname),'Exact HTTPS SWA origin required');
 return u.origin;
}
function siteIdentity(site,env){
 const id=expectedSite(env);assert.equal(String(site.id).toLowerCase(),id.toLowerCase(),'ARM site differs from configured resource');
 const hostname=site.properties?.defaultHostname??site.defaultHostname;
 const origin=swaOrigin('https://'+hostname);return {id,origin};
}
function list(value){const rows=Array.isArray(value)?value:value?.value;assert(Array.isArray(rows),'ARM environment array required');assert(!value?.nextLink,'Paginated environment response must not be treated as complete quota');return rows;}
const properties=row=>row.properties||row;
function environmentName(row,siteId){
 const name=String(row.name||'').split('/').at(-1);assert(name,'ARM environment name required');
 assert.equal(String(row.id).toLowerCase(),(siteId+'/builds/'+name).toLowerCase(),'Environment belongs to a different site/resource');
 return name;
}
function quota(site,environments,pr,env){
 pr=String(pr);assert(PR.test(pr)&&pr===pr.trim(),'Valid bounded PR number required');const selected=siteIdentity(site,env),rows=list(environments),names=rows.map(r=>environmentName(r,selected.id));
 const previews=names.filter(n=>n!=='default'),existing=previews.some(n=>n===pr||n==='pr'+pr);
 assert(existing||previews.length<3,'SWA Free preview quota reached; no paid upgrade or automatic deletion');
 return {existing,previewCount:previews.length,siteId:selected.id};
}
function verifyDeployment(site,environments,pr,branch,deployedURL,env){
 pr=String(pr);assert(PR.test(pr)&&pr===pr.trim(),'Valid bounded PR number required');assert(typeof branch==='string'&&branch.length>0&&!/[\r\n]/.test(branch),'Exact PR head ref required');
 const selected=siteIdentity(site,env),origin=swaOrigin(deployedURL);assert.notEqual(origin,selected.origin,'Production SWA hostname refused');
 const matches=list(environments).filter(row=>{
  const name=environmentName(row,selected.id);return (name===pr||name==='pr'+pr)&&properties(row).hostname===new URL(origin).hostname;
 });
 assert.equal(matches.length,1,'Deployment URL must match exactly one actual ARM preview for this PR');
 const row=matches[0],p=properties(row),name=environmentName(row,selected.id);
 assert([pr,'pr'+pr].includes(String(p.buildId)),'ARM buildId differs from PR environment');
 assert.equal(p.sourceBranch,branch,'ARM sourceBranch differs from exact PR head ref');assert.equal(p.status,'Ready','ARM preview is not Ready');
 return {origin,siteId:selected.id,environmentId:row.id,environmentName:name,buildId:String(p.buildId),sourceBranch:p.sourceBranch,status:p.status};
}
function mergeOrigins(configured,platform,origin){
 assert(typeof configured==='string'&&Array.isArray(platform),'Existing configured/platform origins required');
 const origins=[...new Set([...configured.split(','),...platform,'https://omnimechusa.github.io',origin].map(s=>{assert.equal(typeof s,'string');return s.trim();}).filter(Boolean))];
 for(const value of origins){const u=new URL(value);assert(!value.includes('*')&&['http:','https:'].includes(u.protocol)&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'&&value===u.origin,'Only existing exact safe origins are preserved');}
 return origins;
}
module.exports={expectedSite,swaOrigin,quota,verifyDeployment,mergeOrigins};
if(require.main===module){
 try{
  const [phase,...args]=process.argv.slice(2),options={};assert(['quota','verify'].includes(phase));assert.equal(args.length%2,0);for(let i=0;i<args.length;i+=2){assert(/^--[a-z]+$/.test(args[i]));assert(!Object.hasOwn(options,args[i]));options[args[i]]=args[i+1];}
  const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')),site=read(options['--site']),environments=read(options['--environments']);
  let result=phase==='quota'?quota(site,environments,process.env.PR_NUMBER,process.env):verifyDeployment(site,environments,process.env.PR_NUMBER,process.env.PR_BRANCH,process.env.PREVIEW_URL,process.env);
  if(phase==='verify'){const prior=read(options['--origins']);result.origins=mergeOrigins(prior.configured,prior.platform,result.origin);assert(options['--out']);fs.writeFileSync(options['--out'],JSON.stringify(result,null,2));}
  console.log(JSON.stringify(result));
 }catch(e){console.error('SWA preview metadata rejected: '+e.message);process.exitCode=1;}
}
