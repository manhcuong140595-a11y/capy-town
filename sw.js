// Service worker của Capy Town: cho app mở được cả khi mất mạng.
// Đổi CACHE khi muốn ép mọi máy xoá bản lưu cũ.
const CACHE = 'capy-town-v1';
const CORE = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))));
  self.clients.claim();
});

const keep = (req, res) => {
  if (res.ok) {
    const copy = res.clone();
    caches.open(CACHE).then((c) => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    // File của app: có mạng thì lấy bản mới nhất, mất mạng thì dùng bản đã lưu
    e.respondWith(fetch(req).then((res) => keep(req, res)).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html'))));
  } else if (url.hostname === 'cdn.jsdelivr.net') {
    // Thư viện Three.js: đường dẫn đã ghim phiên bản nên tải một lần rồi dùng lại
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => keep(req, res))));
  }
});
