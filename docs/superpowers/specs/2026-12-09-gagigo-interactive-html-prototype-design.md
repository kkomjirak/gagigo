# GAGIGO 인터랙티브 HTML 프로토타입 설계

- 상태: 구현 전 설계
- 기준일: 2026-12-09
- 기준 문서: `PROJECT_CONTEXT.md`, `MEMORY.md`, `PRODUCT.md`
- 시각 기준: `docs/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html` 및 `_notes.md`
- 범위: GitHub Pages에서 실행되는 합성 데이터 기반의 작은 정적 웹 앱 설계. 이 문서는 UI 코드나 배포 변경을 포함하지 않는다.

## 1. Intent

현재 v0.2는 3개 보드에 22개의 고정 프레임을 병렬로 전시하는 정적 검토 자료다. 후속 프로토타입은 이를 한 번에 하나의 모바일 화면만 보여 주는 **Operate surface**로 바꾼다. 사용자는 요청자/캐리어 보기 역할을 전환하고, 동일 주문에 대해 클릭·입력·상태 전환·새로고침 복원을 체험한다.

권위 있는 제품 모델은 요청자–캐리어 1:1 경로 동행 배송이다. 수령인은 요청서의 연락 대상이며 독립 거래 당사자, 사전 승인자, 별도 계정, PIN/QR 검증 주체가 아니다. 모든 사람·주소·사진·가액·결제·좌표·ETA는 합성 데모 데이터다.

### 성공 기준

1. 하나의 `order` 레코드가 요청자와 캐리어 역할 전환 뒤에도 동일한 상태와 이력을 보인다.
2. 요청 작성부터 요청자 완료 확인과 Mock 정산까지의 주 흐름 및 결제 실패·픽업 불일치·위치 문제·안전한 장소 없음의 복구 흐름을 실행할 수 있다.
3. v0.2의 22개 화면이 route/state/action으로 빠짐없이 연결된다.
4. 앱은 서버·빌드 도구·외부 SDK 없이 GitHub Pages에서 정적 파일로 동작한다.
5. 기존 v0.1/v0.2 와이어프레임 파일은 수정하거나 삭제하지 않는다.

### Non-goals와 Anti-goals

- 실제 주문, 실결제, 실위치, 실제 연락처/사진/개인정보, 서버, 로그인, 자동 매칭, 운영 도구는 만들지 않는다.
- 수령인 승인, 3자 채팅, 가격 흥정/역제안, PIN/QR 필수 단계는 만들지 않는다.
- 데모 수치로 가격·수수료·보험·법률·분쟁 정책을 확정하거나 실제 서비스처럼 보이게 하지 않는다.
- 실패를 자동 완료, 자동 정산, 자동 주소 공개로 바꾸지 않는다.

## 2. 결정 및 제약

| 항목 | 결정 |
|---|---|
| 제품 형태 | 모바일 우선 단일 화면 static web app |
| 실행 | Vanilla HTML + CSS + JavaScript ES modules |
| 게시 | `main`의 `/docs` GitHub Pages; SPA hash route 사용 |
| 화면 원칙 | 런타임에 한 화면만 렌더; 데스크톱은 중앙 앱 셸 |
| 데이터 | 결정론적 합성 fixture와 versioned localStorage |
| 역할 | requester / carrier 보기 전환; recipient는 연락 대상 문자열 |
| 거래 | 주문당 선택 캐리어는 최대 1명; 합의 금액은 잠금 후 불변 |
| 결제 | Mock escrow 결과(success/failure/unknown), 실제 금전 이동 없음 |
| 위치 | 정해진 합성 텍스트/경로 단계, GPS/지도 API 없음 |
| 사진 | placeholder thumbnail과 합성 메타데이터; 파일을 외부에 업로드하지 않음 |
| 정책 | 금액·시간·수수료·보장·법률 정책은 미확정/합성값으로만 표기 |

### 접근법 비교와 선택

| 접근 | 장점 | 이 작업에서의 한계 | 결론 |
|---|---|---|---|
| 단일 HTML 파일 | 즉시 열기 쉽고 공유가 단순 | route, 상태 머신, fixture, 검증 경계가 한 파일에 얽혀 회귀 위험이 큼 | 보류; v0.2 정적 보드에는 적합하지만 앱에는 부적합 |
| 작은 정적 웹 앱 | 파일별 책임 분리, 브라우저 기본 API만 사용, Pages 호환, 데모 초기화 용이 | 프레임워크의 자동 상태/라우팅은 없음 | **선택** |
| React | 컴포넌트·상태 생태계가 풍부 | 의존성 설치와 build output이 필요하고, 현재 작은 합성 prototype의 운영 비용 대비 과함 | 향후 복잡도 증가 시 재검토 |

선택 이유: 사용자가 명시한 `HTML + CSS + JavaScript modules`, 무빌드·무서버·GitHub Pages 조건을 만족하면서도 역할 공유 상태, hash routing, fixture 복구, 접근성 상태를 책임 단위로 나눌 수 있다.

## 3. Information Architecture와 Operate Surface

### 3.1 최상위 IA

