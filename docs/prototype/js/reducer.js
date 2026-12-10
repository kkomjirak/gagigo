import {validateState,validateRequest,validPatch,validOfferInput,validEvidenceInput,validActionObject,exactPayload,carriers,completionValid} from './schema.js';
import {can} from './policy.js';
import {createFixture} from './fixtures.js';
import {validRequestEdit,inputPatch,requestInputErrors} from './request-input.js';
const failure=(state,message,code='INVALID_ACTION')=>({ok:false,state,error:{code,message}});
export function paymentRefs(state) {const a=state.order.payment.attempts.find(x=>x.id===state.order.payment.currentAttemptId);return a?{orderId:a.orderId,lockVersion:a.lockVersion,attemptId:a.id,offerId:a.offerId,amountWon:a.amountWon}:null;}
export {completionValid} from './schema.js';
export function reduce(state,action) {
 if(!validateState(state).ok) return failure(state,'현재 데모 상태를 검증할 수 없습니다.');
 if(!validActionObject(action) || !can(action,action.type,state,action.payload)) return failure(state,'현재 역할 또는 단계에서는 사용할 수 없는 행동입니다.','FORBIDDEN');
 const {type,payload:p}=action;
 const s=structuredClone(state),o=s.order,prior=o.status;
 const require=(condition,message='입력 또는 참조를 확인해 주세요.')=>{if(!condition) throw new Error(message);};
 const empty=()=>require(exactPayload(p,[]));
 let summary={code:type}; let emit=true;
 const seq=s.mock.nextSequence;
 const timestamp=s.mock.clockIso;
 const current=()=>o.payment.attempts.find(a=>a.id===o.payment.currentAttemptId);
 const newest=kind=>o[kind]?.revisions.at(-1);
 const reference=()=>{const a=current();require(a && exactPayload(p,['orderId','lockVersion','attemptId','offerId','amountWon']) && Object.entries(paymentRefs(s)).every(([k,v])=>p[k]===v) && action.idempotencyKey===a.idempotencyKey,'오래되었거나 일치하지 않는 결제 결과입니다.');return a;};
 const resolve=(a,outcome)=>{a.status=outcome==='success'?'SUCCEEDED':outcome==='failure'?'FAILED':'UNKNOWN';a.resolvedAt=outcome==='unknown'?null:timestamp;o.status=outcome==='success'?'MATCHED':outcome==='failure'?'PAYMENT_FAILED':'PAYMENT_PENDING';if(outcome==='success'){o.lock.status='CONSUMED';o.disclosure.grant='PAYMENT_SUCCESS';}summary.attemptId=a.id;};
 const issue=(target,resumeTo,reasonCode)=>{require(exactPayload(p,['reasonCode']) && p.reasonCode===reasonCode);o.status=target;o.exception={type:target,reportedAt:timestamp,resumeTo,reasonCode,resolvedAt:null};summary.code=reasonCode;};
 try {
 switch(type) {
 case 'ui.switchRole':require(exactPayload(p,['role']) && ['requester','carrier'].includes(p.role));s.ui.activeRole=p.role;emit=false;break;
 case 'ui.switchCarrier':require(exactPayload(p,['carrierId']) && carriers.includes(p.carrierId));s.ui.activeCarrierId=p.carrierId;emit=false;break;
 case 'ui.navigate':require(exactPayload(p,['route']) && typeof p.route==='string' && p.route.length<=120);s.ui.lastRoute=p.route;emit=false;break;
 case 'form.patch':{
  require(exactPayload(p,['patch']) && validPatch(p.patch),'입력값의 범위를 확인해 주세요.');Object.assign(o.request,p.patch);
  // Explicit mode removal discards that mode's ranges; a chosen preset replaces
  // custom dimensions. Unrelated nested/checkbox patches never clear raw edits.
  if(s.ui.requestEdits)s.ui.requestEdits=s.ui.requestEdits.filter(e=>!(e.path.startsWith('offerCapsWon.') && !o.request.transportModes.includes(e.path.split('.')[1])) && !(e.path.startsWith('dimensionsCm.') && p.patch.sizePreset && p.patch.sizePreset!=='custom' && p.patch.dimensionsCm));
  emit=false;break;
 }
 case 'form.input':{
  require(validRequestEdit(p),'데모 입력 필드를 확인해 주세요.');require(!p.path.startsWith('offerCapsWon.') || o.request.transportModes.includes(p.path.split('.')[1]),'선택한 이동수단의 범위만 입력할 수 있습니다.');const {patch,invalid}=inputPatch(o.request,p);
  s.ui.requestEdits=(s.ui.requestEdits || []).filter(e=>e.path!==p.path);
  if(invalid || !validPatch(patch))s.ui.requestEdits.push({...p});else Object.assign(o.request,patch);
  emit=false;break;
 }
 case 'form.nextStep':require(exactPayload(p,['step']) && [1,2,3].includes(p.step));require(!requestInputErrors(s).length,'미수정 입력 오류를 먼저 확인해 주세요.');require(!validateRequest(o.request,p.step,s.mock.clockIso).length,validateRequest(o.request,p.step,s.mock.clockIso)[0]?.message);emit=false;break;
 case 'form.submit':empty();require(!requestInputErrors(s).length,'미수정 입력 오류를 먼저 확인해 주세요.');require(!validateRequest(o.request,4,s.mock.clockIso).length,'필수 입력과 단계별 정보 공개 확인이 필요합니다.');o.status='RECRUITING';break;
 case 'market.createOffer':require(validOfferInput(p,o.request,s.mock.clockIso),'수단·상한·양의 정수 ETA·합성 기한을 확인해 주세요.');s.offers.push({id:`demo_offer_${seq}`,orderId:o.id,carrierId:action.actorId,...p,status:'ACTIVE',createdAt:timestamp});o.status='OFFER_REVIEW';summary.offerId=`demo_offer_${seq}`;break;
 case 'market.holdOffer':case 'market.rejectOffer':case 'market.withdrawOffer':case 'market.approveOffer':{
  require(exactPayload(p,['offerId']));const f=s.offers.find(x=>x.id===p.offerId);summary.offerId=f.id;
  if(type==='market.approveOffer') {for(const offer of s.offers) if(['ACTIVE','HELD'].includes(offer.status)) offer.status=offer===f?'SELECTED':'BLOCKED';o.selectedOfferId=f.id;o.agreedAmountWon=f.amountWon;o.lockVersion++;o.lock={version:o.lockVersion,offerId:f.id,amountWon:f.amountWon,status:'ACTIVE',createdAt:timestamp,demoRemainingSeconds:600};o.status='LOCKED';summary.amountWon=f.amountWon;summary.lockVersion=o.lockVersion;}
  else {f.status=type==='market.holdOffer'?'HELD':type==='market.rejectOffer'?'REJECTED':'WITHDRAWN';o.status=s.offers.some(x=>['ACTIVE','HELD'].includes(x.status))?'OFFER_REVIEW':'RECRUITING';}
  break;
 }
 case 'payment.begin':case 'payment.retry':{
  empty();if(o.status==='PAYMENT_PENDING') return {ok:true,state};
  require(o.lock?.status==='ACTIVE' && (type==='payment.begin'?o.status==='LOCKED':current()?.status==='FAILED'));
  const id=`demo_attempt_${seq}`,plannedOutcome=s.mock.paymentScenario==='failure' && o.payment.attempts.length?'success':s.mock.paymentScenario;
  const a={id,orderId:o.id,lockVersion:o.lockVersion,offerId:o.selectedOfferId,amountWon:o.agreedAmountWon,idempotencyKey:`${o.id}:${o.lockVersion}:${o.agreedAmountWon}:${id}`,status:'PENDING',plannedOutcome,recheckOutcome:plannedOutcome==='failure'?'failure':'success',startedAt:timestamp,resolvedAt:null};o.payment.attempts.push(a);o.payment.currentAttemptId=id;o.status='PAYMENT_PENDING';summary.attemptId=id;break;
 }
 case 'payment.resolveSuccess':case 'payment.resolveFailure':case 'payment.resolveUnknown':{
  const a=reference(),outcome=type==='payment.resolveSuccess'?'success':type==='payment.resolveFailure'?'failure':'unknown';
  if(a.status!=='PENDING') {require((a.status==='SUCCEEDED' && outcome==='success') || (a.status==='FAILED' && outcome==='failure') || (a.status==='UNKNOWN' && outcome==='unknown'));return {ok:true,state};}
  require(a.plannedOutcome===outcome);resolve(a,outcome);break;
 }
 case 'payment.recheck':{const a=reference();if(['SUCCEEDED','FAILED'].includes(a.status))return {ok:true,state};require(a.status==='UNKNOWN');resolve(a,a.recheckOutcome);break;}
 case 'payment.releaseLock':case 'payment.expireLock':empty();o.lock.status=type==='payment.expireLock'?'EXPIRED':'RELEASED';if(type==='payment.expireLock')o.lock.demoRemainingSeconds=0;for(const f of s.offers)if(['SELECTED','BLOCKED'].includes(f.status))f.status='ACTIVE';o.selectedOfferId=null;o.agreedAmountWon=null;o.payment.currentAttemptId=null;o.disclosure.grant='NONE';o.status='OFFER_REVIEW';break;
 case 'pickup.begin':empty();o.status='PICKUP_EN_ROUTE';break;
 case 'pickup.recordEvidence':case 'delivery.submitEvidence':{
  const kind=type==='pickup.recordEvidence'?'pickup':'delivery';require(validEvidenceInput(p,kind),'합성 사진·수량·연락 기록을 확인해 주세요.');
  const revision={id:`demo_evidence_${seq}`,sequence:seq,...p,recordedAt:timestamp,locationLabel:kind==='pickup'?'DEMO 합정 인근':'DEMO 성수 인근',...(kind==='pickup'?{confirmedAt:null}:{})};
  const key=kind==='pickup'?'pickupEvidence':'deliveryEvidence';if(!o[key])o[key]={revisions:[],activeRevisionId:revision.id};o[key].revisions.push(revision);o[key].activeRevisionId=revision.id;o.status=kind==='pickup'?'PICKUP_EVIDENCE':'DELIVERY_EVIDENCE';summary.evidenceRevisionId=revision.id;break;
 }
 case 'pickup.confirm':{empty();const r=newest('pickupEvidence'),resume=s.events.filter(e=>e.type==='demo.resumeIssue' && e.payloadSummary.resumeTo==='PICKUP_EN_ROUTE').at(-1);require(r && r.appearance==='normal' && r.quantity===o.request.quantity && (!resume || r.sequence>resume.sequence),'새 정상 픽업 증빙과 수량 일치가 필요합니다.');r.confirmedAt=timestamp;o.disclosure.grant='PICKUP_CONFIRMED';o.status='IN_TRANSIT';summary.trackingStep=0;break;}
 case 'pickup.reportMismatch':case 'pickup.refuse':require(newest('pickupEvidence'));issue('PICKUP_MISMATCH','PICKUP_EN_ROUTE',type==='pickup.refuse'?'pickup-refused':'pickup-difference');break;
 case 'tracking.advance':empty();summary.trackingStep=Math.min(2,(s.events.filter(e=>e.payloadSummary.trackingStep!==undefined).at(-1)?.payloadSummary.trackingStep ?? 0)+1);break;
 case 'tracking.reportIssue':issue('LOCATION_ATTENTION','IN_TRANSIT','location-interrupted');break;
 case 'delivery.reportUnsafePlace':require(newest('deliveryEvidence'));issue('RECOVERY_REQUIRED','DELIVERY_EVIDENCE','unsafe-place');summary.evidenceRevisionId=o.deliveryEvidence.activeRevisionId;break;
 case 'completion.request':{require(exactPayload(p,['evidenceRevisionId']) && p.evidenceRevisionId===o.deliveryEvidence?.activeRevisionId && completionValid(s,newest('deliveryEvidence')),'재개 후 새 증빙, 사유, 안전 장소와 사전 동의를 확인해 주세요.');o.completion={status:'PENDING',requestedAt:timestamp,confirmedAt:null,evidenceRevisionId:p.evidenceRevisionId};o.status='COMPLETION_PENDING';summary.evidenceRevisionId=p.evidenceRevisionId;break;}
 case 'completion.confirm':require(exactPayload(p,['evidenceRevisionId']) && p.evidenceRevisionId===o.completion.evidenceRevisionId && p.evidenceRevisionId===o.deliveryEvidence?.activeRevisionId);if(o.status==='SETTLED')return {ok:true,state};require(completionValid(s,o.deliveryEvidence.revisions.find(r=>r.id===p.evidenceRevisionId)));o.completion.status='CONFIRMED';o.completion.confirmedAt=timestamp;o.status='SETTLED';o.settlement={status:'MOCK_SETTLED',grossWon:o.agreedAmountWon,feeWon:Math.floor(o.agreedAmountWon/10),netWon:o.agreedAmountWon-Math.floor(o.agreedAmountWon/10),confirmedAt:timestamp};summary.evidenceRevisionId=p.evidenceRevisionId;break;
 case 'completion.reportProblem':issue('DELIVERY_ATTENTION','DELIVERY_EVIDENCE','completion-problem');o.completion.status='PROBLEM';summary.evidenceRevisionId=o.completion.evidenceRevisionId;break;
 case 'demo.resumeIssue':require(exactPayload(p,['exceptionType','acknowledged']) && p.acknowledged===true && p.exceptionType===o.exception?.type);summary.resumeTo=o.exception.resumeTo;o.status=o.exception.resumeTo;o.exception=null;if(prior==='DELIVERY_ATTENTION')o.completion={status:'NONE',requestedAt:null,confirmedAt:null,evidenceRevisionId:null};break;
 case 'demo.selectScenario':require(exactPayload(p,['scenario','confirmed']) && p.confirmed===true);return {ok:true,state:createFixture(p.scenario)};
 case 'demo.restartScenario':case 'demo.resetStorage':require(exactPayload(p,['confirmed']) && p.confirmed===true);return {ok:true,state:createFixture(type==='demo.resetStorage'?'happy':s.mock.scenario)};
 default:return failure(state,'알 수 없는 행동입니다.');
 }
 if(emit) {summary={...summary,fromStatus:prior,toStatus:o.status};s.events.push({id:`demo_event_${seq}`,sequence:seq,orderId:o.id,type,actorRole:action.actorRole,actorId:action.actorId,occurredAt:timestamp,payloadSummary:summary});s.mock.nextSequence++;s.mock.clockIso=new Date(Date.parse(timestamp)+60000).toISOString();}
 const checked=validateState(s);require(checked.ok,checked.errors?.[0]?.message);return {ok:true,state:s};
 } catch(error) {return failure(state,error.message);}
}
