/**
 * BÀI KIỂM TRA CỦA HỌC SINH – tệp riêng trong dự án Apps Script (cạnh Code.gs, Config.gs, ChamBaiPDF.gs).
 * Cách cài: dự án Apps Script > dấu + > Tập lệnh > đặt tên BaiKiemTra > dán toàn bộ tệp này > Lưu,
 * thay Code.gs bằng bản có PHIEN_BAN từ 2026-12-26.1 rồi Triển khai > Quản lý triển khai > Sửa > Phiên bản mới.
 *
 * Quy định (nhà trường chốt 26/12/2026):
 *  - Tải lên: mọi người đã đăng nhập bằng email, và quản trị.
 *  - Xem, tải xuống mọi bài: quản trị và người được nhập điểm (Danh_Muc cột I), không theo phạm vi nhập điểm.
 *  - Xem, tải xuống có giới hạn: người tải lên (bài của mình), người được chỉ định (trang Phân quyền). Người khác không thấy bài.
 *  - Hết năm học (từ BKT_NGAY_LUU_TRU_ của năm sau): bài chuyển sang lưu trữ, chỉ quản trị xem, tải và bổ sung được.
 *  - Xoá: chỉ quản trị (tệp vào thùng rác Drive, xoá hẳn dòng trong trang BaiKiemTra; việc xoá được ghi ở De_NhatKy).
 *  - Nơi lưu: ĐỀ THI / Năm học ... / Bài kiểm tra / <lần kiểm tra>. Không chia sẻ công khai, không trả ID tệp cho web.
 *  - Tên tệp: [Lớp]_[Môn]_[Đợt]_[Mã HS hoặc STT].pdf, ví dụ 5A2_Toan_GK1_07.pdf, 5A2_Toan_KST10L1_07.pdf.
 * Dùng chung với Code.gs: xacThucToken_, vaiTro_, canQuanTri_, readDM_, boDau_, deCfg_, ghiNhatKyDe_, ss_.
 */
const BKT_SHEET_ = 'BaiKiemTra';
const BKT_COT_ = ['Mã', 'Năm học', 'Lớp', 'Khối', 'Môn', 'Lần kiểm tra', 'Mã HS/STT', 'Tên tệp', 'ID tệp', 'Dung lượng gốc (byte)',
  'Dung lượng lưu (byte)', 'Người tải', 'Email', 'Ngày tải', 'Trạng thái'];
const BKT_MB_ = 10;
const BKT_NGAY_LUU_TRU_ = '08-01'; // tháng-ngày: năm học 2026-2027 chuyển sang lưu trữ từ 01/8/2027
const BKT_KHOA_XEM_ = 'BKT_EMAIL_XEM';
const BKT_DA_LUU_ = 'Đã lưu', BKT_DA_XOA_ = 'Đã xoá', BKT_MAT_ = 'Không còn trên Drive';
// Phải giống BKT_MAU_TEN trong baikiemtra.js
const BKT_MAU_TEN_ = /^[A-Za-z0-9]{2,10}_[A-Za-z0-9]{2,40}_(?:KST(?:0[1-9]|1[0-2])L[1-9]|GK[12]|CK[12])_[A-Za-z0-9]{1,20}\.pdf$/;
const BKT_KY_HIEU_ = { 'Giữa kỳ I': 'GK1', 'Cuối kỳ I': 'CK1', 'Giữa kỳ II': 'GK2', 'Cuối kỳ II': 'CK2' };
const BKT_MON_THEM_ = ['Toán', 'Tiếng Việt', 'Tiếng Anh', 'Khoa học', 'Lịch sử và Địa lí', 'Tin học', 'Công nghệ'];

/** Các hành động của tệp này, Code.gs gộp vào danh sách routes. */
function bktRoutes_() {
  return { dsBaiKiemTra, themBaiKiemTra, layBaiKiemTra, xoaBaiKiemTra, dsQuyenXemBai, capNhatQuyenXemBai };
}

