// Artifact schemas describe derived wire facts, never the artifact's business data.
// Parsers only build syntax trees. No script, template, CSS or source code runs.
import {createHash} from 'node:crypto';
import jpeg from 'jpeg-js';
import {PNG} from 'pngjs';
import {parse as parseJS} from 'acorn';
import {parse as parseHTML} from 'parse5';
import postcss from 'postcss';
import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import {readFileSync} from 'node:fs';
import {resolve,sep} from 'node:path';
import {inflateSync} from 'node:zlib';
import {validateCSVStructure} from './text-contracts.js';

const reject=code=>{throw Object.assign(new Error(code),{artifactCode:code});};
const utf8=new TextDecoder('utf-8',{fatal:true});
const voidTags=new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));
const optionalEnd=new Set('html head body li dt dd p rt rp optgroup option colgroup thead tbody tfoot tr td th'.split(' '));
const MAX_PIXELS=40_000_000,MAX_DIMENSION=16_000;
function textOf(bytes){let text;try{text=utf8.decode(bytes);}catch{reject('artifact_utf8_invalid');}if(text.includes('\0'))reject('artifact_text_nul');return text;}
function syntaxJS(text,{module=false,functionBody=false}={}){
 try{return parseJS(text,{ecmaVersion:'latest',sourceType:module?'module':'script',allowReturnOutsideFunction:functionBody});}catch{reject('artifact_javascript_syntax');}
}
function syntaxCSS(text){try{return postcss.parse(text,{from:undefined,map:false});}catch{reject('artifact_css_syntax');}}
function checkJSON(text,safeObject){
 let value;try{value=JSON.parse(text.replace(/^\uFEFF/,''));}catch{reject('artifact_json_syntax');}
 safeObject(value);
 // JSON.parse silently overwrites duplicate keys. Inspect a syntax tree too.
 const ast=syntaxJS('('+text.replace(/^\uFEFF/,'')+'\n)');let values=0;
 function visit(n){if(!n||typeof n!=='object')return;if(n.type==='ObjectExpression'){const keys=new Set();for(const p of n.properties){const key=p.key?.value??p.key?.name;if(keys.has(key))reject('artifact_json_duplicate_key');keys.add(key);}}for(const [k,v]of Object.entries(n)){if(k==='type'||k==='start'||k==='end')continue;if(Array.isArray(v))v.forEach(visit);else if(v&&typeof v==='object')visit(v);}}
 visit(ast);
 function count(v){values++;if(v&&typeof v==='object')Object.values(v).forEach(count);}
 count(value);return {rootType:value===null?'null':Array.isArray(value)?'array':typeof value,valueCount:values};
}
function checkHTML(text,safeObject){
 if(!/<[A-Za-z][A-Za-z0-9:-]*(?:\s|\/?>)/.test(text))reject('artifact_html_markup_missing');
 const errors=[],doc=parseHTML(text,{sourceCodeLocationInfo:true,onParseError:e=>errors.push(e.code)});
 if(errors.some(code=>code!=='missing-doctype'))reject('artifact_html_syntax');
 let elementCount=0,scriptCount=0,styleCount=0,handlerCount=0;
 function walk(n){
  if(n.tagName){
   elementCount++;const loc=n.sourceCodeLocation;
   if(loc?.startTag&&!loc.endTag&&!voidTags.has(n.tagName)&&!optionalEnd.has(n.tagName))reject('artifact_html_unclosed_element');
   const attrs=Object.fromEntries((n.attrs||[]).map(a=>[a.name,a.value]));
   for(const [name,value]of Object.entries(attrs)){if(/^on[a-z]+$/i.test(name)&&value){syntaxJS(value,{functionBody:true});handlerCount++;}if(name==='style'&&value)syntaxCSS('.artifact{'+value+'}');}
   const body=(n.childNodes||[]).filter(x=>x.nodeName==='#text').map(x=>x.value).join('');
   if(n.tagName==='script'&&!attrs.src){
    const type=(attrs.type||'').toLowerCase().split(';')[0].trim();
    if(!type||['module','text/javascript','application/javascript','text/ecmascript','application/ecmascript','text/x-omni-app'].includes(type)){syntaxJS(body,{module:type==='module',functionBody:type!=='module'});scriptCount++;}
    else if(type==='application/json'||type.endsWith('+json'))checkJSON(body,safeObject);
   }
   if(n.tagName==='style'){syntaxCSS(body);styleCount++;}
  }
  for(const child of n.childNodes||[])walk(child);if(n.content)walk(n.content);
 }
 walk(doc);return {elementCount,scriptCount,styleCount,handlerCount};
}
function dimensions(width,height){if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>MAX_DIMENSION||height>MAX_DIMENSION||width*height>MAX_PIXELS)reject('artifact_image_dimensions');}
function checkImage(path,bytes){
 const png=bytes.length>=33&&bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]));let image,mediaType;
 try{
  if(png){
   if(!bytes.subarray(12,16).equals(Buffer.from('IHDR')))reject('artifact_png_header');dimensions(bytes.readUInt32BE(16),bytes.readUInt32BE(20));
   if(bytes.length<45||!bytes.subarray(-12).equals(Buffer.from([0,0,0,0,73,69,78,68,174,66,96,130])))reject('artifact_png_truncated_or_trailing');
   // pngjs bounds ordinary rows, but its Adam7 path uses a plain inflate.
   // Preflight the exact IDAT stream with a hard native zlib output limit.
   const idat=[];let offset=8;
   while(offset<bytes.length){if(offset+12>bytes.length)reject('artifact_png_chunk');const n=bytes.readUInt32BE(offset);if(n>bytes.length-offset-12)reject('artifact_png_chunk');if(bytes.toString('ascii',offset+4,offset+8)==='IDAT')idat.push(bytes.subarray(offset+8,offset+8+n));offset+=12+n;}
   if(!idat.length||offset!==bytes.length)reject('artifact_png_chunk');
   inflateSync(Buffer.concat(idat),{maxOutputLength:128*1024*1024});
   image=PNG.sync.read(bytes,{checkCRC:true});mediaType='image/png';
  }else{
   if(bytes.length<4||bytes[0]!==255||bytes[1]!==216||bytes.at(-2)!==255||bytes.at(-1)!==217)reject('artifact_jpeg_markers');
   image=jpeg.decode(bytes,{useTArray:true,formatAsRGBA:true,tolerantDecoding:false,maxResolutionInMP:40,maxMemoryUsageInMB:256});mediaType='image/jpeg';
  }
 }catch(e){if(e.artifactCode)throw e;reject('artifact_image_decode');}
 dimensions(image.width,image.height);
 if(image.data.length!==image.width*image.height*4)reject('artifact_image_incomplete_pixels');
 if(/\.png$/i.test(path)!==(mediaType==='image/png'))reject('artifact_image_extension_mismatch');
 return {kind:'image',mediaType,width:image.width,height:image.height,pixelCount:image.width*image.height,decoded:true};
}
function wireKind(rule,path,text){
 if(rule.wireKind==='image')return 'image';
 if(rule.wireKind==='native-source'||rule.wireKind==='jobboard-source'){
  let name=path.split('/').at(-1).toLowerCase();if(/\.(?:html?|js|mjs|css|json)\.txt$/.test(name))name=name.slice(0,-4);
  if(/\.html?$/.test(name))return 'html';if(/\.m?js$/.test(name))return 'javascript';if(/\.css$/.test(name))return 'css';if(/\.json$/.test(name))return 'json';
  if(rule.wireKind==='jobboard-source'&&name.endsWith('.txt')){try{JSON.parse(text.replace(/^\uFEFF/,''));return 'json';}catch{return 'javascript';}}
  reject('artifact_source_extension');
 }
 if(rule.wireKind==='saved-export'){const ext=path.split('.').at(-1).toLowerCase();if(['json','csv','txt'].includes(ext))return ext==='txt'?'text':ext;reject('artifact_export_extension');}
 return rule.wireKind;
}
export function deriveArtifactFacts(rule,path,wire,{safeObject}={}){
 if(typeof safeObject!=='function')reject('artifact_safe_object_policy_missing');
 let bytes;
 if(Buffer.isBuffer(wire)||wire instanceof Uint8Array)bytes=Buffer.from(wire.buffer,wire.byteOffset,wire.byteLength);
 else if(typeof wire==='string'&&rule.wireKind!=='image')bytes=Buffer.from(wire,'utf8');
 // An early parsed-JSON action preflight serializes exactly as the writer does.
 // FileStore performs the final guard again on the actual immutable wire Buffer.
 else if(rule.wireKind==='saved-export'&&/\.json$/i.test(path)){
  safeObject(wire);let serialized;try{serialized=JSON.stringify(wire);}catch{reject('artifact_json_serialization');}if(serialized===undefined)reject('artifact_wire_required');bytes=Buffer.from(serialized);
 }else reject('artifact_wire_required');
 if(bytes.length>(rule.maxWireBytes??8*1024*1024))reject('artifact_size_limit');
 const facts={version:1,byteLength:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex'),syntaxValid:true};
 if(rule.wireKind==='image')return {...facts,...checkImage(path,bytes)};
 const text=textOf(bytes),kind=wireKind(rule,path,text);let more;
 if(kind==='html')more={kind:'html',mediaType:'text/html',...checkHTML(text,safeObject)};
 else if(kind==='javascript'){const ast=syntaxJS(text,{functionBody:rule.wireKind==='native-source'});more={kind:'javascript',mediaType:'text/javascript',statementCount:ast.body.length};}
 else if(kind==='css'){const ast=syntaxCSS(text);more={kind:'css',mediaType:'text/css',ruleCount:ast.nodes.length};}
 else if(kind==='json')more={kind:'json-export',mediaType:'application/json',...checkJSON(text,safeObject)};
 else if(kind==='csv'){let csv;try{csv=validateCSVStructure(text);}catch{reject('artifact_csv_syntax');}more={kind:'csv-export',mediaType:'text/csv',headerCount:csv.headers.length,rowCount:csv.rows};}
 else if(kind==='text')more={kind:'text-export',mediaType:'text/plain',unicodeValid:true};
 else reject('artifact_kind_unsupported');
 return {...facts,...more};
}

export function createArtifactRegistry(manifest,schemaRoot,safeObject){
 const ajv=new Ajv({strict:true,allErrors:false});addFormats(ajv);
 const rules=(manifest.artifactContracts||[]).map(rule=>{
  if(rule.format!=='artifact'||rule.schemaInput!=='derived-artifact-facts-v1'||!rule.schema||(!rule.path&&!rule.pattern))reject('artifact_contract_config');
  if(rule.schemaFile){
   const root=resolve(schemaRoot),file=resolve(root,rule.schemaFile);
   if(!file.startsWith(root+sep))reject('artifact_schema_path');
   if(JSON.stringify(JSON.parse(readFileSync(file,'utf8')))!==JSON.stringify(rule.schema))reject('artifact_schema_mismatch');
  }
  if(rule.pattern&&(!rule.pattern.startsWith('^')||!rule.pattern.endsWith('$')))reject('artifact_pattern_unbounded');
  return {...rule,match:rule.pattern?new RegExp(rule.pattern,'i'):null,validate:ajv.compile(rule.schema)};
 });
 function find(path){const matches=rules.filter(r=>r.path?r.path.toLowerCase()===path.toLowerCase():r.match.test(path));if(matches.length>1)reject('artifact_contract_ambiguous');return matches[0];}
 function validate(path,wire){const rule=find(path);if(!rule)reject('artifact_contract_missing');const facts=deriveArtifactFacts(rule,path,wire,{safeObject});if(!rule.validate(facts))reject('artifact_facts_contract');return facts;}
 return {find,validate,rules};
}
