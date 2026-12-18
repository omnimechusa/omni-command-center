const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),cp=require('node:child_process');
const helper=require('./preview-environment28.cjs');
function run(){
 let count=0;const ok=fn=>{fn();count++;},bad=fn=>{assert.throws(fn);count++;};
 const env={AZURE_SUBSCRIPTION_ID:'f84cdcfc-23df-4903-8720-565585fa7f8e',AZURE_RESOURCE_GROUP:'fixture-rg',AZURE_SWA_NAME:'fixture-swa'},id=helper.expectedSite(env);
 // Reported real deployment shape; resource IDs/default hostname are synthetic.
 const hostname='victorious-hill-0f13d711e-38.westus2.6.azurestaticapps.net',origin='https://'+hostname;
 const site={id,properties:{defaultHostname:'fixture-default.6.azurestaticapps.net'}},row={id:id+'/builds/38',name:'38',properties:{buildId:'38',sourceBranch:'round28',status:'Ready',hostname}};
 const verify=(r=row,url=origin,s=site,branch='round28')=>helper.verifyDeployment(s,{value:[r]},38,branch,url,env);
 ok(()=>assert.equal(verify().origin,origin));
 ok(()=>assert.equal(verify({...row,properties:{...row.properties},name:'fixture-swa/38'}).environmentName,'38'));
 ok(()=>assert.equal(helper.verifyDeployment({id,defaultHostname:site.properties.defaultHostname},[{id:row.id,name:'38',...row.properties}],38,'round28',origin,env).origin,origin));
 ok(()=>assert.equal(verify({...row,id:id+'/builds/pr38',name:'pr38',properties:{...row.properties,buildId:'pr38'}}).environmentName,'pr38'));
 ok(()=>assert.equal(verify({...row,id:row.id.toUpperCase()}).origin,origin));
 for(const url of ['https://foreign-site-38.westus2.6.azurestaticapps.net','https://evil.example','https://user:pass@'+hostname,'https://'+hostname+'?token=x','https://'+hostname+'/#x','https://'+hostname+'/path','http://'+hostname,'https://'+hostname+':444'])bad(()=>verify(row,url));
 for(const patch of [{sourceBranch:'other-branch'},{sourceBranch:'refs/heads/round28'},{status:'Deploying'},{status:'Failed'},{buildId:'39'},{hostname:'foreign-site.azurestaticapps.net'}])bad(()=>verify({...row,properties:{...row.properties,...patch}}));
 bad(()=>verify({...row,id:id.replace('fixture-swa','foreign-site')+'/builds/38'}));
 bad(()=>verify(row,origin,{...site,id:id.replace('fixture-rg','foreign-rg')}));
 bad(()=>verify({...row,name:'39',id:id+'/builds/39'}));
 bad(()=>helper.verifyDeployment(site,{value:[row,row]},38,'round28',origin,env));
 bad(()=>verify({...row,properties:{...row.properties,hostname:site.properties.defaultHostname}},'https://'+site.properties.defaultHostname));
 bad(()=>helper.verifyDeployment(site,{value:[row],nextLink:'https://management.azure.com/more'},38,'round28',origin,env));
 const other=n=>({name:String(n),id:id+'/builds/'+n,properties:{buildId:String(n)}}),full={value:[other('default'),other(38),other(39),other(40)]};
 ok(()=>assert.deepEqual(helper.quota(site,full,38,env),{existing:true,previewCount:3,siteId:id}));
 ok(()=>assert.equal(helper.quota(site,{value:[other('default'),other('pr38'),other(39),other(40)]},38,env).existing,true));
 ok(()=>assert.equal(helper.quota(site,{value:[other('default'),other(39),other(40)]},38,env).existing,false));
 bad(()=>helper.quota(site,{value:[other('default'),other(39),other(40),other(41)]},38,env));
 for(const pr of ['0','38x','-38','38/../39','38\n'])bad(()=>helper.quota(site,{value:[]},pr,env));
 bad(()=>helper.expectedSite({...env,AZURE_SUBSCRIPTION_ID:'-'.repeat(36)}));
 const configured='https://omnimechusa.github.io,http://127.0.0.1:8765',platform=['https://old-preview.azurestaticapps.net','http://localhost:8765'];
 ok(()=>assert.deepEqual(helper.mergeOrigins(configured,platform,origin),[...configured.split(','),...platform,origin]));
 for(const invalid of ['*','https://*.azurestaticapps.net','https://user:password@host.test','https://host.test/path','https://host.test?x=1'])bad(()=>helper.mergeOrigins(invalid,[],origin));
 // Exercise the real CLI with ARM-shaped UTF8-BOM files; no Azure/Git executable.
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'preview-origin28-')),siteFile=path.join(dir,'site.json'),rowsFile=path.join(dir,'rows.json'),priorFile=path.join(dir,'prior.json'),out=path.join(dir,'verified.json');
 fs.writeFileSync(siteFile,'\uFEFF'+JSON.stringify(site));fs.writeFileSync(rowsFile,JSON.stringify({value:[row]}));fs.writeFileSync(priorFile,JSON.stringify({configured,platform}));
 const cli=()=>cp.spawnSync(process.execPath,[path.resolve('tools/preview-environment28.cjs'),'verify','--site',siteFile,'--environments',rowsFile,'--origins',priorFile,'--out',out],{encoding:'utf8',env:{...process.env,...env,PR_NUMBER:'38',PR_BRANCH:'round28',PREVIEW_URL:origin}});
 ok(()=>{assert.equal(cli().status,0);const saved=JSON.parse(fs.readFileSync(out));assert.equal(saved.origin,origin);assert.deepEqual(saved.origins,[...configured.split(','),...platform,origin]);});
 ok(()=>{fs.writeFileSync(rowsFile,JSON.stringify({value:[{...row,properties:{...row.properties,sourceBranch:'foreign'}}]}));assert.notEqual(cli().status,0);});
 return count;
}
module.exports={run};if(require.main===module)console.log('PASS '+run()+' exact ARM preview/quota/origin regression cases; no Azure or Git calls.');
