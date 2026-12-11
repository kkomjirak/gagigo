import test from 'node:test';
import assert from 'node:assert/strict';
import {mountMapOverviewController} from '../js/maps/map-overview-controller.js';

function mount(loadMap=async()=>{}){
 const calls=[],listeners=new Map(),doc={activeElement:null};
 const node=()=>({hidden:false,disabled:false,textContent:'',ownerDocument:doc,focus(){doc.activeElement=this;}});
 const action=node(),status=node(),canvas=node(),fallback=node();
 const nodes={'[data-map-overview-action]':action,'[data-map-overview-status]':status,'[data-map-canvas]':canvas,'[data-map-overview-fallback]':fallback};
 const root={dataset:{},querySelector:selector=>nodes[selector],setAttribute(){},addEventListener:(name,fn)=>listeners.set(name,fn),removeEventListener:name=>listeners.delete(name)};
 const adapter={loadMap:async options=>{calls.push('load');assert.equal(options.container,canvas);await loadMap();},setMarkers:()=>calls.push('markers'),drawRoute:()=>calls.push('draw'),fitRoute:()=>calls.push('fit'),destroy:()=>calls.push('destroy')};
 const controller=mountMapOverviewController({root,adapter,announce:()=>calls.push('announce')});
 const click=()=>listeners.get('click')?.({target:{closest:()=>action},preventDefault(){},stopPropagation(){}});
 return {root,action,status,fallback,doc,calls,click,...controller};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
test('overview disables pending/complete action and fits both endpoints after drawing once',async()=>{
 let resolve;const m=mount(()=>new Promise(done=>{resolve=done;}));
 assert.deepEqual(m.calls,[]);m.action.focus();m.click();m.click();
 assert.equal(m.root.dataset.phase,'loading');assert.equal(m.action.disabled,true);assert.equal(m.fallback.hidden,false);assert.equal(m.doc.activeElement,m.status);
 resolve();await tick();
 assert.deepEqual(m.calls,['load','markers','draw','fit','announce']);assert.equal(m.root.dataset.phase,'ready');assert.equal(m.action.disabled,true);assert.equal(m.action.textContent,'지도 표시 완료');assert.equal(m.fallback.hidden,true);
 m.click();await tick();assert.equal(m.calls.filter(x=>x==='load').length,1);m.destroy();m.destroy();assert.equal(m.calls.filter(x=>x==='destroy').length,1);
});
for(const reason of ['SDK_LOAD_FAILED','MAP_UNCONFIGURED'])test(`overview restores retry and keyboard focus after ${reason}`,async()=>{
 let attempts=0;const m=mount(async()=>{if(attempts++===0)throw new Error(reason);});
 m.action.focus();m.click();await tick();assert.equal(m.root.dataset.phase,reason==='MAP_UNCONFIGURED'?'unconfigured':'error');assert.equal(m.action.disabled,false);assert.equal(m.action.textContent,'지도 다시 시도');assert.equal(m.doc.activeElement,m.action);assert.equal(m.fallback.hidden,false);
 m.click();await tick();assert.equal(m.root.dataset.phase,'ready');assert.equal(attempts,2);m.destroy();
});
for(const reject of [false,true])test(`destroy rejects stale ${reject?'failed':'successful'} load callbacks`,async()=>{
 let finish;const m=mount(()=>new Promise((resolve,fail)=>{finish=()=>reject?fail(new Error('SDK_LOAD_FAILED')):resolve();}));
 m.click();m.destroy();finish();await tick();assert.deepEqual(m.calls,['load','destroy']);assert.equal(m.root.dataset.phase,'loading');
});
test('completion does not steal focus moved elsewhere during loading',async()=>{
 let finish;const m=mount(()=>new Promise(resolve=>{finish=resolve;}));m.action.focus();m.click();const elsewhere={};m.doc.activeElement=elsewhere;finish();await tick();assert.equal(m.doc.activeElement,elsewhere);m.destroy();
});
