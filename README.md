# 청소 매뉴얼 — 전용 주소 (GitHub Pages)

아파트 청소 매뉴얼 웹앱(Google Apps Script)을 **Google Apps Script 상단 배너 없이** 열기 위한 얇은 래퍼 페이지입니다.

- 전용 주소: <https://ckdguselel-tech.github.io/cleaning-manual/>
- 앱 본체(Apps Script 웹 앱): <https://script.google.com/macros/s/AKfycbysxQzJJOBhRsFVmIxKSh2y6nEF5xSJK3qCLsswnr7hedAYVND6fRygKLDeQHQ-pT1PRg/exec>

## 구성

| 파일 | 역할 |
| --- | --- |
| `index.html` | 화면을 꽉 채우는 `100vw × 100dvh` iframe으로 앱 `/exec` 주소를 불러옵니다. 배경 `#0E1013`, `border:0`, `allow="camera; clipboard-read; clipboard-write"`. |

- 앱 코드는 이 저장소에 없습니다. 화면·데이터는 모두 Apps Script 쪽(`Code.gs` + `index.html`)에서 서빙되고, 시트 데이터는 Apps Script가 읽습니다.
- 그래서 앱을 고칠 때는 Apps Script 프로젝트만 새 버전으로 배포하면 되고, **이 주소는 그대로**입니다.
- Apps Script `doGet()`은 `HtmlService.XFrameOptionsMode.ALLOWALL`로 iframe 삽입을 허용합니다.
