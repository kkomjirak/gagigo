/**
 * Provider-neutral adapter contract. All DTOs stay in memory.
 * @typedef {import('./map-session.js').LocationCandidate} LocationCandidate
 * @typedef {{lat:number,lng:number}} Point
 * @typedef {{
 * loadMap:(options:{container:HTMLElement,center:Point,level:number,onMapClick:(point:Point)=>void})=>Promise<void>,
 * setCenter:(point:Point)=>void,
 * searchPlaces:(query:string)=>Promise<LocationCandidate[]>,
 * reverseGeocode:(point:Point)=>Promise<LocationCandidate|null>,
 * setMarkers:(points:{pickup:Point|null,dropoff:Point|null,candidate:Point|null})=>void,
 * drawRoute:(points:{pickup:Point|null,dropoff:Point|null})=>void,
 * fitRoute:()=>void,destroy:()=>void
 * }} MapAdapter
 */
export function readMapRuntimeConfig(globalScope=globalThis){
 const fallback=()=>({kakaoMapJavaScriptKey:null});
 try{
  const config=globalScope.__GAGIGO_RUNTIME_CONFIG__;
  if(!config || Object.getPrototypeOf(config)!==Object.prototype || Reflect.ownKeys(config).length!==1 || !Object.hasOwn(config,'kakaoMapJavaScriptKey'))return fallback();
  const descriptor=Object.getOwnPropertyDescriptor(config,'kakaoMapJavaScriptKey');
  if(!descriptor || !Object.hasOwn(descriptor,'value'))return fallback();
  const key=descriptor.value;
  if(key===null || typeof key==='string' && key.length>=8 && key.length<=200 && key===key.trim() && !/[\u0000-\u001f\u007f-\u009f]/u.test(key))return {kakaoMapJavaScriptKey:key};
 }catch{ /* Untrusted configuration must never expose the rejected value. */ }
 return fallback();
}
/** @returns {MapAdapter} */
export function createInertMapAdapter(){
 const unavailable=()=>Promise.reject(new Error('MAP_UNCONFIGURED'));
 const noop=()=>{};
 return {loadMap:unavailable,searchPlaces:unavailable,reverseGeocode:unavailable,setCenter:noop,setMarkers:noop,drawRoute:noop,fitRoute:noop,destroy:noop};
}
