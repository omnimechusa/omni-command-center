import test from 'node:test';
import assert from 'node:assert/strict';
import {createQboJobInvoker,compareQboReference} from '../src/jobs/qbo-invoker.mjs';
const now='2026-12-17T03:35:00Z';
test('QBO invoker cannot read secrets or refresh before explicit coordinated idle/proof gates',async()=>{
 let touched=0;const runtime={persistence:{operation:async()=>{touched++;return null;}}};
 const noApproval=createQboJobInvoker({staging:true,manualJobs:['qbo-finance']},runtime,{now:()=>new Date(now)});
 await assert.rejects(noApproval({job:'qbo-finance',operationId:'one'}),/coordinate PC/);assert.equal(touched,0);
 const expired=createQboJobInvoker({staging:true,manualJobs:['qbo-finance'],qboPCOverlapApproved:true,serviceIndexShadowProofApproved:true,qboPCIdleApprovedAt:'2026-12-17T03:20:00Z',qboPCIdleUntil:'2026-12-17T03:34:00Z'},runtime,{now:()=>new Date(now)});
 await assert.rejects(expired({job:'qbo-finance',operationId:'two'}),/bounded approved/);assert.equal(touched,0);
 const valid=createQboJobInvoker({staging:true,manualJobs:['qbo-finance'],qboPCOverlapApproved:true,serviceIndexShadowProofApproved:true,qboPCIdleApprovedAt:'2026-12-17T03:34:00Z',qboPCIdleUntil:'2026-12-17T03:55:00Z'},runtime,{now:()=>new Date(now)});
 await assert.rejects(valid({job:'qbo-finance',operationId:'three'}),/actual owner prepared audit/);assert.equal(touched,2);
});
test('QBO raw diffs retain report time and never hide balances or report period changes',()=>{
 const old={asOf:'2026-12-17T03:30:00Z',cashTotal:100,pnl:{mtd:{Header:{Time:'old',StartPeriod:'2026-12-01'}}},departmentMargins:{asOf:'old',periods:{mtd:{as_of:'old',start:'2026-12-01'}}}},newer=structuredClone(old);newer.asOf=now;newer.pnl.mtd.Header.Time='new';newer.departmentMargins.asOf='new';newer.departmentMargins.periods.mtd.as_of='new';
 const metadata=compareQboReference(old,newer);assert.equal(metadata.exactMatch,false);assert.equal(metadata.businessFieldsMatch,true);assert.equal(metadata.allFieldDifferenceCount,4);
 newer.cashTotal=99;newer.pnl.mtd.Header.StartPeriod='2026-12-02';const changed=compareQboReference(old,newer);assert.equal(changed.businessFieldDifferenceCount,2);assert(changed.businessDiffPaths.includes('$.cashTotal'));assert(changed.businessDiffPaths.includes('$.pnl.mtd.Header.StartPeriod'));
});
