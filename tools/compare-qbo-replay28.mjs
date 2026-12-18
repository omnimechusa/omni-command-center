// Exact offline comparison. No auth, network, producer execution or normalization.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {captureNames} from '../hub/src/jobs/qbo-source-capture.mjs';
import {allQboOutputPaths} from '../hub/src/jobs/qbo-legacy/publication.mjs';
import {compareLegacy} from '../hub/src/jobs/qbo-legacy/index.mjs';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
try{
 const [manifestFile,expectedSHA,replayFile,output,...extra]=process.argv.slice(2);if(!manifestFile||!replayFile||!output||extra.length||!/^[a-f0-9]{64}$/.test(expectedSHA??''))throw Error('invalid_offline_compare_arguments');
 const repo=fileURLToPath(new URL('../',import.meta.url)),dest=path.resolve(output),rel=path.relative(repo,dest);if(!rel||!rel.startsWith('..')&&!path.isAbsolute(rel))throw Error('comparison_output_must_be_private');
 const raw=await fs.readFile(manifestFile);if(hash(raw)!==expectedSHA)throw Error('manifest_digest_mismatch');const manifest=JSON.parse(raw),directory=path.dirname(path.resolve(manifestFile));
 if(manifest.artifacts?.length!==captureNames.length||new Set(manifest.artifacts.map(a=>a.name)).size!==captureNames.length)throw Error('capture_inventory_mismatch');
 const captured=new Map();for(const item of manifest.artifacts){if(!captureNames.includes(item.name))throw Error('capture_name_invalid');const bytes=await fs.readFile(path.join(directory,item.name));if(bytes.length!==item.bytes||hash(bytes)!==item.sha256)throw Error('capture_artifact_digest_mismatch');captured.set(item.name,bytes);}
 const replayBytes=await fs.readFile(replayFile),replay=JSON.parse(replayBytes);if(replay.manifestSHA256!==expectedSHA||replay.complete!==true||replay.networkCalls!==0||replay.result?.outputs?.length!==5)throw Error('replay_not_complete_or_wrong_capture');
 const rows=allQboOutputPaths.map((target,i)=>{const candidate=replay.result.outputs.find(o=>o.path===target);if(!candidate)throw Error('replay_output_missing');const raw=captured.get('pc-reference-'+i+'.json'),reference=JSON.parse(raw.toString('utf8').replace(/^\uFEFF/,'')),comparison=compareLegacy(reference,candidate.value);return {path:target,referenceFile:'pc-reference-'+i+'.json',referenceSHA256:hash(raw),candidateSHA256:hash(Buffer.from(JSON.stringify(candidate.value))),...comparison};});
 const summary={outputsCompared:rows.length,exactMatches:rows.filter(r=>r.exactMatch).length,differentOutputs:rows.filter(r=>!r.exactMatch).length,fieldDifferences:rows.reduce((n,r)=>n+r.differences.length,0),normalizedOrIgnoredFields:0,networkCalls:0,productionWrites:0,automaticCutoverAllowed:false};
 await fs.writeFile(dest,JSON.stringify({manifestSHA256:expectedSHA,replaySHA256:hash(replayBytes),summary,rows},null,2)+'\n',{flag:'wx'});console.log(JSON.stringify(summary));
}catch(error){console.error(JSON.stringify({error:error.code==='EEXIST'?'private_result_exists':/^[a-z_]+$/.test(error.message)?error.message:'offline_comparison_failed',networkCalls:0}));process.exitCode=1;}
