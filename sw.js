// 오프라인 실행과 버전 업데이트용 서비스 워커.
// 새 버전을 낼 때는 아래 VERSION과 NOTES만 바꾸면 된다. 설치된 앱에 '업데이트' 버튼이 뜬다.
const VERSION = "2.0.0";
const NOTES = "모든 레슨에 쉬운 풀이 추가, 업데이트 버튼 추가";
const CACHE = "pai-app-" + VERSION, EXT = "pai-ext";
const CORE = ["./", "./index.html", "./data.js", "./easy.js", "./three.min.js", "./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/maskable-512.png", "./icons/apple-touch-icon.png"];

// 새 파일을 모두 받아 둔 뒤 기다린다. 사용자가 업데이트를 누르면 한꺼번에 바뀐다.
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE.map(u => new Request(u, { cache: "reload" })))));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== EXT && k.startsWith("pai-")).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("message", e => {
  if (e.data === "INFO") e.ports[0]?.postMessage({ version: VERSION, notes: NOTES });
  else if (e.data === "UPDATE") self.skipWaiting();
});
self.addEventListener("fetch", e => {
  const req = e.request; if (req.method !== "GET" || !req.url.startsWith("http")) return;
  if (new URL(req.url).origin === location.origin) {
    // 앱 파일: 지금 버전의 캐시 우선. 버전이 섞이지 않는다.
    e.respondWith(caches.open(CACHE).then(c => c.match(req, { ignoreSearch: true })).then(r => r || fetch(req)));
  } else {
    // 글꼴 등 외부 파일: 캐시 우선
    e.respondWith(caches.open(EXT).then(c => c.match(req).then(r => r || fetch(req).then(res => { if (res.ok || res.type === "opaque") c.put(req, res.clone()); return res; }))));
  }
});
