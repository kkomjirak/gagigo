# GAGIGO Prototype Design System

Status: implemented visual-system registry
Scope: `docs/prototype/` static, synthetic-data prototype only. This document records the rendered UI contract; it does not define commercial delivery, payment, privacy, or safety policy.

## 1. Product expression

GAGIGO is an **operate surface**, not a marketing page. The visual system keeps the current order, role, allowed next action, and risk/hold status legible in one mobile-first shell.

- **Primary violet (`#5D14FE`)**: confirmed state, selected role/tab, identity, and committed primary action.
- **Amber (`#FAB310`)**: an immediate next-step action. Amber buttons always use ink text, never white text.
- **Risk colors**: success and error use an icon/textual status plus a semantic color; color alone is never the only cue.
- **Synthetic boundary**: the header/status copy continuously identifies the experience as a synthetic prototype with no real shipping, money movement, GPS, identity, or photo upload.

## 2. Tokens

Tokens live in `css/tokens.css`. Components must use semantic roles instead of raw values.

| Category | Key tokens | Use |
|---|---|---|
| Brand/action | `--color-action-primary`, `--color-action-next` | primary confirmation vs. next-step action |
| Surface/ink | `--color-surface`, `--color-canvas`, `--color-ink`, `--color-muted` | layers, reading hierarchy, secondary instruction |
| State | `--color-danger`, `--color-success`, `--color-focus` and `*-subtle` counterparts | validation, recovery, success, keyboard focus |
| Type | `--text-xs` through `--text-display`, weight/leading/tracking tokens | mobile reading rhythm and route/hero hierarchy |
| Space | `--space-1` through `--space-12`, `--content-inline` | all component and layout rhythm |
| Shape/depth | `--radius-sm/md/lg/pill`, `--shadow-shell/raised` | controls, cards, desktop shell |
| Interaction | `--touch-min` (44px), `--touch-primary` (48px), focus/motion tokens | accessible targets and predictable feedback |
| Layering | `--z-base/sticky/skip/dialog` | sticky navigation, skip link, dialog order |

Raw palette values are intentionally isolated to the primitive section of `tokens.css`; no component CSS may introduce a duplicate brand hex.

## 3. Responsive shell

- **320–767px**: a single-column fluid app shell, 16px default inline content padding, sticky bottom navigation, and sticky form action region. Grid fields collapse without horizontal scrolling.
- **768px and above**: the same single-operate-surface shell is centered and capped at `--shell-max` (480px), surrounded by a quiet canvas. It never becomes the old multi-board wireframe.
- **200% zoom / large text**: controls retain intrinsic height, cards avoid fixed content height, `two-col` uses auto-fit collapse, and long Korean copy may wrap.
- **Reserved visual space**: image previews use `aspect-ratio`; loading skeletons use a stable min-height to reduce layout shift.

## 4. Component registry

### App shell

`header` contains the back action, identity, synthetic prototype badge, explicit requester/carrier (and carrier A/B) controls, and persistent synthetic-data notice. `main` carries exactly one route screen and one route heading. `bottom-nav` remains the stable route anchor.

### Buttons, links, controls

- Native buttons and anchors retain at least 44px target height; primary/next actions use 48px.
- Default controls are outlined surface controls. `primary` is violet and `next` is amber with ink text.
- Selected toggle state uses violet text, border, and pale-violet fill; disabled controls use a distinct subdued surface and remain accompanied by explanatory copy in the screen component.
- Pointer hover, active displacement, and `:focus-visible` are tokenized. Keyboard focus is a 3px blue outline with a 3px offset.

### Data cards and progress

`route-summary`, `offer`, and tracking blocks share a canvas card surface. Amounts use the violet emphasis layer. Timeline numbers, progress steps, badges, and state labels provide a non-color structural cue for stage/selection.

### Form and evidence surfaces

Labels, optional field-specific hint text, invalid descriptions, check controls, preview aspect ratios, and native select/input/textarea controls are styled without custom fake widgets. Helper nodes and `aria-describedby` hint references are omitted when no explanation exists; live errors add only real error IDs and correction removes them. Invalid fields use a thicker danger border plus linked error copy. Preview SVGs remain bundled synthetic assets.

Request review requires valid input and one disclosure acknowledgement. The schema v1 `syntheticAcknowledged` boolean remains readable and unchanged but is not a UI or submission prerequisite. Scenario buttons display Korean labels while retaining the English action/storage keys. Repeated synthetic-data/privacy warnings and fallback helper copy are absent; functional Mock payment, synthetic-location and field labels remain.

