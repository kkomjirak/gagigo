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

## 8. Visual review evidence

A live local browser review was performed at 320px, 375px, and 430px viewports after the CSS refinement. Each checked viewport reported `scrollWidth === clientWidth` on the home shell. The desktop check reported a 480px centered app shell with no viewport-width overflow. Automated browser/node/static verification remains the project test suite’s responsibility and is rerun with this design task.

This registry is the single implemented design reference at `docs/prototype/DESIGN.md`, not a duplicate root document. The visual evidence above does not establish actual screen reader speech, physical mobile keyboard/safe-area behavior, or Safari/Firefox support: those remain unverified. Automated Chromium, focus, reflow and motion checks are not WCAG certification. Protected, failed or unavailable storage cannot guarantee raw draft persistence over reload; the existing storage warning must remain visible.
