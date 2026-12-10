# GAGIGO Kakao Map Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 승인된 Direction A 경로 우선 지도/바텀시트를 요청 작성 1/4에 통합하고, Kakao Maps JavaScript SDK를 필요할 때만 불러오며, 지도 없이도 주소를 선택·저장·제출할 수 있게 한다.

**Architecture:** 기존 schema v1과 `gagigo.prototype.v1` 저장 구조는 바꾸지 않는다. 좌표, Kakao 객체, 검색 결과, SDK 오류는 메모리 전용 `MapSession`에만 두고, 사용자가 후보를 명시 확인할 때만 기존 `form.patch`로 `pickupArea`/`pickupAddress` 또는 `deliveryArea`/`deliveryAddress`를 갱신한다. provider-neutral adapter 뒤에 Kakao 구현을 두며, 저장소의 기본 runtime config는 `null`, 배포 artifact만 GitHub Actions가 공개 브라우저용 JavaScript 키를 주입한다.

**Tech Stack:** 정적 HTML, CSS custom properties, Vanilla JavaScript ES modules, Node `node:test`, Playwright 1.65.2, Kakao Maps JavaScript SDK v3 `services` library, GitHub Pages Actions artifact deployment

**Spec:** `docs/map-concept/MAP_EXPERIENCE.md` Direction A

## Global Constraints

- 현재 앱은 build 없는 `/docs` 정적 앱이다. 앱 runtime dependency와 프레임워크를 추가하지 않는다. 배포용 staging script는 Node 표준 라이브러리만 사용한다.
- `schemaVersion: 1`, `gagigo.prototype.v1`, 기존 request shape, reducer/domain event, selector 공개 단계를 유지한다. 좌표와 provider response를 localStorage, URL, History, domain event, analytics, console에 넣지 않는다.
- 지도는 사용자가 `지도에서 선택`을 누를 때만 lazy-load한다. 앱 부팅, route 진입, rerender는 SDK나 geolocation을 자동 요청하지 않는다.
- 1차 범위에서 GPS 권한, `navigator.geolocation`, 실시간 추적, Kakao/기타 REST secret, 실제 route/directions API, OAuth redirect, 로그인은 금지한다.
- 공개 JavaScript 키 이름은 `KAKAO_MAP_JAVASCRIPT_KEY`다. 저장소·계획·로그·스크린샷에는 값 대신 `[REDACTED]`만 쓴다. 배포 artifact에서 이 키는 브라우저에 공개되므로 origin 제한·quota·alert가 보안 경계이며 비밀로 주장하지 않는다.
- Kakao JavaScript SDK domain에는 production origin `https://kkomjirak.github.io`를 등록한다. 저장소 path `/gagigo/`는 origin 등록값이 아니다. localhost 실 SDK 검증을 승인할 때만 정확한 local origin을 별도로 등록한다. 지도 전용 통합에는 Kakao Login redirect URI를 만들지 않는다.
- CSP 허용 host는 현재 공식 SDK 동작에 필요한 `https://dapi.kakao.com`, `https://t1.kakaocdn.net`, `https://mts.kakaocdn.net`으로 제한한다. wildcard, REST key, `unsafe-eval`, 임의 CDN을 추가하지 않는다.
- Kakao가 streets/buildings/labels/tiles/attribution을 렌더한다. GAGIGO는 승인된 local SVG marker/control과 product state만 소유한다. provider attribution을 가리거나 tile screenshot을 asset으로 저장하지 않는다.
- 모든 예시는 합성 데이터만 사용한다. 실제 키, 사용자 주소, 사용자 좌표, raw provider response, query-string이 포함된 SDK/geocoder URL을 문서·테스트 로그·HAR·task comment에 남기지 않는다.
- 44px minimum target, 48px primary target, 3px focus ring, 320/375/430/1280px reflow, 실제 200% browser zoom, reduced motion, software-keyboard overlap, map text alternative를 유지한다.
- 구현 중에는 작은 local commit으로 exact source를 고정하되, 독립 source 승인 전 push/Pages 설정 변경/배포를 하지 않는다. 배포는 `implementation → independent reviewer exact-source approval → exact SHA Pages deployment → independent public-URL verification` 순서다.

## Review Focus

- 느린 이전 검색 callback이 최신 query/endpoint 후보를 덮어쓰지 않아야 한다. Task 2의 generation-token Node test와 Task 5 browser race test가 이를 고정한다.
- SDK timeout/retry/rerender가 script, listener, marker, polyline을 중복 생성하지 않아야 한다. Task 3 loader/adapter lifecycle test가 이를 고정한다.
- key 미설정, CSP 차단, SDK/network/search 실패에서도 이미 확인한 주소와 manual fields가 유지되고 다음 단계가 가능해야 한다. Task 1 config test와 Task 5 fallback tests가 이를 고정한다.
- 200% zoom 또는 software keyboard에서 바텀시트/CTA가 bottom nav와 attribution을 가리거나 focus를 화면 밖에 두지 않아야 한다. Task 5 viewport/zoom/keyboard assertions가 이를 고정한다.
- 외부 요청 allowlist가 넓어져 REST secret, geolocation, arbitrary CDN이 들어오지 않아야 한다. Task 1 static negative fixtures와 Task 7 sanitized network audit가 이를 고정한다.

