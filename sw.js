/* 서비스 워커 — 앱 전체를 미리 저장해 오프라인에서도 화면이 열립니다.
 * 경로는 모두 상대 경로라 GitHub Pages 하위 경로(/저장소이름/)에서도 동작합니다.
 * 새 버전을 올리면 install에서 바로 skipWaiting → 열려 있는 화면은 다음 실행 때 자동으로 새 버전이 됩니다.
 */
var CACHE = 'shanghai-trip-v8';
var ASSETS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './config.js',
  './data.js',
  './menu-data.js',
  './nav.js',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/leaflet.css',
  './vendor/leaflet/images/marker-icon.png',
  './vendor/leaflet/images/layers.png',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return cache.addAll(ASSETS);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;

  var url;
  try { url = new URL(req.url); } catch (e) { return; }

  // 지도 프로그램(Leaflet)은 한 번 받으면 저장해 두고 오프라인에서도 써요.
  if (/^(cdn\.jsdelivr\.net|unpkg\.com)$/.test(url.hostname) && /leaflet/.test(url.pathname)) {
    event.respondWith(caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        if (res && (res.ok || res.type === 'opaque')) { var c = res.clone(); caches.open(CACHE).then(function (cc) { cc.put(req, c); }); }
        return res;
      });
    }));
    return;
  }
  // 경로 계산(OSRM)·지도 그림·검색 같은 외부 요청은 캐시하지 않고 그대로 보냅니다.
  if (url.origin !== self.location.origin) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () {
        return caches.match('./index.html').then(function (r) { return r || caches.match('./'); });
      })
    );
    return;
  }

  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        // 뒤에서 조용히 최신 파일로 갱신
        fetch(req).then(function (res) {
          if (res && res.ok) caches.open(CACHE).then(function (c) { c.put(req, res.clone()); });
        }).catch(function () { });
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && res.ok && res.type === 'basic') {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      });
    })
  );
});
