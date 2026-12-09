# GAGIGO 인터랙티브 HTML 프로토타입 구현 계획

- 작성일: 2026-12-09
- 계획 카드: `t_c593c4c2` / 작성자: `engineer`
- 상태: 구현 착수 전 계획 산출물. 이 문서 작성은 앱 구현·커밋·배포 승인이 아니다.
- 산출 경로: `docs/superpowers/plans/2026-12-09-gagigo-interactive-html-prototype-implementation.md`
- 목표: 구현자가 아래 계약과 RED → GREEN → 회귀 절차를 그대로 실행할 수 있게 한다.

## 1. 입력, 권위, 변경 경계

### 1.1 적용 순서

1. 카드 `t_c593c4c2`의 확정 요구 및 부모 `t_58cb52c2`의 Lead Orchestrator 결정(comment_id=3): Q1–Q3의 최종 기준.
2. 부모 검토 comment_id=2의 T1–T8 및 최종 정정 댓글 `APPROVED_FOR_USER_REVIEW`: 최초 완료 요약의 `QUESTIONS_REQUIRED`는 이후 결정으로 해소되었다. 과거 완료 metadata만 읽고 다시 질문 대기로 돌리지 않는다.
3. `PRODUCT.md`: 최신 요청자–캐리어 1:1, 수령인 연락 대상, 정적 웹 앱·합성 데이터 제품 경계.
4. `docs/superpowers/specs/2026-12-09-gagigo-interactive-html-prototype-design.md`: 기본 설계. 이 계획은 T1–T8의 모순/빈칸을 구체화한다.
5. v0.2 HTML/notes: 22개 핵심 내용·시각 리듬의 기준물. 고정 370×790 프레임, 과거 정책 카피, 보드의 innerHTML 구현은 앱으로 복사하지 않는다.
6. `PROJECT_CONTEXT.md`, `MEMORY.md`, `README.md`: 현황 참고. PRODUCT의 역사 자료 분류, Flutter 후속 후보, 실인증/등록·채팅 문구는 최신 프로토타입 권위가 아니다.

설계의 ‘7단계 폼’은 7개 내용 묶음이며 URL 단계는 4개다. 단계 1 경로/연락 대상, 단계 2 물품/가액/크기, 단계 3 취급/기한/비대면/수단, 단계 4 최종 검토로 고정한다. `DESIGN.md`는 실제 구현·시각 검수 후 생성한다. PRODUCT의 ‘구현 전 생성 가능’ 문구를 선행 필수조건으로 해석하지 않는다.

### 1.2 현재 확인된 환경과 이번 카드 범위

- 저장소 `/mnt/hermes/workspace/GAGIGO`, Pages 소스 `main` + `/docs`, 기존 진입점 `docs/index.html`.
- 읽은 입력: 위 문서 전체, v0.2 HTML의 boards/screens 01–22, v0.2 notes.
- 앱용 package.json/tsconfig.json 및 앱 build/lint/typecheck runner가 없다. Node v26.7.0, Python 3.14.7이 현재 확인되었다. TypeScript나 프레임워크를 도입하지 않는다.
- 시작 당시 기존 변경: ` M PRODUCT.md`, `?? docs/superpowers/specs/2026-12-09-gagigo-interactive-html-prototype-design.md`. 타 작업 변경이며 되돌리거나 스테이징하지 않는다.
- 이번 카드의 유일한 파일 추가는 이 계획이다. 아래 앱/테스트/도구/문서 수정 경로는 모두 미래 구현 작업이다.
- v0.1/v0.2 HTML·PNG·notes, 과거 기획 문서·Flutter 계획·문서 생성 스크립트는 읽기 전용으로 보존한다.
- 실제 가격/수수료/보험/책임/분쟁/안전 장소/모집·잠금 시간/보관기간/제공자는 미확정이다. 아래 제한·금액·시간은 합성 데모 validation/fixture에만 적용한다.

## 2. 런타임, 파일 구조, 단일 소유권

### 2.1 실행 결정

HTML/CSS/Vanilla JS ES modules, 빌드·서버 API·공개 런타임 패키지 의존성 없음. 정적 HTTP로 제공한다. `file://`는 ES module/CORS 지원 대상이 아니다. 모든 import/CSS/SVG는 상대경로이며 `/prototype/` 같은 도메인 루트 절대경로를 쓰지 않는다. 개발 테스트는 Node 기본 `node:test` + `node:assert/strict`; 브라우저 자동화만 개발 전용 Playwright를 쓴다.

`docs/prototype/package.json`은 `{ "private": true, "type": "module" }`만 둬 Node가 .js를 ES module로 읽게 한다. 브라우저는 이를 로드하지 않는다. `tools/prototype-qa/package.json`에만 private/type와 exact-version devDependency `@playwright/test`를 두고 lockfile을 함께 작성한다. 구현 시작 시 `npm view @playwright/test version`으로 실제 설치 가능 버전을 확인하고 `npm install --prefix tools/prototype-qa --save-dev --save-exact @playwright/test@<확인한 버전>`으로 고정한다. 런타임 import/CDN은 금지한다. 설치 불가 시 자동화가 통과했다고 기록하지 말고 로컬 브라우저 증거를 확보하고 reviewer에게 미수행 부분을 명시한다.

### 2.2 경로와 책임 (아래 각 경로의 유일한 작성자는 engineer)

| 경로 | 책임 / 작성 소유자 | 검토 역할 |
|---|---|---|
| `docs/prototype/index.html` | module entry, ko lang, viewport, landmarks, noscript / engineer | designer 시각·reviewer QA |
| `docs/prototype/package.json` | Node ESM 경계만 / engineer | reviewer |
| `docs/prototype/css/tokens.css` | semantic 색/간격/타이포/터치/포커스 토큰 / engineer | designer 토큰 피드백 |
| `docs/prototype/css/reset.css` | semantic base, native controls / engineer | designer·reviewer |
| `docs/prototype/css/layout.css` | 유동 폭/중앙 셸/sticky/reflow / engineer | designer |
| `docs/prototype/css/components.css` | 공통 상태·dialog·error·skeleton / engineer | designer |
| `docs/prototype/assets/placeholder-item.svg` | 합성 물품 이미지 / engineer | designer |
| `docs/prototype/assets/placeholder-pickup.svg` | 합성 픽업 이미지 / engineer | designer |
| `docs/prototype/assets/placeholder-delivery.svg` | 합성 완료 이미지 / engineer | designer |
| `docs/prototype/assets/placeholder-value.svg` | 요청자 전용 가액 증빙 / engineer | reviewer 공개 경계 |
| `docs/prototype/js/main.js` | 부팅·DOM event delegation·단일 render scheduler / engineer | reviewer |
| `docs/prototype/js/schema.js` | runtime validation·참조 무결성·migration / engineer | reviewer |
| `docs/prototype/js/reducer.js` | 도메인 전이의 유일한 쓰기 권위 / engineer | reviewer |
| `docs/prototype/js/policy.js` | actor/action/단계별 가드 / engineer | reviewer |
| `docs/prototype/js/selectors.js` | 노출 제한된 view model / engineer | reviewer |
| `docs/prototype/js/store.js` | validate/reduce/persist/notify·storage 복구 / engineer | reviewer |
| `docs/prototype/js/router.js` | URL·History·가드 / engineer | reviewer |
| `docs/prototype/js/route-manifest.js` | canonical/alias·화면 coverage 데이터 / engineer | reviewer |
| `docs/prototype/js/fixtures.js` | 결정론적 scenario/ID/합성 clock / engineer | reviewer |
| `docs/prototype/js/format.js` | won/시간/ETA 표시, DOM text helper / engineer | reviewer |
| `docs/prototype/js/components/app-shell.js` | header/main/nav/sticky/live region / engineer | designer |
| `docs/prototype/js/components/role-switcher.js` | requester/carrier, carrier A/B 명시 선택 / engineer | designer |
| `docs/prototype/js/components/status-banner.js` | 저장/문제/합성 경고 / engineer | designer |
| `docs/prototype/js/components/request-form.js` | 4단계 필드·오류 연결 / engineer | designer |
| `docs/prototype/js/components/offer-market.js` | 공개 콜·제안·비교 / engineer | designer |
| `docs/prototype/js/components/payment-panel.js` | 잠금·Mock·unknown·재확인 / engineer | designer |
| `docs/prototype/js/components/evidence-panel.js` | fixture 사진·픽업/완료 입력 / engineer | designer |
| `docs/prototype/js/components/tracking-panel.js` | 합성 경로와 동등 텍스트 / engineer | designer |
| `docs/prototype/js/components/recovery-panel.js` | 보류·문제 해결 재개·전체 재시작 분리 / engineer | designer |
| `docs/prototype/js/components/empty-error.js` | empty/loading/error/재시도 / engineer | designer |
| `docs/prototype/js/screens/home.js` | 현재 거래/시작 / engineer | designer |
| `docs/prototype/js/screens/request.js` | 단계/최종 검토·read-only 요약 / engineer | designer |
| `docs/prototype/js/screens/market.js` | 모집/제안 상세/offer new / engineer | designer |
| `docs/prototype/js/screens/payment.js` | 결제 route / engineer | designer |
| `docs/prototype/js/screens/match.js` | 성공/정보 단계 공개 / engineer | designer |
| `docs/prototype/js/screens/pickup.js` | 이동/증빙/불일치 / engineer | designer |
| `docs/prototype/js/screens/tracking.js` | 배송/위치 중단 / engineer | designer |
| `docs/prototype/js/screens/delivery.js` | 완료 증빙/회수 / engineer | designer |
| `docs/prototype/js/screens/completion.js` | 요청자 확인/문제/정산 / engineer | designer |
| `docs/prototype/js/screens/demo.js` | scenario/초기화/도움말 / engineer | designer |
| `docs/prototype/tests/*.test.mjs` | §8에서 명명한 Node 테스트 전부 / engineer | reviewer 독립 재실행 |
| `docs/prototype/tests/manual-qa.md` | 수동 절차·증거 인덱스 / engineer | reviewer 독립 결과는 자기 카드/첨부 |
| `tools/prototype-qa/package.json`, `tools/prototype-qa/package-lock.json` | 개발 전용 도구/lock / engineer | reviewer |
| `tools/prototype-qa/playwright.config.mjs` | Chromium, repository subpath HTTP, trace/screenshot / engineer | reviewer |
| `tools/prototype-qa/tests/*.spec.mjs` | §8에서 명명한 browser 테스트 전부 / engineer | reviewer |
| `tools/prototype-qa/static-check.mjs` | 소스/asset/개인정보·API 금지 검사 / engineer | reviewer |
| `.gitignore` | node_modules/test-results/playwright-report만 제외 / engineer | reviewer |
| `docs/index.html`, `README.md`, `PROJECT_CONTEXT.md`, `MEMORY.md`, `PRODUCT.md`, `DESIGN.md` | 마지막 별도 정렬 단계에서만 수정/생성 / engineer | designer·reviewer |

