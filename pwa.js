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

/* Yêu cầu cài ứng dụng: hiện khi trang đang mở bằng trình duyệt (chưa cài, hoặc đã cài nhưng không mở bằng app).
 * - Chrome/Edge/Cốc Cốc (Android và máy tính): bấm OK là hiện hộp cài của trình duyệt (beforeinstallprompt).
 *   Lưu ý: trình duyệt chỉ cho cài sau khi người dùng đã chạm vào trang và ở trang khoảng 30 giây, và không bao giờ
 *   cho khi app đã cài sẵn; vì vậy nút OK sẽ chờ tới khi trình duyệt sẵn sàng.
 * - iPhone/iPad, Firefox: trình duyệt không cho trang web tự cài, chỉ hiện thao tác ngắn gọn.
 * - Đã cài nhưng mở bằng trình duyệt: Android bấm OK để chuyển sang app (intent của Android, cần thử trên máy thật);
 *   máy tính chỉ có thể bấm "Mở trong ứng dụng" ở thanh địa chỉ (trang web không được tự mở app).
 * - Không có lựa chọn dùng tiếp trên trình duyệt (theo yêu cầu bắt buộc dùng app).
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
  var laAndroid = /Android/i.test(ua);
  var trongZaloFb = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(ua);
  var hoTroCai = 'onbeforeinstallprompt' in window; // Chrome, Edge, Cốc Cốc, Samsung Internet…
  var thuMuc = location.pathname.replace(/[^\/]*$/, '');
  var KHOA_DA_CAI = 'pwaDaCai:' + thuMuc;
  var luu = function (kho, khoa, gt) { try { if (gt === undefined) return kho.getItem(khoa); if (gt === null) kho.removeItem(khoa); else kho.setItem(khoa, gt); } catch (e) { return null; } };
  var the = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  var ten = '«' + ((the && the.content) || document.title || 'ứng dụng').replace(/[<>&"]/g, '') + '»';
  var suKienCai = null, hop = null, choOk = false, henGio = null;

  var ICON_CHIA_SE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l4-4 4 4"/><path d="M12 3v12"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var ICON_THEM = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var CSS = '#pwa-cai{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,23,42,.55);' +
    'font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1e293b}' +
    '#pwa-cai .pc-hop{width:100%;max-width:380px;box-sizing:border-box;padding:22px 20px 16px;background:#fff;border-radius:18px;text-align:center;box-shadow:0 16px 40px rgba(15,23,42,.35)}' +
    '#pwa-cai .pc-bieutuong{font-size:40px;line-height:1}#pwa-cai .pc-tieude{font-size:18px;font-weight:700;margin:10px 0 6px}' +
    '#pwa-cai .pc-noidung{margin:0 0 16px;color:#475569}#pwa-cai b{font-weight:700;color:#1e293b}' +
    '#pwa-cai svg{display:inline-block;vertical-align:-5px;margin:0 2px}' +
    '#pwa-cai .pc-ok{display:block;width:100%;font:inherit;font-size:17px;font-weight:700;border:0;border-radius:12px;padding:13px;background:#2563eb;color:#fff;cursor:pointer}' +
    '#pwa-cai .pc-ok[disabled]{background:#94a3b8;cursor:wait}';

  // Android: chuyển trang hiện tại sang app đã cài qua intent; nếu Android không tìm thấy app thì tải lại trang như cũ
  var moApp = function () {
    location.href = 'intent://' + location.host + location.pathname + location.search +
      '#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(location.href) + ';end';
  };
  var NUT_MO = '<button type="button" class="pc-ok" data-pc="mo">OK</button>';

  var ve = function (trangThai) {
    if (dangLaApp()) return;
    var noiDung, nut = '', bieuTuong = '📲', tieuDe = 'Yêu cầu cài ứng dụng ' + ten;
    if (trangThai === 'cai') {
      noiDung = 'Để phần mềm chạy ổn định, vui lòng cài ứng dụng. Bấm <b>OK</b> rồi chọn <b>Cài đặt</b>.';
      nut = '<button type="button" class="pc-ok" data-pc="ok">OK</button>';
    } else if (trangThai === 'cho') {
      noiDung = 'Để phần mềm chạy ổn định, vui lòng cài ứng dụng. Bấm <b>OK</b> để cài.';
      nut = '<button type="button" class="pc-ok" data-pc="ok"' + (choOk ? ' disabled>Đang chuẩn bị cài…' : '>OK') + '</button>';
    } else if (trangThai === 'dang-cai') {
      bieuTuong = '⏳'; tieuDe = 'Đang cài ứng dụng…';
      noiDung = 'Vui lòng chờ trong giây lát.';
    } else if (trangThai === 'xong') {
      bieuTuong = '✅'; tieuDe = 'Đã cài xong ' + ten;
      if (laAndroid) { noiDung = 'Bấm <b>OK</b> để mở bằng ứng dụng.'; nut = NUT_MO; }
      else noiDung = 'Ứng dụng đã mở trong cửa sổ riêng. Có thể đóng tab trình duyệt này.';
    } else if (trangThai === 'da-cai') {
      bieuTuong = '✅'; tieuDe = 'Máy đã có ứng dụng ' + ten;
      if (laAndroid) {
        noiDung = 'Bấm <b>OK</b> để mở bằng ứng dụng. Nếu chưa mở được, hãy chạm biểu tượng ' + ten + ' trên màn hình chính.';
        nut = NUT_MO;
      } else {
        noiDung = 'Hãy mở bằng biểu tượng ' + ten + (laIOS ? ' trên màn hình chính.' : ' hoặc bấm nút <b>Mở trong ứng dụng</b> ở thanh địa chỉ.');
      }
    } else if (trangThai === 'ios') {
      noiDung = 'Bấm ' + ICON_CHIA_SE + ' <b>Chia sẻ</b> → ' + ICON_THEM + ' <b>Thêm vào MH chính</b>.<br><small>(iPhone/iPad không cho cài tự động.)</small>';
    } else if (trangThai === 'zalo') {
      noiDung = 'Zalo/Facebook không cài được ứng dụng. Bấm <b>⋯</b> → <b>Mở bằng trình duyệt</b>.';
    } else {
      noiDung = 'Trình duyệt này không cài được ứng dụng. Vui lòng mở trang bằng <b>Chrome</b> hoặc <b>Edge</b>.';
    }
    if (!document.getElementById('pwa-cai-css')) {
      var st = document.createElement('style'); st.id = 'pwa-cai-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    if (!hop) { hop = document.createElement('div'); hop.id = 'pwa-cai'; hop.setAttribute('role', 'dialog'); hop.setAttribute('aria-modal', 'true'); document.body.appendChild(hop); }
    hop.innerHTML = '<div class="pc-hop"><div class="pc-bieutuong">' + bieuTuong + '</div><p class="pc-tieude">' + tieuDe + '</p>' +
      '<div class="pc-noidung">' + noiDung + '</div>' + nut + '</div>';
  };

  var moHopCai = function () {
    var sk = suKienCai; suKienCai = null;
    try {
      var kq = sk.prompt();
      if (kq && kq.catch) kq.catch(function () { suKienCai = sk; ve('cai'); });
      sk.userChoice.then(function (kq) { if (kq && kq.outcome === 'accepted') ve('dang-cai'); else { suKienCai = sk; ve('cai'); } });
    } catch (e) { suKienCai = sk; ve('cai'); } // trình duyệt đòi một lần chạm mới
  };

  var bamOk = function () {
    if (suKienCai) return moHopCai();
    // Trình duyệt chưa sẵn sàng (chưa đủ thời gian trên trang) hoặc app đã cài: chờ tối đa 40 giây
    choOk = true; ve('cho');
    clearTimeout(henGio);
    henGio = setTimeout(function () { if (!suKienCai) { choOk = false; ve('da-cai'); } }, 40000);
  };

  document.addEventListener('click', function (e) {
    var nut = e.target && e.target.closest && e.target.closest('#pwa-cai [data-pc]');
    if (!nut) return;
    if (nut.getAttribute('data-pc') === 'ok') bamOk(); else moApp();
  });

  // Trình duyệt chỉ phát sự kiện này khi app CHƯA được cài
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    suKienCai = e;
    luu(localStorage, KHOA_DA_CAI, null);
    clearTimeout(henGio);
    if (choOk) { choOk = false; moHopCai(); } else ve('cai');
  });
  window.addEventListener('appinstalled', function () {
    suKienCai = null;
    luu(localStorage, KHOA_DA_CAI, '1');
    ve('xong');
  });

  var batDau = function () {
    if (trongZaloFb) return ve('zalo');
    if (laIOS) return ve('ios');
    if (!hoTroCai) return ve('khong-ho-tro');
    if (suKienCai) return ve('cai');
    ve(luu(localStorage, KHOA_DA_CAI) ? 'da-cai' : 'cho');
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', batDau); else batDau();
})();