---

## File Map and Locked Interfaces

### New runtime files

- `docs/prototype/runtime-config.js` — committed fallback: `globalThis.__GAGIGO_RUNTIME_CONFIG__ ??= Object.freeze({kakaoMapJavaScriptKey:null})`; no credential value. `??=` preserves the Playwright pre-navigation synthetic test seam.
- `docs/prototype/js/maps/map-session.js` — provider-independent transient state, service-area classification, stale-result generation guard.
- `docs/prototype/js/maps/provider-adapter.js` — JSDoc contract and inert/unconfigured adapter.
- `docs/prototype/js/maps/kakao-loader.js` — one lazy SDK script, timeout/retry, `autoload=false&libraries=services`, no logging.
- `docs/prototype/js/maps/kakao-adapter.js` — Kakao Map/Places/Geocoder/Marker/Polyline wrapper and cleanup.
- `docs/prototype/js/maps/map-controller.js` — mounts the adapter to Direction A DOM and returns one `destroy()`.
- `docs/prototype/js/components/map-location-picker.js` — semantic map stage, endpoint tabs, search/result/empty/error/outside/disabled/manual fallback UI.
- `docs/prototype/assets/map-*.svg` — byte-identical copies of the approved pickup/dropoff/candidate markers and search/route/retry/current-location controls, renamed with the `map-` prefix.

### New tests and deployment files

- `docs/prototype/tests/map-session.test.mjs`
- `docs/prototype/tests/map-runtime-config.test.mjs`
- `docs/prototype/tests/kakao-loader.test.mjs`
- `docs/prototype/tests/kakao-adapter.test.mjs`
- `tools/prototype-qa/fixtures/fake-kakao-sdk.js`
- `tools/prototype-qa/tests/map-picker.spec.mjs`
- `tools/prototype-qa/tests/map-fallback.spec.mjs`
- `tools/prototype-qa/tests/map-network.spec.mjs`
- `tools/prototype-qa/tests/map-public.spec.mjs`
- `tools/prototype-qa/playwright.public.config.mjs`
- `tools/pages/build-pages.mjs`
- `tools/pages/build-pages.test.mjs`
- `.github/workflows/deploy-pages.yml`

### Existing files to modify

- `docs/prototype/index.html` — load local runtime config before `main.js`; minimum CSP host allowlist.
- `docs/prototype/js/components/request-form.js` — replace step 1’s leading address block with Direction A picker plus the preserved manual fields.
- `docs/prototype/js/screens/request.js` — pass map UI state without changing request/domain view shape.
- `docs/prototype/js/main.js` — own one map session/controller; mount after render and destroy before DOM replacement/router teardown.
- `docs/prototype/css/tokens.css`, `layout.css`, `components.css` — semantic map tokens, stable 264px stage, sheet/search/control states, safe-area/keyboard/reduced-motion rules.
- `docs/prototype/tests/static-boundaries.test.mjs`, `tools/prototype-qa/static-check.mjs` — exact-file/exact-origin Kakao allowlist; all other external/network/permission rules remain negative.
- `tools/prototype-qa/tests/network.spec.mjs`, `accessibility.spec.mjs`, `screens.spec.mjs`, `request-input.spec.mjs` — preserve default offline behavior, screen 02 coverage, schema-v1/localStorage and input-error regressions.
- `.gitignore` — ignore only `.pages/` staging output and `.pages-manifest.json` evidence generated from an approved SHA.
- `docs/prototype/DESIGN.md`, `MEMORY.md` — after source passes, record the implemented map tokens/lifecycle/credential boundary and verified limitations.

### Exact provider-neutral types

```js
// JSDoc contracts; not persisted.
/** @typedef {'pickup'|'dropoff'} Endpoint */
/** @typedef {'idle'|'unconfigured'|'loading'|'ready'|'error'} MapPhase */
/** @typedef {'idle'|'loading'|'ready'|'empty'|'error'} SearchStatus */
/** @typedef {'inside'|'outside'|'unknown'} ServiceArea */
/** @typedef {{
 * id:string, label:string, addressText:string,
 * lat:number, lng:number,
 * areaCode:'demo_hapjeong'|'demo_seongsu'|null,
 * source:'search'|'map-click'
 * }} LocationCandidate */
```

`createMapSession({classifyServiceArea})` produces:

- `getState()` → `{phase,activeEndpoint,candidate,confirmed,search,serviceArea,errorCode}`
- `setActiveEndpoint(endpoint)`
- `beginLoad()`, `markReady()`, `fail(errorCode)`, `retry()`
- `beginSearch(query)` → numeric generation
- `resolveSearch(generation, candidates)`, `rejectSearch(generation, errorCode)`; stale generations return `false` without mutation
- `propose(candidate)` sets `serviceArea` from `candidate.areaCode`; `confirmCandidate()` → `{endpoint,candidate}` only when `serviceArea==='inside'`, otherwise `null`
- `destroy()`; clears transient candidates/results only

