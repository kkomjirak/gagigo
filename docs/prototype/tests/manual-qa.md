# GAGIGO prototype — implementation QA handoff

Task: t_2dea7fd8 (engineer). Local implementation only; no Git commit, push, Pages deployment or public entry-point change.

## Run locally

From `/mnt/hermes/workspace/GAGIGO`:

    python3 -m http.server 8000 --bind 127.0.0.1 --directory .

Open `http://127.0.0.1:8000/docs/prototype/#/home`. ES modules require HTTP, not file://. The QA runner starts/stops this server itself, so stop a manual server before running it.

    node --test docs/prototype/tests/*.test.mjs
    node tools/prototype-qa/static-check.mjs
    npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs

Node v26.7.0; npm 11.19.0; Python 3.14.7; development-only @playwright/test exactly 1.65.2. Both Chromium and full Chrome for Testing were installed by Playwright. Runtime dependencies: none. No app build or TypeScript runner exists; build/typecheck are N/A, not a claimed pass. All 30 runtime JS files were checked with `node --check`.

## Evidence and test inventory

Final implementation regression (resumed run 72): 64 Node tests and 50 Chromium browser tests passed, zero skipped or failed. Static source scan covers 39 HTML/CSS/JS/SVG files and reports zero findings. Current raw stdout/stderr and all 30 runtime syntax checks are retained under `.local-audit/prototype-run72/` and in the task evidence archive. These results were rerun after the completion-reference hardening below.

Run 72 also reproduced a restored-state corruption defect with a new failing assertion: an older unsafe delivery revision could be referenced by completion while confirmation checked the latest safe revision. `node --test docs/prototype/tests/reducer.test.mjs` returned 10 passed/1 failed (`true !== false`, reducer.test.mjs:54). The shared completion-validity contract now lives in schema.js, restored completion must reference the latest eligible post-resume revision, and confirmation validates that exact revision. The regression covers pending and settled corruption, missing reasons and unsafe unattended evidence. A browser reload test confirms corrupt bytes are protected and no settlement CTA is exposed.

The P1–P6 chronology below was inherited from interrupted run 35, not independently reconstructed as fresh RED runs in run 72. The earlier named raw RED/GREEN logs were not present in the workspace on resume; only its home390.png remained. Do not claim those historical raw logs are in this evidence bundle. The current hardening RED assertion is recorded above, and all current GREEN outputs, traces, screenshots, zoom/contrast metrics and HAR are retained.

- P1: schema/reducer/policy/selectors/fixtures/router/store tests. Initial RED assertions were observed in the implementation tool transcript (not just missing imports). The earlier hardening raw logs were not recovered on resume; current regression output is retained. Deterministic eight-scenario fixtures, closed nested schemas, unknown keys, unsafe numbers, enum/photo/ID restrictions, reference invariants, selected carrier authority, amount lock, attempt idempotency, stale refs, repeated recheck, resume preservation, and one-time settlement are exercised.
- P2: shell.spec.mjs initially failed on the missing Korean app shell; then passed. One h1 and one active screen, requester/carrier A/B switches, global synthetic warning, live region and 320px shell.
- P3: screens.spec.mjs, happy-path.spec.mjs and navigation.spec.mjs initially failed before screens were wired. The independent 01–22 set is checked separately from the manifest. Each screen has its own test, screenshot, expected CTA and specific positive/negative assertion. The full happy test starts from an empty browser context and uses only UI, without storage seeding. Per-screen tests use reducer-built synthetic fixtures to isolate coverage.
- P4: failure, storage and privacy tests. The RED run found repeated recheck rejection and missing initial storage-failure presentation; both were corrected. Unknown reload preserves the same attempt and lock, explicit failure permits a new attempt, explicit expiry unlocks. All four issue resumes preserve order/offer/amount/evidence/events and require subsequent work. Future/corrupt/unsupported bytes remain untouched through memory actions and retry; reset cancellation is nondestructive. get/set/remove failures, debounce cancellation, foreign-tab protection, pre-match private DOM absence and HTML-looking input are tested.
- P5: the RED target test found a short native summary; it is now at least 44px. Contrast testing found a low-contrast input boundary; semantic `--color-control-border` was added instead of darkening decorative separators. Native dialogs trap Tab, Escape cancels and restores the trigger. Keyboard-only happy flow traverses request, A/B proposals, payment, pickup, delivery and confirmation using Tab/Enter/Space only. Viewports 320/360/390/768/1280 pass reflow and >=44px interactive target assertions. Reduced motion stops skeleton animation.
- P6: detector negative fixtures initially failed before the scanner was implemented. The scanner rejects external APIs/URLs, HTML insertion, permissions/upload/financial inputs, inline handlers and absolute asset paths; also checks local dependencies. network.spec.mjs records a HAR and request JSON from before document navigation across all eight fixtures, reload, routes and reset. Happy-path also asserts local static GETs only. Observed non-static/external/non-GET requests and WebSockets: zero. Network scenario console/page errors: zero. CSP additionally uses connect-src 'none'.

Logs containing intermediate RED failures are evidence, not unresolved final failures. The final logs are the authoritative current result. Test artifacts, profiles, HARs, traces and logs are ignored by Git and must not be published with Pages.

## Actual 200% browser zoom

accessibility.spec.mjs launches full Chromium (`channel: 'chromium'`, not headless-shell) with a fresh test-only Chrome profile whose partition default zoom is 200%. It asserts devicePixelRatio=2 and a CSS viewport no wider than 640 in a 1280px browser window, with no horizontal overflow; it then enters a long Korean item name and advances the form. This is browser zoom, not CSS zoom, screenshot resizing or device-scale-factor emulation. zoom-metrics.json and real-zoom200.png are retained. Full-page capture at browser zoom was avoided because Playwright's full-page resize clipped the capture; the retained zoom screenshot is a raw CDP viewport capture. An additional overlap regression exposed a sticky CTA colliding with navigation in the short CSS viewport at 200%; short-height layouts now use an in-flow action region and focus scroll clearance instead of sticky positioning.

contrast.json contains measured CSS values and calculated ratios for body/muted/violet/amber/error/success text, focus and input boundary. This is evidence for these combinations, not a universal WCAG certification.

## Manual inspection and downstream checks

The engineer inspected an actual isolated browser rendering at 390×844, including the centralized shell, Korean text, global warning, role buttons and h1 focus. Screenshot home390.png is in the evidence bundle. Automated screenshots cover all 22 screens and 320/360/390/768/1280 layouts. Inspect the screenshots and rerun the UI-only happy/failure tests independently.

The following require designer/reviewer or physical assistive-device checks and are NOT claimed complete: screen-reader spoken announcements/order; physical mobile safe-area and software keyboard interaction; Safari/Firefox behavior; human evaluation of every hover/pressed state and layout rhythm. Automated keyboard, ARIA, focus, zoom and contrast checks do not certify WCAG 2.2 AA. The downstream designer card owns visual refinement; reviewer must independently validate the exact final source before any release instruction.

Suggested manual sequence:

1. Home → request steps 1–4. Clear an address, enter zero/fractional quantity, reverse a transport cap, select unattended without consent, and verify errors prevent progression. Use synthetic text only.
2. Submit with both acknowledgements. Switch carrier A → submit; switch B → submit. Requester → hold/reject/approve; observe one selection and other offer blocked. Back/reload must not undo selection.
3. Complete Mock payment. A sees exact pickup but not destination; B sees neither. A records pickup and confirms it; only then destination becomes visible. Valuation evidence never appears for either carrier.
4. Advance synthetic location, record completion evidence, request completion. Only requester confirmation settles once. Back/reload must not generate another settlement.
5. Demo → payment-unknown → payment → begin → reload → explicit recheck. Demo → payment-failure → begin → new attempt. Pending/unknown must not unlock.
6. For pickup-mismatch/location-interrupted/unsafe-place/completion-problem, compare synthetic stored state before/after resume. Do not restart as a substitute for resume. Location interruption must contain no map marker, region or ETA; resume waits for explicit location advance. Pickup/delivery resumes require a new evidence revision.
7. Future/corrupt storage: original bytes must remain protected until the reset dialog is explicitly accepted. Reset only touches gagigo.prototype.v1.
8. Repeat keyboard-only and at actual 200% zoom. Check focused inputs are not covered by sticky controls, and verify a screen reader's announcements on errors and dialogs.

## Boundaries and handoff

Synthetic location is not GPS; preview images are fixed local SVGs, not uploads; role hiding is UX simulation, not browser/localStorage security. Prices, fees, insurance, responsibility, dispute/recovery rules, production providers and retention policies remain unconfirmed. Recipient is a contact, never an approval actor. No authentication, chat, PIN/QR or operational API was added.

Existing PRODUCT.md modification and untracked approved plan/spec were present before this task and are preserved. Existing docs/product/wireframes/ and README/PROJECT_CONTEXT/MEMORY/docs/index.html remain unchanged. The new prototype is not deployed at a public URL. Designer review followed by reviewer independent approval and explicit deployment instruction is required before a separate release card.
