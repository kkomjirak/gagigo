import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {createHash} from 'node:crypto';

test('committed runtime config is a frozen null fallback that preserves test injection',async()=>{
 const source=await readFile(new URL('../runtime-config.js',import.meta.url),'utf8');
 assert.equal(source.trim(),'globalThis.__GAGIGO_RUNTIME_CONFIG__ ??= Object.freeze({kakaoMapJavaScriptKey:null});');
 const scope=vm.createContext({});vm.runInContext(source,scope);
 assert.equal(scope.__GAGIGO_RUNTIME_CONFIG__.kakaoMapJavaScriptKey,null);
 assert.ok(Object.isFrozen(scope.__GAGIGO_RUNTIME_CONFIG__));
 const injected={kakaoMapJavaScriptKey:'synthetic-public-test-key'};
 const override=vm.createContext({__GAGIGO_RUNTIME_CONFIG__:injected});vm.runInContext(source,override);
 assert.equal(override.__GAGIGO_RUNTIME_CONFIG__,injected);
});
test('runtime config precedes main and CSP has only the locked directives',async()=>{
 const source=await readFile(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(source.indexOf('src="./runtime-config.js"')>=0);
 assert.ok(source.indexOf('src="./runtime-config.js"')<source.indexOf('src="./js/main.js"'));
 const csp=source.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/)[1];
 const style='stroke:none;stroke-dashoffset:0.5;stroke-linejoin:round;fill:none;transform:translateZ(0)';
 const hash=createHash('sha256').update(style).digest('base64');
 const routeStyle='stroke:#5D14FE;stroke-opacity:0.8;stroke-width:4px;stroke-dasharray:8,8;color:#5D14FE;stroke-linecap:round;';
 const routeHash=createHash('sha256').update(routeStyle).digest('base64');
 assert.equal(csp,`default-src 'self'; script-src 'self' 'unsafe-eval'; script-src-elem 'self' https://dapi.kakao.com/v2/maps/sdk.js https://t1.kakaocdn.net/mapjsapi/js/main/ https://t1.kakaocdn.net/mapjsapi/js/libs/services/; script-src-attr 'none'; style-src 'self'; style-src-attr 'unsafe-hashes' 'sha256-${hash}' 'sha256-${routeHash}'; img-src 'self' data: https://t1.kakaocdn.net https://mts.kakaocdn.net; connect-src https://dapi.kakao.com; object-src 'none'; base-uri 'none'; form-action 'none'`);
 assert.doesNotMatch(csp,/'unsafe-inline'|https:\/\/\*|data:.*script-src/);
});
