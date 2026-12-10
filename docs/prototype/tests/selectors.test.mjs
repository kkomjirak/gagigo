import {createMapSession} from '../js/maps/map-session.js';
import test from 'node:test';import assert from 'node:assert/strict';import {selectView} from '../js/selectors.js';import {createFixture} from '../js/fixtures.js';
test('unrelated transient map session cannot alter staged carrier disclosure',()=>{
 const session=createMapSession();session.beginSearch('DEMO private search');
 for(const scenario of ['default','payment-failure','pickup-mismatch','location-interrupted']){
  const state=createFixture(scenario==='default'?undefined:scenario);
  const selected=selectView(state,{actorRole:'carrier',actorId:'demo_carrier_01'});
  const other=selectView(state,{actorRole:'carrier',actorId:'demo_carrier_02'});
  const paid=['pickup-mismatch','location-interrupted'].includes(scenario);
  assert.equal(selected.request.pickupAddress,paid?state.order.request.pickupAddress:undefined);
  assert.equal(selected.request.deliveryAddress,scenario==='location-interrupted'?state.order.request.deliveryAddress:undefined);
  assert.equal(other.request.pickupAddress,undefined);assert.equal(other.request.deliveryAddress,undefined);
  assert.ok(!JSON.stringify(selected).includes(session.getState().search.query));
 }
});
test('pre-match carrier gets no private request data',()=>{const s=createFixture();const v=selectView(s,{actorRole:'carrier',actorId:'demo_carrier_01'});const json=JSON.stringify(v);for(const value of [s.order.request.pickupAddress,s.order.request.deliveryAddress,s.order.request.itemName,'demo_value_01','declaredValueWon']) assert.ok(!json.includes(value),value);});
for(const scenario of ['pickup-mismatch','location-interrupted','unsafe-place','completion-problem'])test(`${scenario}: selected/nonselected disclosure and tracking stripping`,()=>{const s=createFixture(scenario);const a=selectView(s,{actorRole:'carrier',actorId:'demo_carrier_01'}),b=selectView(s,{actorRole:'carrier',actorId:'demo_carrier_02'});assert.ok(a.request.pickupAddress);assert.equal(a.request.deliveryAddress,scenario==='pickup-mismatch'?undefined:s.order.request.deliveryAddress);for(const v of [a,b])assert.equal(v.request.declaredValueWon,undefined);assert.equal(b.request.pickupAddress,undefined);assert.equal(b.pickupEvidence,null);for(const v of [a,b]){assert.equal(v.tracking.active,false);for(const key of ['area','etaMinutes','arrivalIso','step'])assert.equal(v.tracking[key],undefined);}});