/* ---------- Người dùng và quyền xem ---------- */
function bktNguoiDung_(req) {
  if (!req.idToken) throw new Error('Cần đăng nhập Google bằng email để dùng mục Bài kiểm tra.');
  const u = xacThucToken_(req.idToken);
  return { ...u, vaiTro: vaiTro_(u.email) };
}
/** Người được chỉ định xem: mỗi dòng "email|môn|lớp"; môn, lớp rỗng = tất cả; lớp dạng "K5" = cả khối 5. */
function bktDsXem_() {
  let ds;
  try { ds = JSON.parse(PropertiesService.getScriptProperties().getProperty(BKT_KHOA_XEM_) || '[]'); } catch (e) { ds = []; }
  return (Array.isArray(ds) ? ds : []).map(khoa => {
    const [email, mon, lop] = String(khoa).split('|');
    return { khoa: String(khoa), email, mon: mon || '', lop: lop || '' };
  }).filter(p => p.email);
}
/** Năm học đã kết thúc (bài ở chế độ lưu trữ) chưa, theo ngày Việt Nam của máy chủ. */
function bktLuuTru_(namHoc) {
  const k = String(namHoc).match(/(\d{4})\s*$/);
  return !!k && isoHomNay_() >= k[1] + '-' + BKT_NGAY_LUU_TRU_;
}
/** Trả về hàm xét quyền xem từng bài (đọc danh sách chỉ định một lần). */
function bktLocQuyen_(u) {
  if (u.vaiTro === 'admin') return () => true;
  if (u.vaiTro === 'gv') return x => !bktLuuTru_(x.namHoc);
  const pv = bktDsXem_().filter(p => p.email === u.email);
  return x => !bktLuuTru_(x.namHoc) && (x.email === u.email
    || pv.some(p => (!p.mon || p.mon === x.mon) && (!p.lop || p.lop === x.lop || p.lop === 'K' + x.khoi)));
}

/* ---------- Trang tính ---------- */
function bktSheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName(BKT_SHEET_);
  if (!sh) {
    sh = ss.insertSheet(BKT_SHEET_);
    // Lưu dạng chữ: giữ số 0 ở đầu STT ("07"), không để "5E2" bị hiểu thành số
    sh.getRange(1, 1, sh.getMaxRows(), BKT_COT_.length).setNumberFormat('@');
    sh.getRange(1, 1, 1, BKT_COT_.length).setValues([BKT_COT_]).setFontWeight('bold').setBackground('#dbeafe');
    sh.setFrozenRows(1);
  }
  return sh;
}
function bktDoc_() {
  const sh = bktSheet_(), n = sh.getLastRow();
  if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, BKT_COT_.length).getDisplayValues().map((r, i) => ({
    dong: i + 2, ma: r[0], namHoc: r[1], lop: r[2], khoi: r[3], mon: r[4], dot: r[5], maHS: r[6], ten: r[7], id: r[8],
    truoc: Number(r[9]) || 0, sau: Number(r[10]) || 0, nguoi: r[11], email: r[12].toLowerCase(), ngay: r[13], trangThai: r[14]
  })).filter(x => x.ma && x.trangThai !== BKT_DA_XOA_);
}
/** Đổi trạng thái: tìm lại dòng theo mã trong khoá, vì số dòng thay đổi khi có người vừa xoá bài khác. */
function bktDatTrangThai_(x, tt) {
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    const d = bktDoc_().find(y => y.ma === x.ma);
    if (d) bktSheet_().getRange(d.dong, BKT_COT_.length).setValue(tt);
    SpreadsheetApp.flush();
  } finally { lock.releaseLock(); }
}
/** Xoá dòng của bài x, kèm các dòng "Đã xoá" mà bản trước còn để lại. Gọi khi đang giữ khoá. */
function bktXoaDong_(x) {
  const sh = bktSheet_(), n = sh.getLastRow();
  const v = sh.getRange(2, 1, n - 1, BKT_COT_.length).getDisplayValues();
  for (let i = v.length - 1; i >= 0; i--) { // từ dưới lên để số dòng phía trên không đổi
    if (v[i][0] === x.ma || v[i][BKT_COT_.length - 1] === BKT_DA_XOA_) sh.deleteRow(i + 2);
  }
  SpreadsheetApp.flush();
}