`DEMO_SERVICE_AREAS`는 기존 enum과 맞춘 아래 합성 분류값으로 고정한다. 이는 상용 서비스 범위나 사용자 위치가 아니다.

```js
{
  demo_hapjeong: {center:{lat:37.5495,lng:126.9138},radiusMeters:2500},
  demo_seongsu: {center:{lat:37.5446,lng:127.0557},radiusMeters:2500}
}
```

`classifyServiceArea`는 Haversine distance가 반경 이내인 가장 가까운 area를 반환하고, 둘 다 밖이면 `null`, 거리가 정확히 같으면 area code 오름차순을 사용한다. 테스트는 각 center를 inside로, `{lat:37.5665,lng:126.9780}`을 outside로 고정한다.

`createKakaoMapAdapter({loader,key})` produces:

- `loadMap({container,center,level,onMapClick}) -> Promise<void>`
- `setCenter({lat,lng}) -> void`
- `searchPlaces(query) -> Promise<LocationCandidate[]>`
- `reverseGeocode({lat,lng}) -> Promise<LocationCandidate|null>`
- `setMarkers({pickup,dropoff,candidate}) -> void`
- `drawRoute({pickup,dropoff}) -> void` — straight demo polyline only; never claims real routing/distance/ETA
- `fitRoute() -> void`
- `destroy() -> void` — removes every Kakao event listener and calls `setMap(null)` on markers/polyline

`createKakaoSdkLoader({document,globalScope,setTimer,clearTimer,timeoutMs=8000})` produces `{load(key),destroy()}`. `load(key)` returns one shared `Promise<KakaoMapsNamespace>` while pending/fulfilled; a timeout or script error rejects with a stable code and clears the shared promise so the next explicit retry can create one new script. `destroy()` removes only loader-owned listeners/script and never logs or returns the script URL/key.

`readMapRuntimeConfig(globalScope=globalThis)` accepts only a plain object whose sole key is `kakaoMapJavaScriptKey`; the value is either `null` or an 8–200 character string with no leading/trailing whitespace or control characters. Missing/malformed config returns `{kakaoMapJavaScriptKey:null}` without throwing or echoing the rejected value.

`mountMapController({root,session,adapter,onConfirm,announce})` returns `{destroy()}`. `onConfirm(endpoint,candidate)` dispatches only the existing `form.patch`: pickup maps to `pickupArea`/`pickupAddress`, dropoff maps to `deliveryArea`/`deliveryAddress`; it resets `sameAddressAcknowledged` when equality changes. It never adds coordinates or provider data to the patch.

---

### Task 1: Runtime config, CSP, and narrow static boundary

**Files:**
- Create: `docs/prototype/runtime-config.js`
- Create: `docs/prototype/tests/map-runtime-config.test.mjs`
- Modify: `docs/prototype/index.html:3-15`
- Modify: `docs/prototype/tests/static-boundaries.test.mjs`
- Modify: `tools/prototype-qa/static-check.mjs:4-26`

**Interfaces:**
- Consumes: existing meta CSP and `scanSource(source,file)`.
- Produces: `readMapRuntimeConfig(globalScope=globalThis) -> {kakaoMapJavaScriptKey:string|null}` in `provider-adapter.js` (Task 2); exact source/config and static allowlist contracts.

- [ ] **Step 1: Write failing config and static-boundary tests**

Add assertions that source `runtime-config.js` uses the exact `??=` frozen-null fallback, never `[REDACTED]` or a key-shaped value; `index.html` loads it before `main.js`; CSP contains only the three approved hosts in their required directives; `scanSource` accepts the exact SDK base URL only in `js/maps/kakao-loader.js` and still rejects the same URL from another file, arbitrary Kakao REST URLs, wildcards, `fetch`, geolocation, WebSocket, inline handlers, and external scripts in HTML.

- [ ] **Step 2: Run RED**

Run: `node --test docs/prototype/tests/map-runtime-config.test.mjs docs/prototype/tests/static-boundaries.test.mjs`

Expected: FAIL because runtime config and the scoped exception do not exist; the existing scanner reports the exact Kakao SDK URL as `external URL`.

- [ ] **Step 3: Add the minimum source config, CSP, and path-aware scanner rule**

Use CSP:

```text
default-src 'self'; script-src 'self' https://dapi.kakao.com https://t1.kakaocdn.net; style-src 'self'; img-src 'self' data: https://t1.kakaocdn.net https://mts.kakaocdn.net; connect-src https://dapi.kakao.com; object-src 'none'; base-uri 'none'; form-action 'none'
```

Keep scanner exceptions as `(rule, exact relative file, exact URL/pattern)` tuples; do not remove the global external/network rules.

- [ ] **Step 4: Run GREEN and current static scan**

