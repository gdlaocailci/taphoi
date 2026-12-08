/* Đăng ký service worker dùng chung cho toàn bộ Tả Phời OS (trang chủ và các phân hệ).
 * Tệp này nằm ở thư mục gốc; các phân hệ nạp bằng "../pwa.js". */
(function () {
  if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
  var tep = document.currentScript && document.currentScript.src;
  if (!tep) return;
  var dangKy = function () {
    navigator.serviceWorker.register(new URL('sw.js', tep).href, { scope: new URL('./', tep).href })
      .catch(function (e) { console.warn('Không đăng ký được service worker:', e); });
  };
  if (document.readyState === 'complete') dangKy(); else window.addEventListener('load', dangKy);
})();
