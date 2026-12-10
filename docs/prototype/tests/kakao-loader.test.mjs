import test from 'node:test';import assert from 'node:assert/strict';
import {createKakaoSdkLoader} from '../js/maps/kakao-loader.js';
import {loaderHarness} from './helpers/fake-kakao.mjs';
const key='synthetic +/public-test-key';
test('SDK loads lazily once, encodes key, and waits for maps.load',async()=>{
 const h=loaderHarness(),loader=createKakaoSdkLoader(h);assert.equal(h.scripts.length,0);
 const first=loader.load(key),second=loader.load(key);assert.equal(first,second);assert.equal(h.scripts.length,1);
 const script=h.scripts[0],url=new URL(script.src);
 assert.ok(url.origin==='https://dapi.kakao.com' && url.pathname==='/v2/maps/sdk.js');
 assert.ok(url.searchParams.get('appkey')===key);assert.ok(script.src.includes('appkey='+encodeURIComponent(key)));
 assert.equal(url.searchParams.get('libraries'),'services');assert.equal(url.searchParams.get('autoload'),'false');
 assert.equal([...url.searchParams].length,3);assert.ok(script.async);
 let resolved=false;first.then(()=>{resolved=true});const ready=h.install();script.emit('load');await Promise.resolve();assert.equal(resolved,false);
 ready();assert.equal(await first,h.globalScope.kakao.maps);assert.equal(h.timers.size,0);assert.equal(script.handlers.size,0);assert.equal(loader.load(key),first);
 loader.destroy();assert.ok(script.removed);
});
for(const [event,code] of [['timeout','SDK_TIMEOUT'],['error','SDK_LOAD_FAILED']])test('safe '+code+' and explicit retry without stale callback',async()=>{
 const h=loaderHarness(),loader=createKakaoSdkLoader(h);const pending=loader.load(key),old=h.scripts[0];
 if(event==='timeout')h.timeout();else old.emit('error');
 await assert.rejects(pending,error=>error.message===code && error.code===code && !String(error).includes(key) && !String(error).includes('https:'));
 assert.equal(h.timers.size,0);assert.ok(old.removed);assert.equal(old.handlers.size,0);
 const next=loader.load(key);assert.notEqual(next,pending);assert.equal(h.scripts.length,2);
 old.emit('load');const ready=h.install();h.scripts[1].emit('load');ready();await next;loader.destroy();
});
test('timeout also covers maps.load callback; late ready cannot fulfill retry',async()=>{
 const h=loaderHarness(),loader=createKakaoSdkLoader(h);const pending=loader.load(key),ready=h.install();h.scripts[0].emit('load');h.timeout();await assert.rejects(pending,{message:'SDK_TIMEOUT'});
 const retry=loader.load(key);ready();const latest=h.install();h.scripts[1].emit('load');latest();await retry;loader.destroy();
});
test('destroy cancels pending work and cleans only owned resources',async()=>{
 const h=loaderHarness(),loader=createKakaoSdkLoader(h);const pending=loader.load(key);loader.destroy();loader.destroy();await assert.rejects(pending,{message:'SDK_DESTROYED'});
 assert.equal(h.timers.size,0);assert.equal(h.scripts[0].handlers.size,0);assert.ok(h.scripts[0].removed);
 await assert.rejects(loader.load(key),{message:'SDK_DESTROYED'});assert.equal(h.scripts.length,1);
});
test('invalid config and DOM/namespace failures are sanitized',async()=>{
 for(const keyValue of [null,'short',' key-with-spaces ']){const h=loaderHarness();await assert.rejects(createKakaoSdkLoader(h).load(keyValue),{message:'MAP_UNCONFIGURED'});assert.equal(h.scripts.length,0)}
 const h=loaderHarness();h.document.head.appendChild=()=>{throw Error(key)};const loader=createKakaoSdkLoader(h);await assert.rejects(loader.load(key),{message:'SDK_LOAD_FAILED'});assert.equal(h.timers.size,0);
 const missing=loaderHarness(),other=createKakaoSdkLoader(missing);const pending=other.load(key);missing.scripts[0].emit('load');await assert.rejects(pending,{message:'SDK_LOAD_FAILED'});
});
