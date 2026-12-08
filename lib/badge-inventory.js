(function (root) {
  'use strict';
  const actionable = {
    command: {today:'Today: late or holding items plus due-today items from the cross-section glance (bids, To Dos, follow-ups, lead alerts and flagged field check-ins).',email:'Email: unreplied threads in the existing reply queue.',work:'Work: active items assigned to Tom.',personal:'Personal: active items assigned to Tom.',incidents:'Claude incidents: unresolved decisions waiting on Tom.',todo:'To Do: open tasks past due or due today in Tom’s selected list.',admin:'Mgmt To Do: open items assigned to Tom.',queue:'Ask Claude: queue items in a needs-you/error state.',timecards:'Timecard Exceptions: saved exception reports pending review.',daily:'Daily Check-ins: latest flagged check-in items not marked done.',systems:'Systems Review: findings marked proposed/needs approval.',inbox:'Inbox: unread inbox messages.',drafts:'Drafts: unsent drafts awaiting review.'},
    wrap: {myweek:'My week: open action-list rows for Tom.'},
    construction: {act:'Needs you: active job, permit, inspection and lead-time exceptions.',permits:'Permits: open permits with flags.',insp:'Inspections: required or scheduled inspections.',leadtime:'Lead Times: red/amber open alerts on this board.',checkins:'Daily Check-Ins: flagged check-in items not marked done.',permitdesk:'Permit Desk: open permit records with flags.'},
    service: {act:'Needs you: flagged service jobs and red/amber service lead-time alerts.',leadtime:'Lead Times: red/amber open alerts on this board.'},
    sales: {act:'Needs you: unsunk bid, CRM, follow-up and filing exceptions.',due:'Pending: bids due in the next seven days or overdue.',followups:'Follow-ups: due follow-up rows assigned to Tom.',crm:'CRM queue: pending decisions.',hold:'On hold: open bids explicitly in the on-hold section.',filing:'Filing log: needs-review, needs-folder, or failed rows.'},
    finance: {act:'Needs you: overdue A/R, overdue A/P, finance tripwires, and Tom’s late plan tasks.',ar:'A/R: customers with balances over 60 days.',ap:'A/P: vendors with bills over 30 days.',plan:'2027 Plan: Tom’s late get-ready tasks.'},
    marketing: {act:'Needs you: unsunk content approvals, site fixes, reviews, leads, questions, and high-priority ideas.',content:'Content queue: posts pending Tom’s approval.',site:'Site health: failed checks or scorecard fixes.',leads:'Leads: recent unsunk web leads.',reviews:'Review emails: proposed drafts awaiting review.',ideas:'Ideas: high-priority or question-status ideas.',systems:'Systems: findings awaiting Tom.'},
    tools: {permits:'Permit Desk: open permits with flags.'}
  };
  const reasons = {
    command:{dash:'Dashboard is a read-only summary; its actions are counted at their owning tab.',seats:'Seat configuration is reference/status; no pending Tom action is represented here.'},
    wrap:{full:'Full wrap-up is a read-only source document; action rows are counted in their owner sections.'},
    construction:{kpis:'Published operational metrics; follow-up work is in Needs you.',reports:'Published job KPI reports; the view has no Tom decision state.',jobs:'Job directory and status; flags are surfaced in Needs you.',service:'Crew performance summary; it does not contain a Tom approval queue.',review:'Quarterly scorecard; no pending Tom decision state.',field:'Field reports are a chronological record; flagged check-ins are counted in Daily Check-Ins.',thursday:'Saved reports are informational records; exceptions are counted in Timecard Exceptions.'},
    sales:{submitted:'Sent bids are historical; chase dates are counted in Follow-ups.',jobs:'Open job directory; no pending Tom decision state.',bidboard:'Bid Board is the full work surface; pending actions are counted in Pending, Follow-ups and Needs you.',mightbid:'Might Bid is a live Outlook/bid filter; decision actions are available on each card.'},
    finance:{cash:'Cash balance is informational; finance risks are surfaced in Needs you.',cf:'Cash-flow projection is informational; finance risks are surfaced in Needs you.',pl:'Published P&L is informational; revenue tripwires are surfaced in Needs you.',score:'Scorecard is informational.',paymix:'Payment mix is informational.',log:'QBO change log is an audit history.',tools:'Account reference view; no pending Tom decision state.'},
    marketing:{standout:'Positioning reference page.',uniforms:'Uniform ordering reference page.'},
    service:{jobs:'Service job details; flagged service jobs are surfaced in Needs you.',bonus:'Service bonus scorecard; no separate Tom approval queue.',field:'Service field reports are records; flagged check-ins are counted in Daily Check-Ins.',reports:'Recent field reports are records; follow-up actions stay in Needs you.'},
    bonus:{review:'Bonus Review is a scorecard view; it has no separate Tom approval state.'},
    tools:{pipe:'Pipe calculator; no record is waiting for Tom in this tool.',plumb:'Plumbing calculator; no record is waiting for Tom in this tool.',duct:'Duct calculator; no record is waiting for Tom in this tool.',electrical:'Electrical calculator; no record is waiting for Tom in this tool.',elec:'Electrical calculator; no record is waiting for Tom in this tool.',hpwh:'Sizing calculator; no saved approval or review queue in this tool.',proposal:'Bid authoring tool; approval and due actions are counted in Sales.',dash:'Read-only dashboards; action items are counted at their owning section.',credits:'Energy-credit reference; no saved approval queue in this tool.',heatwise:'External load calculator; records remain in its own workflow.',codes:'Code reference tool; no saved approval queue in this tool.',rebates:'Rebate lookup; no saved approval queue in this tool.',catalog:'Proposal catalog reference; approvals are counted in Sales.',quotes:'Quote request helper; quote decisions are counted in Sales.',leadtime:'Lead-time lookup; actionable alerts are counted in Construction and Service.',jobboard:'Construction job board link; flagged jobs are counted in Construction.'}
  };
  const build = tabs => {
    const out=[];
    for(const [section,items] of Object.entries(tabs||{})) for(const [key,label] of items) {
      const rule=actionable[section]?.[key];
      out.push({section,key,label,actionable:Boolean(rule),source:rule?section+'_'+key:null,criterion:rule||reasons[section]?.[key]||''});
    }
    return out;
  };
  root.CCBadgeInventory={actionable,reasons,build};
})(globalThis);
