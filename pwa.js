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

/* Yêu cầu cài / mở ứng dụng: hiện khi trang đang mở bằng trình duyệt; không có lối dùng tiếp trên trình duyệt.
 * - Chrome/Edge/Cốc Cốc: bấm OK → hộp cài của trình duyệt (sự kiện beforeinstallprompt) → "Đang cài…" → cài xong hiện
 *   biểu tượng app + chỉ dẫn mở bằng lối tắt lần sau + nút OK mở app.
 * - prompt() chỉ gọi được ngay sau khi người dùng bấm (Chrome báo NotAllowedError nếu không), nên bấm OK mà sự kiện chưa tới
 *   thì chờ 2,5 giây. Trình duyệt KHÔNG phát beforeinstallprompt khi app đã cài → coi như máy đã có app và mở app luôn.
 *   Mỗi index.html bắt sự kiện sớm bằng một dòng script trong <head> (window.__pwaSuKienCai) để không lỡ sự kiện.
 * - Mở app từ trang: máy tính bấm một liên kết target=_blank tới trang này, Chrome/Edge mở bằng cửa sổ app đã cài;
 *   Android dùng intent (cần thử trên máy thật).
 * - iPhone/iPad, Firefox, Zalo/Facebook: trình duyệt không cho trang tự cài, chỉ hiện thao tác ngắn.
 * - Đang mở bằng app hoặc trong iframe: không hiện gì. */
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
  var laDienThoai = laIOS || laAndroid || /Mobi/i.test(ua);
  var trongZaloFb = /Zalo|FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(ua);
  var hoTroCai = 'onbeforeinstallprompt' in window; // Chrome, Edge, Cốc Cốc, Samsung Internet…
  var KHOA_DA_CAI = 'pwaDaCai:' + location.pathname.replace(/[^\/]*$/, '');
  var luu = function (khoa, gt) { try { if (gt === undefined) return localStorage.getItem(khoa); if (gt === null) localStorage.removeItem(khoa); else localStorage.setItem(khoa, gt); } catch (e) { return null; } };
  var the = document.querySelector('meta[name="apple-mobile-web-app-title"]');
  var ten = '«' + ((the && the.content) || document.title || 'ứng dụng').replace(/[<>&"]/g, '') + '»';
  var theIcon = document.querySelector('link[rel="apple-touch-icon"]');
  var iconApp = theIcon ? theIcon.href : '';
  var suKienCai = window.__pwaSuKienCai || null, hop = null, trangThaiHienTai = '', henCho = null;

  var SVG = function (noiDung) { return '<svg viewBox="0 0 64 64" width="56" height="56" fill="none" stroke="#2563eb" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + noiDung + '</svg>'; };
  var HINH_THIET_BI = laDienThoai
    ? SVG('<rect x="18" y="4" width="28" height="56" rx="6"/><path d="M28 52h8"/><path d="M32 18v16M25 28l7 7 7-7"/>')
    : SVG('<rect x="12" y="12" width="40" height="28" rx="3"/><path d="M4 48h56l-4 6H8z"/><path d="M32 18v14M26 27l6 6 6-6"/>');
  var HINH_APP = iconApp ? '<img src="' + iconApp + '" alt="" width="72" height="72" style="border-radius:16px;box-shadow:0 2px 8px rgba(15,23,42,.25)">' : HINH_THIET_BI;
  var ICON_CHIA_SE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 7l4-4 4 4"/><path d="M12 3v12"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  var ICON_THEM = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#2563eb" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><path d="M12 8v8M8 12h8"/></svg>';
  var CSS = '#pwa-cai{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,23,42,.55);' +
    'font:15px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#1e293b}' +
    '#pwa-cai .pc-hop{width:100%;max-width:380px;box-sizing:border-box;padding:22px 20px 18px;background:#fff;border-radius:18px;text-align:center;box-shadow:0 16px 40px rgba(15,23,42,.35)}' +
    '#pwa-cai .pc-hinh{display:flex;justify-content:center;min-height:56px}#pwa-cai .pc-tieude{font-size:18px;font-weight:700;margin:10px 0 6px}' +
    '#pwa-cai .pc-noidung{margin:0 0 16px;color:#475569}#pwa-cai b{font-weight:700;color:#1e293b}' +
    '#pwa-cai .pc-noidung svg{display:inline-block;vertical-align:-5px;margin:0 2px}' +
    '#pwa-cai .pc-ok{display:block;width:100%;font:inherit;font-size:17px;font-weight:700;border:0;border-radius:12px;padding:13px;background:#2563eb;color:#fff;cursor:pointer}' +
    '#pwa-cai .pc-quay{display:inline-block;width:44px;height:44px;border:5px solid #bfdbfe;border-top-color:#2563eb;border-radius:50%;animation:pc-quay 1s linear infinite}' +
    '@keyframes pc-quay{to{transform:rotate(360deg)}}';
  var NUT_OK = '<button type="button" class="pc-ok" data-pc="ok">OK</button>';
  // Chỉ dẫn lối tắt theo thực tế từng nền tảng: trang web KHÔNG có quyền tự tạo lối tắt; trình duyệt/hệ điều hành tự đặt
  // (Android: màn hình chính, một số máy Xiaomi/Oppo cần cấp quyền; Windows: menu Start, Desktop tuỳ trình duyệt).
  var laWindows = /Windows/i.test(ua), laMac = !laIOS && /Macintosh/i.test(ua);
  var CHI_DAN_LOI_TAT = laAndroid
    ? 'Biểu tượng này đã có trên <b>màn hình chính</b>. Nếu chưa thấy, tìm trong danh sách ứng dụng, giữ và kéo ra màn hình chính.'
    : laWindows
      ? 'Biểu tượng này đã có trong <b>menu Start</b>. Muốn có ngoài <b>màn hình Desktop</b>: mở Start, kéo biểu tượng ra Desktop.'
      : laMac
        ? 'Biểu tượng này đã có trong <b>Launchpad</b> / thư mục <b>Ứng dụng</b>; kéo vào Dock để mở nhanh.'
        : 'Lần sau, hãy mở bằng biểu tượng này trong danh sách ứng dụng của máy.';

  var ve = function (trangThai) {
    if (dangLaApp()) return dongHop();
    trangThaiHienTai = trangThai;
    var hinh = HINH_THIET_BI, tieuDe = 'Yêu cầu cài ứng dụng ' + ten, noiDung, nut = '';
    if (trangThai === 'cai') {
      noiDung = 'Để phần mềm chạy ổn định, vui lòng cài ứng dụng. Bấm <b>OK</b> để cài.'; nut = NUT_OK;
    } else if (trangThai === 'dang-cai') {
      hinh = '<span class="pc-quay"></span>'; tieuDe = 'Đang cài ứng dụng…';
      noiDung = 'Chọn <b>Cài đặt</b> trong hộp của trình duyệt (nếu có) và chờ trong giây lát.';
    } else if (trangThai === 'xong' || trangThai === 'da-cai') {
      hinh = HINH_APP; tieuDe = trangThai === 'xong' ? 'Đã cài xong ' + ten : 'Máy đã có ứng dụng ' + ten;
      noiDung = CHI_DAN_LOI_TAT + '<br>Bấm <b>OK</b> để mở ứng dụng ngay.';
      nut = NUT_OK;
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
    hop.innerHTML = '<div class="pc-hop"><div class="pc-hinh">' + hinh + '</div><p class="pc-tieude">' + tieuDe + '</p>' +
      '<div class="pc-noidung">' + noiDung + '</div>' + nut + '</div>';
  };
  var dongHop = function () { if (hop) { hop.remove(); hop = null; } };

  // Hỏi trình duyệt app đã cài chưa (cần related_applications trong manifest; trình duyệt không hỗ trợ thì coi như không biết)
  var kiemTraDaCai = function () {
    if (luu(KHOA_DA_CAI)) return Promise.resolve(true);
    if (!navigator.getInstalledRelatedApps) return Promise.resolve(false);
    return navigator.getInstalledRelatedApps().then(function (ds) { return !!(ds && ds.length); }).catch(function () { return false; });
  };

  // Bấm OK mở app: đóng hộp ngay rồi mở app đã cài. Android: intent (không tìm thấy app thì tải lại trang như cũ).
  // Máy tính: bấm liên kết mở tab mới tới trang này → Chrome/Edge chuyển vào cửa sổ app đã cài.
  var moApp = function () {
    dongHop(); // đóng hộp ngay khi bấm OK
    if (dangLaApp()) return;
    if (laAndroid) {
      location.href = 'intent://' + location.host + location.pathname + location.search +
        '#Intent;scheme=https;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(location.href) + ';end';
      return;
    }
    var a = document.createElement('a');
    a.href = location.href; a.target = '_blank'; a.rel = 'noopener';
    document.body.appendChild(a); a.click(); a.remove();
    // Thử đóng tab trình duyệt cũ (trình duyệt chỉ cho đóng tab do script mở; không được thì tab ở lại, không lỗi)
    setTimeout(function () { try { window.close(); } catch (e) { /* bỏ qua */ } }, 300);
  };

  var moHopCai = function () {
    var sk = suKienCai; suKienCai = null;
    ve('dang-cai');
    try {
      var kq = sk.prompt();
      if (kq && kq.catch) kq.catch(function () { ve('cai'); });
      // Huỷ cài: mỗi sự kiện chỉ prompt() được 1 lần; trình duyệt sẽ phát sự kiện mới ngay sau đó
      sk.userChoice.then(function (c) { if (!c || c.outcome !== 'accepted') ve('cai'); });
    } catch (e) { ve('cai'); }
  };

  var bamOk = function () {
    if (trangThaiHienTai === 'xong' || trangThaiHienTai === 'da-cai') return moApp();
    if (suKienCai) return moHopCai();
    // Sự kiện chưa tới: chờ 2,5 giây (lượt bấm còn hiệu lực ~5 giây). Không tới nghĩa là máy đã có app
    // → mở app luôn trong cùng lượt bấm, không bắt bấm OK thêm lần nữa.
    ve('dang-cai');
    clearTimeout(henCho);
    henCho = setTimeout(function () { henCho = null; if (!suKienCai) { luu(KHOA_DA_CAI, '1'); moApp(); } }, 2500);
  };

  document.addEventListener('click', function (e) {
    var nut = e.target && e.target.closest && e.target.closest('#pwa-cai [data-pc="ok"]');
    if (nut) bamOk();
  });

  // Trình duyệt chỉ phát sự kiện này khi app CHƯA được cài
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    suKienCai = e;
    luu(KHOA_DA_CAI, null);
    if (henCho) { clearTimeout(henCho); henCho = null; return moHopCai(); }
    if (trangThaiHienTai !== 'dang-cai') ve('cai');
  });
  window.addEventListener('appinstalled', function () {
    suKienCai = null;
    luu(KHOA_DA_CAI, '1');
    ve('xong');
  });
  // Máy tính: sau khi cài, Chrome/Edge chuyển tab này vào cửa sổ app → đóng hộp
  if (window.matchMedia) {
    var mq = window.matchMedia('(display-mode: standalone)');
    var doi = function () { if (dangLaApp()) dongHop(); };
    if (mq.addEventListener) mq.addEventListener('change', doi); else if (mq.addListener) mq.addListener(doi);
  }

  var batDau = function () {
    if (trongZaloFb) return ve('zalo');
    if (laIOS) return ve('ios');
    if (!hoTroCai) return ve('khong-ho-tro');
    ve('cai');
    kiemTraDaCai().then(function (daCai) { if (daCai && !suKienCai && trangThaiHienTai === 'cai') ve('da-cai'); });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', batDau); else batDau();
})();
