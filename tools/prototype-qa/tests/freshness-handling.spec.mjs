import {test,expect} from '@playwright/test';

test('freshness handling stays optional, persists, and is shown in Korean',async({page})=>{
 await page.goto('./#/request/step/3');
 const freshness=page.getByLabel('신선도 유지',{exact:true});
 await expect(freshness).toBeVisible();
 await expect(freshness).not.toBeChecked();

 await freshness.check();
 await page.reload();
 await expect(page.getByLabel('신선도 유지',{exact:true})).toBeChecked();

 await page.getByRole('button',{name:'최종 검토',exact:true}).click();
 await expect(page.getByText('취급 조건',{exact:true})).toBeVisible();
 await expect(page.locator('dd').filter({hasText:'신선도 유지'})).toBeVisible();
 expect(await page.locator('body').innerText()).not.toContain('freshness');

 await page.getByLabel('단계별 정보 공개를 확인했습니다',{exact:true}).check();
 await page.getByRole('button',{name:'요청 등록',exact:true}).click();
 await page.getByRole('button',{name:'캐리어 보기',exact:true}).click();
 await page.goto('./#/market');
 await expect(page.getByText(/취급: .*신선도 유지/)).toBeVisible();
 expect(await page.locator('body').innerText()).not.toContain('freshness');

 await page.goto('./#/demo');
 await page.getByRole('button',{name:'전체 데모 재시작',exact:true}).click();
 await page.getByRole('button',{name:'확인하고 진행',exact:true}).click();
 await page.goto('./#/request/step/3');
 await expect(page.getByLabel('신선도 유지',{exact:true})).not.toBeChecked();
});
