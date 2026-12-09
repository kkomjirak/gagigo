import {routes} from './route-manifest.js';
import {validateRequest} from './schema.js';
import {activeOffer} from './policy.js';
import {requestInputErrors} from './request-input.js';
export function resolveRoute(hash,state) {
 const fallback=(to,message)=>({...routes.find(r=>r.canonical===to),hash:to,message});
 let path=hash || state.ui.lastRoute || '#/home';
 try {decodeURIComponent(path);}catch{return fallback('#/home','올바르지 않은 화면 주소입니다.');}
 if(path.endsWith('/'))path=path.slice(0,-1);
 if(path==='#/request/step/4')path='#/request/review';
 let route=routes.find(r=>r.canonical===path),offerId=null;
 if(!route && /^#\/offer\/demo_offer_[1-9][0-9]*$/.test(path)) {route=routes.find(r=>r.id==='offer-detail');offerId=path.slice(8);}
 if(!route)return fallback('#/home','찾을 수 없는 화면입니다.');
 const role=state.ui.activeRole,o=state.order,status=o.status;
 if(route.screen==='request') {
  if(role!=='requester')return fallback('#/market','요청 상세는 요청자 보기에서만 볼 수 있습니다.');
  if(status!=='DRAFT' && route.id!=='request-review')return fallback('#/request/review','제출된 요청은 읽기 전용입니다.');
  if(status==='DRAFT') {const requested=route.id==='request-review'?4:Number(route.id.at(-1));for(let step=1;step<requested;step++)if(requestInputErrors(state,step).length || validateRequest(o.request,step,state.mock.clockIso).length)return fallback(`#/request/step/${step}`,'이전 단계의 입력을 확인해 주세요.');}
 }
 if(route.id==='offer-new' && (role!=='carrier' || !['RECRUITING','OFFER_REVIEW'].includes(status) || state.offers.some(f=>f.carrierId===state.ui.activeCarrierId && activeOffer(f))))return fallback('#/market','현재는 새 제안을 만들 수 없습니다.');
 if(offerId){const f=state.offers.find(f=>f.id===offerId);if(!f || (role==='carrier' && f.carrierId!==state.ui.activeCarrierId))return fallback('#/market','볼 수 없는 제안입니다.');}
 if(route.id==='payment' && !['LOCKED','PAYMENT_PENDING','PAYMENT_FAILED'].includes(status))return fallback(status==='MATCHED'?'#/match':'#/home','결제 단계가 아닙니다.');
 if(route.id==='match' && ['DRAFT','RECRUITING','OFFER_REVIEW','LOCKED','PAYMENT_PENDING','PAYMENT_FAILED'].includes(status))return fallback('#/market','결제 성공 후 매칭됩니다.');
 if(route.id==='pickup' && !['MATCHED','PICKUP_EN_ROUTE','PICKUP_EVIDENCE','PICKUP_MISMATCH'].includes(status))return fallback('#/home','현재 배송 상태를 확인해 주세요.');
 if(route.id==='delivery' && !['DELIVERY_EVIDENCE','RECOVERY_REQUIRED','DELIVERY_ATTENTION'].includes(status))return fallback('#/home','도착 증빙 단계가 아닙니다.');
 if(route.id==='completion' && !['COMPLETION_PENDING','DELIVERY_ATTENTION','SETTLED'].includes(status))return fallback('#/home','완료 확인 단계가 아닙니다.');
 return {...route,hash:path,offerId,message:''};
}
export function createRouter({window:win,store,onRoute}) {
 const session=`gagigo-${Math.random().toString(36).slice(2)}`;
 let index=0,token='',current=null;const positions=new Map();
 const savePosition=()=>{if(current && win.document)positions.set(current.hash,{y:win.scrollY,focus:win.document.activeElement?.id});};
 const apply=(push=false,restore=false)=>{
  const route=resolveRoute(win.location.hash,store.getState());
  const old=win.history.state?.gagigo;
  if(push && current?.hash!==route.hash) {index++;win.history.pushState({gagigo:{session,index}},'',route.hash);}
  else if(win.location.hash!==route.hash || old?.session!==session)win.history.replaceState({gagigo:{session,index}},'',route.hash);
  else index=old.index;
  const nextToken=`${index}:${route.hash}:${store.getState().ui.activeRole}:${store.getState().ui.activeCarrierId}:${store.getState().order.status}:${store.getState().mock.nextSequence}`;
  if(!push && token===nextToken)return;
  token=nextToken;current=route;
  if(store.getState().ui.lastRoute!==route.hash)store.dispatch({type:'ui.navigate',actorRole:'demo',actorId:'demo_controller',payload:{route:route.hash}});
  onRoute(route,restore?positions.get(route.hash):null);
 };
 const pop=()=>apply(false,true);
 win.addEventListener('hashchange',pop);win.addEventListener('popstate',pop);
 return {start(){if(!win.location.hash)win.history.replaceState(null,'',store.getState().ui.lastRoute);apply();},navigate(hash){store.flush();savePosition();const route=resolveRoute(hash,store.getState());if(current?.hash===route.hash){onRoute(route,null);return;}win.history.pushState({gagigo:{session,index:++index}},'',route.hash);token='';apply();},refresh(){token='';apply();},back(){store.flush();savePosition();const entry=win.history.state?.gagigo;if(entry?.session===session && entry.index>0)win.history.back();else {win.history.replaceState({gagigo:{session,index:0}},'','#/home');index=0;token='';apply();}},destroy(){win.removeEventListener('hashchange',pop);win.removeEventListener('popstate',pop);},getCurrent:()=>current};
}