Run: `node --test docs/prototype/tests/map-runtime-config.test.mjs docs/prototype/tests/static-boundaries.test.mjs && node tools/prototype-qa/static-check.mjs`

Expected: all focused tests PASS; static scan returns `findings: []`. The runtime app remains offline because the committed key is `null`.

- [ ] **Step 5: Commit**

```bash
git add docs/prototype/runtime-config.js docs/prototype/index.html docs/prototype/tests/map-runtime-config.test.mjs docs/prototype/tests/static-boundaries.test.mjs tools/prototype-qa/static-check.mjs
git commit -m "test: define Kakao map runtime boundary"
```

### Task 2: Provider-neutral transient session and schema-v1 preservation

**Files:**
- Create: `docs/prototype/js/maps/map-session.js`
- Create: `docs/prototype/js/maps/provider-adapter.js`
- Create: `docs/prototype/tests/map-session.test.mjs`
- Modify: `docs/prototype/tests/schema.test.mjs`
- Modify: `docs/prototype/tests/store.test.mjs`
- Modify: `docs/prototype/tests/selectors.test.mjs`

**Interfaces:**
- Consumes: the exact `MapSession` and adapter contracts above; existing `form.patch`, request shape, and selectors.
- Produces: pure session state and `readMapRuntimeConfig`; no DOM or Kakao references.

- [ ] **Step 1: Write failing session tests**

Cover endpoint switching, valid/invalid candidate normalization, `serviceArea` transitions (`unknown → inside|outside`), `areaCode:null` confirmation rejection, explicit confirmation, two confirmed endpoints, empty/error search, and a race where generation 1 resolves after generation 2 and must be ignored. Assert no session state key is accepted by `validateState`, no coordinate appears after store flush/reload, and carrier selectors retain the current staged address disclosure.

- [ ] **Step 2: Run RED**

Run: `node --test docs/prototype/tests/map-session.test.mjs docs/prototype/tests/schema.test.mjs docs/prototype/tests/store.test.mjs docs/prototype/tests/selectors.test.mjs`

Expected: FAIL with missing `createMapSession`/`readMapRuntimeConfig`; existing schema/store/selector assertions remain green.

- [ ] **Step 3: Implement the pure state and inert adapter**

Use finite coordinate checks, the locked `DEMO_SERVICE_AREAS`/Haversine rule above, and 160-character address limits. An outside candidate remains visible for correction but cannot be confirmed. Do not edit `schema.js`, `reducer.js`, `store.js`, or `selectors.js` unless a regression test proves an existing defect; the intended GREEN path changes only new map files/tests.

- [ ] **Step 4: Run GREEN**

Run the RED command again.

Expected: all focused tests PASS; serialized state remains schemaVersion 1 and contains no `lat`, `lng`, `candidate`, `kakao`, or search query.

- [ ] **Step 5: Commit**

```bash
git add docs/prototype/js/maps/map-session.js docs/prototype/js/maps/provider-adapter.js docs/prototype/tests/map-session.test.mjs docs/prototype/tests/schema.test.mjs docs/prototype/tests/store.test.mjs docs/prototype/tests/selectors.test.mjs
git commit -m "feat: add transient map session contract"
```

### Task 3: Kakao lazy loader and adapter lifecycle

**Files:**
- Create: `docs/prototype/js/maps/kakao-loader.js`
- Create: `docs/prototype/js/maps/kakao-adapter.js`
- Create: `docs/prototype/tests/kakao-loader.test.mjs`
- Create: `docs/prototype/tests/kakao-adapter.test.mjs`

**Interfaces:**
- Consumes: `LocationCandidate`, `createKakaoMapAdapter` contract, runtime public key.
- Produces: one lazy SDK promise and the provider-neutral operations used by Task 4.

- [ ] **Step 1: Write failing loader tests with fake document/timers/global**

Assert no script before `load`, exact `https://dapi.kakao.com/v2/maps/sdk.js?appkey=…&libraries=services&autoload=false`, URL-encoded key, one script for concurrent callers, `kakao.maps.load` completion, timeout code `SDK_TIMEOUT`, script error code `SDK_LOAD_FAILED`, retry after failure, and no key or full URL in error strings.

- [ ] **Step 2: Write failing adapter tests with a fake Kakao namespace**

Assert normalized search/reverse-geocode DTOs, map-click callback, local SVG markers, straight `Polyline`, fit bounds, empty/status error mapping, and `destroy()` listener/overlay cleanup. Mount/destroy twice and assert counts return to zero each time.

- [ ] **Step 3: Run RED**

Run: `node --test docs/prototype/tests/kakao-loader.test.mjs docs/prototype/tests/kakao-adapter.test.mjs`

Expected: FAIL with missing modules, then—with exported stubs—fail on one-script, normalization, and cleanup assertions.

- [ ] **Step 4: Implement the minimum loader and adapter**

