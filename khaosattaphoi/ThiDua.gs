/**
 * THI ĐUA HẰNG NGÀY – tệp riêng trong dự án Apps Script (cạnh Code.gs, Config.gs, ChamBaiPDF.gs, BaiKiemTra.gs).
 * Cách cài: dự án Apps Script > dấu + > Tập lệnh > đặt tên ThiDua > dán toàn bộ tệp này > Lưu,
 * thay Code.gs bằng bản có PHIEN_BAN từ 2026-12-31.1 rồi Triển khai > Quản lý triển khai > Sửa > Phiên bản mới.
 *
 * Trang tính ThiDua (tự tạo): mỗi dòng là một tuần của một lớp. Ô Thứ 2 ... Thứ 6, Cả tuần chứa phiếu chấm dạng
 * {"Họ tên":"2112"}: số sao (0, 1, 2) của nề nếp, học tập trên lớp, tự học và chuẩn bị bài, hợp tác; "N" là nghỉ có phép.
 * Quyền chấm (nhà trường chốt 30/12/2026): chỉ email được giao lớp ở bảng "Người chấm thi đua" (tab Phân quyền) mới chấm lớp đó.
 *  Người nhập điểm và quản trị không tự có quyền chấm. Quản trị lập bảng; muốn chấm thì tự thêm email của mình vào bảng.
 * Quyền xem (nhà trường chốt 31/12/2026): ai cũng xem được mọi lớp, không cần đăng nhập. Người không được giao lớp (trừ quản trị) nhận
 *  bản công khai: chỉ tổng số sao mỗi lần chấm, không có điểm khảo sát, sao từng tiêu chí, lý do nghỉ.
 *  Bảng lưu ở Script Property TD_NGUOI_CHAM dạng {"email":["3A1","3B1"]}.
 * Dùng chung với Code.gs: ss_, xacThucToken_, vaiTro_, readDM_, readData_, trangThaiLop_, anhThangLop_, monYeu_, dsNghi_, chuanTen_, isoHomNay_,
 * canQuanTri_, nhoTam_, doiNho_, khoaGhi_.
 */
