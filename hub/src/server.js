import http from 'node:http';
import {pathToFileURL} from 'node:url';
import {createRuntime} from './runtime.js';
export function localServer(runtime){
 return http.createServer(async(req,res)=>{
  const parts=[];let count=0;for await(const part of req){count+=part.length;if(count>(new URL(req.url,'http://127.0.0.1').pathname==='/v1/actions/migrate-personal'?12:1)*1024*1024){res.writeHead(413,{'content-type':'application/json'});res.end(JSON.stringify({error:{code:'action_too_large',message:'Request exceeds JSON body limit.'}}));return;}parts.push(part);}
  const url='http://127.0.0.1'+req.url,method=req.method;
  const request=new Request(url,{method,headers:req.headers,...(!['GET','HEAD'].includes(method)?{body:Buffer.concat(parts)}:{})});
  const result=await runtime.handle(request);res.writeHead(result.status,result.headers);res.end(result.jsonBody!==undefined?JSON.stringify(result.jsonBody):result.body);
 });
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{const runtime=createRuntime();const server=localServer(runtime);server.listen(Number(process.env.PORT||7071),'127.0.0.1',()=>console.log('Omni Hub listening on loopback; staging='+runtime.cfg.staging));}catch{console.error('Omni Hub configuration is incomplete or unsafe; see hub/README.md.');process.exitCode=1;}
}