Use only the JavaScript SDK `services.Places` and `services.Geocoder`. Convert callbacks to Promises and map provider status to stable codes (`SEARCH_EMPTY`, `SEARCH_FAILED`, `GEOCODE_EMPTY`, `GEOCODE_FAILED`). Never stringify the raw response/error. Do not use Kakao REST headers/key or a route API.

- [ ] **Step 5: Run GREEN and static checks**

Run: `node --test docs/prototype/tests/kakao-loader.test.mjs docs/prototype/tests/kakao-adapter.test.mjs docs/prototype/tests/static-boundaries.test.mjs && node tools/prototype-qa/static-check.mjs`

Expected: all tests PASS and static findings remain empty.

- [ ] **Step 6: Commit**

```bash
git add docs/prototype/js/maps/kakao-loader.js docs/prototype/js/maps/kakao-adapter.js docs/prototype/tests/kakao-loader.test.mjs docs/prototype/tests/kakao-adapter.test.mjs
git commit -m "feat: add Kakao map adapter lifecycle"
```

### Task 4: Direction A picker in request step 1

**Files:**
- Create: `docs/prototype/js/components/map-location-picker.js`
- Create: `docs/prototype/js/maps/map-controller.js`
- Create: approved `docs/prototype/assets/map-*.svg`
- Modify: `docs/prototype/js/components/request-form.js:23-28`
- Modify: `docs/prototype/js/screens/request.js:1-6`
- Modify: `docs/prototype/js/main.js:23-90`
- Modify: `docs/prototype/css/tokens.css`, `layout.css`, `components.css`
- Modify: `tools/prototype-qa/tests/screens.spec.mjs`

**Interfaces:**
- Consumes: Task 2 session, Task 3 adapter, existing `form.patch`, `announce`, render/router lifecycle.
- Produces: semantic Direction A DOM and one controller `destroy()` per mount.

- [ ] **Step 1: Extend screen 02 browser coverage before UI code**

In `screens.spec.mjs`, require `보내는 곳`/`받는 곳` endpoint tabs, `지도에서 선택`, disabled current-location control with adjacent explanation, preserved manual select/text fields, 264px reserved map stage, text route summary, and disabled `이 위치로 선택` before a candidate. Assert the existing `다음 단계` behavior still uses canonical request values.

- [ ] **Step 2: Run RED**

Run: `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs screens.spec.mjs --grep "screen 02|seven sections"`

Expected: FAIL because Direction A controls do not exist; current manual field assertions still pass.

- [ ] **Step 3: Implement markup and tokens without SDK wiring**

Render one labelled map region and one text-equivalent summary. Map stage uses `min-height: 264px`/stable aspect reservation. Search is a focused sheet mode within the route screen. Manual fields remain native controls and are immediately usable in `idle`, `unconfigured`, and `error`. Current location is disabled and says `현재 위치 연결은 이 검토 범위에 포함되지 않습니다.` Disabled styling does not use opacity alone.

- [ ] **Step 4: Wire mount/cleanup and explicit confirmation**

`main.js` owns one `MapSession`, destroys the previous controller before `replaceChildren`, mounts only on DRAFT request step 1, and destroys on route/controller teardown. `지도에서 선택` reads config, chooses inert or Kakao adapter, and begins loading. Search/map click only proposes. `이 위치로 선택` calls `onConfirm`; only that call dispatches `form.patch`. Map errors and retry never clear confirmed/manual values.

- [ ] **Step 5: Copy approved SVGs byte-identically and verify**

Run a byte comparison from `docs/map-concept/assets/` to each renamed destination (compare source/destination `sha256sum` pairs in the implementation evidence). Do not copy provider tiles or screenshots.

- [ ] **Step 6: Run GREEN plus request regressions**

Run: `node --test docs/prototype/tests/map-session.test.mjs docs/prototype/tests/request-input.test.mjs && npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs screens.spec.mjs request-input.spec.mjs`

Expected: all tests PASS; map selection does not erase rejected raw edits or bypass step-1 validation.

- [ ] **Step 7: Commit**

```bash
git add docs/prototype/js/components/map-location-picker.js docs/prototype/js/maps/map-controller.js docs/prototype/js/components/request-form.js docs/prototype/js/screens/request.js docs/prototype/js/main.js docs/prototype/css docs/prototype/assets/map-*.svg tools/prototype-qa/tests/screens.spec.mjs
git commit -m "feat: integrate route-first address picker"
```

### Task 5: Complete map states, accessibility, race, and fallback browser coverage

**Files:**
- Create: `tools/prototype-qa/fixtures/fake-kakao-sdk.js`
- Create: `tools/prototype-qa/tests/map-picker.spec.mjs`
- Create: `tools/prototype-qa/tests/map-fallback.spec.mjs`
- Create: `tools/prototype-qa/tests/map-network.spec.mjs`
- Create: `tools/prototype-qa/tests/map-public.spec.mjs`
- Create: `tools/prototype-qa/playwright.public.config.mjs`
- Modify: `tools/prototype-qa/playwright.config.mjs`
- Modify: `tools/prototype-qa/tests/accessibility.spec.mjs`
- Modify: `tools/prototype-qa/tests/network.spec.mjs`
- Modify: map runtime/component/CSS files only when a new RED assertion requires it

