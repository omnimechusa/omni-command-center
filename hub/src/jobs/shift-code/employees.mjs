import {SourceBlocked,requireSource,day,daysBetween} from './common.mjs';
const skip=new Set(['buildops admin','unassigned projects']);
const permanent=new Set(['sarah bilderback','roland gobel']);
const lower=s=>String(s??'').trim().toLowerCase();
function cents(value){const s=String(value);if(!/^-?\d+(?:\.\d{1,2})?$/.test(s))throw new SourceBlocked('employee_balance_invalid');const [a,b='']=s.replace('-','').split('.');return (s.startsWith('-')?-1:1)*(Number(a)*100+Number(b.padEnd(2,'0')));}
/** Full actual mirrored runbook rules. Returns DRAFT operations, never list/API writes. */
export function employeePlan({employees,accounts,hrFolders={complete:false,rows:[]},today,now}){
 day(today);requireSource(employees,'active_employees',{now});requireSource(accounts,'ToolAccounts',{now});
 if(employees.activeOnly!==true||!Array.isArray(employees.rows)||employees.totalCount!==employees.rows.length||!Array.isArray(accounts.rows))throw new SourceBlocked('employee_source_coverage_not_proven');
 const active=new Map(),existing=new Map(),flags=[],operations=[],next=structuredClone(accounts.rows),separated=[];
 for(const e of employees.rows){
  const full=[e.firstName,e.lastName].filter(Boolean).join(' ')||e.name;
  if(skip.has(lower(full)))continue;
  if(!e.firstName||!e.lastName||!e.email||!/^\S+@\S+\.\S+$/.test(e.email))throw new SourceBlocked('employee_name_or_email_missing');
  const email=lower(e.email);if(active.has(email))throw new SourceBlocked('duplicate_active_employee_email');
  active.set(email,e);
 }
 for(const row of next){
  const email=lower(row.Email);if(!email||existing.has(email))throw new SourceBlocked('ToolAccounts_email_missing_or_duplicate');
  if(!(row.id??row.ID)||typeof row.EmployeeName!=='string')throw new SourceBlocked('ToolAccounts_ID_or_name_missing');
  if(!['Active','Deactivated','Separated'].includes(row.AccountStatus))throw new SourceBlocked('ToolAccounts_status_unknown');
  existing.set(email,row);
 }
 for(const [email,e] of active){
  const row=existing.get(email),full=lower(e.firstName+' '+e.lastName);
  if(permanent.has(full)){flags.push({kind:'permanent_separation_still_active_in_BuildOps',email});continue;}
  if(row){
   if(row.AccountStatus==='Separated')continue;
   if(row.AccountStatus==='Deactivated'){operations.push({action:'update',id:row.id??row.ID,email,patch:{AccountStatus:'Active',DeactivatedDate:null}});row.AccountStatus='Active';row.DeactivatedDate=null;}
   continue;
  }
  const expected=(e.firstName+' '+e.lastName).toUpperCase();
  const folders=hrFolders.rows.filter(name=>/^\d+ /.test(name)&&name.slice(name.indexOf(' ')+1)===expected);
  const hr=hrFolders.complete===true&&folders.length===1?folders[0]:'';
  if(!hr)flags.push({kind:folders.length>1?'HR_folder_ambiguous':hrFolders.complete?'HR_folder_missing':'HR_folder_source_incomplete',email});
  const created={Title:e.lastName+', '+e.firstName,EmployeeName:e.lastName+', '+e.firstName,Email:e.email,Balance:0,Cap:750,WeeklyRate:50,HRFolder:hr,AccountStatus:'Active'};
  operations.push({action:'create',email,fields:created});next.push(created);
 }
 for(const row of next){
  const email=lower(row.Email);if(active.has(email)||row.AccountStatus==='Separated')continue;
  cents(row.Balance);
  if(row.AccountStatus==='Active'){
   const patch={AccountStatus:'Deactivated',DeactivatedDate:today};operations.push({action:'update',id:row.id??row.ID,email,patch});Object.assign(row,patch);flags.push({kind:'deactivated_wait_14_days_even_zero_balance',email,separationEligibleOn:new Date(Date.parse(today+'T00:00:00Z')+14*86400000).toISOString().slice(0,10)});
  }else{
   if(!row.DeactivatedDate)throw new SourceBlocked('deactivated_date_missing');
   const d=day(row.DeactivatedDate.slice(0,10));if(daysBetween(today,d)<0)throw new SourceBlocked('deactivated_date_future');
   if(daysBetween(today,d)>=14){if(cents(row.Balance)<0)throw new SourceBlocked('negative_separation_balance_policy_unsettled');cents(row.WeeklyRate);const patch={AccountStatus:'Separated',SeparatedDate:today,BalanceAtSeparation:row.Balance};operations.push({action:'update',id:row.id??row.ID,email,patch});separated.push({...row,...patch});Object.assign(row,patch);}
  }
 }
 const workbookRows=next.filter(r=>r.AccountStatus!=='Separated').sort((a,b)=>a.EmployeeName<b.EmployeeName?-1:a.EmployeeName>b.EmployeeName?1:lower(a.Email).localeCompare(lower(b.Email))).map((r,n)=>({row:5+n,A:r.EmployeeName,B:r.AccountStatus==='Active'?'Yes':'No',N:r.HRFolder||''}));
 if(workbookRows.length>40)throw new SourceBlocked('Accounts_rows_5_44_capacity_exceeded');
 return {today,changed:operations.length>0,operations,nextAccounts:next,flags,separated,workbook:{required:operations.length>0,accounts:workbookRows,clearLiteralCellsAfter:5+workbookRows.length,lastRow:44,appendSeparated:separated.map(r=>({Employee:r.EmployeeName,Email:r.Email,EmployeeFolder:r.HRFolder||'',DeactivatedDate:r.DeactivatedDate,SeparatedDate:r.SeparatedDate,BalanceAtSeparation:r.BalanceAtSeparation,WeeklyRateAtSeparation:r.WeeklyRate,FinalCheckAction:cents(r.BalanceAtSeparation)===0?'None - $0 balance':`Take $${r.BalanceAtSeparation} from final paycheck(s) - confirm with payroll`,Notes:''})),preserveFormulaColumns:true,preserveTables:['tblRequests','tblLedger','tblChanges'],recalculationRequired:true},transport:'draft_only_no_list_or_workbook_publication'};
}
