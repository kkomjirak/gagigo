# 가지고 · GAGIGO

개인의 물품 배송 수요와 다른 사람의 기존 이동 경로를 연결하는 **요청자–캐리어 1:1 경로 동행 배송** 프로젝트입니다.

## 현재 상태와 기준

현재 공개하는 v0.2는 **수정 예정인 초기 모바일 와이어프레임 초안**입니다. 제품 정책이나 최종 앱 디자인이 승인된 상태가 아니며, 실제로 배송을 접수하거나 결제하는 서비스가 아닙니다.

- 요청자가 배송을 등록하면 캐리어가 자신의 이동수단·금액·픽업/배송 ETA를 제안합니다.
- 요청자는 제안을 승인·보류·거절합니다. 흥정이나 역제안은 현재 흐름에 포함하지 않습니다.
- 승인 후 거래를 잠그고 에스크로 결제가 성공해야 매칭이 확정됩니다.
- 픽업 증빙 → 배송 → 완료 증빙 → 요청자 완료 확인 후 정산으로 이어집니다.
- 수령인은 연락 대상이며, 독립된 거래 참여자나 사전 승인 주체가 아닙니다.
- 화면의 이름·주소·물품·위치·금액·결제 상태는 검토용 합성 데이터입니다. 결제·인증·위치 등의 실제 외부 연동은 없습니다.

현재 설명은 [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md), 작업 참고사항은 [MEMORY.md](MEMORY.md)를 확인하세요.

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

과거의 **3자 거래 모델, 수령인 승인, 가격 흥정·역제안**을 기술한 `PRODUCT.md`, `docs/product/`의 v0.3–v0.5 기획 문서, 프로토타입 기획 초안 v0.1, 개발 전 고려사항, Notion·PDF·DOCX 내보내기, `docs/superpowers/plans/`와 와이어프레임 v0.1은 역사 자료로 보존합니다. 이 자료들은 현재 1:1 모델의 구현 기준이 아닙니다. 버전 번호는 문서 종류별 번호이므로 서로 다른 문서의 숫자만으로 최신 기준을 판단하지 않습니다.

## 로컬 확인과 배포

이 저장소에는 아직 Flutter 앱이나 Node 프로젝트가 없습니다. 따라서 앱 빌드·lint·typecheck 명령은 제공하지 않습니다. 저장소 루트에서 `python3 -m http.server 8000 --directory docs` 실행 후 http://localhost:8000/ 에서 정적 미리보기를 확인할 수 있습니다.

GitHub Pages는 `main` 브랜치의 `/docs`를 게시합니다. `docs/index.html`이 v0.2 HTML 및 보드별 링크를 제공하며, `.nojekyll`로 원본 정적 파일을 그대로 제공합니다. v0.1·v0.2 와이어프레임 원본은 이번 공개 배포 과정에서 변경하지 않습니다.

공개 대상은 검토한 제품 문서·와이어프레임·문서 생성 스크립트와 프로젝트 설명 파일입니다. 로컬 디자인 도구 상태(`.impeccable/`), 캐시·임시 파일, 인증정보·키·환경설정 후보는 `.gitignore`로 제외합니다. 문서 생성 스크립트를 실행하려면 별도 Python 의존성(예: `python-docx`)과 한글 서체 등이 필요할 수 있으며, 현재 서비스 앱 빌드와는 무관합니다.
