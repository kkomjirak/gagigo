import {scenarios} from './schema.js';
import {reduce,paymentRefs} from './reducer.js';
export {scenarios};
export const demoRequest = () => ({
 pickupArea:'demo_hapjeong',deliveryArea:'demo_seongsu',pickupAddress:'DEMO 합정 샘플길 00, 가상 인수점',deliveryAddress:'DEMO 성수 샘플길 00, 가상 전달점',recipientContact:{label:'데모 수령 연락 대상',note:'합성 앱 내 메시지 대상'},
 itemName:'DEMO 소형 가전',itemCategory:'small-appliance',photoPreviews:['demo_item_01'],valueEvidencePreview:'demo_value_01',declaredValueWon:120000,sizePreset:'small',dimensionsCm:{width:20,height:15,depth:10},weightKg:3.2,quantity:1,soloCarry:true,
 handlingTags:['fragile','upright'],restrictedGoodsConfirmed:true,packagingConfirmed:true,deadline:'2026-12-09T18:00:00.000Z',contactBeforeArrival:true,dropoffPreference:{mode:'direct',consented:false,placeDescription:''},transportModes:['car','transit','motorcycle'],
 offerCapsWon:{car:{minWon:10000,maxWon:15000,capWon:16000},transit:{minWon:8000,maxWon:11000,capWon:12000},motorcycle:{minWon:8000,maxWon:12000,capWon:13000}},requestNote:'파손에 주의해 주세요',disclosureAcknowledged:false,syntheticAcknowledged:false,sameAddressAcknowledged:false
});
export function createFixture(name='happy') {
 if(!scenarios.includes(name)) throw new Error('Unknown scenario');
 let s={schemaVersion:1,fixtureVersion:'2026-12-09',savedAt:'2026-12-09T10:00:00.000Z',ui:{activeRole:'requester',activeCarrierId:'demo_carrier_01',lastRoute:'#/home',dismissedHints:[]},
 order:{id:'demo_order_01',requesterId:'demo_requester_01',status:'DRAFT',request:demoRequest(),selectedOfferId:null,agreedAmountWon:null,lockVersion:0,lock:null,payment:{attempts:[],currentAttemptId:null},disclosure:{grant:'NONE'},pickupEvidence:null,deliveryEvidence:null,completion:{status:'NONE',requestedAt:null,confirmedAt:null,evidenceRevisionId:null},settlement:null,exception:null},offers:[],events:[],mock:{scenario:name,clockIso:'2026-12-09T10:00:00.000Z',nextSequence:1,paymentScenario:name==='payment-failure'?'failure':name==='payment-unknown'?'unknown':'success',locationScenario:name==='location-interrupted'?'interrupted':'normal'}};
 if(name==='happy')return s;
 const req={actorRole:'requester',actorId:'demo_requester_01'},car={actorRole:'carrier',actorId:'demo_carrier_01'},demo={actorRole:'demo',actorId:'demo_controller'};
 const go=(type,payload={},actor=req,key)=>{const result=reduce(s,{type,...actor,payload,...(key?{idempotencyKey:key}:{})});if(!result.ok)throw new Error(`Fixture ${name}: ${type}: ${result.error.message}`);s=result.state;};
 s.order.request.disclosureAcknowledged=true;s.order.request.syntheticAcknowledged=true;
 if(['unsafe-place','completion-problem'].includes(name))s.order.request.dropoffPreference={mode:'unattended',consented:true,placeDescription:'DEMO 가상 전달 장소'};
 go('form.submit');if(name==='no-offers')return s;
 go('market.createOffer',offerInput(car.actorId),car);go('ui.switchCarrier',{carrierId:'demo_carrier_02'},demo);go('market.createOffer',offerInput('demo_carrier_02'),{...car,actorId:'demo_carrier_02'});go('market.approveOffer',{offerId:s.offers[0].id});go('ui.switchCarrier',{carrierId:car.actorId},demo);
 if(['payment-failure','payment-unknown'].includes(name))return s;
 go('payment.begin');go('payment.resolveSuccess',paymentRefs(s),{actorRole:'mock',actorId:'demo_gateway'},s.order.payment.attempts.at(-1).idempotencyKey);go('pickup.begin',{},car);go('pickup.recordEvidence',pickupInput(name==='pickup-mismatch'),car);
 if(name==='pickup-mismatch'){go('pickup.reportMismatch',{reasonCode:'pickup-difference'},car);return s;}
 go('pickup.confirm',{},car);
 if(name==='location-interrupted'){go('tracking.reportIssue',{reasonCode:'location-interrupted'},car);return s;}
 go('delivery.submitEvidence',deliveryInput(name==='unsafe-place'),car);
 if(name==='unsafe-place'){go('delivery.reportUnsafePlace',{reasonCode:'unsafe-place'},car);return s;}
 go('completion.request',{evidenceRevisionId:s.order.deliveryEvidence.activeRevisionId},car);go('completion.reportProblem',{reasonCode:'completion-problem'});return s;
}
export const offerInput = carrier => carrier==='demo_carrier_02'?{transportMode:'transit',amountWon:11000,pickupEtaMinutes:35,deliveryEtaMinutes:65}:{transportMode:'car',amountWon:14000,pickupEtaMinutes:18,deliveryEtaMinutes:42};
export const pickupInput = (mismatch=false) => ({photoIds:['demo_pickup_01'],quantity:mismatch?2:1,appearance:mismatch?'mismatch':'normal',contactRecord:{channel:'demo-message',attemptCount:1,note:'DEMO 인수 연락'}});
export const deliveryInput = (unsafe=false) => ({photoIds:['demo_delivery_01'],contactRecord:{channel:'demo-message',attemptCount:1,note:'DEMO 전달 연락'},mode:unsafe?'unattended':'direct',reason:'DEMO 전달 기록',safePlaceConfirmed:!unsafe,placeDescription:unsafe?'DEMO 가상 전달 장소':''});