/* ---------- Kiểm tra dữ liệu ---------- */
const bktMon_ = () => [...new Set(readDM_().mon.concat(BKT_MON_THEM_))];

/** Lần kiểm tra → { ten: tên thư mục, kyHieu: phần [Đợt] của tên tệp }. Đợt Khảo sát phải kèm tháng và lần. */
function bktLan_(req) {
  const dot = String(req.dot || '');
  if (BKT_KY_HIEU_[dot]) return { ten: dot, kyHieu: BKT_KY_HIEU_[dot] };
  if (dot !== 'Khảo sát') throw new Error('Đợt kiểm tra không hợp lệ: ' + dot);
  const dm = readDM_(), thang = String(req.thang || ''), lan = String(req.lan || '');
  const t = thang.match(/(\d{1,2})$/), l = lan.match(/^Lần (\d)$/);
  if (!dm.thang.includes(thang) || !t) throw new Error('Cần chọn tháng khảo sát.');
  if (!dm.lan.includes(lan) || !l) throw new Error('Cần chọn lần khảo sát.');
  return { ten: `Khảo sát ${thang} - ${lan}`, kyHieu: 'KST' + t[1].padStart(2, '0') + 'L' + l[1] };
}
function bktThongTin_(req) {
  const dm = readDM_(), namHoc = String(req.namHoc || ''), mon = String(req.mon || '');
  const lop = dm.lop.find(l => l.lop === String(req.lop || ''));
  if (!dm.namHoc.includes(namHoc)) throw new Error('Năm học không có trong danh mục: ' + namHoc);
  if (!lop) throw new Error('Lớp không có trong danh mục: ' + (req.lop || '(chưa chọn)'));
  if (!bktMon_().includes(mon)) throw new Error('Môn không có trong danh mục: ' + (mon || '(chưa chọn)'));
  const lan = bktLan_(req), maHS = String(req.maHS || '').trim();
  const ten = [boDau_(lop.lop), boDau_(mon), lan.kyHieu, maHS].join('_') + '.pdf';
  if (!BKT_MAU_TEN_.test(ten)) {
    throw new Error(`Tên tệp "${ten}" không đúng mẫu [Lớp]_[Môn]_[Đợt]_[Mã HS hoặc STT].pdf (không dấu, không khoảng trắng).`);
  }
  return { namHoc, lop: lop.lop, khoi: (lop.khoi.match(/\d+/) || [lop.khoi])[0], mon, dot: lan.ten, maHS, ten };
}
/** Thư mục ĐỀ THI / Năm học ... / Bài kiểm tra / <lần kiểm tra> (tạo nếu chưa có) */
function bktThuMuc_(x) {
  const con = (cha, ten) => { const it = cha.getFoldersByName(ten); return it.hasNext() ? it.next() : cha.createFolder(ten); };
  let goc;
  try { goc = DriveApp.getFolderById(deCfg_().thuMuc); }
  catch (e) { throw new Error('Máy chủ không mở được thư mục ĐỀ THI trên Drive (' + e.message + ').'); }
  return con(con(con(goc, 'Năm học ' + x.namHoc), 'Bài kiểm tra'), x.dot);
}

/* ---------- API ---------- */
/** Danh sách bài của một năm học: CHỈ gồm bài người gọi được xem. */
function dsBaiKiemTra(req) {
  const u = bktNguoiDung_(req), duoc = bktLocQuyen_(u), nam = String(req.namHoc || '');
  const ds = bktDoc_().filter(x => x.namHoc === nam && duoc(x)).map(x => ({
    ma: x.ma, lop: x.lop, khoi: x.khoi, mon: x.mon, dot: x.dot, ten: x.ten, truoc: x.truoc, sau: x.sau,
    nguoi: x.nguoi, ngay: x.ngay, trangThai: x.trangThai, cuaToi: x.email === u.email }));
  return { ds: ds.reverse(), xoa: u.vaiTro === 'admin', xemHet: !!u.vaiTro, luuTru: bktLuuTru_(nam), mon: bktMon_(), toiDaMB: BKT_MB_, chiaPhan: true };
}

