// 홈 화면에 추가했을 때 빠르게 열리고, 인터넷이 끊겨도 마지막 화면이 보이게 하는 스크립트.
// 사이트 파일을 바꿔서 올렸는데 예전 화면이 계속 보이면 아래 VERSION 숫자를 하나 올려 주세요.
const VERSION = 'fan-page-v1';
const FILES = ['./', 'index.html', 'scene.webp', 'wall.webp', 'fonts/Galmuri14.woff2', 'fonts/Galmuri11.woff2', 'icons/icon-192.png', 'manifest.webmanifest'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    // 파일 하나가 없어도 나머지는 저장되게 하나씩 담는다
    await Promise.all(FILES.map(f => cache.add(f).catch(() => {})));
    self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) if (key !== VERSION) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  // 구글 시트, 갤러리 서버, 유튜브 썸네일 같은 다른 사이트 요청은 건드리지 않는다
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;

  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('.html');
  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    if (isPage) {
      // 페이지는 항상 새것을 먼저 받아 온다. 인터넷이 안 될 때만 저장해 둔 것을 쓴다
      try {
        const fresh = await fetch(req, { cache: 'no-cache' });
        if (fresh.ok) cache.put(req, fresh.clone());
        return fresh;
      } catch (e) {
        return (await cache.match(req)) || (await cache.match('index.html')) || Response.error();
      }
    }
    // 그림·폰트는 저장해 둔 것을 바로 쓰고, 뒤에서 새것으로 바꿔 둔다
    const cached = await cache.match(req);
    const refresh = fetch(req).then(res => { if (res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
    return cached || (await refresh) || Response.error();
  })());
});
