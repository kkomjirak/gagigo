# GAGIGO Flutter Prototype Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an Android-first Flutter prototype that demonstrates the complete requester → recipient → carrier three-party delivery flow with synthetic data and Mock services.

**Architecture:** A single Flutter application uses a pure-Dart delivery state machine as the source of truth, an injected `PrototypeController` for synthetic accounts and Mock service results, and feature-focused Material 3 screens. The visual direction is code-led **“이어지는 보자기”**: standard Android navigation and controls, with a purple/amber three-party handoff ribbon as the one signature interaction. The direction was selected as the unattended fallback after the visual-choice prompt timed out; it remains a reviewable assumption until this plan is approved.

**Tech Stack:** Flutter 3.47.7, Dart 3.13.5, Material 3, Android SDK 36, JDK 21, Flutter SDK tests and `integration_test`; no runtime network, map, auth, payment, or state-management package.

**Spec:** `docs/product/가지고_프로토타입_기획_초안_v0.1.md`

## Global Constraints

- Source `/mnt/hermes/toolchains/android-env.sh` before every Flutter/Android command.
- Preserve `PRODUCT.md`, `PROJECT_CONTEXT.md`, `MEMORY.md`, all existing product documents, and `.impeccable/surfaces/lib-app-app-dart.md` as source context; do not delete or rewrite their history.
- Package identity: project name `gagigo`, Android namespace/application ID `kr.co.gagigo.gagigo`.
- Android-first prototype; keep shared Dart/UI code portable, but do not claim iOS build or signing verification on Linux.
- Korean production copy; synthetic names, addresses, prices, ratings, and routes must be visibly labeled as prototype data.
- Never request or persist real personal information, payment credentials, contacts, photos, or device location.
- Use Material 3 structure and native Android conventions: system Back, edge-to-edge insets, compact `NavigationBar`, expanded `NavigationRail`, Material dialogs/sheets/snackbars.
- Approved theme anchors: primary purple `#5D14FE`, secondary amber `#FAB310`; define semantic roles and tonal variants in `GagigoTokens`, never scatter raw hex values through widgets.
- Use system Roboto through the Material type scale for the first prototype; no external font download.
- Support light and dark themes, 48×48dp minimum touch targets, 200% text scaling, non-color status cues, numeric PIN alternatives, and text alternatives to the route visualization.
- Respect `MediaQuery.disableAnimations`; reduce the handoff ribbon to immediate state replacement or crossfade.
- The authoritative sequence is: request creation → recipient approval → carrier recruitment → comparison/negotiation → transaction lock → Mock payment → match confirmation → pickup verification → delivery → receipt verification → Mock settlement.
- Recipient approval must be invalidated when destination, time window, item type/size, or recipient changes.
- Detailed pickup address is not exposed to the carrier before match confirmation; detailed destination is not exposed before pickup verification; live Mock location is exposed only while in transit.
- Use test-first RED → minimal GREEN → full regression for every non-generated behavior.
- Do not add external deployment, production signing, remote backend, analytics, push notifications, or a Git remote in this plan.

## Review Focus

- **Critical-field edits after recipient approval:** changing destination/time/item/recipient must return to recipient approval pending and prevent recruitment; pinned in Task 4 controller and widget tests.
- **Stale or competing offers:** only one active offer per carrier and one transaction lock per delivery; stale versions and second locks must fail without changing the agreed amount; pinned in Task 5 tests.
- **Role/state privacy:** account switching must not change participant IDs, and exact addresses/Mock coordinates must remain hidden outside their allowed states; pinned in Tasks 3 and 6.
- **Interrupted fulfillment:** wrong pickup/receipt PIN, payment failure, carrier cancellation, and location interruption must never auto-complete or auto-settle; pinned in Tasks 5–7.
- **Accessibility under constrained UI:** compact width, expanded width, 200% text scale, dark theme, reduced motion, and keyboard/IME insets must keep the primary CTA reachable and labeled; pinned in Tasks 1, 3, and 7.

---

### Task 1: Scaffold the Flutter app and semantic design foundation

