import {updateMapPicker} from '../components/map-location-picker.js';
import {DEMO_SERVICE_AREAS} from './map-session.js';
/** One DOM mount owns one adapter. No domain writes outside onConfirm. */
export function mountMapController({root,session,adapter,onConfirm,announce=()=>{},getRequest}){
 let destroyed=false,phase='idle',searchOpen=false,message='',operation=0;
 const query=selector=>root.querySelector(selector),request=()=>getRequest();
 const focus=selector=>{const node=query(selector);node?.focus();node?.scrollIntoView({block:'center',behavior:'instant'});};
 function points(){const state=session.getState(),r=request();return {pickup:state.confirmed.pickup?.addressText===r.pickupAddress && state.confirmed.pickup?.areaCode===r.pickupArea?state.confirmed.pickup:null,dropoff:state.confirmed.dropoff?.addressText===r.deliveryAddress && state.confirmed.dropoff?.areaCode===r.deliveryArea?state.confirmed.dropoff:null,candidate:state.candidate};}
 function paint(){if(destroyed)return;const state=session.getState(),locations=points();updateMapPicker(root,{...state,confirmed:{pickup:locations.pickup,dropoff:locations.dropoff}},request(),{phase,searchOpen,message});if(phase==='ready'){adapter.setMarkers(locations);adapter.drawRoute(locations);}}
 function invalidate(){operation++;message='';}
 async function load(){
  if(destroyed || phase==='loading' || phase==='ready')return;
  invalidate();phase='loading';session.beginLoad();paint();
  try{await adapter.loadMap({container:query('[data-map-canvas]'),center:DEMO_SERVICE_AREAS.demo_hapjeong.center,level:5,onMapClick:reverse});if(destroyed)return;phase='ready';session.markReady();paint();announce('지도가 준비되었습니다. 주소 검색 또는 지도에서 후보를 선택해 주세요.');}
  catch(error){if(destroyed)return;session.fail(error?.code ?? error?.message);phase=session.getState().phase;paint();announce('지도 연결을 사용할 수 없습니다. 주소를 직접 입력할 수 있습니다.');}
 }
 async function submit(){
  if(phase!=='ready')return;invalidate();const token=operation,input=query('#map-query');session.propose(null);const generation=session.beginSearch(input.value);paint();
  if(session.getState().search.status!=='loading'){message='검색어를 입력해 주세요.';paint();focus('#map-query');return;}
  try{const rows=await adapter.searchPlaces(input.value);if(destroyed || token!==operation)return;if(session.resolveSearch(generation,rows)){paint();announce(`검색 결과 ${session.getState().search.results.length}개`);}}
  catch(error){if(destroyed || token!==operation)return;session.rejectSearch(generation,error?.code);paint();announce('검색 결과를 확인하고 다시 시도해 주세요.');}
 }
 async function reverse(point){
  if(destroyed || phase!=='ready')return;invalidate();const token=operation;session.propose(null);message='선택한 지점의 주소 확인 중';paint();
  try{const candidate=await adapter.reverseGeocode(point);if(destroyed || token!==operation)return;message='';session.propose(candidate);searchOpen=false;paint();announce('위치 후보를 확인해 주세요.');}
  catch{if(destroyed || token!==operation)return;message='주소를 확인하지 못했습니다. 다른 지점을 선택하거나 주소를 검색·직접 입력해 주세요.';paint();announce(message);}
 }
 function switchEndpoint(endpoint){if(session.getState().activeEndpoint===endpoint)return;invalidate();session.setActiveEndpoint(endpoint);query('#map-query').value='';paint();focus(`[data-map-endpoint=${endpoint}]`);}
 function click(event){
  const target=event.target.closest('[data-map-action],[data-map-endpoint],[data-map-result]');if(!target || !root.contains(target))return;event.preventDefault();event.stopPropagation();
  if(target.disabled)return;
  if(target.dataset.mapEndpoint){switchEndpoint(target.dataset.mapEndpoint);return;}
  if(target.hasAttribute('data-map-result')){const result=session.getState().search.results[Number(target.dataset.mapResult)];invalidate();if(session.propose(result)){adapter.setCenter(result);searchOpen=false;paint();focus(session.getState().serviceArea==='inside'?'[data-map-confirm]':'[data-map-action=search]');}return;}
  switch(target.dataset.mapAction){
   case 'load':case 'retry':void load();break;
   case 'search':searchOpen=true;paint();focus('#map-query');break;
   case 'cancel':invalidate();session.propose(null);searchOpen=false;query('#map-query').value='';paint();focus('[data-map-action=search]');break;
   case 'submit':void submit();break;
   case 'overview':adapter.fitRoute();announce('확인된 두 위치를 표시합니다. 실제 길찾기가 아닙니다.');break;
   case 'confirm':{const state=session.getState();if(phase!=='ready' || state.serviceArea!=='inside' || !state.candidate)return;const ok=onConfirm(state.activeEndpoint,state.candidate);if(ok!==false){session.confirmCandidate();message='';paint();announce('선택한 위치를 주소에 반영했습니다.');focus('[data-map-confirm]');}break;}
  }
 }
 function keydown(event){
  const tab=event.target.closest('[data-map-endpoint]');
  if(tab && ['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();switchEndpoint(event.key==='Home'?'pickup':event.key==='End'?'dropoff':tab.dataset.mapEndpoint==='pickup'?'dropoff':'pickup');}
  if(event.target.id==='map-query' && event.key==='Enter' && !event.isComposing){event.preventDefault();void submit();}
  if(event.key==='Escape' && searchOpen){event.preventDefault();invalidate();session.propose(null);searchOpen=false;paint();focus('[data-map-action=search]');}
 }
 function input(event){if(event.target.id==='map-query'){invalidate();session.propose(null);paint();}}
 root.addEventListener('click',click);root.addEventListener('keydown',keydown);root.addEventListener('input',input);paint();
 return {refresh:paint,destroy(){if(destroyed)return;destroyed=true;operation++;root.removeEventListener('click',click);root.removeEventListener('keydown',keydown);root.removeEventListener('input',input);adapter.destroy();}};
}
