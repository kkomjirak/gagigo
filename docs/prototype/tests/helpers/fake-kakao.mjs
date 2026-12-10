export function loaderHarness(){
 const scripts=[],timers=new Map();let timerId=0;
 const document={createElement(){const handlers=new Map();return {src:'',async:false,addEventListener(type,fn){handlers.set(type,fn)},removeEventListener(type,fn){if(handlers.get(type)===fn)handlers.delete(type)},emit(type){handlers.get(type)?.()},remove(){this.removed=true},handlers};},head:{appendChild(script){scripts.push(script)}}};
 const globalScope={};
 return {document,globalScope,scripts,timers,setTimer(fn){timers.set(++timerId,fn);return timerId},clearTimer(id){timers.delete(id)},timeout(){for(const fn of [...timers.values()])fn()},install(){let ready;globalScope.kakao={maps:{load(fn){ready=fn}}};return ()=>ready?.()}};
}
export function fakeKakao(){
 const listeners=new Set(),markers=[],lines=[],maps=[],searches=[],geocodes=[];
 class LatLng{constructor(lat,lng){this.lat=lat;this.lng=lng}getLat(){return this.lat}getLng(){return this.lng}}
 class MapView{constructor(container,options){this.container=container;this.options=options;maps.push(this)}setCenter(point){this.center=point}setBounds(bounds){this.bounds=bounds}}
 class Marker{constructor(options){Object.assign(this,options);markers.push(this)}setMap(map){this.map=map}}
 class Polyline{constructor(options){Object.assign(this,options);lines.push(this)}setMap(map){this.map=map}}
 class LatLngBounds{points=[];extend(point){this.points.push(point)}}
 class MarkerImage{constructor(src,size,options){Object.assign(this,{src,size,options})}}
 class Size{constructor(width,height){Object.assign(this,{width,height})}}
 class Point{constructor(x,y){Object.assign(this,{x,y})}}
 class Places{keywordSearch(query,callback){searches.push({query,callback})}}
 class Geocoder{coord2Address(lng,lat,callback){geocodes.push({lng,lat,callback})}}
 const event={addListener(target,type,callback){listeners.add({target,type,callback})},removeListener(target,type,callback){for(const listener of listeners)if(listener.target===target && listener.type===type && listener.callback===callback)listeners.delete(listener)}};
 return {namespace:{LatLng,Map:MapView,Marker,Polyline,LatLngBounds,MarkerImage,Size,Point,event,services:{Places,Geocoder,Status:{OK:'OK',ZERO_RESULT:'ZERO_RESULT',ERROR:'ERROR'}}},listeners,markers,lines,maps,searches,geocodes,click(point){for(const {callback} of listeners)callback({latLng:new LatLng(point.lat,point.lng)})}};
}