- `홈`: 현재 주문의 상태, 역할별 다음 행동, 역할 전환, 데모 초기화.
- `요청`: 7단계 폼과 최종 검토. draft일 때만 편집 가능.
- `거래`: 모집/제안/선택/잠금/Mock 결제/매칭 확정.
- `배송`: 픽업·불일치·위치/ETA·완료 증빙·회수/문제·요청자 확인/정산.
- `도움말/데모`: 모든 데이터가 합성 데이터라는 경계, 키보드 도움말, 다시 시작.

모바일에서는 현재 route의 한 장면과 필요한 bottom navigation만 표시한다. 데스크톱은 넓은 캔버스 중앙의 최대 폭 앱 셸(예: 430–480 CSS px)만 보이며, v0.2 같은 고정 폭 다중 보드나 가로 스크롤을 사용하지 않는다.

### 3.2 App shell

- `header`: 뒤로가기, 현재 섹션 제목, `프로토타입 데이터` 배지, 역할 전환 버튼.
- `main`: route별 단일 화면. 주요 제목은 하나의 `h1`, 보조 섹션은 순서 있는 heading을 사용.
- `bottom nav`: 홈/요청/거래/배송. 현재 사용할 수 없는 탭은 비활성 이유를 텍스트와 함께 제공하거나 현재 상태의 안내 화면으로 연다.
- `sticky action region`: 작은 화면에서 한 개의 주요 CTA를 뷰포트 하단에 고정하되, 콘텐츠 bottom padding으로 가림을 방지한다.
- `global live region`: 저장 완료, 역할 전환, 성공/복구 알림을 `aria-live="polite"`로 전달한다.

### 3.3 역할 전환 모델

역할 전환은 인증이나 별도 데이터 복제가 아니다. `ui.activeRole`만 바꾸며 `order`, `offers`, `events`는 그대로 유지한다.

| 상태 | 요청자 보기 | 캐리어 보기 |
|---|---|---|
| draft | 요청 작성/수정 | 참여 가능한 요청 없음 안내 |
| recruiting | 제안 수와 비교 CTA | 콜 카드 및 제안 CTA |
| offer review | 승인/보류/거절 | 자신의 제안 상태와 철회 안내 |
| locked/payment | 결제/재시도 | 선택됨 및 잠금 대기 안내 |
| matched/pickup | 픽업 진행 확인 | 픽업지 이동/증빙 기록 |
| in transit | ETA/텍스트 위치/문제 신고 | 배송 상태 갱신/문제 신고 |
| delivery evidence | 완료 증빙 검토/확인 | 증빙 제출/회수 요청 |
| completed/settlement | 완료 및 정산 요약 | 정산 요약 |

수령인 연락 대상은 요청 폼의 `recipientContact` 필드로만 남는다. 수령인에게 할당되는 route, role switch, 승인 CTA, PIN/QR route, 채팅방은 없다.

## 4. 주문 상태 모델과 전이 규칙

### 4.1 주 상태

```text
DRAFT
  -> RECRUITING
  -> OFFER_REVIEW
  -> LOCKED
  -> PAYMENT_PENDING
  -> MATCHED
  -> PICKUP_EN_ROUTE
  -> PICKUP_EVIDENCE
  -> IN_TRANSIT
  -> DELIVERY_EVIDENCE
  -> COMPLETION_PENDING
  -> SETTLED
```

정상 흐름 외 분기는 다음과 같다.

```text
PAYMENT_PENDING --mock failure--> PAYMENT_FAILED --retry--> PAYMENT_PENDING
PAYMENT_PENDING --lock expiry/cancel--> OFFER_REVIEW
PICKUP_EVIDENCE --mismatch/refuse--> PICKUP_MISMATCH (escrow hold)
IN_TRANSIT --location interrupted--> LOCATION_ATTENTION
DELIVERY_EVIDENCE --unsafe place--> RECOVERY_REQUIRED
COMPLETION_PENDING --requester rejects/report--> DELIVERY_ATTENTION
```

`PICKUP_MISMATCH`, `LOCATION_ATTENTION`, `RECOVERY_REQUIRED`, `DELIVERY_ATTENTION`은 완료나 정산으로 자동 이동할 수 없다. 해당 상태에는 종료 여부, 잠긴/보류된 자원, 가능한 다음 행동을 명시한다. 데모에서는 사용자가 fixture action으로 정상 흐름에 복귀하거나 데모를 재시작한다.

### 4.2 전이 표

