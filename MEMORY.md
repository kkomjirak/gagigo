# GAGIGO Project Memory

## Workspace

- Project root: `/mnt/hermes/workspace/GAGIGO`
- Product documents: `docs/product/`
- Current model: requester–carrier 1:1 route-aligned delivery; the recipient is a contact, not a separate approving transaction party.
- Current authority: `PRODUCT.md`; design: `docs/superpowers/specs/2026-12-09-gagigo-interactive-html-prototype-design.md`; detailed contract: `docs/superpowers/plans/2026-12-09-gagigo-interactive-html-prototype-implementation.md`.
- Preserved visual/screen reference: `docs/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html` and its `_notes.md` screen map (3 boards, 22 screens). Never edit original HTML/notes/PNGs.
- Historical paths: `docs/superpowers/plans/2026-12-08-gagigo-flutter-prototype.md`; `docs/product/가지고_서비스_UX_기획_정리본_v0.3.md`, `docs/product/가지고_서비스_UX_기획_정리본_v0.4.md`, `docs/product/가지고_서비스_UX_기획_정리본_v0.5.md`; `docs/product/가지고_프로토타입_기획_초안_v0.1.md`; `docs/product/가지고_프로토타입_개발전_필수_고려사항_v0.1.md`; `docs/product/notion/`, `docs/product/pdf/`, `docs/product/가지고_서비스_UX_기획_정리본_v0.3.docx`; `docs/product/wireframes/GAGIGO_mobile_wireframes_v0.1.html` and same-version PNGs. PRODUCT and the current interactive plan/spec are not historical; do not classify the whole plans folder as history.

## Product Decisions

- Product name: 가지고 (GAGIGO)
- One app provides requester and carrier experiences. The recipient is a delivery contact, not a separate approval role.
- Each delivery is a requester–carrier 1:1 transaction aligned with the carrier's existing route.
- The implemented home is requester-focused with synthetic accounts and explicit requester / carrier A/B switching. There is no real identity verification, registration or chat implementation; demo contact UX is synthetic only. Role switching changes UI perspective, never transaction parties/history.
- Current prototype flow: request creation → carrier proposals → requester approval/hold/rejection → transaction lock → Mock escrow payment success/confirmed match → pickup evidence → delivery/completion evidence → requester completion confirmation → Mock settlement less synthetic fees.
- Requesters can select multiple transport modes with estimated ranges and proposal caps. Carriers propose their mode, price and pickup/delivery ETA. Haggling and counteroffers are excluded.
- Payment failure retains the remaining lock and retry option; mismatched pickup and unsafe delivery expose refusal/report/recovery states. No silent automatic completion.
- Exact pickup address is disclosed after payment success, delivery address after pickup; valuation evidence stays private to the requester/platform.
- Prices, fees, names, addresses and locations in the wireframe are synthetic review examples, not finalized operating policy.
- Static Pages entry: `docs/index.html`; source: `main` + `/docs`; preserved v0.2 HTML/PNGs/notes remain unchanged during publication.
- Existing launch premise remains registration and identity verification for all launch users, with the carrier area exposed after carrier registration. This is not implemented by demo role switching and is not changed here; providers and real contact/privacy policies need separate production decisions. Local/QA uses synthetic verified accounts only.
- Before match confirmation, disclose approximate areas/distances rather than exact addresses or carrier coordinates.
- After pickup, show synthetic location only during active delivery. At interruption/end/problem states remove location, map and ETA from the DOM; resuming needs an explicit new synthetic update.
- Professional carrier features and advanced automatic matching are post-launch extensions.

## Design System Registry

- Sole implemented registry (after implementation/visual review): `docs/prototype/DESIGN.md`; no root duplicate DESIGN. Wireframe tokens are preserved reference only.
- Semantic accents: violet `#5D14FE` = active/confirmed primary action; amber `#FAB310` = next action/current attention. Remaining hierarchy is neutral surface/ink/line/muted tokens.
- Implemented `docs/prototype/css/tokens.css` owns semantic colors, spacing, type, shape, focus and motion. Fluid mobile shell / 480px desktop cap, 44px targets / 48px primary, linked errors, reduced motion; never reuse the wireframe's fixed 370×790 frames as app layout.
- Actual screen reader speech, physical mobile keyboard/safe-area, Safari/Firefox remain unverified; no WCAG certification claim.

## Runtime and Review Lessons

