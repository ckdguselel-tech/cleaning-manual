# 청소 매뉴얼 — 전용 주소 (GitHub Pages)

아파트 청소 매뉴얼 웹앱(Google Apps Script)을 **Google Apps Script 상단 배너 없이** 열기 위한 얇은 래퍼 페이지입니다.

- **전용 주소: <https://ckdguselel-tech.github.io/cleaning-manual/>**
- 앱 본체(Apps Script 웹 앱): <https://script.google.com/macros/s/AKfycbysxQzJJOBhRsFVmIxKSh2y6nEF5xSJK3qCLsswnr7hedAYVND6fRygKLDeQHQ-pT1PRg/exec>

## 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면을 꽉 채우는 `100vw × 100dvh` iframe으로 앱 `/exec` 주소를 불러옵니다. 배경 `#0E1013`, `border:0`, `allow="camera; clipboard-read; clipboard-write"`. |
| `robots.txt` | 검색엔진 수집만 막습니다(주소를 아는 사람은 그대로 열 수 있음). |

- 앱 코드는 이 저장소에 없습니다. 화면·데이터는 모두 Apps Script 쪽(`Code.gs` + `index.html`)에서 서빙되고, 시트 데이터는 Apps Script가 읽습니다.
- 그래서 앱을 고칠 때는 Apps Script 프로젝트만 새 버전으로 배포하면 되고, **이 주소는 그대로**입니다.
- Apps Script `doGet()`은 `HtmlService.XFrameOptionsMode.ALLOWALL`로 iframe 삽입을 허용합니다. 같은 페이지를 최상위로 열면 구글 배너가 뜨지만, 다른 사이트의 iframe 안에서는 배너가 표시되지 않습니다.
- **기기에 저장되는 자료는 주소별로 따로입니다.** 크롬이 제3자 iframe 저장소를 top-level 사이트 기준으로 나누기 때문에, 앱의 현장·검수 체크·화면 설정(`localStorage cleanManual.*`)은 이 주소와 `script.google.com/.../exec` 주소에서 서로 보이지 않습니다(2026-11-29 실측).

## 배포 방식 (중요)

GitHub Pages는 이 저장소의 **`gh-pages` 브랜치 `/`(루트)** 를 배포 소스로 씁니다
(`main`이 아니라 `gh-pages`). 내용은 `main`과 같게 유지합니다.

래퍼를 고칠 때:

```bash
git add -A && git commit -m "..." 
git push origin main
git push origin main:gh-pages    # ← 이 푸시가 실제 사이트를 갱신합니다
```

## 만든 경위

2026-11-29, Apps Script 웹 앱 위에 뜨는 안내 배너("이 애플리케이션은 Google Apps Script 사용자가 만들었습니다")를 없애고 깔끔한 주소로 쓰기 위해 만들었습니다.

## 최신 앱 버전

- **v4.6 (2026-11-30)** — 브랜드·성분 필터, 희석 계산기 약품, 혼합 확인 약품 A/B를 누를 때 뜨던 안드로이드 기본(흰색) 목록창을 앱 테마에 맞는 선택창으로 바꿨습니다. 모바일은 아래에서 올라오는 바텀시트, PC는 가운데 패널이고, 항목이 8개 이상이면 검색칸이 붙습니다. 지금 값은 골드 배경 + 체크로 강조하고, 약품 A/B는 성분 계열 머리글(염소계·산성·알칼리성…)로 묶습니다. Esc·↑↓·Enter·Tab 조작, 다크·라이트 테마 모두 대응. `Code.gs`·시트 무변경.
- **v4.5 (2026-11-30)** — 현장 보고서에 「확인 · 특이사항」 입력 패널과 화면·인쇄 공용 「확인 사항」 카드(작업 시간·작업자/고객 서명·확인일·입회자·특이사항), 작업 시작/완료 시각 보정과 소요 시간 자동 계산, 홈 진행 카드·현장 목록·완료 이력·보고서의 시작/완료/소요 표시, 도구 교체 주기 강조. 앱 `index.html`만 교체되어 `Code.gs`·시트 구조는 그대로입니다.
- **v4.4 (2026-11-30)** — 약품·도구 재고(보유 수량) 연동: 목록·추천 카드·상세에 초록(보유중)/빨강(없음·부족)/회색(미확인) 배지와 보관 위치 표시, 검색 화면 재고 필터 칩(전체·보유중·부족/없음·미확인), PC 사이드바·홈·설정의 `📦 재고 관리` 화면(약품·도구 전체 요약 + 검색 + 관리자 PIN 잠금 해제 시 −1/+1·0개(없음)·직접 입력 저장 → Google 시트 즉시 반영). 약품 마스터에 `R열 보유 수량`(조건부 서식 포함)이 추가되었습니다.
- 앱 코드는 Apps Script 쪽(`Code.gs` + `index.html`)에서 서빙되므로, 이 저장소는 그대로이고 **전용 주소가 새 버전을 바로 보여 줍니다**.
