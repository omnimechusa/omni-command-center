import {SourceBlocked,day,daysBetween,requireSource} from './common.mjs';
/** Last field day policy from the actual closeout skill; no guessed page %. */
export function lastFieldDay(visits,{project=false}={}){
 let rows=visits.filter(v=>!project||v.timeType==='Project Visit').map(v=>({...v,date:day(v.date)})).sort((a,b)=>a.date.localeCompare(b.date));
 if(rows.some(r=>!Number.isFinite(r.hours)||r.hours<0))throw new SourceBlocked('closeout_visit_hours_missing');
 if(rows.length>1&&daysBetween(rows.at(-1).date,rows.at(-2).date)>=90&&rows.at(-1).hours<4)rows=rows.slice(0,-1);
 return rows.at(-1)?.date??null;
}
export function closeoutDataPlan({source,now,today}){
 requireSource(source,'closeout_lists_and_page_percent',{now});day(today);
 if(!Array.isArray(source.jobs))throw new SourceBlocked('closeout_jobs_missing');
 const updates=[],report={startupDiffers:[],over100:[],held:[],closedSkipped:[],unknownPercent:[]};
 for(const job of source.jobs){
  if(job.inClosedJobs===true){report.closedSkipped.push(job.id);continue;}
  if(job.percentComplete===null||job.percentComplete===undefined)report.unknownPercent.push(job.id);
  else if(!Number.isFinite(job.percentComplete))throw new SourceBlocked('closeout_page_percent_invalid');
  else if(job.percentComplete>100)report.over100.push(job.id);
  const last=lastFieldDay(job.visits,{project:job.kind==='project'});
  if(job.startupDate&&last&&job.startupDate!==last)report.startupDiffers.push({id:job.id,existing:job.startupDate,observed:last});
  const patch={};if(!job.startupDate&&last)patch.startupDate=last;
  if(job.percentComplete!==null&&job.percentComplete!==undefined)patch.percentComplete=job.percentComplete;
  const held=job.holdUntil&&day(job.holdUntil)>today;if(held)report.held.push(job.id);
  updates.push({id:job.id,patch,allowWorkItems:!held,listFieldBindingRequired:true});
 }
 return {updates,report,pdfAssemblyAllowed:false,sourcePercentNeverInferred:true,publicationAllowed:false};
}
