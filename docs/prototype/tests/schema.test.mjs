import test from 'node:test';
import assert from 'node:assert/strict';
import {validateState,validateRequest} from '../js/schema.js';
import {createFixture} from '../js/fixtures.js';
const mutations=[
 ['unknown order key',s=>s.order.selectedCarrierId='demo_carrier_01'],['nonfinite',s=>s.order.request.weightKg=Infinity],['negative money',s=>s.order.request.declaredValueWon=-1],['fractional money',s=>s.order.request.declaredValueWon=2.5],['invalid enum',s=>s.order.status='DONE'],['fake photo',s=>s.order.request.photoPreviews=['https://bad.test/p.png']],['duplicate photo',s=>s.order.request.photoPreviews=['demo_item_01','demo_item_01']],['bad order ref',s=>s.offers[0].orderId='demo_order_02'],['mismatched amount',s=>s.order.agreedAmountWon=1],['fake grant',s=>s.order.disclosure.grant='PICKUP_CONFIRMED'],['missing settlement evidence',s=>s.order.status='SETTLED'],['duplicate offer id',s=>s.offers[1].id=s.offers[0].id],['duplicate carrier',s=>s.offers[1].carrierId=s.offers[0].carrierId],['extra envelope key',s=>s.constructor='bad'],['unsafe quantity',s=>s.order.request.quantity=Number.MAX_SAFE_INTEGER+1],['cap below range',s=>s.order.request.offerCapsWon.car.capWon=1],['unknown summary key',s=>s.events[0].payloadSummary.userText='no'],['unknown event type',s=>s.events[0].type='arbitrary'],['pickup exception without evidence',s=>{s.order.status='PICKUP_MISMATCH';s.order.disclosure.grant='PAYMENT_SUCCESS';s.order.exception={type:'PICKUP_MISMATCH',reportedAt:s.mock.clockIso,resumeTo:'PICKUP_EN_ROUTE',reasonCode:'pickup-difference',resolvedAt:null};}]
];
for(const [label,mutate] of mutations)test(`schema rejects ${label}`,()=>{const s=createFixture(label==='pickup exception without evidence'?'location-interrupted':'payment-failure');if(label==='pickup exception without evidence')s.order.pickupEvidence=null;mutate(s);assert.equal(validateState(s).ok,false,label);});
test('reject non-envelopes, unsafe numbers and prototype keys',()=>{
 for(const value of [null,{},[],{schemaVersion:1,order:{status:'SETTLED'}},JSON.parse('{"__proto__":{}}')]) assert.equal(validateState(value).ok,false);
});
test('submission requires a complete request',()=>assert.ok(validateRequest({},4).length));
test('schema rejects every transient map key on envelope and request',()=>{
 for(const key of ['phase','activeEndpoint','candidate','confirmed','search','serviceArea','errorCode','lat','lng','kakao'])for(const target of ['envelope','request']){
  const state=createFixture();(target==='request'?state.order.request:state)[key]=null;assert.equal(validateState(state).ok,false,key);
 }
});