**Files:**
- Create/generated: `pubspec.yaml`, `analysis_options.yaml`, `lib/main.dart`, `android/**`, `ios/**`, `test/**`
- Create: `lib/app/app.dart`
- Create: `lib/design/gagigo_tokens.dart`
- Create: `lib/design/gagigo_theme.dart`
- Test: `test/design/gagigo_theme_test.dart`
- Test: `test/app/app_boot_test.dart`

**Interfaces:**
- Produces: `GagigoTokens`, `GagigoTheme.light()`, `GagigoTheme.dark()`, and `GagigoApp` for all later tasks.
- Consumes: `PRODUCT.md` and `.impeccable/surfaces/lib-app-app-dart.md`.

- [ ] **Step 1: Generate only the Flutter platform scaffold and initialize local version control**

Run:

```bash
source /mnt/hermes/toolchains/android-env.sh
flutter create --project-name gagigo --org kr.co.gagigo --platforms=android,ios .
git init
git add .
git commit -m "chore: scaffold GAGIGO Flutter prototype"
```

Expected: generated Flutter counter app builds as a scaffold; no remote is configured. Generated code is the only TDD exception in this plan.

- [ ] **Step 2: Write failing theme tests**

In `test/design/gagigo_theme_test.dart`, assert:

```dart
expect(GagigoTokens.brandPurple, const Color(0xFF5D14FE));
expect(GagigoTokens.brandAmber, const Color(0xFFFAB310));
expect(GagigoTheme.light().brightness, Brightness.light);
expect(GagigoTheme.dark().brightness, Brightness.dark);
expect(GagigoTheme.light().useMaterial3, isTrue);
```

In `test/app/app_boot_test.dart`, pump `const GagigoApp()` at 390×844 and at 700×900 with text scale 2.0 and assert no exception, a `NavigationBar` on compact width, and a `NavigationRail` on expanded width.

- [ ] **Step 3: Run the focused tests to verify RED**

Run: `flutter test test/design/gagigo_theme_test.dart test/app/app_boot_test.dart`

Expected: FAIL because the token, theme, and app-shell APIs do not exist.

- [ ] **Step 4: Implement the minimal token/theme/app APIs**

Implement:

```dart
abstract final class GagigoTokens {
  static const Color brandPurple = Color(0xFF5D14FE);
  static const Color brandAmber = Color(0xFFFAB310);
  static const double touchTarget = 48;
  static const double space1 = 4;
  static const double space2 = 8;
  static const double space3 = 12;
  static const double space4 = 16;
  static const double space6 = 24;
  static const double radiusSm = 8;
  static const double radiusMd = 16;
  static const double radiusLg = 24;
}

abstract final class GagigoTheme {
  static ThemeData light();
  static ThemeData dark();
}
```

`GagigoApp` must use `MaterialApp`, `ThemeMode.system`, safe insets, and a responsive placeholder shell with Material navigation. Do not add feature behavior yet.

- [ ] **Step 5: Run focused and full tests to verify GREEN**

Run:

```bash
flutter test test/design/gagigo_theme_test.dart test/app/app_boot_test.dart
flutter test
```

Expected: PASS with no overflow or exception.

- [ ] **Step 6: Commit**

```bash
git add pubspec.yaml analysis_options.yaml lib test android ios
 git commit -m "feat: add GAGIGO Material design foundation"
```

---

### Task 2: Define the authoritative delivery state machine and synthetic fixtures

**Files:**
- Create: `lib/domain/account.dart`
- Create: `lib/domain/delivery.dart`
- Create: `lib/domain/delivery_stage.dart`
- Create: `lib/domain/delivery_action.dart`
- Create: `lib/domain/carrier_offer.dart`
- Create: `lib/domain/delivery_policy.dart`
- Create: `lib/data/prototype_fixtures.dart`
- Create: `lib/state/prototype_controller.dart`
- Test: `test/domain/delivery_policy_test.dart`
- Test: `test/state/prototype_controller_test.dart`

