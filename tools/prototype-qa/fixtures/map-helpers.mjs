import {expect} from '@playwright/test';
import {fileURLToPath} from 'node:url';
export const sdkPattern='https://dapi.kakao.com/v2/maps/sdk.js?*';
export const fixture=fileURLToPath(new URL('./fake-kakao-sdk.js',import.meta.url));
export const act=(page,name)=>page.getByRole('button',{name,exact:true});
export async function installFake(page){
 await page.addInitScript(()=>{window.__GAGIGO_RUNTIME_CONFIG__={kakaoMapJavaScriptKey:'synthetic-public-test-key'};});
 await page.route(sdkPattern,route=>route.fulfill({path:fixture,contentType:'application/javascript'}));
}
export async function openMap(page){await page.goto('./#/request/step/1');await act(page,'지도에서 선택').click();await expect(page.locator('[data-map-picker]')).toHaveAttribute('data-phase','ready');}
export async function search(page,query){await act(page,'주소 검색').click();await page.getByLabel('장소·주소 검색',{exact:true}).fill(query);await act(page,'검색').click();}
export async function choose(page,query='보내는 테스트'){await search(page,query);await page.locator('[data-map-result]').first().click();await expect(act(page,'이 위치로 선택')).toBeEnabled();}
export async function canonical(page){return page.evaluate(()=>JSON.parse(localStorage.getItem('gagigo.prototype.v1')));}
export async function flush(page){await page.waitForTimeout(300);}
export function sanitized(request,status=null){const url=new URL(request.url());return {origin:url.origin,pathname:url.pathname,method:request.method(),type:request.resourceType(),status};}
