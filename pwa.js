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

/* Nhắc cài ứng dụng: hiện khi trang đang mở bằng trình duyệt (chưa cài, hoặc đã cài nhưng không mở bằng app).
 * - Android / Chrome / Edge máy tính: 1 chạm "Cài ngay" (sự kiện beforeinstallprompt). Cài xong trình duyệt tự đặt
 *   biểu tượng ra màn hình chính (điện thoại) hoặc tự mở cửa sổ app (máy tính).
 * - iPhone/iPad: Apple KHÔNG cho trang web tự cài, nên chỉ hiện hướng dẫn 2 bước có hình minh hoạ.
 * - Đang mở bằng app (display-mode standalone…) hoặc trong khung nhúng (iframe) thì không hiện gì. */
(function () {
  if (window.top !== window.self) return;
  var khop = function (q) { return !!(window.matchMedia && window.matchMedia(q).matches); };
  var dangLaApp = function () {
    return navigator.standalone === true || khop('(display-mode: standalone)') || khop('(display-mode: fullscreen)') ||
      khop('(display-mode: minimal-ui)') || khop('(display-mode: window-controls-overlay)');
  };
  if (dangLaApp()) return;

  var ua = navigator.userAgent || '';
  var laIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var trongZaloFb = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(ua);
  var thuMuc = location.pathname.replace(/[^\/]*$/, '');
  var KHOA_DA_CAI = 'pwaDaCai:' + thuMuc;
  var KHOA_DE_SAU = 'pwaDeSau:' + thuMuc;
  var luu = function (kho, khoa, gt) { try { if (gt === undefined) return kho.getItem(khoa); if (gt === null) kho.removeItem(khoa); else kho.setItem(khoa, gt); } catch (e) { return null; } };
  var the = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  var tenApp = (the && the.content) || document.title || 'ứng dụng';
  var suKienCai = null, hop = null, choXong = null;

  var ICON_CHIA_SE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l4-4 4 4"/><path d="M12 3v12"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var ICON_THEM = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var CSS = '#pwa-cai{position:fixed;left:50%;bottom:12px;transform:translateX(-50%);z-index:2147483000;width:calc(100% - 24px);max-width:440px;box-sizing:border-box;' +
    'padding:14px 16px calc(14px + env(safe-area-inset-bottom,0px));background:#fff;color:#1e293b;border:2px solid #f59e0b;border-radius:16px;' +
    'box-shadow:0 10px 32px rgba(15,23,42,.28);font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif}' +
    '#pwa-cai b{font-weight:700}#pwa-cai .pc-tieude{font-size:15px;font-weight:700;color:#b45309;margin:0 0 4px}' +
    '#pwa-cai .pc-noidung{margin:0 0 10px}#pwa-cai ol{margin:6px 0 10px;padding-left:20px}#pwa-cai li{margin:4px 0}' +
    '#pwa-cai svg{display:inline-block;vertical-align:-5px;margin:0 2px}' +
    '#pwa-cai .pc-nut{display:flex;gap:8px;justify-content:flex-end}' +
    '#pwa-cai button{font:inherit;font-weight:700;border:0;border-radius:10px;padding:10px 16px;cursor:pointer}' +
    '#pwa-cai .pc-chinh{background:#2563eb;color:#fff}#pwa-cai .pc-phu{background:#f1f5f9;color:#475569}';

  var dong = function (deSau) { if (deSau) luu(sessionStorage, KHOA_DE_SAU, '1'); if (hop) { hop.remove(); hop = null; } };

  var ve = function (trangThai) {
    if (dangLaApp() || luu(sessionStorage, KHOA_DE_SAU)) return;
    var ten = '«' + tenApp.replace(/[<>&"]/g, '') + '»', tieuDe, noiDung, nutChinh = '';
    if (trangThai === 'cai') {
      tieuDe = '⚠️ Bạn đang dùng trên trình duyệt';
      noiDung = 'Hãy cài ứng dụng ' + ten + ' để mở nhanh từ màn hình chính và dùng toàn màn hình. Chỉ cần 1 chạm.';
      nutChinh = '<button type="button" class="pc-chinh" data-pc="cai">📲 Cài ngay</button>';
    } else if (trangThai === 'dang-cai') {
      tieuDe = '⏳ Đang cài ứng dụng…';
      noiDung = 'Máy tính: cửa sổ ứng dụng sẽ tự mở. Điện thoại: biểu tượng ' + ten + ' sẽ có trên màn hình chính sau vài giây.';
    } else if (trangThai === 'da-cai') {
      tieuDe = '✅ Máy đã cài ứng dụng';
      noiDung = 'Bạn đang mở bằng trình duyệt. Hãy đóng trang này và mở bằng biểu tượng ' + ten + ' trên màn hình chính' +
        ' (trên máy tính có thể bấm nút "Mở trong ứng dụng" ở thanh địa chỉ).';
    } else if (trangThai === 'ios') {
      tieuDe = '⚠️ Hãy cài ứng dụng ' + ten;
      noiDung = 'iPhone/iPad không cho cài 1 chạm (Apple giới hạn). Làm 2 bước:' +
        '<ol><li>Bấm nút ' + ICON_CHIA_SE + ' <b>Chia sẻ</b> (thanh dưới của Safari, hoặc thanh địa chỉ của Chrome).</li>' +
        '<li>Kéo xuống chọn ' + ICON_THEM + ' <b>Thêm vào MH chính</b> rồi bấm <b>Thêm</b>.</li></ol>' +
        'Sau đó mở app bằng biểu tượng mới trên màn hình chính.';
    } else if (trangThai === 'zalo') {
      tieuDe = '⚠️ Đang mở trong Zalo/Facebook';
      noiDung = 'Trình duyệt bên trong Zalo/Facebook không cài được ứng dụng. Bấm nút <b>⋯</b> ở góc trên, chọn <b>Mở bằng trình duyệt</b> (' +
        (laIOS ? 'Safari' : 'Chrome') + ') rồi cài ' + ten + '.';
    } else {
      tieuDe = '⚠️ Hãy cài ứng dụng ' + ten;
      noiDung = 'Trình duyệt này chưa hỗ trợ cài 1 chạm. Hãy mở trang bằng <b>Chrome</b> hoặc <b>Edge</b>, hoặc bấm menu <b>⋮</b> và chọn ' +
        '<b>Cài đặt ứng dụng</b> / <b>Thêm vào màn hình chính</b>. Nếu đã cài, hãy mở bằng biểu tượng trên màn hình chính.';
    }
    if (!document.getElementById('pwa-cai-css')) {
      var st = document.createElement('style'); st.id = 'pwa-cai-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    if (!hop) { hop = document.createElement('div'); hop.id = 'pwa-cai'; hop.setAttribute('role', 'dialog'); document.body.appendChild(hop); }
    hop.innerHTML = '<p class="pc-tieude">' + tieuDe + '</p><div class="pc-noidung">' + noiDung + '</div>' +
      '<div class="pc-nut"><button type="button" class="pc-phu" data-pc="de-sau">Để sau</button>' + nutChinh + '</div>';
  };

  var caiMotCham = function () {
    if (!suKienCai) return;
    var sk = suKienCai; suKienCai = null;
    sk.prompt();
    sk.userChoice.then(function (kq) { if (kq && kq.outcome === 'accepted') ve('dang-cai'); else { suKienCai = sk; } })
      .catch(function () { ve('khac'); });
  };

  document.addEventListener('click', function (e) {
    var nut = e.target && e.target.closest && e.target.closest('#pwa-cai [data-pc]');
    if (!nut) return;
    if (nut.getAttribute('data-pc') === 'cai') caiMotCham(); else dong(true);
  });

  // Trình duyệt chỉ phát sự kiện này khi app CHƯA được cài → chắc chắn được cài 1 chạm
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    suKienCai = e;
    luu(localStorage, KHOA_DA_CAI, null);
    clearTimeout(choXong);
    ve('cai');
  });
  window.addEventListener('appinstalled', function () {
    suKienCai = null;
    luu(localStorage, KHOA_DA_CAI, '1');
    ve('da-cai');
  });

  var batDau = function () {
    if (trongZaloFb) return ve('zalo');
    if (laIOS) return ve('ios');
    if (suKienCai) return ve('cai');
    // Chờ sự kiện beforeinstallprompt một lúc; không có thì app đã cài sẵn hoặc trình duyệt không hỗ trợ
    choXong = setTimeout(function () {
      if (!suKienCai) ve(luu(localStorage, KHOA_DA_CAI) ? 'da-cai' : 'khac');
    }, 4000);
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', batDau); else batDau();
})();