**Interfaces:**
- Produces: immutable `PrototypeDelivery`, `DeliveryStage`, `DeliveryAction`, `CarrierOffer`, `DeliveryPolicy`, `PrototypeFixtures`, and `PrototypeController`.
- Later tasks consume `PrototypeController.currentAccount`, `.delivery`, `.availableActions`, and its explicit transition methods.

- [ ] **Step 1: Write failing domain transition tests**

Define tests that assert the exact progression:

```dart
expect(controller.delivery.stage, DeliveryStage.draft);
controller.submitRequest(validDraft);
expect(controller.delivery.stage, DeliveryStage.recipientApprovalPending);
controller.approveRecipient();
expect(controller.delivery.stage, DeliveryStage.recruiting);
```

Also assert `DeliveryPolicy.actionsFor(delivery, requester)` differs from carrier and recipient actions, and a carrier cannot be the requester or recipient.

- [ ] **Step 2: Write failing fixture and clock tests**

Assert fixed synthetic IDs `qa_requester_01`, `qa_carrier_01`, `qa_carrier_02`, `qa_recipient_01`; fixed Korean synthetic labels; whole-won integer amounts; and expiry decisions based on injected UTC `DateTime`, never device time.

- [ ] **Step 3: Run the tests to verify RED**

Run: `flutter test test/domain/delivery_policy_test.dart test/state/prototype_controller_test.dart`

Expected: FAIL because domain/controller APIs do not exist.

- [ ] **Step 4: Implement the immutable domain and controller skeleton**

Use:

```dart
enum DeliveryStage {
  draft,
  recipientApprovalPending,
  recruiting,
  negotiating,
  transactionLocked,
  paymentPending,
  matchConfirmed,
  pickupEnRoute,
  pickupVerification,
  pickedUp,
  inTransit,
  receiptVerification,
  delivered,
  settlementComplete,
  needsAttention,
  dispute,
  cancelled,
}

enum DeliveryAction {
  submitRequest,
  approveRecipient,
  rejectRecipient,
  editCriticalFields,
  applyAsCarrier,
  proposePrice,
  acceptOffer,
  lockCarrier,
  pay,
  retryPayment,
  travelToPickup,
  verifyPickup,
  startDelivery,
  reportLocationIssue,
  verifyReceipt,
  settle,
  reportProblem,
  cancel,
}
```

`PrototypeController` extends `ChangeNotifier`, receives an injected clock, and rejects invalid transitions with a typed `PrototypeActionError`. It must not contain widget code.

- [ ] **Step 5: Implement `DeliveryPolicy` and fixtures minimally**

`DeliveryPolicy.actionsFor({required PrototypeDelivery delivery, required PrototypeAccount account})` returns an immutable set. `PrototypeFixtures.initial()` returns stable accounts, one draft, two carrier profiles, item options, and error scenarios.

- [ ] **Step 6: Run focused and full tests to verify GREEN**

Run:

```bash
flutter test test/domain/delivery_policy_test.dart test/state/prototype_controller_test.dart
flutter test
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/domain lib/data lib/state test/domain test/state
 git commit -m "feat: add prototype delivery state machine"
```

---

### Task 3: Build the responsive shell, synthetic account switcher, and handoff ribbon

**Files:**
- Create: `lib/app/prototype_scope.dart`
- Create: `lib/features/shell/prototype_shell.dart`
- Create: `lib/features/home/home_screen.dart`
- Create: `lib/widgets/handoff_ribbon.dart`
- Create: `lib/widgets/current_action_card.dart`
- Create: `lib/widgets/prototype_data_badge.dart`
- Modify: `lib/app/app.dart`
- Test: `test/features/shell/prototype_shell_test.dart`
- Test: `test/widgets/handoff_ribbon_test.dart`

**Interfaces:**
- Consumes: `PrototypeController`, `DeliveryPolicy`, themes from Tasks 1–2.
- Produces: responsive shell and reusable `HandoffRibbon(stage, requesterLabel, carrierLabel, recipientLabel, disableAnimations)`.

- [ ] **Step 1: Write failing shell tests**

