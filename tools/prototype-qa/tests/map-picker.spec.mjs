import {test,expect,chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {installFake,openMap,search,choose,act,canonical,flush} from '../fixtures/map-helpers.mjs';
test.beforeEach(async({page})=>{await installFake(page);});
test('lazy picker proposes then explicitly confirms both endpoints without storing provider state',async({page})=>{
 let scripts=0;page.on('request',r=>{if(new URL(r.url()).hostname==='dapi.kakao.com')scripts++;});
 await page.goto('./#/request/step/1');expect(scripts).toBe(0);await act(page,'지도에서 선택').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','ready');expect(scripts).toBe(1);
 const before=await canonical(page);await choose(page);await flush(page);expect((await canonical(page)).order.request).toEqual(before.order.request);
 await act(page,'이 위치로 선택').click();await expect(page.getByLabel('보내는 곳 상세 (합성)',{exact:true})).toHaveValue('DEMO 보내는 샘플길 10');
 await page.getByRole('tab',{name:'받는 곳',exact:true}).click();await expect(act(page,'이 위치로 선택')).toBeDisabled();await page.locator('[data-map-canvas]').click({position:{x:60,y:60}});await expect(page.locator('[data-map-candidate]')).toContainText('DEMO 지도 샘플길 30');await act(page,'이 위치로 선택').click();
 await expect(page.locator('[data-map-canvas] img[alt="보내는 곳"]')).toHaveCount(1);await expect(page.locator('[data-map-canvas] img[alt="받는 곳"]')).toHaveCount(1);await expect(page.locator('[data-fake-line]')).toHaveCount(1);await act(page,'전체 경로 보기').click();expect(await page.evaluate(()=>window.__fakeKakao.audit.bounds)).toBe(1);
 await expect(page.locator('[data-map-summary]')).toContainText('데모 경로이며 실제 길찾기가 아닙니다.');await flush(page);const state=await canonical(page);expect(state.schemaVersion).toBe(1);expect(JSON.stringify(state)).not.toMatch(/"(?:lat|lng|candidate|kakao|query|search|confirmed)"/);await page.reload();await expect(page.getByLabel('받는 곳 상세 (합성)',{exact:true})).toHaveValue('DEMO 지도 샘플길 30');expect(scripts).toBe(1);await expect(act(page,'전체 경로 보기')).toBeDisabled();
});
test('slow search and reverse callback cannot overwrite latest query or endpoint',async({page})=>{
 await openMap(page);await search(page,'느림');await page.getByLabel('장소·주소 검색',{exact:true}).fill('빠름');await act(page,'검색').click();await expect(page.locator('[data-map-results]')).toContainText('DEMO 빠름');await page.waitForTimeout(450);await expect(page.locator('[data-map-results]')).not.toContainText('DEMO 느림');
 await search(page,'느림');await page.getByRole('tab',{name:'받는 곳',exact:true}).click();await page.waitForTimeout(450);await expect(page.locator('[data-map-results]')).toBeEmpty();await expect(act(page,'이 위치로 선택')).toBeDisabled();
 await page.evaluate(()=>window.__fakeKakao.delay=250);await page.locator('[data-map-canvas]').click({position:{x:60,y:60}});await page.getByRole('tab',{name:'보내는 곳',exact:true}).click();await page.waitForTimeout(350);await expect(act(page,'이 위치로 선택')).toBeDisabled();
});
test('rerender, navigation, rapid clicks and pending teardown clean all overlays/listeners',async({page})=>{
 await openMap(page);await choose(page);await act(page,'이 위치로 선택').click();await page.getByLabel('받는 지역',{exact:true}).selectOption('demo_hapjeong');expect(await page.evaluate(()=>window.__fakeKakao.audit.listeners)).toBe(0);expect(await page.evaluate(()=>window.__fakeKakao.audit.markers)).toBe(0);await expect(act(page,'지도에서 선택')).toBeEnabled();
 await act(page,'지도에서 선택').dblclick();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','ready');expect(await page.evaluate(()=>window.__fakeKakao.audit.listeners)).toBe(1);expect(await page.locator('script[src*="dapi.kakao.com"]').count()).toBe(1);
 await search(page,'느림');await page.getByRole('link',{name:'홈',exact:true}).click();await page.waitForTimeout(450);expect(await page.evaluate(()=>window.__fakeKakao.audit)).toMatchObject({listeners:0,markers:0,lines:0});await page.goto('./#/request/step/1');await expect(act(page,'지도에서 선택')).toBeEnabled();expect(await page.evaluate(()=>window.__fakeKakao.audit.listeners)).toBe(0);
});
test('map confirmation preserves rejected raw addresses and cannot bypass step validation',async({page})=>{
 await openMap(page);for(const label of ['받는 곳 상세 (합성)','보내는 곳 상세 (합성)'])await page.getByLabel(label,{exact:true}).evaluate(node=>{node.value='x'.repeat(161);node.dispatchEvent(new Event('input',{bubbles:true}));});await choose(page);await act(page,'이 위치로 선택').click();for(const label of ['보내는 곳 상세 (합성)','받는 곳 상세 (합성)'])await expect(page.getByLabel(label,{exact:true})).toHaveAttribute('aria-invalid','true');await expect(page.locator('[data-request-manual]')).toContainText('지도 선택 후에도 미수정 입력 오류 원문은 유지됩니다.');await act(page,'다음 단계').click();await expect(page.getByTestId('screen-02')).toBeVisible();
});
for(const width of [320,375,430,1280])test(`map reflow, long results, focus, targets and attribution at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await openMap(page);await search(page,'긴');await expect(page.locator('[data-map-result]')).toBeVisible();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const small=await page.locator('[data-map-picker] button,[data-map-picker] input').evaluateAll(nodes=>nodes.filter(n=>n.getClientRects().length && (n.getBoundingClientRect().width<44 || n.getBoundingClientRect().height<44)).map(n=>n.id));expect(small).toEqual([]);expect((await act(page,'이 위치로 선택').boundingBox()).height).toBeGreaterThanOrEqual(48);
 await page.getByLabel('장소·주소 검색',{exact:true}).focus();await page.keyboard.press('Tab');await expect(act(page,'검색')).toBeFocused();await expect(act(page,'검색')).toHaveCSS('outline-width','3px');
 const overlap=await page.locator('[data-fake-attribution]').evaluate(n=>{const a=n.getBoundingClientRect(),b=document.querySelector('[data-map-sheet]').getBoundingClientRect();return a.bottom>b.top;});expect(overlap).toBe(false);await page.screenshot({path:test.info().outputPath(`map-${width}.png`),fullPage:true});
});
test('software keyboard viewport keeps focused search and confirmation clear of navigation',async({page})=>{
 await page.setViewportSize({width:375,height:420});await openMap(page);await act(page,'주소 검색').click();await expect(page.getByLabel('장소·주소 검색',{exact:true})).toBeFocused();await page.getByLabel('장소·주소 검색',{exact:true}).fill('보내는 키보드');await page.keyboard.press('Enter');await expect(page.locator('[data-map-result]')).toBeVisible();await page.locator('[data-map-result]').focus();await page.keyboard.press('Enter');await expect(act(page,'이 위치로 선택')).toBeFocused();const metrics=await act(page,'이 위치로 선택').evaluate(n=>({button:n.getBoundingClientRect().bottom,nav:document.querySelector('.bottom-nav').getBoundingClientRect().top,height:innerHeight}));expect(metrics.button).toBeLessThanOrEqual(metrics.nav);expect(metrics.button).toBeLessThanOrEqual(metrics.height);
});
test('endpoint tabs keyboard arrows and search Escape return focus without choosing',async({page})=>{
 await openMap(page);await page.getByRole('tab',{name:'보내는 곳',exact:true}).focus();await page.keyboard.press('ArrowRight');await expect(page.getByRole('tab',{name:'받는 곳',exact:true})).toBeFocused();await act(page,'주소 검색').focus();await page.keyboard.press('Enter');await expect(page.getByLabel('장소·주소 검색',{exact:true})).toBeFocused();await page.keyboard.press('Escape');await expect(act(page,'주소 검색')).toBeFocused();await expect(act(page,'이 위치로 선택')).toBeDisabled();
});
test('loading survives endpoint changes and candidate placeholder never renders null',async({page})=>{
 let release;const gate=new Promise(resolve=>release=resolve);const {sdkPattern,fixture}=await import('../fixtures/map-helpers.mjs');await page.route(sdkPattern,async route=>{await gate;await route.fulfill({path:fixture,contentType:'application/javascript'});});await page.goto('./#/request/step/1');await expect(page.locator('[data-map-candidate]')).not.toContainText('null');await act(page,'지도에서 선택').click();await page.getByRole('tab',{name:'받는 곳',exact:true}).click();release();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','ready');await expect(page.getByRole('tab',{name:'받는 곳',exact:true})).toHaveAttribute('aria-selected','true');
});
test('runtime config is read on explicit action, including retry after configuration change',async({page})=>{
 await page.goto('./#/request/step/1');await page.evaluate(()=>window.__GAGIGO_RUNTIME_CONFIG__={kakaoMapJavaScriptKey:null});await act(page,'지도에서 선택').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','unconfigured');await page.evaluate(()=>window.__GAGIGO_RUNTIME_CONFIG__={kakaoMapJavaScriptKey:'synthetic-public-test-key'});await act(page,'지도 다시 시도').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','ready');
});
test('confirmation resets same-address acknowledgement when equality changes',async({page})=>{
 await page.goto('./#/request/step/1');const initial=await page.getByLabel('보내는 곳 상세 (합성)',{exact:true}).inputValue();await page.getByLabel('받는 곳 상세 (합성)',{exact:true}).fill(initial);await page.getByLabel('받는 지역',{exact:true}).selectOption('demo_hapjeong');await page.getByLabel('동일 주소임을 확인합니다',{exact:true}).check();await act(page,'지도에서 선택').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','ready');await choose(page);await act(page,'이 위치로 선택').click();await flush(page);expect((await canonical(page)).order.request.sameAddressAcknowledged).toBe(false);await expect(page.getByLabel('동일 주소임을 확인합니다',{exact:true})).toHaveCount(0);
});
test('selected endpoint does not strand an in-flight search and outside result retains keyboard recovery',async({page})=>{
 await openMap(page);await search(page,'느림');await page.getByRole('tab',{name:'보내는 곳',exact:true}).click();await expect(page.locator('[data-map-results]')).toContainText('DEMO 느림');await expect(page.locator('[data-map-results]')).toHaveAttribute('aria-busy','false');await search(page,'밖');await page.locator('[data-map-result]').focus();await page.keyboard.press('Enter');await expect(act(page,'주소 검색')).toBeFocused();await expect(act(page,'이 위치로 선택')).toBeDisabled();
});
for(const width of [320,375,430,1280])test(`state evidence and accessible recovery at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});
 const evidence=[];
 async function capture(state){
  const metrics=await page.locator('[data-map-picker]').evaluate(root=>{const style=getComputedStyle(root),stage=root.querySelector('[data-map-stage]').getBoundingClientRect();return {width:innerWidth,height:innerHeight,scrollWidth:document.documentElement.scrollWidth,font:style.fontFamily,phase:root.dataset.phase,busy:root.getAttribute('aria-busy'),stageHeight:stage.height};});
  expect(metrics.scrollWidth).toBeLessThanOrEqual(width);expect(metrics.stageHeight).toBeGreaterThanOrEqual(264);
  evidence.push({state,...metrics});await page.locator('[data-map-picker]').screenshot({path:test.info().outputPath(`${width}-${state}.png`)});
 }
 await page.goto('./#/request/step/1');await capture('default');
 let release;const gate=new Promise(resolve=>release=resolve);const {sdkPattern,fixture}=await import('../fixtures/map-helpers.mjs');
 await page.route(sdkPattern,async route=>{await gate;await route.fulfill({path:fixture,contentType:'application/javascript'});});
 await act(page,'지도에서 선택').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('aria-busy','true');await capture('loading');release();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','ready');
 await search(page,'긴');await expect(page.locator('[data-map-result-count]')).toHaveText('검색 결과 1개');await capture('results');
 await search(page,'없음');await expect(page.locator('[data-map-results]')).toContainText('검색 결과가 없어요');await capture('empty');
 await search(page,'밖');await page.locator('[data-map-result]').click();await expect(act(page,'이 위치로 선택')).toBeDisabled();await capture('outside-service');
 await page.unroute(sdkPattern);await page.route(sdkPattern,route=>route.fulfill({body:'/* synthetic error */',contentType:'application/javascript'}));await page.reload();await act(page,'지도에서 선택').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','error');await capture('error');
 await page.evaluate(()=>window.__GAGIGO_RUNTIME_CONFIG__={kakaoMapJavaScriptKey:null});await act(page,'지도 다시 시도').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','unconfigured');await capture('manual-fallback');
 await expect(page.getByLabel('보내는 곳 상세 (합성)',{exact:true})).toBeEditable();
 await writeFile(test.info().outputPath(`${width}-state-metrics.json`),JSON.stringify(evidence,null,2));
});
test('real browser 200% zoom map flow',async()=>{
 const profile=test.info().outputPath('map-zoom-profile');await mkdir(path.join(profile,'Default'),{recursive:true});await writeFile(path.join(profile,'Default','Preferences'),JSON.stringify({partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}}));
 const context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,viewport:null,args:['--window-size=1280,1000'],baseURL:'http://127.0.0.1:8000/docs/prototype/'});
 try{const page=await context.newPage();await installFake(page);await openMap(page);await choose(page,'긴');await act(page,'이 위치로 선택').focus();const metrics=await page.evaluate(()=>({dpr:devicePixelRatio,width:innerWidth,scroll:document.documentElement.scrollWidth,button:document.querySelector('[data-map-confirm]').getBoundingClientRect().bottom,nav:document.querySelector('.bottom-nav').getBoundingClientRect().top}));expect(metrics.dpr).toBe(2);expect(metrics.scroll).toBeLessThanOrEqual(metrics.width);expect(metrics.button).toBeLessThanOrEqual(metrics.nav);await act(page,'이 위치로 선택').click();await writeFile(test.info().outputPath('map-zoom.json'),JSON.stringify(metrics));await page.screenshot({path:test.info().outputPath('map-zoom.png'),fullPage:true});}finally{await context.close();}
});
