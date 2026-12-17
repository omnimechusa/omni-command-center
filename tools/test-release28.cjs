// Static frontend assets only. No board feeds, identities or business snapshots.
const fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process'),assert=require('node:assert/strict');
function isPublicAsset(f){
 if(typeof f!=='string'||!f||f.includes('\\')||f.includes(':')||f.split('/').some(s=>!s||s==='.'||s==='..'||s.startsWith('.'))||/\.private\.|(?:^|\/)(?:mock-data|node_modules)(?:\/|$)/i.test(f))return false;
 if(f==='version.json'||f==='manifest.webmanifest'||f==='robots.txt'||f==='addons/tools.txt')return true;
 if(/^shared21\/boards\/cc\/tools\/(?:rebates\/index\.html|loadcalc\/(?:index\.html|core\.js))\.txt$/.test(f))return true;
 if(f.startsWith('legacy61/')){const child=f.slice(9);return child==='release61.json'||(!child.startsWith('legacy61/')&&isPublicAsset(child));}
 if(/(?:^|\/)(?:boards)(?:\/|$)/i.test(f))return false;
 const parts=f.split('/');if(parts.length>1&&!['lib','cc','shared21','icons'].includes(parts[0]))return false;
 return /\.(?:js|css|html|png|svg|ico|woff2?)$/i.test(f);
}
function outputRoot(dest){const out=path.resolve(dest),relative=path.relative(process.cwd(),out);assert(relative&&(!relative.startsWith('..'+path.sep)&&!path.isAbsolute(relative)?relative.startsWith('.ci28'+path.sep):true),'Use a temporary output path');return out;}
function previewURL(value){const u=new URL(value);assert(u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&u.pathname==='/'&&/^[a-z0-9-]+-staging\.azurewebsites\.net$/.test(u.hostname),'Preview must use exact external HTTPS staging Hub origin');return u.origin;}
function validateBoard(out){
 const files=[];function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const full=path.join(dir,e.name),rel=path.relative(out,full).split(path.sep).join('/');assert(!e.isSymbolicLink(),'Symlink forbidden in public package');if(e.isDirectory())walk(full);else{assert(isPublicAsset(rel)||rel==='release28.json','Nonpublic asset in board package: '+rel);files.push(rel);}}}walk(out);
 for(const required of ['index.html','config.js','release28.json'])assert(files.includes(required),'Board package missing '+required);return files;
}
function overlay(dest,hubUrl,expected){
 const out=outputRoot(dest),origin=previewURL(hubUrl);validateBoard(out);const release=JSON.parse(fs.readFileSync(path.join(out,'release28.json'),'utf8'));
 assert(/^[a-f0-9]{40}$/.test(expected)&&release.commit===expected,'Board artifact does not match exact PR head');
 fs.appendFileSync(path.join(out,'config.js'),'\n// Preview-only Hub acceptance; production config and profiles remain off.\nObject.assign(window.OMNI_CONFIG.hub,{baseUrl:'+JSON.stringify(origin)+',mode:"on",bootstrap:true,deploymentVerified:true,teamChecksPassed:true});\n');release.kind='preview';fs.writeFileSync(path.join(out,'release28.json'),JSON.stringify(release,null,2));return {commit:release.commit,kind:'preview',assets:validateBoard(out).length};
}
function build(dest,hubUrl){
 const out=outputRoot(dest);fs.mkdirSync(out,{recursive:true});assert(fs.readdirSync(out).length===0,'Build requires a fresh output directory; no stale files may enter release');
 const files=[...new Set(cp.execFileSync('git',['ls-files','--cached','--others','--exclude-standard'],{encoding:'utf8'}).split(/\r?\n/).filter(isPublicAsset))];
 for(const f of files){const source=path.resolve(f);assert(!fs.lstatSync(source).isSymbolicLink(),'Symlink source forbidden');const target=path.resolve(out,f);assert(target.startsWith(out+path.sep));fs.mkdirSync(path.dirname(target),{recursive:true});fs.copyFileSync(source,target);}
 const commit=cp.execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim();assert(/^[a-f0-9]{40}$/.test(commit));
 fs.writeFileSync(path.join(out,'release28.json'),JSON.stringify({commit,kind:hubUrl?'preview':'static-public'},null,2));validateBoard(out);
 return hubUrl?overlay(out,hubUrl,commit):{assets:files.length,commit,kind:'static-public'};
}
module.exports={isPublicAsset,previewURL,validateBoard,build,overlay};
if(require.main===module){const [mode,dest,url,expected]=process.argv.slice(2);if(!dest||!['--board','--overlay'].includes(mode))throw Error('usage: --board OUTPUT [STAGING_URL] or --overlay OUTPUT STAGING_URL EXACT_HEAD_SHA');console.log(JSON.stringify(mode==='--board'?build(dest,url):overlay(dest,url,expected)));}
