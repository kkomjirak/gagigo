# GAGIGO Map Experience — approval proposal

Status: visual-direction and asset approval proposal only
Scope: synthetic map composition for requester–carrier 1:1 route delivery. It is intentionally provider-neutral and does not load Kakao Maps, request browser location, transmit an address, or contain a credential.

## 1. Decision requested

Approve Direction A, “Route-first bottom sheet,” and the accompanying provider-neutral marker/control assets before an SDK integration task begins.

The interaction model is original to GAGIGO: the map is a precise route-selection and staged-disclosure surface for one delivery, not a copy of a commercial map UI. Product language, marker geometry, sheet hierarchy, tiles, and action naming are all GAGIGO-specific.

## 2. Two visual directions

| Direction | Composition | Strength | Trade-off | Decision |
| --- | --- | --- | --- | --- |
| A. Route-first bottom sheet | Route remains visible above a compact, stateful sheet; point choice is always named in the sheet and on the map. | Keeps sender/receiver relationship and the next decision legible in a constrained mobile viewport. Supports route preview before the request is submitted. | Requires the sheet to avoid covering both route anchors. | Recommended |
| B. Search-first takeover | Search dominates the initial screen; selected location is revealed after a result is chosen. | Familiar for address lookup and dense result sets. | Temporarily hides the delivery relationship and creates a longer transition before route confidence. | Do not lead with it; use it as the focused search state inside A. |

### Why A is recommended

A makes the delivery promise understandable before exact addresses are accepted: `보내는 곳` and `받는 곳` remain the two named endpoints, the selected leg has an amber current-action cue, and the full route is one explicit map control rather than a hidden gesture. The bottom sheet carries all state text, so a map image never becomes the only location channel.

## 3. Information architecture and state contract

### Shared frame

1. Header: Back, “경로 선택”, synthetic-data label.
2. Segmented endpoint selector: `보내는 곳` / `받는 곳`. Exactly one active selection.
3. Map stage: provider canvas when available; synthetic vector map in the approval preview.
4. Floating operations: current location, search, route overview, retry when applicable.
5. Bottom sheet: explicit state heading, text alternative, action or recovery.

The endpoint selector is the source of truth for an address selection. A marker tap, geocode result, or current-location result proposes a value; the user confirms it in the bottom sheet. A map gesture must not silently replace an already confirmed endpoint.

### Normal selection

- Active endpoint: strong violet outline/label; its candidate pin has an amber center dot.
- Inactive confirmed endpoint: violet map pin plus named row in the sheet.
- Unconfirmed endpoint: neutral dashed placeholder, never a fabricated street address.
- Primary action: `이 위치로 선택` (48px minimum); disabled until a selectable result is present. Disabled explanation remains adjacent.
- Route preview is available only when both endpoints have confirmed coordinates. It uses a non-geographic synthetic line in this approval artifact.

### Search

- Search is a focused full-sheet mode, not a second map screen. It has an explicit input label, cancel/back affordance, loading, results, empty, and retry/error states.
- Result rows show a place name, a text address/area line, and an explicit `선택` action. Long text wraps; the row does not depend on truncation for meaning.
- If the provider returns an ambiguous or partial result, present it as an unconfirmed candidate. A confirmation action is still required.

### Current location

- First integration phase does not request GPS permission. The control is visible but disabled with: “현재 위치 연결은 이 검토 범위에 포함되지 않습니다.”
- When a later, separately approved permission flow exists, model `idle`, `requesting`, `granted`, `denied`, and `unavailable` separately. A denied permission never blocks manual search or map point selection.

### Address confirmation

- Sheet summary order: endpoint label → selected place/area → full address/coordinate display permitted by product state → edit action → confirm CTA.
- During request creation, raw address input is local demo data. For carrier views, retain the product disclosure boundary: before match show only approximate areas; after payment show pickup; after pickup confirmation show delivery.
- Confirmation emits one intentional state update only. It must not write a provider response, raw query, or coordinates into analytics/logs by default.

### Route preview

- Show two labelled pins, a connecting route, an accessible route summary, and `전체 경로 보기`.
- Text equivalent: `보내는 곳: …`, `받는 곳: …`, `합성 거리: …`, `합성 예상 이동: …`, `데모 경로이며 실제 길찾기가 아닙니다.`
- It is a pre-submission review aid, not live navigation, GPS tracking, or a carrier route promise.

## 4. Required visual states

| State | Map / sheet treatment | Required recovery and text alternative |
| --- | --- | --- |
| Loading | Fixed 264px map stage with low-motion skeleton and “지도 준비 중” | `aria-busy=true`, no layout shift; reduced motion removes shimmer. |
| Search results | List of native buttons below search input; map remains contextual behind sheet | Announce result count; every row has label + address line. |
| No search results | Empty illustration area, “검색 결과가 없어요” and query correction guidance | Clear query / retry search; do not retain a false selected pin. |
| Location permission denied | Neutral notice, not danger state | Manual search and map selection remain available. |
| Map error | Error panel with retry control; preserve already-confirmed endpoints | “지도를 불러오지 못했습니다. 주소 목록으로 계속 선택할 수 있습니다.” |
| Service area outside | Amber attention notice, no route preview confirmation | Explain that the candidate is outside the current synthetic service area; offer edit/search. |
| Disabled | Subdued but fully legible control and adjacent prerequisite copy | Never use opacity alone; disabled target retains 44px hit area. |
| Keyboard focus | 3px blue visible focus ring with 3px offset | Applies to tabs, map controls, result rows, icon buttons, and CTAs. |

