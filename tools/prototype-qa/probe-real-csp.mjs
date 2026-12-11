/* Diagnostic only: real SDK at the registered origin, with LOCAL source intercepted.
 * Not public-only acceptance, not an approved manifest, never a deployment.
 * Run only when explicitly authorized to contact the real provider.
 */
import {chromium} from '@playwright/test';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {isAllowedPublicRequest} from './provider-network.mjs';

if (process.env.MAP_CSP_PROBE !== 'registered-origin-local-overlay') {
  console.error('Real-provider diagnostic requires explicit MAP_CSP_PROBE opt-in.');
  process.exit(1);
}
const root=fileURLToPath(new URL('../../docs/prototype/',import.meta.url));
const publicRoot='https://kkomjirak.github.io/gagigo/prototype/';
const allowed=['https://kkomjirak.github.io','https://dapi.kakao.com','https://t1.kakaocdn.net','https://mts.kakaocdn.net'];
const contentTypes={'.html':'text/html','.js':'text/javascript','.css':'text/css','.svg':'image/svg+xml'};
const result={mode:'registered-origin-local-overlay',publicOnlyAcceptance:false,checks:{},sourceFiles:[],network:[],errors:[],csp:[]};
const check=(name,passed)=>{result.checks[name]=Boolean(passed);if(!passed)throw new Error('DIAGNOSTIC_CHECK_FAILED');};
const clean=(request,status=null)=>{const url=new URL(request.url());return {origin:url.origin,pathname:url.pathname,method:request.method(),type:request.resourceType(),status};};
const button=(page,name)=>page.getByRole('button',{name,exact:true});
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:375,height:844},serviceWorkers:'block'});
let stage='source-overlay';
let publicKey=null;
try {
  await context.route(`${publicRoot}**`,async route=>{
    const relative=decodeURIComponent(new URL(route.request().url()).pathname.slice(new URL(publicRoot).pathname.length)) || 'index.html';
    // This value is already browser-public. Never read a Secret or export this response.
    if(relative==='runtime-config.js')return route.continue();
    const target=path.resolve(root,relative),type=contentTypes[path.extname(relative)];
    if(!target.startsWith(root) || !type){result.errors.push({type:'invalid-overlay-path'});return route.abort();}
    try {
      const body=await readFile(target);
      result.sourceFiles.push({path:relative,sha256:createHash('sha256').update(body).digest('hex')});
      await route.fulfill({status:200,contentType:type,body});
    } catch {result.errors.push({type:'source-overlay-failed'});await route.abort();}
  });
  await context.addInitScript(()=>{globalThis.__cspDiagnostic=[];document.addEventListener('securitypolicyviolation',event=>globalThis.__cspDiagnostic.push({directive:event.effectiveDirective,kind:['eval','inline'].includes(event.blockedURI)?event.blockedURI:'resource'}));});
  const page=await context.newPage();
  page.on('response',response=>result.network.push(clean(response.request(),response.status())));
  page.on('requestfailed',request=>result.errors.push({type:'requestfailed',...clean(request)}));
  page.on('console',message=>{if(message.type()==='error')result.errors.push({type:'console-error',suggestedStyleHashes:[...message.text().matchAll(/sha256-[a-zA-Z0-9+/=]+/g)].map(match=>match[0])});});
  page.on('pageerror',()=>result.errors.push({type:'pageerror'}));
  page.on('websocket',()=>result.errors.push({type:'websocket'}));
  page.on('request',request=>{if(!isAllowedPublicRequest(request,publicKey))result.errors.push({...clean(request),type:'network-boundary'});});
  stage='initial-render';await page.goto(`${publicRoot}#/request/step/1`);
  check('publicConfigValid',await page.evaluate(async()=>{const {readMapRuntimeConfig}=await import('./js/maps/provider-adapter.js');return !!readMapRuntimeConfig().kakaoMapJavaScriptKey;}));
  publicKey=await page.evaluate(()=>globalThis.__GAGIGO_RUNTIME_CONFIG__.kakaoMapJavaScriptKey);
  check('noEagerProvider',!result.network.some(row=>row.origin!==allowed[0]));
  stage='sdk-ready';await button(page,'지도에서 선택').click();
  await page.waitForFunction(()=>document.querySelector('[data-map-picker]')?.dataset.phase==='ready',null,{timeout:20000});
  check('sdkReady',true);
  stage='search';await button(page,'주소 검색').click();await page.getByLabel('장소·주소 검색',{exact:true}).fill('합정역');await button(page,'검색').click();await page.locator('[data-map-result]').first().click();
  check('searchSelectable',await button(page,'이 위치로 선택').isEnabled());await button(page,'이 위치로 선택').click();
  stage='geocoder';await page.getByRole('tab',{name:'받는 곳',exact:true}).click();await page.locator('[data-map-canvas]').click({position:{x:100,y:80}});
  await page.waitForFunction(()=>[...document.querySelectorAll('button')].some(node=>node.textContent==='이 위치로 선택'&&!node.disabled),null,{timeout:15000});
  check('geocodeSelectable',await button(page,'이 위치로 선택').isEnabled());await button(page,'이 위치로 선택').click();
  check('attributionVisible',await page.locator('[data-map-canvas] a[href*="kakao"]').first().isVisible());
  for(const [name,predicate] of [
    ['sdk200',row=>row.origin===allowed[1]&&row.pathname==='/v2/maps/sdk.js'],
    ['tiles200',row=>[allowed[2],allowed[3]].includes(row.origin)&&row.type==='image'],
    ['search200',row=>row.origin===allowed[1]&&/keyword/.test(row.pathname)],
    ['geocoder200',row=>row.origin===allowed[1]&&/coord2address/.test(row.pathname)]
  ])check(name,result.network.some(row=>predicate(row)&&row.status===200));
  await page.waitForTimeout(300);
  result.csp=await page.evaluate(()=>globalThis.__cspDiagnostic);
  check('zeroCspViolations',result.csp.length===0);check('zeroUnexpectedErrors',result.errors.length===0);
  stage='sdk-blocked-fallback';const fallback=await context.newPage();
  await fallback.route('https://dapi.kakao.com/v2/maps/sdk.js?*',route=>route.abort('blockedbyclient'));
  await fallback.goto(`${publicRoot}#/request/step/1`);await button(fallback,'지도에서 선택').click();
  await fallback.waitForFunction(()=>document.querySelector('[data-map-picker]')?.dataset.phase==='error',null,{timeout:20000});
  check('blockedSdkManualFallback',true);
  check('confirmedAddressRetained',await fallback.getByLabel('보내는 곳 상세 (합성)',{exact:true}).evaluate(node=>node.value.length>0));
  await fallback.getByLabel('받는 곳 상세 (합성)',{exact:true}).fill('DEMO 공개 수동 장소');await button(fallback,'다음 단계').click();
  check('manualContinuation',await fallback.getByTestId('screen-03').isVisible());
  check('fallbackCspClear',(await fallback.evaluate(()=>globalThis.__cspDiagnostic)).length===0);
  result.passed=true;
} catch {
  result.passed=false;result.failedStage=stage;process.exitCode=1;
} finally {
  await browser.close();
}
// Only source hashes and origin/pathname/method/type/status, never provider payloads or URL queries.
result.sourceFiles=[...new Map(result.sourceFiles.map(row=>[row.path,row])).values()].sort((a,b)=>a.path.localeCompare(b.path));
console.log(JSON.stringify(result,null,2));