- `docs/prototype/js/reducer.js` is the sole domain transition authority; `schema.js` validates structure/references; `policy.js` enforces actor/action guards; `selectors.js` removes private data before DOM rendering; `router.js` / `route-manifest.js` guard hash routes without advancing transactions. Screens/components render view models; `main.js` wires events; `fixtures.js` owns synthetic scenarios.
- Permission/disclosure: only selected carrier sees exact pickup after payment success and delivery after pickup confirmation. Carrier never sees valuation evidence; non-selected carrier stays public. This is demo UX, not localStorage authentication/security.
- Payment: unknown or restored pending stays on the same attempt/key for recheck; only explicit failed payment allows a new retry attempt. Reject stale callbacks; keep locked amount/offer. No completion or settlement without explicit requester confirmation.
- Storage: `store.js`, key `gagigo.prototype.v1`, schemaVersion 1. Preserve FUTURE/CORRUPT/UNSUPPORTED original bytes, block automatic/retry writes, reset only after consent and successful removal. Getter/set/remove failures keep honest memory-only/error UI. Draft debounce is 250ms with navigation/role/pagehide flush; persistence failure/protected storage cannot guarantee reload retention.
- Review lesson: `request-input.js` and `ui.requestEdits` preserve rejected raw input, including nested/control-character edits, separately from canonical request values. 거부 raw 입력을 보존하고 미수정 상태에서는 canonical 이전 값 제출 차단. Unrelated edits, role switch, navigation and successful-storage reload must not discard raw errors or let valid prior values be submitted. Each edit must be explicitly corrected; preset/mode-removal replacements require adjacent explanations. Never silently trim away rejected controls.

## Local Execution and Release Gate

- HTML/CSS/JavaScript ES modules, no-build (무빌드), no runtime package/API dependency. From root: `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs`, then http://127.0.0.1:8000/ → new link, or http://127.0.0.1:8000/prototype/#/home. `file://` is unsupported.
- Node regression: `node --test docs/prototype/tests/*.test.mjs`; static boundary: `node tools/prototype-qa/static-check.mjs`; Chromium: `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs`. Playwright is development-only in `tools/prototype-qa/`; runtime syntax uses `node --check`; app build / TS typecheck N/A, no separate app lint runner.
- P7 updates local docs/entry links only. Preserve original v0.2/board links and all shared pre-existing changes. Independent reviewer exact-source approval plus separate P8 deployment instruction is required before commit/push/Pages changes. Local implementation is not a remote deployment.

## Kakao Map Foundation (Task 1–3)

- `docs/prototype/runtime-config.js` is a frozen null fallback loaded before main; `readMapRuntimeConfig` in `js/maps/provider-adapter.js` validates the sole browser-public configuration field without echoing rejected values. This phase explicitly permits local commits only; no push, Pages change or deployment.
- `js/maps/map-session.js` owns memory-only endpoint/candidate/confirmed/search state, generation guards and synthetic service-area classification. Only explicit confirmation may be translated into existing address/area `form.patch` fields. Schema v1, `gagigo.prototype.v1`, reducers, storage and selector runtime modules are unchanged.
- `js/maps/kakao-loader.js` owns one lazy SDK promise/script with timeout/retry; destroy is terminal. `kakao-adapter.js` owns map listeners, local marker overlays and a straight demo connector; adapter destroy cancels pending operations and detaches overlays but does not destroy the separately owned SDK loader/global.
- Static exceptions are exact-file/exact-literal (SDK base in the loader, locked CSP meta in index). No general network/permission allowance. Local tests use only synthetic keys and a fake namespace (`tests/helpers/fake-kakao.mjs`).
- Foundation is integrated by the Task 4–5 picker/controller below. Never imply real SDK authentication, tiles, GPS or route-service verification from fake tests. Independent reviewer approval remains mandatory before release.

## Direction A Picker (Task 4–5)

- `js/components/map-location-picker.js` renders the endpoint tabs, reserved 264px canvas, in-flow search/confirmation sheet and text summary. `js/maps/map-controller.js` owns one mount, stale-operation guards, keyboard recovery and adapter teardown. `main.js` destroys controllers/sessions before rerender, creates SDK adapters only on explicit load/retry, and flushes only canonical address/area `form.patch` on confirmation.
- Manual native controls remain usable in every map phase. Rejected raw edits survive map confirmation and must be explicitly corrected; map interaction does not bypass validation. Same-endpoint tab activation does not cancel pending search; outside candidates return keyboard focus to search rather than a disabled confirmation.
- Approved `assets/map-*.svg` copies are byte-identical to `docs/map-concept/assets/`. `tools/prototype-qa/fixtures/` contains synthetic-only SDK/helpers; local map tests never exercise real provider authentication/tiles/geocoder. Local traces are off to avoid capturing SDK query strings; network evidence is limited to origin/pathname/method/type/status. The release config also sets `PLAYWRIGHT_NO_COPY_PROMPT=1`: Playwright 1.65.2 otherwise attaches automatic failure DOM/ARIA snapshots containing provider addresses even when traces/screenshots are off.
- `playwright.public.config.mjs` selects only the release smoke source and requires the exact public URL plus an approved manifest. It is excluded from local regression and has NOT been run. Independent reviewer exact-SHA approval is still required before any deployment.

## Read-only Map Route