| 현재 상태 | 행위자 | 이벤트 | 선행 조건 | 다음 상태 | 금지/보호 규칙 |
|---|---|---|---|---|---|
| DRAFT | 요청자 | `submitRequest` | 필수 폼 유효 | RECRUITING | 제출 전에는 제안·결제 불가 |
| RECRUITING | 캐리어 | `createOffer` | 합성 콜 조건 충족 | OFFER_REVIEW | 캐리어당 활성 제안 1개 |
| OFFER_REVIEW | 요청자 | `approveOffer` | 활성 제안 선택 | LOCKED | 다른 제안은 선택 불가 상태로 표시 |
| OFFER_REVIEW | 요청자 | `holdOffer` | 활성 제안 | OFFER_REVIEW | 금액/상태 변경 없음 |
| OFFER_REVIEW | 요청자 | `rejectOffer` | 활성 제안 | RECRUITING 또는 OFFER_REVIEW | 거절 이유는 선택적 합성 메모 |
| LOCKED | 요청자 | `startMockPayment` | 잠금 미만료 | PAYMENT_PENDING | 선택 캐리어·합의가 고정 |
| PAYMENT_PENDING | Mock gateway | `success` | idempotency key 일치 | MATCHED | 픽업 주소 공개 시작 |
| PAYMENT_PENDING | Mock gateway | `failure` | idempotency key 일치 | PAYMENT_FAILED | 잠금 잔여시간 유지, 매칭 미확정 |
| PAYMENT_FAILED | 요청자 | `retryPayment` | 잠금 미만료 | PAYMENT_PENDING | 동일 거래/금액 사용 |
| MATCHED | 캐리어 | `startPickup` | 선택 캐리어 | PICKUP_EN_ROUTE | 목적지 상세 주소 미공개 |
| PICKUP_EN_ROUTE | 캐리어 | `recordPickupEvidence` | 사진/수량/외관/시간 fixture | PICKUP_EVIDENCE | 증빙 없이 배송 시작 불가 |
| PICKUP_EVIDENCE | 캐리어 | `confirmPickup` | 등록 일치 | IN_TRANSIT | 전달 주소 공개, 위치 활성 |
| PICKUP_EVIDENCE | 캐리어 | `reportMismatch`/`refusePickup` | 불일치 fixture | PICKUP_MISMATCH | 결제는 보류, 완료/정산 금지 |
| IN_TRANSIT | 캐리어 | `submitDeliveryEvidence` | 활성 배송 | DELIVERY_EVIDENCE | 활성 배송 외 위치 표시 금지 |
| IN_TRANSIT | 어느 역할 | `reportLocationIssue` | 위치 오류 fixture | LOCATION_ATTENTION | 완료/정산 금지 |
| DELIVERY_EVIDENCE | 캐리어 | `reportUnsafePlace` | 안전한 장소 없음 | RECOVERY_REQUIRED | 비대면 완료 처리 금지 |
| DELIVERY_EVIDENCE | 캐리어 | `requestCompletion` | 완료 사진/연락 시도/사유 | COMPLETION_PENDING | 요청자 확인 전 정산 금지 |
| COMPLETION_PENDING | 요청자 | `confirmCompletion` | 증빙 존재 | SETTLED | Mock 정산 요약 생성 |
| COMPLETION_PENDING | 요청자 | `reportProblem` | 합성 문제 선택 | DELIVERY_ATTENTION | 정산 보류 |

### 4.3 거래 불변식

1. `order.id`는 역할 전환, hash route 변경, 새로고침 후에도 바뀌지 않는다.
2. 단일 주문에는 `selectedOfferId`가 최대 하나다.
3. `LOCKED` 이후 `agreedAmountWon`, `selectedCarrierId`, `lockVersion`은 잠금 해제 전까지 바뀌지 않는다.
4. `MATCHED`는 Mock payment의 명시적 `success`로만 진입한다.
5. 정확한 픽업 주소는 `MATCHED`부터, 정확한 전달 주소는 `IN_TRANSIT`부터 조건부 렌더링한다.
6. 위치 timeline은 `IN_TRANSIT`에서만 활성이고, 완료·취소·문제/회수 상태에서는 마지막 위치 대신 종료 문구만 보여 준다.
7. `SETTLED`는 요청자 `confirmCompletion` 이후에만 진입한다.
8. 역할 전환은 UI 관점만 바꾸며 주문의 참여자·상태·이력·금액을 바꾸지 않는다.

## 5. 요청 폼과 Validation Contract

### 5.1 Form sections

| 단계 | 필드 | 입력/표현 | 최소 validation |
|---|---|---|---|
| 1 경로 | `pickupArea`, `pickupAddress`, `deliveryArea`, `deliveryAddress` | 합성 주소 텍스트/선택값 | 양쪽 지역과 주소 필수; 동일 주소 경고 |
| 1 연락 대상 | `recipientContact.label`, `recipientContact.note` | 이름/앱 내 연락 대상 메모 | 이름 또는 식별 라벨 필수; 계정 초대 없음 |
| 2 물품 | `itemName`, `itemCategory`, `photoPreviews` | 텍스트, category, 최대 3개 합성 preview | 이름 2–60자, 사진은 합성 fixture ID만 허용 |
| 2 가액 | `declaredValueWon`, `valueEvidencePreview` | 원 단위 정수, 합성 증빙 preview | 0 이상의 정수; 증빙 유무는 fixture로만 표시, 캐리어 비공개 |
| 2 크기 | `sizePreset`, `dimensionsCm`, `weightKg`, `quantity`, `soloCarry` | 선택/chip/숫자 | 수량 1 이상, 무게 양수, 직접 입력 치수는 모두 양수 |
| 3 취급 | `handlingTags`, `restrictedGoodsConfirmed`, `packagingConfirmed` | 다중 태그/체크 | 금지품목 확인 및 포장 확인 필수 |
| 3 기한 | `deadline`, `contactBeforeArrival`, `dropoffPreference` | 합성 날짜/시간, checkbox/radio | 미래 fixture 시간, 비대면이면 사전 동의/장소 설명 필요 |
| 3 수단 | `transportModes`, `offerCapsWon` | 다중 선택, 수단별 범위·상한 | 최소 1개 수단, 상한은 범위 최대보다 작지 않음 |
| 4 검토 | `disclosureAcknowledged`, `syntheticAcknowledged` | checkbox | 두 동의 모두 true여야 제출 활성 |

