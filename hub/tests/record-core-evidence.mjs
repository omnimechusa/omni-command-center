// Run with the target Node binary; records local nonlive tests and exact source hashes.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
function snapshot(){const rows=[];const walk=relative=>{for(const item of fs.readdirSync(path.join(root,relative),{withFileTypes:true})){const next=path.join(relative,item.name);if(item.isDirectory())walk(next);else if(/\.(?:js|mjs|cjs|json)$/.test(item.name))rows.push({file:next.replaceAll('\\','/'),sha256:sha(fs.readFileSync(path.join(root,next)))});}};walk('src');walk('schemas');for(const name of ['package.json','package-lock.json','host.json'])rows.push({file:name,sha256:sha(fs.readFileSync(path.join(root,name)))});return rows.sort((a,b)=>a.file.localeCompare(b.file));}
const before=snapshot(),run=spawnSync(process.execPath,['--test','--test-reporter=tap'],{cwd:root,encoding:'utf8',maxBuffer:8*1024*1024}),after=snapshot();
const manifest=JSON.parse(fs.readFileSync(path.join(root,'schemas/manifest.v1.json'),'utf8'));
const evidence={at:new Date().toISOString(),kind:'Local nonlive tests only. No cloud mutation, token acquisition, sends or PC job invocation.',node:process.version,command:'node --test --test-reporter=tap',exitCode:run.status,stdout:run.stdout,stderr:run.stderr,sourceChangedDuringRun:JSON.stringify(before)!==JSON.stringify(after),sources:after,manifest:{feeds:manifest.feeds.length,complete:manifest.complete,sourceValidated:manifest.feeds.filter(f=>f.sourceValidated===true).length},externalEvidence:'Main separately owns real JWT/deployment/write acceptance and worker shadow publication receipts; not claimed by this local test log.'};
fs.writeFileSync(path.join(root,'tests/core-verification.json'),JSON.stringify(evidence,null,2));
console.log(JSON.stringify({node:evidence.node,exitCode:run.status,sourceChangedDuringRun:evidence.sourceChangedDuringRun,manifest:evidence.manifest,output:path.join(root,'tests/core-verification.json')}));
process.exitCode=run.status||0;
