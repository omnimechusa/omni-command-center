import {buildMaintenance} from './maintenance.mjs';
import {validateLegacy} from './contracts.mjs';
import {renderWrapup} from './wrapup.mjs';
import {extractAging,extractBalance,invoiceAging,attachCredits,classMargins,roundCents} from './qbo.mjs';
let source='';for await(const chunk of process.stdin)source+=chunk;const data=JSON.parse(source);
const value=data.mode==='maintenance'?buildMaintenance(data.input):data.mode==='contract'?(validateLegacy(data.name,data.value),{valid:true}):data.mode==='wrapup'?renderWrapup(data.input,data.options):data.mode==='qbo'?{aging:extractAging(data.aging,'over60'),balance:extractBalance(data.balance),invoices:invoiceAging(data.invoices,data.today),credits:attachCredits(data.customers,data.payments,data.credits),rounding:data.rounding.map(roundCents)}:null;
if(value===null)throw Error('comparison mode invalid');process.stdout.write(JSON.stringify(value));
