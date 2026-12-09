# Request input validation rework — t_7945f258

This is the local source rework addendum to manual-qa.md, not a release approval or P7 entrypoint/documentation alignment. No commit, push, Pages deployment, design-token change or original project-memory update is part of this card.

## Reviewer lesson and final policy

A failed canonical patch does not mean the user abandoned their raw input. Validating the previous canonical request after such a failure can silently submit a different value. Every editable free-text/number field now enters through reducer action `form.input`; a rejection is recorded as inert draft UI data rather than silently dropped. `form.patch` remains the strict API for structured checkbox/select/photo operations.

Canonical request text still rejects U+0000–U+001F and U+007F, including LF, CR and tab, and keeps the existing length limits. The UI explicitly requests a single line for requestNote. Controls are checked before trimming: an LF/tab at either end is not silently normalized away. Ordinary leading/trailing non-control whitespace retains the existing trim behavior. No global permission for multiline/control text was added.

The native textarea remains a textarea; users can enter a newline, see it, and correct it. Rejected text is displayed verbatim with aria-invalid and an aria-describedby-linked visible error. It is never copied into canonical request text, domain events, or the carrier selector. Typing updates only the field error so caret/focus/IME are not reset by a whole-screen rerender. The error is recomputed after each edit and after rerender/reload, not held only in a transient action-error banner.

`ui.requestEdits` is an optional, closed-shape array in the same gagigo.prototype.v1 envelope: `{path, raw, badInput}` entries, allowlisted editable paths, unique paths, boolean browser-invalid marker for numeric fields only. This intentionally inert buffer may contain control characters; order.request still cannot. Legacy v1 without this optional property loads unchanged. Old runtimes that do not understand the extension will protect it as unrecognized/corrupt rather than silently overwrite it. The current runtime rejects buffers attached to submitted orders or inactive transport-cap paths.

Uncorrected raw errors block every form.nextStep and form.submit at the reducer, even with two previously checked review acknowledgements. Route guards also redirect review/later-step deep links to the first invalid prerequisite. The main UI takes the user to the error field and focuses it. Correcting one field clears only its own raw entry, retaining siblings and unrelated errors. Review and read-only summaries now display the canonical requestNote so the accepted value is visible before registration.

## Draft lifecycle

- Ordinary rerender, photos, checkbox/select sibling changes, role switch, Back/Forward, and normal reload retain raw error entries. Draft writes use the existing 250ms debounce and navigation/pagehide/visibility flush. The original canonical value may remain in storage beside the rejected raw edit, but cannot be submitted while any edit remains.
- Numeric raw values (including fractional quantity/currency, out-of-range/zero values and browser badInput) use the same guard instead of reverting to a valid old number after rerender. A native number input may expose an empty string for an incomplete lexical token; that browser-provided string and badInput are retained, not converted into the old valid number.
- Choosing a small/medium size explicitly replaces custom dimensions and their errors. Removing a transport mode explicitly deletes that mode's ranges/errors. Both replacement behaviors are disclosed next to the relevant controls. This avoids invisible, impossible-to-correct orphan errors; unrelated raw edits remain.
- Whole-demo replacement/reset uses the existing explicit confirmation dialog. Cancel retains the invalid draft; confirmation intentionally replaces it. No automatic draft reset was added.
- Existing storage protections still apply: future/corrupt/unsupported or foreign-tab values are never overwritten; unavailable/quota-failed storage retains memory and shows its existing warning/retry UI. Persistence across an actual reload cannot be promised when browser storage is unavailable, fails, or is deliberately protected. This is not reported as a successful save. Successful normal persistence restores raw and canonical parts atomically from the same envelope.

## Implementation paths

- js/request-input.js: shared field allowlist, candidate-patch conversion, raw-edit shape and field errors/step mapping.
- js/schema.js: backward-compatible optional inert UI buffer; canonical rules unchanged.
- js/reducer.js, policy.js, store.js, router.js: input action, authority, persistence and non-bypassable guards.
- js/main.js, components/request-form.js: immediate linked errors/raw rendering without input replacement.
- js/selectors.js: requester-only raw draft view data.
- js/screens/request.js: visible accepted requestNote in review/read-only summary.
- tests/request-input.test.mjs and tools/prototype-qa/tests/request-input.spec.mjs: reducer/schema/store/router/privacy and real UI regressions.

## Executed evidence

Raw logs and RED/GREEN traces/screenshots are retained in `.local-audit/engineer-run75/`. Before implementation, the reviewer 64-file manifest matched exactly. The first six new Node tests failed on unsupported form.input (not missing imports); all first four browser tests failed on missing linked errors/raw preservation. Browser RED includes actual fill and Enter multiline input at 320px, not injected storage or synthetic API responses. Three additional Node/browser hardening cases were appended after the initial RED run; no pre-implementation RED claim is made for those appended cases.

Final full suite: 73 Node tests and 57 Chromium tests passed, including all existing 64/50 cases. Static scan: 40 files, zero findings. Runtime syntax, whitespace and preserved-original checks are recorded in the same evidence directory. No build/typecheck runner exists for this static Vanilla JS application; N/A, not a claimed pass. Final exact source manifest/checksum is generated separately in that directory.

The 320px invalid-fill screenshot was visually inspected including a full-resolution textarea/error crop: both raw Korean lines and readable red error copy remain visible without horizontal clipping. Automated ARIA/focus/keyboard, zoom, reflow and contrast checks still run in the full suite. Actual screen-reader speech, physical mobile keyboard/safe-area, Safari/Firefox and WCAG certification remain unverified. Independent reviewer validation of the exact source is requested before any further approval.
