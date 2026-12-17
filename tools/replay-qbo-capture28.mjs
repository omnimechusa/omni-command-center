// Offline only. No Azure, auth, network, producer import or QBO refresh.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {captureNames,replayQboSources} from '../hub/src/jobs/qbo-source-capture.mjs';
const [input,expectedSHA,output,...extra]=process.argv.slice(2);
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
try{
 if(!input||!output||extra.length||!/^[a-f0-9]{64}$/.test(expectedSHA??''))throw Error('usage: node tools/replay-qbo-capture28.mjs private-manifest.json checkpoint-manifest-sha256 private-output.json');
 const repo=fileURLToPath(new URL('../',import.meta.url)),destination=path.resolve(output),relative=path.relative(repo,destination);
 if(!relative||!relative.startsWith('..')&&!path.isAbsolute(relative))throw Error('private_output_must_stay_outside_public_repo');
 const bytes=await fs.readFile(input);if(hash(bytes)!==expectedSHA)throw Error('manifest_digest_mismatch');
 const manifest=JSON.parse(bytes),directory=path.dirname(path.resolve(input));
 if(manifest.artifacts?.length!==captureNames.length||manifest.artifacts.some(a=>!captureNames.includes(a.name))||new Set(manifest.artifacts.map(a=>a.name)).size!==captureNames.length)throw Error('manifest_inventory_invalid');
 const files=new Map(await Promise.all(captureNames.map(async name=>[name,await fs.readFile(path.join(directory,name))])));
 const result=await replayQboSources(manifest,files);
 await fs.writeFile(destination,JSON.stringify({manifestSHA256:expectedSHA,...result},null,2)+'\n',{encoding:'utf8',flag:'wx'});
 console.log(JSON.stringify({complete:result.complete,error:result.error??null,blockers:result.legacyDiagnostics?.blockers??[],networkCalls:0,privateResultWritten:true}));
}catch(error){console.error(JSON.stringify({error:error.code==='EEXIST'?'private_result_exists':/^[a-z0-9_: .-]+$/i.test(error.message)&&error.message.length<200?error.message:'offline_replay_failed',networkCalls:0}));process.exitCode=1;}
