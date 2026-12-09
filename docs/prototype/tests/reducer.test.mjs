import test from 'node:test';import assert from 'node:assert/strict';
import {createFixture,offerInput,pickupInput,deliveryInput} from '../js/fixtures.js';import {reduce} from '../js/reducer.js';import {validateState} from '../js/schema.js';
import {createMockGateway} from '../js/components/payment-panel.js';
test('injectable gateway queues once, captures refs, and cancels old generations',()=>{let s=createFixture('payment-unknown');s=step(s,'payment.begin');const jobs=[],results=[],gateway=createMockGateway({schedule:fn=>jobs.push(fn),onResult:(...args)=>results.push(args)});gateway.begin(s);gateway.begin(s);assert.equal(jobs.length,1);gateway.cancel();jobs[0]();assert.equal(results.length,0);gateway.begin(s);jobs[1]();assert.equal(results.length,1);assert.equal(results[0][0],'payment.resolveUnknown');assert.deepEqual(results[0][1],refs(s));});
const req={actorRole:'requester',actorId:'demo_requester_01'},car={actorRole:'carrier',actorId:'demo_carrier_01'},demo={actorRole:'demo',actorId:'demo_controller'},mock={actorRole:'mock',actorId:'demo_gateway'};
export function step(s,type,payload={},actor=req,key){const r=reduce(s,{type,...actor,payload,...(key?{idempotencyKey:key}:{})});assert.equal(r.ok,true,JSON.stringify(r.error));assert.equal(validateState(r.state).ok,true,JSON.stringify(validateState(r.state)));return r.state;}
export function refs(s){const a=s.order.payment.attempts.at(-1);return {orderId:a.orderId,lockVersion:a.lockVersion,attemptId:a.id,offerId:a.offerId,amountWon:a.amountWon};}
test('happy flow creates two offers, immutable lock and one settlement',()=>{
 let s=createFixture();const original=structuredClone(s);
 s=step(s,'form.patch',{patch:{disclosureAcknowledged:true,syntheticAcknowledged:true}});s=step(s,'form.submit');assert.equal(s.order.status,'RECRUITING');assert.deepEqual(original,createFixture());
 s=step(s,'market.createOffer',offerInput(car.actorId),car);assert.equal(s.offers.length,1);
 assert.equal(reduce(s,{type:'market.createOffer',...car,payload:offerInput(car.actorId)}).ok,false);
 s=step(s,'ui.switchCarrier',{carrierId:'demo_carrier_02'},demo);s=step(s,'market.createOffer',offerInput('demo_carrier_02'),{...car,actorId:'demo_carrier_02'});
 s=step(s,'market.holdOffer',{offerId:s.offers[1].id});s=step(s,'market.approveOffer',{offerId:s.offers[0].id});assert.equal(s.offers[1].status,'BLOCKED');assert.equal(s.order.agreedAmountWon,14000);
 s=step(s,'payment.begin');const pending=s;s=step(s,'payment.begin');assert.deepEqual(s,pending);
 s=step(s,'payment.resolveSuccess',refs(s),mock,s.order.payment.attempts.at(-1).idempotencyKey);s=step(s,'ui.switchCarrier',{carrierId:car.actorId},demo);
 s=step(s,'pickup.begin',{},car);s=step(s,'pickup.recordEvidence',pickupInput(),car);s=step(s,'pickup.confirm',{},car);s=step(s,'tracking.advance',{},car);
 s=step(s,'delivery.submitEvidence',deliveryInput(),car);s=step(s,'completion.request',{evidenceRevisionId:s.order.deliveryEvidence.activeRevisionId},car);
 assert.equal(s.order.settlement,null);s=step(s,'completion.confirm',{evidenceRevisionId:s.order.completion.evidenceRevisionId});assert.equal(s.order.status,'SETTLED');assert.equal(s.order.settlement.netWon,12600);
 assert.deepEqual(step(s,'completion.confirm',{evidenceRevisionId:s.order.completion.evidenceRevisionId}),s);
});
test('invalid action leaves every field unchanged',()=>{const s=createFixture();const r=reduce(s,{type:'completion.confirm',...car,payload:{}});assert.equal(r.ok,false);assert.equal(r.state,s);});
for(const scenario of ['payment-failure','payment-unknown'])test(`${scenario}: idempotency, stale callbacks, retry and expiry`,()=>{
 let s=createFixture(scenario);s=step(s,'payment.begin');const ref=refs(s),key=s.order.payment.attempts.at(-1).idempotencyKey;
 const unchanged=s;assert.equal(reduce(s,{type:'payment.resolveSuccess',...mock,payload:{...ref,amountWon:1},idempotencyKey:key}).ok,false);assert.deepEqual(s,unchanged);
 s=step(s,scenario==='payment-failure'?'payment.resolveFailure':'payment.resolveUnknown',ref,mock,key);
 if(scenario==='payment-unknown') {assert.equal(reduce(s,{type:'payment.expireLock',...demo,payload:{}}).ok,false);const n=s.order.payment.attempts.length;s=step(s,'payment.retry');assert.equal(s.order.payment.attempts.length,n);s=step(s,'payment.recheck',ref,req,key);assert.equal(s.order.status,'MATCHED');assert.deepEqual(step(s,'payment.recheck',ref,req,key),s);}
 else {const first=s.order.payment.attempts[0].id;s=step(s,'payment.retry');assert.notEqual(s.order.payment.currentAttemptId,first);assert.equal(reduce(s,{type:'payment.resolveFailure',...mock,payload:ref,idempotencyKey:key}).ok,false);s=step(s,'payment.resolveSuccess',refs(s),mock,s.order.payment.attempts.at(-1).idempotencyKey);assert.equal(s.order.status,'MATCHED');}
 let e=createFixture(scenario);e=step(e,'payment.expireLock',{},demo);assert.equal(e.order.lock.status,'EXPIRED');assert.equal(e.order.selectedOfferId,null);e=step(e,'market.approveOffer',{offerId:e.offers[1].id});assert.equal(e.order.lockVersion,2);assert.equal(e.order.agreedAmountWon,11000);
});
for(const scenario of ['pickup-mismatch','location-interrupted','unsafe-place','completion-problem'])test(`${scenario}: resume preserves transaction and requires new work`,()=>{
 let s=createFixture(scenario);const before=structuredClone(s),exception=s.order.exception;
 s=step(s,'demo.resumeIssue',{exceptionType:exception.type,acknowledged:true},demo);
 for(const k of ['id','selectedOfferId','agreedAmountWon','lockVersion','payment','disclosure','pickupEvidence','deliveryEvidence'])assert.deepEqual(s.order[k],before.order[k],k);
 assert.deepEqual(s.events.slice(0,-1),before.events);assert.equal(s.order.status,exception.resumeTo);assert.equal(s.order.settlement,null);
 if(scenario==='pickup-mismatch'){assert.equal(reduce(s,{type:'pickup.confirm',...car,payload:{}}).ok,false);s=step(s,'pickup.recordEvidence',pickupInput(),car);s=step(s,'pickup.confirm',{},car);assert.equal(s.order.pickupEvidence.revisions.length,2);}
 if(['unsafe-place','completion-problem'].includes(scenario)){assert.equal(reduce(s,{type:'completion.request',...car,payload:{evidenceRevisionId:s.order.deliveryEvidence.activeRevisionId}}).ok,false);s=step(s,'delivery.submitEvidence',deliveryInput(),car);s=step(s,'completion.request',{evidenceRevisionId:s.order.deliveryEvidence.activeRevisionId},car);assert.equal(s.order.status,'COMPLETION_PENDING');}
});
test('restored completion must reference the latest eligible post-resume delivery evidence',()=>{
 let s=createFixture('unsafe-place');const unsafeId=s.order.deliveryEvidence.activeRevisionId;
 s=step(s,'demo.resumeIssue',{exceptionType:s.order.exception.type,acknowledged:true},demo);
 s=step(s,'delivery.submitEvidence',deliveryInput(),car);
 s=step(s,'completion.request',{evidenceRevisionId:s.order.deliveryEvidence.activeRevisionId},car);
 const pending=structuredClone(s);
 const settled=step(s,'completion.confirm',{evidenceRevisionId:s.order.completion.evidenceRevisionId});
 for(const valid of [pending,settled]) {
  assert.equal(validateState(valid).ok,true);
  for(const mutation of [
   corrupted=>{corrupted.order.completion.evidenceRevisionId=unsafeId;},
   corrupted=>{corrupted.order.deliveryEvidence.revisions.at(-1).reason='';},
   corrupted=>{const r=corrupted.order.deliveryEvidence.revisions.at(-1);r.mode='unattended';r.safePlaceConfirmed=false;}
  ]) {
   const corrupted=structuredClone(valid);mutation(corrupted);
   assert.equal(validateState(corrupted).ok,false,'corrupt completion reference or evidence must be rejected on restore');
   const result=reduce(corrupted,{type:'completion.confirm',...req,payload:{evidenceRevisionId:corrupted.order.completion.evidenceRevisionId}});
   assert.equal(result.ok,false);assert.equal(result.state,corrupted);
  }
 }
});
test('all invalid payloads and inactive carrier preserve immutable input',()=>{
 const states=['happy','no-offers','payment-failure','pickup-mismatch','location-interrupted','unsafe-place','completion-problem'].map(createFixture);
 for(const s of states){const old=JSON.stringify(s);for(const type of ['form.submit','market.createOffer','market.approveOffer','payment.begin','pickup.begin','pickup.confirm','tracking.advance','delivery.submitEvidence','completion.confirm']){const result=reduce(s,{type,...car,actorId:'demo_carrier_02',payload:{}});assert.equal(result.ok,false);assert.equal(result.state,s);}assert.equal(JSON.stringify(s),old);}
});
