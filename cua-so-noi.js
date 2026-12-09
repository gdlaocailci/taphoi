/* cua-so-noi.js – dùng chung cho mọi phân hệ, 2 việc:
 * 1) Khi đang mở một cửa sổ nổi (modal/hộp thoại/xem tài liệu), phím Back của điện thoại
 *    (hoặc nút Quay lại của trình duyệt) sẽ ĐÓNG cửa sổ đó thay vì rời khỏi trang/thoát app.
 *    Cách làm: sau mỗi lần bấm/chạm, nếu thấy có cửa sổ nổi vừa mở thì thêm 1 mốc lịch sử (cùng URL);
 *    bấm Back -> bấm hộ nút Đóng của cửa sổ trên cùng. Tự đóng bằng nút thì mốc thừa được gỡ đi.
 *    Không đổi URL, không cần sửa mã các phân hệ.
 * 2) Trên điện thoại (≤ 640px): khung "Xem trước tài liệu" dùng chung (#modal_xem_tep) mở toàn màn hình,
 *    thanh nút xuống dòng gọn, nút ĐÓNG không bị bóp chữ. Máy tính giữ nguyên. */
(function () {
  'use strict';
  if (window.__cuaSoNoi || !window.history || !history.pushState) return;

  var MOC = '__cuaSoNoi';

  // (2) CSS điện thoại cho khung xem tài liệu dùng chung
  var css = '@media (max-width: 640px){' +
    '#modal_xem_tep>div{width:100%!important;height:100%!important;height:100dvh!important;max-width:none!important;border-radius:0!important;' +
    'padding:8px!important;padding-top:max(8px,env(safe-area-inset-top))!important;padding-bottom:max(8px,env(safe-area-inset-bottom))!important}' +
    '#modal_xem_tep>div>div:first-child{flex-wrap:wrap;gap:6px}' +
    '#modal_xem_tep>div>div:first-child>div:last-child{margin-left:auto;flex-wrap:wrap;justify-content:flex-end;gap:6px}' +
    '#modal_xem_tep>div>div:first-child button{height:auto!important;min-height:32px;white-space:nowrap}}';
  var the = document.createElement('style');
  the.id = 'cua-so-noi-css';
  the.textContent = css;
  (document.head || document.documentElement).appendChild(the);
  // Các kiểu lớp phủ đang dùng trong dự án (Tailwind, Bootstrap, SweetAlert2, CSS riêng)
  var CHON_LOP_PHU = '.fixed.inset-0,.modal.show,.swal2-container,[class*="overlay"],[class*="modal"],' +
    '[id*="modal" i],[id*="overlay" i],[id*="popup" i],[id^="window-"],[style*="position: fixed"],[style*="position:fixed"]';
  // Lớp phủ chỉ để báo đang tải: không tính
  var BO_QUA = /(^|_|-)(loader|loading|lopPhuTai|gvLopPhuTai|instant|gate|login|khung-xac-thuc|o-luu-overlay|sidebarBackdrop|pwa-cai)/i;
  var CHU_NUT_DONG = /^(×|✕|✖|✗|x|Đóng|Đóng lại|Hủy|Huỷ|Hủy bỏ|Huỷ bỏ|Thoát|Close)$/i;

  function dangHien(el) {
    var r = el.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return false;
    var cs = getComputedStyle(el);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && cs.opacity !== '0';
  }

  // Cửa sổ nổi đang mở trên cùng (phủ gần hết màn hình, cố định)
  function cuaSoTrenCung() {
    var ds = document.querySelectorAll(CHON_LOP_PHU), tot = null, zTot = -Infinity;
    for (var i = 0; i < ds.length; i++) {
      var el = ds[i];
      if (BO_QUA.test(el.id || '') || el.closest('#pwa-cai')) continue;
      var cs = getComputedStyle(el);
      if (cs.position !== 'fixed' || !dangHien(el)) continue;
      var r = el.getBoundingClientRect();
      if (r.width < innerWidth * 0.9 || r.height < innerHeight * 0.9) continue;
      if (!el.children.length) continue;
      var z = parseInt(cs.zIndex, 10) || 0;
      if (z >= zTot) { zTot = z; tot = el; }
    }
    return tot;
  }

  function timNutDong(lp) {
    var ung = lp.querySelectorAll('[data-bs-dismiss="modal"],.btn-close,.window-close,.swal2-close,.swal2-cancel,button,a,[role="button"],span,i');
    for (var i = 0; i < ung.length; i++) {
      var e = ung[i];
      if (!dangHien(e)) continue;
      var chu = (e.innerText || '').trim();
      var oc = e.getAttribute('onclick') || '';
      var nhan = e.getAttribute('aria-label') || e.getAttribute('title') || '';
      if (e.matches('[data-bs-dismiss="modal"],.btn-close,.window-close,.swal2-close') || CHU_NUT_DONG.test(chu) ||
          /^(đóng|close)/i.test(nhan) || /^[✖✕×x]\s*(đóng|đóng lại)$/i.test(chu) ||
          (chu.length <= 12 && /(^|[^a-z])(dong|Dong|close|Close)\w*\(|style\.display\s*=\s*['"]none['"]/.test(oc))) return e;
    }
    return null;
  }

  function dongCuaSo(lp) {
    if (lp.classList.contains('swal2-container') && window.Swal) { window.Swal.close(); return true; }
    if (lp.classList.contains('modal') && window.bootstrap && window.bootstrap.Modal) {
      var inst = window.bootstrap.Modal.getInstance(lp);
      if (inst) { inst.hide(); return true; }
    }
    var nut = timNutDong(lp);
    if (nut) { nut.click(); return true; }
    return false;
  }

  var soMoc = 0;        // số mốc lịch sử mình đã thêm (mỗi cửa sổ 1 mốc)
  var dangBoQua = 0;    // số lần popstate do chính mình gọi history.back()
  var dsDangMo = [];    // các lớp phủ đã có mốc

  var vuaDong = null;   // cửa sổ vừa đóng bằng Back (có thể còn hiệu ứng mờ dần)
  var khongDongDuoc = typeof WeakSet === 'function' ? new WeakSet() : { has: function () { return false; }, add: function () {} };

  function capNhat() {
    var lp = cuaSoTrenCung();
    // Bỏ các cửa sổ đã đóng (bằng nút của nó), thêm cửa sổ mới mở
    dsDangMo = dsDangMo.filter(function (el) { return el.isConnected && dangHien(el); });
    if (lp && lp !== vuaDong && dsDangMo.indexOf(lp) < 0 && !khongDongDuoc.has(lp)) dsDangMo.push(lp);
    // Số mốc lịch sử luôn bằng số cửa sổ đang mở: thừa thì lùi lại, thiếu thì thêm
    // (đóng A rồi mở B trong cùng 1 lần bấm -> dùng lại mốc cũ, không lùi rồi thêm)
    var thua = soMoc - dsDangMo.length;
    if (thua > 0) { soMoc -= thua; dangBoQua++; history.go(-thua); } // go(-n) chỉ phát 1 popstate
    else if (thua < 0) { soMoc++; history.pushState({ __cuaSoNoi: MOC }, '', location.href); }
  }

  var hen = 0;
  function henKiemTra() {
    clearTimeout(hen);
    // Cửa sổ thường được tạo ngay sau cú bấm hoặc sau khi tải dữ liệu xong
    hen = setTimeout(function () { capNhat(); setTimeout(capNhat, 700); }, 60);
  }
  document.addEventListener('click', henKiemTra, true);
  // Cửa sổ mở muộn (chờ máy chủ trả dữ liệu) -> kiểm tra nhẹ mỗi giây khi trang đang hiển thị
  setInterval(function () { if (document.visibilityState === 'visible') capNhat(); }, 1000);
  document.addEventListener('keyup', function (e) { if (e.key === 'Escape' || e.key === 'Enter') henKiemTra(); }, true);

  // Để kiểm thử/gỡ lỗi
  window.__cuaSoNoi = { cuaSoTrenCung: cuaSoTrenCung, timNutDong: timNutDong };

  window.addEventListener('popstate', function () {
    if (dangBoQua > 0) { dangBoQua--; return; }
    if (soMoc <= 0) return;
    soMoc--;
    var lp = dsDangMo.pop();
    vuaDong = lp || null;
    setTimeout(function () { if (vuaDong === lp) vuaDong = null; }, 1200);
    // Không tìm được cách đóng -> lần sau để Back hoạt động bình thường, không giữ người dùng lại
    if (lp && lp.isConnected && dangHien(lp) && !dongCuaSo(lp)) khongDongDuoc.add(lp);
    setTimeout(capNhat, 400);
  });
})();
