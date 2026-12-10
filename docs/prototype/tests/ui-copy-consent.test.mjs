import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {createFixture} from '../js/fixtures.js';
import {validateRequest,validateState} from '../js/schema.js';
import {reduce} from '../js/reducer.js';
import {createStore} from '../js/store.js';
const actor={actorRole:'requester',actorId:'demo_requester_01'};
const submit=s=>reduce(s,{type:'form.submit',...actor,payload:{}});
const forbidden=/실제 개인정보|합성 예시만 사용|데모 입력 범위|합성 데이터만|실제 배송·결제·위치는 없습니다|두 동의/u;
async function runtimeSources(dir=new URL('../js/',import.meta.url)){
 const entries=await readdir(dir,{withFileTypes:true});
 return (await Promise.all(entries.map(e=>e.isDirectory()?runtimeSources(new URL(`${e.name}/`,dir)):e.name.endsWith('.js')?readFile(new URL(e.name,dir),'utf8'):''))).flat();
}
test('runtime sources contain no repeated warnings, obsolete consent or fallback copy',async()=>{
 for(const source of await runtimeSources())assert.doesNotMatch(source,forbidden);
});
test('valid draft submits with disclosure only, retaining either legacy synthetic flag',()=>{
 for(const value of [false,true]){
  const s=createFixture();s.order.request.disclosureAcknowledged=true;s.order.request.syntheticAcknowledged=value;
  assert.deepEqual(validateRequest(s.order.request,4,s.mock.clockIso),[]);
  const result=submit(s);assert.equal(result.ok,true,result.error?.message);assert.equal(result.state.order.status,'RECRUITING');
  assert.equal(result.state.order.request.syntheticAcknowledged,value);assert.equal(s.order.status,'DRAFT');assert.equal(validateState(result.state).ok,true);
 }
});
test('disclosure, valid data and corrected raw edits remain mandatory',()=>{
 for(const syntheticAcknowledged of [false,true]){
  const s=createFixture();s.order.request.syntheticAcknowledged=syntheticAcknowledged;assert.equal(submit(s).ok,false);
  s.order.request.disclosureAcknowledged=true;s.order.request.itemName='';assert.equal(submit(s).ok,false);
  s.order.request.itemName='DEMO 물품';s.ui.requestEdits=[{path:'requestNote',raw:'DEMO\n미수정',badInput:false}];assert.equal(submit(s).ok,false);
 }
});
test('v1 storage restores either legacy flag byte-for-byte without migration and submits false',()=>{
 for(const value of [false,true]){
  const s=createFixture();s.order.request.disclosureAcknowledged=true;s.order.request.syntheticAcknowledged=value;
  const original=JSON.stringify(s);let raw=original,writes=0;
  const storage={getItem:()=>raw,setItem:(k,v)=>{raw=v;writes++;},removeItem:()=>assert.fail('must not remove stored data')};
  const store=createStore({storage});assert.equal(store.getPersistence().mode,'NORMAL');assert.equal(raw,original);assert.equal(writes,0);
  assert.deepEqual(store.getState(),s);assert.equal(store.dispatch({type:'form.submit',...actor,payload:{}}).ok,true);
  assert.equal(JSON.parse(raw).schemaVersion,1);assert.equal(JSON.parse(raw).order.request.syntheticAcknowledged,value);store.destroy();
 }
});
test('new fixture request note is a natural instruction rather than a warning',()=>assert.equal(createFixture().order.request.requestNote,'파손에 주의해 주세요'));