위 glob은 표 밖 파일의 소유권을 추가하는 허가가 아니다. 테스트의 정확한 파일명은 §8이 폐쇄 목록이다. designer는 피드백·참고 증거를 제공하고 같은 CSS/JS를 동시에 쓰지 않는다. reviewer는 독립 QA와 승인/수정 요청을 담당하며 구현 소스는 수정하지 않는다. 최종 배포 실행자는 engineer다. `main.js`, `reducer.js`, `components.css`, `docs/index.html`에 다른 작업이 닿으면 `hotspot: <path> — 이유`를 카드에 남기고 병합 순서를 먼저 정한다.

## 3. 구현 계약 A — 영속 schema와 validation (T2)

### 3.1 공통 규칙과 API

- `validateState(raw)` → `{ok:true,value}` 또는 `{ok:false,errors:[{path,code,message}]}`. raw를 신뢰하거나 부분적으로 실행하지 않는다.
- plain object만 허용, 필수 필드/허용 key를 명시하며 알 수 없는 key, `__proto__`/constructor/prototype, NaN/Infinity, 잘못된 enum/중복 ID를 거부한다.
- ID는 아래 fixture ID 또는 앱 생성 prefix+양의 sequence만 허용. 외부 URL/DOM selector에 그대로 삽입하지 않는다.
- 시각은 유효 ISO UTC 문자열. 시간 비교는 `mock.clockIso` 기준으로 하며 wall clock은 savedAt 표시 외 권위가 없다.
- 텍스트는 trim 후 길이 제한, 제어문자 제외. 상세 주소/연락 메모/사용자 입력은 로그 원문에 넣지 않는다.
- 모든 돈은 `Number.isSafeInteger`인 0 이상의 원 단위다. 수량·분·sequence도 safe integer. 무게/치수는 finite positive number.
- 데모 입력 상한: 돈 100,000,000원, 수량 1–99, ETA 1–1,440분, 치수 각 0초과–1,000cm, 무게 0초과–1,000kg. 실제 허용 배송 정책을 뜻하지 않으며 안내에 ‘데모 입력 범위’를 붙인다.
- `reduce(state, action)` → `{ok:true,state}` 또는 `{ok:false,state:원본,error:{code,message}}`. 입력 불변, 실패 시 이벤트/sequence/금액도 불변. store/DOM 접근 금지.
- `can(actor, type, state, payload)`와 `selectView(state, actor)`를 테스트한다. 화면에는 raw state 대신 필요한 view model만 준다.

### 3.2 envelope

키는 `gagigo.prototype.v1`, schemaVersion은 1, fixtureVersion은 `2026-12-09`로 고정한다.

| 필드 | 정확한 형식·기본값 |
|---|---|
| schemaVersion / fixtureVersion / savedAt | 1 / `2026-12-09` / ISO UTC. savedAt은 표시 전용 |
| ui | `{activeRole:'requester'|'carrier',activeCarrierId:'demo_carrier_01'|'demo_carrier_02',lastRoute:string,dismissedHints:string[]}`. 기본 requester/A/home/[] |
| order | 아래 Order 1개. requesterId=`demo_requester_01`, id=`demo_order_01` |
| offers | Offer[], ID unique. orderId가 현재 주문과 일치 |
| events | Event[] sequence 순서, 중복 ID 금지 |
| mock | `{scenario,clockIso:'2026-12-09T10:00:00.000Z',nextSequence:positiveInteger,paymentScenario:'success'|'failure'|'unknown',locationScenario:'normal'|'interrupted'}` |

toast/modal/open dialog/focus/scroll/form error/loading timer/persist error/market load status는 메모리 전용이다. `ui.activeCarrierId`는 도메인 참여자 선택이 아니라 데모 조작자이며 역할 변경은 order/offers/events에 domain event를 추가하지 않는다. 입력 debounce용 초안은 메모리의 유효한 request에 반영하고 영속 쓰기만 지연한다.

### 3.3 Order와 request

Order 필수 key: `id,requesterId,status,request,selectedOfferId,agreedAmountWon,lockVersion,lock,payment,disclosure,pickupEvidence,deliveryEvidence,completion,settlement,exception`.

- status enum: DRAFT, RECRUITING, OFFER_REVIEW, LOCKED, PAYMENT_PENDING, PAYMENT_FAILED, MATCHED, PICKUP_EN_ROUTE, PICKUP_EVIDENCE, PICKUP_MISMATCH, IN_TRANSIT, LOCATION_ATTENTION, DELIVERY_EVIDENCE, RECOVERY_REQUIRED, COMPLETION_PENDING, DELIVERY_ATTENTION, SETTLED.
- `selectedOfferId:string|null`, `agreedAmountWon:integer|null`, `lockVersion:integer>=0`.
- `selectedCarrierId`는 저장하지 않고 선택 Offer.carrierId에서만 파생한다. 입력 payload의 carrierId를 믿지 않는다.
- `request`: 설계 §5.1의 필드를 아래와 같이 닫힌 object로 저장한다. DRAFT는 빈 문자열/미선택/null 숫자를 허용하되 제출 schema는 전체 검증한다. 문자열 숫자 입력은 폼 메모리에서 관리하고 parsing 실패값을 null로 저장하며 유효 숫자로 둔갑시키지 않는다.

| request 필드 | 형식/제출 조건 |
|---|---|
| pickupArea, deliveryArea | fixture 지역 ID `demo_hapjeong`, `demo_seongsu`; 두 지역 선택 필수 |
| pickupAddress, deliveryAddress | 합성 기본값 `DEMO 합정 샘플길 00, 가상 인수점`, `DEMO 성수 샘플길 00, 가상 전달점`; trim 2–160자. 같으면 인접 경고 및 `sameAddressAcknowledged:true` 요구 |
| recipientContact | `{label:2–40자,note:0–200자}`. 기본 `데모 수령 연락 대상`/`합성 앱 내 메시지 대상`; 계정·전화번호 아님 |
| itemName, itemCategory | 이름 2–60자, category=`box`/`small-appliance`/`other`; 정확한 이름은 매칭 전 캐리어 비공개 |
| photoPreviews, valueEvidencePreview | 중복 없는 fixture ID 최대 3개 / fixture ID 또는 null. URL/data URL/File 불가. 가액 증빙은 requester만 |
| declaredValueWon | 0 이상 safe integer, 데모 돈 상한 이내 |
| sizePreset, dimensionsCm | `small`/`medium`/`custom`; `{width,height,depth}` 모두 양수. preset 선택 시 fixture 치수로 채우고 custom에서도 같은 범위 검사 |
| weightKg, quantity, soloCarry | 위 숫자 범위 / integer 1–99 / boolean |
| handlingTags | unique enum `fragile`/`upright`/`dry`; 빈 배열 허용 |
| restrictedGoodsConfirmed, packagingConfirmed | 제출 시 true. 실제 금지 물품 정책 확정/보장을 의미하지 않음 |
| deadline | fixture clock 이후 ISO UTC, 최대 fixture clock+7일(합성 선택 범위). 기본 `2026-12-09T18:00:00.000Z` |
| contactBeforeArrival | boolean |
| dropoffPreference | `{mode:'direct'|'unattended',consented:boolean,placeDescription:0–200자}`. unattended면 consented=true와 장소 설명 2자 이상 |
| transportModes | unique subset `walk`/`transit`/`bicycle`/`motorcycle`/`car`, 최소 1개 |
| offerCapsWon | 선택 mode별 `{minWon,maxWon,capWon}`. 0<=min<=max<=cap, 모두 데모 돈 상한 이내. 선택하지 않은 mode key 금지 |
| requestNote | 0–200자, 합성 요청사항만 |
| disclosureAcknowledged, syntheticAcknowledged, sameAddressAcknowledged | boolean. 앞 두 값 true 필수; 같은 주소인 경우에만 마지막 true 필수 |

실제 전화·이메일·주소를 수집하는 기능은 없으며 자유 입력 인접 경고와 fixture 선택을 기본 제공한다. 검증은 실제 개인정보를 완전히 탐지할 수 있는 보안장치라고 주장하지 않는다.

### 3.4 Offer, lock, payment

Offer = `{id,orderId,carrierId,transportMode,amountWon,pickupEtaMinutes,deliveryEtaMinutes,status,createdAt}`.

- carrierId A/B만, 제출 actor.activeCarrierId와 동일. mode는 request 선택 수단 중 하나. amountWon은 1 이상이고 해당 capWon 이하. 예상 min/max 밖 cap 이하는 ‘합성 예상 범위 밖’ 경고만 표시한다. ETA는 둘 다 양의 정수, deliveryEtaMinutes>=pickupEtaMinutes이며 deadline까지의 fixture 분 이내.
- status enum `ACTIVE|HELD|REJECTED|WITHDRAWN|BLOCKED|SELECTED`. 활성은 ACTIVE/HELD/BLOCKED/SELECTED이며 캐리어당 최대 1개. REJECTED/WITHDRAWN 기록은 보존한다.
- 선택은 ACTIVE/HELD 하나만. 선택 Offer는 SELECTED, 나머지 ACTIVE/HELD는 BLOCKED. 잠금 해제 시 SELECTED/BLOCKED를 ACTIVE로 복원한다(HELD 메모는 Event에 남음). SETTLED까지 선택 ID·금액 불변.
- lock = null 또는 `{version,offerId,amountWon,status:'ACTIVE'|'CONSUMED'|'RELEASED'|'EXPIRED',createdAt,demoRemainingSeconds}`. version은 order.lockVersion과 일치. demoRemainingSeconds 기본 600, 시계로 차감하지 않으며 ‘데모 잔여 시간·실제 만료 아님’ 표시.
- payment = `{attempts:PaymentAttempt[],currentAttemptId:string|null}`. 초기 []/null.
- Attempt = `{id,orderId,lockVersion,offerId,amountWon,idempotencyKey,status:'PENDING'|'UNKNOWN'|'FAILED'|'SUCCEEDED'|'EXPIRED',plannedOutcome:'success'|'failure'|'unknown',recheckOutcome:'success'|'failure',startedAt,resolvedAt:ISO|null}`.
- key = `orderId:lockVersion:amountWon:attemptId`. 같은 attempt/key의 반복 begin/result는 no-op 성공(이벤트 추가 없음). 새 attempt는 최초 LOCKED 또는 명시 FAILED 이후의 PAYMENT_FAILED에서만 생성한다.
- pending 중 raw 새로고침은 복원 시 UNKNOWN으로 정규화하고 lock ACTIVE 유지, 선택 유지, 상세 픽업 주소 미공개, 추가 begin/retry 금지. 예측 결과를 자동 실행하지 않는다.
- recheck는 UNKNOWN의 동일 attempt만 처리한다. attempt 생성 시 plannedOutcome=failure이면 recheckOutcome=failure, plannedOutcome=success 또는 unknown이면 recheckOutcome=success로 고정한다. 따라서 failure scenario의 두 번째 success attempt를 reload해도 success로 재확인한다. 반복 재확인 결과도 동일, 새 attempt 생성 없음.
- result의 order/lock/attempt/key/amount/offer가 현재 참조와 모두 같아야 한다. 오래된 lock callback, expired attempt, 이전 attempt 결과는 거부/no-op이며 신규 거래에 영향 없음.
- expiry는 LOCKED/PAYMENT_FAILED에서만 명시 `payment.expireLock` 허용. PENDING/UNKNOWN은 미해결 결과를 두고 잠금 해제하지 않고 먼저 재확인을 요구한다. FAILED에서 expire하면 이전 attempt는 FAILED 기록으로 보존한다. 실제 만료 정책이 아니다.

