import {carriers} from './schema.js';
export function actorFor(state) {return {actorRole:state.ui.activeRole,actorId:state.ui.activeRole==='requester'?'demo_requester_01':state.ui.activeCarrierId};}
export function selectedCarrier(state) {return state.offers.find(f=>f.id===state.order.selectedOfferId)?.carrierId ?? null;}
export const activeOffer = f => ['ACTIVE','HELD','BLOCKED','SELECTED'].includes(f.status);
export function can(actor,type,state,payload={}) {
 if(!actor) return false;
 const {actorRole:role,actorId}=actor,o=state.order,status=o.status;
 const requester=role==='requester' && actorId==='demo_requester_01';
 const carrier=role==='carrier' && carriers.includes(actorId) && actorId===state.ui.activeCarrierId;
 const selected=carrier && actorId===selectedCarrier(state);
 const demo=role==='demo' && actorId==='demo_controller';
 const mock=role==='mock' && actorId==='demo_gateway';
 const offer=state.offers.find(f=>f.id===payload.offerId);
 if(type.startsWith('ui.')) return demo && ['ui.switchRole','ui.switchCarrier','ui.navigate'].includes(type);
 if(type.startsWith('demo.')) return demo && ['demo.resumeIssue','demo.selectScenario','demo.restartScenario','demo.resetStorage'].includes(type) && (type!=='demo.resumeIssue' || Boolean(o.exception));
 if(type.startsWith('form.')) return requester && status==='DRAFT' && ['form.input','form.patch','form.nextStep','form.submit'].includes(type);
 switch(type) {
 case 'market.createOffer':return carrier && ['RECRUITING','OFFER_REVIEW'].includes(status) && !state.offers.some(f=>f.carrierId===actorId && activeOffer(f));
 case 'market.holdOffer':case 'market.rejectOffer':case 'market.approveOffer':return requester && status==='OFFER_REVIEW' && Boolean(offer && ['ACTIVE','HELD'].includes(offer.status));
 case 'market.withdrawOffer':return carrier && ['RECRUITING','OFFER_REVIEW'].includes(status) && offer?.carrierId===actorId && ['ACTIVE','HELD'].includes(offer.status);
 case 'payment.begin':return requester && ['LOCKED','PAYMENT_PENDING'].includes(status);
 case 'payment.retry':return requester && ['PAYMENT_FAILED','PAYMENT_PENDING'].includes(status);
 case 'payment.recheck':return requester && ['PAYMENT_PENDING','MATCHED','PAYMENT_FAILED'].includes(status) && ['UNKNOWN','SUCCEEDED','FAILED'].includes(o.payment.attempts.at(-1)?.status);
 case 'payment.releaseLock':return requester && ['LOCKED','PAYMENT_FAILED'].includes(status);
 case 'payment.expireLock':return demo && ['LOCKED','PAYMENT_FAILED'].includes(status);
 case 'payment.resolveSuccess':case 'payment.resolveFailure':case 'payment.resolveUnknown':return mock && ['PAYMENT_PENDING','MATCHED','PAYMENT_FAILED'].includes(status);
 case 'pickup.begin':return selected && status==='MATCHED';
 case 'pickup.recordEvidence':return selected && ['PICKUP_EN_ROUTE','PICKUP_EVIDENCE'].includes(status);
 case 'pickup.confirm':case 'pickup.reportMismatch':case 'pickup.refuse':return selected && status==='PICKUP_EVIDENCE';
 case 'tracking.advance':return selected && status==='IN_TRANSIT';
 case 'tracking.reportIssue':return (requester || selected) && status==='IN_TRANSIT';
 case 'delivery.submitEvidence':return selected && ['IN_TRANSIT','DELIVERY_EVIDENCE'].includes(status);
 case 'delivery.reportUnsafePlace':case 'completion.request':return selected && status==='DELIVERY_EVIDENCE';
 case 'completion.confirm':return requester && ['COMPLETION_PENDING','SETTLED'].includes(status);
 case 'completion.reportProblem':return requester && status==='COMPLETION_PENDING';
 default:return false;
 }
}
