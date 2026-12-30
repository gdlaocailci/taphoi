/**
 * THI ĐUA HẰNG NGÀY – tệp riêng trong dự án Apps Script (cạnh Code.gs, Config.gs, ChamBaiPDF.gs, BaiKiemTra.gs).
 * Cách cài: dự án Apps Script > dấu + > Tập lệnh > đặt tên ThiDua > dán toàn bộ tệp này > Lưu,
 * thay Code.gs bằng bản có PHIEN_BAN từ 2026-12-30.1 rồi Triển khai > Quản lý triển khai > Sửa > Phiên bản mới.
 *
 * Trang tính ThiDua (tự tạo): mỗi dòng là một tuần của một lớp. Ô Thứ 2 ... Thứ 6, Cả tuần chứa phiếu chấm dạng
 * {"Họ tên":"2112"}: số sao (0, 1, 2) của nề nếp, học tập trên lớp, tự học và chuẩn bị bài, hợp tác; "N" là nghỉ có phép.
 * Quyền: chỉ quản trị và người được nhập điểm (Danh_Muc cột H, I) xem và chấm.
 * Dùng chung với Code.gs: ss_, xacThucToken_, vaiTro_, readDM_, readData_, trangThaiLop_, anhThangLop_, monYeu_, dsNghi_, chuanTen_, isoHomNay_.
 */
