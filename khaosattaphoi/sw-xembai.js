/* =====================================================================
 * XEM BÀI KIỂM TRA BẰNG ĐỊA CHỈ HTTPS (đăng ký từ baikiemtra.js, chỉ quản các địa chỉ trong xem-bai/)
 * Địa chỉ blob: không chia sẻ được cho Gemini trong Chrome (Chrome chỉ cho http, https, file), nên bài được đưa
 * vào kho tạm của trình duyệt rồi mở bằng địa chỉ xem-bai/<mã>/<tên tệp>.pdf do tệp này trả lời.
 * Bài chỉ nằm trên máy đang xem: máy khác mở địa chỉ này không thấy gì. Quá hạn, đăng xuất hoặc đổi tài khoản thì xoá.
 * ===================================================================== */
const KHO = 'ks-xem-bai';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', ev => ev.waitUntil(self.clients.claim()));
self.addEventListener('fetch', ev => ev.respondWith(traBai(ev.request)));

async function traBai(req) {
  const kho = await caches.open(KHO), bai = await kho.match(req.url);
  if (bai && Number(bai.headers.get('X-Het-Han')) > Date.now()) return bai;
  if (bai) await kho.delete(req.url);
  return new Response('<!DOCTYPE html><meta charset="utf-8"><title>Bài kiểm tra</title><p style="font:16px sans-serif;margin:40px">Lượt xem bài này đã hết hạn. Hãy quay lại tab Bài kiểm tra và bấm Xem lần nữa.</p>',
    { status: 404, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