### 3.5 증빙, 공개 단계, 완료, 정산, 이벤트

- disclosure = `{grant:'NONE'|'PAYMENT_SUCCESS'|'PICKUP_CONFIRMED'}`. UI가 조작하지 못하고 success/confirmPickup에서만 상승. lock 해제는 NONE. 문제 재개는 이 값을 변경하지 않는다. 실제 접근 제어가 아니라 합성 UX 표시 계약이다.
- pickupEvidence = null 또는 `{revisions:PickupRevision[],activeRevisionId}`. revision = `{id,sequence,photoIds:1..3개의 픽업 fixture ID,locationLabel:'DEMO 합정 인근',recordedAt,quantity,appearance:'normal'|'mismatch',contactRecord:{channel:'demo-message',attemptCount:1..9,note:0..200자},confirmedAt:ISO|null}`. 최신 정상 수량이 request.quantity와 같아야 confirm 가능. mismatch fixture는 수량/외관 차이를 명시한다. 이전 revision을 덮어쓰지 않는다.
- deliveryEvidence = null 또는 `{revisions:DeliveryRevision[],activeRevisionId}`. revision = `{id,sequence,photoIds:1..3개의 완료 fixture ID,locationLabel:'DEMO 성수 인근',recordedAt,contactRecord:{channel:'demo-message',attemptCount:1..9,note:0..200자},mode:'direct'|'unattended',reason:0..200자,safePlaceConfirmed:boolean,placeDescription:0..200자}`. 사진/연락/시각은 두 모드 모두 필수. submitEvidence는 이 구조 검증으로 도착 사실을 기록하며 safePlaceConfirmed=false도 허용한다. completion.request의 별도 완료 검증에서는 unattended면 request 사전 동의, 설명·사유 2자 이상, safePlaceConfirmed=true 필수; direct는 전달 메모 reason 2자 이상 필수다. 불안전 증빙을 저장할 수 있다는 사실이 완료 요청을 허용하지 않는다.
- completion = `{status:'NONE'|'PENDING'|'PROBLEM'|'CONFIRMED',requestedAt:ISO|null,confirmedAt:ISO|null,evidenceRevisionId:string|null}`. PENDING/PROBLEM/CONFIRMED는 해당 완료 revision 참조 필수.
- settlement = null 또는 `{status:'MOCK_SETTLED',grossWon,feeWon,netWon,confirmedAt}`. gross=agreedAmountWon, 합성 fee=`Math.floor(gross/10)`, net=gross-fee. ‘합성 예시·실제 수수료/정산 정책 미확정’을 금액과 함께 표기한다. SETTLED에서만 생성하며 confirmCompletion과 원자적.
- exception = null 또는 `{type:'PICKUP_MISMATCH'|'LOCATION_ATTENTION'|'RECOVERY_REQUIRED'|'DELIVERY_ATTENTION',reportedAt,resumeTo,reasonCode,resolvedAt:ISO|null}`. 해결된 exception은 events로 보존하고 현재 exception은 null로 돌아간다.
- Event = `{id,sequence,orderId,type,actorRole:'requester'|'carrier'|'mock'|'demo',actorId,occurredAt,payloadSummary}`. actorId는 requester/A/B/`demo_gateway`/`demo_controller`만 허용. payloadSummary는 사전 정의 코드와 합성 ID/금액·상태만, 사용자 원문 제외. event ID는 `demo_event_<sequence>`, 생성 ID는 `demo_offer_<sequence>`, `demo_attempt_<sequence>`, `demo_evidence_<sequence>`로 nextSequence에서 생성한다.
- raw object의 disclosure/selectedCarrierId/UI flag를 신뢰해 권한을 열지 않는다. schema는 grant가 결제 성공/confirmed pickup 증빙과 모순되면 전체 저장값을 거부한다.

### 3.6 참조·상태 불변식 테스트

선택 Offer.orderId=order.id, ACTIVE/CONSUMED lock.offerId=selectedOfferId, lock.amountWon=agreedAmountWon=선택 Offer.amountWon, current attempt가 payment.attempts 안에 존재, attempt ID 중복 없음. 현재 결제 참조가 잠금/선택과 일치한다. RELEASED/EXPIRED lock은 과거 offer/amount를 보존하므로 선택 null과 비교하지 않는다. 과거 attempts는 과거 lockVersion으로 남을 수 있으나 해제 시 currentAttemptId는 null로 바꾼다.

DRAFT/RECRUITING/OFFER_REVIEW: 선택/금액 null, grant NONE, 진행 중 attempt 없음(과거 실패 기록 허용). LOCKED/PAYMENT_*: ACTIVE lock와 선택 하나, grant NONE. MATCHED부터 성공 attempt와 CONSUMED lock 필수. PICKUP_CONFIRMED grant는 confirmed 정상 픽업 revision 필요. IN_TRANSIT 이후는 인수 증빙 필수. COMPLETION_PENDING/DELIVERY_ATTENTION은 completion revision 필수. SETTLED는 요청자 확인 시간·성공 결제·픽업·배송 증빙·정산 모두 필수. SETTLED 이외 정산 생성 금지. 예외 type은 해당 status와 일치한다.

Evidence.activeRevisionId와 completion.evidenceRevisionId는 해당 주문의 해당 종류 revision 안에 존재해야 한다. revision.sequence는 생성 event.sequence와 같고 nextSequence보다 작으며 각 종류 안에서 증가한다. Event.payloadSummary 허용 key는 `code,offerId,attemptId,lockVersion,evidenceRevisionId,amountWon,fromStatus,toStatus,resumeTo,trackingStep`뿐이다(각 action에서 필요한 것만 사용). code는 action type 또는 아래 예외 reasonCode, trackingStep은 0–2 정수, 나머지 값은 schema의 ID/금액/status enum을 그대로 검사한다. 예외 reasonCode는 `pickup-difference|pickup-refused|location-interrupted|unsafe-place|completion-problem`으로 제한한다.

## 4. 구현 계약 B — 전이와 공개 정책 (Q1–Q3, T4)

모든 action은 `{type,actorRole,actorId,payload,idempotencyKey?}`. UI는 현재 조작자에서 actor를 구성하고 reducer가 다시 검증한다. 내부 mock action도 동일 계약을 통과한다. invalid action은 인접 오류/상태 알림으로 표현하며 화면 이동만으로 도메인을 전진시키지 않는다.

Payload 계약: form.patch=`{patch:request의 알려진 필드 object}`(recipientContact/dropoffPreference/dimensionsCm은 해당 하위 object 전체 교체), form.nextStep=`{step:1|2|3}`, form.submit=`{}`; createOffer는 Offer 입력의 mode/amount/두 ETA만 받고 ID/actor/status/time은 reducer가 생성한다. hold/reject/approve/withdraw는 `{offerId}`. payment.begin/retry/releaseLock/expireLock은 `{}`이며 result/recheck는 `{orderId,lockVersion,attemptId,offerId,amountWon}`와 일치 key를 받는다(recheck UI는 현재 attempt 참조로 생성). pickup/delivery 증빙 입력은 revision의 사용자 선택 필드만 받고 id/sequence/time/confirmedAt은 reducer가 생성한다. completion.request는 `{evidenceRevisionId}`, confirm은 `{evidenceRevisionId}`로 현재 요청과 같아야 한다. issue/report/refuse는 `{reasonCode}`, demo.resumeIssue는 `{exceptionType,acknowledged:true}`, demo.selectScenario는 `{scenario,confirmed:true}`, restart/reset은 `{confirmed:true}`. 임의 필드 patch나 status 직접 대입은 허용하지 않는다.

### 4.1 정상·결제 action 표

