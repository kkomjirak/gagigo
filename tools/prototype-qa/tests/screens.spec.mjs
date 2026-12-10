import {test,expect} from '@playwright/test';import {screenCoverage} from '../../../docs/prototype/js/route-manifest.js';
async function seedScreen(page,row){
 await page.goto('./');
 await page.evaluate(async row=>{
  const {createFixture,offerInput,pickupInput,deliveryInput}=await import('./js/fixtures.js');const {reduce,paymentRefs}=await import('./js/reducer.js');
  const req={actorRole:'requester',actorId:'demo_requester_01'},car={actorRole:'carrier',actorId:'demo_carrier_01'},demo={actorRole:'demo',actorId:'demo_controller'},mock={actorRole:'mock',actorId:'demo_gateway'};
  const target=row.status;let s=createFixture(['PICKUP_MISMATCH','RECOVERY_REQUIRED'].includes(target)?row.fixture:target==='PAYMENT_FAILED'?'payment-failure':target==='DRAFT'?'happy':'no-offers');
  const go=(type,payload={},actor=req,key)=>{const r=reduce(s,{type,...actor,payload,...(key?{idempotencyKey:key}:{})});if(!r.ok)throw new Error(`${type}: ${r.error.message}`);s=r.state;};
  if(!['DRAFT','RECRUITING','PICKUP_MISMATCH','RECOVERY_REQUIRED'].includes(target)){
   if(s.order.status==='RECRUITING'){go('market.createOffer',offerInput(car.actorId),car);go('ui.switchCarrier',{carrierId:'demo_carrier_02'},demo);go('market.createOffer',offerInput('demo_carrier_02'),{...car,actorId:'demo_carrier_02'});go('ui.switchCarrier',{carrierId:car.actorId},demo);}
   if(!['OFFER_REVIEW'].includes(target) && s.order.status==='OFFER_REVIEW')go('market.approveOffer',{offerId:s.offers[0].id});
   if(!['OFFER_REVIEW','LOCKED'].includes(target)){go('payment.begin');const a=s.order.payment.attempts.at(-1);go(target==='PAYMENT_FAILED'?'payment.resolveFailure':'payment.resolveSuccess',paymentRefs(s),mock,a.idempotencyKey);}
   if(['PICKUP_EN_ROUTE','PICKUP_EVIDENCE','IN_TRANSIT','DELIVERY_EVIDENCE','COMPLETION_PENDING'].includes(target))go('pickup.begin',{},car);
   if(['PICKUP_EVIDENCE','IN_TRANSIT','DELIVERY_EVIDENCE','COMPLETION_PENDING'].includes(target))go('pickup.recordEvidence',pickupInput(),car);
   if(['IN_TRANSIT','DELIVERY_EVIDENCE','COMPLETION_PENDING'].includes(target))go('pickup.confirm',{},car);
   if(['DELIVERY_EVIDENCE','COMPLETION_PENDING'].includes(target))go('delivery.submitEvidence',deliveryInput(),car);
   if(target==='COMPLETION_PENDING')go('completion.request',{evidenceRevisionId:s.order.deliveryEvidence.activeRevisionId},car);
  }
  if(s.order.status!==target)throw new Error(`Expected ${target}, got ${s.order.status}`);
  s.ui.activeRole=row.actor;s.ui.activeCarrierId='demo_carrier_01';s.ui.lastRoute=row.canonical;localStorage.setItem('gagigo.prototype.v1',JSON.stringify(s));
 },row);
 await page.reload();await page.goto(`./${row.canonical}`);
}
for(const row of screenCoverage)test(`v0.2 screen ${row.screenId}: ${row.status}, ${row.expectedAction}`,async({page})=>{
 await seedScreen(page,row);await expect(page.getByTestId(row.testId)).toBeVisible();await expect(page.locator('h1')).toHaveCount(1);await expect(page.locator('main [data-screen]')).toHaveCount(1);await page.screenshot({path:test.info().outputPath(`screen-${row.screenId}.png`),fullPage:true});
 const act=(name)=>page.getByRole('button',{name,exact:true}),state=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('gagigo.prototype.v1')));
 switch(row.screenId){
 case '01':await expect(act('요청 등록')).toBeDisabled();await page.getByRole('link',{name:'새 배송 시작',exact:true}).click();await expect(page.getByTestId('screen-02')).toBeVisible();break;
 case '02':await expect(page.getByRole('tab',{name:'보내는 곳',exact:true})).toHaveAttribute('aria-selected','true');await expect(page.getByRole('tab',{name:'받는 곳',exact:true})).toHaveAttribute('aria-selected','false');await expect(act('지도에서 선택')).toBeVisible();await expect(act('현재 위치')).toBeDisabled();await expect(page.getByText('현재 위치 연결은 이 검토 범위에 포함되지 않습니다.',{exact:true})).toBeVisible();await expect(act('이 위치로 선택')).toBeDisabled();expect((await page.locator('[data-map-stage]').boundingBox()).height).toBeGreaterThanOrEqual(264);await expect(page.locator('[data-map-summary]')).toContainText('보내는 곳:');await expect(page.getByLabel('보내는 지역',{exact:true})).toBeEnabled();await expect(page.getByLabel('받는 곳 상세 (합성)',{exact:true})).toBeEditable();await page.getByLabel('수령인 연락 대상 라벨',{exact:true}).fill('DEMO 화면 02');await act('다음 단계').click();expect((await state()).order.request.recipientContact.label).toBe('DEMO 화면 02');break;
 case '03':await act('합성 물품 사진 추가').click();expect((await state()).order.request.photoPreviews.length).toBe(2);break;
 case '04':await page.getByLabel('수량',{exact:true}).fill('0');await act('다음 단계').click();await expect(page.locator('[aria-invalid=true]').first()).toBeFocused();break;
 case '05':await page.getByLabel('합성 포장 상태를 확인했습니다',{exact:true}).uncheck();await act('최종 검토').click();await expect(page.getByRole('alert')).toContainText('확인');break;
 case '06':await page.getByLabel('전달 방식',{exact:true}).selectOption('unattended');await act('최종 검토').click();await expect(page.getByRole('alert')).toContainText('사전 동의');break;
 case '07':await page.getByLabel('자동차 제안 상한 (원)',{exact:true}).fill('1');await act('최종 검토').click();await expect(page.getByRole('alert')).toContainText('상한');break;
 case '08':await expect(act('요청 등록')).toBeDisabled();await page.getByLabel('단계별 정보 공개를 확인했습니다').check();await act('요청 등록').click();expect((await state()).order.status).toBe('RECRUITING');break;
 case '09':await expect(page.getByText('아직 도착한 제안이 없어요')).toBeVisible();await page.getByRole('link',{name:'데모',exact:true}).click();await act('모집 오류 표시').click();await page.getByRole('link',{name:'거래 화면 열기',exact:true}).click();await act('다시 시도').click();await expect(page.getByText('아직 도착한 제안이 없어요')).toBeVisible();break;
 case '10':await expect(page.getByTestId('screen-10')).toContainText('72%');await page.getByRole('link',{name:'제안 작성',exact:true}).click();await expect(page.getByTestId('screen-11')).toBeVisible();break;
 case '11':await page.getByLabel('제안 금액 (합성 원)',{exact:true}).fill('99999');await act('제안 보내기').click();await expect(page.getByRole('alert')).toContainText('상한');await page.getByLabel('제안 금액 (합성 원)',{exact:true}).fill('14000');await act('제안 보내기').click();expect((await state()).offers).toHaveLength(1);break;
 case '12':await page.locator('[data-offer]').first().getByRole('button',{name:'보류',exact:true}).click();expect((await state()).offers[0].status).toBe('HELD');await page.locator('[data-offer]').first().getByRole('button',{name:'승인',exact:true}).click();expect((await state()).offers[1].status).toBe('BLOCKED');break;
 case '13':await act('Mock 결제 시작').click();await expect(page.getByTestId('screen-15')).toBeVisible();break;
 case '14':await act('새 attempt로 재시도').click();await expect(page.getByTestId('screen-15')).toBeVisible();break;
 case '15':await expect(page.getByTestId('screen-15')).toContainText('DEMO 합정 샘플길');expect(await page.locator('#app').evaluate(n=>n.outerHTML.includes('DEMO 성수 샘플길'))).toBe(false);break;
 case '16':await act('픽업 증빙 기록').click();expect((await state()).order.status).toBe('PICKUP_EVIDENCE');break;
 case '17':await act('인수 확인 · 배송 시작').click();expect((await state()).order.disclosure.grant).toBe('PICKUP_CONFIRMED');break;
 case '18':case '21':await act('문제 해결 재개 (데모)').click();await act('확인하고 진행').click();expect((await state()).order.settlement).toBeNull();break;
 case '19':await act('위치 문제 신고').click();await act('확인하고 진행').click();await expect(page.getByTestId('tracking-panel')).toContainText('위치 공유 중단');break;
 case '20':await act('요청자에게 완료 확인 요청').click();expect((await state()).order.completion.status).toBe('PENDING');break;
 case '22':await act('배송 완료 확인').click();await act('확인하고 진행').click();expect((await state()).order.status).toBe('SETTLED');break;
 }
});
test('manifest has independent baseline',()=>expect(screenCoverage.map(x=>x.screenId).sort()).toEqual(Array.from({length:22},(_,i)=>String(i+1).padStart(2,'0'))));
test('request steps expose all seven sections with labels and validation',async({page})=>{await page.goto('./#/request/step/1');await expect(page.getByTestId('screen-02')).toBeVisible();await page.getByLabel('보내는 곳 상세 (합성)',{exact:true}).fill('');await page.getByRole('button',{name:'다음 단계',exact:true}).click();await expect(page.locator('[aria-invalid=true]')).toBeFocused();await page.getByLabel('보내는 곳 상세 (합성)',{exact:true}).fill('DEMO 합정 가상 장소');await page.getByRole('button',{name:'다음 단계',exact:true}).click();for(const id of ['03','04'])await expect(page.getByTestId(`screen-${id}`)).toBeVisible();await page.getByRole('button',{name:'다음 단계',exact:true}).click();for(const id of ['05','06','07'])await expect(page.getByTestId(`screen-${id}`)).toBeVisible();});