/** Lưu MỘT bài: req { namHoc, lop, mon, dot, thang, lan, maHS, b64, truoc }. Web đã nén PDF trước khi gửi. */
function themBaiKiemTra(req) {
  const u = bktNguoiDung_(req), x = bktThongTin_(req);
  if (u.vaiTro !== 'admin' && bktLuuTru_(x.namHoc)) throw new Error(`Năm học ${x.namHoc} đã kết thúc và chuyển sang lưu trữ, chỉ quản trị được bổ sung bài.`);
  const bytes = Utilities.base64Decode(String(req.b64 || ''));
  if (bytes.length > BKT_MB_ * 1024 * 1024) throw new Error(`Tệp sau khi nén vẫn vượt quá ${BKT_MB_} MB.`);
  if (bytes.slice(0, 5).map(b => String.fromCharCode(b)).join('') !== '%PDF-') throw new Error('Tệp không phải PDF hợp lệ.');
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    if (bktDoc_().some(d => d.trangThai === BKT_DA_LUU_ && d.namHoc === x.namHoc && d.ten.toLowerCase() === x.ten.toLowerCase())) {
      throw new Error(`Đã có bài ${x.ten} trong năm học ${x.namHoc}. Muốn thay, đề nghị quản trị xoá bài cũ trước.`);
    }
    const tep = bktThuMuc_(x).createFile(Utilities.newBlob(bytes, 'application/pdf', x.ten));
    const ma = Utilities.getUuid(), ngay = Utilities.formatDate(new Date(), CFG.TIME_ZONE, 'yyyy-MM-dd HH:mm');
    try {
      const sh = bktSheet_(), dong = sh.getLastRow() + 1;
      if (dong > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 200);
      sh.getRange(dong, 1, 1, BKT_COT_.length).setNumberFormat('@').setValues([[ma, x.namHoc, x.lop, x.khoi, x.mon, x.dot, x.maHS, x.ten,
        tep.getId(), String(Number(req.truoc) || bytes.length), String(bytes.length), u.ten || u.email, u.email, ngay, BKT_DA_LUU_]]);
      SpreadsheetApp.flush();
    } catch (e) { tep.setTrashed(true); throw e; } // không để tệp mồ côi trên Drive
    ghiNhatKyDe_(u, 'Tải bài lên', x.ten, `${x.namHoc}, ${x.dot}`);
    return { ma, ten: x.ten };
  } finally { lock.releaseLock(); }
}

/** Tìm bài và kiểm tra quyền xem. Không có quyền thì trả lời như không tồn tại. */
function bktTim_(req, u) {
  const x = bktDoc_().find(d => d.ma === String(req.ma || ''));
  if (!x || !bktLocQuyen_(u)(x)) throw new Error('Không tìm thấy bài kiểm tra hoặc bạn không có quyền xem.');
  return x;
}
/** Đọc một đoạn của tệp Drive bằng yêu cầu Range; trả về null nếu Drive không trả đúng đoạn. */
function bktDocDoan_(id, tu, den) {
  const r = UrlFetchApp.fetch('https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(id) + '?alt=media&supportsAllDrives=true',
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken(), Range: `bytes=${tu}-${den}` }, muteHttpExceptions: true });
  if (r.getResponseCode() !== 206) return null;
  const b = r.getContent();
  return b.length === den - tu + 1 ? b : null;
}
/** Nội dung một bài (dùng cho cả Xem và Tải xuống).
 * req.soPhan > 1: chỉ trả phần thứ req.phan (từ 0), web gọi các phần song song cho nhanh. Mỗi phần đều kiểm tra quyền;
 * riêng phần 0 kiểm tra tệp còn trên Drive và ghi nhật ký. */
