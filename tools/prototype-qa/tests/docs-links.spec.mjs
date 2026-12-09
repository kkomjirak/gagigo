import {test,expect} from '@playwright/test';

const wireframe='product/wireframes/GAGIGO_mobile_wireframes_v0.2.html';

test('local index click enters the prototype home with relative resources',async({page},testInfo)=>{
 const errors=[],responses=[];
 page.on('pageerror',error=>errors.push(error.message));
 page.on('response',response=>responses.push({url:response.url(),status:response.status()}));
 await page.setViewportSize({width:320,height:844});
 const entry=await page.goto('../');
 expect(entry.status()).toBe(200);
 const link=page.getByRole('link',{name:'인터랙티브 프로토타입 시작',exact:true});
 await expect(link).toHaveAttribute('href','./prototype/#/home');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.screenshot({path:testInfo.outputPath('local-entry-320.png'),fullPage:true});
 await link.focus();
 await link.press('Enter');
 await expect(page).toHaveURL(/\/docs\/prototype\/#\/home$/);
 await expect(page.getByRole('heading',{name:'가던 길에, 가지고',exact:true})).toBeFocused();
 await expect(page.getByRole('link',{name:'새 배송 시작',exact:true})).toBeVisible();
 await expect(page.locator('main [data-screen="home"]')).toBeVisible();
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 expect(errors).toEqual([]);
 expect(responses.filter(response=>response.status>=400)).toEqual([]);
 await page.screenshot({path:testInfo.outputPath('prototype-home-320.png'),fullPage:true});
 await testInfo.attach('HTTP-responses',{body:JSON.stringify(responses,null,2),contentType:'application/json'});
});

for(const board of ['', 'A','B','C']){
 test(`local index preserves clickable v0.2 ${board || 'all 22 screens'}`,async({page})=>{
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('../');
  const destination=wireframe+(board?`?board=${board}`:'');
  const link=page.locator(`a[href="${destination}"]`);
  await Promise.all([
   page.waitForResponse(response=>response.url().endsWith(destination)&&response.status()===200),
   link.click(),
  ]);
  expect(new URL(page.url()).pathname).toBe(`/docs/${wireframe}`);
  expect(new URL(page.url()).search).toBe(board?`?board=${board}`:'');
  await expect(page).toHaveTitle('GAGIGO · Mobile Wireframes v0.2');
  await expect(page.locator('.screen-wrap')).toHaveCount(22);
  await expect(page.locator('.board:visible')).toHaveCount(board?1:3);
  if(board)await expect(page.locator(`#board-${board}`)).toBeVisible();
  expect(errors).toEqual([]);
 });
}
