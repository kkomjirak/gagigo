import {test,expect} from '@playwright/test';
const forbidden=/실제 개인정보|합성 예시만 사용|데모 입력 범위|합성 데이터만|실제 배송·결제·위치는 없습니다|두 동의/u;
const labels={happy:'정상 전체 흐름','no-offers':'제안 없음','payment-failure':'결제 실패','payment-unknown':'결제 결과 확인 중','pickup-mismatch':'픽업 정보 불일치','location-interrupted':'위치 공유 중단','unsafe-place':'안전한 전달 장소 없음','completion-problem':'완료 확인 문제'};
const state=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('gagigo.prototype.v1')));
async function validDescriptions(page){
 expect(await page.locator('[aria-describedby]').evaluateAll(nodes=>nodes.flatMap(n=>{const ids=n.getAttribute('aria-describedby').trim().split(/\s+/);return ids.filter(id=>!id || !document.getElementById(id)?.textContent.trim()).map(id=>({field:n.id,id}));}))).toEqual([]);
 expect(await page.locator('.field .note').evaluateAll(nodes=>nodes.filter(n=>!n.textContent.trim()).map(n=>n.id))).toEqual([]);
}
async function keyboardActivate(page,target,key){
 for(let i=0;i<130;i++){if(await target.evaluate(n=>n===document.activeElement)){await page.keyboard.press(key);return;}await page.keyboard.press('Tab');}
 throw new Error('Keyboard target unreachable');
}
for(const width of [320,375,430,1280])test(`single consent, absent warning DOM and compact review at ${width}px`,async({page})=>{
 await page.setViewportSize({width,height:900});
 for(const route of ['home','request/step/1','request/step/2','request/step/3','demo','request/review']){
  await page.goto(`./#/${route}`);await expect(page.locator('h1')).toBeVisible();expect(await page.locator('body').evaluate(n=>n.outerHTML)).not.toMatch(forbidden);await validDescriptions(page);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 const review=page.getByTestId('screen-08'),submit=page.getByRole('button',{name:'요청 등록',exact:true});
 await expect(review.getByRole('checkbox')).toHaveCount(1);await expect(page.locator('[data-field=syntheticAcknowledged]')).toHaveCount(0);await expect(submit).toBeDisabled();
 await expect(review).toContainText('파손에 주의해 주세요');
 await keyboardActivate(page,page.getByRole('checkbox',{name:'단계별 정보 공개를 확인했습니다',exact:true}),'Space');await expect(submit).toBeEnabled();
 expect((await state(page)).order.request.syntheticAcknowledged).toBe(false);
 await submit.focus();const metrics=await review.evaluate(n=>{const c=n.querySelector('.checkbox-field'),b=n.querySelector('[data-action="form.submit"]'),nav=document.querySelector('.bottom-nav');return {gap:b.getBoundingClientRect().top-c.getBoundingClientRect().bottom,buttonBottom:b.getBoundingClientRect().bottom,navTop:nav.getBoundingClientRect().top,font:getComputedStyle(c).fontFamily,focus:getComputedStyle(b).outlineStyle};});
 expect(metrics.gap).toBeGreaterThanOrEqual(0);expect(metrics.gap).toBeLessThanOrEqual(64);expect(metrics.buttonBottom).toBeLessThanOrEqual(metrics.navTop);expect(metrics.focus).not.toBe('none');
 await test.info().attach('review-metrics.json',{body:JSON.stringify(metrics),contentType:'application/json'});await page.screenshot({path:test.info().outputPath(`review-${width}.png`),fullPage:true});
 await page.reload();await expect(submit).toBeEnabled();await keyboardActivate(page,submit,'Enter');await expect(page.getByTestId('screen-09')).toBeVisible();
 expect((await state(page)).order.status).toBe('RECRUITING');expect((await state(page)).order.request.syntheticAcknowledged).toBe(false);
});
test('optional helper IDs are absent and error-only IDs clear after correction',async({page})=>{
 await page.goto('./#/request/step/2');const quantity=page.getByLabel('수량',{exact:true}),name=page.getByLabel('물품명',{exact:true});
 for(const field of [quantity,name])await expect(field).not.toHaveAttribute('aria-describedby');
 await quantity.fill('1.5');await expect(quantity).toHaveAttribute('aria-describedby','request-quantity-error');await validDescriptions(page);
 await quantity.fill('2');await expect(quantity).not.toHaveAttribute('aria-describedby');await validDescriptions(page);
 await name.fill('');await page.getByRole('button',{name:'다음 단계',exact:true}).click();await expect(name).toHaveAttribute('aria-describedby','request-itemName-error');await validDescriptions(page);
 await name.fill('DEMO 수정 물품');await expect(name).not.toHaveAttribute('aria-describedby');await validDescriptions(page);
 await page.goto('./#/request/step/3');const note=page.getByLabel('합성 요청사항',{exact:true});await expect(note).toHaveAttribute('aria-describedby','request-requestNote-hint');await expect(page.locator('#request-requestNote-hint')).toContainText('최대 200자 한 줄 입력');
 await note.fill('DEMO\n거부');await expect(note).toHaveAttribute('aria-describedby','request-requestNote-hint request-requestNote-error');await validDescriptions(page);
 await note.fill('DEMO 수정');await expect(note).toHaveAttribute('aria-describedby','request-requestNote-hint');await validDescriptions(page);
});
for(const [key,label] of Object.entries(labels))test(`Korean scenario accessible name retains ${key} payload and fixture`,async({page})=>{
 await page.goto('./#/demo');const buttons=page.locator('[data-action="demo.selectScenario"]');await expect(buttons).toHaveCount(8);
 for(const [k,l] of Object.entries(labels)){const button=page.getByRole('button',{name:l,exact:true});await expect(button).toHaveText(l);await expect(button).toHaveAttribute('data-payload',JSON.stringify({scenario:k}));await expect(page.getByRole('button',{name:k,exact:true})).toHaveCount(0);}
 await page.getByRole('button',{name:label,exact:true}).click();await expect(page.getByRole('dialog')).toBeVisible();await page.getByRole('button',{name:'확인하고 진행',exact:true}).click();await expect(page.getByRole('button',{name:label,exact:true})).toHaveAttribute('aria-pressed','true');
 const actual=await state(page),fixture=await page.evaluate(async key=>(await import('./js/fixtures.js')).createFixture(key),key);
 expect(actual.mock).toEqual(fixture.mock);expect(actual.order).toEqual(fixture.order);expect(actual.offers).toEqual(fixture.offers);expect(actual.events).toEqual(fixture.events);expect(actual.schemaVersion).toBe(1);await page.reload();expect((await state(page)).mock.scenario).toBe(key);
});