**Interfaces:**
- Consumes: controller and config test seams. Playwright uses `addInitScript` for a synthetic public key and intercepts only the SDK URL with `fake-kakao-sdk.js`.
- Produces: local evidence for every state without a real key or real address.

- [ ] **Step 1: Write failing happy/race tests**

Cover explicit lazy load, pickup search result → candidate → confirmation, endpoint switch, dropoff map click → confirmation, both labelled markers, straight demo line, `전체 경로 보기`, text equivalent, reload preserving only canonical addresses, and delayed search A resolving after search B without replacing B.

- [ ] **Step 2: Write failing fallback/state tests**

Cover key `null`, SDK error, timeout, retry, search empty/error, reverse-geocode empty/error, outside-service, disabled confirm, and blocked SDK after one confirmed endpoint. Every case must retain native manual fields and confirmed text; fallback can complete step 1 without map.

- [ ] **Step 3: Write failing network-boundary tests**

Default app visit must make only same-origin static GETs. Fake-map mode may request only the exact SDK URL plus intercepted approved Kakao hosts; no POST/PUT/DELETE, WebSocket, beacon, permission prompt, REST Authorization header, or query/full URL in attachments. Store only `{origin,pathname,method,type,status}`.

- [ ] **Step 4: Add responsive/accessibility assertions**

At 320/375/430/1280px and actual 200% browser zoom, assert no horizontal overflow, all visible controls ≥44px, primary ≥48px, long result labels wrap, focus ring visible, `aria-busy`/live result count/alert/describedby are correct, reduced motion has no shimmer, software-keyboard-sized viewport keeps focused search/CTA above bottom navigation, and the bottom attribution zone does not intersect product controls/sheet.

- [ ] **Step 5: Author the public-only smoke test without running it**

`playwright.config.mjs` must ignore `map-public.spec.mjs`; `playwright.public.config.mjs` must select only that file and require `MAP_PUBLIC_URL` plus `PAGES_MANIFEST`. The public test stores only sanitized `{origin,pathname,method,type,status}`, never HAR/query/full SDK URL/raw response/address/coordinate. Run `node --check` on both files now; real execution belongs to Task 8.

- [ ] **Step 6: Run RED**

Run: `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs map-picker.spec.mjs map-fallback.spec.mjs map-network.spec.mjs accessibility.spec.mjs network.spec.mjs`

Expected: new map tests FAIL on missing state behavior; pre-existing accessibility/network tests remain green.

- [ ] **Step 7: Implement only the failed state/lifecycle/a11y behavior**

Keep all copy from `MAP_EXPERIENCE.md`. Do not add GPS, actual route metrics, background reload, provider-specific state to domain storage, or a second screen takeover.

- [ ] **Step 8: Run GREEN**

Run the RED command again.

Expected: all named Playwright tests PASS with zero unexpected console/page/request errors. No real Kakao key or address is used locally.

- [ ] **Step 9: Commit**

```bash
git add tools/prototype-qa/fixtures/fake-kakao-sdk.js tools/prototype-qa/tests/map-*.spec.mjs tools/prototype-qa/playwright.config.mjs tools/prototype-qa/playwright.public.config.mjs tools/prototype-qa/tests/accessibility.spec.mjs tools/prototype-qa/tests/network.spec.mjs docs/prototype/js/maps docs/prototype/js/components/map-location-picker.js docs/prototype/css
git commit -m "test: cover map states and fallback access"
```

### Task 6: Key-free source and Pages artifact injection

**Files:**
- Create: `tools/pages/build-pages.mjs`
- Create: `tools/pages/build-pages.test.mjs`
- Create: `.github/workflows/deploy-pages.yml`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: source `docs/`, environment `KAKAO_MAP_JAVASCRIPT_KEY`, approved commit SHA.
- Produces: `.pages/` copy whose only source difference is generated `prototype/runtime-config.js`, plus `.pages-manifest.json` containing `sourceSha` and sorted `{path,sha256}` entries for every other published file. It never modifies `docs/`, and the manifest itself is not copied into `.pages/`.

- [ ] **Step 1: Write failing artifact-builder tests**

With a synthetic test key and fixed source SHA, assert recursive copy, generated frozen config, JSON-safe encoding, unchanged source hash/tree, absent source credential, failure on missing/empty/`[REDACTED]` production key, and no key in stdout/stderr. Assert the manifest is sorted, names the fixed SHA, excludes `prototype/runtime-config.js`, hashes every other staged file, and is outside `.pages/`. Assert generated artifact contains no `.git`, `node_modules`, test results, logs, or `.superpowers` evidence.

- [ ] **Step 2: Run RED**

Run: `node --test tools/pages/build-pages.test.mjs`

Expected: FAIL because `build-pages.mjs` does not exist.

- [ ] **Step 3: Implement the Node staging script**

