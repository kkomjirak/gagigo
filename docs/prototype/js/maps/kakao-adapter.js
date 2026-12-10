import {normalizeCandidate,validPoint} from './map-session.js';
const mapError=code=>Object.assign(new Error(code),{code});
const safeLoadCode=error=>['SDK_TIMEOUT','SDK_LOAD_FAILED','MAP_UNCONFIGURED','SDK_DESTROYED'].includes(error?.code ?? error?.message)?(error.code ?? error.message):'SDK_LOAD_FAILED';
/** @returns {import('./provider-adapter.js').MapAdapter} */
export function createKakaoMapAdapter({loader,key}){
 let maps=null,map=null,places=null,geocoder=null,loadPromise=null,destroyed=false,clickListener=null,route=null,routePoints=null;
 let markers=[];
 const pending=new Set();
 const point=value=>new maps.LatLng(value.lat,value.lng);
 function operation(start){
  return new Promise((resolve,reject)=>{
   if(destroyed){reject(mapError('MAP_DESTROYED'));return;}
   const entry={reject:code=>{pending.delete(entry);reject(mapError(code));}};
   pending.add(entry);
   const finish=(code,value)=>{
    if(!pending.delete(entry))return;
    if(code)reject(mapError(code));else resolve(value);
   };
   start(finish);
  });
 }
 const api={
  loadMap(options){
   if(destroyed)return Promise.reject(mapError('MAP_DESTROYED'));
   if(loadPromise)return loadPromise;
   if(!options?.container || !validPoint(options.center))return Promise.reject(mapError('SDK_LOAD_FAILED'));
   loadPromise=operation(finish=>{
    let loading;
    try{loading=loader.load(key);}catch(error){finish(safeLoadCode(error));return;}
    Promise.resolve(loading).then(namespace=>{
     if(destroyed)return;
     try{
      maps=namespace;map=new maps.Map(options.container,{center:point(options.center),level:Number.isFinite(options.level)?options.level:5});
      places=new maps.services.Places();geocoder=new maps.services.Geocoder();
      clickListener=event=>{
       if(destroyed || typeof options.onMapClick!=='function')return;
       const location={lat:event.latLng.getLat(),lng:event.latLng.getLng()};
       if(validPoint(location))options.onMapClick(location);
      };
      maps.event.addListener(map,'click',clickListener);finish(null);
     }catch{
      if(map && clickListener)maps?.event?.removeListener(map,'click',clickListener);
      map=null;maps=null;places=null;geocoder=null;clickListener=null;finish('SDK_LOAD_FAILED');
     }
    },error=>finish(safeLoadCode(error)));
   });
   const current=loadPromise;
   current.catch(()=>{if(loadPromise===current)loadPromise=null;});
   return current;
  },
  setCenter(location){if(!destroyed && map && validPoint(location))map.setCenter(point(location));},
  searchPlaces(query){
   return operation(finish=>{
    if(!places || typeof query!=='string' || !query.trim() || query.length>160 || /[\u0000-\u001f\u007f-\u009f]/u.test(query)){finish('SEARCH_FAILED');return;}
    try{places.keywordSearch(query.trim(),(rows,status)=>{
     if(destroyed)return;
     if(status!==maps.services.Status.OK){finish(status===maps.services.Status.ZERO_RESULT?'SEARCH_EMPTY':'SEARCH_FAILED');return;}
     const results=Array.isArray(rows)?rows.map(row=>normalizeCandidate({id:typeof row?.id==='string'?row.id:'',label:row?.place_name,addressText:row?.road_address_name || row?.address_name,lat:coordinate(row?.y),lng:coordinate(row?.x),source:'search'})).filter(Boolean):[];
     finish(results.length?null:'SEARCH_EMPTY',results);
    });}catch{finish('SEARCH_FAILED');}
   });
  },
  reverseGeocode(location){
   return operation(finish=>{
    if(!geocoder || !validPoint(location)){finish('GEOCODE_FAILED');return;}
    // Copy the input so callers cannot change the callback's proposed point.
    const chosen={lat:location.lat,lng:location.lng};
    try{geocoder.coord2Address(chosen.lng,chosen.lat,(rows,status)=>{
     if(destroyed)return;
     if(status!==maps.services.Status.OK){finish(status===maps.services.Status.ZERO_RESULT?'GEOCODE_EMPTY':'GEOCODE_FAILED');return;}
     const address=Array.isArray(rows)?rows[0]?.road_address?.address_name || rows[0]?.address?.address_name:null;
     const candidate=normalizeCandidate({id:'map-point',label:address,addressText:address,...chosen,source:'map-click'});
     finish(candidate?null:'GEOCODE_EMPTY',candidate);
    });}catch{finish('GEOCODE_FAILED');}
   });
  },
  setMarkers(locations){
   if(destroyed || !map)return;
   for(const marker of markers)marker.setMap(null);markers=[];
   for(const [name,title,asset] of [['pickup','보내는 곳','pickup'],['dropoff','받는 곳','dropoff'],['candidate','선택 후보','midpoint']]){
    if(!validPoint(locations?.[name]))continue;
    const image=new maps.MarkerImage('./assets/map-marker-'+asset+'.svg',new maps.Size(44,52),{offset:new maps.Point(22,52)});
    markers.push(new maps.Marker({map,position:point(locations[name]),image,title}));
   }
  },
  drawRoute(locations){
   if(destroyed || !map)return;
   if(route)route.setMap(null);route=null;routePoints=null;
   if(!validPoint(locations?.pickup) || !validPoint(locations?.dropoff))return;
   // Straight demo connector, never a route/distance/ETA service.
   routePoints=[point(locations.pickup),point(locations.dropoff)];
   route=new maps.Polyline({map,path:routePoints,strokeWeight:4,strokeColor:'#5D14FE',strokeOpacity:0.8,strokeStyle:'shortdash'});
  },
  fitRoute(){
   if(destroyed || !map || !routePoints)return;
   const bounds=new maps.LatLngBounds();for(const location of routePoints)bounds.extend(location);map.setBounds(bounds);
  },
  destroy(){
   if(destroyed)return;destroyed=true;
   for(const entry of [...pending])entry.reject('MAP_DESTROYED');
   if(map && clickListener)maps.event.removeListener(map,'click',clickListener);
   for(const marker of markers)marker.setMap(null);
   if(route)route.setMap(null);
   markers=[];route=null;routePoints=null;clickListener=null;map=null;maps=null;places=null;geocoder=null;loadPromise=null;
   // The SDK loader has a separate owner; do not delete a shared global SDK.
  }
 };
 return api;
}
function coordinate(value){return typeof value==='number'?value:typeof value==='string' && value.trim()!==''?Number(value):NaN;}
