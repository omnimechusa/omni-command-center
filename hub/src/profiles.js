import {BOARDS,ROOT} from './config.js';
import {normalizePath} from './paths.js';
import {HubError,requireThat} from './errors.js';
export const OWNERS=['tcm@omnimechusa.com','engineering@omnimechusa.com'];
const common={command:['today','email','todo','calendar'],finance:['score','paymix'],tools:['*'],hr:['uniforms']};
const areas={construction:['act','week','todo','kpis','field','visits','checkins','leadtime','reports','metrics','timecards','review'],service:['act','dispatch','jobs','agreements','materials','quotes','callbacks','reports','maintenance','leadtime','metrics','timecards','review'],permits:['permits','insp','review','portals'],sales:['act','due','mightbid','followups','submitted','hold'],marketing:['act','content','site','reviews','ideas','systems','leads']};
export const PEOPLE={lucas:{email:'lucas.barker@omnimechusa.com',name:'Lucas',role:'sales'},josh:{email:'josh.beggs@omnimechusa.com',name:'Josh',role:'construction'},jack:{email:'jack@omnimechusa.com',name:'Jack',role:'service'},tim:{email:'timmitchell@omnimechusa.com',name:'Tim',role:'service'}};
export const isOwner=p=>p.role==='owner'&&p.finance===true&&OWNERS.includes(p.email);
export const allowedTab=(p,tab,sub)=>isOwner(p)||(tab!=='bonus'&&!!p.tabs?.[tab]&&(!sub||tab==='tools'||p.tabs[tab].includes(sub))&&!(tab==='finance'&&(!['scorecard','scorecard-payment-mix'].includes(p.finance)||sub&&!['score','paymix'].includes(sub)))&&sub!=='spend');
const hubFlag=stored=>Object.hasOwn(stored||{},'hub')&&[true,false,'on','off'].includes(stored.hub)?stored.hub:false;
const hubPages=stored=>Object.fromEntries(Object.entries(stored?.hubPages&&typeof stored.hubPages==='object'?stored.hubPages:{}).filter(([key,value])=>/^[a-z][a-z0-9_-]*\/[a-z][a-z0-9_-]*$/.test(key)&&[true,false,'on','off'].includes(value)));
export const companyEmail=/^[a-z0-9][a-z0-9._+-]{0,63}@omnimechusa\.com$/;
const nonOwnerRoles=['service','construction','sales','custom'];
const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
const rolePreset=role=>role==='custom'?{command:['today','email','work','todo'],finance:['score','paymix'],tools:['*']}:{...common,...areas,...(role==='sales'?{}:{sales:undefined,marketing:undefined})};
const cleanPreset=role=>Object.fromEntries(Object.entries(rolePreset(role)).filter(([,value])=>value));
export const ownDataRoot=profile=>profile.dataRoot||'people/'+profile.email;
function safeOwnRoot(email,root){
 if(root===undefined||root==='people/'+email)return true;
 const local=email.split('@')[0];
 return root===local&&/^[a-z0-9][a-z0-9_-]{0,63}$/.test(local)&&!['cc','people','finance','service','construction','sales','marketing','spend','bonus','tools','uniform','uniforms','dispatch','metrics','maint','parking','jobboard','leadtime','reports','field','operations','permits','pipe','plumb','duct','elec','electrical','hpwh','credits','rebates','loadcalc','heatwise','codes','qr','infrastructure','lucas','josh','jack','tim'].includes(local);
}
function configuredProfile(email,stored,{engineering=false}={}){
 requireThat(object(stored)&&stored.email===email&&companyEmail.test(email)&&nonOwnerRoles.includes(stored.role)&&safeOwnRoot(email,stored.dataRoot),403,'profile_mismatch','Stored profile must match this identity, a non-owner role and its own board root.');
 requireThat((stored.boardOf===undefined&&!engineering||['self',email].includes(stored.boardOf))&&['self',email].includes(stored.mailbox),403,'profile_mismatch','A configured non-owner profile must use its own board and mailbox.');
 requireThat(engineering||[undefined,false,'scorecard','scorecard-payment-mix'].includes(stored.finance),403,'profile_mismatch','Non-owner Finance is limited to Scorecard and Payment Mix.');
 const ceiling=engineering&&stored.role==='custom'?{command:['today','email','work','todo']}:cleanPreset(stored.role),tabs={};
 requireThat(engineering||stored.tabs===undefined||object(stored.tabs),403,'profile_mismatch','Profile tabs must be a role-limited map.');
 for(const [tab,subs] of Object.entries(engineering?ceiling:stored.tabs||ceiling)){
  requireThat(Array.isArray(subs)&&Array.isArray(ceiling[tab])&&subs.every(sub=>ceiling[tab].includes(sub)),403,'profile_mismatch','Profile tabs cannot expand the assigned role.');
  tabs[tab]=[...new Set(subs)];
 }
 const name=typeof stored.name==='string'&&stored.name.trim()&&stored.name.length<=120&&!/[\x00-\x1f]/.test(stored.name)?stored.name:email.split('@')[0];
 const departments=stored.role==='service'?['Service','Maintenance']:stored.role==='construction'||!engineering&&stored.role==='sales'?['Construction']:[];
 return {name,email,role:stored.role,...(stored.dataRoot&&stored.dataRoot!=='people/'+email?{dataRoot:stored.dataRoot}:{}),tabs:structuredClone(engineering?ceiling:tabs),finance:engineering?(stored.role==='custom'?false:'scorecard-payment-mix'):stored.finance===false?false:'scorecard-payment-mix',boardOf:email,mailbox:'self',todoList:typeof stored.todoList==='string'&&stored.todoList.length<=160?stored.todoList:'',claudeSeat:email,dataScope:{departments,...(!engineering&&stored.role==='sales'?{estimator:name}:{})},hub:hubFlag(stored),hubPages:hubPages(stored)};
}
export function validateProfileWrite(email,stored){
 requireThat(companyEmail.test(email)&&stored?.email===email,400,'invalid_profile','The profile file must match its company identity.');
 requireThat(!Object.hasOwn(stored,'hub')||[true,false,'on','off'].includes(stored.hub),400,'invalid_profile','Invalid Hub profile flag.');
 const assigned=Object.entries(PEOPLE).find(([,p])=>p.email===email);
 if(assigned){
  const [id,person]=assigned,ceiling=cleanPreset(person.role);
  requireThat(stored.role===person.role&&stored.dataRoot===id&&stored.finance==='scorecard-payment-mix'&&object(stored.tabs||{})&&Object.entries(stored.tabs||{}).every(([tab,subs])=>Array.isArray(subs)&&Array.isArray(ceiling[tab])&&subs.every(sub=>ceiling[tab].includes(sub))),400,'invalid_profile','Profile writes must retain the locked identity, role, own root and tab ceiling.');return;
 }
 if(OWNERS.includes(email)&&stored.role==='owner'){
  requireThat(stored.finance===true&&(!stored.boardOf||stored.boardOf===OWNERS[0])&&(!stored.mailbox||stored.mailbox===OWNERS[0])&&!stored.dataRoot,400,'invalid_profile','The existing owner profile must retain its owner board.');return;
 }
 requireThat(email!==OWNERS[0],400,'invalid_profile','Tom retains the owner bootstrap profile.');
 try{configuredProfile(email,stored,{engineering:email===OWNERS[1]});}catch{throw new HubError(400,'invalid_profile','Profile must use a known non-owner role, its own board/mailbox/root and the role tab ceiling.');}
}
export async function resolveProfile(identity,readJSON,onUnavailable=async()=>{},{ownerFallbackOn=false}={}){
 const email=identity.upn;
 requireThat(typeof email==='string'&&companyEmail.test(email),403,'unknown_identity','No board profile is assigned to this UPN.');
 const assigned=Object.entries(PEOPLE).find(([,p])=>p.email===email);
 const path=BOARDS+'/people/'+email+'.json';let stored;
 try{stored=await readJSON(path);}catch(error){await onUnavailable(path,error);if(!OWNERS.includes(email))throw new HubError(assigned?503:403,assigned?'profile_unavailable':'unknown_identity',assigned?'The assigned board profile is unavailable.':'No valid board profile is assigned to this UPN.',path);}
 if(email===OWNERS[1]&&stored?.role!=='owner'){
  try{return configuredProfile(email,stored,{engineering:true});}catch{/* Only an explicitly valid self-board profile opts Engineering out. */}
 }
 if(OWNERS.includes(email)){
  // The two fixed owner identities are the authority; stale/unreadable profile cannot lock bootstrap.
  return {name:email===OWNERS[0]?'Tom':'Tom (Engineering)',email,role:'owner',finance:true,tabs:{},boardOf:OWNERS[0],mailbox:OWNERS[0],todoList:'Tom Current To Do',dataScope:{departments:[]},hub:Object.hasOwn(stored||{},'hub')?hubFlag(stored):ownerFallbackOn===true,hubPages:hubPages(stored)};
 }
 if(!assigned)return configuredProfile(email,stored);
 const [person,ceiling]=assigned;
 requireThat(stored&&stored.email?.toLowerCase()===email&&stored.role===ceiling.role&&stored.dataRoot===person,403,'profile_mismatch','Stored profile does not match the assigned identity and role.');
 const sections=['construction','service','permits',...(person==='lucas'?['sales','marketing']:[])];
 // Browser R26/27 locks these four identities to the same exact policy, regardless of stale grants.
 return {...ceiling,dataRoot:person,tabs:structuredClone({...common,...Object.fromEntries(sections.map(s=>[s,areas[s]]))}),finance:'scorecard-payment-mix',mailbox:'self',todoList:typeof stored.todoList==='string'?stored.todoList:person==='lucas'?'Tasks':'',claudeSeat:email,dataScope:{departments:[]},policyDate:'2026-12-15-R26-addon3',hub:hubFlag(stored),hubPages:hubPages(stored)};
}
const under=(path,base)=>path===base||path.startsWith(base+'/');
export function authorizeRead(profile,input){
 const path=normalizePath(input),deny=()=>{throw new HubError(403,'forbidden','This board profile does not permit this source.',path);};
 if(isOwner(profile)){
  if(under(path,ROOT)||under(path,'Accounting/Tom/JobBoard/publish')||under(path,'Marketing/Social Media/BuildOps Photos')||under(path,'shared21')||['Accounting/AP/Employee Tool Purchase Assistance Program/Tool_Account_Master.xlsx','Accounting/AP/INVOICES/AP APPROVAL REPORT.xlsx'].includes(path))return path;
  return deny();
 }
 // Apply all hard denies before generic operating folder rules or child metadata is returned.
 if(/(?:^|\/)(?:bonus|team[-_]?score)(?:[/.\-]|$)|jobboard\/(?:exclusions|excluded|review|scores|points)|eligibility|\/boards\/spend\//i.test(path))return deny();
 const own=BOARDS+'/'+ownDataRoot(profile);
 if(under(path,own))return path;
 if(/exception[-_](?:requests|decisions)/i.test(path))return deny();
 if(under(path,BOARDS+'/people')){if(path===BOARDS+'/people/'+profile.email+'.json')return path;return deny();}
 if(under(path,BOARDS+'/cc/tools')||path===BOARDS+'/cc/code/addons/tools.txt'||under(path,'shared21'))return path;
 // Exact shared company photo index; never open the containing CC namespace.
 if(path===BOARDS+'/cc/fieldreports-media.json'&&(allowedTab(profile,'construction')||allowedTab(profile,'service')))return path;
 if((allowedTab(profile,'construction')||allowedTab(profile,'service'))&&(path===BOARDS+'/cc/fieldreports-thumbnails'||path.startsWith(BOARDS+'/cc/fieldreports-thumbnails/')&&/^[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp|gif)$/i.test(path.slice((BOARDS+'/cc/fieldreports-thumbnails/').length))))return path;
 if(under(path,BOARDS+'/cc')||under(path,ROOT+'/assistant')||under(path,ROOT+'/wrapup'))return deny();
 if(path===BOARDS+'/infrastructure/feed-schedules.json')return path;
 const operating=allowedTab(profile,'construction')||allowedTab(profile,'service');
 if([BOARDS+'/dispatch/week.json',BOARDS+'/timecards/people.json'].includes(path))return operating?path:deny();
 if(path===BOARDS+'/metrics/team-departments.json')return operating&&profile.finance==='scorecard-payment-mix'&&allowedTab(profile,'finance','score')&&allowedTab(profile,'finance','paymix')?path:deny();
 if(under(path,BOARDS+'/metrics'))return deny();
 if(under(path,BOARDS+'/finance')){
  if(/^finance\/scorecard\/(?:summary|openwork|projects|nonbilled|jobs)\.csv$/.test(path.slice(BOARDS.length+1))&&allowedTab(profile,'finance','score'))return path;
  if([BOARDS+'/finance/paymix.json',BOARDS+'/finance/paymix-pc.json'].includes(path)&&allowedTab(profile,'finance','paymix'))return path;
  return deny();
 }
 if(under(path,'Accounting/Tom/JobBoard/publish')){if(!operating||/\.(?:pdf|csv|xlsx?)$/i.test(path))return deny();return path;}
 if(path.startsWith('Accounting/'))return deny();
 if(under(path,ROOT+'/permits'))return allowedTab(profile,'permits')?path:deny();
 if(under(path,'Marketing/Social Media/BuildOps Photos'))return operating?path:deny();
 const tools=['pipe','plumb','duct','elec','electrical','hpwh','credits','rebates','loadcalc','heatwise','codes','qr'];
 if(tools.some(p=>under(path,BOARDS+'/'+p)))return path;
 const folders={service:['service','maint','leadtime','reports','jobboard','fieldreports','field','operations'],construction:['construction'],sales:['proposal','followups'],marketing:['content','marketing'],hr:['uniform'],permits:['permits']};
 for(const [tab,paths] of Object.entries(folders))if(allowedTab(profile,tab)&&paths.some(p=>under(path,BOARDS+'/'+p)))return path;
 return deny();
}
function filteredRows(profile,rows){
 const scope=profile.dataScope||{};
 return rows.filter(x=>(!scope.departments?.length||scope.departments.some(d=>String(x.department||x.dept||'').toLowerCase().includes(d.toLowerCase())))&&(!scope.estimator||String(x.estimator?.name||x.estimator||'').toLowerCase()===scope.estimator.toLowerCase()));
}
const sensitive=/bonus|pool|score|points|eligib|exception|payout|review|^pdf$|^refresh$/i;
function stripBonus(value){
 if(Array.isArray(value))return value.map(stripBonus);
 if(!value||typeof value!=='object')return value;
 return Object.fromEntries(Object.entries(value).filter(([k])=>!sensitive.test(k)).map(([k,v])=>[k,stripBonus(v)]));
}
export function filterJSON(profile,path,data){
 if(isOwner(profile))return data;
 const value=structuredClone(data);
 if(path.includes('Accounting/Tom/JobBoard/')){
  if(value.jobs)value.jobs=filteredRows(profile,value.jobs);
  delete value.service;return {...stripBonus(value),__teamBoard24:true};
 }
 if(path===BOARDS+'/metrics/team-departments.json'){
  for(const department of Object.values(value.departments||{}))for(const period of Object.values(department.periods||{})){
   for(const key of Object.keys(period))if(/^margin_|^gross_|^profit/i.test(key))delete period[key];
  }
 }
 // Existing Finance scorecard/payment mix fields are allowed; don't rename their source contracts.
 if(path.includes('/finance/')||path===BOARDS+'/metrics/team-departments.json')return value;
 const removePrivate=v=>Array.isArray(v)?v.map(removePrivate):v&&typeof v==='object'?Object.fromEntries(Object.entries(v).filter(([k])=>!/bonus|payout|eligib/i.test(k)).map(([k,x])=>[k,removePrivate(x)])):v;
 return removePrivate(value);
}
export function filterContent(profile,path,bytes){
 if(isOwner(profile))return bytes;
 const ext=path.split('.').at(-1).toLowerCase();
 if(ext==='json'){
  try{return Buffer.from(JSON.stringify(filterJSON(profile,path,JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/,'')))));}catch(error){if(error instanceof HubError)throw error;throw new HubError(503,'invalid_source','Source JSON is not readable.',path);}
 }
 if(/Accounting\/Tom\/JobBoard\/.*board-data\.(txt|js)$/.test(path)){
  let text=bytes.toString('utf8'),assigned=/^\s*window\.__BOARD__\s*=/.test(text);
  try{const data=JSON.parse(text.replace(/^\s*window\.__BOARD__\s*=\s*/,'').replace(/;\s*$/,''));return Buffer.from((assigned?'window.__BOARD__ = ':'')+JSON.stringify(filterJSON(profile,path,data))+(assigned?';':''));}
  catch{throw new HubError(503,'invalid_source','JobBoard source cannot be safely projected.',path);}
 }
 if(path.startsWith('Accounting/Tom/JobBoard/'))throw new HubError(403,'forbidden','Only the projected JobBoard data files are available to team profiles.',path);
 return bytes;
}