CLI: `node tools/pages/build-pages.mjs --source docs --output .pages --manifest .pages-manifest.json --source-sha <40-hex-approved-sha>`. Read the key only from the environment, write it only to `.pages/prototype/runtime-config.js`, never print it, and remove/recreate only the explicit output and manifest paths. Reject a malformed source SHA.

- [ ] **Step 4: Add the Pages workflow**

Use GitHub Pages Actions deployment, `contents: read`, `pages: write`, `id-token: write`, and `pages` concurrency. PRs run all Node/static/Playwright tests without secrets or deployment. A reviewed `main` push runs the same gates, stages `.pages` with `KAKAO_MAP_JAVASCRIPT_KEY`, uploads the artifact, then deploys it. Pin the reviewed workflow to `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1` (v7.0.1), `actions/configure-pages@45bfe0192ca1faeb007ade9deae92b16b8254a0d` (v6.0.0), `actions/upload-pages-artifact@fc324d3547104276b827a68afc52ff2a11cc49c9` (v5.0.0), and `actions/deploy-pages@368f82528645a54fb793d4d04e342629a3f51346` (v5.0.1); do not depend on floating branches or mutable major-only tags.

The current repository is legacy Pages `main:/docs`; moving to workflow build is a deployment-setting change and belongs to the release gate, not local implementation. The source remains buildless; only the deploy artifact is staged.

- [ ] **Step 5: Run GREEN with a synthetic key**

Run:

```bash
node --test tools/pages/build-pages.test.mjs
KAKAO_MAP_JAVASCRIPT_KEY='synthetic-public-test-key' node tools/pages/build-pages.mjs --source docs --output .pages --manifest .pages-manifest.json --source-sha "$(git rev-parse HEAD)"
node --check .pages/prototype/runtime-config.js
```

Expected: tests PASS, builder exits 0 without printing the key, config syntax passes, `.pages-manifest.json` names the current 40-hex SHA, and `git status --short` lists neither `.pages/` nor `.pages-manifest.json`.

- [ ] **Step 6: Commit**

```bash
git add tools/pages/build-pages.mjs tools/pages/build-pages.test.mjs .github/workflows/deploy-pages.yml .gitignore
git commit -m "ci: stage Kakao config for Pages"
```

### Task 7: Full regression, design registry, and exact-source review package

**Files:**
- Modify: `docs/prototype/DESIGN.md`
- Modify: `MEMORY.md`
- Modify: `docs/prototype/tests/manual-qa.md`
- Create: implementation evidence under the assigned card workspace only; do not publish traces/HAR/logs under `docs/`

**Interfaces:**
- Consumes: completed Tasks 1–6.
- Produces: exact changed-file manifest, source SHA, test ledger, visual evidence, and known limitations for independent reviewer.

- [ ] **Step 1: Update design and project registries**

Record new semantic map tokens, 264px reservation, endpoint/candidate/confirmation flow, all UI states, cleanup rule, public-key/server-secret boundary, CSP hosts, manual fallback, attribution zone, and no-GPS/no-route limitations. Do not record key values, user data, or volatile provider quotas/pricing.

- [ ] **Step 2: Run syntax and focused source checks**

Run `node --check` for every runtime `.js` under `docs/prototype/js/` and `docs/prototype/runtime-config.js`; run `git diff --check`; verify approved SVG source/destination hashes; verify `git grep` finds no credential value or REST Authorization header.

Expected: all syntax commands exit 0, no whitespace errors, asset pairs match, and only the secret name/config plumbing appears in source.

- [ ] **Step 3: Run the complete local regression**

Run:

```bash
node --test docs/prototype/tests/*.test.mjs tools/pages/build-pages.test.mjs
node tools/prototype-qa/static-check.mjs
npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs
```

Expected: zero failed/skipped/timed-out tests, `findings: []`, and zero unexpected console/page/request errors. Record actual counts from terminal output; do not copy counts from this plan.

- [ ] **Step 4: Capture required local visual/manual evidence**

Capture Direction A default, loading, search results, empty, map error, outside-service, and manual fallback at 320/375/430/1280px; actual 200% zoom; keyboard-only; reduced motion; software-keyboard-sized viewport. Verify provider attribution with the fake SDK zone locally, but do not claim real Kakao authentication/tile/geocoder success yet.

- [ ] **Step 5: Prepare independent source-review handoff**

Include exact commit SHA, changed files, commands/results, asset hashes, `.pages-manifest.json`, source runtime-config `null`, workflow diff, CSP allowlist, known limits, and statement that no push/Pages setting/deploy occurred. Reviewer reruns all gates and inspects lifecycle, fallback, privacy, and deployment workflow. Any source change after approval invalidates the approval SHA and manifest.

- [ ] **Step 6: Commit documentation only after implementation evidence is green**

```bash
git add docs/prototype/DESIGN.md docs/prototype/tests/manual-qa.md MEMORY.md
git commit -m "docs: record Kakao map integration contract"
```

### Task 8: Gated exact-SHA deployment and independent public verification

