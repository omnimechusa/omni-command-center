import test from 'node:test';
import assert from 'node:assert/strict';
import {validateWrite} from '../src/contracts.js';
import {validateCSVStructure} from '../src/text-contracts.js';

const watermark='Open Construction Projects/Claude outputs/gate/project-docs/last-success26.json';

test('runtime feed contracts reject invalid date-time values rather than silently ignoring the format',()=>{
  for(const at of ['not-a-real-time-but-long-enough','2026-02-30T12:00:00Z','2026-12-17T99:00:00Z']){
    assert.throws(()=>validateWrite(watermark,{at}),error=>error.code==='contract_failed');
  }
  for(const at of ['2026-12-17T08:13:00Z','2026-12-17T00:13:00-08:00']){
    const value={at};assert.equal(validateWrite(watermark,value),value);
  }
});

test('CSV structural validation rejects malformed rows without rewriting quoted or multiline values',()=>{
  for(const value of ['a,a\n1,2\n','\uFEFFa,a\n1,2\n','a,b\n1\n','a,b\n1,"unterminated'])assert.throws(()=>validateCSVStructure(value));
  const value='a,b\r\n1,"line one\nline two, with ""quotes"""\r\n';
  assert.deepEqual(validateCSVStructure(value),{headers:['a','b'],rows:1});
});
