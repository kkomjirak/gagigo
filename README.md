# 가지고 · GAGIGO

개인의 물품 배송 수요와 다른 사람의 기존 이동 경로를 연결하는 **요청자–캐리어 1:1 경로 동행 배송** 프로젝트입니다.

## 현재 상태와 기준

최신 기준은 [PRODUCT.md](PRODUCT.md)입니다. 현재 로컬 구현은 `docs/prototype/`의 모바일 우선 단일 화면 인터랙티브 정적 웹 앱입니다. 원본 v0.2는 3개 보드·22개 화면의 수정 예정 초기 와이어프레임으로 보존합니다. 둘 다 실제 배송·결제를 접수하는 서비스나 출시 정책 확정물이 아닙니다.

- 설계: `docs/superpowers/specs/2026-12-09-gagigo-interactive-html-prototype-design.md`
- 구현 계약·P7/P8 게이트: `docs/superpowers/plans/2026-12-09-gagigo-interactive-html-prototype-implementation.md`
- 구현 후 확정된 토큰·컴포넌트·접근성 기록의 단일 경로: `docs/prototype/DESIGN.md`
- 현황은 [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), 구현 규칙은 [MEMORY.md](MEMORY.md)를 참고하며 PRODUCT보다 우선하지 않습니다.

- 요청자가 배송을 등록하면 캐리어가 자신의 이동수단·금액·픽업/배송 ETA를 제안합니다.
- 요청자는 제안을 승인·보류·거절합니다. 흥정이나 역제안은 현재 흐름에 포함하지 않습니다.
- 승인 후 거래를 잠그고 Mock 에스크로 결제가 성공해야 매칭이 확정됩니다.
- 픽업 증빙 → 배송 → 완료 증빙 → 요청자 완료 확인 후 Mock 정산으로 이어집니다.
- 수령인은 연락 대상이며, 독립된 거래 참여자나 사전 승인 주체가 아닙니다.
- 화면의 이름·주소·물품·위치·금액·결제 상태는 검토용 합성 데이터입니다. 결제·인증·위치 등의 실제 외부 연동은 없습니다.

합성 계정으로 요청자·캐리어 A/B 보기를 직접 전환합니다. 실인증·캐리어 등록·실채팅 구현은 없으며 데모 연락 UX와 합성 위치·사진만 사용합니다. 역할 전환·정보 숨김은 실제 인증이나 보안 접근 제어가 아닙니다. 출시 사용자의 등록·본인인증 및 등록 후 캐리어 영역 노출이라는 기존 출시 전제와 실제 연락 정책은 이 데모의 구현 여부와 별개이며 여기서 변경·확정하지 않습니다.

## 공개 미리보기 URL

- Pages 시작 페이지: https://kkomjirak.github.io/gagigo/
- 실제 v0.2 HTML: https://kkomjirak.github.io/gagigo/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html
- 보드 A · 요청 등록: https://kkomjirak.github.io/gagigo/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html?board=A
- 보드 B · 모집·제안·에스크로: https://kkomjirak.github.io/gagigo/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html?board=B
- 보드 C · 픽업·배송·완료: https://kkomjirak.github.io/gagigo/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html?board=C

HTML은 3개 보드, 총 22개 화면을 보여 주는 정적 검토 자료입니다. JavaScript가 필요하며, 화면의 버튼은 실제 서비스 기능을 수행하지 않습니다. 원본 보드는 고정 폭이므로 작은 화면에서는 가로 스크롤이 필요합니다.

## 파일 안내

- [v0.2 HTML](docs/product/wireframes/GAGIGO_mobile_wireframes_v0.2.html)
- [v0.2 설계 메모·22개 화면 맵](docs/product/wireframes/GAGIGO_mobile_wireframes_v0.2_notes.md)
- PNG: [A 요청 등록](docs/product/wireframes/GAGIGO_wireframe_v0.2_A_request.png), [B 제안·결제](docs/product/wireframes/GAGIGO_wireframe_v0.2_B_offer_escrow.png), [C 배송·완료](docs/product/wireframes/GAGIGO_wireframe_v0.2_C_delivery.png)

## 역사 자료 — 현재 기준 아님

과거의 **3자 거래 모델, 수령인 승인, 가격 흥정·역제안**을 기술한 아래 자료는 보존하지만 현재 1:1 모델의 구현 기준이 아닙니다. 버전 번호는 문서 종류별 번호입니다. PRODUCT와 위 인터랙티브 설계·구현 계획은 현재 기준이며 역사 자료가 아닙니다.

- Flutter 계획: `docs/superpowers/plans/2026-12-08-gagigo-flutter-prototype.md` (계획 폴더 전체가 아니라 이 과거 계획만 해당)
- UX 기획: `docs/product/가지고_서비스_UX_기획_정리본_v0.3.md`, `docs/product/가지고_서비스_UX_기획_정리본_v0.4.md`, `docs/product/가지고_서비스_UX_기획_정리본_v0.5.md`
- 과거 초안: `docs/product/가지고_프로토타입_기획_초안_v0.1.md`, `docs/product/가지고_프로토타입_개발전_필수_고려사항_v0.1.md`
- 내보내기: `docs/product/notion/`, `docs/product/pdf/`, `docs/product/가지고_서비스_UX_기획_정리본_v0.3.docx`
- 와이어프레임 v0.1: `docs/product/wireframes/GAGIGO_mobile_wireframes_v0.1.html` 및 동버전 PNG

## 로컬 확인과 배포

HTML + CSS + JavaScript ES modules의 무빌드 앱입니다. 저장소 루트에서 `python3 -m http.server 8000 --bind 127.0.0.1 --directory docs` 실행 후 http://127.0.0.1:8000/ 의 새 링크를 누르거나 http://127.0.0.1:8000/prototype/#/home 으로 접속합니다. ES modules 때문에 `file://` 직접 열기는 지원하지 않습니다. 브라우저 런타임 패키지 의존성·서버 API는 없습니다.

개발 검증은 `node --test docs/prototype/tests/*.test.mjs`, `node tools/prototype-qa/static-check.mjs`, `npm exec --prefix tools/prototype-qa -- playwright test --config tools/prototype-qa/playwright.config.mjs`를 사용합니다. 브라우저 QA에만 `tools/prototype-qa/`의 고정 버전 Playwright devDependency가 필요합니다(`npm ci --prefix tools/prototype-qa`, `npm exec --prefix tools/prototype-qa -- playwright install chromium`). 앱 build·TS typecheck는 N/A이며 별도 앱 lint runner도 없습니다. runtime JS는 `node --check`로 검사합니다.

GitHub Pages 설정은 `main` 브랜치의 `/docs`입니다. 로컬 `docs/index.html`은 새 프로토타입 링크와 기존 v0.2 HTML·보드 링크를 함께 제공합니다. `.nojekyll`과 모든 원본 HTML·PNG·notes는 보존합니다. 이번 P7은 로컬 문서·진입점 정렬이며 커밋·push·Pages 배포가 아닙니다. 새 앱의 원격 게시를 주장하지 않으며 reviewer의 최종 exact-source 승인과 별도 P8 배포 지시가 필요합니다.

공개 대상은 검토한 제품 문서·와이어프레임·문서 생성 스크립트와 프로젝트 설명 파일입니다. 로컬 디자인 도구 상태(`.impeccable/`), 캐시·임시 파일, 인증정보·키·환경설정 후보는 `.gitignore`로 제외합니다. 문서 생성 스크립트를 실행하려면 별도 Python 의존성(예: `python-docx`)과 한글 서체 등이 필요할 수 있으며, 현재 서비스 앱 빌드와는 무관합니다.
