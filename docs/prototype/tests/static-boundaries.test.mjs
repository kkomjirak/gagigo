import test from 'node:test';import assert from 'node:assert/strict';import {scanSource} from '../../../tools/prototype-qa/static-check.mjs';
for(const source of ['fetch("https://example.test")','node.innerHTML=user','navigator.geolocation.getCurrentPosition(fn)','<input type="file">','<script src="https://cdn.example.test/a.js">','<button onclick="bad()">','<input name="cvc">','<img src="/absolute.svg">'])test(`static detector rejects ${source}`,()=>assert.ok(scanSource(source,'probe.html').length));
test('safe DOM and relative modules pass static scan',()=>assert.deepEqual(scanSource("import {el} from './format.js'; node.textContent=user;",'probe.js'),[]));
const sdk="const SDK_URL='https://dapi.kakao.com/v2/maps/sdk.js';";
for(const source of ["eval('user')","new Function('user')","Function('user')"])test('first-party string execution stays forbidden '+source,()=>assert.ok(scanSource(source,'js/main.js').some(row=>row.rule==='string execution')));
test('only exact SDK base in loader and exact CSP in entry are allowed',()=>{
 assert.deepEqual(scanSource(sdk,'js/maps/kakao-loader.js'),[]);
 assert.ok(scanSource(sdk,'js/maps/other.js').length);
 assert.ok(scanSource(sdk,'other/js/maps/kakao-loader.js').length);
});
for(const source of [
 "const url='https://dapi.kakao.com/v2/maps/sdk.js/extra';",
 "const url='https://dapi.kakao.com/v2/maps/sdk.js?appkey=synthetic';",
 "const url='https://dapi.kakao.com/v2/local/search/keyword.json';",
 sdk+"const other='https://example.test';",
 "fetch('/same-origin')",'new WebSocket("/socket")','navigator.geolocation',
 '<script src="https://dapi.kakao.com/v2/maps/sdk.js"></script>',
 '<meta http-equiv="Content-Security-Policy" content="script-src https://*.kakao.com">'
])test('scoped exception retains negative boundary '+source,()=>{
 assert.ok(scanSource(source,'js/maps/kakao-loader.js').length);
 assert.ok(scanSource(source,'index.html').length);
});
