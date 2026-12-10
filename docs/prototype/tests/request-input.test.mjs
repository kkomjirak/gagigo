import test from 'node:test';
import assert from 'node:assert/strict';
import {createFixture} from '../js/fixtures.js';
import {reduce} from '../js/reducer.js';
import {validateState,validPatch} from '../js/schema.js';
import {resolveRoute} from '../js/router.js';
import {createStore} from '../js/store.js';
import {selectView} from '../js/selectors.js';
const actor={actorRole:'requester',actorId:'demo_requester_01'};
const input=(path,raw,badInput=false)=>({type:'form.input',...actor,payload:{path,raw,badInput}});
const apply=(s,a)=>{const r=reduce(s,a);assert.equal(r.ok,true,r.error?.message);return r.state;};
test('raw LF is preserved separately, blocks reducer next/submit and route review; correction uses latest value',()=>{
 let s=createFixture();const old=s.order.request.requestNote;s=apply(s,input('requestNote','DEMO 첫째 줄\nDEMO 둘째 줄'));
 assert.equal(validateState(s).ok,true);assert.equal(s.order.request.requestNote,old);assert.equal(s.ui.requestEdits[0].raw,'DEMO 첫째 줄\nDEMO 둘째 줄');assert.equal(validPatch({requestNote:s.ui.requestEdits[0].raw}),false);
 for(const step of [1,2,3])assert.equal(reduce(s,{type:'form.nextStep',...actor,payload:{step}}).ok,false);
 s=apply(s,{type:'form.patch',...actor,payload:{patch:{disclosureAcknowledged:true,syntheticAcknowledged:true}}});assert.equal(reduce(s,{type:'form.submit',...actor,payload:{}}).ok,false);assert.equal(resolveRoute('#/request/review',s).hash,'#/request/step/3');
 s=apply(s,input('requestNote','DEMO 최신 요청'));assert.deepEqual(s.ui.requestEdits,[]);s=apply(s,{type:'form.submit',...actor,payload:{}});assert.equal(s.order.request.requestNote,'DEMO 최신 요청');assert.equal(s.order.status,'RECRUITING');
});
test('all free text rejection keeps controls including edge LF, tab, DEL and overlength out of canonical request',()=>{
 for(const [path,raw] of [['requestNote','DEMO\n'],['pickupAddress','\tDEMO'],['recipientContact.note','DEMO\u007f대상'],['itemName','X'.repeat(61)],['dropoffPreference.placeDescription','DEMO\u0000장소']]){
  const before=createFixture(),s=apply(before,input(path,raw));assert.equal(validateState(s).ok,true);assert.deepEqual(s.order.request,before.order.request);assert.equal(s.ui.requestEdits[0].raw,raw);
 }
});
test('invalid numeric raw remains blocking across rerender/reload rather than reverting to valid old number',()=>{
 for(const [path,raw,bad] of [['quantity','1.5',false],['weightKg','0',false],['dimensionsCm.width','1001',false],['declaredValueWon','-1',false],['offerCapsWon.car.capWon','1.2',false],['quantity','',true]]){
  const s=apply(createFixture(),input(path,raw,bad));assert.equal(s.ui.requestEdits[0].raw,raw);assert.equal(validateState(JSON.parse(JSON.stringify(s))).ok,true);assert.equal(reduce(s,{type:'form.nextStep',...actor,payload:{step:3}}).ok,false);
 }
});
test('sibling patch/input and role change never erase invalid raw, only exact field correction clears it',()=>{
 let s=apply(createFixture(),input('recipientContact.note','DEMO\u007f거부'));s=apply(s,input('recipientContact.label','DEMO 새 대상'));s=apply(s,input('requestNote','DEMO\n거부'));s=apply(s,{type:'ui.switchRole',actorRole:'demo',actorId:'demo_controller',payload:{role:'carrier'}});assert.equal(s.ui.requestEdits.length,2);assert.equal(s.order.request.recipientContact.label,'DEMO 새 대상');s=apply(s,input('recipientContact.note','DEMO 고침'));assert.deepEqual(s.ui.requestEdits.map(e=>e.path),['requestNote']);
});
test('closed edit buffer rejects unknown path, duplicate entries, malformed values and non-DRAFT attached raw',()=>{
 const s=createFixture();for(const p of [{path:'__proto__.x',raw:'DEMO',badInput:false},{path:'requestNote',raw:7,badInput:false},{path:'requestNote',raw:'DEMO',badInput:'yes'}])assert.equal(reduce(s,{type:'form.input',...actor,payload:p}).ok,false);
 const edited=apply(s,input('requestNote','DEMO\n거부'));for(const edits of [[...edited.ui.requestEdits,...edited.ui.requestEdits],[{path:'__proto__',raw:'x',badInput:false}]]){const other=structuredClone(edited);other.ui.requestEdits=edits;assert.equal(validateState(other).ok,false);}
 const submitted=createFixture('no-offers');submitted.ui.requestEdits=edited.ui.requestEdits;assert.equal(validateState(submitted).ok,false);
});
test('raw edit and error guard persist in the same validated draft envelope; save failures remain explicit and retryable',()=>{
 const storage={raw:null,getItem(){return this.raw;},setItem(k,v){this.raw=v;},removeItem(){this.raw=null;}};
 const store=createStore({storage});assert.equal(store.dispatch(input('requestNote','DEMO\n미수정')).ok,true);store.flush();const restored=createStore({storage});assert.equal(restored.getPersistence().mode,'NORMAL');assert.equal(restored.getState().ui.requestEdits[0].raw,'DEMO\n미수정');assert.equal(restored.dispatch({type:'form.submit',...actor,payload:{}}).ok,false);
 storage.setItem=()=>{throw new Error('quota');};assert.equal(restored.dispatch(input('requestNote','DEMO\n메모리')).ok,true);restored.flush();assert.equal(restored.getPersistence().mode,'SAVE_FAILED');assert.equal(restored.getState().ui.requestEdits[0].raw,'DEMO\n메모리');storage.setItem=function(k,v){this.raw=v;};assert.equal(restored.retryPersistence(),true);assert.equal(JSON.parse(storage.raw).ui.requestEdits[0].raw,'DEMO\n메모리');store.destroy();restored.destroy();
});
test('raw draft is requester-only selector data and never copied into domain events',()=>{
 const s=apply(createFixture(),input('pickupAddress','DEMO PRIVATE\u007f주소'));
 assert.equal(selectView(s,actor).ui.requestEdits[0].raw,'DEMO PRIVATE\u007f주소');
 for(const actorId of ['demo_carrier_01','demo_carrier_02'])assert.equal(JSON.stringify(selectView(s,{actorRole:'carrier',actorId})).includes('PRIVATE'),false);
 assert.deepEqual(s.events,[]);
});
test('explicit size replacement and mode removal clear only the obsolete raw fields, with no hidden blocking edits',()=>{
 let s=apply(createFixture(),input('dimensionsCm.width','1001'));s=apply(s,input('requestNote','DEMO\n거부'));
 s=apply(s,{type:'form.patch',...actor,payload:{patch:{sizePreset:'medium',dimensionsCm:{width:35,height:25,depth:20}}}});assert.deepEqual(s.ui.requestEdits.map(e=>e.path),['requestNote']);assert.equal(s.order.request.dimensionsCm.width,35);
 s=apply(s,input('offerCapsWon.car.capWon','1.5'));const caps={...s.order.request.offerCapsWon};delete caps.car;s=apply(s,{type:'form.patch',...actor,payload:{patch:{transportModes:['transit','motorcycle'],offerCapsWon:caps}}});assert.deepEqual(s.ui.requestEdits.map(e=>e.path),['requestNote']);assert.equal(reduce(s,input('offerCapsWon.car.capWon','1.5')).ok,false);assert.equal(validateState(s).ok,true);
});
test('fixture replacement requires confirmation and explicitly discards the invalid draft; cancelled replacement retains it',()=>{
 const s=apply(createFixture(),input('requestNote','DEMO\n거부')),action={type:'demo.restartScenario',actorRole:'demo',actorId:'demo_controller',payload:{confirmed:false}};assert.equal(reduce(s,action).ok,false);assert.equal(s.ui.requestEdits.length,1);const fresh=apply(s,{...action,payload:{confirmed:true}});assert.equal(fresh.ui.requestEdits,undefined);assert.equal(fresh.order.request.requestNote,'파손에 주의해 주세요');
});