## 5. Asset system

Assets live under `assets/` and are intentionally unaffiliated with any map provider. They use semantic CSS custom properties with default GAGIGO token values, `viewBox` dimensions, `role="img"`, and Korean `<title>` nodes.

### Marker candidates

| Asset | Meaning | Geometry / semantic color |
| --- | --- | --- |
| `marker-pickup.svg` | Confirmed send point | Violet pin + “보” label |
| `marker-dropoff.svg` | Confirmed receive point | Violet pin + “받” label |
| `marker-midpoint.svg` | Map-centre candidate | Amber ring + crosshair |
| `marker-carrier.svg` | Carrier route reference | Ink route bubble + arrow |
| `marker-request.svg` | Available request reference | Violet rounded request flag |
| `marker-request-selected.svg` | Selected request reference | Amber selected flag + violet outline |

### Map operations

| Asset | Name | Use |
| --- | --- | --- |
| `control-current-location.svg` | Current location | First phase is disabled; later permission-aware control |
| `control-search.svg` | Search | Opens focused sheet search state |
| `control-route-overview.svg` | Route overview | Fits both selected endpoints into view |
| `control-retry.svg` | Retry | Re-attempts map/provider initialization without discarding confirmed text data |

Marker labels and shapes are additive: accessible labels in the DOM carry the actual endpoint name/state. Icons alone do not encode operational meaning.

## 6. Tokens and layout

This proposal carries its own review-only token layer in `style.css` and preserves the implemented product palette:

- Primary / confirmed: `--map-action-primary` → GAGIGO violet `#5D14FE`
- Current decision: `--map-action-next` → GAGIGO amber `#FAB310`
- Focus: `--map-focus` → GAGIGO blue focus token
- Minimum target: 44px, primary target: 48px
- Viewport shell: fluid from 320px, review at 375px and 430px; no horizontal scrolling
- Map stage: 264px reserved minimum, so provider load/error cannot shift the sheet
- Motion: default content transition is short; `prefers-reduced-motion: reduce` removes all non-essential transitions and shimmer

## 7. Kakao Maps JavaScript SDK integration seam

### [For engineer]

This is an interface contract, not an SDK implementation. Do not add a SDK script, app key, REST key, client secret, or deployment setting before visual approval. If a later implementation needs credentials, retrieve them through an approved runtime configuration path; represent any value in examples as `[REDACTED]`.

1. Create a map adapter behind a small provider-neutral interface. Recommended lifecycle props:

   - `phase`: `idle | loading | ready | error | outside-service`
   - `activeEndpoint`: `pickup | dropoff`
   - `pickup`: `{label, addressText, lat, lng, confirmed}` or `null`
   - `dropoff`: same shape or `null`
   - `candidate`: `{label, addressText, lat, lng, source}` or `null`
   - `search`: `{query, status: idle|loading|ready|empty|error, results}`
   - `locationPermission`: `not-requested | requesting | granted | denied | unavailable`
   - `route`: `{status: idle|loading|ready|error, distanceText, durationText, geometry}`
   - `serviceArea`: `inside | outside | unknown`

2. Adapter events should be semantic rather than provider event names:

   - `onMapReady`, `onMapError(errorCode)`, `onCandidateChange(candidate)`, `onSearch(query)`, `onSearchResultSelect(result)`, `onEndpointConfirm(endpoint, candidate)`, `onRouteOverview`, `onRetry`, `onLocationRequest`.

3. Render the text summary and bottom-sheet state from the same props that render the provider map. The app’s existing selector/privacy boundary must decide what address detail enters props. Never ask the SDK to decide whether an actor can see an endpoint.

4. Load the Kakao JavaScript SDK only after an explicit UI state calls for the map and after consent/policy work separately authorizes that external request. Until it resolves, reserve the map stage and show the loading state. On script/network failure, switch to the error state and preserve text selection.

5. Do not make the browser geolocation call as a side effect of map load. A future permission action must be user initiated, reversible through manual search, and must not transmit exact location without separately approved policy.

6. Treat provider search/geocode and route responses as untrusted presentation data: validate shape, normalise into adapter DTOs, display a user-confirmed candidate, and redact raw provider response details from errors/logs.

## 8. Review checklist

- [ ] Direction A is accepted as the visual direction.
- [ ] Marker/control names and semantic state meanings are accepted.
- [ ] The active endpoint → candidate → explicit address confirmation flow is accepted.
- [ ] Text alternatives, manual fallback, and no-GPS first phase are accepted.
- [ ] Integration work may start only after all visual approvals are explicit.

## 9. Preview artifact

Open `index.html` through a local HTTP server. It contains the recommended mobile route-selection preview, a compact Direction B comparison, and buttons to expose loading, empty, map-error, outside-service, and disabled states. It is static and uses only synthetic labels.
