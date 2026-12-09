import {test,expect} from '@playwright/test';
test('corrupt completion revision is protected on reload, never settled',async({page})=>{
 await page.goto('./');
 const raw=await page.evaluate(async()=>{
  const {createFixture,deliveryInput}=await import('./js/fixtures.js');const {reduce}=await import('./js/reducer.js');
  let s=createFixture('unsafe-place');const oldId=s.order.deliveryEvidence.activeRevisionId;
  for(const action of [
   {type:'demo.resumeIssue',actorRole:'demo',actorId:'demo_controller',payload:{exceptionType:'RECOVERY_REQUIRED',acknowledged:true}},
   {type:'delivery.submitEvidence',actorRole:'carrier',actorId:'demo_carrier_01',payload:deliveryInput()}
  ]){const result=reduce(s,action);if(!result.ok)throw new Error(result.error.message);s=result.state;}
  const result=reduce(s,{type:'completion.request',actorRole:'carrier',actorId:'demo_carrier_01',payload:{evidenceRevisionId:s.order.deliveryEvidence.activeRevisionId}});if(!result.ok)throw new Error(result.error.message);s=result.state;
  s.order.completion.evidenceRevisionId=oldId;s.ui.lastRoute='#/completion';const bytes=JSON.stringify(s);localStorage.setItem('gagigo.prototype.v1',bytes);return bytes;
 });
 await page.reload();await expect(page.getByRole('alert')).toContainText('원본 보호');
 await expect(page.getByRole('button',{name:'배송 완료 확인',exact:true})).toHaveCount(0);
 await page.getByRole('button',{name:'캐리어 보기',exact:true}).click();
 expect(await page.evaluate(()=>localStorage.getItem('gagigo.prototype.v1'))).toBe(raw);
});
for(const raw of ['{"schemaVersion":9,"preserve":"bytes"}','{bad','{}'])test(`protected storage ${raw}`,async({page})=>{await page.addInitScript(raw=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('gagigo.prototype.v1',raw);sessionStorage.setItem('seeded','1');}},raw);await page.goto('./#/demo');await expect(page.getByRole('alert')).toContainText(/보호|지원하지/);await page.getByRole('button',{name:'전체 데모 재시작',exact:true}).click();await page.getByRole('button',{name:'확인하고 진행',exact:true}).click();expect(await page.evaluate(()=>localStorage.getItem('gagigo.prototype.v1'))).toBe(raw);await page.getByRole('button',{name:'저장값 초기화 후 시작',exact:true}).click();await page.getByRole('button',{name:'취소',exact:true}).click();expect(await page.evaluate(()=>localStorage.getItem('gagigo.prototype.v1'))).toBe(raw);await page.getByRole('button',{name:'저장값 초기화 후 시작',exact:true}).click();await page.getByRole('button',{name:'확인하고 진행',exact:true}).click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('gagigo.prototype.v1')).schemaVersion)).toBe(1);});
test('quota failure remains usable in memory; retry recovers',async({page})=>{await page.addInitScript(()=>{const original=Storage.prototype.setItem;window.restoreStorage=()=>Storage.prototype.setItem=original;Storage.prototype.setItem=function(k,v){if(k==='gagigo.prototype.v1')throw new DOMException('quota','QuotaExceededError');return original.call(this,k,v);};});await page.goto('./');await expect(page.getByRole('alert')).toContainText('저장 실패');await page.getByRole('button',{name:'캐리어 보기',exact:true}).click();await page.evaluate(()=>window.restoreStorage());await page.getByRole('button',{name:'저장 다시 시도',exact:true}).click();expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('gagigo.prototype.v1')).ui.activeRole)).toBe('carrier');});