| 현재 상태 | action / actor | 선행 조건·결과 |
|---|---|---|
| 모든 상태 | `ui.switchRole`, `ui.switchCarrier` / demo UI | 초안 저장 flush 후 ui만 변경; order/offers/events 불변, 유효 현재 route 재해석 |
| DRAFT | `form.patch`, `form.nextStep` / requester | 알려진 field만 patch, nextStep은 해당 단계 validation; 미완성 초안 저장 가능 |
| DRAFT | `form.submit` / requester | 전체 제출 검증+동의; RECRUITING, submit event 1개 |
| RECRUITING 또는 OFFER_REVIEW | `market.createOffer` / 현재 carrier A/B | 자신의 활성 제안이 없고 valid offer; OFFER_REVIEW. 두 번째 캐리어도 같은 action 허용 |
| OFFER_REVIEW | `market.holdOffer` / requester | ACTIVE → HELD, 선택 없음, 금액 불변 |
| OFFER_REVIEW | `market.rejectOffer` / requester | ACTIVE/HELD → REJECTED. 남은 활성 0이면 RECRUITING, 아니면 OFFER_REVIEW |
| RECRUITING/OFFER_REVIEW | `market.withdrawOffer` / 해당 carrier | 자기 ACTIVE/HELD → WITHDRAWN, 남은 활성 수로 상태 결정. 선택/잠금 후 철회 불가 |
| OFFER_REVIEW | `market.approveOffer` / requester | ACTIVE/HELD 하나 → SELECTED, 다른 제안 BLOCKED, LOCKED, lockVersion+1, 합의가 고정 |
| LOCKED | `payment.begin` / requester | ACTIVE lock; attempt 생성·PENDING 저장 후 한 번만 로컬 mock 결과 dispatch |
| PAYMENT_PENDING | `payment.resolveSuccess` / mock | 현재 key 일치 → SUCCEEDED/MATCHED, lock CONSUMED, grant PAYMENT_SUCCESS |
| PAYMENT_PENDING | `payment.resolveFailure` / mock | 현재 key 일치 → FAILED/PAYMENT_FAILED, ACTIVE lock·선택 유지 |
| PAYMENT_PENDING | `payment.resolveUnknown` / mock | UNKNOWN, 주문은 PAYMENT_PENDING 유지, 선택/잠금 유지; 재확인 CTA만 |
| PAYMENT_PENDING+UNKNOWN | `payment.recheck` / requester | 같은 attempt.recheckOutcome으로 위 성공/실패 결과; 새 key/attempt 없음 |
| PAYMENT_FAILED | `payment.retry` / requester | ACTIVE lock+현재 FAILED, 새 attempt 생성. failure fixture 두 번째 attempt는 success로 고정 |
| LOCKED/PAYMENT_FAILED | `payment.releaseLock` / requester | 확인 dialog; OFFER_REVIEW, 선택/금액 null, grant NONE, lock RELEASED, currentAttemptId null |
| LOCKED/PAYMENT_FAILED | `payment.expireLock` / demo | 명시 데모 만료 action; 위와 동일하되 EXPIRED, demoRemainingSeconds=0. 새 승인에서만 새 lock |
| MATCHED | `pickup.begin` / 선택 carrier | PICKUP_EN_ROUTE, 픽업 상세만 공개 |
| PICKUP_EN_ROUTE/PICKUP_EVIDENCE | `pickup.recordEvidence` / 선택 carrier | revision 추가, PICKUP_EVIDENCE; 다음 confirm은 최신 revision만 사용 |
| PICKUP_EVIDENCE | `pickup.confirm` / 선택 carrier | 최신 정상 증빙·수량 일치 → confirmedAt, IN_TRANSIT, grant PICKUP_CONFIRMED |
| IN_TRANSIT | `tracking.advance` / 선택 carrier | 정해진 합성 단계 하나 이동; 실제 좌표·시계 사용 없음 |
| IN_TRANSIT | `delivery.submitEvidence` / 선택 carrier | valid 첫 완료 revision → DELIVERY_EVIDENCE; 사진/연락/사유 없는 건 거부 |
| DELIVERY_EVIDENCE | `delivery.submitEvidence` / 선택 carrier | 수정 revision 추가, 같은 상태. 과거 증빙 보존 |
| DELIVERY_EVIDENCE | `completion.request` / 선택 carrier | 최신 valid 증빙 참조 → COMPLETION_PENDING/PENDING; 정산 없음 |
| COMPLETION_PENDING | `completion.confirm` / requester | 참조 증빙 유효 → CONFIRMED/SETTLED와 Mock 정산 1회; 이중 클릭 no-op |

Mock 응답은 로컬 deterministic 작업이며 네트워크가 아니다. pending 저장 전에 응답하지 않는다. 테스트에서 응답 이전 reload 지점을 만들 수 있도록 gateway scheduler를 주입한다. 실행 중에는 1회 microtask로 결과를 dispatch하고, reload에서는 그 작업을 되살리지 않는다. 저장이 실패해도 메모리 pending 상태와 중복 방지 key는 유지한다. PENDING/UNKNOWN에서 반복 begin/retry는 기존 attempt를 돌려주는 no-op 또는 재확인 안내이며 새 ID를 할당하지 않는다. 최종 FAILED에서 retry를 받았을 때만 sequence를 사용해 새 attempt를 만든다.

### 4.2 예외 진입·동일 거래 재개 표

`demo.resumeIssue`는 ‘문제 해결 재개 (데모)’ 버튼으로만, 명시 확인 dialog 후 실행한다. actor=`demo_controller`, 현재 역할과 무관하게 demo 컨트롤에서만 발생한다. 해결 조건을 미리 설명하고 두 역할 모두 같은 상태를 확인한다. 실제 분쟁 해결/인수·회수 허가로 표현하지 않는다.

| 예외 진입 action / actor | 목적 status | resumeTo / 필요한 조건 | 재개 후 다시 필요한 행동 |
|---|---|---|---|
| `pickup.reportMismatch` 또는 `pickup.refuse` / 선택 carrier, PICKUP_EVIDENCE | PICKUP_MISMATCH, 결제 보류 표시 | PICKUP_EN_ROUTE; 기존 불일치 증빙과 event가 존재, 새 조건 확인 동의 | 새 정상 픽업 revision 기록 → 별도 pickup.confirm. 예전 mismatch 증빙으로 인수 불가 |
| `tracking.reportIssue` / requester 또는 선택 carrier, IN_TRANSIT | LOCATION_ATTENTION | IN_TRANSIT; 기존 인수 확인 유지, ‘합성 위치 문제 해결’ 확인 | 새 위치/ETA는 tracking.advance를 명시 실행할 때만 갱신. 재개 자체는 완료/배송 제출 아님 |
| `delivery.reportUnsafePlace` / 선택 carrier, DELIVERY_EVIDENCE | RECOVERY_REQUIRED | DELIVERY_EVIDENCE; 인수 증빙 유지, ‘합성 장소 재검토’ 확인 | 새로운 안전 장소/전달 방식 완료 revision을 추가한 뒤 completion.request. 이전 불안전 revision 사용 불가 |
| `completion.reportProblem` / requester, COMPLETION_PENDING | DELIVERY_ATTENTION, completion PROBLEM | DELIVERY_EVIDENCE; 기존 completion 참조 증빙 보존, 재검토 확인 | 새 완료 revision 추가 → completion.request → requester.confirm. 이전 요청을 승인해 우회 불가 |

안전 장소 없음의 UI에서는 거짓 안전 확인을 요구하지 않는다. IN_TRANSIT에서 도착 사실 증빙(safePlaceConfirmed=false 가능)을 기록해 DELIVERY_EVIDENCE로 진입한 뒤, ‘안전한 장소 없음’ action이 최신 revision을 그대로 보존·참조하고 RECOVERY_REQUIRED로 전환한다. 이 action은 reasonCode만 받으며 자동 완료 증빙을 만들거나 정상 완료 검증을 우회하지 않는다. 재개 뒤 안전한 새 revision 또는 적절한 direct 전달 revision을 명시 기록해야 completion.request가 가능하다.

재개는 order.id, selectedOfferId/파생 carrier, agreedAmountWon, lockVersion, 성공 결제, 모든 기존 evidence revisions/events와 disclosure.grant를 그대로 보존하고 재개 event만 추가한다. completion 문제 재개는 status NONE/requestedAt null/confirmedAt null/evidenceRevisionId null로 현재 확인 요청만 닫고 이전 요청은 event에 보존한다. 다른 예외도 settlement는 null 유지한다. 이후 제출은 재개 시점 이후 새 revision만 허용한다(재개 event.sequence와 revision 생성 sequence 비교). `demo.resumeIssue`는 새 주소 grant를 부여하지 않으며 기존에 허용된 단계보다 넓게 공개하지 않는다.

`demo.restartScenario`는 현재 scenario 전체를 새 fixture로 교체하는 별개 버튼이다. 확인 dialog에 주문/입력/증빙/이력 초기화 결과를 알린다. `demo.selectScenario`도 동일하게 파괴적 확인 후 선택 scenario로 교체한다. ‘재개’ 버튼에서 fixture를 재생성하지 않는다. `demo.resetStorage`는 키 제거 후 happy로 시작하며 다른 origin 키나 history 전체를 지우지 않는다.

### 4.3 표시·정보 공개 matrix

- requester는 자신의 요청 내용/가액 증빙을 볼 수 있다. carrier A/B 중 선택되지 않은 쪽은 어느 route/재로드/Back에서도 공개 콜 수준만 본다.
- 매칭 전 carrier: 대략 지역·거리·경로 중첩/우회·일반 물품 분류/크기/취급·상한만. 정확한 물품명/주소/recipient note/가액/가액 증빙은 DOM에도 넣지 않는다.
- 성공 매칭의 선택 carrier: grant PAYMENT_SUCCESS이면 정확 픽업 주소/합성 연락 대상만. 전달 주소는 대략 지역. pickup.confirm의 grant PICKUP_CONFIRMED 이후에만 정확 전달 주소를 준다. 가액/가액 증빙은 carrier에게 항상 제외한다.
- 재개 전후 grant는 불변이다. 가림/role 변경/라우팅을 주소 공개 event로 해석하지 않는다. 폼/검토 route를 carrier로 열어도 requester private form을 렌더하지 않는다.
- tracking은 IN_TRANSIT이고 requester 또는 선택 carrier일 때만 지도 모양/현재 지역/ETA를 활성 표시한다. 화면에 작은 SVG 또는 CSS 경로를 쓰며 SDK/타일 없음.
- LOCATION_ATTENTION은 ‘위치 공유 중단 · 문제 확인 중’, 마지막 갱신의 **시각과 중단 사유 코드만** 표시한다. 마지막 지역명/좌표/지도 marker/경로 단계/ETA/도착예정은 DOM·aria-label·숨김 텍스트 모두 제거한다. 마지막 위치 대신 종료 문구라는 설계 불변식이 우선한다(T4).
- DELIVERY_EVIDENCE, COMPLETION_PENDING, SETTLED 및 모든 예외에서는 위치 공유 종료 문구만. 재개 LOCATION → IN_TRANSIT 때는 갱신 전 ‘새 합성 위치 갱신 대기’로 두며 tracking.advance 후에만 정상 위치를 보여 준다.
- 위치 화면의 metadata freshness는 메모리 flag로만 두지 않는다. tracking issue/resume/advance event에서 마지막 advance sequence가 마지막 issue/resume보다 뒤인지 selector로 계산하여 reload에도 동일하게 표시한다.
- 역할 숨김은 브라우저/localStorage에 대한 인증/보안 통제가 아니다. 데모 도움말에 이 한계를 명시한다.

## 5. 구현 계약 C — routes, canonical, History (T1/T5)

### 5.1 단일 manifest

`route-manifest.js`에 `{id,pattern,canonical,screen,allowedRoles,resolveGuard,screenIds}`를 등록한다. `screenCoverage` 01–22 레코드에는 canonical route, fixture/status, actor, expectedAction, region/testId를 둔다. 라우터와 screen-mapping 테스트가 이 데이터를 읽는다. 별도 ‘11개 route’ 상수는 금지한다.

