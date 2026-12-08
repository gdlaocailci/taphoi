/* Service worker của Tả Phời OS (PWA).
 * Chỉ làm 2 việc: cho phép "Cài đặt ứng dụng" và hiện trang báo mất mạng.
 * KHÔNG lưu đệm mã nguồn/dữ liệu: mọi trang, tệp JS, lệnh gọi máy chủ vẫn đi thẳng qua mạng như trước,
 * nên không bao giờ có chuyện chạy bản cũ sau khi cập nhật. */
var BAN_CACHE = 'taphoi-pwa-v1';
var TRANG_MAT_MANG = 'offline.html';

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(BAN_CACHE).then(function (c) { return c.addAll([TRANG_MAT_MANG]); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ds) {
    return Promise.all(ds.filter(function (k) { return k.indexOf('taphoi-pwa-') === 0 && k !== BAN_CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var yc = e.request;
  // Chỉ can thiệp khi mở trang (điều hướng) cùng nguồn; còn lại để trình duyệt tự xử lý như bình thường
  if (yc.method !== 'GET' || yc.mode !== 'navigate' || new URL(yc.url).origin !== self.location.origin) return;
  e.respondWith(fetch(yc).catch(function () {
    return caches.match(new URL(TRANG_MAT_MANG, self.registration.scope).href).then(function (r) {
      return r || new Response('Mất kết nối mạng. Vui lòng thử lại.', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
    });
  }));
});
