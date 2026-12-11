import {createStore,STORAGE_KEY} from './store.js';
import {createRouter} from './router.js';
import {selectView} from './selectors.js';
import {actorFor} from './policy.js';
import {appShell} from './components/app-shell.js';
import {statusBanner} from './components/status-banner.js';
import {el,button} from './format.js';
import {render as home} from './screens/home.js';
import {render as demo} from './screens/demo.js';
import {render as request} from './screens/request.js';
import {render as market} from './screens/market.js';
import {render as payment} from './screens/payment.js';
import {render as match} from './screens/match.js';
import {render as pickup} from './screens/pickup.js';
import {render as tracking} from './screens/tracking.js';
import {render as delivery} from './screens/delivery.js';
import {render as completion} from './screens/completion.js';
import {render as map} from './screens/map.js';
import {validateRequest,modes} from './schema.js';
import {paymentRefs} from './reducer.js';
import {createMockGateway} from './components/payment-panel.js';
import {requestInputErrors,inputStep} from './request-input.js';
import {updateFieldError,requestManualFields} from './components/request-form.js';
import {createMapSession} from './maps/map-session.js';
import {mountMapController} from './maps/map-controller.js';
import {readMapRuntimeConfig,createInertMapAdapter} from './maps/provider-adapter.js';
import {createKakaoSdkLoader} from './maps/kakao-loader.js';
import {createKakaoMapAdapter} from './maps/kakao-adapter.js';
import {mountMapOverviewController} from './maps/map-overview-controller.js';
const store=createStore(),app=document.getElementById('app'),live=document.getElementById('live');
const gateway=createMockGateway({onResult:(type,refs,key)=>dispatch(type,refs,{actorRole:'mock',actorId:'demo_gateway'},key)});
const ui={error:'',marketLoadState:'ready'};
let route=null,router=null,mapController=null,mapSession=null,mapOverviewController=null,sdkLoader=createKakaoSdkLoader();
function destroyMap(){mapController?.destroy();mapController=null;mapSession?.destroy();mapSession=null;mapOverviewController?.destroy();mapOverviewController=null;}
function createLazyMapAdapter(){
 let delegate=createInertMapAdapter();
 return {loadMap(options){delegate.destroy();const key=readMapRuntimeConfig().kakaoMapJavaScriptKey;delegate=key?createKakaoMapAdapter({loader:sdkLoader,key}):createInertMapAdapter();return delegate.loadMap(options);},setCenter:point=>delegate.setCenter(point),searchPlaces:query=>delegate.searchPlaces(query),reverseGeocode:point=>delegate.reverseGeocode(point),setMarkers:points=>delegate.setMarkers(points),drawRoute:points=>delegate.drawRoute(points),fitRoute:()=>delegate.fitRoute(),destroy:()=>delegate.destroy()};
}
function mountMap(){const root=app.querySelector('[data-map-picker]');if(!root)return;mapSession=createMapSession();mapController=mountMapController({root,session:mapSession,adapter:createLazyMapAdapter(),getRequest:()=>selectView(store.getState()).request,onConfirm:confirmMapAddress,announce});}
function mountMapOverview(){const root=app.querySelector('[data-route-map]');if(!root)return;mapOverviewController=mountMapOverviewController({root,adapter:createLazyMapAdapter(),announce});}
function confirmMapAddress(endpoint,candidate){
 const r=store.getState().order.request,area=endpoint==='pickup'?'pickupArea':'deliveryArea',address=endpoint==='pickup'?'pickupAddress':'deliveryAddress',patch={[area]:candidate.areaCode,[address]:candidate.addressText};
 const next={...r,...patch};if((r.pickupAddress===r.deliveryAddress)!==(next.pickupAddress===next.deliveryAddress))patch.sameAddressAcknowledged=false;
 const result=store.dispatch({type:'form.patch',...actorFor(store.getState()),payload:{patch}});if(!result.ok){announce(result.error.message);return false;}
 ui.formErrors=(ui.formErrors||[]).filter(error=>!Object.hasOwn(patch,error.path));syncRequestErrors();app.querySelector('[data-request-manual]')?.replaceWith(requestManualFields(selectView(store.getState()).request,ui));
 const summary=document.getElementById('form-errors');if(summary){if(!ui.formErrors.length)summary.remove();else summary.querySelector('ul').replaceChildren(...ui.formErrors.map(error=>el('li',{},error.message)));}store.flush();return true;
}
const screens={home,demo,request,market,payment,match,pickup,tracking,delivery,completion,map};
function announce(message){live.textContent=message;}
function syncRequestErrors(){ui.requestEdits=store.getState().ui.requestEdits || [];const raw=requestInputErrors(store.getState());ui.formErrors=[...raw,...(ui.formErrors || []).filter(e=>e.code!=='REJECTED_INPUT' && !raw.some(r=>r.path===e.path))];}
function render(next=route,position=null){if(!next)return;destroyMap();route=next;syncRequestErrors();const v=selectView(store.getState()),content=(screens[next.screen] || home)(v,next,ui);app.replaceChildren(...appShell(v,next,content,store.getPersistence(),ui.error || next.message));mountMap();mountMapOverview();const heading=app.querySelector('h1');if(position){const target=position.focus && document.getElementById(position.focus);(target || heading)?.focus();window.scrollTo(0,position.y);}else heading?.focus();}
router=createRouter({window,store,onRoute:render});
function confirmAction(title,description,execute,trigger){store.flush();const dialog=el('dialog',{'aria-labelledby':'dialog-title','aria-describedby':'dialog-description'},el('h2',{id:'dialog-title'},title),el('p',{id:'dialog-description'},description),el('div',{class:'actions'},button('취소','dialog.cancel'),button('확인하고 진행','dialog.confirm',{}, {class:'primary'})));document.body.append(dialog);const close=()=>{dialog.close();dialog.remove();if(trigger?.isConnected)trigger.focus();else app.querySelector('h1')?.focus();};dialog.addEventListener('cancel',event=>{event.preventDefault();close();});dialog.addEventListener('click',event=>{const action=event.target.closest('[data-action]')?.dataset.action;if(action==='dialog.cancel')close();if(action==='dialog.confirm'){close();execute();}});dialog.addEventListener('keydown',event=>{if(event.key!=='Tab')return;const targets=[...dialog.querySelectorAll('button')];if(event.shiftKey && document.activeElement===targets[0]){event.preventDefault();targets.at(-1).focus();}else if(!event.shiftKey && document.activeElement===targets.at(-1)){event.preventDefault();targets[0].focus();}});dialog.showModal();dialog.querySelector('button').focus();}
function dispatch(type,payload={},actor=null,key){
 if(['demo.selectScenario','demo.restartScenario','demo.resetStorage'].includes(type))gateway.cancel();
 const identity=actor || (type.startsWith('ui.') || type.startsWith('demo.') || type==='payment.expireLock'?{actorRole:'demo',actorId:'demo_controller'}:actorFor(store.getState()));
 const result=store.dispatch({type,...identity,payload,...(key?{idempotencyKey:key}:{})});ui.error=result.ok?'':result.error.message;
 if(result.ok){ui.formErrors=[];const destinations={'form.submit':'#/market','market.approveOffer':'#/payment','pickup.confirm':'#/tracking','delivery.submitEvidence':'#/delivery','completion.request':'#/completion'};
  if(destinations[type])router.navigate(destinations[type]);else router.refresh();
  if(['payment.begin','payment.retry'].includes(type))gateway.begin(store.getState());
 }else {router.refresh();document.getElementById('action-error')?.focus();}
 announce(result.ok?'데모 상태가 변경되었습니다.':ui.error);return result;
}
function patchRequest(input){
 const path=input.dataset.field;
 if(input.type!=='checkbox' && input.tagName!=='SELECT'){
  const result=store.dispatch({type:'form.input',...actorFor(store.getState()),payload:{path,raw:input.value,badInput:input.type==='number' && !input.validity.valid}});
  if(!result.ok){ui.error=result.error.message;announce(ui.error);return;}
  ui.formErrors=(ui.formErrors || []).filter(e=>e.path!==path);syncRequestErrors();const error=ui.formErrors.find(e=>e.path===path);updateFieldError(input,error);
  const summary=document.getElementById('form-errors');if(summary){if(!ui.formErrors.length)summary.remove();else summary.querySelector('ul').replaceChildren(...ui.formErrors.map(e=>el('li',{},e.message)));}
  announce(error?error.message:'');mapController?.refresh();return;
 }
 const r=structuredClone(store.getState().order.request),parts=path.split('.'),value=input.type==='checkbox'?input.checked:input.value.trim();
 if(parts[0]==='transportModes'){r.transportModes=input.checked?[...new Set([...r.transportModes,parts[1]])]:r.transportModes.filter(m=>m!==parts[1]);if(input.checked)r.offerCapsWon[parts[1]]={minWon:8000,maxWon:11000,capWon:12000};else delete r.offerCapsWon[parts[1]];}
 else if(parts[0]==='handlingTags')r.handlingTags=input.checked?[...new Set([...r.handlingTags,parts[1]])]:r.handlingTags.filter(t=>t!==parts[1]);
 else if(path==='valueEvidencePreview')r.valueEvidencePreview=input.checked?'demo_value_01':null;
 else {let owner=r;for(const part of parts.slice(0,-1))owner=owner[part];owner[parts.at(-1)]=value;}
 if(path==='sizePreset' && value!=='custom')r.dimensionsCm=value==='small'?{width:20,height:15,depth:10}:{width:35,height:25,depth:20};

 const patch={};for(const k of new Set([parts[0],...(parts[0]==='transportModes'?['offerCapsWon']:[]),...(path==='sizePreset'?['dimensionsCm']:[])]))patch[k]=r[k];
 const result=store.dispatch({type:'form.patch',...actorFor(store.getState()),payload:{patch}});
 if(!result.ok){ui.error=result.error.message;announce(ui.error);}
 if(input.type==='checkbox' || input.tagName==='SELECT') {const id=input.id;render();document.getElementById(id)?.focus();}
}
function validateFormStep(step){ui.formErrors=validateRequest(store.getState().order.request,step,store.getState().mock.clockIso);syncRequestErrors();if(!ui.formErrors.length)return true;const raw=requestInputErrors(store.getState())[0];if(raw)router.navigate(`#/request/step/${inputStep(raw.path)}`);else render();const summary=document.getElementById('form-errors');summary?.focus();app.querySelector('[aria-invalid=true]')?.focus();announce('입력 오류를 확인해 주세요.');return false;}
function submitEvidence(kind){const form=app.querySelector(`[data-form="${kind}"]`),read=name=>form.elements.namedItem(name),text=name=>read(name).value.trim(),count=name=>Number(text(name));const payload={photoIds:read('photoIncluded').checked?[`demo_${kind}_01`]:[],contactRecord:{channel:'demo-message',attemptCount:count('attemptCount'),note:text('contactNote')}};if(kind==='pickup')Object.assign(payload,{quantity:count('quantity'),appearance:text('appearance')});else Object.assign(payload,{mode:text('mode'),reason:text('reason'),safePlaceConfirmed:read('safePlaceConfirmed').checked,placeDescription:text('placeDescription')});dispatch(kind==='pickup'?'pickup.recordEvidence':'delivery.submitEvidence',payload);}
document.addEventListener('input',event=>{if(event.target.matches('[data-scope=request]') && event.target.type!=='checkbox' && event.target.tagName!=='SELECT')patchRequest(event.target);});
document.addEventListener('change',event=>{if(event.target.matches('[data-scope=request]') && (event.target.type==='checkbox' || event.target.tagName==='SELECT'))patchRequest(event.target);store.flush();});
document.addEventListener('click',event=>{
 const target=event.target.closest('a[data-route],button[data-action]');if(!target)return;
 if(target.dataset.route){event.preventDefault();ui.error='';router.navigate(target.dataset.route);return;}
 const type=target.dataset.action,p=JSON.parse(target.dataset.payload || '{}');
 if(type.startsWith('dialog.'))return;
 if(type==='form.nextStep'){if(!validateFormStep(p.step))return;const result=dispatch(type,p);if(result.ok)router.navigate(p.step===3?'#/request/review':`#/request/step/${p.step+1}`);return;}
 if(type==='form.submit' && !validateFormStep(4))return;
 if(type==='form.photos'){const r=store.getState().order.request;const ids=p.clear?[]:[...new Set([...r.photoPreviews,`demo_item_0${Math.min(3,r.photoPreviews.length+1)}`])];dispatch('form.patch',{patch:{photoPreviews:ids}});store.flush();return;}
 if(type==='offer.submit'){const form=app.querySelector('[data-form=offer]'),value=name=>form.elements.namedItem(name).value;const payload={transportMode:value('transportMode'),amountWon:Number(value('amountWon')),pickupEtaMinutes:Number(value('pickupEtaMinutes')),deliveryEtaMinutes:Number(value('deliveryEtaMinutes'))};if(dispatch('market.createOffer',payload).ok)router.navigate('#/market');return;}
 if(type==='pickup.evidenceSubmit' || type==='delivery.evidenceSubmit'){submitEvidence(type.split('.')[0]);return;}
 if(type==='payment.recheck'){const a=store.getState().order.payment.attempts.at(-1);dispatch(type,paymentRefs(store.getState()),null,a.idempotencyKey);return;}
 if(['payment.releaseLock','payment.expireLock','pickup.reportMismatch','pickup.refuse','tracking.reportIssue','delivery.reportUnsafePlace','completion.reportProblem','completion.confirm'].includes(type)){confirmAction(type==='completion.confirm'?'배송 완료를 확인할까요?':'이 거래의 상태를 변경할까요?',type==='completion.confirm'?'요청자의 명시적 확인으로 Mock 정산이 한 번 생성됩니다. 실제 금전 이동은 없습니다.':'거래 진행 또는 자원 잠금이 변경됩니다. 문제 신고는 완료·정산이 아니라 보류입니다. 기존 증빙과 이력은 보존되며 데모 제어실에서 재개할 수 있습니다.',()=>dispatch(type,p),target);return;}
 if(type==='navigation.back'){router.back();return;}
 if(type==='storage.retry'){store.retryPersistence();render();return;}
 if(type==='storage.continue'){store.continueInMemory();render();return;}
 if(type.startsWith('market.') && ['market.loading','market.error','market.ready'].includes(type)){ui.marketLoadState=type.split('.')[1]==='ready'?'ready':type.split('.')[1];render();return;}
 if(type.startsWith('demo.')){const resume=type==='demo.resumeIssue';confirmAction(resume?'같은 거래를 재개할까요?':'전체 데모를 교체할까요?',resume?'주문·제안·금액·기존 증빙과 이력을 유지합니다. 문제 해결 조건을 합성으로 확인합니다. 새 증빙 검증과 요청자 확인은 별도로 필요합니다.':'현재 주문 입력·증빙·이력이 초기화됩니다. 보호된 저장값 삭제는 저장값 초기화에서만 수행합니다.',()=>{if(type==='demo.resetStorage'){gateway.cancel();const r=store.resetWithConsent(true);ui.error=r.ok?'':r.error.message;router.refresh();}else dispatch(type,{...p,...(resume?{acknowledged:true}:{confirmed:true})});},target);return;}
 dispatch(type,p);
});
document.addEventListener('submit',event=>event.preventDefault());
window.addEventListener('pagehide',()=>{store.flush();destroyMap();sdkLoader.destroy();});window.addEventListener('pageshow',event=>{if(event.persisted){sdkLoader=createKakaoSdkLoader();render();}});document.addEventListener('visibilitychange',()=>{if(document.hidden)store.flush();});window.addEventListener('storage',event=>{if(event.key===STORAGE_KEY){store.markExternalChange();render();}});
store.subscribe(result=>{if(result.persistenceOnly){document.getElementById('storage-banner')?.replaceWith(statusBanner(store.getPersistence()));if(store.getPersistence().message)announce(store.getPersistence().message);}});
router.start();