### 5.2 검증 표현

- submit 시 첫 오류로 포커스를 이동하고 오류 요약을 form 맨 위 `role="alert"`에 제공한다.
- 각 invalid control은 `aria-invalid="true"`, 연결된 오류 ID는 `aria-describedby`를 사용한다.
- disabled CTA에는 필요한 다음 입력을 명시한다. disabled만으로 이유를 숨기지 않는다.
- 숫자 값은 locale 표시(예: `14,000원`)와 내부 정수 won을 분리한다. 부동소수 가격을 저장하지 않는다.
- 실제 주소 자동완성, 연락처 접근, 파일 업로드, 카메라 API를 호출하지 않는다.

## 6. 데이터 스키마와 localStorage

### 6.1 저장 키와 envelope

키: `gagigo.prototype.v1`

```json
{
  "schemaVersion": 1,
  "savedAt": "2026-12-09T10:00:00.000Z",
  "fixtureVersion": "2026-12-09",
  "ui": {
    "activeRole": "requester",
    "lastRoute": "#/home",
    "dismissedHints": []
  },
  "order": {},
  "offers": [],
  "events": [],
  "mock": {
    "paymentScenario": "success",
    "locationScenario": "normal"
  }
}
```

- `savedAt`는 디버그/표시에만 사용하고 만료 판단의 권위 있는 실제 시간으로 사용하지 않는다.
- 도메인 state가 바뀌는 event는 reducer가 유효성 검사한 뒤 원자적으로 envelope 전체를 저장한다.
- 저장 실패(`QuotaExceededError`, private mode 등)는 메모리 state를 유지하고 지속 저장 실패 배너 및 `다시 시도`/`데모 재시작`을 제공한다.

### 6.2 핵심 엔터티

```text
PrototypeState
  ui: { activeRole, lastRoute, toast, modal }
  order: Order
  offers: Offer[]
  events: Event[]
  mock: { paymentScenario, locationScenario }

Order
  id, requesterId, recipientContact, status, request, selectedOfferId,
  agreedAmountWon, lock, payment, disclosure, pickupEvidence,
  deliveryEvidence, completion, settlement

Offer
  id, orderId, carrierId, transportMode, amountWon,
  pickupEtaMinutes, deliveryEtaMinutes, status, createdAt

Event
  id, type, actorRole, occurredAt, payloadSummary
```

`Order.request`는 5.1의 form 값을 가진다. `Order.disclosure`는 `pickupExactVisibleToCarrier`, `deliveryExactVisibleToCarrier`, `trackingActive`를 reducer가 계산한 파생 값으로 저장하거나 렌더 직전에 계산한다. 사용자가 직접 토글할 수 없다.

### 6.3 fixture

- 고정 합성 ID: `demo_requester_01`, `demo_carrier_01`, `demo_carrier_02`, `demo_order_01`.
- 합성 주소는 “합정동 인근”, “성수동 인근”과 명확히 fake/demo임을 표시하는 샘플 상세 문자열만 사용한다.
- fixture scenario: `happy`, `no-offers`, `payment-failure`, `payment-unknown`, `pickup-mismatch`, `location-interrupted`, `unsafe-place`, `completion-problem`.
- 금액은 정수 won, 이동/ETA는 정수 minutes, 수수료는 “합성 예시·정책 미확정” 라벨과 함께만 보여 준다.
- 사진은 data URL 대용량 저장을 피한다. 색상 블록/아이콘과 fixture ID 또는 작은 번들 SVG만 사용한다.

### 6.4 복원, migration, reset

1. 초기 로드에 저장값이 없으면 `PrototypeFixtures.create('happy')`를 쓴다.
2. JSON parse 실패, schemaVersion 불일치, 엔터티 validation 실패 시 원본을 실행하지 않는다. 안전한 새 fixture를 만들고 `저장된 데모를 복구할 수 없어 새 데모로 시작했습니다`를 표시한다.
3. 향후 schema migration은 `migrate(fromVersion, raw)`를 명시적으로 추가한다. 알 수 없는 미래 버전은 덮어쓰지 않고 사용자에게 초기화 동의를 요구한다.
4. `데모 재시작`은 현재 fixture로 state를 재생성한다. `저장된 데모 초기화`는 확인 dialog 뒤 키를 지우고 기본 happy fixture를 쓴다.
5. hash route와 activeRole을 저장하되, 권한상 불가능한 route면 유효한 상태 요약 route로 fallback한다.

## 7. Routing, Deep Link, Back, Recovery

### 7.1 Hash routes

GitHub Pages의 새로고침 404를 피하기 위해 `#` 뒤에서만 route를 해석한다.