| route ID | canonical hash / alias | 렌더·가드 |
|---|---|---|
| home | `#/home` | 항상; 상태별 다음 CTA |
| request-1 | `#/request/step/1` | requester DRAFT 편집; 다른 상태 requester는 review로 replace |
| request-2 | `#/request/step/2` | 위와 같음, 이전 단계 미완료면 첫 미완료 단계로 replace |
| request-3 | `#/request/step/3` | 위와 같음 |
| request-review | `#/request/review`; alias `#/request/step/4` | alias는 replaceState. requester DRAFT 최종 검토, 제출 후 read-only 요청 요약 |
| market | `#/market` | DRAFT는 준비 안내, 모집·비교, 매칭 후 거래 요약. carrier는 public/자기 제안만 |
| offer-new | `#/offer/new` | RECRUITING/OFFER_REVIEW+carrier+자기 활성 제안 없음; 실패는 market+이유 |
| offer-detail | `#/offer/:offerId` | ID decode 안전 처리, 존재/현재 order 일치. requester 또는 자기 carrier만; 실패는 market+alert |
| payment | `#/payment` | LOCKED/PAYMENT_PENDING/PAYMENT_FAILED; carrier는 선택/대기 정보만, 요청자 결제 CTA 없음 |
| match | `#/match` | MATCHED 또는 이후 거래 요약; 그 전은 market+이유 |
| pickup | `#/pickup` | MATCHED/PICKUP_EN_ROUTE/PICKUP_EVIDENCE/PICKUP_MISMATCH; 다른 상태 home 배송 요약 |
| tracking | `#/tracking` | IN_TRANSIT/LOCATION_ATTENTION 활성/중단 표현; 나머지 위치 종료 안내만, 도메인 변화 없음 |
| delivery | `#/delivery` | DELIVERY_EVIDENCE/RECOVERY_REQUIRED/DELIVERY_ATTENTION; 다른 상태 home 요약 |
| completion | `#/completion` | COMPLETION_PENDING/DELIVERY_ATTENTION/SETTLED; 다른 상태 home 요약 |
| demo | `#/demo` | 항상; 경고·scenario·재개·초기화·키보드 도움말 |

우선순위: 정확 static pattern 전부 → 파라미터 offer-detail → unknown fallback. `new`는 offer ID로 절대 해석하지 않는다. 부분 일치 금지. trailing slash는 하나 제거 후 canonical replace, malformed percent encoding/extra segment/query-in-hash는 home+not-found 알림. hash/URL에 주소/연락/가액 증빙/토큰을 넣지 않는다. `?role=carrier`는 읽거나 적용하지 않는다.

carrier가 request route로 들어오면 market로 replace하며 공통 비공개 안내를 표시한다. 비선택 carrier가 fulfillment route를 열면 해당 route에 제한된 거래 요약/권한 안내만 렌더하여 공개 주소·증빙 action을 주지 않는다. pending 결제의 오래된 offer URL은 읽기 전용 선택/차단 상태를 보여 주고 승인 CTA를 되살리지 않는다.

### 5.2 복원 및 이동 알고리즘

1. storage를 읽고 schema/정상화까지 완료한 뒤 URL을 해석한다.
2. 명시 hash가 있으면 그것이 최우선이다. 유효 hash면 guarded canonical, 잘못된 hash면 home+오류(저장 lastRoute로 몰래 바꾸지 않음).
3. hash가 비어 있을 때만 validated `ui.lastRoute`, 그것도 불가하면 home. resolved canonical을 replaceState하고 lastRoute에 저장한다.
4. 내부 `navigate(hash)`는 입력 debounce flush → guarded resolve → 다른 canonical이면 pushState → 즉시 render → lastRoute 갱신. pushState가 hashchange를 발생시킬 것이라 가정하지 않는다.
5. `hashchange`와 `popstate`는 같은 handler에서 current URL을 읽고 canonical로 resolve/필요 시 replace한다. 처리 token(현재 entry+canonical+state revision)으로 한 이동의 이중 render/announce를 막는다. 어떤 경우에도 도메인 action 재실행 금지.
6. 같은 route에서 오류/toast/필드 입력은 history 추가 없이 부분 갱신. action으로 상태가 변하면 현재 route를 다시 guard하고 필요 시 replace; 다음 CTA 클릭의 navigate만 push한다.
7. 앱 헤더 Back은 `history.state.gagigo`의 session entry index>0이고 이 앱의 직전 entry를 아는 경우 history.back, 아니면 home replace. document referrer/history.length만으로 소유 여부를 추측하지 않는다. 새로 연 deep link/재로드에서 불명확하면 home이 안전한 fallback이다.
8. 브라우저 자체 Back은 외부 페이지로 나갈 수 있다. 앱이 이를 완전히 차단하거나 없는 history를 생성하지 않는다. Back은 결제/선택/인수/완료를 역전하지 않는다.
9. route 이동 시 h1(tabindex=-1) 포커스, 오류 제출 시 오류 요약→첫 오류 필드, dialog 종료는 trigger로 복귀. 내부 Back은 메모리의 route별 scroll/field focus ID가 현재 DOM에 유효하면 복원, 없으면 h1. 새로고침은 h1부터. private 입력값을 history.state에 저장하지 않는다.

## 6. 구현 계약 D — storage, corruption, future version (T3)

store API: `createStore({storage,now,schedule})`, `getState()`, `dispatch(action)`, `subscribe(listener)`, `flush()`, `retryPersistence()`, `resetWithConsent()`. localStorage getter 자체부터 try/catch한다. storage object는 주입 가능하며 단위 테스트는 fake Storage를 사용한다.

| 읽기 결과 | 실행 state / 원본 키 처리 | UI/후속 행동 |
|---|---|---|
| 없음 | happy(DRAFT) 생성, 정상 저장 허용 | 합성 배지 |
| current version+valid | 그대로 복원, pending만 UNKNOWN 정상화 | route 재해석, 재확인 안내 |
| JSON parse 오류/동일 version schema 오류 | 메모리 happy, 원본은 확인 전 보존, 자동 쓰기 차단 | 복구 실패 배너, ‘저장값 초기화 후 시작’ 확인 또는 메모리 데모 |
| 구버전/누락 version | 현재는 migration 없음. 메모리 happy, 원본 보존 | 지원하지 않는 저장 형식 안내. 추후 명시 migration+테스트 없이 추측 변환 금지 |
| version가 integer이고 >1 | 내용 검증/정규화보다 먼저 FUTURE 모드, 메모리 happy | ‘새 버전 저장값 보호 중’. 자동저장·retry·scenario/restart 저장도 모두 차단. 원본 byte 그대로 보존 |
| getter/getItem SecurityError | 메모리 happy, STORAGE_UNAVAILABLE | 메모리 전용 안내; 권한 요구나 오류 반복 루프 없음 |
| setItem QuotaExceededError 등 | 현재 유효 메모리 state 유지 | 지속 저장 실패 배너/다시 시도/재시작. 성공 저장인 척하지 않음 |
| removeItem 실패 | 현재 메모리 유지, reset 실패 알림 | 초기화 성공/영속 모드 복귀를 주장하지 않음 |

FUTURE/CORRUPT/UNSUPPORTED 모드의 ‘읽기 전용’은 저장 원본에 대한 의미다. 메모리 데모 조작은 가능하되 어떤 경로로도 보호 키에 쓰지 않는다. `storage.retry`도 이 모드에서는 차단한다. 보호 해제는 경고 dialog에서 ‘기존 저장값 삭제 및 새 데모 저장’에 명시 동의하고 removeItem이 성공한 뒤에만 가능하다. 다른 key/동일 origin의 다른 프로젝트 데이터는 건드리지 않는다. 이 보수적 원본 보호는 설계의 모든 mismatch 자동 fallback 문구보다 우선한다.

도메인 dispatch: 현재 state와 action validation → pure reducer → 결과 전체 validation → 메모리 반영 → 원자적 envelope setItem 1회 시도 → subscribers에 결과/저장 상태 통지. 저장 실패가 도메인 action을 이중 실행시키거나 성공 결제를 재청구하게 하지 않는다. 정상 persistence 재시도는 현재 메모리를 한 번 저장할 뿐 reducer 재실행 없음.

입력 저장 debounce 250ms. 단계 이동·역할/A/B 전환·navigate·submit·초기화 확인 전·visibilitychange hidden/pagehide에서 flush한다. change/blur도 flush 가능하며 중복 write는 revision으로 병합한다. unload flush를 유일한 저장 기회로 삼지 않는다. 전이 event는 debounce하지 않는다. reset 직전 대기 타이머를 취소하여 옛 초안이 새 fixture를 덮어쓰지 못하게 한다. 다른 탭 `storage` 변경은 무조건 병합하지 않고 ‘다른 탭 변경 감지’ 안내 후 사용자가 reload하거나 메모리 계속 사용을 선택한다.

## 7. fixtures, UI 상태, 데이터 경계

### 7.1 시나리오 시작점

각 fixture는 새 immutable envelope이며 같은 입력으로 byte-equivalent domain state를 만든다. savedAt은 주입 clock, IDs/이벤트는 고정 sequence. 고정 requester/A/B/order ID는 설계와 같다. happy의 DRAFT request는 합성 예시가 채워져도 최종 두 동의는 false로 시작한다. 이미 제출된 나머지 fixture는 두 동의 true와 유효한 제출 request를 가진다. 같은 prefix ID만 사용하며 매 시나리오 schema 검증을 통과해야 한다.

| scenario | 초기 status / 필수 내용 | 재현/회복 |
|---|---|---|
| happy | DRAFT, offers=[], attempts=[], 증빙/정산 없음, grant NONE | 4단계 제출→A/B 직접 제안→주 흐름 |
| no-offers | RECRUITING, 제출 유효 request+submit event, offers=[] | empty→carrier A 제안 |
| payment-failure | LOCKED, A SELECTED 14,000원, B BLOCKED 11,000원, lock v1 600초, grant NONE | 첫 begin FAILED, retry 새 attempt success |
| payment-unknown | LOCKED, 동일 선택/잠금, planned unknown/recheck success | begin UNKNOWN→reload도 보류→재확인 |
| pickup-mismatch | PICKUP_MISMATCH, 성공 결제+grant PAYMENT_SUCCESS, 불일치 pickup revision/보고 event, settlement null | demo.resumeIssue→새 정상 픽업 재검증 |
| location-interrupted | LOCATION_ATTENTION, 성공 결제+인수 확인/grant PICKUP_CONFIRMED+issue event | 지역/ETA 숨김→재개→명시 advance |
| unsafe-place | RECOVERY_REQUIRED, 인수 확인+불안전 완료 revision+unsafe event, completion NONE | 재개→새 safe revision→완료 요청 |
| completion-problem | DELIVERY_ATTENTION, 인수/완료 증빙+completion PROBLEM+문제 event, 정산 없음 | 재개→새 revision→새 요청→requester 확인 |