**Files:**
- No source edits are allowed in this task.
- Runtime evidence belongs to the release/reviewer card, not `docs/`.

**Interfaces:**
- Consumes: reviewer-approved exact commit SHA and a separately authorized Pages workflow/config switch.
- Produces: deployment ID/URL and sanitized public runtime proof.

- [ ] **Step 1: Confirm the human/reviewer gate before any side effect**

Require independent reviewer approval naming the exact SHA, confirmation that the browser JavaScript key is origin-restricted for `https://kkomjirak.github.io`, secret name exists (name only), quotas/alerts are configured, OAuth redirect remains empty, and explicit authorization to switch legacy Pages `main:/docs` to GitHub Actions workflow deployment.

- [ ] **Step 2: Deploy only the approved SHA**

From a clean exact-SHA checkout, switch Pages to workflow mode only after authorization, then push the approved SHA without source edits and wait for the exact run:

```bash
APPROVED_SHA='<reviewer-approved-40-hex-sha>'
test "$(git rev-parse "$APPROVED_SHA^{commit}")" = "$APPROVED_SHA"
gh api --method PUT repos/kkomjirak/gagigo/pages -f build_type=workflow >/dev/null
test "$(gh api repos/kkomjirak/gagigo/pages --jq .build_type)" = workflow
git push origin "$APPROVED_SHA:refs/heads/main"
test "$(git ls-remote origin refs/heads/main | cut -f1)" = "$APPROVED_SHA"
RUN_ID="$(gh run list -R kkomjirak/gagigo --workflow deploy-pages.yml --commit "$APPROVED_SHA" --limit 1 --json databaseId --jq '.[0].databaseId')"
test -n "$RUN_ID"
gh run watch -R kkomjirak/gagigo "$RUN_ID" --exit-status
```

Expected: Pages API reads `workflow`; remote `main` equals `APPROVED_SHA`; the exact workflow run concludes `success`. Record run/deployment IDs and conclusions; never record the key or artifact config contents. If any command fails, stop and report deployment as incomplete rather than editing source or switching credentials.

- [ ] **Step 3: Run the pre-approved public-only Playwright config/test**

`map-public.spec.mjs` must use `MAP_PUBLIC_URL=https://kkomjirak.github.io/gagigo/prototype/` and the reviewer-approved `PAGES_MANIFEST`. It collects only sanitized `{origin,pathname,method,type,status}` and compares every manifest file’s public bytes to its SHA-256. It verifies SDK authentication, successful map/tile/geocoder requests, visible attribution, search/candidate/confirm, no console/page/request failures, and manual fallback while blocking the SDK. It must never attach HAR, query strings, script URLs containing `appkey`, raw provider responses, addresses, or coordinates.

Run:

```bash
MAP_PUBLIC_URL='https://kkomjirak.github.io/gagigo/prototype/' PAGES_MANIFEST='/absolute/reviewer-approved/.pages-manifest.json' npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.public.config.mjs
```

Expected: public smoke PASS; requests are limited to the site plus `dapi.kakao.com`, `t1.kakaocdn.net`, and `mts.kakaocdn.net`; attribution is visible; fallback passes with Kakao blocked.

- [ ] **Step 4: Verify exact-source continuity**

Compare the deployed repository SHA to the reviewer-approved SHA. The public test compares every static file in `.pages-manifest.json`; `prototype/runtime-config.js` is intentionally excluded and must be checked only for a non-empty valid configuration without printing it. Confirm existing `/gagigo/` entry and v0.2 wireframe URLs still return 200.

- [ ] **Step 5: Independent reviewer closes the release**

A reviewer—not the deployer—reads back the public URL at 320/375/430/1280px, 200% zoom, keyboard flow, reduced motion, fallback, attribution, and sanitized host list. Deployment is not complete if only workflow status is green or only tiles appear; every public acceptance item must pass.

---

## Final Acceptance Ledger

- Request step 1 uses Direction A endpoint → candidate → explicit confirmation; manual selection remains available throughout.
- Provider adapter and lazy loader have stable interfaces, one-script semantics, normalized DTOs, and complete listener/overlay cleanup.
- Source config is key-free; deployment artifact receives only the browser-visible JavaScript key; no REST/admin/client secret enters browser or repository.
- Schema v1/localStorage and staged disclosure policy are unchanged; coordinates/provider objects/raw responses are never persisted or logged.
- Loading, unconfigured, network/SDK/search/geocode error, empty, outside-service, disabled, retry, and manual fallback states are implemented and tested.
- Static scanner exceptions are exact-file/exact-origin and do not permit arbitrary network, permission, upload, or external script behavior.
- CSP, attribution, map stage reservation, 44/48px targets, focus, reduced motion, viewport, zoom, keyboard, and safe-area requirements pass.
- First phase contains no GPS permission, real-time tracking, REST secret, route API, OAuth redirect, or deployment before exact-source approval.
- Local implementation, independent source review, exact-SHA Pages deployment, and independent public verification remain four distinct gates with separate evidence.
