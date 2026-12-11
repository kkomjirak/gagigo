/* Synthetic SDK fixture. No network, key, GPS or real address. */
(() => {
 const audit={listeners:0,markers:0,lines:0,mounts:0,bounds:0,searches:0};
 const hooks={audit,geocode:'OK',delay:0};window.__fakeKakao=hooks;
 class LatLng{constructor(lat,lng){this.lat=lat;this.lng=lng;}getLat(){return this.lat;}getLng(){return this.lng;}}
 // Opt-in linear projection exercises framing, not Kakao's real projection/tiles.
 class Map{
  constructor(container,options){this.container=container;this.center=options.center;this.overlays=new Set();audit.mounts++;const attribution=document.createElement('span');attribution.dataset.fakeAttribution='';attribution.textContent='FAKE Kakao attribution';if(window.__fakeKakaoProject){attribution.style.position='absolute';attribution.style.bottom='0';attribution.style.left='0';}container.append(attribution);hooks.map=this;}
  setCenter(center){this.center=center;this.render();}
  setBounds(bounds){audit.bounds++;this.points=bounds.points;this.render();}
  project(point){const {width,height}=this.container.getBoundingClientRect(),p=this.points;if(!p)return {x:width/2+(point.lng-this.center.lng)/0.0001,y:height/2-(point.lat-this.center.lat)/0.0001};const lng=p.map(v=>v.lng),lat=p.map(v=>v.lat);return {x:64+(point.lng-Math.min(...lng))/(Math.max(...lng)-Math.min(...lng)||1)*(width-128),y:64+(Math.max(...lat)-point.lat)/(Math.max(...lat)-Math.min(...lat)||1)*(height-128)};}
  render(){if(!window.__fakeKakaoProject)return;for(const overlay of this.overlays){const node=overlay.node,a=this.project(overlay.options.position||overlay.options.path[0]);node.style.position='absolute';node.style.left=a.x+'px';node.style.top=a.y+'px';if(overlay.kind==='markers'){node.style.width='44px';node.style.height='52px';node.style.transform='translate(-50%,-100%)';}else{const b=this.project(overlay.options.path[1]);node.textContent='';node.style.width=Math.hypot(b.x-a.x,b.y-a.y)+'px';node.style.height='4px';node.style.background='#5D14FE';node.style.transformOrigin='0 0';node.style.transform='rotate('+Math.atan2(b.y-a.y,b.x-a.x)+'rad)';}}}
 }
 class Overlay{constructor(options,kind){this.options=options;this.kind=kind;this.node=document.createElement(kind==='markers'?'img':'span');if(kind==='markers'){this.node.src=options.image.src;this.node.alt=options.title;}else{this.node.textContent='합성 연결선';this.node.dataset.fakeLine='';}this.setMap(options.map);}setMap(map){if(this.map){audit[this.kind]--;this.map.overlays.delete(this);this.node.remove();}this.map=map;if(map){audit[this.kind]++;map.overlays.add(this);map.container.append(this.node);map.render();}}}
 class Marker extends Overlay{constructor(options){super(options,'markers');}}
 class Polyline extends Overlay{constructor(options){super(options,'lines');}}
 const Status={OK:'OK',ZERO_RESULT:'ZERO_RESULT',ERROR:'ERROR'};
 class Places{keywordSearch(query,callback){audit.searches++;const delay=query.includes('느림')?350:query.includes('빠름')?10:hooks.delay;setTimeout(()=>{if(query.includes('없음'))return callback([],Status.ZERO_RESULT);if(query.includes('오류'))return callback([],Status.ERROR);const outside=query.includes('밖'),dropoff=query.includes('받는'),long=query.includes('긴');callback([{id:'synthetic-place',place_name:long?'DEMO 긴 장소 이름 '.repeat(8):`DEMO ${query}`,road_address_name:dropoff?'DEMO 받는 샘플길 20':'DEMO 보내는 샘플길 10',x:String(outside?126.9780:dropoff?127.0557:126.9138),y:String(outside?37.5665:dropoff?37.5446:37.5495)}],Status.OK);},delay);}}
 class Geocoder{coord2Address(lng,lat,callback){const status=hooks.geocode;setTimeout(()=>callback(status==='OK'?[{road_address:{address_name:'DEMO 지도 샘플길 30'}}]:[],status==='EMPTY'?Status.ZERO_RESULT:status==='ERROR'?Status.ERROR:Status.OK),hooks.delay);}}
 const event={addListener(map,type,callback){audit.listeners++;map.listener=()=>callback({latLng:new LatLng(37.5446,127.0557)});map.container.addEventListener(type,map.listener);},removeListener(map,type){audit.listeners--;map.container.removeEventListener(type,map.listener);}};
 window.kakao={maps:{load:callback=>callback(),Map,LatLng,Marker,Polyline,MarkerImage:class{constructor(src){this.src=src;}},Size:class{},Point:class{},LatLngBounds:class{constructor(){this.points=[];}extend(point){this.points.push(point);}},event,services:{Places,Geocoder,Status}}};
})();