모든 배송 fixture의 시각은 clock 기준 submit 10:00, 제안 10:01/10:02, 선택 10:03, 결제 10:04, 픽업 시작 10:05, 증빙 10:06, 인수 10:07, 위치/도착 증빙 10:08, 완료 요청 10:09, 문제 10:10 순으로 고정한다. fixture 생성 시 mock.clockIso는 마지막 이벤트 시각으로 올린다. 실시간 now를 호출하지 않는다. 성공한 거래 domain event마다 clock을 1분 전진시킨다. UI 이동/역할 전환/초안 patch/유효성 실패/no-op/저장 재시도는 clock을 전진시키지 않는다. deadline은 18:00 UTC로 유지되어 fixture의 모든 ETA가 유효하다. ‘기한이 미래’ 검증은 form.submit/새 제안의 action 시점에만 적용하며, 로드/저장 구조 검증은 valid ISO만 검사한다. 사용자가 합성 clock을 기한 이후로 전진시켰다는 이유로 이미 제출된 거래를 corruption으로 초기화하지 않는다.

A 기본 제안 car/14,000원/18분/42분, B transit/11,000원/35분/65분. 이 fixture들의 request에는 car/transit/motorcycle이 선택되어 각각 cap 16,000/12,000/13,000원이며 예상 범위 10,000–15,000/8,000–11,000/8,000–12,000원이다. 모두 합성값. 제안 실패/unknown scenario는 LOCKED부터 시작하지만 happy는 작성부터 반드시 실행한다. 시장 loading/error는 별도 domain status를 만들지 않고 demo UI 컨트롤로 현재 scenario의 일시 `marketLoadState`만 바꾼다. retry는 ready, empty는 실제 offers.length===0일 때만 표시한다.

추가 고정값: small 치수 20×15×10cm, medium 35×25×20cm; 기본 물품 `DEMO 소형 가전`, category small-appliance, 3.2kg/1개/soloCarry=true, 가액 120,000원, fragile/upright, 포장·금지품목 확인 true, direct 기본. unsafe-place/completion-problem fixture의 request는 unattended/consented=true/장소 설명 `DEMO 가상 전달 장소`로 고정하며, unsafe revision만 safePlaceConfirmed=false다. 사진 ID는 `demo_item_01..03`, `demo_pickup_01..03`, `demo_delivery_01..03`, `demo_value_01`만 허용하고 각각 해당 종류 placeholder SVG 한 개에 매핑한다. photoIds는 중복 금지다. 콜 지표는 거리 1.8km/8.4km, 중첩 72%, 우회 1.1km/7분으로 표시용 fixture 상수이며 실계산/실위치가 아니다.

trackingSteps 상수는 0=`DEMO 합정 인근/ETA 42분`, 1=`DEMO 경로 중간/ETA 28분`, 2=`DEMO 뚝섬 인근/ETA 18분`. pickup.confirm의 event를 초기 step 0으로 해석하고 advance는 다음 step으로 이동한다. 마지막 step에서의 명시 advance는 step 2의 갱신 시각만 새 event로 기록하여 문제 재개 후에도 갱신할 수 있게 한다. 마지막 issue/resume 이후 advance가 없으면 기존 step을 숨긴다. 출발/도착예정 시간은 합성 clock+ETA에서 파생하며 state에 중복 저장하지 않는다.

### 7.2 UI 및 안전 경계 (T6)

- 합성 전용 배지 전역 고정. 주소/recipient note/연락 메모/요청사항 입력 바로 옆 ‘실제 개인정보 입력 금지 · 합성 예시만 사용’을 label/description으로 연결한다. 기본은 fixture selector/합성 예시 채우기다.
- 결제 패널: ‘Mock 에스크로 · 실제 결제 없음’. 위치 패널: ‘합성 위치 · GPS 사용 안 함’. 정산/시간/회수 설명: ‘합성 예시·정책 미확정’.
- 사용자 문자열은 오직 createElement/textContent/value로 전달한다. innerHTML/outerHTML/insertAdjacentHTML/document.write 및 사용자 입력 template 삽입 금지. SVG는 저장소의 고정 asset만. asset lookup은 enum ID map으로 하며 임의 src/href/URL을 허용하지 않는다.
- 외부 fetch/XHR/WebSocket/EventSource/sendBeacon/analytics/iframe/service worker/SDK/CDN/webfont 금지. geolocation/getUserMedia/file picker/input type=file/camera/연락처 권한/실제 카드·계좌·CVC field 금지. form native submit도 preventDefault, action 외부 URL 없음.
- CSP는 meta로 `default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'`를 계획한다. 배포 header 기능을 있다고 가정하지 않으며 최종 CSP 변경은 release review에 포함한다. inline event/script/style 없이 구현한다.
- 요청자/캐리어 UI 숨김은 CSS display:none이나 aria-hidden으로 private 값을 감추는 방식이 아니라 selector 단계에서 데이터를 제거한다. 개발자 도구/localStorage에는 합성 데이터가 남을 수 있음은 도움말에 명시한다.
- loading은 고정 공간 skeleton+aria-busy+진행 텍스트, reduced motion에서는 정지. 실패는 재시도/현재 상태 유지. disabled 이유는 인접 텍스트. 성공은 아이콘+문구+다음 CTA. 각 상태의 시각 리듬을 plain text로 대체하지 않는다.

## 8. 실행 단계: TDD 파일·명령·증거

아래 명령은 모두 저장소 루트 `/mnt/hermes/workspace/GAGIGO`에서 실행한다. 이 계획 작성 카드에서 아래 미래 테스트를 실행한 것으로 보고하지 않는다. 각 단계는 테스트 먼저 작성하여 RED를 확인한 뒤 최소 구현과 GREEN, 마지막 전체 회귀 순서다. import-not-found만으로 RED를 끝내지 말고 export가 생긴 뒤 핵심 assertion이 깨지는 RED도 기록한다. 테스트를 삭제/skip하여 GREEN을 만들지 않는다.

본문 단계 안의 축약 경로는 runtime의 경우 `docs/prototype/`, Node test는 `docs/prototype/tests/`, browser spec은 `tools/prototype-qa/tests/`를 기준으로 한다. 예를 들어 P2의 `role-switcher.js`는 `docs/prototype/js/components/role-switcher.js`, `demo.js`는 `docs/prototype/js/screens/demo.js`이며 §2 소유권 표의 경로를 따른다. P0는 도구 준비로 RED/GREEN 대상이 아니며, P8은 제품 코드를 추가하는 TDD 단계가 아니라 승인된 배포와 readback gate다.

### P0 — 변경 기준선과 개발 도구 (engineer)

- 읽기: PRODUCT/spec/이 계획/v0.2 notes, `git status --short`, `git diff --check`, `git ls-files`. 기존 변경 소유자 확인.
- 생성: `docs/prototype/package.json`, `tools/prototype-qa/package.json`, `tools/prototype-qa/package-lock.json`, `.gitignore`의 도구 제외 항목. 앱 코드는 아직 생성하지 않는다.
- 도구: `node --version`, `python3 --version`, `npm view @playwright/test version`, §2 설치 명령, `npm exec --prefix tools/prototype-qa -- playwright install chromium`.
- 테스트 runner smoke는 P1 schema 테스트부터. 버전·설치 로그·출발 git status를 QA 증거에 기록한다. runtime dependency 0과 도구 devDependency 구분을 reviewer가 확인한다.

### P1 — schema/reducer/policy/router/store/fixtures (engineer, 선행 기반)

1. 생성 테스트 `docs/prototype/tests/schema.test.mjs`, `fixtures.test.mjs` → 구현 `js/schema.js`, `js/fixtures.js`.
   - RED: `node --test docs/prototype/tests/schema.test.mjs docs/prototype/tests/fixtures.test.mjs`.
   - 모든 scenario 유효/독립 객체/결정론, DRAFT incomplete와 submit schema 분리, 잘못된 숫자/enum/fixture ID/중복 ID/다른 order 참조/선택 금액 불일치/가짜 grant/증빙 없는 SETTLED 거부를 먼저 실패시킨다.
   - GREEN: 같은 명령. evidence: TAP 원문과 scenario별 assertion, 가짜 selectedCarrierId key 거부 포함.
2. 생성 테스트 `docs/prototype/tests/reducer.test.mjs`, `policy.test.mjs`, `selectors.test.mjs` → 구현 `js/reducer.js`, `js/policy.js`, `js/selectors.js`, `js/format.js`.
   - RED: `node --test docs/prototype/tests/reducer.test.mjs docs/prototype/tests/policy.test.mjs docs/prototype/tests/selectors.test.mjs`.
   - §4 모든 전이/모든 반대 역할·잘못된 순서 거부, A→B 2개 제안, 동일 carrier 중복 거부, 선택 하나/금액 고정, unknown/중복/stale/result/retry/만료/예외 resume 보존, 1회 정산, 위치/주소/가액 DOM 전달 전 selector 테스트.
   - GREEN: 동일 명령. evidence: 정상 terminal state와 역행/권한 위반 no-op deepEqual, 입력 state freeze로 mutation 검출.
3. 생성 테스트 `docs/prototype/tests/router.test.mjs`, `screen-mapping.test.mjs` → 구현 `js/router.js`, `js/route-manifest.js`.
   - RED: `node --test docs/prototype/tests/router.test.mjs docs/prototype/tests/screen-mapping.test.mjs`.
   - static new 우선, step/4 alias replace, 모든 manifest route/role/status/부정 경로, URL>lastRoute, hash 없는 복원, malformed encoding, push render, pop/hash 중복, 외부 Back과 앱 Back 분리. History/window는 fake adapter 주입.
   - GREEN: 같은 명령. screenCoverage ID의 set가 01..22와 정확히 일치, 중복 없음, 각 route가 실제 resolve되고 허용 action을 can/dispatch로 증명.
4. 생성 테스트 `docs/prototype/tests/store.test.mjs` → 구현 `js/store.js`.
   - RED: `node --test docs/prototype/tests/store.test.mjs`.
   - getter/get/set/remove 예외, JSON corruption, future 원본 byte 보호+retry 차단, unsupported, pending→UNKNOWN reload, atomic save 실패 후 메모리 유지, debounce flush/cancel, 다른 탭 알림, 재시도는 reducer 재실행 안 함을 fake storage/clock로 검증.
   - GREEN: 같은 명령 후 `node --test docs/prototype/tests/*.test.mjs`.
- 완료 증거: 기반 TAP 로그, schema/transition/route coverage 표, fixture 전체 검증. DOM/브라우저는 아직 통과했다고 보고하지 않는다.

### P2 — 단일 화면 셸·공통 components (engineer; designer 시각 피드백)

