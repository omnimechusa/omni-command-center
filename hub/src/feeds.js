import {BOARDS,ROOT} from './config.js';
import {readFileSync} from 'node:fs';
import {HubError} from './errors.js';
import {isOwner} from './profiles.js';
import {contractManifest} from './contracts.js';
export const FEED_CATALOG=JSON.parse(readFileSync(new URL('./policy/feed-catalog23.json',import.meta.url),'utf8'));
export const catalogPath=path=>path.startsWith('Marketing/')||path.startsWith('Accounting/')?path:ROOT+'/'+path;
const aliases=Object.fromEntries(Object.entries({
 'dispatch-week':'dispatch/week.json','timecards-people':'timecards/people.json','metrics-departments':'metrics/departments.json','metrics-team-departments':'metrics/team-departments.json',
 'leadtime-items':'leadtime/items.json','leadtime-alerts':'leadtime/alerts.json','service-jobs':'maint/service-jobs.json','service-index':'service/jobs-index.json','service-visits':'maint/visits.json',
 'service-callbacks':'maint/callbacks.json','service-quotes':'maint/quotes.json','service-agreements':'maint/agreements.json','service-parts':'maint/parts.json',
 'reports-items':'reports/items.json','field-reports':'field/reports.json','scorecard-summary':'finance/scorecard/summary.csv','paymix':'finance/paymix-pc.json','parking-items':'parking/items.json','reply-queue':'cc/replyq.json','feed-schedules':'infrastructure/feed-schedules.json'
}).map(([id,path])=>[id,{id,path:BOARDS+'/'+path}]));
for(const row of FEED_CATALOG){const id='catalog-'+row.path.replace(/\.[^.\/]+$/,'').replace(/[^a-zA-Z0-9_-]+/g,'-').toLowerCase();aliases[id]={id,path:catalogPath(row.path),catalog:row};}
for(const feed of [...contractManifest.feeds,...(contractManifest.artifactContracts||[]).filter(row=>row.path)]){if(!aliases[feed.id])aliases[feed.id]={id:feed.id,path:feed.path};}
export const FEEDS=Object.freeze(aliases);
export function feedPath(id,profile){
 const feed=FEEDS[id];if(!feed)throw new HubError(404,'unknown_feed','Unknown canonical feed ID.');
 return id==='metrics-departments'&&!isOwner(profile)?FEEDS['metrics-team-departments'].path:feed.path;
}
