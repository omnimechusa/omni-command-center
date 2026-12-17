import test from 'node:test';
import assert from 'node:assert/strict';
import {pythonFloatSum,classReportRows,parseClassRows} from '../src/jobs/qbo-legacy/pl-class.mjs';

test('legacy Python float summation preserves cancellation without a monetary tolerance change',()=>{
 assert.equal(pythonFloatSum([1e16,1,-1e16]),1);
 assert.equal(pythonFloatSum([100000000,0.01,0.02,-100000000]),0.03);
 assert.equal(pythonFloatSum([]),0);
});

test('total-column repair preserves other source labels, ordered rows and explicit zero values',()=>{
 const report={Columns:{Column:[{ColTitle:''},{ColTitle:'Not Specified'},{ColTitle:'Retired Class (deleted)'},{ColTitle:'TOTAL'}]},Rows:{Row:[
  {Header:{ColData:[{value:'Income'}]},Rows:{Row:[{ColData:[{value:'4000 Sales'},{value:'10'},{value:'0'},{value:'10'}]},{ColData:[{value:'4100 Explicit Zero'},{value:'0'},{value:'0'},{value:'0'}]}]}},
  {Summary:{ColData:[{value:'Net Income'},{value:'10'},{value:'0'},{value:'10'}]}}
 ]}};
 const before=JSON.stringify(report),table=classReportRows(report),value=parseClassRows({...table,dateRange:'synthetic'});
 assert.deepEqual(table.columns,['Not Specified','Retired Class (deleted)','Total']);
 assert.deepEqual(value.classes,['Not Specified','Retired Class (deleted)']);
 assert.deepEqual(value.rows.map(r=>r.name),['Sales','Explicit Zero']);
 assert.equal(value.rows[1].amounts.Total,0);assert.equal(value.check.ok,true);
 assert.equal(JSON.stringify(report),before);
});
