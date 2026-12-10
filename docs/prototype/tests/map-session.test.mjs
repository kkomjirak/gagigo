import test from 'node:test';
import assert from 'node:assert/strict';
import {createMapSession,classifyServiceArea,DEMO_SERVICE_AREAS,normalizeCandidate} from '../js/maps/map-session.js';
import {readMapRuntimeConfig,createInertMapAdapter} from '../js/maps/provider-adapter.js';
const point=(area='demo_hapjeong',extra={})=>({id:'demo-place',label:'DEMO 후보',addressText:'DEMO 합성 주소',...DEMO_SERVICE_AREAS[area].center,areaCode:area,source:'search',...extra});

test('runtime config accepts only sole plain key and rejects malformed values without echo',()=>{
 for(const key of [null,'synthetic-public-test-key','a'.repeat(200)])assert.deepEqual(readMapRuntimeConfig({__GAGIGO_RUNTIME_CONFIG__:{kakaoMapJavaScriptKey:key}}),{kakaoMapJavaScriptKey:key});
 for(const value of [undefined,null,[],new Date(),{}, {kakaoMapJavaScriptKey:'short'},{kakaoMapJavaScriptKey:' secret-key '},{kakaoMapJavaScriptKey:'secret\nkey'},{kakaoMapJavaScriptKey:'a'.repeat(201)},{kakaoMapJavaScriptKey:null,other:true},Object.create({kakaoMapJavaScriptKey:null})])assert.deepEqual(readMapRuntimeConfig({__GAGIGO_RUNTIME_CONFIG__:value}),{kakaoMapJavaScriptKey:null});
 assert.deepEqual(readMapRuntimeConfig({get __GAGIGO_RUNTIME_CONFIG__(){throw Error('private')}}),{kakaoMapJavaScriptKey:null});
});
test('synthetic classification is finite, bounded and uses locked demo circles',()=>{
 for(const [code,{center}] of Object.entries(DEMO_SERVICE_AREAS))assert.equal(classifyServiceArea(center),code);
 for(const value of [null,{}, {lat:Infinity,lng:0},{lat:91,lng:0},{lat:0,lng:181},{lat:37.5665,lng:126.9780}])assert.equal(classifyServiceArea(value),null);
});
test('normalization strips provider data and validates all candidate fields',()=>{
 const normalized=normalizeCandidate(point('demo_hapjeong',{label:' DEMO 후보 ',raw:{secret:true},areaCode:'demo_seongsu'}));
 assert.equal(normalized.label,'DEMO 후보');assert.equal(normalized.areaCode,'demo_hapjeong');assert.equal(normalized.raw,undefined);
 for(const extra of [{lat:NaN},{lng:181},{label:''},{addressText:'x'.repeat(161)},{addressText:'bad\nvalue'},{source:'provider'},{id:null}])assert.equal(normalizeCandidate(point('demo_hapjeong',extra)),null);
});
test('explicit confirmation, endpoint switching and detached snapshots',()=>{
 const session=createMapSession();assert.equal(session.getState().serviceArea,'unknown');
 session.beginLoad();assert.equal(session.getState().phase,'loading');session.markReady();
 session.propose(point());assert.equal(session.getState().serviceArea,'inside');assert.equal(session.getState().confirmed.pickup,null);
 const confirmed=session.confirmCandidate();assert.equal(confirmed.endpoint,'pickup');confirmed.candidate.label='mutated';
 session.setActiveEndpoint('dropoff');assert.equal(session.getState().candidate,null);
 session.propose(point('demo_seongsu'));session.confirmCandidate();
 const state=session.getState();assert.equal(state.confirmed.pickup.label,'DEMO 후보');assert.equal(state.confirmed.dropoff.areaCode,'demo_seongsu');
 state.confirmed.pickup.label='mutated';assert.equal(session.getState().confirmed.pickup.label,'DEMO 후보');
 assert.equal(session.setActiveEndpoint('invalid'),false);
 session.fail('SDK_TIMEOUT');assert.equal(session.getState().phase,'error');session.retry();assert.equal(session.getState().phase,'loading');assert.ok(session.getState().confirmed.pickup);
});
test('outside/invalid candidates cannot confirm and remain correctable',()=>{
 const session=createMapSession();session.propose(point('demo_hapjeong',{lat:37.5665,lng:126.9780,areaCode:null}));
 assert.equal(session.getState().serviceArea,'outside');assert.ok(session.getState().candidate);assert.equal(session.confirmCandidate(),null);
 assert.equal(session.propose(null),false);assert.equal(session.getState().candidate,null);assert.equal(session.getState().serviceArea,'unknown');
});
test('search generations guard newer searches, endpoint changes, proposal, failures and teardown',()=>{
 const s=createMapSession();const first=s.beginSearch('DEMO old');const second=s.beginSearch('DEMO latest');
 assert.equal(s.resolveSearch(first,[point()]),false);assert.equal(s.rejectSearch(first,'SEARCH_FAILED'),false);
 assert.equal(s.resolveSearch(second,[point()]),true);assert.equal(s.getState().search.status,'ready');
 const third=s.beginSearch('DEMO empty');s.resolveSearch(third,[]);assert.equal(s.getState().search.status,'empty');
 const fourth=s.beginSearch('DEMO error');s.rejectSearch(fourth,'SEARCH_FAILED');assert.equal(s.getState().search.status,'error');
 const endpoint=s.beginSearch('DEMO switched');s.setActiveEndpoint('dropoff');assert.equal(s.resolveSearch(endpoint,[point()]),false);
 const proposal=s.beginSearch('DEMO proposed');s.propose(point());assert.equal(s.resolveSearch(proposal,[point('demo_seongsu')]),false);
 s.confirmCandidate();const pending=s.beginSearch('DEMO destroyed');s.destroy();assert.equal(s.resolveSearch(pending,[point()]),false);
 assert.equal(s.getState().search.query,'');assert.equal(s.getState().candidate,null);assert.ok(s.getState().confirmed.dropoff);
});
test('inert adapter exposes complete async/sync contract without touching a provider',async()=>{
 const adapter=createInertMapAdapter();await assert.rejects(adapter.loadMap({}),{message:'MAP_UNCONFIGURED'});
 await assert.rejects(adapter.searchPlaces('DEMO'),{message:'MAP_UNCONFIGURED'});await assert.rejects(adapter.reverseGeocode({}),{message:'MAP_UNCONFIGURED'});
 for(const method of ['setCenter','setMarkers','drawRoute','fitRoute','destroy'])assert.doesNotThrow(()=>adapter[method]({}));
});
