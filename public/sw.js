const CACHE_NAME = 'kbo-brief-pwa-v3';
const STATIC_ASSETS = [
  '/icons/icon-192.png?v=2',
  '/icons/icon-512.png?v=2',
  '/icons/apple-touch-icon.png?v=2',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(STATIC_ASSETS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Next.js JS/CSS 청크 및 HMR 요청은 절대 가로채지 않는다 (버전 불일치 무한 새로고침 방지)
  if (url.pathname.startsWith('/_next/')) return;

  // 앱 아이콘·구단 엠블럼 이미지만 캐시 우선 + 백그라운드 갱신
  const isImageAsset =
    url.pathname.startsWith('/icons/') || url.pathname.startsWith('/teams/');

  if (isImageAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetched = fetch(req)
          .then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
            }
            return res;
          })
          .catch(() => cached);
        return cached || fetched;
      }),
    );
    return;
  }

  // 페이지 탐색만 Network-First + 오프라인 폴백 (API·기타 요청은 브라우저 기본 처리)
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() => caches.match(req)),
    );
  }
});
