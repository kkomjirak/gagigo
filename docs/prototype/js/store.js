import {validateState} from './schema.js';
import {createFixture} from './fixtures.js';
import {reduce} from './reducer.js';
export const STORAGE_KEY='gagigo.prototype.v1';
export function createStore({storage=()=>globalThis.localStorage,now=()=>new Date().toISOString(),schedule=(fn,delay)=>setTimeout(fn,delay),cancel=id=>clearTimeout(id)}={}) {
 let state=createFixture(),target=null,mode='NORMAL',message='',timer=null,dirty=false,external=false;
 const listeners=new Set(),protectedModes=['FUTURE','CORRUPT','UNSUPPORTED','STORAGE_UNAVAILABLE'];
 try {
  target=typeof storage==='function'?storage():storage;
  const bytes=target.getItem(STORAGE_KEY);
  if(bytes===null)dirty=true;
  if(bytes!==null) {
   let raw;try{raw=JSON.parse(bytes);}catch{mode='CORRUPT';message='저장된 데모 복구 실패 · 원본을 보호하고 메모리 데모를 사용합니다.';}
   if(raw!==undefined) {
    if(Number.isInteger(raw?.schemaVersion) && raw.schemaVersion>1){mode='FUTURE';message='새 버전 저장값 보호 중 · 자동저장과 재시도 쓰기를 차단했습니다.';}
    else if(raw?.schemaVersion!==1){mode='UNSUPPORTED';message='지원하지 않는 저장 형식 · 원본 보호 중';}
    else if(!validateState(raw).ok){mode='CORRUPT';message='저장된 데모 복구 실패 · 원본 보호 중';}
    else {state=raw;const a=state.order.payment.attempts.find(x=>x.id===state.order.payment.currentAttemptId);if(a?.status==='PENDING'){a.status='UNKNOWN';a.resolvedAt=null;message='진행 중 결제 복원 · 데모 결과 재확인이 필요합니다.';dirty=true;}}
   }
  }
 }catch{mode='STORAGE_UNAVAILABLE';message='저장소에 접근할 수 없습니다. 메모리 전용 데모입니다.';}
 const notify=result=>{for(const fn of listeners)fn(result);};
 function persist() {
  if(!dirty || protectedModes.includes(mode) || external)return false;
  try {const next={...state,savedAt:now()};target.setItem(STORAGE_KEY,JSON.stringify(next));state=next;mode='NORMAL';message='';dirty=false;return true;}
  catch{mode='SAVE_FAILED';message='지속 저장 실패 · 현재 메모리 상태는 유지됩니다. 다시 시도해 주세요.';return false;}
 }
 function flush(){if(timer!==null){cancel(timer);timer=null;}return persist();}
 function dispatch(action) {
  const draftEdit=['form.patch','form.input'].includes(action.type);
  if(!draftEdit)flush();
  const result=reduce(state,action);
  if(!result.ok)return result;
  if(result.state===state)return result;
  state=result.state;dirty=true;
  if(draftEdit){if(timer!==null)cancel(timer);timer=schedule(()=>{timer=null;persist();notify({ok:true,persistenceOnly:true});},250);}else persist();
  notify(result);return result;
 }
 persist();
 return {
  getState:()=>state,getPersistence:()=>({mode,message,external,dirty}),dispatch,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},flush,
  retryPersistence(){if(protectedModes.includes(mode) || external)return false;dirty=true;const ok=flush();notify({ok,persistenceOnly:true});return ok;},
  resetWithConsent(confirmed){if(!confirmed)return {ok:false,error:{message:'초기화 동의가 필요합니다.'}};if(timer!==null){cancel(timer);timer=null;}try{if(!target)throw new Error('unavailable');target.removeItem(STORAGE_KEY);}catch{message='저장값 삭제 실패 · 기존 상태와 원본을 유지합니다.';notify({ok:false,persistenceOnly:true});return {ok:false,error:{message}};}state=createFixture();mode='NORMAL';external=false;dirty=true;persist();notify({ok:true});return {ok:true,state};},
  markExternalChange(){external=true;message='다른 탭 변경 감지 · 새로고침하거나 메모리 데모를 계속 사용하세요. 자동 병합하지 않습니다.';notify({ok:true,persistenceOnly:true});},
  continueInMemory(){external=true;message='다른 탭의 저장값을 보호하며 메모리 데모를 계속합니다.';notify({ok:true,persistenceOnly:true});},
  destroy(){if(timer!==null)cancel(timer);listeners.clear();}
 };
}
