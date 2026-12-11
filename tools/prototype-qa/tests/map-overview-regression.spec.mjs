import {test,expect,chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {installFake,sdkPattern,fixture} from '../fixtures/map-helpers.mjs';

async function fakeOverview(page){await installFake(page);await page.addInitScript(()=>{window.__fakeKakaoProject=true;});}
async function expectFramed(page){
 await expect(page.locator('[data-route-map]')).toHaveAttribute('data-phase','ready');
 expect(await page.evaluate(()=>window.__fakeKakao.audit)).toMatchObject({markers:2,lines:1,bounds:1});
 await expect(page.locator('[data-map-overview-fallback]')).toBeHidden();
 const geometry=await page.locator('[data-map-canvas]').evaluate(canvas=>{
  const box=canvas.getBoundingClientRect(),inside=node=>{const r=node.getBoundingClientRect();return r.width>0&&r.height>0&&r.left>=box.left&&r.right<=box.right&&r.top>=box.top&&r.bottom<=box.bottom;};
  const markers=[...canvas.querySelectorAll('img')];
  return {markers:markers.length,inside:markers.every(inside),attribution:inside(canvas.querySelector('[data-fake-attribution]')),clean:!canvas.querySelector('.map-overview-marker'),overflow:document.documentElement.scrollWidth>innerWidth};
 });
 expect(geometry).toEqual({markers:2,inside:true,attribution:true,clean:true,overflow:false});
 await expect(page.locator('[data-map-overview-action]')).toBeDisabled();
}
for(const width of [320,375,430,1280])test(`projected fake frames two endpoints without duplicate fallback at ${width}`,async({page})=>{
 await page.setViewportSize({width,height:900});await fakeOverview(page);await page.goto('./#/map');await page.locator('[data-map-overview-action]').click();await expectFramed(page);
 await page.screenshot({path:test.info().outputPath(`projected-${width}.png`),fullPage:true});
});
test('projected fake endpoint framing at real 200% zoom',async()=>{
 const profile=test.info().outputPath('overview-zoom-profile');await mkdir(path.join(profile,'Default'),{recursive:true});await writeFile(path.join(profile,'Default','Preferences'),JSON.stringify({partition:{default_zoom_level:{x:Math.log(2)/Math.log(1.2)}}}));
 const context=await chromium.launchPersistentContext(profile,{channel:'chromium',headless:true,viewport:null,args:['--window-size=1280,1000']});
 try{
  const page=await context.newPage();await fakeOverview(page);
  await page.goto('http://127.0.0.1:8000/docs/prototype/#/map');
  expect(await page.evaluate(()=>devicePixelRatio)).toBe(2);
  await page.locator('[data-map-overview-action]').click();await expectFramed(page);
  await page.locator('.map-overview-frame').scrollIntoViewIfNeeded();
  // Raw CDP avoids Playwright's clipped capture at real browser zoom.
  const session=await context.newCDPSession(page);
  const {data}=await session.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false});
  await writeFile(test.info().outputPath('projected-200pct.png'),Buffer.from(data,'base64'));
  const metrics=await page.evaluate(()=>{
   const box=document.querySelector('[data-map-canvas]').getBoundingClientRect();
   return {dpr:devicePixelRatio,width:innerWidth,scroll:document.documentElement.scrollWidth,canvas:{width:box.width,height:box.height}};
  });
  await writeFile(test.info().outputPath('zoom-metrics.json'),JSON.stringify(metrics,null,2));
 }finally{await context.close();}
});
test('delayed failure disables double activation and restores keyboard retry; ready is complete',async({page})=>{
 await fakeOverview(page);let requests=0,release;const pending=new Promise(resolve=>{release=resolve;});
 await page.route(sdkPattern,async route=>{requests++;if(requests===1){await pending;await route.abort();}else await route.fulfill({path:fixture,contentType:'application/javascript'});});
 await page.goto('./#/map');const action=page.locator('[data-map-overview-action]'),status=page.locator('[data-map-overview-status]');
 await action.focus();await page.keyboard.press('Enter');await expect(action).toBeDisabled();await expect(status).toBeFocused();await expect(page.locator('[data-route-map]')).toHaveAttribute('aria-busy','true');
 await action.evaluate(node=>{node.click();node.click();});expect(requests).toBe(1);await expect(page.locator('[data-map-overview-fallback]')).toBeVisible();
 release();await expect(page.locator('[data-route-map]')).toHaveAttribute('data-phase','error');await expect(action).toBeEnabled();await expect(action).toHaveText('지도 다시 시도');await expect(action).toBeFocused();
 await page.keyboard.press('Enter');await expectFramed(page);await expect(status).toBeFocused();await expect(action).toHaveText('지도 표시 완료');expect(requests).toBe(2);
});
test('null config keeps fallback and explicit repeatable retry without SDK requests',async({page})=>{
 let requests=0;page.on('request',request=>{if(request.url().startsWith('https://dapi.kakao.com/'))requests++;});await page.goto('./#/map');const action=page.locator('[data-map-overview-action]');
 for(let i=0;i<2;i++){await action.focus();await page.keyboard.press('Enter');await expect(page.locator('[data-route-map]')).toHaveAttribute('data-phase','unconfigured');await expect(action).toBeEnabled();await expect(action).toBeFocused();await expect(page.locator('[data-map-overview-fallback]')).toBeVisible();}expect(requests).toBe(0);
});
test('navigation away during delayed SDK cannot mount or announce stale ready',async({page})=>{
 await fakeOverview(page);let release;const pending=new Promise(resolve=>{release=resolve;});await page.route(sdkPattern,async route=>{await pending;await route.fulfill({path:fixture,contentType:'application/javascript'});});
 await page.goto('./#/map');await page.locator('[data-map-overview-action]').click();await expect(page.locator('[data-route-map]')).toHaveAttribute('data-phase','loading');await page.getByRole('link',{name:'홈',exact:true}).click();release();await page.waitForFunction(()=>Boolean(window.__fakeKakao));
 expect(await page.evaluate(()=>window.__fakeKakao.audit)).toMatchObject({mounts:0,listeners:0,markers:0,lines:0});await expect(page.locator('h1')).toBeFocused();await expect(page.locator('#live')).not.toContainText('읽기 전용 지도가 준비');
 await page.getByRole('link',{name:'지도',exact:true}).click();await expect(page.locator('[data-route-map]')).toHaveAttribute('data-phase','idle');await page.locator('[data-map-overview-action]').click();await expectFramed(page);
});
test('one current navigation item for every resolved route across fixture states and roles',async({page})=>{
 await page.goto('./');
 const result=await page.evaluate(async()=>{
  const [{createFixture,scenarios},{resolveRoute},{routes},{selectView},{appShell}]=await Promise.all([import('./js/fixtures.js'),import('./js/router.js'),import('./js/route-manifest.js'),import('./js/selectors.js'),import('./js/components/app-shell.js')]);
  const failures=[];let checked=0;
  for(const scenario of scenarios)for(const role of ['requester','carrier'])for(const carrier of ['demo_carrier_01','demo_carrier_02']){
   const s=createFixture(scenario);s.ui.activeRole=role;s.ui.activeCarrierId=carrier;
   for(const item of routes){const hash=item.id==='offer-detail'?'#/offer/demo_offer_1':item.canonical,route=resolveRoute(hash,s),v=selectView(s),nav=appShell(v,route,null,{status:'ok'},'').at(-1),links=[...nav.querySelectorAll('a')],current=links.filter(a=>a.getAttribute('aria-current')==='page');
    const expected=route.screen==='request'?'요청':route.screen==='market'?'거래':({home:'홈',demo:'데모',map:'지도'}[route.id]||'배송');checked++;
    if(links.length!==6||current.length!==1||current[0].textContent.slice(1)!==expected||links[3].getAttribute('href')!==v.primaryRoute)failures.push({scenario,role,carrier,hash,resolved:route.hash,current:current.map(a=>a.textContent),expected});
   }
  }return {checked,failures};
  });await writeFile(test.info().outputPath('navigation-matrix.json'),JSON.stringify(result,null,2));expect(result.checked).toBeGreaterThan(400);expect(result.failures).toEqual([]);
});
