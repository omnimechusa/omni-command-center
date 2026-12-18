// Actual trusted repo read callbacks, with provided wire bytes in memory.
// Artifact source is returned as DATA and parsed by the format validator only.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import vm from 'node:vm';
import readline from 'node:readline';
import {createRequire} from 'node:module';
import {validateArtifactBytes,contractStatus} from '../hub/src/contracts.js';
const root=fileURLToPath(new URL('../',import.meta.url)),hash=b=>createHash('sha256').update(b).digest('hex');
const {parse}=createRequire(new URL('../hub/package.json',import.meta.url))('acorn');
const app=readFileSync(root+'app.js','utf8'),native=readFileSync(root+'app17.js','utf8');
function visit(node,fn){if(!node||typeof node!=='object')return;fn(node);for(const value of Object.values(node)){if(Array.isArray(value))value.forEach(x=>visit(x,fn));else if(value&&typeof value==='object')visit(value,fn);}}
function declaration(text,name){const tree=parse(text,{ecmaVersion:'latest',sourceType:'script'});let result;visit(tree,n=>{if(n.type==='FunctionDeclaration'&&n.id?.name===name)result=text.slice(n.start,n.end);if(n.type==='VariableDeclarator'&&n.id?.name===name)result='const '+text.slice(n.start,n.end)+';';});if(!result)throw Error('trusted_reader_missing');return result;}
const helpers=['enc','spItem','spText','spBuf'].map(name=>declaration(app,name)).join('\n');
let readSource;visit(parse(native,{ecmaVersion:'latest'}),n=>{if(n.type==='CallExpression'&&n.callee?.type==='MemberExpression'&&n.callee.object?.name==='CCNativeTool'&&n.callee.property?.name==='mount'){const options=n.arguments[2];const prop=options?.properties?.find(p=>p.key?.name==='read');if(prop)readSource=native.slice(prop.value.start,prop.value.end);}});
if(!readSource)throw Error('actual_native_fallback_reader_missing');
const ctx=vm.createContext({DEMO:false,Response,Headers,Buffer,TextDecoder,TextEncoder,URL,Promise,GRAPH:'https://graph.microsoft.com/v1.0',C:{driveId:'selected-drive'},ROOT:'Open Construction Projects/Claude outputs',CCProfiles:{epoch:1,stable:(_id,value)=>value,projectText:(_path,value)=>value,scoped:p=>p},data:async(_key,fn)=>fn()});
vm.runInContext(helpers+'\nconst actualNativeRead = ('+readSource+');',ctx);
for await(const line of readline.createInterface({input:process.stdin,crlfDelay:Infinity})){
 let answer;
 try{
  const req=JSON.parse(line),raw=Buffer.from(req.rawBase64,'base64'),before=hash(raw);let calls=0,fallbackCalls=0;
  ctx.g=async(_url,options={})=>{if(options.method&&options.method!=='GET')throw Error('write_forbidden');calls++;if(req.graphHTTP===404)throw Object.assign(Error('404 itemNotFound'),{status:404});return new Response(raw);};
  ctx.fetch=async url=>{if(req.reader!=='native-fallback'||!String(url).startsWith('shared21/boards/cc/tools/'))throw Error('unexpected_fetch');fallbackCalls++;return new Response(raw);};
  ctx.__path=req.path;ctx.__relative=req.path.split('Claude outputs/')[1];
  let matches;
  if(req.reader==='native-fallback'||req.reader==='native-tool')matches=(await vm.runInContext('actualNativeRead(__relative)',ctx))===new TextDecoder().decode(raw);
  else if(req.reader==='image')matches=hash(Buffer.from(await vm.runInContext('spBuf(__path)',ctx)))===before;
  else matches=(await vm.runInContext('spText(__path)',ctx))===new TextDecoder().decode(raw);
  const facts=validateArtifactBytes(req.path,raw);
  answer={status:matches?'PASS':'FAIL',artifactId:contractStatus(req.path).id,facts,sourceSHA256:before,rawWireBytesUnchanged:hash(raw)===before,actualReader:req.reader==='image'?'app.js spBuf':req.reader?.startsWith('native')?'app17.js actual CCNativeTool read callback':'app.js spText',readerSourceSHA256:hash(req.reader?.startsWith('native')?readSource:helpers),readerCalls:calls,fallbackCalls,artifactProgramExecuted:false,sourceValuesPersisted:false};
 }catch(error){answer={status:'FAIL',errorClass:error.name,code:error.code||error.artifactCode||'artifact_read_failed',...(error.name==='ReferenceError'?{missingIdentifier:error.message.match(/^([A-Za-z_$][\w$]*) is not defined$/)?.[1]}:{}),artifactProgramExecuted:false,sourceValuesPersisted:false};}
 process.stdout.write(JSON.stringify(answer)+'\n');
}
