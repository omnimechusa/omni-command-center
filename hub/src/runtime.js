import {config} from './config.js';
import {SelectedSiteGraph} from './graph.js';
import {AzurePersistence,MemoryPersistence,FileStore} from './store.js';
import {createApp} from './app.js';
import {HubError} from './errors.js';
export function createRuntime(env=process.env,overrides={}){
 const cfg=config(env),persistence=overrides.persistence||(cfg.storageMode==='memory'?new MemoryPersistence():new AzurePersistence(cfg));
 const graph=overrides.graph||(cfg.local&&cfg.storageMode==='memory'?{
  async read(){throw new HubError(404,'not_found','No local fixture is seeded.');},async meta(){throw new HubError(404,'not_found','No local fixture is seeded.');},async list(){return [];},async drive(){return 'local-test';},async resolveItem(){throw new HubError(404,'not_found','No local item is seeded.');},async put(){throw new HubError(503,'staging_guard','Local fixtures are read only.');}
 }:new SelectedSiteGraph(cfg));
 const store=new FileStore({graph,persistence,staging:cfg.staging});let runtime,invoker;
 const jobInvoker=overrides.jobInvoker|| (async input=>{if(!invoker){const worker=await import('./jobs/index.js');if(typeof worker.createJobInvoker!=='function')throw new HubError(503,'job_adapter_unavailable','The manual shadow job adapter is not available.');invoker=await worker.createJobInvoker(cfg,runtime);}return invoker(input);});
 runtime={...createApp({cfg,store,persistence,...overrides,jobInvoker}),cfg,store,persistence,graph};return runtime;
}
