import test from 'node:test';
import assert from 'node:assert/strict';
import {classReportRows,parseClassRows} from '../src/jobs/qbo-legacy/pl-class.mjs';
function report(id='child'){return {Columns:{Column:[{ColTitle:''},{ColTitle:'Synthetic Class'},{ColTitle:'TOTAL'}]},Rows:{Row:[
 {Header:{ColData:[{value:'Expenses'}]},Rows:{Row:[{ColData:[{value:'Unnumbered leaf',id},{value:'10'},{value:'10'}]}]}},
 {Summary:{ColData:[{value:'Net Income'},{value:'-10'},{value:'-10'}]}}
]}};}
const parse=(r,accounts)=>parseClassRows({...classReportRows(r,accounts),dateRange:'synthetic'});
test('unnumbered leaf inherits actual nearest numbered ParentRef even when report headers supply no code',()=>{
 const accounts=[{Id:'child',ParentRef:{value:'parent'}},{Id:'parent',AcctNum:'6100',ParentRef:{value:'grand'}},{Id:'grand',AcctNum:'5000'}],r=report(),before=JSON.stringify({accounts,r});
 const result=parse(r,accounts);assert.equal(result.rows[0].code,'6100');assert.equal(result.rows[0].name,'Unnumbered leaf');assert.equal(result.rows[0].amounts.Total,10);assert.equal(result.check.ok,true);assert.equal(JSON.stringify({accounts,r}),before);
});
test('traverses unnumbered intermediate accounts but preserves an explicit own code over ancestors',()=>{
 const accounts=[{Id:'child',ParentRef:{value:'middle'}},{Id:'middle',ParentRef:{value:'root'}},{Id:'root',AcctNum:'6200'}];assert.equal(parse(report(),accounts).rows[0].code,'6200');
 accounts[0].AcctNum='6210';assert.equal(parse(report(),accounts).rows[0].code,'6210');
});
test('missing parent and cyclic required ancestry fail closed rather than invent an inherited number',()=>{
 assert.throws(()=>parse(report(),[{Id:'child',ParentRef:{value:'missing'}}]),/PL_account_parent_source_missing/);
 assert.throws(()=>parse(report(),[{Id:'child',ParentRef:{value:'middle'}},{Id:'middle',ParentRef:{value:'child'}}]),/PL_account_parent_cycle/);
 assert.throws(()=>parse(report(),[]),/PL_account_number_source_missing/);
});
test('root without a source number remains blank; labelled source code is retained',()=>{
 assert.equal(parse(report(),[{Id:'child'}]).rows[0].code,'');
 const r=report();r.Rows.Row[0].Rows.Row[0].ColData[0].value='6300 Labelled source';assert.equal(parse(r,[]).rows[0].code,'6300');
});
