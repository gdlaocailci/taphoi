/**
 * Cài trang như ứng dụng riêng (PWA): đăng ký service worker và hiện nút "Cài đặt ứng dụng"
 * khi trình duyệt cho phép. Mở từ biểu tượng đã cài thì không có thanh địa chỉ.
 */
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => { }));
  }
  const daCai = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let loiMoi = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault();
    loiMoi = e;
    const nut = document.getElementById('nutCaiDat');
    if (nut && !daCai()) nut.classList.remove('an');
  });
  window.addEventListener('appinstalled', () => {
    loiMoi = null;
    document.getElementById('nutCaiDat')?.classList.add('an');
  });
  document.addEventListener('DOMContentLoaded', () => {
    const nut = document.getElementById('nutCaiDat');
    if (!nut) return;
    nut.onclick = async () => {
      if (!loiMoi) return;
      loiMoi.prompt();
      try { await loiMoi.userChoice; } catch (e) { }
      loiMoi = null;
      nut.classList.add('an');
    };
  });
})();
