/* 갤럭시탭 전용 대시보드 — 홈 화면 앱(전체 화면) 설치용 최소 서비스 워커.
   캐시는 두지 않고 요청을 그대로 네트워크로 넘긴다(항상 최신 화면 유지). */
self.addEventListener("install", function () {
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(fetch(event.request));
});
