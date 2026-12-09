// Closed runtime contracts. No stored value is executed before validation.
import {validRequestEdit,inputPaths} from './request-input.js';
export const statuses = ['DRAFT','RECRUITING','OFFER_REVIEW','LOCKED','PAYMENT_PENDING','PAYMENT_FAILED','MATCHED','PICKUP_EN_ROUTE','PICKUP_EVIDENCE','PICKUP_MISMATCH','IN_TRANSIT','LOCATION_ATTENTION','DELIVERY_EVIDENCE','RECOVERY_REQUIRED','COMPLETION_PENDING','DELIVERY_ATTENTION','SETTLED'];
export const carriers = ['demo_carrier_01','demo_carrier_02'];
export const modes = ['walk','transit','bicycle','motorcycle','car'];
export const scenarios = ['happy','no-offers','payment-failure','payment-unknown','pickup-mismatch','location-interrupted','unsafe-place','completion-problem'];
export const reasons = ['pickup-difference','pickup-refused','location-interrupted','unsafe-place','completion-problem'];
const one = (...values) => value => values.includes(value);
const integer = (min,max=100000000) => value => Number.isSafeInteger(value) && value>=min && value<=max;
const number = value => typeof value==='number' && Number.isFinite(value) && value>0 && value<=1000;
const text = (max,min=0) => value => typeof value==='string' && value.length>=min && value.length<=max && value===value.trim() && !/[\u0000-\u001f\u007f]/u.test(value);
const bool = value => typeof value==='boolean';
const iso = value => typeof value==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString()===value;
const id = prefix => value => typeof value==='string' && new RegExp(`^demo_${prefix}_[1-9][0-9]*$`).test(value);
const nullable = rule => value => value===null || rule(value);
const array = (rule,max=10000,unique=false) => value => Array.isArray(value) && value.length<=max && value.every(rule) && (!unique || new Set(value).size===value.length);
const object = shape => value => value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype && Object.keys(value).length===Object.keys(shape).length && Object.keys(value).every(k=>Object.hasOwn(shape,k)) && Object.entries(shape).every(([k,rule])=>Object.hasOwn(value,k) && rule(value[k]));
const partial = shape => value => value!==null && typeof value==='object' && Object.getPrototypeOf(value)===Object.prototype && Object.keys(value).every(k=>Object.hasOwn(shape,k) && shape[k](value[k]));
const draftNumber = rule => nullable(rule);
const photos = kind => array(one(...[1,2,3].map(n=>`demo_${kind}_0${n}`)),3,true);
const contact = object({channel:one('demo-message'),attemptCount:integer(1,9),note:text(200)});
const cap = object({minWon:nullable(integer(0)),maxWon:nullable(integer(0)),capWon:nullable(integer(0))});
export const requestShape = {
 pickupArea:one('','demo_hapjeong','demo_seongsu'), deliveryArea:one('','demo_hapjeong','demo_seongsu'),
 pickupAddress:text(160),deliveryAddress:text(160),recipientContact:object({label:text(40),note:text(200)}),
 itemName:text(60),itemCategory:one('','box','small-appliance','other'),photoPreviews:photos('item'),valueEvidencePreview:nullable(one('demo_value_01')),
 declaredValueWon:draftNumber(integer(0)),sizePreset:one('','small','medium','custom'),dimensionsCm:object({width:draftNumber(number),height:draftNumber(number),depth:draftNumber(number)}),
 weightKg:draftNumber(number),quantity:draftNumber(integer(1,99)),soloCarry:bool,handlingTags:array(one('fragile','upright','dry'),3,true),restrictedGoodsConfirmed:bool,packagingConfirmed:bool,
 deadline:value=>value==='' || iso(value),contactBeforeArrival:bool,dropoffPreference:object({mode:one('direct','unattended'),consented:bool,placeDescription:text(200)}),
 transportModes:array(one(...modes),5,true),offerCapsWon:partial(Object.fromEntries(modes.map(m=>[m,cap]))),requestNote:text(200),
 disclosureAcknowledged:bool,syntheticAcknowledged:bool,sameAddressAcknowledged:bool
};
export function validateRequest(r,step=4,clockIso=null) {
 const errors=[];
 const add=(path,message)=>errors.push({path,code:'INVALID_REQUEST',message});
 if(!object(requestShape)(r)) { add('request','데모 입력 범위와 형식을 확인해 주세요.'); return errors; }
 if(step>=1) {
  for(const k of ['pickupArea','deliveryArea','pickupAddress','deliveryAddress']) if(!r[k] || r[k].length<2) add(k,'합성 경로를 입력해 주세요.');
  if(r.recipientContact.label.length<2) add('recipientContact.label','연락 대상 라벨은 2자 이상입니다.');
  if(r.pickupAddress===r.deliveryAddress && !r.sameAddressAcknowledged) add('sameAddressAcknowledged','동일 주소를 확인해 주세요.');
 }
 if(step>=2) {
  if(r.itemName.length<2) add('itemName','물품명은 2자 이상입니다.');
  for(const k of ['itemCategory','sizePreset','declaredValueWon','weightKg','quantity']) if(r[k]===null || r[k]==='') add(k,'데모 입력 범위의 값을 입력해 주세요.');
  for(const k of ['width','height','depth']) if(!number(r.dimensionsCm[k])) add(`dimensionsCm.${k}`,'치수는 0 초과 1,000cm 이하입니다.');
 }
 if(step>=3) {
  for(const k of ['restrictedGoodsConfirmed','packagingConfirmed']) if(!r[k]) add(k,'합성 취급 조건 확인이 필요합니다.');
  if(!iso(r.deadline) || (clockIso && (Date.parse(r.deadline)<=Date.parse(clockIso) || Date.parse(r.deadline)>Date.parse(clockIso)+7*86400000))) add('deadline','합성 시각 이후 7일 이내 기한을 선택해 주세요.');
  if(r.dropoffPreference.mode==='unattended' && (!r.dropoffPreference.consented || r.dropoffPreference.placeDescription.length<2)) add('dropoffPreference.placeDescription','비대면 사전 동의와 합성 장소 설명이 필요합니다.');
  if(!r.transportModes.length) add('transportModes','이동수단을 한 개 이상 선택해 주세요.');
  if(Object.keys(r.offerCapsWon).length!==r.transportModes.length) add('offerCapsWon','선택 수단별 범위를 입력해 주세요.');
  for(const m of r.transportModes) { const c=r.offerCapsWon[m]; if(!c || ![c.minWon,c.maxWon,c.capWon].every(integer(0)) || c.minWon>c.maxWon || c.maxWon>c.capWon) add(`offerCapsWon.${m}.capWon`,'예상 최소 ≤ 최대 ≤ 제안 상한이어야 합니다.'); }
 }
 if(step>=4) for(const k of ['disclosureAcknowledged','syntheticAcknowledged']) if(!r[k]) add(k,'내용 확인에 동의해 주세요.');
 return errors;
}
export const offerShape={id:id('offer'),orderId:one('demo_order_01'),carrierId:one(...carriers),transportMode:one(...modes),amountWon:integer(1),pickupEtaMinutes:integer(1,1440),deliveryEtaMinutes:integer(1,1440),status:one('ACTIVE','HELD','REJECTED','WITHDRAWN','BLOCKED','SELECTED'),createdAt:iso};
export function validOfferInput(p,r,clock) {
 return object({transportMode:one(...modes),amountWon:integer(1),pickupEtaMinutes:integer(1,1440),deliveryEtaMinutes:integer(1,1440)})(p) && r.transportModes.includes(p.transportMode) && p.amountWon<=r.offerCapsWon[p.transportMode].capWon && p.deliveryEtaMinutes>=p.pickupEtaMinutes && p.deliveryEtaMinutes<=(Date.parse(r.deadline)-Date.parse(clock))/60000;
}
const pickupInput={photoIds:photos('pickup'),quantity:integer(1,99),appearance:one('normal','mismatch'),contactRecord:contact};
const deliveryInput={photoIds:photos('delivery'),contactRecord:contact,mode:one('direct','unattended'),reason:text(200),safePlaceConfirmed:bool,placeDescription:text(200)};
export function validEvidenceInput(p,kind) {return object(kind==='pickup'?pickupInput:deliveryInput)(p) && p.photoIds.length>0;}
const revisionBase={id:id('evidence'),sequence:integer(1,Number.MAX_SAFE_INTEGER),recordedAt:iso};
const pickupRevision=object({...revisionBase,...pickupInput,locationLabel:one('DEMO 합정 인근'),confirmedAt:nullable(iso)});
const deliveryRevision=object({...revisionBase,...deliveryInput,locationLabel:one('DEMO 성수 인근')});
const evidence = rule => nullable(object({revisions:array(rule,1000),activeRevisionId:id('evidence')}));
const attempt=object({id:id('attempt'),orderId:one('demo_order_01'),lockVersion:integer(1),offerId:id('offer'),amountWon:integer(1),idempotencyKey:text(200,1),status:one('PENDING','UNKNOWN','FAILED','SUCCEEDED','EXPIRED'),plannedOutcome:one('success','failure','unknown'),recheckOutcome:one('success','failure'),startedAt:iso,resolvedAt:nullable(iso)});
const exception=nullable(object({type:one('PICKUP_MISMATCH','LOCATION_ATTENTION','RECOVERY_REQUIRED','DELIVERY_ATTENTION'),reportedAt:iso,resumeTo:one('PICKUP_EN_ROUTE','IN_TRANSIT','DELIVERY_EVIDENCE'),reasonCode:one(...reasons),resolvedAt:nullable(iso)}));
export const eventTypes=['form.submit','market.createOffer','market.holdOffer','market.rejectOffer','market.withdrawOffer','market.approveOffer','payment.begin','payment.retry','payment.resolveSuccess','payment.resolveFailure','payment.resolveUnknown','payment.recheck','payment.releaseLock','payment.expireLock','pickup.begin','pickup.recordEvidence','pickup.confirm','pickup.reportMismatch','pickup.refuse','tracking.advance','tracking.reportIssue','delivery.submitEvidence','delivery.reportUnsafePlace','completion.request','completion.confirm','completion.reportProblem','demo.resumeIssue'];
const summary=partial({code:one(...eventTypes,...reasons),offerId:id('offer'),attemptId:id('attempt'),lockVersion:integer(1),evidenceRevisionId:id('evidence'),amountWon:integer(0),fromStatus:one(...statuses),toStatus:one(...statuses),resumeTo:one(...statuses),trackingStep:integer(0,2)});
const event=object({id:id('event'),sequence:integer(1,Number.MAX_SAFE_INTEGER),orderId:one('demo_order_01'),type:one(...eventTypes),actorRole:one('requester','carrier','mock','demo'),actorId:one('demo_requester_01',...carriers,'demo_gateway','demo_controller'),occurredAt:iso,payloadSummary:summary});
const orderRule=object({
 id:one('demo_order_01'),requesterId:one('demo_requester_01'),status:one(...statuses),request:object(requestShape),selectedOfferId:nullable(id('offer')),agreedAmountWon:nullable(integer(1)),lockVersion:integer(0),
 lock:nullable(object({version:integer(1),offerId:id('offer'),amountWon:integer(1),status:one('ACTIVE','CONSUMED','RELEASED','EXPIRED'),createdAt:iso,demoRemainingSeconds:integer(0,600)})),
 payment:object({attempts:array(attempt),currentAttemptId:nullable(id('attempt'))}),disclosure:object({grant:one('NONE','PAYMENT_SUCCESS','PICKUP_CONFIRMED')}),
 pickupEvidence:evidence(pickupRevision),deliveryEvidence:evidence(deliveryRevision),completion:object({status:one('NONE','PENDING','PROBLEM','CONFIRMED'),requestedAt:nullable(iso),confirmedAt:nullable(iso),evidenceRevisionId:nullable(id('evidence'))}),
 settlement:nullable(object({status:one('MOCK_SETTLED'),grossWon:integer(0),feeWon:integer(0),netWon:integer(0),confirmedAt:iso})),exception
});
// Legacy v1 drafts without requestEdits remain readable. Only this optional UI
// buffer may contain control characters; canonical text rules stay unchanged.
const uiShape={activeRole:one('requester','carrier'),activeCarrierId:one(...carriers),lastRoute:text(120,1),dismissedHints:array(text(60),20,true)};
const editBuffer=value=>array(validRequestEdit,inputPaths.length)(value) && new Set(value.map(e=>e.path)).size===value.length;
const uiRule=value=>object(uiShape)(value) || object({...uiShape,requestEdits:editBuffer})(value);
const envelope=object({schemaVersion:one(1),fixtureVersion:one('2026-12-09'),savedAt:iso,ui:uiRule,order:orderRule,offers:array(object(offerShape)),events:array(event),mock:object({scenario:one(...scenarios),clockIso:iso,nextSequence:integer(1,Number.MAX_SAFE_INTEGER),paymentScenario:one('success','failure','unknown'),locationScenario:one('normal','interrupted')})});
export function completionValid(state,revision) {
 if(!revision) return false;
 const r=state.order.request;
 const resume=state.events.filter(e=>e.type==='demo.resumeIssue' && e.payloadSummary.resumeTo==='DELIVERY_EVIDENCE').at(-1);
 return (!resume || revision.sequence>resume.sequence) && (revision.mode==='direct'?revision.reason.length>=2:r.dropoffPreference.mode==='unattended' && r.dropoffPreference.consented && revision.safePlaceConfirmed && revision.placeDescription.length>=2 && revision.reason.length>=2);
}
export function validateState(raw) {
 const errors=[];
 const fail=message=>errors.push({path:'state',code:'INVALID_STATE',message});
 try {
  if(!envelope(raw)) {fail('저장된 데모의 필드 형식이 올바르지 않습니다.'); return {ok:false,errors};}
  const {order:o,offers,events,mock}=raw, selected=offers.find(f=>f.id===o.selectedOfferId), attempts=o.payment.attempts, current=attempts.find(a=>a.id===o.payment.currentAttemptId);
  if(o.status!=='DRAFT' && raw.ui.requestEdits?.length)fail('제출 요청에 미수정 입력이 남아 있습니다.');
  if(raw.ui.requestEdits?.some(e=>e.path.startsWith('offerCapsWon.') && !o.request.transportModes.includes(e.path.split('.')[1])))fail('선택하지 않은 이동수단의 오류 입력입니다.');
  const unique=xs=>new Set(xs).size===xs.length;
  if(!unique(offers.map(x=>x.id)) || !unique(attempts.map(x=>x.id)) || !unique(events.map(x=>x.id))) fail('중복 ID');
  for(const c of carriers) if(offers.filter(f=>f.carrierId===c && ['ACTIVE','HELD','BLOCKED','SELECTED'].includes(f.status)).length>1) fail('중복 활성 제안');
  if(offers.some(f=>f.orderId!==o.id || f.deliveryEtaMinutes<f.pickupEtaMinutes || !o.request.transportModes.includes(f.transportMode) || f.amountWon>o.request.offerCapsWon[f.transportMode]?.capWon)) fail('제안 참조/금액');
  if(o.status!=='DRAFT' && validateRequest(o.request,4).length) fail('제출 요청 불완전');
  if(o.selectedOfferId!==null && (!selected || selected.status!=='SELECTED' || selected.amountWon!==o.agreedAmountWon)) fail('선택 제안 참조');
  if(offers.filter(f=>f.status==='SELECTED').length!==(selected?1:0)) fail('선택 개수');
  if(o.payment.currentAttemptId!==null && !current) fail('현재 결제 참조');
  for(const a of attempts) if(a.idempotencyKey!==`${o.id}:${a.lockVersion}:${a.amountWon}:${a.id}` || !offers.some(f=>f.id===a.offerId && f.amountWon===a.amountWon) || a.lockVersion>o.lockVersion) fail('결제 참조');
  if(current && (!o.lock || current.lockVersion!==o.lockVersion || current.offerId!==o.selectedOfferId || current.amountWon!==o.agreedAmountWon)) fail('현재 결제 잠금');
  if(o.lock && (o.lock.version!==o.lockVersion || !offers.some(f=>f.id===o.lock.offerId && f.amountWon===o.lock.amountWon))) fail('잠금 참조');
  if(o.lock && ['ACTIVE','CONSUMED'].includes(o.lock.status) && (o.lock.offerId!==o.selectedOfferId || o.lock.amountWon!==o.agreedAmountWon)) fail('활성 잠금 금액');
  const pre=['DRAFT','RECRUITING','OFFER_REVIEW'], pay=['LOCKED','PAYMENT_PENDING','PAYMENT_FAILED'];
  if(pre.includes(o.status) && (selected || o.agreedAmountWon!==null || o.disclosure.grant!=='NONE' || current)) fail('모집 전 불변식');
  if(pay.includes(o.status) && (!selected || o.lock?.status!=='ACTIVE' || o.disclosure.grant!=='NONE')) fail('결제 불변식');
  if(![...pre,...pay].includes(o.status) && (current?.status!=='SUCCEEDED' || o.lock?.status!=='CONSUMED' || o.disclosure.grant==='NONE')) fail('매칭 성공 필요');
  if(o.status==='PAYMENT_PENDING' && !['PENDING','UNKNOWN'].includes(current?.status)) fail('진행 결제 필요');
  if(o.status==='PAYMENT_FAILED' && current?.status!=='FAILED') fail('실패 결제 필요');
  for(const e of [o.pickupEvidence,o.deliveryEvidence]) if(e) {
   if(!unique(e.revisions.map(r=>r.id)) || e.activeRevisionId!==e.revisions.at(-1)?.id) fail('최신 증빙 참조');
   let previous=0; for(const r of e.revisions) {if(r.sequence<=previous || r.sequence>=mock.nextSequence || !events.some(ev=>ev.sequence===r.sequence && ev.payloadSummary.evidenceRevisionId===r.id) || !r.photoIds.length) fail('증빙 이력 참조');previous=r.sequence;}
  }
  const confirmed=o.pickupEvidence?.revisions.some(r=>r.confirmedAt && r.appearance==='normal' && r.quantity===o.request.quantity);
  if(o.disclosure.grant==='PICKUP_CONFIRMED' && !confirmed) fail('인수 확인 필요');
  if(['IN_TRANSIT','LOCATION_ATTENTION','DELIVERY_EVIDENCE','RECOVERY_REQUIRED','COMPLETION_PENDING','DELIVERY_ATTENTION','SETTLED'].includes(o.status) && (!confirmed || o.disclosure.grant!=='PICKUP_CONFIRMED')) fail('배송 인수 불변식');
  if(o.completion.status!=='NONE') {
   const revision=o.deliveryEvidence?.revisions.find(r=>r.id===o.completion.evidenceRevisionId);
   if(!revision || o.completion.evidenceRevisionId!==o.deliveryEvidence.activeRevisionId || !o.completion.requestedAt || !completionValid(raw,revision)) fail('완료 증빙 참조');
  }
  if(['COMPLETION_PENDING','DELIVERY_ATTENTION','SETTLED'].includes(o.status) && o.completion.status!==({COMPLETION_PENDING:'PENDING',DELIVERY_ATTENTION:'PROBLEM',SETTLED:'CONFIRMED'})[o.status]) fail('완료 상태');
  if(o.status==='SETTLED') {const s=o.settlement;if(!s || !o.completion.confirmedAt || s.grossWon!==o.agreedAmountWon || s.feeWon!==Math.floor(s.grossWon/10) || s.netWon!==s.grossWon-s.feeWon) fail('정산 불변식');} else if(o.settlement) fail('조기 정산');
  if(['PICKUP_MISMATCH','LOCATION_ATTENTION','RECOVERY_REQUIRED','DELIVERY_ATTENTION'].includes(o.status) ? o.exception?.type!==o.status : o.exception!==null) fail('예외 상태');
  if(['PICKUP_EVIDENCE','PICKUP_MISMATCH'].includes(o.status) && !o.pickupEvidence?.revisions.length)fail('픽업 증빙 필요');
  if(['DELIVERY_EVIDENCE','RECOVERY_REQUIRED','COMPLETION_PENDING','DELIVERY_ATTENTION','SETTLED'].includes(o.status) && !o.deliveryEvidence?.revisions.length)fail('완료 증빙 필요');
  if(o.exception){const expected={PICKUP_MISMATCH:['PICKUP_EN_ROUTE',['pickup-difference','pickup-refused']],LOCATION_ATTENTION:['IN_TRANSIT',['location-interrupted']],RECOVERY_REQUIRED:['DELIVERY_EVIDENCE',['unsafe-place']],DELIVERY_ATTENTION:['DELIVERY_EVIDENCE',['completion-problem']]}[o.exception.type];if(o.exception.resumeTo!==expected[0] || !expected[1].includes(o.exception.reasonCode) || o.exception.resolvedAt!==null)fail('예외 재개 참조');}
  let sequence=0;for(const ev of events) {if(ev.sequence<=sequence || ev.sequence>=mock.nextSequence || ev.id!==`demo_event_${ev.sequence}` || !ev.payloadSummary.code) fail('이벤트 순서');sequence=ev.sequence;}
 } catch {fail('유효하지 않은 저장 구조');}
 return errors.length?{ok:false,errors}:{ok:true,value:raw};
}
export function validPatch(patch) {return partial(requestShape)(patch);}
export function validActionObject(action) {return action && Object.getPrototypeOf(action)===Object.prototype && Object.keys(action).every(k=>['type','actorRole','actorId','payload','idempotencyKey'].includes(k)) && text(60,1)(action.type) && action.payload && Object.getPrototypeOf(action.payload)===Object.prototype;}
export function exactPayload(payload,keys) {return Object.keys(payload).length===keys.length && keys.every(k=>Object.hasOwn(payload,k));}
