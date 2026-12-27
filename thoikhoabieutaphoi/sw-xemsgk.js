/* =====================================================================
 * XEM SÁCH GIÁO KHOA TRONG APP (đăng ký từ XemTruocSGK.js, chỉ quản các địa chỉ trong xem-sgk/)
 * Sách tải từ máy chủ của trường được cất vào kho tạm của trình duyệt, rồi mở bằng địa chỉ
 * xem-sgk/<mã tệp>/<tên sách>.pdf do tệp này trả lời. Cách làm giống khaosattaphoi/sw-xembai.js.
 * ===================================================================== */
const KHO = 'sdb-xem-sgk';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));
self.addEventListener('fetch', ev => ev.respondWith(traSach(ev.request)));

async function traSach(req) {
  const sach = await (await caches.open(KHO)).match(req.url);
  if (sach) return sach;
  return new Response('<!DOCTYPE html><meta charset="utf-8"><title>Sách giáo khoa</title><p style="font:16px sans-serif;margin:40px">Sách không còn trong bộ nhớ tạm của máy này. Hãy quay lại tab Phân phối chương trình và bấm mở sách lần nữa.</p>',
    { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