- 먼저 생성 `tools/prototype-qa/playwright.config.mjs`, `tests/shell.spec.mjs`.
- 서버 설정: Playwright webServer command=`python3 -m http.server 8000 --directory .`, cwd=저장소 루트, baseURL=`http://127.0.0.1:8000/docs/prototype/`, reuseExistingServer=false. 이렇게 `/docs/prototype/` 하위 경로 import를 검증한다. 외부 인터페이스 대신 `--bind 127.0.0.1`도 command에 포함한다.
- RED: `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs shell.spec.mjs`.
- 생성/수정: `index.html`, `css/tokens.css`, `css/reset.css`, `css/layout.css`, `css/components.css`, `assets/placeholder-item.svg`, `assets/placeholder-pickup.svg`, `assets/placeholder-delivery.svg`, `assets/placeholder-value.svg`, `js/main.js`, `js/components/app-shell.js`, `role-switcher.js`, `status-banner.js`, `empty-error.js`, `js/screens/home.js`, `demo.js`.
- assertion: ko title/landmark/h1 한 개/동시 활성 화면 한 개, requester↔carrier A/B에서 order ID 불변, 전역 합성 경고, live region, nav/CTA 상태, loading/empty/error/disabled/hover/focus/active/success. 320px에서 고정 프레임/보드 가로 overflow 없음.
- GREEN: 위 동일 명령 및 P1 전체 Node suite. designer에게 320/390/768px와 각 공통 상태 캡처를 전달하고 피드백은 engineer만 소스에 반영한다.
- 완료 증거: 실제 렌더 screenshot/trace, 토큰 변경 이유. 아직 22개 거래 흐름 구현 완료로 표시하지 않는다.

### P3 — 22개 route/state/action 화면 연결 (engineer)

- 먼저 생성 `tools/prototype-qa/tests/screens.spec.mjs`, `happy-path.spec.mjs`, `navigation.spec.mjs`.
- RED: `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs screens.spec.mjs happy-path.spec.mjs navigation.spec.mjs`.
- 생성/수정: `js/components/request-form.js`, `offer-market.js`, `payment-panel.js`, `evidence-panel.js`, `tracking-panel.js`, `recovery-panel.js`; `js/screens/request.js`, `market.js`, `payment.js`, `match.js`, `pickup.js`, `tracking.js`, `delivery.js`, `completion.js`; `js/main.js`의 dispatch/render wiring, route-manifest의 최종 screen 연결.
- 각 화면을 아래 22행의 region/testId로 검증한다. 화면 개수를 DOM 상 동시에 22개 렌더하여 맞추지 않는다. 동일 route에 통합된 필드는 각 section의 label/validation/action으로 coverage를 증명한다.
- GREEN: 동일 browser 명령 + `node --test docs/prototype/tests/*.test.mjs`.
- 완료 증거: 새 context에서 happy 전 과정을 UI로 실행한 trace(중간 storage 주입으로 happy를 건너뛰지 않음), 두 제안 비교, 각 단계 역할/A/B 교차 확인, reload/Back가 도메인을 역전하지 않음.

| 화면 ID | canonical / 도달 상태·actor | 필수 region/testId · action/검증 |
|---|---|---|
| 01 | `#/home` / DRAFT requester | `screen-01` 시작→step/1, 미입력 submit disabled 이유 |
| 02 | `#/request/step/1` / DRAFT requester | `screen-02` 합성 주소/recipientContact 입력, 첫 오류 포커스, 수령인 승인 없음 |
| 03 | `#/request/step/2` / DRAFT requester | `screen-03` item/preview/value patch, 가액 증빙 carrier selector 제외 |
| 04 | `#/request/step/2` / DRAFT requester | `screen-04` 치수/무게/수량 patch, 0/음수/상한 초과 오류 |
| 05 | `#/request/step/3` / DRAFT requester | `screen-05` handling/포장/금지품목 확인, 미확인 next 차단 |
| 06 | `#/request/step/3` / DRAFT requester | `screen-06` deadline/dropoff/requestNote, 사전 동의/설명 검증 |
| 07 | `#/request/step/3` / DRAFT requester | `screen-07` transportModes/caps, 빈 수단·역전 범위 거부 |
| 08 | `#/request/review` / DRAFT requester | `screen-08` 두 동의→form.submit, step/4 replace alias |
| 09 | `#/market` / RECRUITING requester | `screen-09` no-offers + 임시 loading/error/retry→ready, 모집 유지 |
| 10 | `#/market` / RECRUITING carrier A | `screen-10` public 콜→offer/new, 거리/중첩/조건/상한, private 값 없음 |
| 11 | `#/offer/new` / RECRUITING 또는 OFFER_REVIEW carrier | `screen-11` createOffer A/B, 금액/ETA/mode guard, 각 활성 1개 |
| 12 | `#/market` / OFFER_REVIEW requester | `screen-12` hold/reject/approve, 선택 1개 및 B 차단 |
| 13 | `#/payment` / LOCKED requester | `screen-13` begin→PENDING, 합성 600초/Mock 표시·중복 방지 |
| 14 | `#/payment` / PAYMENT_FAILED requester | `screen-14` retry 새 attempt 또는 release, 선택/금액 유지 |
| 15 | `#/match` / MATCHED 선택 carrier | `screen-15` 성공만 매칭, 픽업만 상세 공개·전달 숨김 |
| 16 | `#/pickup` / PICKUP_EN_ROUTE 선택 carrier | `screen-16` begin/record 준비, 정확 픽업/대략 전달 |
| 17 | `#/pickup` / PICKUP_EVIDENCE 선택 carrier | `screen-17` 합성 사진/위치/시각/수량/외관/연락→confirm |
| 18 | `#/pickup` / PICKUP_MISMATCH 선택 carrier | `screen-18` reportMismatch/refuse→보류, resume→새 증빙 전 confirm 불가 |
| 19 | `#/tracking` / IN_TRANSIT requester 또는 선택 carrier | `screen-19` 위치·ETA·동등 텍스트, issue→LOCATION_ATTENTION에서 위치/ETA 완전 제거 |
| 20 | `#/delivery` / DELIVERY_EVIDENCE 선택 carrier | `screen-20` 사진/연락/사유/장소→completion.request, 비대면 동의 검증 |
| 21 | `#/delivery` / RECOVERY_REQUIRED 선택 carrier | `screen-21` unsafe→보류, resume 후 새 revision, 자동 완료 없음 |
| 22 | `#/completion` / COMPLETION_PENDING requester, SETTLED 양쪽 | `screen-22` confirm→1회 Mock 정산 또는 problem→보류, 자동 확인 없음 |

`screen-mapping.test.mjs`는 설계/notes의 기존 01–22 ID를 expected baseline으로 명시하고 manifest의 각 행과 집합 동등성을 검사한다. `screens.spec.mjs`는 manifest를 순회하되 임의로 누락된 manifest를 그대로 정답으로 쓰지 않고 동일 expected set를 독립 검증한다. 각 행의 DOM region+기대 CTA+양/음 action 결과를 실제 브라우저에서 assertion한다. 하나의 generic ‘화면 있음’ 테스트로 대체하지 않는다.

### P4 — 실패 fixtures·동일 거래 복구·영속 예외 (engineer)

- 먼저 생성 `tools/prototype-qa/tests/failures.spec.mjs`, `storage.spec.mjs`, `privacy.spec.mjs`; P1 reducer/store/selector 테스트에 경계 사례 추가.
- RED: `node --test docs/prototype/tests/reducer.test.mjs docs/prototype/tests/store.test.mjs docs/prototype/tests/selectors.test.mjs` 및 `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs failures.spec.mjs storage.spec.mjs privacy.spec.mjs`.
- 구현 수정 경로: `js/fixtures.js`, `reducer.js`, `store.js`, `policy.js`, `selectors.js`, `components/payment-panel.js`, `recovery-panel.js`, `tracking-panel.js`, `screens/demo.js`(소유자 engineer 유지).
- 검증: 모든 §7 scenario를 scenario UI로 선택→reload→허용 복구, unknown 재확인 같은 attempt/추가 begin 없음, failure 이후만 새 attempt, pending reload, 명시 만료, stale result, 키 corruption/future 원본 byte 비교, set/get/remove 오류, reset 취소 시 무변경, resume와 restart의 ID/증빙/이력 차이.
- private 정보는 text뿐 아니라 DOM attributes/aria-label/hidden subtree에도 없는지 검사. 악성 입력 `<img src=x onerror=...>`가 text로만 보이고 요청/실행이 없는지 검증한다.
- GREEN: 위 동일 명령, P3 suite 회귀.
- 완료 증거: 실패/복구 trace 및 storage before/after(합성 데이터만), 각 예외의 preserved fields deepEqual, 완료/정산 우회 음성 테스트 결과.

### P5 — 접근성·반응형·상태 UI (engineer; designer 시각 검수)

- 먼저 생성 `tools/prototype-qa/tests/accessibility.spec.mjs`, `docs/prototype/tests/manual-qa.md`.
- RED/GREEN 명령: `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs accessibility.spec.mjs`를 수정 전/후 각각 실행.
- 수정 경로: `index.html`, `css/tokens.css`, `reset.css`, `layout.css`, `components.css`, `js/components/app-shell.js`, `request-form.js`, `empty-error.js`, `status-banner.js`, `recovery-panel.js`, `js/router.js`. 다른 파일 수정 필요 시 ownership 표와 수용기준에 먼저 명시한다.
- 자동 assertion: 모든 interactive target bounding box >=44×44 CSS px, primary 높이>=48; 320/360/390/768/1280px scrollWidth<=clientWidth; labels/legend/aria-invalid/describedby/alert/aria-busy; nav current 표시; reduced-motion에서 animation/transition 정지; dialog tab loop/Escape/trigger 복귀; route h1 포커스; sticky CTA와 focused field intersection 가림 없음.
- 수동: 실제 브라우저 200% zoom(단순 screenshot scale 대체 금지), 320px reflow와 긴 한글 입력, keyboard-only happy/실패·role A/B·모든 dialog, screen reader live status/오류 순서, focus ring 가림, 모바일 safe-area와 소프트 키보드 열린 폼 검수. 200%와 320px을 각각 기록하고 가능한 결합도 검수한다.
- 색 대비: 적용된 실제 foreground/background 조합을 계산해 normal text>=4.5:1, large text>=3:1, 필수 UI/포커스 식별>=3:1 확인. 앰버 배경 위 흰 글자 대신 검정 ink 사용. disabled는 이유/명확한 상태 제공. 색만으로 오류/성공을 전달하지 않는다.
- 지도 대안: 정상 지역/갱신/ETA/이동 상태를 동등 텍스트로, LOCATION_ATTENTION/종료 상태는 위치 없는 종료 문구로 확인한다.
- 완료 증거: designer의 실제 상태별 시각 검수, contrast 계산표/viewport/zoom/reduced-motion 캡처, 수동 keyboard/screen reader 기록. 자동 assertion만으로 WCAG 준수 인증을 주장하지 않는다.

### P6 — 전체 회귀·네트워크/정적 검사·reviewer 승인 (독립 QA)

