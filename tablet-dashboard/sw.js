/* 갤럭시탭 전용 대시보드 — 홈 화면 앱(전체 화면) 설치용 최소 서비스 워커.
   캐시는 두지 않고 요청을 그대로 네트워크로 넘긴다(항상 최신 화면 유지).
   SW_VERSION 2 (2026-12-19): 화면(HTML) 내비게이션 요청은 HTTP 캐시(max-age=600)까지 건너뛰고
   항상 네트워크에서 새로 받아 새 배포를 바로 반영한다. */
self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request.url, { cache: "no-store" }).catch(function () {
        return fetch(event.request);
      })
    );
    return;
  }
  event.respondWith(fetch(event.request));
});