Handling conditions use one shared Korean label registry across the request form, final review, and carrier public request. `신선도 유지` is an optional checkbox with the internal key `freshness`; new fixtures and full demo restarts leave it unchecked, while a user selection persists with the existing draft and reload behavior. Existing drafts without the key remain valid under schema v1.

Request input policy is implemented in `js/request-input.js` and `ui.requestEdits`, with detailed cases in `tests/request-input-policy.md`. Rejected raw text/numbers remain inert draft UI data, separate from canonical request values; unrelated edits, role changes, navigation and successful-storage reload preserve them. Any unresolved edit blocks relevant forward steps, review and submission instead of silently submitting a previous valid value. Control characters (including trailing LF, tabs and DEL) are rejected before trim, not silently removed. Inline `aria-invalid` / `aria-describedby` errors persist until that field is corrected. The size preset and transport-mode removal controls explain adjacent to the control when they replace or remove associated raw edits. This is a demo input contract, not a real privacy detector or commercial shipping policy.

### Direction A location picker

Request step 1 starts with `js/components/map-location-picker.js`. It presents sending/receiving endpoint tabs, a reserved map stage, an in-flow search/confirmation bottom sheet, a text route equivalent, and the original native manual fields. A search result or map click only proposes a candidate; `이 위치로 선택` is the explicit commit point. Outside-service candidates remain visible but cannot be confirmed. Changing endpoints invalidates old callbacks; activating the current endpoint does not strand a pending search.

| Map token | Contract |
|---|---|
| `--map-action-primary` | violet confirmed/selected action, derived from the primary action role |
| `--map-action-next` | amber attention/next step, derived from the next-action role |
| `--map-focus` | shared focus color; 3px focus ring remains visible |
| `--map-stage-height` | stable 264px minimum reservation during default/loading/error states |
| `--map-attribution-clearance` | 32px product-control clearance at the bottom of the map canvas |

Local `assets/map-*.svg` markers/controls are byte-identical renamed copies of the approved concept assets. Kakao owns live streets/buildings/labels/tiles and attribution; do not cover attribution with product controls or save provider tiles as local assets. The fake SDK attribution zone is local layout evidence only, not proof of actual provider attribution or tile behavior.

| Picker state | Rendering and recovery |
|---|---|
| Idle / unconfigured | Reserved stage and text explanation; manual fields are immediately usable; null config makes no provider request |
| Loading | Stable skeleton, `aria-busy`, live status; reduced motion disables shimmer; manual fields remain enabled |
| Ready / search results | Focused search sheet, live result count, wrapping labels, proposed candidate and explicit confirmation |
| Empty / search error | Text absence/error with search recovery; confirmation stays disabled without an eligible candidate |
| SDK / network / reverse-geocode error | Stable error text and explicit retry; confirmed/manual values are not cleared |
| Outside service | Text warning plus disabled confirmation, with keyboard focus returned to search recovery |
| Disabled current location | Native disabled control plus adjacent scope explanation; no GPS permission request |
| Confirmed endpoints | Labelled pickup/dropoff markers, text summary and straight demo connector, never real routing/distance/ETA |
| Manual fallback | Original selects/text inputs and validation remain available in every phase; map confirmation cannot clear rejected raw edits |

The sheet stays in document flow rather than covering the map attribution. At 320/375/430/1280px, real 200% browser zoom and short keyboard-sized viewports, controls wrap and retain 44px targets / 48px primary actions. Short-height layouts use an in-flow action region; focus scrolling keeps search and confirmation clear of bottom navigation. Endpoint tabs support arrow keys; Escape returns from search without committing a location.

### Read-only route map

`#/map` is an independent, direct-linkable route overview. The six-item bottom navigation uses an icon plus Korean text label and exactly one `aria-current="page"` state. The map screen reads the currently visible canonical request endpoints; missing or undisclosable endpoint text is replaced with the explicit synthetic labels `DEMO 보내는 곳 · 합성 경로 안내` and `DEMO 받는 곳 · 합성 경로 안내`. It never writes storage, changes schema v1, requests geolocation, exposes a provider DTO, or offers search, edit, distance, ETA, route-finding, recent places, or tracking.

Current navigation is selected by the resolved screen, not matching destination hrefs: all request steps/review select 요청; market/offer screens select 거래; payment/match/pickup/tracking/delivery/completion select 배송; home/demo/map select their own item. 배송 retains its status/role-dependent destination and existing route guards even when the href duplicates 요청 or 거래. There is exactly one current item among the six links.