const TD_SHEET_ = 'ThiDua';
const TD_COT_ = ['Năm học', 'Lớp', 'Đầu tuần', 'Kiểu', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Cả tuần', 'Người chấm', 'Email', 'Cập nhật lúc'];

/** Các hành động của tệp này, Code.gs gộp vào danh sách routes. */
function tdRoutes_() { return { layThiDua, luuThiDua }; }

function tdNguoi_(req) {
  if (!req.idToken) throw new Error('Cần đăng nhập Google bằng email được nhập điểm để dùng mục Thi đua.');
  const u = xacThucToken_(req.idToken);
  if (!vaiTro_(u.email)) throw new Error('Tài khoản ' + u.email + ' chưa được cấp quyền xem và chấm thi đua.');
  return u;
}
function tdLop_(req) {
  const dm = readDM_(), namHoc = String(req.namHoc || ''), lop = String(req.lop || '');
  if (!dm.namHoc.includes(namHoc)) throw new Error('Năm học không có trong danh mục: ' + namHoc);
  if (!dm.lop.some(l => l.lop === lop)) throw new Error('Lớp không có trong danh mục: ' + (lop || '(chưa chọn)'));
  return { dm, namHoc, lop };
}
function tdSheet_(taoMoi) {
  const ss = ss_();
  let sh = ss.getSheetByName(TD_SHEET_);
  if (!sh && taoMoi) {
    sh = ss.insertSheet(TD_SHEET_);
    // Lưu dạng chữ: giữ nguyên lớp "5E2" và ngày yyyy-MM-dd
    sh.getRange(1, 1, sh.getMaxRows(), TD_COT_.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, TD_COT_.length).setValues([TD_COT_]).setFontWeight('bold').setBackground('#dbeafe');
    sh.setFrozenRows(1);
  }
  return sh;
}
/** Các tuần đã chấm của một lớp. Dòng của một lớp nằm liền nhau nên chỉ đọc đúng khối đó, không đọc cả trang. */
function tdDoc_(sh, namHoc, lop) {
  const n = sh ? sh.getLastRow() : 0;
  if (n < 2) return [];
  const dong = sh.getRange(2, 1, n - 1, 2).getDisplayValues().map((r, i) => r[0] === namHoc && r[1] === lop ? i + 2 : 0).filter(Boolean);
  if (!dong.length) return [];
  const dau = dong[0], v = sh.getRange(dau, 1, dong[dong.length - 1] - dau + 1, TD_COT_.length).getDisplayValues();
  const doc = s => { try { return s ? JSON.parse(s) : null; } catch (e) { return null; } };
  return dong.map(d => { const r = v[d - dau]; return { dong: d, dau: r[2], kieu: r[3] === 'tuan' ? 'tuan' : 'ngay', d: r.slice(4, 9).map(doc), t: doc(r[9]) }; });
}

/** Học sinh, điểm khảo sát dưới 5 theo tháng và các tuần đã chấm của một lớp. */
function layThiDua(req) {
  tdNguoi_(req);
  const { dm, namHoc, lop } = tdLop_(req), homNay = isoHomNay_();
  const cua = readData_(namHoc).filter(r => r.lop === lop);
  const nay = 'Tháng ' + homNay.slice(5, 7), nghi = dsNghi_(namHoc, dm.thang.includes(nay) ? nay : dm.thang[dm.thang.length - 1]);
  const hs = !cua.length ? [] : trangThaiLop_(dm, cua).hocSinh
    .filter(h => !nghi.has(lop + '|' + chuanTen_(h.hoTen).toLowerCase())).sort((a, b) => a.stt - b.stt).map(h => h.hoTen);
  const ks = {};
  dm.thang.forEach(th => {
    const ds = anhThangLop_(dm, cua, th).filter(h => h.coDiemThang && Object.keys(h.diem).some(m => h.diem[m] !== null));
    if (ds.length) ks[th] = Object.fromEntries(ds.filter(h => monYeu_(h).length)
      .map(h => [h.hoTen, monYeu_(h).map(m => m + ' ' + String(h.diem[m]).replace('.', ',')).join(', ')]));
  });
  return { hs, ks, homNay, tuan: tdDoc_(tdSheet_(false), namHoc, lop).map(({ dau, kieu, d, t }) => ({ dau, kieu, d, t })) };
}

/** Lưu MỘT lần chấm: req { namHoc, lop, dau: thứ Hai yyyy-MM-dd, kieu: 'ngay'|'tuan', ngay: 0..4, phieu }. */
function luuThiDua(req) {
  const u = tdNguoi_(req), { namHoc, lop } = tdLop_(req);
  const dau = String(req.dau || ''), kieu = req.kieu === 'tuan' ? 'tuan' : 'ngay', ngay = Number(req.ngay), y = Number(namHoc.slice(0, 4));
  const d = new Date(dau + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dau) || isNaN(d) || d.getUTCDay() !== 1 || dau < y + '-08-01' || dau > (y + 1) + '-05-31') throw new Error('Tuần chấm không hợp lệ.');
  if (kieu === 'ngay' && ![0, 1, 2, 3, 4].includes(ngay)) throw new Error('Ngày chấm không hợp lệ.');
  if (kieu === 'ngay') d.setUTCDate(d.getUTCDate() + ngay);
  if (d.toISOString().slice(0, 10) > isoHomNay_()) throw new Error('Không chấm trước cho ngày chưa đến.');
  const em = Object.entries(req.phieu || {});
  if (!em.length || em.length > 80 || em.some(([ten, v]) => !ten.trim() || ten.length > 80 || !/^([012]{4}|N)$/.test(v))) throw new Error('Phiếu chấm không hợp lệ.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const sh = tdSheet_(true), ds = tdDoc_(sh, namHoc, lop), cu = ds.find(x => x.dau === dau);
    let dong = cu && cu.dong;
    if (!dong) {
      const cuoi = ds.length ? ds[ds.length - 1].dong : sh.getLastRow(); // dòng mới nối vào khối của lớp
      if (cuoi > 1) sh.insertRowAfter(cuoi);
      dong = cuoi + 1;
      sh.getRange(dong, 1, 1, TD_COT_.length).setNumberFormat('@');
      sh.getRange(dong, 1, 1, 3).setValues([[namHoc, lop, dau]]);
    }
    sh.getRange(dong, 4).setValue(kieu);
    sh.getRange(dong, kieu === 'tuan' ? 10 : 5 + ngay).setValue(JSON.stringify(Object.fromEntries(em)));
    sh.getRange(dong, 11, 1, 3).setValues([[String(u.ten || '').replace(/^[=+\s]+/, ''), u.email, Utilities.formatDate(new Date(), CFG.TIME_ZONE, 'dd/MM/yyyy HH:mm')]]);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
  return { soEm: em.length };
}