const TD_SHEET_ = 'ThiDua';
const TD_COT_ = ['Năm học', 'Lớp', 'Đầu tuần', 'Kiểu', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Cả tuần', 'Người chấm', 'Email', 'Cập nhật lúc'];

/** Các hành động của tệp này, Code.gs gộp vào danh sách routes. */
function tdRoutes_() { return { layThiDua, luuThiDua, dsQuyenThiDua, capNhatQuyenThiDua }; }

/* ---------- Người chấm: email → các lớp được giao ---------- */
const TD_KHOA_CHAM_ = 'TD_NGUOI_CHAM';
function tdBangCham_() {
  let b;
  try { b = JSON.parse(PropertiesService.getScriptProperties().getProperty(TD_KHOA_CHAM_) || '{}'); } catch (e) { b = {}; }
  const lop = readDM_().lop.map(l => l.lop), kq = {}; // lớp đã xoá khỏi danh mục thì bỏ
  Object.keys(b || {}).forEach(e => { const ds = lop.filter(l => b[e].includes(l)); if (ds.length) kq[e] = ds; });
  return kq;
}
/** Người gọi và các lớp được chấm; không đăng nhập thì là khách, chỉ xem. */
function tdNguoi_(req) {
  if (!req.idToken) return { email: '', cham: [] };
  const u = xacThucToken_(req.idToken);
  return { ...u, cham: tdBangCham_()[u.email] || [] };
}
/** Phiếu cho người xem công khai: chỉ còn tổng số sao, ví dụ "2112" thành "6"; bỏ em nghỉ. */
const tdPhieuCongKhai_ = p => p && Object.fromEntries(Object.entries(p).filter(([, v]) => v !== 'N').map(([ten, v]) => [ten, String([...v].reduce((a, x) => a + Number(x), 0))]));
/** Ghi thay đổi quyền vào trang nhật ký chung. */
function tdNhatKy_(nguoi, moTa) {
  const sh = ss_().getSheetByName(CFG.SHEET.NHAT_KY);
  if (sh) sh.appendRow([Utilities.formatDate(new Date(), CFG.TIME_ZONE, 'dd/MM/yyyy HH:mm'), '', '', '', '', '', moTa, 'Phân quyền', nguoi]);
}
/** Bảng người chấm (chỉ quản trị). */
function dsQuyenThiDua(req) {
  canQuanTri_(req);
  const b = tdBangCham_();
  return { ds: Object.keys(b).sort().map(email => ({ email, lop: b[email] })) };
}
/** req.thaoTac: 'them' (giao thêm lớp), 'dat' (thay toàn bộ lớp được giao), 'xoa' (bỏ hẳn email); req.emails, req.lop. */
function capNhatQuyenThiDua(req) {
  const u = canQuanTri_(req), tt = String(req.thaoTac || '');
  const emails = [].concat(req.emails || []).map(e => String(e).trim().toLowerCase()).filter(Boolean), lop = [].concat(req.lop || []).map(String);
  if (!['them', 'dat', 'xoa'].includes(tt)) throw new Error('Thao tác không hợp lệ.');
  if (!emails.length || emails.some(e => !/^[^\s@,;|]+@[^\s@,;|]+\.[^\s@,;|]+$/.test(e))) throw new Error('Email không hợp lệ.');
  const dm = readDM_().lop.map(l => l.lop), la = lop.find(l => !dm.includes(l));
  if (la !== undefined) throw new Error('Lớp không có trong danh mục: ' + la);
  if (tt !== 'xoa' && !lop.length) throw new Error('Cần chọn ít nhất một lớp.');
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const b = tdBangCham_();
    emails.forEach(e => { if (tt === 'xoa') delete b[e]; else b[e] = dm.filter(l => lop.includes(l) || (tt === 'them' && (b[e] || []).includes(l))); });
    const giaTri = JSON.stringify(b);
    if (giaTri.length > 8500) throw new Error('Danh sách người chấm đã quá dài. Hãy xoá bớt email cũ.');
    PropertiesService.getScriptProperties().setProperty(TD_KHOA_CHAM_, giaTri);
    tdNhatKy_(u.email, 'Người chấm thi đua: ' + emails.map(e => e + ' → ' + (b[e] ? b[e].join(', ') : 'xoá')).join('; '));
  } finally { lock.releaseLock(); }
  return dsQuyenThiDua(req);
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

/** Trả kèm dsLop (mọi lớp), cham (lớp được chấm), congKhai (bản rút gọn cho người xem). req.lop trống hoặc không còn: lấy lớp đầu tiên được giao, khách thì lớp đầu danh mục.
 * Học sinh, điểm khảo sát dưới 5 theo tháng và các tuần đã chấm của một lớp. */
function layThiDua(req) {
  const u = tdNguoi_(req), dsLop = readDM_().lop.map(l => l.lop);
  const { dm, namHoc, lop } = tdLop_({ ...req, lop: dsLop.includes(String(req.lop || '')) ? req.lop : u.cham[0] || dsLop[0] }), homNay = isoHomNay_();
  const congKhai = !u.cham.includes(lop) && !(u.email && vaiTro_(u.email) === 'admin');
  // Bản nhớ tạm dùng chung cho mọi lớp: một lần đọc DaTa phục vụ cả trường. Tên học sinh, điểm dưới 5 (chỉ người chấm, quản trị)
  // và phiếu chấm (công khai, đầy đủ) nằm ở các khoá riêng nên khách không bao giờ chạm tới bản có điểm.
  let theoLop = null;
  const cua = l => {
    if (!theoLop) { theoLop = {}; readData_(namHoc).forEach(r => (theoLop[r.lop] = theoLop[r.lop] || []).push(r)); }
    return theoLop[l] || [];
  };
  const nay = 'Tháng ' + homNay.slice(5, 7);
  const hs = nhoTam_('DATA', ['tdHs', namHoc, nay], () => {
    const nghi = dsNghi_(namHoc, dm.thang.includes(nay) ? nay : dm.thang[dm.thang.length - 1]);
    return Object.fromEntries(dsLop.map(l => [l, !cua(l).length ? [] : trangThaiLop_(dm, cua(l)).hocSinh
      .filter(h => !nghi.has(l + '|' + chuanTen_(h.hoTen).toLowerCase())).sort((a, b) => a.stt - b.stt).map(h => h.hoTen)]));
  })[lop];
  const ks = congKhai ? {} : nhoTam_('DATA', ['tdKs', namHoc], () => Object.fromEntries(dsLop.map(l => {
    const kq = {};
    dm.thang.forEach(th => {
      const ds = anhThangLop_(dm, cua(l), th).filter(h => h.coDiemThang && Object.keys(h.diem).some(m => h.diem[m] !== null));
      if (ds.length) kq[th] = Object.fromEntries(ds.filter(h => monYeu_(h).length)
        .map(h => [h.hoTen, monYeu_(h).map(m => m + ' ' + String(h.diem[m]).replace('.', ',')).join(', ')]));
    });
    return [l, kq];
  })))[lop];
  const phieu = p => congKhai ? tdPhieuCongKhai_(p) : p;
  const tuan = nhoTam_(tdNhom_(namHoc, lop), [congKhai ? 'congKhai' : 'dayDu'], () => tdDoc_(tdSheet_(false), namHoc, lop)
    .map(({ dau, kieu, d, t }) => ({ dau, kieu, d: d.map(phieu), t: phieu(t) })));
  return { lop, dsLop, cham: u.cham, congKhai, hs, ks, homNay, tuan };
}
const tdNhom_ = (namHoc, lop) => 'ThiDua|' + namHoc + '|' + lop; // nhóm nhớ tạm: lưu lớp nào chỉ làm mới lớp đó

/** Lưu MỘT lần chấm: req { namHoc, lop, dau: thứ Hai yyyy-MM-dd, kieu: 'ngay'|'tuan', ngay: 0..4, phieu }. */
function luuThiDua(req) {
  if (!req.idToken) throw new Error('Cần đăng nhập Google bằng email được giao lớp để chấm thi đua.');
  const u = tdNguoi_(req), { namHoc, lop } = tdLop_(req);
  if (!u.cham.includes(lop)) throw new Error('Tài khoản ' + u.email + ' chưa được giao chấm thi đua lớp ' + lop + '.');
  const dau = String(req.dau || ''), kieu = req.kieu === 'tuan' ? 'tuan' : 'ngay', ngay = Number(req.ngay), y = Number(namHoc.slice(0, 4));
  const d = new Date(dau + 'T00:00:00Z');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dau) || isNaN(d) || d.getUTCDay() !== 1 || dau < y + '-08-01' || dau > (y + 1) + '-05-31') throw new Error('Tuần chấm không hợp lệ.');
  if (kieu === 'ngay' && ![0, 1, 2, 3, 4].includes(ngay)) throw new Error('Ngày chấm không hợp lệ.');
  if (kieu === 'ngay') d.setUTCDate(d.getUTCDate() + ngay);
  if (d.toISOString().slice(0, 10) > isoHomNay_()) throw new Error('Không chấm trước cho ngày chưa đến.');
  const em = Object.entries(req.phieu || {});
  if (!em.length || em.length > 80 || em.some(([ten, v]) => !ten.trim() || ten.length > 80 || !/^([012]{4}|N)$/.test(v))) throw new Error('Phiếu chấm không hợp lệ.');
  const lock = khoaGhi_();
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
  } finally { doiNho_(tdNhom_(namHoc, lop)); lock.releaseLock(); }
  return { soEm: em.length };
}