At 390×844, assert requester-first home, `물품 보내기`, current role badge, prototype-data label, and four compact destinations: `홈`, `배송`, `채팅`, `마이`. At 700×900 assert `NavigationRail` replaces the bar.

Switch from requester fixture to recipient fixture and assert the account ID changes while `delivery.requesterId`, `recipientId`, and `carrierId` remain unchanged.

- [ ] **Step 2: Write failing ribbon accessibility and reduced-motion tests**

Assert the ribbon exposes one merged semantics label containing the three roles, current stage, and next actor; it must not rely on color alone. With `disableAnimations=true`, advance the controller and assert no long transition animation is scheduled.

- [ ] **Step 3: Run tests to verify RED**

Run: `flutter test test/features/shell/prototype_shell_test.dart test/widgets/handoff_ribbon_test.dart`

Expected: FAIL because shell and widgets do not exist.

- [ ] **Step 4: Implement the shell and “이어지는 보자기” first viewport**

Use standard Material `NavigationBar`/`NavigationRail`. Build the signature as flat overlapping semantic color fields and 1dp seams, not textured art, glass, or custom navigation. The first screen must lead with current state and next CTA, not a full-screen map.

- [ ] **Step 5: Implement the synthetic account switcher**

Use a Material bottom sheet from the top app bar. Label every account as `프로토타입 계정`; switching changes the viewing role only and preserves transaction participants.

- [ ] **Step 6: Run focused and full tests to verify GREEN**

Run:

```bash
flutter test test/features/shell/prototype_shell_test.dart test/widgets/handoff_ribbon_test.dart
flutter test
```

Expected: PASS at compact, expanded, text scale 2.0, and reduced motion.

- [ ] **Step 7: Commit**

```bash
git add lib/app lib/features/shell lib/features/home lib/widgets test/features/shell test/widgets
 git commit -m "feat: add responsive three-party prototype shell"
```

---

### Task 4: Implement request creation and recipient approval

**Files:**
- Create: `lib/features/request/request_form_screen.dart`
- Create: `lib/features/request/recipient_selector.dart`
- Create: `lib/features/recipient/recipient_approval_screen.dart`
- Create: `lib/features/recipient/invitation_status_card.dart`
- Test: `test/features/request/request_recipient_flow_test.dart`
- Test: `test/state/recipient_approval_invalidation_test.dart`

**Interfaces:**
- Consumes: `PrototypeController.submitRequest`, `.approveRecipient`, `.rejectRecipient`, `.editCriticalFields`.
- Produces: the first two stages of the user-visible flow and a reusable invitation status view.

- [ ] **Step 1: Write the failing request-form widget test**

Enter synthetic pickup/destination labels, time window, item type/size, transport preference, and `다른 테스트 회원`. Submit and assert stage `recipientApprovalPending`, carrier recruitment controls absent, and recipient account shows `배송 승인`/`거절`.

- [ ] **Step 2: Write failing approval invalidation tests**

Approve, assert `recruiting`, then change each critical field independently: destination, time window, item type, item size, recipient. Each must return to `recipientApprovalPending`, clear carrier recruitment state, and preserve non-critical notes without invalidating approval.

- [ ] **Step 3: Run tests to verify RED**

Run: `flutter test test/features/request/request_recipient_flow_test.dart test/state/recipient_approval_invalidation_test.dart`

Expected: FAIL because screens and invalidation behavior are missing.

- [ ] **Step 4: Implement the accessible request form and recipient selection**

Use labeled Material fields, date/time controls, chips with text labels, validation summaries, and 48dp controls. `받는 사람: 나` auto-approves; `다른 테스트 회원` creates the pending invitation.

- [ ] **Step 5: Implement recipient approval, rejection, expiry, and retry states**

Show requester, item, exact recipient destination, time window, and responsibility copy. Rejection returns requester CTAs `정보 수정`, `수령인 변경`, `재초대`, `요청 취소`. Add synthetic code statuses: invalid, used, revoked, expired.

- [ ] **Step 6: Run focused and full tests to verify GREEN**

Run:

```bash
flutter test test/features/request/request_recipient_flow_test.dart test/state/recipient_approval_invalidation_test.dart
flutter test
```

