import {app} from '@azure/functions';
import {createRuntime} from './runtime.js';
import {errorResponse} from './errors.js';
import {registerHealthTimer} from './health-timer28.js';
let runtime;
registerHealthTimer(app,()=>runtime||=(createRuntime()));
app.http('omniHubV1',{route:'v1/{*rest}',methods:['GET','POST','OPTIONS'],authLevel:'anonymous',handler:async request=>{
 try{runtime||=createRuntime();return await runtime.handle(request);}catch(error){return errorResponse(error);}
}});
// Functions host authLevel is anonymous because Entra JWT validation is performed inside every handler.
// Jobs are registered separately once their worker module is ready; no timers are invented here.
const enabled=JSON.parse(process.env.HUB_ENABLED_JOBS||'[]');
if(enabled.length){
 const {registerJobs}=await import('./jobs/index.js');runtime||=createRuntime();
 await registerJobs(app,runtime.cfg,{persistence:runtime.persistence,shared:runtime.store.graph,enabled,schedules:JSON.parse(process.env.HUB_JOB_SCHEDULES||'{}'),qboPCOverlapApproved:process.env.HUB_QBO_PC_OVERLAP_APPROVED==='1'});
}
