import {createRunner} from './runtime.mjs';
import {azureJobAdapters} from './azure-state.mjs';
import {managedSecrets,externalReaders} from './external-readers.mjs';
import {createJobs,registerTimers} from './integration.mjs';
import {JobBlocked} from './errors.mjs';
// Main owns the core import and environment configuration. No timer is enabled implicitly.
export async function registerJobs(app,cfg,{persistence,shared,secrets,container,enabled=[],schedules={},qboPCOverlapApproved=false,wrapupData}={}){
  if(cfg.staging!==true)throw new JobBlocked('jobs_shadow_only_until_two_published_matches');
  const storage=azureJobAdapters({container:container||persistence?.overlayBlobs,healthStore:persistence});
  const readers=externalReaders({secrets:secrets||await managedSecrets(cfg),lease:storage.lease,qboPCOverlapApproved});
  // selected-site Graph is supplied as shared; no mailbox/application grant is introduced.
  const jobs=createJobs({...readers,shared,wrapupData}),run=createRunner(storage);
  registerTimers(app,{run,jobs,schedules,enabled});
  return {run,jobs,mode:'shadow',cutoverPermitted:false};
}
export {createRunner} from './runtime.mjs';
export {createJobs,registerTimers} from './integration.mjs';

import {createJobInvoker as createServiceInvoker} from './invoker.mjs';
import {createQboJobInvoker} from './qbo-invoker.mjs';
export function createJobInvoker(cfg,runtime,options={}){
 const service=createServiceInvoker(cfg,runtime,options);let qbo;
 const invoke=(...args)=>args[0]?.job==='qbo-finance'?(qbo||=createQboJobInvoker(cfg,runtime,options))(...args):service(...args);
 invoke.action=service.action;return invoke;
}
export {createQboJobInvoker} from './qbo-invoker.mjs';
