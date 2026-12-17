/* Producer cadence, distinct from the browser's cache/refresh interval. */
(function(root){
 'use strict';
 const rules=[
  [/boards\/cc\/reply-input26\.json$/,0.5,'PC: existing Omni Parking Ingest; GET-only full Inbox input'],
  [/boards\/cc\/(?:replyq|replymeta)\.json$/,12,'Claude: Reply drafts in Morning 05:30, Midday 12:50 and Evening 19:00 PT; gate/procedures/reply-drafts24.txt'],
  [/boards\/cc\/(?:chats|chats-meta|projects|chat-status24)\.json$/,12,'PC: Omni Parking Ingest / two-seat chat exporter (05:52,12:52,18:52 PT + refresh)'],
  [/boards\/reports\/items\.json$/,.5,'PC: Omni Parking Ingest / pc24.py GET-only report importer'],
  [/boards\/operations\/wrapup-team(?:-status)?\.(?:html|json)$/,12,'PC: Omni Parking Ingest / bonus-free operating projection'],
  [/Marketing\/Social Media\/BuildOps Photos\/\d{4}-\d{2}-\d{2}\/manifest\.json$/,Infinity,'Immutable dated photo manifest; PC: Omni field report media'],
  [/boards\/(?:pipe|plumb|duct|elec|hpwh|credits|qr|permits)\/(?:config|runs)\.json$/,Infinity,'On change: shared calculator source / saved user runs'],
  [/spend\/(?:decisions|overhead-vendors)\.json$/,Infinity,'On change: owner Spend Watch decisions / vendor classifications'],
  [/spend\//,24,'PC: Omni Spend Watch / health'],
  [/jobboard\/(?:exclusions|exception|updateRequests)/,Infinity,'On change: owner review decisions / existing request aggregator'],
  [/maint\/parts\.json$/,Infinity,'On change: maintained parts list consumed by Omni Maintenance Pull'],
  [/content\/phototrace\.json$/,24,'Existing photo provenance publisher; exact writer task unverified'],
  [/content\/(?:ideas|questions)\.json$/,24,'Claude: Marketing / Evening shift, live in existing Morning / Midday / Evening procedures'],
  [/marketing\/settings\.json$/,Infinity,'On change: Marketing settings'],
  [/boards\/qbo\/batches\.json$/,Infinity,'On approved batch: omni-common-db QBO journal; audited by Tuesday systems-review'],
  [/finance\/ar-latest\.json$/,24,'PC: finance-data/ar_latest.py (daily report ingestion)'],
  [/finance\/pl_class\.json$/,24,'PC: finance-data/plclass.py (published class P&L)'],
  [/content\/siteChecks\.json$/,24,'PC: OmniAgent site board / site metrics / Omni Site Check Crawl'],
  [/cc\/todo-mirror\.json$/,24,'PC: OmniAgent nightly To Do rollover; source: Assistant - To Do snapshot (30 min)'],
  [/assistant\/todo-snapshot\.json$/,.5,'Power Automate: Assistant - To Do snapshot'],
  [/dispatch\/|timecards\//,1,'PC: Omni Maintenance Pull (Dispatch/Labor extension)'],
  [/metrics\//,24,'PC: Omni Maintenance Pull + OmniAgent scorecard + Omni QBO live'],
  [/finance\/qbo\/live\.json$/,2,'PC: Omni QBO live'],
  [/finance\/scorecard\//,24,'PC: OmniAgent scorecard'],
  [/finance\/paymix/,24,'PC: OmniAgent paymix'],
  [/maint\//,1,'PC: Omni Maintenance Pull'],
  [/fieldreports\/|boards\/field\/|boards\/service\//,1,'PC: Omni Field Reports / Omni field report media'],
  [/leadtime\//,12,'PC: Omni Lead Times / Afternoon / Needs'],
  [/cc\/incidents/,1,'PC: Omni incidents pull'],
  [/cc\/(?:chats|lastreplies|meta)/,13,'PC chat-list producer (05:52 / 18:52); existing shift chat continuity job'],
  [/cc\/inbox\.json$/,1,'PC: Omni CC queue watch; judgment work needs Claude'],
  [/cc\/folder/,24,'PC: Omni Filing Learner'],
  [/boards\/parking\//,1,'PC: Omni Parking Ingest'],
  [/proposal\/(?:bids|jobs)\.json$/,24,'PC: Omni Bid Board scan AM / PM + advance'],
  [/proposal\/|followups\//,24,'Claude: Bid Board / Follow-ups, live in existing Morning / Midday / Evening procedures'],
  [/wrapup\//,24,'Claude: Construction Weekly Wrap-Up / Midday shift, live in existing Morning / Midday / Evening procedures'],
  [/permits\//,24,'Claude: Permit Desk, live in existing Morning / Midday / Evening procedures'],
  [/boards\/reports\//,24,'Existing report-mail importer (saved Daily / Thursday / Timecard reports)'],
  [/content\/(?:posts|siteChecks)|marketing\/(?:reviews|ref)/,24,'Claude: Marketing / Evening shift, live Evening shift; PC content push/watchdog do not author these feeds'],
  [/finance\/(?:ar-|pl_|qbo\/feed)/,24,'PC finance/report ingestion; daily 5 AM QuickBooks report emails'],
  [/finance\/plan|uniform|tools\/|cc\/(?:active|sunk|replyq)|mgmt\//,Infinity,'On change: source owner / existing application actions']
 ];
 function policy(path){const found=rules.find(([pattern])=>pattern.test(path));return found?{hours:found[1],writer:found[2]}:{hours:24,writer:'Producer unverified — inspect source writer log; daily freshness check'};}
 function stamp(value){if(!value||typeof value!=='object')return null;const keys=['source_updated_at','scorecard_as_of','asOf','updatedAt','updated','ranAt','checked_at','generated_at','lastModifiedDateTime'];return keys.map(k=>value[k]).find(v=>typeof v==='string'&&Number.isFinite(Date.parse(v)))||null;}
 function describe(path,value,fallback,now=Date.now()){
  const rule=policy(path),asOf=stamp(value)||fallback||null,time=Date.parse(asOf),stale=!Number.isFinite(time)||(Number.isFinite(rule.hours)&&now-time>rule.hours*36e5);
  return {path,asOf,hours:Number.isFinite(rule.hours)?rule.hours:null,writer:rule.writer,stale,unknown:!Number.isFinite(time)};
 }
 root.CCFeeds22={policy,stamp,describe};if(typeof module==='object')module.exports=root.CCFeeds22;
})(globalThis);