Expected: PASS.

- [ ] **Step 7: Commit**

```bash
git add lib/features/request lib/features/recipient test/features/request test/state
 git commit -m "feat: add request and recipient approval flow"
```

---

### Task 5: Implement carrier recruitment, comparison, negotiation, lock, and Mock payment

**Files:**
- Create: `lib/features/matching/carrier_market_screen.dart`
- Create: `lib/features/matching/carrier_offer_card.dart`
- Create: `lib/features/matching/price_offer_sheet.dart`
- Create: `lib/features/payment/payment_screen.dart`
- Create: `lib/services/payment_gateway.dart`
- Create: `lib/services/mock_payment_gateway.dart`
- Modify: `lib/state/prototype_controller.dart`
- Test: `test/state/offer_locking_test.dart`
- Test: `test/features/matching/negotiation_flow_test.dart`
- Test: `test/features/payment/mock_payment_test.dart`

**Interfaces:**
- Produces: `PaymentGateway.pay(PaymentRequest) -> Future<PaymentResult>` and carrier market UI.
- Consumes: offers, authoritative clock, account roles, and `PrototypeController`.

- [ ] **Step 1: Write failing offer concurrency tests**

Assert one active offer per carrier, a new counteroffer expires the previous version, a stale offer ID cannot be accepted, selecting one agreed offer locks exactly one carrier and closes all other supports, and a carrier already locked elsewhere cannot lock this delivery.

- [ ] **Step 2: Write failing UI comparison tests**

Render at least two carrier cards with synthetic rating plus sample count, completed deliveries, completion/cancellation rates, transport, rough distance, ETA, and proposed whole-won amount. Assert default sort by pickup ETA and filters remain reachable at 200% text scale.

- [ ] **Step 3: Write failing Mock payment tests**

Inject success, failure, and `resultUnknown` responses. Assert only success transitions to `matchConfirmed`; failure remains retryable; unknown disables duplicate payment and shows `결제 결과 확인 중`.

- [ ] **Step 4: Run tests to verify RED**

Run:

```bash
flutter test test/state/offer_locking_test.dart test/features/matching/negotiation_flow_test.dart test/features/payment/mock_payment_test.dart
```

Expected: FAIL for missing matching/payment APIs.

- [ ] **Step 5: Implement comparison and structured negotiation**

Separate chat-like schedule notes from structured price data. Show reference price, active offer, final agreed price, prototype fee placeholder, total Mock payment, and expected Mock settlement as distinct labels.

- [ ] **Step 6: Implement atomic lock and Mock payment gateway**

`PaymentRequest` carries delivery ID, lock version, final amount, and idempotency key. The gateway returns deterministic fixture results; repeated keys return the same result. Lock expiry returns to negotiation/recruitment without changing participant IDs.

- [ ] **Step 7: Run focused and full tests to verify GREEN**

Run:

```bash
flutter test test/state/offer_locking_test.dart test/features/matching/negotiation_flow_test.dart test/features/payment/mock_payment_test.dart
flutter test
```

Expected: PASS.

- [ ] **Step 8: Commit**

```bash
git add lib/features/matching lib/features/payment lib/services lib/state test/state test/features/matching test/features/payment
 git commit -m "feat: add carrier negotiation and mock payment"
```

---

### Task 6: Implement pickup, Mock tracking, receipt verification, and settlement

**Files:**
- Create: `lib/features/delivery/pickup_screen.dart`
- Create: `lib/features/delivery/tracking_screen.dart`
- Create: `lib/features/delivery/receipt_screen.dart`
- Create: `lib/features/delivery/settlement_screen.dart`
- Create: `lib/features/delivery/mock_route_map.dart`
- Create: `lib/services/location_feed.dart`
- Create: `lib/services/mock_location_feed.dart`
- Create: `lib/widgets/pin_verification_panel.dart`
- Modify: `lib/state/prototype_controller.dart`
- Test: `test/state/information_disclosure_test.dart`
- Test: `test/features/delivery/fulfillment_flow_test.dart`
- Test: `test/services/mock_location_feed_test.dart`