function layBaiKiemTra(req) {
  const u = bktNguoiDung_(req), x = bktTim_(req, u);
  const n = Math.min(8, Math.floor(Number(req.soPhan)) || 1), i = Math.floor(Number(req.phan)) || 0;
  if (i < 0 || i >= n) throw new Error('Phần tệp không hợp lệ.');
  const doan = () => {
    const co = Math.ceil(x.sau / n), b = bktDocDoan_(x.id, i * co, Math.min(x.sau, (i + 1) * co) - 1);
    if (!b) throw new Error('Không đọc được từng phần của tệp.');
    return { ten: x.ten, phan: i, b64: Utilities.base64Encode(b) };
  };
  if (i > 0) return doan();
  let tep = null;
  try { tep = DriveApp.getFileById(x.id); } catch (e) { /* đã bị xoá hẳn hoặc mất quyền */ }
  if (!tep || tep.isTrashed()) {
    bktDatTrangThai_(x, BKT_MAT_);
    throw new Error(`Tệp ${x.ten} không còn trên Drive. Liên hệ quản trị.`);
  }
  if (x.trangThai === BKT_MAT_) bktDatTrangThai_(x, BKT_DA_LUU_); // tệp đã được khôi phục từ thùng rác
  const kq = n > 1 ? doan() : { ten: x.ten, b64: Utilities.base64Encode(tep.getBlob().getBytes()) };
  ghiNhatKyDe_(u, req.xem ? 'Xem bài' : 'Tải bài xuống', x.ten, x.namHoc);
  return kq;
}
function xoaBaiKiemTra(req) {
  const u = bktNguoiDung_(req);
  if (u.vaiTro !== 'admin') throw new Error('Chỉ quản trị mới được xoá bài kiểm tra.');
  const lock = LockService.getScriptLock(); lock.waitLock(30000);
  try {
    const x = bktTim_(req, u);
    let tep = null;
    try { tep = DriveApp.getFileById(x.id); } catch (e) { /* tệp đã bị xoá tay */ }
    if (tep) tep.setTrashed(true); // không xoá được thì báo lỗi, không ghi là đã xoá
    bktXoaDong_(x);
    ghiNhatKyDe_(u, 'Xoá bài', x.ten, `${x.namHoc}, ${x.dot}, người tải: ${x.email}`);
  } finally { lock.releaseLock(); }
  return { ma: req.ma };
}

/* ---------- API: người được chỉ định xem (chỉ quản trị) ---------- */
function dsQuyenXemBai(req) {
  canQuanTri_(req);
  return { ds: bktDsXem_(), mon: bktMon_(), lop: readDM_().lop.map(l => l.lop) };
}
/** thaoTac 'them': { emails, mon, lop }; 'xoa': { khoa } */
function capNhatQuyenXemBai(req) {
  const u = canQuanTri_(req);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    let ds = bktDsXem_().map(p => p.khoa), moTa;
    if (req.thaoTac === 'them') {
      const emails = [].concat(req.emails || []).map(e => String(e).trim().toLowerCase()).filter(Boolean);
      const mon = String(req.mon || ''), lop = String(req.lop || '');
      if (!emails.length || emails.some(e => !/^[^\s@,;|]+@[^\s@,;|]+\.[^\s@,;|]+$/.test(e))) throw new Error('Email không hợp lệ.');
      if (mon && !bktMon_().includes(mon)) throw new Error('Môn không có trong danh mục: ' + mon);
      if (lop && !/^K[1-5]$/.test(lop) && !readDM_().lop.some(l => l.lop === lop)) throw new Error('Lớp không có trong danh mục: ' + lop);
      moTa = emails.map(e => [e, mon, lop].join('|'));
      ds = [...new Set(ds.concat(moTa))];
    } else if (req.thaoTac === 'xoa') {
      moTa = [String(req.khoa || '')];
      ds = ds.filter(k => k !== moTa[0]);
    } else throw new Error('Thao tác không hợp lệ.');
    const giaTri = JSON.stringify(ds);
    if (giaTri.length > 8500) throw new Error('Danh sách người được xem đã quá dài. Hãy xoá bớt các dòng cũ.');
    PropertiesService.getScriptProperties().setProperty(BKT_KHOA_XEM_, giaTri);
    ghiNhatKyDe_(u, (req.thaoTac === 'them' ? 'Thêm' : 'Xoá') + ' quyền xem bài', '', moTa.join(', '));
  } finally { lock.releaseLock(); }
  return dsQuyenXemBai(req);
}