The default is a fixed-height tokenized fallback diagram with one departure marker, one arrival marker, and a straight connector. The provider gets a separate empty, measurable canvas, never the fallback's child DOM. Only ready reveals that canvas and hides the fallback, preventing duplicate markers/connector and product overlays over provider attribution. After markers/connector are drawn, the existing adapter's `fitRoute` frames both endpoints. Loading, null-config, SDK failure, and teardown preserve the exact endpoint text; the controller owns only its own adapter lifecycle.

| Overview phase | Action / focus / diagram |
|---|---|
| Idle | Enabled `지도 보기`; no SDK request until activation; fallback visible |
| Loading | Native disabled `지도 준비 중`, `aria-busy=true`; fallback visible; focused trigger hands focus to the readable status |
| Ready | Native disabled `지도 표시 완료`; two provider markers and one connector; fallback hidden; completion announced |
| Error / unconfigured | Enabled `지도 다시 시도`; fallback visible; restore trigger focus only if focus is still on the loading status |
| Teardown | Detach listener and destroy adapter; ignore late resolution/rejection; never announce or move focus into the old route |

The route action is 48px; every nav item remains at least 44px at 320px, 200% zoom, and larger breakpoints. The fallback is intentionally static under reduced motion. Projection-aware fake-SDK regression covers marker rectangles and fake attribution containment at 320/375/430/1280px and real 200% Chromium zoom. Its linear projection is test-only: real Kakao projection, SDK child-DOM behavior, tiles, live two-endpoint framing and attribution remain unverified by these tests; no credential was retrieved or live provider proof claimed.

### Dialogs

Native `dialog` keeps a bounded mobile width, dark overlay, visible focus, and action row. Runtime logic owns focus trap, Escape, and focus return; CSS supplies only visual layering.

## 5. UI-state registry

| State | Visual treatment | Recovery / accessibility contract |
|---|---|---|
| Loading | Fixed-height violet-tinted skeleton, `aria-busy`, progress text | Shimmer stops under reduced motion; completion control resolves it |
| Empty offers | Clear absence heading plus requester/carrier next action | No false success or hidden data |
| Route/action error | Red-tinted notice, strong leading border, text alert | Retry/current-state recovery remains visible |
| Validation error | Red 2px field border plus associated error description | Existing focus logic moves to summary then first invalid control |
| Disabled | Subdued non-interactive surface; prerequisite copy stays near CTA | Disabled is never communicated through opacity alone |
| Success | Green-tinted status block plus explicit copy/next route | Status has text, not color only |
| Payment unknown/failure | Existing payment component uses explicit Mock/result language | May recheck/retry only through domain guards; no UI shortcut creates a match |
| Pickup mismatch | Recovery panel uses “hold/no auto completion” heading | Retains previous evidence and routes to explicit demo recovery |
| Location attention | Tracking selector removes location/ETA/map metadata; recovery copy shows suspension | No stale location data should appear in visual or hidden DOM |
| Unsafe place / completion problem | Recovery panel displays hold/no automatic settlement and next safe demo action | Preserves evidence; requires new valid evidence/request path |
| Storage problem | Header status alert identifies persistence condition | Retry/memory continuation control is exposed by runtime state |

## 6. Accessibility and motion rules

- The structure uses `header`, `main`, `nav`, semantic headings, native buttons/inputs/selects/textarea, and native `dialog`.
- All interactive targets meet the 44px baseline; primary actions meet 48px.
- Focus visibility is never removed. Route headings are programmatically focusable for runtime route changes.
- Motion is short and non-essential. Under `prefers-reduced-motion: reduce`, transitions and the loading shimmer are disabled.
- Tracking uses a visible text equivalent for area, last update, and ETA when tracking is active. In interrupted/end states the component must expose the termination message rather than retained map/ETA data.
- Background/surface, ink, violet, amber/ink, danger, success, and focus colors are semantic pairings; CSS must preserve these pairings instead of applying brand colors decoratively to arbitrary backgrounds.

## 7. Implementation and wiring notes

### [For engineer]

