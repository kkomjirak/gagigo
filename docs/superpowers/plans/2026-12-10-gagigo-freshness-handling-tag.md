# GAGIGO 신선도 유지 취급 태그 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 요청 작성 3/4에 기본 해제된 `신선도 유지` 취급 태그를 추가하고 최종 검토와 캐리어 요청에 한글로 전달한다.

**Architecture:** 기존 `handlingTags` 배열과 generic checkbox patch 흐름을 확장한다. 공용 한글 라벨 매핑을 두고 요청 폼, 최종 검토, 캐리어 공개 요청이 같은 라벨을 사용한다. schema v1의 기존 배열은 그대로 유효하며 새 key만 허용 범위에 추가한다.

**Tech Stack:** HTML, CSS, Vanilla JavaScript ES modules, Node test runner, Playwright Chromium

**Spec:** `docs/superpowers/specs/2026-12-10-gagigo-freshness-handling-tag-design.md`

## Global Constraints

- `신선도 유지`는 선택 사항이며 초기 fixture에서 선택 해제 상태다.
- 내부 key는 정확히 `freshness`다.
- 온도 세분화, 식품 카테고리, 가격·보장·배상 정책은 추가하지 않는다.
- 기존 localStorage schemaVersion과 저장 원본을 파괴하지 않는다.
- 사용자에게 보이는 취급 조건은 한글 라벨을 사용한다.
- v0.2 원본, PRODUCT.md, PROJECT_CONTEXT.md, MEMORY.md는 변경하지 않는다.

## Review Focus

- 기존 `handlingTags` 배열에 `freshness`가 없어도 저장·복원·제출이 계속 동작해야 한다.
- `freshness`가 있으면 schema 검증과 reload 후 체크 상태가 유지돼야 한다.
- 기본 fixture와 전체 데모 재시작 후에는 체크가 해제돼야 한다.
- 최종 검토와 캐리어 공개 요청에서 내부 key `freshness`가 노출되지 않아야 한다.
- 선택·해제 후 키보드 focus와 320px reflow가 깨지지 않아야 한다.

---

### Task 1: 신선도 태그 계약을 테스트로 고정

**Files:**
- Create: `docs/prototype/tests/freshness-handling.test.mjs`
- Create: `tools/prototype-qa/tests/freshness-handling.spec.mjs`
- Modify: `tools/prototype-qa/playwright.config.mjs` only if the existing glob does not auto-discover the new spec

**Interfaces:**
- Consumes: `createFixture(name)`, `validateState(state)`, existing request form routes and checkbox patch flow
- Produces: RED evidence for `freshness` schema, default-unchecked UI, persistence, Korean review/carrier labels

- [ ] **Step 1: Write the failing Node test**

Add tests asserting:
- `createFixture().order.request.handlingTags` does not include `freshness`.
- A cloned fixture with `freshness` appended passes `validateState`.
- Existing fixture without `freshness` still passes `validateState`.

- [ ] **Step 2: Run Node test and verify RED**

Run: `node --test docs/prototype/tests/freshness-handling.test.mjs`
Expected: FAIL because schema rejects `freshness`.

- [ ] **Step 3: Write the failing Playwright test**

Assert the 3/4 screen exposes an unchecked checkbox named `신선도 유지`; checking it survives reload, appears under `취급 조건` in final review, and appears in the carrier public request as Korean text while visible body text does not expose `freshness`.

- [ ] **Step 4: Run Playwright test and verify RED**

Run: `npm exec --prefix tools/prototype-qa -- playwright test tools/prototype-qa/tests/freshness-handling.spec.mjs --config tools/prototype-qa/playwright.config.mjs`
Expected: FAIL because the checkbox and localized summaries do not exist.

### Task 2: 최소 구현과 한글 표시

**Files:**
- Modify: `docs/prototype/js/format.js`
- Modify: `docs/prototype/js/components/request-form.js`
- Modify: `docs/prototype/js/schema.js`
- Modify: `docs/prototype/js/screens/request.js`
- Modify: `docs/prototype/js/components/offer-market.js`
- Modify: `docs/prototype/DESIGN.md`

**Interfaces:**
- Produces: `handlingLabels` mapping with `fragile`, `upright`, `dry`, `freshness`; schema-accepted `freshness`; Korean review/carrier rendering

- [ ] **Step 1: Add the shared label mapping**

Export `handlingLabels` from `format.js` with exact values:
- `fragile: '파손 주의'`
- `upright: '세워서 운반'`
- `dry: '습기 주의'`
- `freshness: '신선도 유지'`

- [ ] **Step 2: Add the unchecked checkbox option**

Generate step 3 handling checkboxes from `handlingLabels`; the fixture remains unchanged so `freshness` is initially unchecked.

- [ ] **Step 3: Extend schema without migration**

Allow `freshness` in `handlingTags` and change the array maximum from 3 to 4. Do not change `schemaVersion` or mutate existing persisted values.

- [ ] **Step 4: Localize review and carrier output**

Add `취급 조건` to final review and map all handling keys through `handlingLabels`. Update carrier public request to use the same mapping and `일반` when empty.

- [ ] **Step 5: Document the component contract**

Update `docs/prototype/DESIGN.md` with the optional default-unchecked freshness tag and shared Korean label rule.

- [ ] **Step 6: Verify focused GREEN**

Run both focused Node and Playwright commands from Task 1.
Expected: PASS.

### Task 3: 전체 회귀·렌더·공개 배포 검증

**Files:**
- Verify only; do not change unrelated product or wireframe files

**Interfaces:**
- Consumes: completed Task 2 source
- Produces: full local evidence, reviewed commit, Pages deployment and public verification

- [ ] **Step 1: Run full local gates**

Run:
- `node --test docs/prototype/tests/*.test.mjs`
- `node tools/prototype-qa/static-check.mjs`
- `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs`
- `find docs/prototype/js -name '*.js' -print0 | xargs -0 -n1 node --check`
- `git diff --check`

Expected: all tests pass, static findings 0, every runtime module passes syntax check.

- [ ] **Step 2: Inspect rendered UI**

Verify step 3 and final review at 320/375/430/1280px and 200% zoom. Confirm focus-visible, 44px target, no horizontal overflow, default unchecked, selected persistence and Korean labels.

- [ ] **Step 3: Run final design detector**

Run `/home/kkomjirak/.hermes/skills/impeccable/scripts/impeccable detect --json` on the changed UI files and resolve introduced findings.

- [ ] **Step 4: Obtain independent review**

A fresh reviewer checks the diff, RED/GREEN evidence, storage compatibility, rendered screenshots, and exact verification outputs before publication.

- [ ] **Step 5: Commit and deploy only the approved source**

Commit the design/spec/plan, runtime and tests; push `main` without force; wait for exact-SHA GitHub Pages success.

- [ ] **Step 6: Verify public behavior**

Cache-bust `https://kkomjirak.github.io/gagigo/prototype/#/home`, repeat the freshness flow and verify public source hashes, console errors 0, page errors 0, failed requests 0, and existing v0.2 URL availability.

## Self-Review

- Spec coverage: optional tag, default unchecked, Korean summaries, storage compatibility and explicit non-goals are covered.
- Step scan: each step has one checkable action; no production body is prescribed beyond exact labels and key.
- Type consistency: `freshness` and `handlingLabels` names are consistent across tasks.
- Review focus: each listed risk is exercised by Node or Playwright tests and rendered review.
- Proportion: one small feature, one focused TDD task, one implementation task, one release gate.