**Interfaces:**
- Produces: `LocationFeed.watch(deliveryId) -> Stream<PrototypeLocationSample>`, pickup and receipt verification UI, and Mock settlement UI.
- Consumes: confirmed match, transaction snapshot, and role policy.

- [ ] **Step 1: Write failing information-disclosure tests**

For each stage and role, assert the exact visible fields. Carrier gets rough areas before match, exact pickup only after match confirmation, exact destination only after valid pickup PIN; requester/recipient get no raw coordinate before in-transit; all roles lose active precise location on delivered/cancelled/dispute.

- [ ] **Step 2: Write failing PIN and responsibility-transfer tests**

Wrong/expired/used pickup PIN remains in pickup verification and does not reveal destination. Valid pickup PIN transitions to `pickedUp`. Wrong receipt PIN remains in receipt verification and never settles. Valid receipt PIN transitions to `delivered`; explicit Mock settlement transitions to `settlementComplete`.

- [ ] **Step 3: Write failing location interruption tests**

Assert the feed emits deterministic synthetic route samples only while `inTransit`; denied/interrupted/stale signals show last update time and degraded ETA, never mark delivery complete, and allow `needsAttention` escalation.

- [ ] **Step 4: Run tests to verify RED**

Run:

```bash
flutter test test/state/information_disclosure_test.dart test/features/delivery/fulfillment_flow_test.dart test/services/mock_location_feed_test.dart
```

Expected: FAIL because fulfillment services/screens do not exist.

- [ ] **Step 5: Implement pickup and receipt verification**

Use a shared `PinVerificationPanel` with six numeric fields, paste support, clear error text, semantic grouping, and QR-as-fixture alternative. Never use a device camera in this prototype.

- [ ] **Step 6: Implement synthetic tracking and text alternative**

`MockRouteMap` draws only a synthetic route and role markers. Adjacent text must expose current neighborhood label, ETA, last update, and tracking health. Do not request Android location permission.

- [ ] **Step 7: Implement Mock settlement**

Show agreed price, prototype fee placeholder, expected payout, completion status, and explicit `실제 금전 이동 없음` label. Problem/dispute state keeps settlement on hold.

- [ ] **Step 8: Run focused and full tests to verify GREEN**

Run:

```bash
flutter test test/state/information_disclosure_test.dart test/features/delivery/fulfillment_flow_test.dart test/services/mock_location_feed_test.dart
flutter test
```

Expected: PASS.

- [ ] **Step 9: Commit**

```bash
git add lib/features/delivery lib/services lib/widgets lib/state test/state test/features/delivery test/services
 git commit -m "feat: add pickup tracking and receipt flow"
```

---

### Task 7: Add recovery states, integration coverage, Android evidence, and design documentation

**Files:**
- Create: `lib/features/recovery/recovery_panel.dart`
- Create: `lib/domain/failure_scenario.dart`
- Create: `integration_test/prototype_happy_path_test.dart`
- Create: `integration_test/prototype_recovery_test.dart`
- Create: `test/accessibility/prototype_accessibility_test.dart`
- Create: `docs/qa/prototype-verification.md`
- Create: `.impeccable/review/phone-light.png`
- Create: `.impeccable/review/phone-dark-large-text.png`
- Create: `DESIGN.md`
- Create: `.impeccable/design.json`
- Modify: `PROJECT_CONTEXT.md`

**Interfaces:**
- Consumes: all prior features.
- Produces: complete clickable prototype, automated flow evidence, Android debug APK, emulator screenshots, and final token/component registry.

- [ ] **Step 1: Write failing recovery scenario tests**

Cover recipient rejection/expiry, no carriers, offer expiry, lock expiry, payment failure/unknown, carrier cancellation, item mismatch, location interruption, recipient absence/refusal, PIN failure, and dispute. Assert each shows whether the transaction ended, whether recovery is possible, the next CTA, and affected role; no failure auto-completes or auto-settles.

- [ ] **Step 2: Write failing accessibility tests**

