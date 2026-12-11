import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {isAllowedPublicRequest} from '../../../tools/prototype-qa/provider-network.mjs';

test('release-only browser config suppresses provider DOM snapshots and all raw capture',async()=>{
 const source=await readFile(new URL('../../../tools/prototype-qa/playwright.public.config.mjs',import.meta.url),'utf8');
 assert.match(source,/process\.env\.PLAYWRIGHT_NO_COPY_PROMPT\s*=\s*['"]1['"]/);
 for(const option of ['trace','screenshot','video'])assert.match(source,new RegExp(`${option}:['"]off['"]`));
 assert.match(source,/testMatch:'map-public\.spec\.mjs'/);
 const local=await readFile(new URL('../../../tools/prototype-qa/playwright.config.mjs',import.meta.url),'utf8');
 assert.match(local,/testIgnore:'\*\*\/map-public\.spec\.mjs'/);
});
test('only the exact browser-public JS key authorizes the two real SDK service GETs',()=>{
 const key='synthetic-public-test-key';
 const request=({origin='https://dapi.kakao.com',pathname='/v2/local/search/keyword.json',method='GET',type='xhr',authorization=`KakaoAK ${key}`}={})=>({url:()=>`${origin}${pathname}?redacted`,method:()=>method,resourceType:()=>type,headers:()=>authorization?{authorization}:{}});
 for(const pathname of ['/v2/local/search/keyword.json','/v2/local/geo/coord2address.json'])assert.equal(isAllowedPublicRequest(request({pathname}),key),true);
 for(const change of [{authorization:'Bearer synthetic'},{authorization:'KakaoAK synthetic-rest-key'},{authorization:null},{origin:'https://example.test'},{origin:'https://kkomjirak.github.io',pathname:'/gagigo/prototype/'},{pathname:'/v2/local/search/address.json'},{method:'POST'},{type:'fetch'}])assert.equal(isAllowedPublicRequest(request(change),key),false);
 assert.equal(isAllowedPublicRequest(request(),null),false);
 assert.equal(isAllowedPublicRequest(request({origin:'https://dapi.kakao.com',pathname:'/v2/maps/sdk.js',type:'script',authorization:null}),null),true);
 assert.equal(isAllowedPublicRequest(request({origin:'https://t1.kakaocdn.net',pathname:'/not-sdk.js',type:'script',authorization:null}),key),false);
});