| Route | 목적 | 없는/불가 state일 때 |
|---|---|---|
| `#/home` | 현재 상태·다음 CTA·역할 전환 | 기본 route |
| `#/request/step/1` … `#/request/step/4` | 요청 폼 | draft가 아니면 검토 화면과 수정 불가 이유 |
| `#/request/review` | 최종 검토 | draft 이외면 order summary |
| `#/market` | 모집/콜/제안 | 모집 전이면 요청 완료 안내; 매칭 후 거래 요약 |
| `#/offer/:offerId` | 제안 상세 | 없는 ID면 market + not-found alert |
| `#/payment` | 잠금/Mock 결제 | locked/payment 상태 외에는 거래 요약 |
| `#/match` | 결제 성공/정보 공개 | matched 이후 배송 요약 |
| `#/pickup` | 픽업 이동/증빙/불일치 | matched/pickup 상태 외에는 배송 요약 |
| `#/tracking` | 텍스트 위치/ETA | in-transit 외에는 위치 비활성 안내 |
| `#/delivery` | 도착 증빙/회수/문제 | delivery 상태 외에는 배송 요약 |
| `#/completion` | 요청자 확인/Mock 정산 | completion/settled 상태 외에는 거래 요약 |
| `#/demo` | scenario 선택 및 reset | 항상 접근 가능 |

route에는 실제 주소, 금액 증빙, 연락 대상, 토큰을 넣지 않는다. `?role=carrier`는 지원하지 않으며 역할은 명시적 UI action/저장값으로만 바꾼다.

### 7.2 History policy

- route 변경은 `history.pushState`; 같은 form 단계의 유효성 메시지나 toast는 route를 추가하지 않는다.
- Browser Back은 이전 hash route로 이동한다. 더 이상 history가 없으면 `#/home`으로 보낸다.
- 되돌리기 위험이 있는 도메인 action(승인, 결제, 픽업 확인, 완료 확인)은 browser Back으로 상태를 역전하지 않는다. back은 이전 화면으로만 이동하고, 변경된 상태를 정확히 보여 준다.
- 파괴적 action(초기화, 픽업 거절, 회수 필요 신고, 문제 신고)은 명확한 결과와 복구 불가/보류 문구가 있는 confirm dialog를 사용한다.

## 8. 22개 기존 화면 매핑

| v0.2 | 기존 핵심 | interactive route/state | 사용자 action / 구현 메모 |
|---:|---|---|---|
| 01 | 새 배송 시작·disabled CTA | `#/home`, DRAFT | `새 배송 시작`; 필수 입력 전 disabled 이유 표시 |
| 02 | 보내는 곳·받는 곳·수령인 연락 대상 | `#/request/step/1`, DRAFT | 주소/연락 대상 입력; 수령인 승인 route 없음 |
| 03 | 물품·사진·가액/증빙 | `#/request/step/2`, DRAFT | 합성 preview 선택, 가액 증빙 캐리어 비공개 |
| 04 | 크기·무게·수량 | `#/request/step/2`, DRAFT | preset + 상세 치수 validation |
| 05 | 취급 주의·포장 확인 | `#/request/step/3`, DRAFT | tag/checkbox validation |
| 06 | 기한·비대면·요청사항 | `#/request/step/3`, DRAFT | 비대면 동의/안전 장소 설명 포함 |
| 07 | 복수 이동수단·범위 | `#/request/step/3`, DRAFT | 최소 한 수단과 수단별 상한 |
| 08 | 최종 검토·동의·등록 | `#/request/review`, DRAFT | submit → RECRUITING |
| 09 | 모집 빈/로딩/오류 | `#/market`, RECRUITING | fixture로 empty/loading/error; 새로고침/재시도 |
| 10 | 캐리어용 콜 카드 | `#/market`, RECRUITING + carrier | 대략 지역/거리/중첩/조건/상한만 공개 |
| 11 | 캐리어 제안 | `#/offer/new`, RECRUITING + carrier | 수단·금액·픽업/배송 ETA 제출 |
| 12 | 요청자 제안 비교 | `#/market`, OFFER_REVIEW + requester | 승인/보류/거절; 흥정/역제안 없음 |
| 13 | 거래 잠금·에스크로 | `#/payment`, LOCKED | Mock 결제 시작; 남은 시간은 합성/명시적 |
| 14 | 결제 실패·재시도 | `#/payment`, PAYMENT_FAILED | retry 또는 잠금 해제/다른 제안 선택 |
| 15 | 결제 성공·매칭 | `#/match`, MATCHED | 픽업 상세 주소 공개와 다음 행동 |
| 16 | 픽업지 이동·단계 공개 | `#/pickup`, PICKUP_EN_ROUTE | 캐리어 픽업지 이동; 전달 주소 계속 숨김 |
| 17 | 픽업 증빙 | `#/pickup`, PICKUP_EVIDENCE | 사진 preview/시간/수량/외관/연락 기록 |
| 18 | 불일치·픽업 거절 | `#/pickup`, PICKUP_MISMATCH | 무불이익이라는 운영 확정 표현 대신 “데모: 픽업 거절·신고, 결제 보류” |
| 19 | 배송 위치·지도/텍스트 | `#/tracking`, IN_TRANSIT | 텍스트 대안이 동등 정보; 위치 문제 신고 |
| 20 | 도착·완료 증빙·비대면 | `#/delivery`, DELIVERY_EVIDENCE | 사진/연락 시도/사유 제출 |
| 21 | 안전 장소 없음·회수 | `#/delivery`, RECOVERY_REQUIRED | 완료 금지, 회수/재배송 판단 요청; 정책 미확정 표기 |
| 22 | 완료 확인·정산 | `#/completion`, COMPLETION_PENDING/SETTLED | 요청자 명시 확인 후 Mock 수수료/정산 요약 |