- 먼저 생성 `tools/prototype-qa/static-check.mjs`, `docs/prototype/tests/static-boundaries.test.mjs`, `tools/prototype-qa/tests/network.spec.mjs`.
- RED: 금지 외부 import/사용자 innerHTML/fetch/권한 API 패턴을 검사기의 in-memory 음성 fixture로 넣어 탐지 실패를 확인한다. 앱 소스에 위험 코드를 심지 않는다.
- GREEN: `node tools/prototype-qa/static-check.mjs`, `node --test docs/prototype/tests/*.test.mjs`, `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs`.
- 정적 검사 범위는 `docs/prototype/` source/assets(역사 wireframe 제외): 외부 URL/import/CDN, fetch/XHR/socket/beacon, 권한/업로드/payment input, HTML 삽입 API, inline handlers, 외부 form action, 실제 개인정보로 의심되는 fixture, root-absolute asset 경로, missing local asset. schema의 합성 ID whitelist도 함께 테스트한다. 정적 탐지만으로 개인정보 부재를 완전 보장하지 않으며 reviewer가 fixture 문자열을 독립 열람한다.
- network.spec: fresh browser context에서 document 시작 전 request/console/pageerror listener와 tracing/HAR 활성. cache/service worker 없음. happy+모든 실패+reload/deep link/reset 전체 실행 중 요청을 수집한다. 허용은 같은 origin의 `/docs/prototype/` 문서·JS·CSS·SVG만(배포 시 `/gagigo/prototype/`). POST/PUT/DELETE/beacon/websocket/다른 origin/API 요청은 0, permission prompt도 0이어야 한다. resource 로딩 외 실제 개인정보·결제·위치 전송 없음 확인.
- `git diff --check`, 신규 파일 whitespace 검사, v0.2 HTML/notes/PNG hash 기준선 비교, scope diff 확인. syntax는 모든 runtime `.js`에 `node --check <파일>`을 각각 적용(체크 대상 명단/결과 기록). JS+JSDoc/runtime schema이며 TS typecheck는 N/A, 앱 build는 무빌드로 N/A라고 명시한다. 없는 npm run build/lint/typecheck를 성공했다고 적지 않는다.
- engineer가 구현 phase를 종료하고 reviewer 독립 QA lane으로 전달한다. reviewer는 새 context에서 동일 명령과 수동 matrix를 독립 재실행, 결과/합성 trace를 자기 카드에 기록한다. reviewer의 승인과 deployment instruction 전에는 커밋/push/Pages 링크 변경 금지. 승인 대상 source hash/revision을 handoff에 명시하며 이후 수정은 해당 검증을 다시 받는다.

### P7 — 마지막 문서·Pages 링크 정렬 (별도 작업, engineer)

- 선행: P6 구현 QA 승인, designer 검수 완료, reviewer의 이 단계 진행 승인. 이 계획 카드는 여기까지 실행하지 않는다.
- 먼저 생성 `docs/prototype/tests/docs-links.test.mjs`: prototype index 실존/상대경로 링크, 원본 v0.2 링크 보존, README/context/memory의 최신 권위·무빌드 안내 검증.
- RED: `node --test docs/prototype/tests/docs-links.test.mjs`.
- 수정: `docs/index.html`에 `./prototype/#/home` 앱 링크 추가하되 v0.2/보드 링크 유지. README/PROJECT_CONTEXT/MEMORY는 PRODUCT를 최신 기준으로 분류하고 2026-12-08 Flutter 계획 등 역사 자료는 개별 경로로만 명시(계획 폴더 전체를 역사로 분류하지 않음). Flutter 후속 구현 후보/실인증/등록 후 역할 노출/실채팅 잔재를 합성 A/B 전환·데모 연락 표시로 정렬한다.
- `PRODUCT.md`의 DESIGN.md 생성 시점 한 줄을 구현 후 확정으로 정렬하며 나머지 승인된 제품 모델은 바꾸지 않는다. `DESIGN.md`를 실제 토큰/컴포넌트 구조/모바일 상태/a11y 측정·미검증 한계로 생성한다. 이 프로젝트 메모에도 모듈 경로/권한·payment/storage 규칙과 review 교훈을 간결히 기록한다. 과거 wireframe notes의 Flutter 후보를 고쳐 쓰지 않는다.
- GREEN: 위 docs-links 명령 + 전체 P6 명령. 문서·진입점 diff를 reviewer가 재확인한다.
- 완료 증거: 문서 권위 불일치 해소, 링크 HTTP/브라우저 확인, 원본 hash 불변, 배포 전 최종 변경 명단. 이 단계 자체는 배포가 아니다.

### P8 — 승인된 별도 Pages 배포와 게시 후 검증 (engineer)

- 별도 release 카드에서만 수행. reviewer의 최종 exact 변경 승인+deployment instruction, 모든 QA 증거, 배포할 파일 allowlist, 원격 저장소/Pages source를 확인한다. 다른 카드의 기존 PRODUCT/spec 변경을 무단 일괄 add/commit하지 않는다.
- 승인된 파일만 커밋/push하여 현행 `main` `/docs` Pages 게시를 유지한다. GitHub/API 작업은 실제 명령과 응답/commit/run ID를 기록한다. 실패 시 미배포/미검증으로 보고한다.
- 예상 새 URL(아직 게시됨을 뜻하지 않음): `https://kkomjirak.github.io/gagigo/prototype/#/home`.
- 기존 공개 URL `https://kkomjirak.github.io/gagigo/` 및 `/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html` 보존 확인. 새 prototype document/JS/CSS/SVG HTTP 200/MIME와 승인 source hash 비교, fresh profile에서 happy·8 fixture·unknown reload·deep-link·Back·reset·network 재검증.
- 완료 증거: 실제 commit/Pages deployment ID/공개 URL/readback HTTP·hash·브라우저 trace. 네트워크 허용 경로는 실제 `/gagigo/prototype/` subpath로 확인한다. 승인만 있고 공개 readback이 없으면 배포 검증 완료라고 쓰지 않는다.

## 9. 증거·완료 조건과 추적 체크리스트

### 9.1 증거 규약

- P1부터 테스트 실행 명령·exit code·TAP/Playwright 원문 로그를 보관한다. 실패했던 RED assertion과 GREEN을 구분한다.
- 스크린샷/trace/HAR/contrast 표는 각 구현/QA 카드의 첨부 또는 해당 카드 scratch 절대경로로 제공하고 `manual-qa.md`에 ID/viewport/role/scenario/기대·실제/증거 위치를 연결한다. node_modules, HAR, trace를 Pages source에 게시하지 않는다.
- reviewer에게 changed_files, task breakdown, ownership map, 실제 test commands/results, 알려진 한계, deployment gate를 구조화해 전달한다. 계획상의 명령과 실제 수행 결과를 섞지 않는다.
- 구현 수용은 22개 coverage 통과뿐 아니라 invalid actions, private DOM absence, storage 보호, 예외 재개 보존, 접근성 수동 검수까지 모두 포함한다.

### 9.2 Q/T 추적 (계획 반영 완료; 구현 통과를 뜻하지 않음)

- [x] Q1 — §3.2/3.4, §4.1, P1/P3: activeCarrierId A/B, 각 활성 1개, OFFER_REVIEW 추가 제안, 선택 carrier만 fulfillment.
- [x] Q2 — §3.4, §4.1, §6, P1/P4: unknown/reload 보류·같은 attempt 재확인, 실패 후 새 attempt, stale 결과 거부, 명시 만료.
- [x] Q3 — §4.2, P1/P4: 예외별 resumeTo/actor/선행조건, 동일 거래·금액·증빙·이력 보존, restart 분리, 자동 완료/정산/주소 grant 금지.
- [x] T1 — §1.1/5, P1/P3: route manifest/new 우선/step4 canonical/4단계와 22행 실행 coverage.
- [x] T2 — §3/7, P1: nested schema, Offer enum, 참조 무결성, 숫자·수단·상한·ETA, 사진/위치/연락/장소 필드 일치.
- [x] T3 — §6, P1/P4: 미래 version 원본 우선 보호, getter/get/set/remove 예외, 영속/일시 분리, debounce flush/cancel.
- [x] T4 — §4.3, P1/P4/P5: LOCATION_ATTENTION 비위치 metadata만, 위치/ETA/marker 제거, 재개 후 명시 advance.
- [x] T5 — §5.2, P1/P3: push 직접 render, pop/hash dedupe, URL>lastRoute, 헤더 Back/브라우저 이탈 구분.
- [x] T6 — §7.2, P4/P6: 합성 경고/fixture 기본값/textContent/private DOM 제거, localStorage 보안 한계, static+network 증거.
- [x] T7 — §2/P0–P8: 경로별 engineer 단독 작성, designer 피드백, reviewer 독립 QA, 개발용 Node/Playwright, 별도 배포.
- [x] T8 — §1/P7: PRODUCT 최신 권위/Flutter 잔재 정리, DESIGN 구현 후, 역사 자료 불변, 마지막 링크/문서 단계.

### 9.3 이 계획 카드의 실제 검증 범위

이번 카드에서는 문서 구조·22개 행/Q1–Q3/T1–T8 포함 여부·명령/소유권·scope를 검사한다. 앱 구현·RED/GREEN 실행·브라우저/a11y 검증·커밋·배포는 수행하지 않는다. 계획 작성 전후 입력 파일 SHA-256과 git status/diff를 비교하여 기존 수정은 그대로 두고 이 계획만 추가했음을 검증한다. 앱 build/lint/typecheck는 문서 전용 카드이므로 해당 없음이며, 구현 이후 P1–P8 증거로 별도 입증해야 한다.

실제 자기검토 결과:

- 일반 파일 검색 count: 화면 매핑 표 22행, Q1–Q3/T1–T8 체크 항목 11개. 검색 원문으로 ID 01–22가 순서대로 각각 한 번 존재함을 대조했다.
- `git diff --check` 오류 없음. 새 문서의 `git diff --no-index --check /dev/null <계획 경로>`도 whitespace 진단 없음(신규 파일 차이로 exit 1은 정상이며 테스트 실패/빌드 결과로 해석하지 않음).
- PRODUCT/PROJECT_CONTEXT/MEMORY/README/docs index/설계/v0.2 HTML/notes의 SHA-256은 시작 기준과 동일. `git diff --exit-code -- docs/product/wireframes/` 출력 없음으로 원본 변경 없음 확인.
- git status는 선행 PRODUCT 수정·spec untracked를 보존하고 새 계획 파일만 추가했다. 기존 변경을 ‘깨끗한 working tree’로 표현하지 않는다.
- 임의 Python snapshot/집계 및 execute_code는 무인 승인 정책으로 실행되지 않았다. 우회하지 않고 허용된 일반 read/search/git/sha256sum 도구로 검증했다. 전체 자동 문서 검증 스크립트가 통과했다고 주장하지 않는다.