- `#/map` is a separate read-only route implemented by `screens/map.js` and `maps/map-overview-controller.js`. It uses the canonical, already-visible request endpoint text or explicit synthetic fallback labels; it does not alter schema v1/localStorage or persist coordinates/provider objects/queries/responses.
- The six-item icon+text bottom navigation selects one current item by resolved screen, never by href equality: request steps/review → 요청, market/offer → 거래, payment/match/pickup/tracking/delivery/completion → 배송, home/demo/map → their own item. 배송 keeps the selector-owned `primaryRoute` href and existing router guards even when it shares a destination with another tab.
- Review lesson (t_55994b76): overview initialization must call `drawRoute` then `fitRoute`; markers alone do not establish two-endpoint visibility. Projection-aware synthetic tests cover 320/375/430/1280 and real 200% Chromium zoom, not live Kakao framing/tiles/attribution.
- `지도 보기` is the sole lazy-provider trigger. Loading uses native disabled `지도 준비 중`; ready uses native disabled `지도 표시 완료`; error/null config restores enabled `지도 다시 시도`. Focus moves from a disabling trigger to the readable status, returns to retry on error only if still there, and never steals focus from another control. Repeated activation and stale completion after teardown cannot load/mount twice.
- The provider owns an empty, measurable canvas separate from the fallback diagram. Only ready reveals the provider and hides the fallback; all other phases preserve exactly two fallback markers/one connector and endpoint text. Initial route load/re-render makes no SDK request; teardown detaches map overlays/listeners without changing schema/storage/config/loader/adapter.

## Key-free Pages Staging (Task 6–7)

- `tools/pages/build-pages.mjs` (Node standard libraries only) validates SHA/config and stages `docs/` into disposable `.pages/`. Source runtime-config stays frozen null; only staged runtime-config receives the browser-public key from the environment, without logging it. Output/manifest must be explicit sibling `.pages` / `.pages-manifest.json` targets outside source. Overlap, symlink and invalid-config checks run before replacement; source symlinks are rejected.
- Staging excludes dependency/cache/Git/test-result/report/audit-evidence/log directories, environment/credential/signing files and trace/HAR/archive output. Existing source is untouched. Sorted schema-2 manifest `{schemaVersion:2,sourceSha,files:[{path,sha256}],publicationMarkers:[{path:'.nojekyll',sha256}]}` hashes HTTP content separately from the locally required empty publication marker, excludes runtime-config, and remains outside `.pages`; both outputs are Git-ignored. Regenerate it after final commit: an earlier source SHA does not identify later documentation/source bytes.
- `.github/workflows/deploy-pages.yml` pins reviewed actions to immutable SHAs. PRs run secret-free Node/static/syntax/Chromium gates; only a verified main push stages the public key and deploys via `github-pages`. Configure-pages has enablement disabled. Implementation never changes legacy Pages `main:/docs`, executes workflows, pushes or deploys. Local commits are explicitly allowed for this integration, superseding the older P7 no-commit note only within this scope.
- Full regression includes `tools/pages/build-pages.test.mjs` alongside the prototype Node suite. `docs/prototype/DESIGN.md` and `tests/manual-qa.md` record map tokens/states, lifecycle, privacy and release limits. Exact-source hashes, synthetic artifact manifest, visual/zoom/keyboard evidence and logs belong only in ignored `.superpowers/sdd/2026-12-10-gagigo-kakao-map-integration/<card>/`.
- The public JavaScript key is visible in the deployed browser artifact; production origin restrictions (`https://kkomjirak.github.io`), quotas/alerts and separately authorized release gates are the boundary, not secrecy of that key. Never retrieve a real Secret value. No live provider/physical-device/screen-reader/Safari/Firefox result is implied by local fake-SDK verification.

## Public-verification Review Lessons (t_429de0c2)

- Workflow Pages may return 404 for `.nojekyll`. `tools/pages/public-integrity.mjs` validates schema 2 and requests only `files`; `.nojekyll` is the sole artifact-only marker, locally required with the empty-byte hash. Every actual content 404/hash mismatch still fails. Schema-1 approved manifests are immutable and deliberately rejected; regenerate only from newly approved source, never relabel old evidence.
- Kakao 4.5.31 executes caught `eval("document.namespaces")` during startup and sets two fixed SVG Polyline styles (initial and configured route). A fake SDK cannot reveal these CSP failures. Candidate CSP uses document-wide `unsafe-eval` (not SDK-scoped; explicit reviewer security approval required), tightly bounded script elements, no script attributes, and two exact `style-src-attr` hashes instead of unsafe-inline. First-party string execution stays forbidden by static checks. Hash allowlists are document-wide exact-value grants, not element scopes.
- `tools/prototype-qa/probe-real-csp.mjs` diagnoses the real provider with local source interception at the registered public origin. Runtime config remains public/in-memory only; no raw query/address/coordinate/key, HAR or DOM snapshot is recorded. This is NOT deployed/public-only verification. After approval and separately authorized deployment, rerun full public smoke plus UX/fallback acceptance.
