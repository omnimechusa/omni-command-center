import {SourceBlocked,requireSource,day} from './common.mjs';
const fixedKeys=['due_fixed','gc_due','due_locked','hard_due'];
export const gcFixed=bid=>fixedKeys.some(k=>bid[k])||['gc','owner','fixed'].includes(String(bid.due_source||'').trim().toLowerCase());
export function recordMove(input,oldDue,stamp,by){
 const b=structuredClone(input),dates=b.dates||{};
 if(Array.isArray(b.prev_dates))b.prev_dates.push({due:String(oldDue),moved_at:stamp,by});
 else{const pd=b.prev_dates&&typeof b.prev_dates==='object'?b.prev_dates:{};pd.due=String(oldDue);for(const k of ['outlook','sharepoint','todo'])if(dates[k])pd[k]=dates[k];b.prev_dates=pd;}
 if(!Array.isArray(b.date_moves))b.date_moves=[];b.date_moves.push({due:String(oldDue),moved_at:stamp,by});return b;
}
/** Stage original collection shapes and an external-effect plan, never apply it. */
export function bidRefreshDraft({scan,bids,meta,now,evening=false}){
 requireSource({complete:scan.outlookAvailable===true&&!scan.problems?.length,checkedAt:scan.asOf},'bid_scan',{now});
 if(!bids?.docs||!meta?.docs)throw new SourceBlocked('bid_collection_contract_missing');
 const candidate=structuredClone(bids),effects=[],alerts=[];
 for(const [person,rows] of Object.entries(scan.people)){
  for(const move of rows.duePush||[]){
   const b=candidate.docs[move.bid_id];if(!b)throw new SourceBlocked('bid_scan_unknown_ID');
   if(gcFixed(b)){alerts.push({bid_id:move.bid_id,person,reason:'GC_fixed_due_not_ours_to_roll'});continue;}
   if(String(b.due||'').slice(0,10)!==move.oldDue)throw new SourceBlocked('bid_due_CAS_conflict');
   day(move.newDue);const changed=recordMove(b,move.oldDue,now,'PC refresh');changed.due=move.newDue;
   candidate.docs[move.bid_id]=changed;
   effects.push({kind:'due_date_reconciliation',bid_id:move.bid_id,oldDue:move.oldDue,newDue:move.newDue,
                 sourceTargets:['SharePoint folder','Outlook calendar','To Do'],apply:false});
  }
  for(const kind of ['new','vanished','dateMismatch'])for(const row of rows.folders?.[kind]||[])alerts.push({person,kind,...row});
 }
 if(effects.length)candidate.updatedAt=now;
 return {outputs:{'boards/proposal/bids.json':candidate},alerts,effects,mode:evening?'EVENING scan/due/alerts only':'scan/due/alerts data half',
         crmWrites:false,mailSends:false,cardJudgment:false,publicationAllowed:false};
}