## 9. Visual System 및 UI 상태

### 9.1 구현 전 토큰 제안

기존 v0.2와 일치하는 semantic token 이름을 쓰고, raw hex/spacing을 component에 산재시키지 않는다.

```css
:root {
  --color-action-primary: #5D14FE;
  --color-action-next: #FAB310;
  --color-ink: #221E27;
  --color-muted: #68616F;
  --color-border: #D5CFD9;
  --color-surface: #FFFFFF;
  --color-canvas: #F4F1F5;
  --color-danger: #A33738;
  --color-success: #176A48;
  --color-focus: #1D5FD1;
  --space-1: .25rem; --space-2: .5rem; --space-3: .75rem;
  --space-4: 1rem; --space-5: 1.25rem; --space-6: 1.5rem; --space-8: 2rem;
  --radius-sm: .625rem; --radius-md: 1rem; --radius-lg: 1.5rem;
  --touch-min: 44px; --touch-primary: 48px;
}
```

보라색은 확정/주요 진행 action, 앰버는 지금 해야 할 다음 행동에 제한한다. danger/success/muted 상태는 텍스트·아이콘·배지와 함께 쓰며 색상만으로 뜻을 전달하지 않는다. 대비는 구현 시 normal text 4.5:1 이상, large text 3:1 이상을 자동/수동 검사한다.

### 9.2 공통 interactive states

각 Button, input, card, tab은 최소 다음을 가진다.

- `default`, `hover`(pointer 환경만), `active`, `focus-visible`, `disabled`, `aria-disabled` 설명.
- pointer target은 44px 이상; primary CTA는 48px.
- focus ring은 배경과 분리되는 3px 토큰 기반 outline이며 outline 제거 금지.
- loading 중 action은 중복 클릭을 막되 진행 중 텍스트와 live region을 제공한다.
- disabled를 링크/버튼 모양만으로 표현하지 말고, 요구 전제조건을 인접 텍스트로 알려 준다.

### 9.3 화면 상태 coverage

| 상태 | 적용 surface | 표현 | 복구 |
|---|---|---|---|
| loading | 제안/저장/Mock 결제 | 고정 높이 skeleton, `aria-busy` | 완료/실패로 치환; reduced motion에서 shimmer 없음 |
| empty | 모집 중 제안 0건 | 원인 + 캐리어 보기 전환/데모 fixture action | 재시도 또는 조건 검토 |
| error | localStorage, route, offer load | 오류 요약, safe fallback, retry | 새 fixture/현재 화면 재시도 |
| disabled | 시작/등록/결제 | 무엇을 먼저 입력/선택할지 표시 | 해당 field로 이동 |
| success | 결제/픽업/완료 확인 | 텍스트+아이콘+다음 CTA | 다음 단계 화면 |
| payment failure | Mock gateway | 실패가 매칭 미확정임, 잠금 잔여 표기 | 재시도/다른 제안 |
| pickup mismatch | 증빙 | 등록 차이와 보류 상태 | 보고/데모 재시작; 실제 정책 미확정 |
| unsafe place | 전달 | 완료하지 않음, 회수 판단 대기 | 요청자 검토/문제 신고 |
| location interrupted | 배송 | 마지막 합성 갱신/ETA 불확실 표시 | 문제 신고/normal fixture로 복귀 |

## 10. 파일·모듈 구조

구현 시 새 앱 파일은 `docs/prototype/` 아래에 둔다. 기존 `docs/product/wireframes/`는 읽기 전용 기준물로 유지한다.

```text
docs/
  prototype/
    index.html                    # module entry, app landmark shell
    assets/
      placeholder-*.svg           # 작은 합성 이미지
    css/
      tokens.css                  # CSS custom properties
      reset.css                   # base/semantic defaults
      layout.css                  # app shell/responsive rules
      components.css              # reusable stateful components
    js/
      main.js                     # startup, event delegation, render scheduling
      router.js                   # hash parse/resolve/history
      store.js                    # state container + localStorage persistence
      reducer.js                  # sole domain transition authority
      schema.js                   # runtime validation, migration hooks
      fixtures.js                 # deterministic demo scenarios
      policy.js                   # action/role/status/disclosure guards
      selectors.js                # derived view model / visibility rules
      format.js                   # won/time/ETA/text helpers
      components/
        app-shell.js
        role-switcher.js
        status-banner.js
        request-form.js
        offer-market.js
        payment-panel.js
        evidence-panel.js
        tracking-panel.js
        recovery-panel.js
        empty-error.js
      screens/
        home.js
        request.js
        market.js
        payment.js
        pickup.js
        tracking.js
        delivery.js
        completion.js
        demo.js
    tests/
      policy.test.mjs
      reducer.test.mjs
      router.test.mjs
      schema.test.mjs
      screen-mapping.test.mjs
      manual-qa.md
```

### 모듈 책임

