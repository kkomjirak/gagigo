# GAGIGO prototype — current QA and exact-source handoff

## Scope and local execution

Current map integration implementation: Tasks 1–7 of `docs/superpowers/plans/2026-12-10-gagigo-kakao-map-integration.md`. Task `t_291f15cd` completes key-free Pages staging and full local regression. Local commits are permitted; push, Pages setting changes, workflow execution and deployment are not. Independent source review belongs to `t_fe1f986a` and must name the exact final SHA before a separately authorized release.

From `/mnt/hermes/workspace/GAGIGO`:

    python3 -m http.server 8000 --bind 127.0.0.1 --directory .

Open `http://127.0.0.1:8000/docs/prototype/#/home`. ES modules require HTTP, not file://. Stop a manual server before running Playwright, whose config owns port 8000.

    node --test docs/prototype/tests/*.test.mjs tools/pages/build-pages.test.mjs
    node tools/prototype-qa/static-check.mjs
    PLAYWRIGHT_NO_COPY_PROMPT=1 npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs

Development-only Playwright is pinned to 1.65.2 in `tools/prototype-qa/`. Runtime has no dependencies or framework, and remains buildless. App build / TypeScript / separate app lint runner are N/A; use `node --check` for runtime modules, config and QA scripts. Local map tests use only synthetic keys, synthetic addresses and the intercepted fake SDK. The public-only smoke is excluded and has NOT been run.

## Current verification ledger and evidence

The Task 6–7 local run passes 149 Node tests (including 20 artifact/workflow tests), 106 Chromium tests, and static scan of 54 files with zero findings. There are no failed, skipped or timed-out tests. The task's final machine-readable evidence is authoritative for exact SHA, rerun counts, syntax checks, credential scan, asset hashes and source/staged manifests.

Local-only evidence lives under `.superpowers/sdd/2026-12-10-gagigo-kakao-map-integration/t_291f15cd/`. It includes artifact RED (builder absent: 4 failed / 12 passed), GREEN outputs, full regression logs, preserved render/metrics files, final source manifest, sanitized network records, staged file hashes and reviewer handoff. Earlier session/foundation and UI RED evidence remains under sibling `t_e0bffac3/` and `t_82ab91bf/` directories. Do not publish any new logs, traces, HAR, browser profiles, screenshots or evidence in `docs/` or a public commit. Historical pre-map QA totals are not current results.

The suite covers schema v1, rejected-raw-input preservation, storage corruption/protection, staged address disclosure, domain guards, all 22 screens, eight scenarios and the full Mock payment/evidence/settlement happy path. Map tests add lazy loading, timeout/error/retry, search/geocode empty/error, outside-service rejection, explicit confirmation, stale query/endpoint suppression, rerender/navigation cleanup, null-config fallback and blocked-SDK continuation.

## Direction A manual checks (synthetic data only)

1. Visit request step 1 with committed null config. No SDK request occurs before or after attempting `지도에서 선택`; the unconfigured explanation appears. Original address selects/text inputs are immediately usable and can advance to step 2 without a map.
2. In local fake-SDK tests, use `지도에서 선택`, then `주소 검색`. Search/result/map click only proposes a candidate; neither canonical address nor area changes until `이 위치로 선택`. Confirm sending and receiving endpoints separately. Verify labelled markers, text summary and the straight demo connector; it must not claim real routing, distance or ETA.
3. Switch endpoints during delayed search/map-click callbacks. Old results must not overwrite the latest query/endpoint. Activating the already-selected tab must not strand an in-flight search. An outside-service result disables confirmation and restores keyboard search recovery.
4. Check loading, results, empty, SDK/network error, timeout, explicit retry, reverse-geocode empty/error, outside-service and null-config states. Preserve previously confirmed/manual addresses. Every state must retain native manual correction and step-1 validation. Rejected raw address text remains visibly invalid even after map confirmation; correct it explicitly before proceeding.
5. Verify the disabled current-location control and adjacent scope explanation. There must be no permission prompt, geolocation, real-time tracking, REST authorization, route API, login or OAuth redirect.
6. At 320/375/430/1280px, inspect default/loading/results/empty/error/outside-service/manual fallback. The stage reserves at least 264px. Long labels wrap, no horizontal overflow appears, visible controls remain at least 44px and primary actions at least 48px. Product controls and the sheet must not cover the provider attribution zone.
7. Keyboard-only: Tab/Shift+Tab, endpoint arrow keys, search Enter, Escape focus return, candidate selection and explicit confirmation. Verify 3px focus, linked errors, live result count, busy state and alerts without a color-only cue. Repeat reduced-motion loading (no shimmer).
8. At a 375×420 software-keyboard-sized viewport, focus search and confirmation and check clearance from bottom navigation. This is viewport emulation, not a physical keyboard test.
9. Repeat at actual 200% browser zoom. The automated test launches full Chromium with a fresh profile whose default zoom is 200%, checks devicePixelRatio=2, CSS viewport/reflow and confirmation/navigation clearance. This is not CSS zoom or device-scale-factor emulation. Retained screenshots and metrics are local evidence only.
10. Reload after confirmation. Canonical area/address may persist under the existing schema v1 policy; coordinates, candidates, search queries, provider objects and raw responses must not appear in localStorage, URL/history, domain events, analytics or console. A reload does not automatically load the SDK.

Fake attribution-zone and SDK interception checks prove only local behavior. Real Kakao authentication, tiles, place search, reverse geocoder and live attribution remain unverified until the separately approved public smoke.

## Existing transaction/privacy regression

1. Home → request steps 1–4. Clear an address, enter zero/fractional quantity, reverse a transport cap and select unattended without consent. Errors must block progression. Submit with valid fields and the single disclosure acknowledgement; there is no second synthetic-data consent requirement.
2. Carrier A → propose; carrier B → propose; requester → hold/reject/approve. Only one offer is selected and the other is blocked. Back/reload must not undo selection.
3. Complete Mock payment. Selected A sees exact pickup but not destination; B sees neither. Confirm pickup to disclose destination. Valuation evidence remains private. Role hiding is demo UX, not browser/localStorage authentication.
4. Record delivery evidence and request completion. Only requester confirmation settles once. Unknown/restored pending payment rechecks the same attempt; only explicit failure allows a new attempt. Back/reload must not create duplicate payment or settlement.
5. For pickup mismatch, location interruption, unsafe place and completion problem, resume rather than restart. Retain order/offer/amount/history, remove stale location/map/ETA, and require new valid evidence or explicit new synthetic tracking update.
6. Future/corrupt/unsupported storage preserves original bytes until confirmed reset. Rejected raw edits survive unrelated changes, navigation, role switching and successful-storage reload. Failed/protected storage cannot guarantee persistence; retain the storage warning.

## Key-free Pages artifact and workflow review

Use only a synthetic value locally:

    KAKAO_MAP_JAVASCRIPT_KEY='synthetic-public-test-key' node tools/pages/build-pages.mjs --source docs --output .pages --manifest .pages-manifest.json --source-sha "$(git rev-parse HEAD)"
    node --check .pages/prototype/runtime-config.js
    git status --short

The Node-standard-library builder validates a 40-character lowercase hex source SHA and non-empty public config, checks the committed frozen-null source, and never logs key/config values or raw filesystem exceptions. It replaces only explicit disposable sibling targets named `.pages` and `.pages-manifest.json`. It rejects overlapping source/output paths, symlink targets/ancestors that bypass overlap checks, and source symlinks. Invalid input is rejected before replacing existing output.

Publication recursively preserves source bytes except the generated staged `prototype/runtime-config.js` and filtered nonpublication material: Git/dependency/cache/test-result/report/audit-evidence/log directories, environment/credential files, logs, traces/HAR/archives and signing-key files. Existing wireframe/product assets and entry links are retained. Source concept-evidence files are not edited; evidence directories are not staged. Schema-2 manifests separate sorted HTTP content `{path,sha256}` in `files` from the locally required empty `.nojekyll` in `publicationMarkers`, and record the exact `sourceSha`. The external manifest excludes runtime config and stays outside `.pages`. Do not copy its contents or generated config into public source. Approved manifests are immutable; regenerate a schema-2 release manifest only after the new exact source/security approval, using that committed SHA. Unit-test fixture manifests are synthetic and are never release evidence.

The workflow pins all four actions to the exact SHAs in the approved plan. PR verification has only `contents: read`, no secrets, and no deploy path. A main push must pass Node/static/syntax/Chromium gates before staging; the browser-public key is scoped to the staging step only. Upload includes only `.pages`; deploy alone has `id-token: write` and uses the `github-pages` environment. Pages concurrency is non-cancelling. Configure-pages does not enable or switch the site. The existing legacy `main:/docs` setting must remain unchanged during implementation.

The key is public in the deployed browser artifact, not a server secret. Production origin is `https://kkomjirak.github.io`, not its `/gagigo/` path. Origin restrictions, quotas/alerts, secret-name existence and explicit authorization to activate workflow deployment remain release prerequisites. Never retrieve the actual Secret value. No OAuth redirect is needed for this map integration.

## Independent approval and remaining limits

The reviewer must inspect the final exact source SHA, changed-file/full-source hashes, `.pages-manifest.json`, workflow and CSP, and rerun all local gates with a synthetic key. Any subsequent source change invalidates approval and the manifest. Only then may a separately authorized release switch legacy Pages mode, push/deploy that exact SHA and run the pre-authored public-only smoke. This implementation task performs none of those actions.

Network evidence is limited to `{origin,pathname,method,type,status}`. No query strings, full SDK/geocoder URLs, raw provider responses, actual addresses or coordinates belong in attachments. Release Playwright disables traces/screenshots/video and sets `PLAYWRIGHT_NO_COPY_PROMPT=1` to suppress automatic failure DOM/ARIA snapshots. Do not enable them for public tests.

Screen-reader spoken announcements, physical mobile safe-area/keyboard, Safari/Firefox and live provider behavior are unverified. Automated Chromium, contrast, ARIA, reflow and keyboard checks are not WCAG certification. This remains a synthetic prototype, not real shipping, payment, authentication, tracking or an operational privacy/security boundary.

## Public blocker correction (t_429de0c2; supersedes earlier provider/manifest assumptions)

The new local regression run passes 158 Node tests (including marker-missing/content-missing/real HTTP404 and exact public-key-header boundaries), 107 Chromium tests, and static scan of 54 runtime files with zero findings. The CSP regression exercises both exact SVG style hashes and rejects other inline styles/stylesheets/scripts/handlers and out-of-prefix external scripts. Fake SDK tests remain local-only evidence.

The opt-in `tools/prototype-qa/probe-real-csp.mjs` separately exercises the real provider using LOCAL source interception at the registered public origin. SDK/tiles/search/geocoder200, both endpoint confirmations, visible attribution, zero unexpected console/request/page/network/CSP failures and blocked-SDK/manual continuation passed. It does not use or edit the old approved manifest, retrieve a GitHub Secret, or assert deployed-source integrity. Evidence is labelled `publicOnlyAcceptance:false`. See `tools/prototype-qa/REAL-SDK-CSP.md` for reproduction, exact style literals and the document-wide unsafe-eval residual risk that requires explicit reviewer approval.

The real services SDK's Authorization is allowed only when it matches the browser-public JavaScript key, for the two exact dapi search/geocoder GET/XHR paths; no header value is logged. Schema-2 manifests classify only empty `.nojekyll` as an artifact marker, never as an HTTP asset. Old approved schema-1 manifests fail validation rather than being edited or silently converted. Missing actual content or wrong hashes still fail.

No new release manifest is generated and no push/deploy/Pages setting change occurs in this correction. Pages was already moved to workflow mode by the prior approved release; this card does not change it. After new exact-source/security approval and separate authorized deployment, full public-only integrity/smoke and remaining 320/375/430/1280/actual200%/keyboard/reduced-motion/44–48px/attribution/network-zero acceptance must be rerun. Those public acceptance gates remain open; local intercepted-source success does not close them.
