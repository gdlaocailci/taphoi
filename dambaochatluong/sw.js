/**
 * Service worker tối thiểu để trang cài được như ứng dụng (PWA).
 * - Chỉ xử lý tệp tĩnh CÙNG địa chỉ trang (github.io). Không đụng tới máy chủ Apps Script,
 *   đăng nhập Google hay bất kỳ địa chỉ nào khác → không ảnh hưởng dữ liệu và đăng nhập.
 * - Luôn lấy bản mới từ mạng trước (bản cập nhật hiện ngay); chỉ khi mất mạng mới dùng bản đã lưu.
 */
const KHO = 'kiemdinh-tinh-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== KHO) await caches.delete(k);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.origin !== self.location.origin) return;            // Apps Script, Google: để trình duyệt tự xử lý
  if (!u.pathname.startsWith(new URL(self.registration.scope).pathname)) return;
  e.respondWith((async () => {
    try {
      const tl = await fetch(r, { cache: 'no-cache' });     // hỏi lại máy chủ, tệp không đổi thì rất nhanh
      if (tl.ok && tl.type === 'basic') {
        const ban = tl.clone();
        caches.open(KHO).then(c => c.put(r, ban)).catch(() => { });
      }
      return tl;
    } catch (loi) {
      const cu = await caches.match(r, { ignoreSearch: r.mode === 'navigate' });
      if (cu) return cu;
      throw loi;
    }
  })());
});
