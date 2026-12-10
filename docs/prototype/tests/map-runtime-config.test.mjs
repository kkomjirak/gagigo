import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';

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
 assert.equal(csp,"default-src 'self'; script-src 'self' https://dapi.kakao.com https://t1.kakaocdn.net; style-src 'self'; img-src 'self' data: https://t1.kakaocdn.net https://mts.kakaocdn.net; connect-src https://dapi.kakao.com; object-src 'none'; base-uri 'none'; form-action 'none'");
});
