import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixture,scenarios} from '../js/fixtures.js';
import {validateState} from '../js/schema.js';
for(const name of scenarios) test(`fixture ${name} valid, independent and deterministic`,()=>{
 const expected=['DRAFT','RECRUITING','LOCKED','LOCKED','PICKUP_MISMATCH','LOCATION_ATTENTION','RECOVERY_REQUIRED','DELIVERY_ATTENTION'];
 const a=createFixture(name), b=createFixture(name); assert.equal(a.order.status,expected[scenarios.indexOf(name)]); assert.deepEqual(a,b);assert.notEqual(a,b);assert.deepEqual(validateState(a),{ok:true,value:a});
});
