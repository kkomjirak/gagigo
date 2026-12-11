import {DEMO_SERVICE_AREAS} from './map-session.js';
const fallback=Object.freeze({pickup:'DEMO 보내는 곳 · 합성 경로 안내',dropoff:'DEMO 받는 곳 · 합성 경로 안내'});
const readable=value=>typeof value==='string' && value.trim().length>1 && value.length<=160 && !/[\u0000-\u001f\u007f-\u009f]/u.test(value);
/** Read-only display values: no provider DTO, coordinates, or request mutation. */
export function routeEndpoints(request={}){
 const pickup=readable(request.pickupAddress)?request.pickupAddress.trim():fallback.pickup;
 const dropoff=readable(request.deliveryAddress)?request.deliveryAddress.trim():fallback.dropoff;
 return {pickup,dropoff,synthetic:pickup===fallback.pickup || dropoff===fallback.dropoff};
}
/** One overview mount owns one adapter and never loads it before the explicit action. */
export function mountMapOverviewController({root,adapter,announce=()=>{}}){
 let destroyed=false,loading=false;
 const action=root.querySelector?.('[data-map-overview-action]');
 const status=root.querySelector?.('[data-map-overview-status]');
 const diagram=root.querySelector?.('[data-map-overview-fallback]');
 const setPhase=(phase,message='')=>{
  root.dataset.phase=phase;root.setAttribute?.('aria-busy',String(phase==='loading'));
  if(status)status.textContent=message;
  if(diagram)diagram.hidden=phase==='ready';
  if(action){
   // Keep keyboard focus on a readable status while its trigger is disabled.
   if(phase==='loading' && action.ownerDocument?.activeElement===action)status?.focus();
   action.disabled=phase==='loading' || phase==='ready';
   action.textContent=phase==='loading'?'지도 준비 중':phase==='ready'?'지도 표시 완료':phase==='idle'?'지도 보기':'지도 다시 시도';
   if(['error','unconfigured'].includes(phase) && status && action.ownerDocument?.activeElement===status)action.focus();
  }
 };
 async function load(){
  if(destroyed || loading || root.dataset.phase==='ready')return;
  loading=true;setPhase('loading','지도를 준비하고 있습니다.');
  try{
   const center=DEMO_SERVICE_AREAS.demo_hapjeong.center;
   await adapter.loadMap({container:root.querySelector('[data-map-canvas]'),center,level:5,onMapClick:()=>{}});
   if(destroyed)return;
   const pickup={...DEMO_SERVICE_AREAS.demo_hapjeong.center},dropoff={...DEMO_SERVICE_AREAS.demo_seongsu.center};
   adapter.setMarkers({pickup,dropoff,candidate:null});adapter.drawRoute({pickup,dropoff});adapter.fitRoute();
   setPhase('ready','지도에는 출발지와 도착지만 표시됩니다. 실제 길찾기가 아닙니다.');announce('읽기 전용 지도가 준비되었습니다.');
  }catch(error){
   if(destroyed)return;
   const unconfigured=error?.message==='MAP_UNCONFIGURED';setPhase(unconfigured?'unconfigured':'error',unconfigured?'지도를 연결하지 않아도 아래의 합성 경로 안내를 볼 수 있습니다.':'지도를 불러오지 못했습니다. 아래의 합성 경로 안내를 유지합니다.');announce('지도 연결을 사용할 수 없습니다. 합성 경로 안내를 유지합니다.');
  }finally{loading=false;}
 }
 const click=event=>{if(event.target.closest?.('[data-map-overview-action]')){event.preventDefault();event.stopPropagation();void load();}};
 root.addEventListener?.('click',click);setPhase('idle','지도 보기를 누르면 지도 제공자를 불러옵니다.');
 return {destroy(){if(destroyed)return;destroyed=true;root.removeEventListener?.('click',click);adapter.destroy();}};
}