1. Preserve the current DOM-driven role, status, progress, offer, payment, tracking, and recovery semantics. Visual classes are presentation-only; do not use them as policy guards.
2. Keep dynamic screen state in the existing render/selectors layer. `aria-busy`, `aria-invalid`, alerts, status text, and disabled prerequisite copy should remain driven by current state—not hard-coded class changes.
3. Add a new state by reusing semantic class combinations (`notice error`, `success`, `skeleton`, `badge`) and tokens. Do not introduce raw colors, local spacing values, or fixed card heights.
4. New media must declare dimensions or use an aspect ratio before it loads. Avoid broad blur effects, external fonts, large bitmap hero media, and decorative animation in scrolling routes.
5. If a new sticky action is added, retain bottom content clearance and test it with focused fields, software keyboard conditions, and the existing bottom navigation.
6. `main.js` destroys the previous map controller before replacing DOM, and destroys the transient session on route/step teardown. The controller destroys listeners/overlays and guards stale callbacks; the app separately owns the lazy SDK loader. Coordinates, search results, provider objects and errors stay in memory. Only explicit confirmation translates to the existing canonical area/address `form.patch`; schema v1, localStorage shape and staged disclosure remain unchanged.

### Provider and release boundary

Committed `runtime-config.js` is a frozen null fallback loaded before main. The SDK is requested only after explicit map load/retry with valid config; app boot, route visits and rerenders never request it or geolocation. Script elements are limited to self, the exact dapi SDK path and t1 map main/services path prefixes; script attributes remain forbidden. Image/connect origins remain dapi/t1/mts as specified in `index.html`, with no wildcard or arbitrary CDN. The real services SDK sends `Authorization: KakaoAK <browser-public JavaScript key>` to its search/reverse-geocode GETs; QA compares the value in memory to public runtime config and never logs it. This is not permission for a REST/admin key, Bearer token or first-party network code.

The t_429de0c2 CSP candidate requires explicit reviewer security approval: Kakao 4.5.31 calls caught `eval("document.namespaces")` during initialization. CSP cannot restrict `unsafe-eval` to that vendor call, so the exception grants string execution to the entire document. Separate-origin sandbox/message-bridge isolation would require an architectural follow-up if this residual risk is unacceptable. Static checks forbid first-party eval/Function calls but are not a runtime security sandbox. `unsafe-inline` is NOT allowed: `style-src-attr` accepts only two exact SVG style hashes (initial path and the fixed violet demo connector). These exact-value grants are document-wide, not map-element-specific. Inline scripts/handlers, other inline styles/stylesheets, arbitrary external scripts and non-provider connections remain blocked. See `tools/prototype-qa/REAL-SDK-CSP.md` for literals and independent reproduction.

`tools/pages/build-pages.mjs` uses only Node standard libraries to stage `docs/` into disposable `.pages/` and replace only staged `prototype/runtime-config.js`. `KAKAO_MAP_JAVASCRIPT_KEY` is a browser-public JavaScript key, not a server secret: origin restrictions for `https://kkomjirak.github.io`, quotas and alerts are the release security boundary. No REST/admin/client secret belongs in browser code. Local artifact tests use synthetic values only, and the builder never logs the configured value. Schema-2 `.pages-manifest.json` records the exact source SHA, sorted HTTP content hashes in `files`, and the empty `.nojekyll` artifact-only marker in `publicationMarkers`; runtime config is excluded. Workflow Pages need not serve `.nojekyll`, while every content 404/hash mismatch still fails. Neither staging output nor manifest is committed. Old approved manifests must not be edited or relabelled; regenerate only from the newly approved source.

The SHA-pinned Pages workflow runs Node/static/Chromium verification without credentials on PRs; only a verified main push may stage and deploy. The current legacy Pages mode must not be switched by implementation. Independent exact-source approval, separately authorized Pages workflow activation/deployment, and independent public-URL verification remain distinct gates. No GPS, real-time tracking, route API, login or OAuth redirect is implemented. Fake SDK checks do not establish real Kakao authentication, tiles, search/geocoder availability or live attribution.

## 8. Visual review evidence

A live local browser review was performed at 320px, 375px, and 430px viewports after the CSS refinement. Each checked viewport reported `scrollWidth === clientWidth` on the home shell. The desktop check reported a 480px centered app shell with no viewport-width overflow. Automated browser/node/static verification remains the project test suite’s responsibility and is rerun with this design task.

This registry is the single implemented design reference at `docs/prototype/DESIGN.md`, not a duplicate root document. The visual evidence above does not establish actual screen reader speech, physical mobile keyboard/safe-area behavior, or Safari/Firefox support: those remain unverified. Automated Chromium, focus, reflow and motion checks are not WCAG certification. Protected, failed or unavailable storage cannot guarantee raw draft persistence over reload; the existing storage warning must remain visible.
