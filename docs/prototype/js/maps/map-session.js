/** Provider-independent, memory-only location state. Never attach to domain storage. */
/** @typedef {'pickup'|'dropoff'} Endpoint */
/** @typedef {'idle'|'unconfigured'|'loading'|'ready'|'error'} MapPhase */
/** @typedef {'idle'|'loading'|'ready'|'empty'|'error'} SearchStatus */
/** @typedef {'inside'|'outside'|'unknown'} ServiceArea */
/** @typedef {{id:string,label:string,addressText:string,lat:number,lng:number,areaCode:'demo_hapjeong'|'demo_seongsu'|null,source:'search'|'map-click'}} LocationCandidate */
export const DEMO_SERVICE_AREAS=Object.freeze({
 demo_hapjeong:Object.freeze({center:Object.freeze({lat:37.5495,lng:126.9138}),radiusMeters:2500}),
 demo_seongsu:Object.freeze({center:Object.freeze({lat:37.5446,lng:127.0557}),radiusMeters:2500})
});
export const validPoint=point=>Boolean(point && Number.isFinite(point.lat) && Number.isFinite(point.lng) && Math.abs(point.lat)<=90 && Math.abs(point.lng)<=180);
const radians=value=>value*Math.PI/180;
function distance(a,b){
 const h=Math.sin(radians(b.lat-a.lat)/2)**2+Math.cos(radians(a.lat))*Math.cos(radians(b.lat))*Math.sin(radians(b.lng-a.lng)/2)**2;
 return 6371000*2*Math.asin(Math.sqrt(Math.min(1,Math.max(0,h))));
}
export function classifyServiceArea(point){
 if(!validPoint(point))return null;
 return Object.entries(DEMO_SERVICE_AREAS).map(([code,area])=>({code,distance:distance(point,area.center),radius:area.radiusMeters}))
  .filter(area=>area.distance<=area.radius).sort((a,b)=>a.distance-b.distance || a.code.localeCompare(b.code))[0]?.code ?? null;
}
const text=value=>typeof value==='string' && value.trim().length>0 && value.length<=160 && !/[\u0000-\u001f\u007f-\u009f]/u.test(value);
/** Strip all provider fields and classify independently of supplied areaCode. */
export function normalizeCandidate(candidate,classifier=classifyServiceArea){
 if(!validPoint(candidate) || !['id','label','addressText'].every(key=>text(candidate[key])) || !['search','map-click'].includes(candidate.source))return null;
 const area=classifier({lat:candidate.lat,lng:candidate.lng});
 return {id:candidate.id.trim(),label:candidate.label.trim(),addressText:candidate.addressText.trim(),lat:candidate.lat,lng:candidate.lng,areaCode:Object.hasOwn(DEMO_SERVICE_AREAS,area)?area:null,source:candidate.source};
}
const emptySearch=()=>({query:'',status:'idle',results:[],errorCode:null});
const stableError=(code,fallback)=>['MAP_UNCONFIGURED','SDK_TIMEOUT','SDK_LOAD_FAILED','SEARCH_EMPTY','SEARCH_FAILED','GEOCODE_EMPTY','GEOCODE_FAILED'].includes(code)?code:fallback;
export function createMapSession({classifyServiceArea:classifier=classifyServiceArea}={}){
 let generation=0,destroyed=false;
 const state={phase:'idle',activeEndpoint:'pickup',candidate:null,confirmed:{pickup:null,dropoff:null},search:emptySearch(),serviceArea:'unknown',errorCode:null};
 const invalidate=()=>{generation++;state.search=emptySearch();};
 const api={
  getState:()=>structuredClone(state),
  setActiveEndpoint(endpoint){
   if(destroyed || !['pickup','dropoff'].includes(endpoint))return false;
   if(state.activeEndpoint!==endpoint){invalidate();state.activeEndpoint=endpoint;state.candidate=null;state.serviceArea='unknown';}return true;
  },
  beginLoad(){if(!destroyed){invalidate();state.phase='loading';state.errorCode=null;}},
  markReady(){if(!destroyed){state.phase='ready';state.errorCode=null;}},
  fail(code){if(!destroyed){invalidate();state.errorCode=stableError(code,'SDK_LOAD_FAILED');state.phase=state.errorCode==='MAP_UNCONFIGURED'?'unconfigured':'error';}},
  retry(){api.beginLoad();},
  beginSearch(query){
   invalidate();if(!destroyed && text(query)){state.search.query=query.trim();state.search.status='loading';}return generation;
  },
  resolveSearch(token,candidates){
   if(destroyed || token!==generation || state.search.status!=='loading')return false;
   state.search.results=Array.isArray(candidates)?candidates.map(candidate=>normalizeCandidate(candidate,classifier)).filter(Boolean):[];
   state.search.status=state.search.results.length?'ready':'empty';return true;
  },
  rejectSearch(token,code){
   if(destroyed || token!==generation || state.search.status!=='loading')return false;
   state.search.status=code==='SEARCH_EMPTY'?'empty':'error';state.search.errorCode=stableError(code,'SEARCH_FAILED');return true;
  },
  propose(candidate){
   if(destroyed)return false;
   invalidate();state.candidate=normalizeCandidate(candidate,classifier);state.serviceArea=state.candidate?(state.candidate.areaCode?'inside':'outside'):'unknown';return Boolean(state.candidate);
  },
  confirmCandidate(){
   if(destroyed || state.serviceArea!=='inside' || !state.candidate)return null;
   state.confirmed[state.activeEndpoint]=structuredClone(state.candidate);
   return {endpoint:state.activeEndpoint,candidate:structuredClone(state.candidate)};
  },
  destroy(){destroyed=true;invalidate();state.candidate=null;state.serviceArea='unknown';state.errorCode=null;state.phase='idle';}
 };
 return api;
}