- `reducer.js`는 action을 검사하고 다음 immutable state와 event만 만든다. DOM을 직접 조작하지 않는다.
- `policy.js`는 `can(role, action, state)`와 정보 공개 여부를 정의한다. 화면 코드가 권한을 추측하지 않는다.
- `selectors.js`는 `visibleAddress`, `currentPrimaryAction`, `trackingTextAlternative` 등 표시 전용 값을 만든다.
- component는 props/state-derived view model을 렌더하고 명명된 event만 dispatch한다.
- `store.js`는 reducer 성공 뒤 validate → persist → notify 순서로 처리한다.
- `router.js`는 route를 state로 바꾸지 않는다. 불가능한 route를 안전한 summary route로만 resolve한다.

## 11. Event Contract

모든 event는 `{ type, actorRole, payload, idempotencyKey? }` 형태이며 event 이름은 다음처럼 제한한다.

```text
ui.switchRole
ui.navigate
form.patch
form.nextStep
form.submit
market.createOffer
market.holdOffer
market.rejectOffer
market.approveOffer
payment.begin
payment.resolveSuccess
payment.resolveFailure
payment.resolveUnknown
pickup.begin
pickup.recordEvidence
pickup.confirm
pickup.reportMismatch
tracking.reportIssue
delivery.submitEvidence
delivery.reportUnsafePlace
completion.request
completion.confirm
completion.reportProblem
demo.selectScenario
demo.reset
storage.retry
```

- 네트워크 호출 event는 없다. Mock gateway는 `payment.begin` 뒤 정해진 fixture 결과를 dispatch한다.
- 결제 event는 `orderId:lockVersion:agreedAmountWon` 기반 idempotency key를 사용해 double click에도 한 결과만 적용한다.
- invalid event는 state를 바꾸지 않고 role-aware message를 반환한다.
- event log는 합성 summary만 저장한다. 정확한 주소·가액 증빙·연락 메모 원문을 log/route에 복제하지 않는다.

## 12. Accessibility, Responsive, Performance

### 12.1 WCAG 2.2 AA 설계

- landmark: `header`, `nav`, `main`, 필요 시 `aside`; route 전환 뒤 `h1` 또는 main heading으로 포커스를 이동한다.
- semantic native control 우선: `button`, `input`, `select`, `fieldset/legend`, `dialog`. div click handler로 기본 조작을 만들지 않는다.
- error/success/status는 색상 외에 명시적인 텍스트와 아이콘 label을 쓴다.
- dialog는 focus trap, escape 닫기, trigger로 focus 복귀, 명확한 title/description을 갖는다.
- reduced motion에서는 shimmer/slide transition을 제거하고 상태를 즉시 교체한다.
- 지도 대안은 지역명, 마지막 갱신 시각, ETA, 이동 상태, 위치 공유 종료 규칙을 같은 route에서 텍스트로 제공한다.

### 12.2 Responsive policy

- mobile-first: 320px부터 유동 폭, 콘텐츠 padding 최소 16px, input/CTA 44–48px.
- 360–430px: 단일 열, sticky CTA, bottom nav.
- 431–767px: app shell 폭을 늘리되 form의 읽기 폭은 제한.
- 768px 이상: canvas 중앙의 max-width app shell; 보조 demo/debug는 필요할 때만 side panel이며 핵심 흐름은 한 열을 유지.
- 200% zoom/큰 글자에서 2열 form field를 1열로 붕괴하고, fixed height 카드와 overflow hidden을 피한다.
- 기존 v0.2의 `370 × 790` 고정 프레임은 참조 자료의 캡처 제약이며 앱 구현에 사용하지 않는다.

### 12.3 Performance/CLS

- route별 텍스트/작은 SVG만 초기 로드하고 큰 bitmap, webfont, 지도 SDK, backdrop blur를 사용하지 않는다.
- image placeholder는 CSS `aspect-ratio`로 공간을 예약한다.
- event delegation과 route-level rendering으로 DOM 중첩/리스너 수를 제한한다.
- localStorage 쓰기는 상태 전이 뒤 한 번만 실행하며 input 타이핑에는 짧은 debounce를 사용한다.
- `prefers-reduced-motion`에서 animation을 제거하고 긴 작업처럼 보이는 artificial delay를 필수 조건으로 만들지 않는다.

## 13. Security, Privacy, Content Boundaries

- `localStorage`는 누구나 같은 브라우저 profile에서 읽을 수 있는 데모 저장소다. 이 때문에 실제 개인정보·결제·위치·계정 토큰을 절대 저장하지 않는다.
- 외부 fetch, analytics beacon, service worker cache, iframe, 지도·결제 SDK, 웹캠/사진/지오로케이션 권한을 추가하지 않는다.
- 렌더는 `textContent`/DOM API를 기본으로 하고, 제공 fixture 외의 user-entered text는 HTML로 삽입하지 않는다. 부득이한 template 사용 시 escape한다.
- CSP는 Pages 운영 시 커밋 가능한 meta 또는 header 대안으로 검토하되, inline script 없이 모듈 파일만 실행하도록 설계한다. 구체 헤더 적용은 배포 정책과 함께 별도 승인한다.
- mock payment 화면은 `실제 결제 없음`, 위치 화면은 `합성 위치`, 모든 양식은 `합성 데모용`을 지속 표기한다.
- 가액, 증빙, 상세 주소 공개 여부는 policy selector가 강제하고 단순 CSS 숨김에 의존하지 않는다.