At 390×844 and 700×900, light/dark, text scale 2.0, and reduced motion, assert no Flutter overflow or exception, 48dp interactive bounds, semantic labels for status/ribbon/PIN/map alternative, focus traversal to the primary CTA, and no color-only status.

- [ ] **Step 3: Write the failing end-to-end integration tests**

`prototype_happy_path_test.dart` drives account switching and the exact approved sequence through settlement. `prototype_recovery_test.dart` drives recipient rejection, payment failure, location interruption, and receipt PIN failure, asserting the visible recovery CTA.

- [ ] **Step 4: Run focused tests to verify RED**

Run:

```bash
flutter test test/accessibility/prototype_accessibility_test.dart
flutter test integration_test/prototype_happy_path_test.dart integration_test/prototype_recovery_test.dart
```

Expected: FAIL for missing recovery UI and unconnected end-to-end transitions.

- [ ] **Step 5: Implement recovery UI and complete route wiring**

Use Material banners/cards/snackbars for recoverable states and dialogs only for irreversible cancel/reject actions. Copy must name the consequence, for example `모집 취소`, `지원 철회`, `배송 문제 신고`.

- [ ] **Step 6: Run static, unit/widget, and integration verification**

Run:

```bash
source /mnt/hermes/toolchains/android-env.sh
flutter analyze
flutter test
flutter test integration_test
flutter build apk --debug
```

Expected: analyzer clean, all tests pass, and `build/app/outputs/flutter-apk/app-debug.apk` exists.

- [ ] **Step 7: Exercise the built APK on an Android emulator**

Start a bounded phone AVD, install the exact debug APK, query `adb shell pm path kr.co.gagigo.gagigo`, pull the installed `base.apk`, and verify byte identity with the candidate where packaging permits. Drive the happy path and four recovery scenarios, capture fresh UI hierarchy, system Back, IME-open request form, dark theme, and font scale 1.3.

Save:

- `.impeccable/review/phone-light.png`
- `.impeccable/review/phone-dark-large-text.png`
- `docs/qa/prototype-verification.md` with device/API/ABI, install command, package path, APK hashes, tested flows, and limitations.

- [ ] **Step 8: Run final fresh-context design/code review**

Provide the request, `PRODUCT.md`, the surface brief, Android reference, artifact path, emulator screenshots, test logs, and QA report to fresh reviewers. Apply one bounded batch of material fixes, then rerun `flutter analyze`, `flutter test`, debug APK build/install, and affected emulator checks.

- [ ] **Step 9: Document the implemented system**

Write `DESIGN.md` and `.impeccable/design.json` from the finished UI, recording semantic color roles, type scale, spacing, radii, handoff-ribbon grammar, state patterns, responsive navigation, loading/empty/error/disabled states, reduced motion, and accessibility behavior. Update `PROJECT_CONTEXT.md` with implementation state and unresolved production gates.

- [ ] **Step 10: Commit**

```bash
git add lib test integration_test docs/qa .impeccable/review DESIGN.md .impeccable/design.json PROJECT_CONTEXT.md
 git commit -m "feat: complete GAGIGO Flutter prototype"
```

---

## Self-Review Record

- **Spec coverage:** Every confirmed stage, role, privacy gate, Mock boundary, recovery scenario, temporary constant, and accessibility target has an owning task. Production policies remain explicitly excluded.
- **Step scan:** Generated scaffold is isolated as the sole TDD exception. Every behavior task starts with a named failing test, expected failure, minimal API, full regression, and commit.
- **Type consistency:** Later tasks consume only the APIs established in Tasks 1–2; service boundaries use `PaymentGateway` and `LocationFeed`; all state changes go through `PrototypeController`.
- **Review Focus:** Critical-field invalidation is in Task 4; stale offers/locks and payment interruption in Task 5; role/privacy and location boundaries in Tasks 3 and 6; accessibility and full recovery in Task 7.
- **Proportion:** The plan specifies interfaces, behavior and verification without embedding production bodies. The largest task is fulfillment because pickup, location, receipt and settlement share one responsibility-transfer boundary.
