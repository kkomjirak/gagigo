import test from 'node:test';import assert from 'node:assert/strict';
import {createKakaoMapAdapter} from '../js/maps/kakao-adapter.js';
import {DEMO_SERVICE_AREAS} from '../js/maps/map-session.js';
import {fakeKakao} from './helpers/fake-kakao.mjs';
const pickup=DEMO_SERVICE_AREAS.demo_hapjeong.center,dropoff=DEMO_SERVICE_AREAS.demo_seongsu.center;
async function mounted(){const fake=fakeKakao();let loads=0;const adapter=createKakaoMapAdapter({loader:{load:async()=>{loads++;return fake.namespace}},key:'synthetic-public-test-key'});const clicks=[];await adapter.loadMap({container:{},center:pickup,level:5,onMapClick:point=>clicks.push(point)});return {fake,adapter,clicks,loads:()=>loads}}
test('map mounting is lazy/idempotent and click callback emits only point',async()=>{
 const {fake,adapter,clicks,loads}=await mounted();await adapter.loadMap({container:{},center:dropoff,level:5});
 assert.equal(loads(),1);assert.equal(fake.maps.length,1);assert.equal(fake.listeners.size,1);fake.click(dropoff);assert.deepEqual(clicks,[dropoff]);adapter.setCenter(dropoff);assert.equal(fake.maps[0].center.getLat(),dropoff.lat);adapter.destroy();
});
test('search and reverse geocode normalize provider DTO and strip raw fields',async()=>{
 const {fake,adapter}=await mounted();const pending=adapter.searchPlaces('DEMO 합성 검색');
 fake.searches[0].callback([{id:'demo_place',place_name:' DEMO 장소 ',road_address_name:'DEMO 도로 주소',address_name:'DEMO 주소',x:String(pickup.lng),y:String(pickup.lat),providerPrivate:'no'}, {id:'invalid',x:'not-number',y:'0'}],'OK');
 const results=await pending;assert.deepEqual(results,[{id:'demo_place',label:'DEMO 장소',addressText:'DEMO 도로 주소',...pickup,areaCode:'demo_hapjeong',source:'search'}]);
 const reverse=adapter.reverseGeocode(dropoff);assert.equal(fake.geocodes[0].lng,dropoff.lng);assert.equal(fake.geocodes[0].lat,dropoff.lat);
 fake.geocodes[0].callback([{road_address:{address_name:'DEMO 받는 곳'},address:{address_name:'DEMO 구 주소'},providerPrivate:'no'}],'OK');
 const candidate=await reverse;assert.equal(candidate.source,'map-click');assert.equal(candidate.addressText,'DEMO 받는 곳');assert.equal(candidate.areaCode,'demo_seongsu');assert.equal(candidate.lat,dropoff.lat);assert.equal(candidate.providerPrivate,undefined);adapter.destroy();
});
for(const [kind,status,code] of [['search','ZERO_RESULT','SEARCH_EMPTY'],['search','ERROR','SEARCH_FAILED'],['geocode','ZERO_RESULT','GEOCODE_EMPTY'],['geocode','ERROR','GEOCODE_FAILED']])test(kind+' status maps to '+code,async()=>{
 const {fake,adapter}=await mounted();const pending=kind==='search'?adapter.searchPlaces('DEMO'):adapter.reverseGeocode(pickup);
 (kind==='search'?fake.searches:fake.geocodes)[0].callback([],status);await assert.rejects(pending,{message:code});adapter.destroy();
});
test('invalid/empty OK response, invalid input and sync provider exceptions stay safe',async()=>{
 const {fake,adapter}=await mounted();const empty=adapter.searchPlaces('DEMO');fake.searches[0].callback([],'OK');await assert.rejects(empty,{message:'SEARCH_EMPTY'});
 const reverse=adapter.reverseGeocode(pickup);fake.geocodes[0].callback([{}],'OK');await assert.rejects(reverse,{message:'GEOCODE_EMPTY'});
 await assert.rejects(adapter.searchPlaces(''),{message:'SEARCH_FAILED'});await assert.rejects(adapter.reverseGeocode({lat:NaN,lng:0}),{message:'GEOCODE_FAILED'});
 fake.namespace.services.Places.prototype.keywordSearch=()=>{throw Error('private-provider-details')};await assert.rejects(adapter.searchPlaces('DEMO'),{message:'SEARCH_FAILED'});adapter.destroy();
});
test('local approved SVG markers, demo polyline, bounds and repeated cleanup',async()=>{
 for(let cycle=0;cycle<2;cycle++){
  const {fake,adapter}=await mounted();adapter.setMarkers({pickup,dropoff,candidate:pickup});
  assert.equal(fake.markers.filter(marker=>marker.map).length,3);
  for(const marker of fake.markers)assert.ok(marker.image.src.startsWith('./assets/map-marker-') && marker.image.src.endsWith('.svg'));
  assert.deepEqual(fake.markers.map(marker=>marker.title),['보내는 곳','받는 곳','선택 후보']);
  adapter.setMarkers({pickup,dropoff,candidate:null});assert.equal(fake.markers.filter(marker=>marker.map).length,2);
  adapter.drawRoute({pickup,dropoff});assert.equal(fake.lines.filter(line=>line.map).length,1);assert.equal(fake.lines.at(-1).path.length,2);
  adapter.drawRoute({pickup,dropoff});assert.equal(fake.lines.filter(line=>line.map).length,1);adapter.fitRoute();assert.equal(fake.maps[0].bounds.points.length,2);
  adapter.drawRoute({pickup,dropoff:null});assert.equal(fake.lines.filter(line=>line.map).length,0);
  adapter.destroy();adapter.destroy();assert.equal(fake.listeners.size,0);assert.equal(fake.markers.filter(marker=>marker.map).length,0);assert.equal(fake.lines.filter(line=>line.map).length,0);
 }
});
test('destroy settles pending operations and ignores late callbacks',async()=>{
 const {fake,adapter}=await mounted();const search=adapter.searchPlaces('DEMO pending'),reverse=adapter.reverseGeocode(pickup);
 adapter.destroy();await assert.rejects(search,{message:'MAP_DESTROYED'});await assert.rejects(reverse,{message:'MAP_DESTROYED'});
 fake.searches[0].callback([],'ERROR');fake.geocodes[0].callback([],'ERROR');fake.click(pickup);
 await assert.rejects(adapter.loadMap({}),{message:'MAP_DESTROYED'});await assert.rejects(adapter.searchPlaces('DEMO'),{message:'MAP_DESTROYED'});
});
test('destroy during SDK loading never creates a map; load failure is retryable',async()=>{
 let resolve;const fake=fakeKakao(),adapter=createKakaoMapAdapter({loader:{load:()=>new Promise(done=>{resolve=done})},key:'synthetic-public-test-key'});
 const pending=adapter.loadMap({container:{},center:pickup});adapter.destroy();await assert.rejects(pending,{message:'MAP_DESTROYED'});resolve(fake.namespace);await Promise.resolve();assert.equal(fake.maps.length,0);
 let attempts=0;const retry=createKakaoMapAdapter({loader:{load:async()=>{if(++attempts===1)throw Error('SDK_TIMEOUT');return fake.namespace}},key:'synthetic-public-test-key'});
 await assert.rejects(retry.loadMap({container:{},center:pickup}),{message:'SDK_TIMEOUT'});await retry.loadMap({container:{},center:pickup});assert.equal(fake.maps.length,1);retry.destroy();
});