## 14. Verification Plan

### 14.1 자동 검사

1. `schema` 테스트: malformed/old/future state, migration/reset, localStorage failure fallback.
2. `reducer` 테스트: 모든 표 4.2 전이, invalid transition 거부, idempotent payment, lock/amount 불변식.
3. `policy` 테스트: 역할별 CTA, exact address/valuation/location visibility matrix.
4. `router` 테스트: 11개 route, deep link, refresh restoration, bad route fallback, browser Back semantics.
5. `screen-mapping` 테스트: 01–22 mapping ID와 대응 route/state가 모두 존재하는지 assertion.
6. 정적 검사: 외부 URL/fetch, `navigator.geolocation`, payment/card field, 진짜 주소/연락처 fixture가 없는지 source scan.

### 14.2 수동 QA matrix

| 항목 | 확인 |
|---|---|
| happy path | 요청 작성 → 2개 제안 → 승인 → 잠금 → 결제 성공 → 픽업 → 배송 → 증빙 → 요청자 확인 → 정산 |
| role consistency | 각 전이 뒤 요청자/캐리어 전환; 같은 order status/금액/event 확인 |
| payment fail | 실패가 매칭되지 않음, 잔여 잠금과 재시도 확인 |
| mismatch | 픽업 불일치가 완료/정산으로 넘어가지 않음 |
| unsafe place | 안전한 장소 없음이 완료 처리되지 않음 |
| location | 위치 중단에서 마지막 합성 상태와 recovery CTA 확인 |
| reset/reload | 모든 fixture에서 새로고침 복원, 초기화, corrupted storage fallback |
| a11y | keyboard-only, focus order, screen reader label, 200% zoom, reduced motion, 320px 폭 |
| visual | hover/focus/active/disabled/loading/empty/error/success 상태, CTA 가림/overflow/CLS 없음 |

### 14.3 Builder check notes

- v0.2 보드 파일 및 PNG는 변경하지 않는다. 신규 앱은 `docs/prototype/`만 추가한다.
- 현 저장소에는 앱 package/build/lint script가 없다. 구현 카드에서 node-free browser module 또는 별도 test runner 사용 여부를 먼저 확정해야 한다.
- production 운영 수치/법률/보험/수수료/실결제 provider가 필요한 요구는 데모 fixture로 대체하거나 별도 product decision으로 block한다.
- `DESIGN.md`는 구현 뒤 실제 token/component/accessibility 결과를 기준으로 생성한다. 이 설계 단계에서는 생성하지 않는다.

## 15. Deployment Plan

1. 구현 파일을 `docs/prototype/`에 추가한다. `docs/index.html` 링크 변경은 별도 구현/배포 카드에서만 한다.
2. Pages는 현행대로 `main` + `/docs`를 사용한다. 상대경로 ES module import만 사용해 repository subpath에서도 동작하게 한다.
3. deep link는 hash route이므로 Pages fallback 설정을 요구하지 않는다. 진입 URL은 `.../prototype/#/home` 형식이다.
4. published artifact에서 네트워크 요청이 없는지 browser network log로 확인한다. exception: Pages 자체 document/module/SVG 파일 요청.
5. 배포 후 fresh profile에서 happy/실패 scenario, 새로고침, hash deep link, reset을 다시 확인한다.
6. GitHub Pages 재배포는 이 카드의 범위 밖이다.

## 16. Unresolved Decisions to Keep Explicit

다음은 구현자가 임의로 확정하지 않는다.

- 실제 모집·잠금·결제 재시도 시간과 실제 시계/만료 정책
- 실제 가격 공식, 제안 상한, 수수료 비율, 정산 시점/세무 처리
- 허용/금지 물품, 포장 기준, 안전한 장소 기준, 보험·배상·분쟁·회수/재배송 책임
- 실제 인증, 결제/에스크로 제공자, 연락 방식, 개인정보·위치·증빙 보관/삭제/접근 정책
- 사진 업로드/검수, 실시간 위치 정밀도, 알림, 고객지원 운영

데모에는 `합성 예시`, `정책 미확정`, `실제 금전/위치 이동 없음`을 함께 표시한다. 이러한 항목이 승인되기 전에는 UI copy가 실제 약속처럼 보이면 안 된다.

## 17. Follow-up Recommendation

구현을 시작하기 전에 아래 순서가 적절하다.

1. 엔지니어가 이 문서를 기준으로 static-app 실행 가능성 검토 카드에서 route/state/schema/testability를 검토한다.
2. 승인 뒤 별도 구현 카드가 `docs/prototype/`의 HTML/CSS/JS 모듈을 생성한다.
3. 구현과 실제 모바일 렌더 결과가 확정된 후에만 `DESIGN.md`를 작성하여 확정 토큰, component anatomy, 실제 a11y 검증 결과를 기록한다.

이 설계는 `DESIGN.md`가 필요함을 제안하지만, 현재 카드에서는 UI 코드나 `DESIGN.md`를 만들지 않는다.
