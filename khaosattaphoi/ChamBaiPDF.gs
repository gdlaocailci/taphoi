/**
 * CHẤM BÀI TỪ PDF — máy chủ (Google Apps Script), tệp thứ ba của dự án "KHẢO SÁT HỌC SINH".
 *
 * CÁCH GẮN VÀO DỰ ÁN:
 *  1) Tạo tệp ChamBaiPDF.gs (hoặc mở tệp đã có), dán đè toàn bộ nội dung tệp này.
 *     Cập nhật chỉ tệp này (đổi model, quy tắc chấm) thì KHÔNG cần sửa Code.gs, KHÔNG đổi PHIEN_BAN; sang bước 4.
 *  2) Chỉ khi gắn lần đầu — trong Code.gs thêm 4 tên vào cuối danh sách routes (sau taiDeKiemTra):
 *         ..., taiDeKiemTra, chamBaiPDF, quyenChamBai, dsQuyenChamBai, capNhatQuyenChamBai };
 *  3) Cài đặt dự án > Thuộc tính tập lệnh: thêm MỘT trong hai khoá
 *         ANTHROPIC_API_KEY   (dùng Claude)   — tuỳ chọn ANTHROPIC_MODEL, mặc định 'claude-sonnet-5-5'
 *         GEMINI_API_KEY      (dùng Gemini)   — tuỳ chọn GEMINI_MODEL,    mặc định 'gemini-3.6-flash' (để trống GEMINI_MODEL là tốt nhất)
 *     Có cả hai thì dùng Claude; Claude lỗi (hết tiền, quá tải...) thì tự chuyển sang Gemini. Không dán khoá vào mã nguồn hay đưa lên GitHub.
 *     Một lượt chấm cả lớp dùng MỘT AI: web gửi lại uuTienAI (AI đã lập biểu điểm) cho mọi phần, chỉ khi AI đó lỗi mới chuyển AI kia.
 *     Quy tắc chấm từng môn nằm ở trang tính "Quy tắc chấm" (tự tạo ở lần mở hộp chấm bài đầu tiên), sửa ở đó, không sửa trong mã.
 *  4) Triển khai > Quản lý triển khai > biểu tượng bút chì > Phiên bản mới > Triển khai (giữ nguyên URL).
 */

var CHAM_BAI_TOI_DA_BYTE = 12 * 1024 * 1024; // sau khi giải mã base64
// Model Gemini mặc định. gemini-2.5-flash đã ngừng cấp cho tài khoản mới (12/2026). Dùng bản Flash (không Lite) vì cần đọc chữ viết tay.
// gemini-3.5-flash nay được Google tự chuyển sang gemini-3.6-flash nên ghi thẳng tên này.
var CB_GEMINI_MAC_DINH = 'gemini-3.6-flash';
// Model dự phòng khi tài khoản chưa dùng được model mặc định (bản Lite đọc chữ viết tay kém hơn, chỉ dùng khi bắt buộc).
var CB_GEMINI_DU_PHONG = 'gemini-3.5-flash-lite';
// Hạt giống cố định cho Gemini: cùng đầu vào thì kết quả ổn định hơn (Gemini 3 không nên hạ temperature).
var CB_GEMINI_SEED = 2018;
// Biểu điểm chuẩn lập từ đáp án được giữ trong bộ nhớ đệm 6 giờ (giới hạn của CacheService), web giữ thêm ở máy.
var CB_BIEU_DIEM_GIAY = 21600;
// Mức chấm: đổi khi đổi quy tắc chấm để biểu điểm cũ trong bộ nhớ đệm không còn được dùng.
// Số bản của tệp này, web đòi đúng bản trở lên mới cho chấm (CB_BAN_CAN trong chambai.js). Tăng khi web cần chức năng mới ở đây.
var CB_BAN = 3;
var CB_MUC_CHAM = 'trinh-bay-4';
// Số token tối đa AI được trả lời một đoạn. Sonnet 5.x tự "suy nghĩ" và phần suy nghĩ cũng tính vào đây,
// 16000 như trước dễ bị cắt dở khi đoạn có nhiều bài -> mất cả đoạn. Bị cắt thì web tự chia đôi đoạn chấm lại.
var CB_TOI_DA_TOKEN = 32000;
// Trừ điểm trình bày, chữ viết, sạch sẽ: AI chọn mức 0–4 theo mô tả trong CB_LENH_THEM, MÁY trừ theo bảng này
// (thang 10, quy đổi theo thang của đề, làm tròn 0,25), một lần cho cả bài, tối đa 1 điểm.
var CB_TRU_TRINH_BAY = [0, 0.25, 0.5, 0.75, 1];
// Thông báo khi câu trả lời của AI bị cắt dở. Web nhận ra cụm "bị cắt dở" để tự chia đôi đoạn rồi chấm lại.
var CB_LOI_CAT = 'AI trả lời bị cắt dở (đoạn có nhiều bài), hệ thống sẽ chia nhỏ đoạn để chấm lại.';

/* Quy tắc chia điểm dùng chung cho bước lập biểu điểm và bước chấm (giữ giống hệt nhau để kết quả ổn định). */
var CB_QUY_TAC_CHIA =
    '- Cách chia điểm trong một câu: nếu đáp án/biểu điểm đã ghi điểm từng phần thì theo đúng biểu điểm. Nếu chỉ ghi điểm cả câu thì chia đều cho các phần (mỗi ý / mỗi phép tính / mỗi bước giải) và làm tròn đến 0,25. Nếu đáp án không ghi điểm câu thì chia đều thang điểm cho các câu, làm tròn đến 0,25, câu cuối nhận phần còn lại để tổng đúng thang.\n'
  + '- Môn Toán, câu tính (đặt tính rồi tính, tính nhẩm, điền số): mỗi phép tính là một phần.\n'
  + '- Môn Toán, bài toán có lời văn: mỗi bước giải gồm câu lời giải + phép tính + kết quả + danh số (đơn vị); đáp số là một phần riêng nếu biểu điểm có. Nếu biểu điểm không ghi thì danh số 0,25 điểm và câu lời giải 0,25 điểm (không quá một nửa điểm của bước), phần còn lại là phép tính và kết quả.\n'
  + '- Câu TỰ LUẬN: mỗi Ý trong đáp án là một phần; đáp án không chia điểm ý thì chia đều điểm câu cho các ý.\n';

/* Lược đồ JSON bắt buộc cho câu trả lời của Claude (structured outputs): AI không thể bỏ trường hay trả sai kiểu. */
function cbDoiTuong_(p) { return { type: 'object', additionalProperties: false, required: Object.keys(p), properties: p }; }
var CB_LD_TRINH_BAY = cbDoiTuong_({ muc: { type: 'integer' }, lyDo: { type: 'string' } }), CB_LD_CHU = { type: 'array', items: { type: 'string' } };
/* Các mục chấm chung cả bài (theo skill nhà trường cập nhật 29/12/2026), dùng cho cả hai cách chấm. */
var CB_LENH_THEM = '- trinhBay: xét trình bày, chữ viết, sạch sẽ của TOÀN BÀI, chọn đúng một muc (máy tự trừ điểm một lần theo mức, KHÔNG trừ thêm ở từng câu); lyDo ghi ngắn, mức 0 thì lyDo = "":\n'
  + '   0 = sạch sẽ, chữ rõ ràng, đều nét, ít tẩy xoá. 1 = tẩy xoá nhẹ, sửa vài chỗ hoặc chữ chưa đều, lệch dòng rải rác nhưng vẫn gọn, dễ đọc. 2 = tẩy xoá nhiều, trình bày thiếu cân đối hoặc chữ cẩu thả ở nhiều đoạn. 3 = bài bẩn, lem mực nhiều, gạch xoá chằng chịt, khó theo dõi thứ tự làm bài. 4 = rất bẩn, tẩy xoá quá nhiều, rối rắm, chữ rất cẩu thả khiến người chấm khó đọc.\n'
  + '   Vết mờ, bóng, lệch do máy quét không phải lỗi của học sinh.\n'
  + '- loiChinhTa: từng lỗi chính tả (âm đầu, vần, dấu thanh, viết hoa) dạng "từ viết sai → từ đúng", lỗi lặp lại chỉ ghi một lần; môn khác Tiếng Việt chỉ ghi lỗi đáng chú ý. Không có thì [].\n'
  + '- canXemLai: BẮT BUỘC ghi mọi chỗ chưa chắc chắn, mỗi mục gồm vị trí (câu, ý, trang) và lý do: chữ mờ, tẩy xoá đè, dễ nhầm ký tự; họ tên mờ, thiếu dấu, nghi đọc nhầm; bài ở ranh giới đúng/sai, viết dở, cách làm khác đáp án; nghi thiếu trang, sót câu, không khớp đề. Bài rõ ràng thì [].\n'
  + '- nhanXet: lời nhận xét 10 đến 15 từ theo Thông tư 27, gọi học sinh là "Bạn", nêu điểm làm tốt và một điều chính cần sửa; động viên, không chê bai, không so sánh với bạn khác.\n';
var CB_LUOC_DO_CHAM = cbDoiTuong_({
  ketQua: { type: 'array', items: cbDoiTuong_({
    hoTenDoc: { type: 'string' }, trangDau: { type: 'integer' },
    diem: { anyOf: [{ type: 'number' }, { type: 'null' }] },
    chiTiet: { type: 'array', items: cbDoiTuong_({
      cau: { type: 'string' }, diemToiDa: { type: 'number' }, diem: { type: 'number' },
      tru: { type: 'array', items: cbDoiTuong_({ phan: { type: 'string' }, lyDo: { type: 'string' }, diemTru: { type: 'number' } }) }
    }) },
    doTinCay: { type: 'string', enum: ['cao', 'trungbinh', 'thap'] }, baiDo: { type: 'boolean' }, ghiChu: { type: 'string' },
    trinhBay: CB_LD_TRINH_BAY, loiChinhTa: CB_LD_CHU, canXemLai: CB_LD_CHU, nhanXet: { type: 'string' }
  }) },
  canhBao: { type: 'string' }
});
/* Chấm theo biểu điểm: AI chỉ CHÉP LẠI điều học sinh viết và KẾT LUẬN từng phần; máy chủ tự cộng điểm.
 * Bỏ hẳn việc AI tự tính điểm (nguồn sai số lớn nhất: cộng nhầm, trừ hai lần, quên phần). */
var CB_KET_LUAN = ['dung', 'mot_phan', 'sai', 'bo_trong', 'khong_doc_duoc'];
var CB_LUOC_DO_CHAM_BD = cbDoiTuong_({
  ketQua: { type: 'array', items: cbDoiTuong_({
    stt: { type: 'integer' }, hoTenDoc: { type: 'string' }, trangDau: { type: 'integer' },
    chiTiet: { type: 'array', items: cbDoiTuong_({
      cau: { type: 'string' },
      phan: { type: 'array', items: cbDoiTuong_({
        ten: { type: 'string' }, hsViet: { type: 'string' },
        ketLuan: { type: 'string', enum: CB_KET_LUAN }, lyDo: { type: 'string' }
      }) }
    }) },
    doTinCay: { type: 'string', enum: ['cao', 'trungbinh', 'thap'] }, baiDo: { type: 'boolean' }, ghiChu: { type: 'string' },
    trinhBay: CB_LD_TRINH_BAY, loiChinhTa: CB_LD_CHU, canXemLai: CB_LD_CHU, nhanXet: { type: 'string' }
  }) },
  canhBao: { type: 'string' }
});
/* Bản đồ trang: mỗi trang của tệp là đầu bài của em nào, trang tiếp, hay trang trắng. */
var CB_LUOC_DO_BAN_DO = cbDoiTuong_({
  trang: { type: 'array', items: cbDoiTuong_({
    so: { type: 'integer' }, coKhungTen: { type: 'boolean' }, loai: { type: 'string', enum: ['dau_bai', 'tiep', 'trong'] },
    hoTen: { type: 'string' }, lop: { type: 'string' }, noiDung: { type: 'string' }
  }) },
  canhBao: { type: 'string' }
});
var CB_LUOC_DO_BIEU_DIEM = cbDoiTuong_({
  bieuDiem: { type: 'array', items: cbDoiTuong_({
    cau: { type: 'string' }, diemToiDa: { type: 'number' },
    phan: { type: 'array', items: cbDoiTuong_({ ten: { type: 'string' }, diem: { type: 'number' } }) }
  }) },
  canhBao: { type: 'string' }
});

/* ---------- Quyền dùng Chấm bài AI ----------
 * Quản trị: luôn được dùng. Giáo viên nhập điểm: chỉ khi quản trị tích "Chấm bài AI" cho email đó
 * ở trang Phân quyền. Danh sách lưu ở Thuộc tính tập lệnh CHAM_BAI_EMAILS (mảng JSON email),
 * không đụng tới các cột của Danh_Muc. Email bị xoá khỏi danh sách nhập điểm thì cũng mất quyền này. */
var CB_KHOA_QUYEN = 'CHAM_BAI_EMAILS';
function dsEmailChamBai_() {
  try { var a = JSON.parse(PropertiesService.getScriptProperties().getProperty(CB_KHOA_QUYEN) || '[]'); return Array.isArray(a) ? a : []; }
  catch (e) { return []; }
}
function duocChamBai_(email) {
  var vt = vaiTro_(email);
  return vt === 'admin' || (vt === 'gv' && dsEmailChamBai_().indexOf(String(email).toLowerCase()) >= 0);
}
/** API: người đang đăng nhập có được dùng Chấm bài AI không (web dùng để hiện/ẩn nút). */
function quyenChamBai(b) {
  var u = xacThucToken_(b.idToken);
  return { duoc: duocChamBai_(u.email) };
}
/** API (quản trị): danh sách email giáo viên được tích Chấm bài AI. */
function dsQuyenChamBai(b) {
  canQuanTri_(b);
  return { emails: dsEmailChamBai_() };
}
/** API (quản trị): tích / bỏ tích Chấm bài AI cho email. b.thaoTac = 'them' | 'xoa', b.emails = [...] */
function capNhatQuyenChamBai(b) {
  var u = canQuanTri_(b);
  var emails = [].concat(b.emails || []).map(function (x) { return String(x).trim().toLowerCase(); }).filter(Boolean);
  if (!emails.length) throw new Error('Chưa chọn email.');
  if (b.thaoTac !== 'them' && b.thaoTac !== 'xoa') throw new Error('Thao tác không hợp lệ.');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var ds = dsEmailChamBai_(), truoc = ds.length;
    if (b.thaoTac === 'them') emails.forEach(function (e) { if (ds.indexOf(e) < 0) ds.push(e); });
    else ds = ds.filter(function (e) { return emails.indexOf(e) < 0; });
    PropertiesService.getScriptProperties().setProperty(CB_KHOA_QUYEN, JSON.stringify(ds));
    try { // ghi nhật ký như các thao tác phân quyền khác; lỗi ghi nhật ký không làm hỏng thao tác chính
      var sh = ss_().getSheetByName(CFG.SHEET.NHAT_KY);
      if (sh) sh.appendRow([Utilities.formatDate(new Date(), CFG.TIME_ZONE, 'dd/MM/yyyy HH:mm'), '', '', '', '', '',
        (b.thaoTac === 'them' ? 'Cho phép' : 'Bỏ') + ' Chấm bài AI: ' + emails.join(', '), 'Phân quyền', u.email]);
    } catch (e) { /* bỏ qua */ }
    return { thayDoi: Math.abs(ds.length - truoc), emails: ds };
  } finally { lock.releaseLock(); }
}

/* ---------- Trang tính "Quy tắc chấm" (skill của AI chấm bài) ----------
 * Mỗi môn một dòng: cột A tên môn, cột B quy tắc viết bằng lời. Dòng "Tất cả các môn" áp dụng cho mọi môn.
 * Sửa trên trang tính là có hiệu lực ngay ở lần chấm sau, không cần sửa mã hay triển khai lại. Để trống ô = không thêm quy tắc.
 * Trang được tạo kèm nội dung gợi ý khi có người mở hộp chấm bài lần đầu. */
var CB_SHEET_QUY_TAC = 'Quy tắc chấm', CB_QT_CHUNG = 'Tất cả các môn', CB_QT_TOI_DA = 6000;
var CB_QT_MAU = {
  'Tất cả các môn': '- Làm đến đâu được điểm đến đó: chỉ trừ phần sai, không trừ cả câu.\n'
    + '- Phần bỏ trống không có điểm. Không cho điểm vì đoán em có thể biết làm.\n'
    + '- Không nâng điểm để khích lệ.\n'
    + '- Cách giải khác đáp án nhưng đúng và phù hợp lớp học: cho đủ điểm và ghi vào mục cần xem lại nếu cần giáo viên xác nhận.\n'
    + '- Trung thực với đáp án: không suy diễn ý học sinh chưa viết, không tự nới lỏng hoặc siết chặt tiêu chí ngoài biểu điểm.\n'
    + '- Sai ở bước trước nhưng các bước sau làm đúng cách: chỉ trừ ở bước sai, trừ khi biểu điểm quy định khác.\n'
    + '- Sai hoặc thiếu đơn vị, danh số mà biểu điểm không quy định: trừ 0,25 điểm.\n'
    + '- Chữ không đọc được: không đoán, ghi rõ câu, số trang và lý do ở mục cần xem lại.\n'
    + '- Xem hết mọi trang của em, vì bài có thể làm không theo thứ tự hoặc viết tiếp ở trang khác.',
  'Toán': '- Tự tính lại từng phép tính, đối chiếu từng bước với bài làm rồi mới kết luận.',
  'Tiếng Việt': '- Chấm theo từng yêu cầu của đề: nội dung, bố cục, dùng từ, đặt câu, chính tả.\n'
    + '- Một lỗi chính tả lặp lại chỉ tính một lần, trừ khi biểu điểm quy định khác.'
};
function cbKhoaMon_(s) { return String(s || '').normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase(); }
function cbTaoSheetQuyTac_() {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var sh = ss_().getSheetByName(CB_SHEET_QUY_TAC);
    if (sh) return sh;
    var mon = readDM_().mon.concat(typeof BKT_MON_THEM_ !== 'undefined' ? BKT_MON_THEM_ : []), co = {};
    var dong = [CB_QT_CHUNG].concat(mon).filter(function (m) { var k = cbKhoaMon_(m); return k && !co[k] && (co[k] = true); })
      .map(function (m) { return [m, CB_QT_MAU[m] || '']; });
    sh = ss_().insertSheet(CB_SHEET_QUY_TAC);
    // Định dạng chữ: quy tắc bắt đầu bằng dấu "-" không bị hiểu thành công thức
    sh.getRange(1, 1, sh.getMaxRows(), 2).setNumberFormat('@').setWrap(true).setVerticalAlignment('top');
    sh.getRange(1, 1, dong.length + 1, 2).setValues([['Môn', 'Quy tắc chấm (AI đọc trước khi chấm)']].concat(dong));
    sh.getRange(1, 1, 1, 2).setFontWeight('bold').setBackground('#dbeafe');
    sh.setFrozenRows(1); sh.setColumnWidth(1, 170); sh.setColumnWidth(2, 760);
    SpreadsheetApp.flush();
    return sh;
  } finally { lock.releaseLock(); }
}
/** Quy tắc áp dụng cho một môn: dòng "Tất cả các môn" rồi tới dòng của môn. Chưa có trang tính thì trả ''. */
function cbQuyTac_(mon) {
  var sh = ss_().getSheetByName(CB_SHEET_QUY_TAC);
  if (!sh || sh.getLastRow() < 2) return '';
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getDisplayValues();
  var chu = [CB_QT_CHUNG, mon].map(function (m) {
    return v.filter(function (r) { return cbKhoaMon_(r[0]) === cbKhoaMon_(m) && r[1].trim(); }).map(function (r) { return r[1].trim(); }).join('\n');
  }).filter(Boolean).join('\n');
  if (chu.length > CB_QT_TOI_DA) throw new Error('Quy tắc chấm môn ' + mon + ' quá dài: ' + chu.length + ' ký tự, tối đa ' + CB_QT_TOI_DA + '. Rút gọn trong trang tính "' + CB_SHEET_QUY_TAC + '".');
  return chu;
}
function cbLenhQuyTac_(mon) {
  var chu = cbQuyTac_(mon);
  return chu ? 'QUY TẮC CHẤM CỦA NHÀ TRƯỜNG (khác các quy tắc ở trên thì theo quy tắc này; vẫn dùng đúng biểu điểm và trả đúng mẫu JSON):\n' + chu + '\n' : '';
}
/** Web hỏi trước khi chấm: hiện quy tắc cho giáo viên xem; ma đổi khi quy tắc đổi, để không dùng lại biểu điểm đã lưu theo quy tắc cũ. */
function quyTacChamBai_(b, email) {
  var sh = ss_().getSheetByName(CB_SHEET_QUY_TAC) || cbTaoSheetQuyTac_(), chu = cbQuyTac_(b.mon);
  return { ban: CB_BAN, chu: chu, ma: chu ? Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, chu, Utilities.Charset.UTF_8)).slice(0, 16) : '',
    link: vaiTro_(email) === 'admin' ? ss_().getUrl() + '#gid=' + sh.getSheetId() : '' };
}

function chamBaiPDF(b) {
  const u = xacThucToken_(b.idToken);
  if (!vaiTro_(u.email)) throw new Error('Tài khoản ' + u.email + ' chưa được cấp quyền nhập điểm. Liên hệ quản trị để thêm email vào Danh_Muc.');
  if (!duocChamBai_(u.email)) throw new Error('Tài khoản ' + u.email + ' chưa được cấp quyền Chấm bài AI. Liên hệ quản trị để được tích quyền ở trang Phân quyền.');
  if (b && b.cheDo === 'quyTac') return quyTacChamBai_(b, u.email);
  if (b && b.cheDo === 'bieuDiem') return lapBieuDiemChamBai_(b);
  if (b && b.cheDo === 'banDo') return banDoTrangChamBai_(b);
  if (!b || !b.dapAn || !b.baiLam || !b.dapAn.data || !b.baiLam.data) throw new Error('Thiếu file đáp án hoặc file bài làm.');
  if (b.dapAn.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE || b.baiLam.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE) throw new Error('Đoạn bài làm quá lớn, hãy tách nhỏ file.');
  var thang = Number(b.thangDiem) || 10;
  var dsTen = (b.dsHocSinh || []).slice(0, 80).map(String);
  var bieuDiem = chuoiBieuDiem_(b.bieuDiem);
  // Có biểu điểm chuẩn: AI kết luận từng phần, máy tự cộng điểm (chính xác và ổn định hơn để AI tự tính)
  if (bieuDiem) return chamTheoBieuDiem_(b, thang, dsTen);
  var lenh = 'Bạn là giáo viên tiểu học đang chấm bài kiểm tra môn ' + String(b.mon || '') + ', lớp ' + String(b.lop || '') + '.\n'
    + 'Tài liệu thứ nhất là ĐÁP ÁN / HƯỚNG DẪN CHẤM. Tài liệu thứ hai là BÀI LÀM của cả lớp: mỗi học sinh vài trang, được chụp hoặc scan lần lượt, tên học sinh ghi trên đầu bài.\n'
    + 'Với MỖI học sinh: đọc tên ghi trên bài, chấm từng câu đúng theo đáp án, cộng điểm trên thang ' + thang + ' điểm (nếu đáp án có điểm từng câu thì dùng điểm đó, nếu không thì chia đều).\n'
    + 'Quy tắc bắt buộc:\n'
    + '- MỨC CHẤM: chấm KHÁCH QUAN, ĐÚNG ĐÁP ÁN như giáo viên chấm thật: không nương tay, cũng không khắt khe hơn đáp án. Phần nào học sinh viết ĐÚNG đáp án thì được đủ điểm phần đó; phần sai, thiếu, bỏ trắng thì không được điểm phần đó. Không tự sửa giúp, không "hiểu ngầm" điều học sinh không viết.\n'
    + '- ĐỌC BÀI: bài là chữ viết tay của học sinh tiểu học (nét chữ, chữ số còn non, viết hơi lệch dòng). Đọc kỹ và đọc theo cách hợp lý nhất; đọc được thì chấm theo nội dung đó, KHÔNG trừ điểm vì chữ xấu. Chỉ coi là "không đọc được" khi thật sự không nhận ra: khi đó phần đó không được điểm, ghi tru với lyDo "không đọc được", đặt doTinCay = "thap" để giáo viên xem lại.\n'
    + '- Đối chiếu từng phần: đọc đúng chữ/số học sinh viết rồi so với ĐÁP ÁN ĐÚNG ở Tài liệu 1. Số, kết quả, đơn vị phải đúng giá trị; trắc nghiệm phải khoanh/chọn đúng MỘT phương án đúng (chọn nhiều phương án, hoặc tẩy xoá mà không xác định được phương án cuối cùng thì phần đó 0 điểm); điền từ/nối/đúng-sai chấm từng chỗ, sai chỗ nào mất điểm chỗ đó.\n'
    + '- Chỗ học sinh đã gạch/tẩy rồi viết lại mà đọc rõ đáp án cuối cùng thì chấm theo đáp án cuối cùng như bình thường, KHÔNG tự trừ điểm trong chiTiet.\n'
    + CB_LENH_THEM
    + '- Chỉ chấm theo đáp án được cung cấp; không tự thêm tiêu chí. Luôn dùng đúng các quy tắc này để chấm lại lần nữa vẫn ra cùng điểm.\n'
    + '- Mỗi học sinh đúng một mục, theo thứ tự xuất hiện trong file. Không bỏ sót, không bịa học sinh. Trang không có tên nhưng rõ ràng là đầu một bài mới (đề bắt đầu lại từ Câu 1/phần đầu đề) thì vẫn là một học sinh mới: hoTenDoc = "" và ghi "không thấy tên" vào ghiChu, vẫn chấm điểm.\n'
    + (bieuDiem ? '- BIỂU ĐIỂM CHUẨN (đã lập sẵn từ đáp án, dùng chung cho mọi phần và mọi lần chấm của đề này): ' + bieuDiem + '\n'
      + '  Chấm ĐÚNG theo biểu điểm chuẩn: chiTiet có đúng các câu này, cau ghi đúng mã câu, diemToiDa và điểm từng phần đúng như biểu điểm; KHÔNG tự chia lại điểm. Mỗi lần trừ ghi phan đúng tên phần trong biểu điểm, diemTru không vượt điểm của phần đó.\n'
      + '  Biểu điểm chuẩn chỉ dùng để CHIA ĐIỂM. Đáp án đúng luôn lấy từ Tài liệu 1; nếu nội dung ghi trong biểu điểm khác Tài liệu 1 thì theo Tài liệu 1.\n' : '')
    + '- Nếu tên đọc được trùng với một tên trong danh sách lớp dưới đây thì ghi đúng tên trong danh sách vào hoTenDoc; nếu không thì ghi nguyên văn tên đọc được.\n'
    + '- Không đọc được tên hoặc không chấm được thì diem = null và nêu lý do trong ghiChu.\n'
    + '- Câu TỰ LUẬN (trả lời bằng câu/đoạn văn, bài giải, giải thích): chấm theo từng Ý trong đáp án, mỗi ý đúng được điểm của ý đó; cho điểm từng phần, không cho điểm tối đa khi mới đúng một phần ý. Ý nêu chung chung, thiếu nội dung chính, sai kiến thức hoặc lạc đề thì không được điểm ý đó; ý đúng một phần thì chỉ được một phần điểm ý (bội 0,25). Nếu đáp án không chia điểm ý thì chia đều điểm câu cho các ý.\n'
    + '- Tự luận: chấp nhận cách diễn đạt khác của học sinh nếu ĐÚNG Ý theo đáp án; không đòi giống từng chữ. Trong chiTiet không trừ điểm vì chữ xấu, gạch xoá (đã tính riêng ở trinhBay) hay lỗi chính tả nhẹ không làm sai từ cần trả lời (sai chính tả ở chính từ/tiếng đáp án yêu cầu, hoặc làm đổi nghĩa, thì phần đó sai), trừ khi đáp án có tiêu chí riêng về chính tả/trình bày/chữ viết thì chấm đúng tiêu chí đó. Không cho điểm ý mà học sinh không viết, không tự thêm ý ngoài đáp án.\n'
    + '- NGUYÊN TẮC "LÀM ĐẾN ĐÂU ĐƯỢC ĐIỂM ĐẾN ĐÓ": với mỗi câu, trước hết xác định điểm tối đa (diemToiDa) rồi CHIA điểm câu đó thành các PHẦN theo đáp án/biểu điểm (mỗi ý, mỗi phép tính, mỗi bước giải, đáp số...). Học sinh làm đúng phần nào được điểm phần đó. Chỉ TRỪ điểm của đúng phần bị lỗi, không trừ cả câu, không trừ phần làm đúng. Mỗi lần trừ ghi vào "tru" của câu đó: phan (phần nào), lyDo (lỗi gì), diemTru. diem của câu = diemToiDa trừ tổng diemTru; câu bỏ trắng thì diem = 0 và ghi một mục tru bằng cả diemToiDa (lyDo "không làm").\n'
    + (bieuDiem ? '' : CB_QUY_TAC_CHIA) + '- Tự chia điểm là việc bình thường, KHÔNG ghi gì về việc này vào canhBao hay ghiChu.\n'
    + '- Môn Toán, câu tính (đặt tính rồi tính, tính nhẩm, điền số): mỗi phép tính là một phần; sai kết quả phép nào chỉ mất điểm phép đó.\n'
    + '- Môn Toán, bài toán có lời văn: mỗi bước giải gồm câu lời giải + phép tính + kết quả + danh số (đơn vị); đáp số là một phần riêng nếu biểu điểm có. Trong một bước: phép tính và kết quả ĐÚNG nhưng danh số/đơn vị SAI hoặc THIẾU (ví dụ diện tích ghi cm thay vì cm²) thì chỉ trừ phần danh số (nếu biểu điểm không ghi thì trừ 0,25 điểm, không quá một nửa điểm của bước), giữ điểm phép tính. Thiếu hoặc sai câu lời giải nhưng phép tính đúng thì chỉ trừ phần lời giải (tương tự 0,25). Phép tính đúng nhưng tính sai kết quả thì trừ phần kết quả, giữ điểm phần phép tính đúng.\n'
    + '- Không trừ dây chuyền: bước sau dùng kết quả sai của bước trước nhưng cách làm và phép tính của bước sau đúng thì vẫn cho điểm bước sau (chỉ trừ ở bước gây ra lỗi). Đáp số sai chỉ vì kéo theo kết quả sai trước đó thì trừ phần đáp số theo biểu điểm, không trừ lại các bước.\n'
    + '- Làm đúng cách giải khác mà đáp án chưa nêu (cách làm hợp lý VÀ kết quả đúng, kiểm tra được) thì vẫn cho điểm phần đó; chỉ ghi kết quả đúng mà không có bước làm khi đáp án yêu cầu trình bày thì chỉ được điểm phần kết quả/đáp số, ghi rõ vào ghiChu và đặt doTinCay = "trungbinh".\n'
    + '- Tự luận có thể hiểu theo hai cách hoặc không chắc đúng ý: cho điểm theo cách hiểu hợp lý nhất với những gì học sinh viết, đặt doTinCay = "thap" và ghi rõ câu đó trong ghiChu để giáo viên xem lại.\n'
    + '- ghiChu: ngắn gọn, chỉ ghi điều giáo viên cần biết thêm (chữ khó đọc, cách giải khác, nghi ngờ...); KHÔNG cần liệt kê lại các lỗi đã ghi trong "tru" vì hệ thống tự tóm tắt.\n'
    + '- canhBao: để trống "" nếu không có vấn đề. Chỉ ghi khi giáo viên cần xử lý: trang mờ/thiếu trang, bài không đọc được, không thấy tên, file không đúng môn/đề. Không mô tả cách chấm hay cách chia điểm.\n'
    + (b.doan ? '- Tệp bài làm này CHỈ LÀ MỘT ĐOẠN ' + Number(b.doan.soTrang) + ' trang (từ trang ' + (Number(b.doan.tu) + 1) + ' của file gốc ' + Number(b.doan.tong) + ' trang). Chỉ chấm bài có TÊN ghi ở ' + Number(b.doan.soGan) + ' trang ĐẦU của đoạn (trang 1 đến ' + Number(b.doan.soGan) + '); các trang sau đó chỉ để đọc nốt bài đang dở. BỎ QUA: (a) các trang đầu đoạn không có tên (phần tiếp của bài trước), (b) bài mới bắt đầu sau trang ' + Number(b.doan.soGan) + ' (đoạn kế tiếp sẽ chấm).\n' : '')
    + '- trangDau = số thứ tự trang TRONG TỆP NÀY (bắt đầu từ 1) nơi có tên học sinh. chiTiet = từng câu theo đáp án (diemToiDa, diem, tru); tổng diemToiDa các câu bằng ' + thang + '; diem của học sinh phải bằng tổng diem các câu.\n'
    + (Array.isArray(b.chiCham) && b.chiCham.length ? '- LẦN NÀY CHỈ CHẤM bài của các học sinh sau (các bài khác bỏ qua, không đưa vào ketQua): ' + JSON.stringify(b.chiCham.slice(0, 80).map(String)) + '. Không thấy bài của em nào thì thôi, không bịa.\n' : '')
    + '- Trước khi trả kết quả, rà lại từng học sinh: mọi phần được điểm đều khớp đáp án; mọi phần mất điểm phải có đúng MỘT mục trong tru (không trừ hai lần cùng một lỗi); diem của câu = diemToiDa − tổng diemTru. Đếm lại số bài: mỗi bài có tên (hoặc đầu bài mới) trong phần được chấm phải có một mục trong ketQua.\n'
    + '- baiDo = true nếu bài của học sinh đó CHƯA HẾT ở trang cuối cùng của tệp này (còn câu/trang tiếp theo không có trong tệp); ngược lại false.\n'
    + cbLenhQuyTac_(b.mon)
    + (b.ghiChu ? '- Lưu ý của giáo viên: ' + String(b.ghiChu).slice(0, 500) + '\n' : '')
    + 'Danh sách lớp: ' + JSON.stringify(dsTen) + '\n'
    + 'Chỉ trả về MỘT đối tượng JSON, không kèm chữ nào khác, theo mẫu:\n'
    + '{"ketQua":[{"hoTenDoc":"","trangDau":1,"diem":0,"chiTiet":[{"cau":"1","diemToiDa":0,"diem":0,"tru":[{"phan":"","lyDo":"","diemTru":0}]}],"doTinCay":"cao|trungbinh|thap","baiDo":false,"ghiChu":"","trinhBay":{"muc":0,"lyDo":""},"loiChinhTa":[],"canXemLai":[],"nhanXet":""}],"canhBao":""}';

  var goi = goiAIChamBai_(b, lenh, CB_LUOC_DO_CHAM);
  var j = tachJsonChamBai_(goi.chu);
  var ds = (j.ketQua || []).map(function (x) {
    var d = (x.diem === null || x.diem === undefined || x.diem === '') ? null : Number(x.diem);
    if (d !== null && isNaN(d)) d = null;
    var tin = ['cao', 'trungbinh', 'thap'].indexOf(x.doTinCay) >= 0 ? x.doTinCay : 'thap';
    var ghi = String(x.ghiChu || '');
    // Làm đến đâu được điểm đến đó: điểm câu = điểm tối đa − tổng điểm trừ của đúng phần lỗi
    var ct = (Array.isArray(x.chiTiet) ? x.chiTiet : []).map(function (c) { return chuanHoaCauChamBai_(c); });
    // AI ghi điểm câu lệch với phần bị trừ: tự tính lại, chỉ hạ độ tin cậy, không ghi chú thêm
    if (ct.some(function (c) { return c.lech; }) && tin === 'cao') tin = 'trungbinh';
    var tomTat = ct.filter(function (c) { return c.tru.length; }).map(function (c) {
      return 'Câu ' + c.cau + ': ' + c.tru.map(function (t) {
        return '−' + soVN_(t.diemTru) + ' ' + [t.phan, t.lyDo].filter(Boolean).join(' – ');
      }).join('; ');
    }).join('. ');
    if (tomTat) ghi = (tomTat + '.' + (ghi ? ' ' + ghi : ''));
    var tong = ct.reduce(function (t, c) { return t + (c.diem === null ? 0 : c.diem); }, 0);
    // Điểm tổng AI ghi khác tổng điểm từng câu: tin tổng từng câu (kiểm tra chéo) và đánh dấu để giáo viên xem lại
    if (ct.length && (d === null || Math.abs(tong - d) > 0.05)) {
      // Chỉ báo giáo viên khi lệch lớn (từ 1 điểm hoặc AI không ghi tổng); lệch nhỏ thì sửa âm thầm
      if (d === null || Math.abs(tong - d) >= 1) ghi = 'Điểm tổng AI ghi lệch tổng các câu, đã tính lại; nên xem lại. ' + ghi;
      d = Math.round(tong * 10) / 10;
      if (tin === 'cao') tin = 'trungbinh';
    }
    // Trừ trình bày theo mức cố định (máy tính, không để AI tự trừ), ghi rõ vào ghi chú
    var tx = phanThemChamBai_(x, thang, b.truTayXoa !== false);
    var diemBai = d;
    if (tx.ghi) ghi = tx.ghi + (ghi ? ' ' + ghi : '');
    if (d !== null && tx.trinhBay.tru) d = Math.round((d - tx.trinhBay.tru) * 100) / 100;
    return {
      hoTenDoc: String(x.hoTenDoc || '').slice(0, 100), trangDau: Number(x.trangDau) || null,
      diem: d === null ? null : Math.min(thang, Math.max(0, d)),
      doTinCay: tin, ghiChu: ghi.slice(0, 1000), baiDo: x.baiDo === true || x.baiDo === 'true',
      // Điểm từng câu: web hiện trong tệp Excel đối chiếu (máy chủ cũ không trả thì web để trống cột này)
      chiTiet: ct.slice(0, 60).map(function (c) { return { cau: c.cau, diem: c.diem, toiDa: c.diemToiDa, lyDo: c.tru.map(function (t) { return [t.phan, t.lyDo].filter(Boolean).join(': '); }).join('; ') }; }),
      diemBai: diemBai, trinhBay: tx.trinhBay, loiChinhTa: tx.loiChinhTa, canXemLai: tx.canXemLai, nhanXet: tx.nhanXet
    };
  });
  if (!ds.length) throw new Error('AI không đọc được bài nào. Kiểm tra lại file (ảnh rõ, đúng môn) rồi thử lại.');
  var canhBao = String(j.canhBao || '').slice(0, 300);
  return { ketQua: ds, canhBao: canhBao, ai: goi.ai };
}

/** Gọi AI theo thứ tự ưu tiên. Mặc định Claude trước; web gửi uuTienAI = AI đã dùng ở bước lập biểu điểm
 *  để MỌI phần của một lượt chấm dùng cùng một AI. AI ưu tiên lỗi thì chuyển AI kia, không báo. */
function goiAIChamBai_(b, lenh, luocDo) {
  var props = PropertiesService.getScriptProperties();
  var khoa = { claude: props.getProperty('ANTHROPIC_API_KEY'), gemini: props.getProperty('GEMINI_API_KEY') };
  if (!khoa.claude && !khoa.gemini) throw new Error('Máy chủ chưa có khoá AI (ANTHROPIC_API_KEY hoặc GEMINI_API_KEY) trong Thuộc tính tập lệnh.');
  var thuTu = (String(b.uuTienAI || '') === 'gemini' ? ['gemini', 'claude'] : ['claude', 'gemini']).filter(function (x) { return khoa[x]; });
  var loi = null;
  for (var i = 0; i < thuTu.length; i++) {
    try {
      if (thuTu[i] === 'claude') return { ai: 'claude', chu: goiClaudeChamBai_(khoa.claude, props.getProperty('ANTHROPIC_MODEL') || 'claude-sonnet-5-5', b, lenh, luocDo) };
      return { ai: 'gemini', chu: goiGeminiChamBai_(khoa.gemini, props.getProperty('GEMINI_MODEL') || CB_GEMINI_MAC_DINH, b, lenh, luocDo) };
    } catch (e) { loi = e; }
  }
  throw loi;
}

/** Biểu điểm chuẩn web gửi kèm -> chuỗi JSON gọn để đưa vào lệnh chấm (bỏ trường lạ, giới hạn độ dài). */
function chuoiBieuDiem_(bd) {
  if (!Array.isArray(bd) || !bd.length) return '';
  var gon = bd.slice(0, 60).map(function (c) {
    return { cau: String(c && c.cau || '').slice(0, 20), diemToiDa: Number(c && c.diemToiDa) || 0,
      phan: (Array.isArray(c && c.phan) ? c.phan : []).slice(0, 20).map(function (p) { return { ten: String(p && p.ten || '').slice(0, 80), diem: Number(p && p.diem) || 0 }; }) };
  });
  var s = JSON.stringify(gon);
  // Quá dài thì rút gọn tên phần (không cắt ngang chuỗi JSON làm AI đọc sai biểu điểm)
  if (s.length > 12000) { gon.forEach(function (c) { c.phan.forEach(function (p) { p.ten = p.ten.slice(0, 30); }); }); s = JSON.stringify(gon); }
  return s;
}

/** Bước 1 của một lượt chấm: lập BIỂU ĐIỂM CHUẨN từ đáp án một lần, mọi phần (và mọi lần chấm lại) dùng chung.
 *  Đây là nguyên nhân chính khiến hai lần chấm lệch nhau: trước đây mỗi phần, mỗi lần AI tự chia điểm lại. */
function lapBieuDiemChamBai_(b) {
  if (!b.dapAn || !b.dapAn.data) throw new Error('Thiếu file đáp án.');
  if (b.dapAn.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE) throw new Error('File đáp án quá lớn.');
  var thang = Number(b.thangDiem) || 10;
  var quyTac = cbLenhQuyTac_(b.mon);
  var khoa = 'cbBD:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    [b.dapAn.data, thang, String(b.mon || ''), String(b.ghiChu || ''), CB_MUC_CHAM, quyTac].join('|'), Utilities.Charset.UTF_8)).slice(0, 40);
  var cache = CacheService.getScriptCache(), cu = cache.get(khoa);
  if (cu) { try { return JSON.parse(cu); } catch (e) { /* hỏng thì lập lại */ } }
  var lenh = 'Bạn là giáo viên tiểu học. Tài liệu là ĐÁP ÁN / HƯỚNG DẪN CHẤM bài kiểm tra môn ' + String(b.mon || '') + ', thang ' + thang + ' điểm.\n'
    + 'Hãy lập BIỂU ĐIỂM CHI TIẾT để nhiều giáo viên chấm cùng một bài đều ra cùng điểm. Với mỗi câu của đề: cau (mã câu như trên đề, vd "1", "2a", "Bài 3"), diemToiDa, và phan = danh sách phần được chấm riêng (ten ngắn gọn nêu rõ ĐÁP ÁN ĐÚNG cụ thể cần có để được điểm (số, chữ, lựa chọn, ý chính), vd "Phép tính 1: 245 + 136 = 381", "Danh số cm²", "Ý 2: nêu được ...", diem).\n'
    + 'Quy tắc:\n' + CB_QUY_TAC_CHIA
    + '- Tổng diem các phần của một câu bằng diemToiDa của câu; tổng diemToiDa các câu bằng ' + thang + '. Điểm là bội của 0,25.\n'
    + '- Không bịa câu không có trong đáp án. Đáp án không đọc được hoặc không phải đáp án thì ghi canhBao.\n'
    + quyTac
    + (b.ghiChu ? '- Lưu ý của giáo viên: ' + String(b.ghiChu).slice(0, 500) + '\n' : '')
    + 'Chỉ trả về MỘT đối tượng JSON theo mẫu: {"bieuDiem":[{"cau":"1","diemToiDa":1,"phan":[{"ten":"","diem":0.5}]}],"canhBao":""}';
  var goi = goiAIChamBai_({ dapAn: b.dapAn, uuTienAI: b.uuTienAI }, lenh, CB_LUOC_DO_BIEU_DIEM);
  var j = tachJsonChamBai_(goi.chu);
  var bd = (Array.isArray(j.bieuDiem) ? j.bieuDiem : []).slice(0, 60).map(function (c) {
    var phan = (Array.isArray(c.phan) ? c.phan : []).slice(0, 20).map(function (p) {
      return { ten: String(p.ten || '').slice(0, 80), diem: Math.max(0, Number(p.diem) || 0) };
    });
    var tongPhan = phan.reduce(function (s, p) { return s + p.diem; }, 0);
    // Điểm câu luôn khớp tổng các phần để chấm không bị lệch
    return { cau: String(c.cau || '').slice(0, 20), diemToiDa: phan.length ? Math.round(tongPhan * 100) / 100 : Math.max(0, Number(c.diemToiDa) || 0), phan: phan };
  }).filter(function (c) { return c.cau && c.diemToiDa > 0; });
  var tong = Math.round(bd.reduce(function (s, c) { return s + c.diemToiDa; }, 0) * 100) / 100;
  var canhBao = String(j.canhBao || '').slice(0, 300);
  if (bd.length && Math.abs(tong - thang) > 0.05) canhBao = (canhBao ? canhBao + ' ' : '') + 'Biểu điểm AI lập có tổng ' + soVN_(tong) + ' điểm, khác thang ' + thang + ' của đề; kiểm tra lại thang điểm hoặc đáp án.';
  var kq = { bieuDiem: bd, tong: tong, canhBao: canhBao, ai: goi.ai };
  if (bd.length) try { cache.put(khoa, JSON.stringify(kq), CB_BIEU_DIEM_GIAY); } catch (e) { /* quá cỡ bộ nhớ đệm thì thôi */ }
  return kq;
}

/** Mức trình bày AI chọn -> điểm trừ (CB_TRU_TRINH_BAY), và các mục thêm cho báo cáo: lỗi chính tả, nhận xét, chỗ cần xem lại. */
function phanThemChamBai_(x, thang, coTru) {
  var t = x.trinhBay || {}, muc = Math.min(4, Math.max(0, Math.round(Number(t.muc) || 0)));
  var tru = coTru ? Math.round(CB_TRU_TRINH_BAY[muc] * (Number(thang) || 10) / 10 * 4) / 4 : 0, lyDo = String(t.lyDo || '').slice(0, 200);
  function ds(a, n) { return (Array.isArray(a) ? a : []).map(function (s) { return String(s || '').trim().slice(0, 200); }).filter(function (s) { return s && !/^không có\.?$/i.test(s); }).slice(0, n); }
  return { trinhBay: { muc: muc, tru: tru, lyDo: lyDo }, loiChinhTa: ds(x.loiChinhTa, 30), canXemLai: ds(x.canXemLai, 20), nhanXet: String(x.nhanXet || '').trim().slice(0, 300),
    ghi: muc ? 'Trình bày, chữ viết' + (lyDo ? ' (' + lyDo + ')' : '') + (tru ? ': −' + soVN_(tru) + ' điểm.' : ', không trừ.') : '' };
}

/** Số kiểu Việt Nam: 0.25 -> "0,25". */
function soVN_(v) { return String(Math.round(Number(v) * 100) / 100).replace('.', ','); }

/** Chuẩn hoá một câu trong chiTiet. Có diemToiDa và danh sách tru thì điểm câu = diemToiDa − tổng diemTru
 *  (kẹp trong 0..diemToiDa); lệch với điểm AI ghi thì đánh dấu lech để hạ độ tin cậy. Thiếu diemToiDa thì giữ điểm AI ghi như trước. */
function chuanHoaCauChamBai_(c) {
  c = c || {};
  function so(v) { if (v === null || v === undefined || v === '') return null; var n = Number(String(v).replace(',', '.')); return isNaN(n) ? null : n; }
  var diem = so(c.diem), toiDa = so(c.diemToiDa);
  var tru = (Array.isArray(c.tru) ? c.tru : []).map(function (t) {
    t = t || {};
    return { phan: String(t.phan || '').slice(0, 60), lyDo: String(t.lyDo || '').slice(0, 120), diemTru: Math.max(0, so(t.diemTru) || 0) };
  }).filter(function (t) { return t.diemTru > 0; }).slice(0, 20);
  var lech = false;
  if (toiDa !== null && toiDa >= 0) {
    if (tru.length) {
      var tongTru = tru.reduce(function (s, t) { return s + t.diemTru; }, 0);
      var tinh = Math.round(Math.max(0, toiDa - tongTru) * 100) / 100;
      if (diem === null || Math.abs(tinh - diem) > 0.05) lech = true;
      diem = tinh;
    } else if (diem !== null && diem > toiDa + 0.05) { diem = toiDa; lech = true; }
  }
  return { cau: String(c.cau || '').slice(0, 20), diem: diem, tru: tru, lech: lech };
}

function khoiTaiLieuClaude_(f) {
  var loai = f.mime === 'application/pdf' ? 'document' : 'image';
  return { type: loai, source: { type: 'base64', media_type: f.mime || 'application/pdf', data: f.data } };
}

/* Claude Sonnet 5.x KHÔNG nhận temperature (trả lỗi 400), nên độ ổn định đến từ: biểu điểm chuẩn dùng chung,
 * lược đồ JSON bắt buộc (output_config.format) và quy tắc trừ điểm cố định trong lệnh. */
function goiClaudeChamBai_(khoa, model, b, lenh, luocDo) {
  var noiDung = b.dapAn ? [{ type: 'text', text: 'TÀI LIỆU 1 — ĐÁP ÁN:' }, Object.assign(khoiTaiLieuClaude_(b.dapAn), { cache_control: { type: 'ephemeral' } })] : [];
  if (b.baiLam) noiDung.push({ type: 'text', text: 'TÀI LIỆU 2 — BÀI LÀM CỦA CẢ LỚP:' }, khoiTaiLieuClaude_(b.baiLam));
  noiDung.push({ type: 'text', text: lenh });
  function goi(coLuocDo) {
    var than = { model: model, max_tokens: CB_TOI_DA_TOKEN, messages: [{ role: 'user', content: noiDung }] };
    if (coLuocDo && luocDo) than.output_config = { format: { type: 'json_schema', schema: luocDo } };
    var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      headers: { 'x-api-key': khoa, 'anthropic-version': '2023-06-01' },
      payload: JSON.stringify(than)
    });
    var j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) { /* trả về không phải JSON */ }
    return { ma: res.getResponseCode(), j: j };
  }
  var r = goi(true);
  // Model (ANTHROPIC_MODEL) không hỗ trợ lược đồ JSON: gọi lại không có lược đồ, lệnh vẫn đòi đúng mẫu JSON
  if (r.ma === 400 && /output_config|json_schema|schema|format/i.test(r.j.error && r.j.error.message || '')) r = goi(false);
  if (r.ma !== 200) {
    var loiC = r.j.error && r.j.error.message || String(r.ma);
    if (/credit balance|billing|spend limit/i.test(loiC)) throw new Error('HẾT HẠN MỨC AI: tài khoản Claude đã hết tiền hoặc chạm giới hạn chi tiêu. Nạp thêm tại console.anthropic.com.');
    throw new Error('AI (Claude) báo lỗi: ' + loiC);
  }
  if (r.j.stop_reason === 'refusal') throw new Error('AI (Claude) từ chối chấm phần này, hãy thử lại.');
  if (r.j.stop_reason === 'max_tokens') throw new Error(CB_LOI_CAT);
  return (r.j.content || []).map(function (c) { return c.type === 'text' ? c.text || '' : ''; }).join('');
}

/** Lỗi 429 của Gemini. Giới hạn theo PHÚT chỉ là tạm thời: trả "TẠM CHỜ AI [n giây]" để web tự chờ rồi chấm tiếp.
 *  Hết lượt theo ngày, hết tiền, hoặc khoá đang ở gói miễn phí: "HẾT HẠN MỨC AI", web dừng và giữ các bài đã chấm. */
function cbLoi429_(j, loi, model) {
  var ct = (j.error && j.error.details) || [], ma = [], cho = 0;
  ct.forEach(function (d) {
    (d.violations || []).forEach(function (v) { ma.push(String(v.quotaId || v.quotaMetric || '')); });
    if (d.retryDelay) cho = Math.ceil(parseFloat(d.retryDelay)) || 0;
  });
  var ten = ma.join(', '), het = ten + ' ' + loi, mien = /free.?tier/i.test(het), ngay = /per.?day/i.test(het);
  if (!ngay && (/per.?minute/i.test(het) || (cho > 0 && cho <= 90))) return 'TẠM CHỜ AI [' + Math.min(90, Math.max(5, cho || 30)) + ' giây]: Gemini đang giới hạn số lượt mỗi phút.';
  return 'HẾT HẠN MỨC AI: ' + (mien
    ? 'Google đang tính khoá Gemini này theo gói MIỄN PHÍ' + (ngay ? ' và đã hết lượt trong ngày' : '') + '. Gói Gemini trả phí của ứng dụng (Google AI Pro, Ultra) không dùng cho khoá API. Cần bật thanh toán cho đúng dự án chứa khoá: aistudio.google.com > API keys > Set up billing.'
    : 'khoá Gemini đã chạm giới hạn ' + (ngay ? 'lượt trong ngày.' : 'chi tiêu hoặc số dư của dự án. Kiểm tra tại aistudio.google.com, mục Usage và Billing.'))
    + ' (model ' + model + (ten ? ', mã ' + ten.slice(0, 160) : '') + '; Google báo: ' + String(loi).replace(/\s+/g, ' ').slice(0, 160) + ')';
}

function goiGeminiChamBai_(khoa, model, b, lenh, luocDo) {
  model = String(model).replace(/^models\//, '').trim();
  function phan(f) { return { inline_data: { mime_type: f.mime || 'application/pdf', data: f.data } }; }
  // Gemini 3.x: Google khuyên bỏ temperature (để mặc định); model cũ 1.x/2.x giữ temperature 0 như trước
  var cauHinh = { responseMimeType: 'application/json', seed: CB_GEMINI_SEED, maxOutputTokens: CB_TOI_DA_TOKEN * 2 };
  if (/^gemini-[12]\./.test(model)) cauHinh.temperature = 0;
  if (luocDo) cauHinh.responseJsonSchema = luocDo;
  // Việc đơn giản (xếp loại trang) không cần suy nghĩ nhiều: nhanh hơn. Bước chấm giữ mức mặc định.
  if (b.nhanh && /^gemini-([3-9]|\d\d)/.test(model)) cauHinh.thinkingConfig = { thinkingLevel: 'LOW' };
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-goog-api-key': khoa },
    payload: JSON.stringify({
      contents: [{ parts: (b.dapAn ? [{ text: 'TÀI LIỆU 1 — ĐÁP ÁN:' }, phan(b.dapAn)] : []).concat(b.baiLam ? [{ text: 'TÀI LIỆU 2 — BÀI LÀM CỦA CẢ LỚP:' }, phan(b.baiLam)] : [], [{ text: lenh }]) }],
      generationConfig: cauHinh
    })
  });
  var j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) { /* trả về không phải JSON */ }
  if (res.getResponseCode() !== 200) {
    var loi = (j.error && j.error.message) || String(res.getResponseCode());
    if (cauHinh.thinkingConfig && res.getResponseCode() === 400 && /thinking/i.test(loi)) return goiGeminiChamBai_(khoa, model, Object.assign({}, b, { nhanh: false }), lenh, luocDo);
    // Model không nhận lược đồ JSON: gọi lại không lược đồ (lệnh vẫn đòi đúng mẫu JSON)
    if (luocDo && res.getResponseCode() === 400 && /schema|responseJsonSchema|response_json_schema/i.test(loi)) return goiGeminiChamBai_(khoa, model, b, lenh, null);
    // GEMINI_MODEL trong Thuộc tính tập lệnh còn ghi model đã ngừng (vd gemini-2.5-flash): tự thử lại một lần bằng model mặc định
    var khongCo = res.getResponseCode() === 404 || /no longer available|not found|deprecated/i.test(loi);
    if (khongCo && model !== CB_GEMINI_MAC_DINH && model !== CB_GEMINI_DU_PHONG) return goiGeminiChamBai_(khoa, CB_GEMINI_MAC_DINH, b, lenh, luocDo);
    if (khongCo && model === CB_GEMINI_MAC_DINH) return goiGeminiChamBai_(khoa, CB_GEMINI_DU_PHONG, b, lenh, luocDo);
    if (res.getResponseCode() === 429 || /RESOURCE_EXHAUSTED/i.test(loi)) throw new Error(cbLoi429_(j, loi, model));
    throw new Error('AI (Gemini) báo lỗi: ' + loi);
  }
  var ung = j.candidates && j.candidates[0];
  if (!ung || !ung.content) throw new Error('AI (Gemini) không trả lời' + (j.promptFeedback && j.promptFeedback.blockReason ? ' (' + j.promptFeedback.blockReason + ')' : '') + ', hãy thử lại.');
  if (ung.finishReason === 'MAX_TOKENS') throw new Error(CB_LOI_CAT);
  // Bỏ các phần "suy nghĩ" (thought) nếu có, chỉ lấy câu trả lời
  return (ung.content.parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('');
}

function tachJsonChamBai_(s) {
  var t = String(s || '').replace(/```json|```/g, ''), a = t.indexOf('{'), z = t.lastIndexOf('}');
  if (a < 0 || z < a) throw new Error('AI trả lời không đúng định dạng, hãy thử lại.');
  try { return JSON.parse(t.slice(a, z + 1)); } catch (e) { throw new Error(CB_LOI_CAT); }
}


/* ===================== BƯỚC 1: BẢN ĐỒ TRANG =====================
 * Trước khi chấm, AI chỉ làm một việc đơn giản: với từng trang, cho biết đó là trang đầu bài (có họ tên) của em nào,
 * trang tiếp của bài trước, hay trang trắng. Web dựa vào đó cắt đúng trang của từng em rồi mới gửi đi chấm,
 * nên AI chấm không phải tự đoán ranh giới bài (nguyên nhân chính của bỏ sót, gộp nhầm hai em, chấm nhầm trang). */
function banDoTrangChamBai_(b) {
  if (!b.baiLam || !b.baiLam.data) throw new Error('Thiếu file bài làm.');
  if (b.baiLam.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE) throw new Error('Đoạn bài làm quá lớn, hãy tách nhỏ file.');
  var dsTen = (b.dsHocSinh || []).slice(0, 80).map(String);
  var soTrang = Number(b.soTrang) || 0;
  var lenh = 'Tài liệu là ảnh scan bài kiểm tra viết tay của học sinh tiểu học lớp ' + String(b.lop || '') + ', môn ' + String(b.mon || '') + ', nhiều em nối tiếp nhau'
    + (soTrang ? ', tệp có đúng ' + soTrang + ' trang' : '') + '. Mỗi em làm 1–3 trang; trang đầu của mỗi bài có ô "Họ và tên" (hoặc tên ghi ở đầu trang), các trang sau thường KHÔNG ghi tên.\n'
    + 'Nhiệm vụ: KHÔNG chấm bài. Chỉ xếp loại TỪNG trang theo thứ tự, mỗi trang đúng một mục, so = số thứ tự trang trong tệp (bắt đầu từ 1). Phải đủ mọi trang, không bỏ trang nào:\n'
    + '- coKhungTen = true nếu trang có phần đầu IN SẴN của tờ kiểm tra: dòng "Họ và tên" (Họ & Tên, Full name), "Lớp", thường kèm chữ "KIỂM TRA" và khung "Điểm", "Lời phê"; kể cả khi tên để trống hoặc mờ. Mặt sau, tờ viết tiếp không có phần này thì false.\n'
    + '- Trang có coKhungTen = true luôn là "dau_bai", vì mỗi em dùng một tờ mới.\n'
    + '- loai = "dau_bai": trang mở đầu bài của một học sinh (có ô/dòng họ tên đã điền, hoặc đề bắt đầu lại từ Bài 1/Câu 1). hoTen = tên đọc được; nếu gần giống một tên trong danh sách lớp thì ghi đúng tên trong danh sách. lop = lớp ghi trên bài (nếu có).\n'
    + '- loai = "tiep": trang làm tiếp bài của em ở trang trước (không có ô họ tên mới, nội dung nối tiếp: Bài 2, Bài 3, phần giải dở...). hoTen = "".\n'
    + '- loai = "trong": trang trắng, bìa, trang không phải bài làm.\n'
    + '- Hai trang liền nhau cùng ghi một tên (chép lại bài, scan hai lần) thì vẫn ghi cả hai là "dau_bai" với cùng tên.\n'
    + '- Trang có tên nhưng chỉ làm tiếp nội dung trang trước (không bắt đầu lại đề) vẫn là "dau_bai" nếu tên khác em trước.\n'
    + '- noiDung: tóm tắt rất ngắn trang có những bài nào, vd "Bài 1, Bài 2a" hoặc "Bài 3 (tiếp)".\n'
    + '- canhBao: trang mờ, bị cắt mép, ngược chiều... (để trống nếu không có).\n'
    + 'Danh sách lớp: ' + JSON.stringify(dsTen) + '\n'
    + 'Chỉ trả về MỘT đối tượng JSON: {"trang":[{"so":1,"coKhungTen":true,"loai":"dau_bai","hoTen":"","lop":"","noiDung":""}],"canhBao":""}';
  var goi = goiAIChamBai_({ baiLam: b.baiLam, uuTienAI: b.uuTienAI, nhanh: true }, lenh, CB_LUOC_DO_BAN_DO);
  var j = tachJsonChamBai_(goi.chu);
  var ds = (Array.isArray(j.trang) ? j.trang : []).map(function (t) {
    return { so: Number(t.so) || 0, loai: t.coKhungTen === true ? 'dau_bai' : ['dau_bai', 'tiep', 'trong'].indexOf(t.loai) >= 0 ? t.loai : 'tiep',
      hoTen: String(t.hoTen || '').slice(0, 100), lop: String(t.lop || '').slice(0, 20), noiDung: String(t.noiDung || '').slice(0, 120) };
  }).filter(function (t) { return t.so >= 1 && (!soTrang || t.so <= soTrang); });
  if (!ds.length) throw new Error('AI không lập được bản đồ trang.');
  return { trang: ds, canhBao: String(j.canhBao || '').slice(0, 300), ai: goi.ai };
}

/* ===================== BƯỚC 2: CHẤM THEO BIỂU ĐIỂM =====================
 * AI làm theo quy trình của giáo viên: với mỗi phần của biểu điểm, CHÉP LẠI điều học sinh viết (hsViet),
 * so với đáp án rồi KẾT LUẬN: dung / mot_phan / sai / bo_trong / khong_doc_duoc. Máy chủ cộng điểm theo biểu điểm:
 *   dung = đủ điểm phần · mot_phan = một nửa (làm tròn xuống 0,25) · còn lại = 0. Trình bày trừ theo mức cố định (CB_TRU_TRINH_BAY). */
function chamTheoBieuDiem_(b, thang, dsTen) {
  var bd = (Array.isArray(b.bieuDiem) ? b.bieuDiem : []).slice(0, 60);
  var nhom = Array.isArray(b.nhom) ? b.nhom.slice(0, 12) : [];
  var lenh = 'Bạn là giáo viên tiểu học giỏi, chấm bài kiểm tra môn ' + String(b.mon || '') + ', lớp ' + String(b.lop || '') + ', thang ' + thang + ' điểm.\n'
    + 'Tài liệu 1 là ĐÁP ÁN / HƯỚNG DẪN CHẤM. Tài liệu 2 là ảnh scan bài làm viết tay của học sinh.\n'
    + (nhom.length
      ? 'Tài liệu 2 gồm bài của ĐÚNG ' + nhom.length + ' học sinh, đã xác định sẵn trang (số trang tính trong Tài liệu 2, bắt đầu từ 1):\n'
        + nhom.map(function (n, i) { return '  stt ' + (i + 1) + ': "' + String(n.hoTen || '(chưa rõ tên)').slice(0, 80) + '", trang ' + Number(n.tu) + (Number(n.den) > Number(n.tu) ? '–' + Number(n.den) : ''); }).join('\n') + '\n'
        + 'Trả về ĐÚNG ' + nhom.length + ' mục trong ketQua, đúng thứ tự stt; chỉ chấm nội dung trong đúng các trang của em đó. Không gộp hai em, không bỏ em nào. Trang của em nào bị trống/không đọc được thì vẫn trả mục đó, các phần ghi "khong_doc_duoc" hoặc "bo_trong".\n'
      : 'Tài liệu 2 có thể gồm nhiều học sinh nối tiếp nhau, tên ghi ở đầu bài. Mỗi học sinh đúng một mục, theo thứ tự trong tệp; stt = 1, 2, 3...\n'
        + (b.doan ? '- Tệp này CHỈ LÀ MỘT ĐOẠN: chỉ chấm bài có TÊN ở ' + Number(b.doan.soGan) + ' trang đầu; các trang sau chỉ để đọc nốt bài đang dở; bỏ qua trang đầu đoạn không có tên (bài trước) và bài bắt đầu sau trang ' + Number(b.doan.soGan) + '.\n' : ''))
    + 'BIỂU ĐIỂM CHUẨN (cau, diemToiDa, các phần và điểm từng phần): ' + chuoiBieuDiem_(bd) + '\n'
    + 'CÁCH LÀM cho từng học sinh, từng câu, TỪNG PHẦN của biểu điểm (đúng thứ tự, đủ mọi phần, kể cả phần học sinh bỏ trống):\n'
    + '1) hsViet: CHÉP LẠI ngắn gọn đúng những gì học sinh viết cho phần đó (số, phép tính, đơn vị, từ ngữ, phương án khoanh). Không sửa giúp. Bỏ trống thì hsViet = "".\n'
    + '2) So hsViet với ĐÁP ÁN ĐÚNG ở Tài liệu 1 (biểu điểm chỉ để chia điểm; nếu tên phần trong biểu điểm khác Tài liệu 1 thì theo Tài liệu 1), rồi ketLuan:\n'
    + '   - "dung": đúng như đáp án (cách diễn đạt khác nhưng đúng ý cũng là đúng; số viết 5,470 = 5,47 là đúng; cách giải khác hợp lý và kết quả đúng là đúng).\n'
    + '   - "mot_phan": đúng một phần rõ ràng của chính phần đó (vd phép tính đúng nhưng kết quả sai khi biểu điểm gộp "phép tính và kết quả" làm một phần; ý tự luận đúng một nửa).\n'
    + '   - "sai": viết nhưng sai. "bo_trong": không viết gì. "khong_doc_duoc": có viết nhưng thật sự không nhận ra chữ/số (trang mờ, bị cắt mép).\n'
    + '   lyDo: rất ngắn, chỉ ghi khi không "dung" (vd "ghi cm, đúng là cm²", "thiếu dấu phẩy: 46").\n'
    + 'QUY TẮC:\n'
    + '- Chữ viết tay của trẻ còn non: đọc theo cách hợp lý nhất, không trừ vì chữ xấu. Chỗ đã gạch/tẩy rồi viết lại: chấm đáp án cuối cùng. Chọn nhiều phương án hoặc không rõ phương án cuối: "sai".\n'
    + '- Không trừ dây chuyền: bước sau dùng kết quả sai của bước trước nhưng cách làm đúng thì phần cách làm của bước sau vẫn "dung"; kết quả phụ thuộc số sai thì "sai".\n'
    + '- Đơn vị/danh số là phần riêng nếu biểu điểm có; sai đơn vị chỉ mất phần đơn vị.\n'
    + '- Chỉ ghi kết quả mà không trình bày khi đáp án yêu cầu trình bày: phần kết quả "dung", phần trình bày/phép tính "bo_trong".\n'
    + '- Không suy đoán ý học sinh không viết; không tự thêm tiêu chí ngoài đáp án.\n'
    + CB_LENH_THEM
    + '- hoTenDoc: tên trên bài (khớp danh sách lớp thì ghi đúng tên trong danh sách). trangDau = trang có tên. baiDo = true nếu bài còn trang tiếp không có trong tệp.\n'
    + '- doTinCay: "cao" nếu đọc rõ hết; "trungbinh" nếu vài chỗ phải đoán; "thap" nếu có phần khong_doc_duoc hoặc nghi ngờ nhiều.\n'
    + '- ghiChu: chỉ điều giáo viên cần biết thêm (cách giải khác, nghi ngờ). canhBao: trang mờ, cắt mép, sai đề... ("" nếu không có).\n'
    + cbLenhQuyTac_(b.mon)
    + (b.ghiChu ? '- Lưu ý của giáo viên (ưu tiên cao nhất): ' + String(b.ghiChu).slice(0, 500) + '\n' : '')
    + (Array.isArray(b.chiCham) && b.chiCham.length ? '- LẦN NÀY CHỈ CHẤM các học sinh: ' + JSON.stringify(b.chiCham.slice(0, 80).map(String)) + '.\n' : '')
    + 'Danh sách lớp: ' + JSON.stringify(dsTen) + '\n'
    + 'Chỉ trả về MỘT đối tượng JSON theo mẫu: {"ketQua":[{"stt":1,"hoTenDoc":"","trangDau":1,"chiTiet":[{"cau":"1","phan":[{"ten":"","hsViet":"","ketLuan":"dung","lyDo":""}]}],"doTinCay":"cao","baiDo":false,"ghiChu":"","trinhBay":{"muc":0,"lyDo":""},"loiChinhTa":[],"canXemLai":[],"nhanXet":""}],"canhBao":""}';

  var goi = goiAIChamBai_(b, lenh, CB_LUOC_DO_CHAM_BD);
  var j = tachJsonChamBai_(goi.chu);
  var ds = (Array.isArray(j.ketQua) ? j.ketQua : []).map(function (x) { return tinhDiemTheoBieuDiem_(x, bd, thang, b.truTayXoa !== false); });
  // Chấm theo nhóm: gắn đúng tên/trang đã xác định từ bản đồ trang theo stt (AI đọc tên sai cũng không lệch bài)
  if (nhom.length) {
    var theoStt = {};
    ds.forEach(function (x, i) { var k = x.stt >= 1 && x.stt <= nhom.length && !theoStt[x.stt] ? x.stt : i + 1; if (!theoStt[k]) theoStt[k] = x; });
    ds = nhom.map(function (n, i) {
      var x = theoStt[i + 1];
      if (!x) return { stt: i + 1, hoTenDoc: String(n.hoTen || ''), trangDau: Number(n.tu) || null, diem: null, doTinCay: 'thap', baiDo: false, chiTiet: [],
        ghiChu: 'AI không trả kết quả cho bài này; cần chấm lại.', thieu: true };
      if (n.hoTen) x.hoTenDoc = String(n.hoTen);
      x.trangDau = Number(n.tu) || x.trangDau;
      return x;
    });
  }
  if (!ds.length) throw new Error('AI không đọc được bài nào. Kiểm tra lại file (ảnh rõ, đúng môn) rồi thử lại.');
  return { ketQua: ds, canhBao: String(j.canhBao || '').slice(0, 300), ai: goi.ai };
}

/** Một bài AI trả về (kết luận từng phần) -> điểm do MÁY tính theo biểu điểm chuẩn. */
function tinhDiemTheoBieuDiem_(x, bd, thang, coTruTayXoa) {
  x = x || {};
  function chuan(s) { return String(s || '').toLowerCase().replace(/^(câu|cau|bài|bai)\s*/, '').replace(/[^0-9a-zđ]/g, ''); }
  var aiCau = Array.isArray(x.chiTiet) ? x.chiTiet : [];
  var conLai = aiCau.slice(), thieuCau = [], khongDoc = [], diemCho = 0, loi = [];
  var chiTiet = bd.map(function (c, ci) {
    // Ghép câu AI trả với câu trong biểu điểm theo mã câu; không thấy thì lấy theo thứ tự
    var k = -1;
    for (var i = 0; i < conLai.length; i++) if (chuan(conLai[i] && conLai[i].cau) === chuan(c.cau)) { k = i; break; }
    var a = k >= 0 ? conLai.splice(k, 1)[0] : (aiCau[ci] && conLai.indexOf(aiCau[ci]) >= 0 ? conLai.splice(conLai.indexOf(aiCau[ci]), 1)[0] : null);
    if (!a) { thieuCau.push(c.cau); return { cau: c.cau, diem: 0, toiDa: Number(c.diemToiDa) || 0, phan: [] }; }
    var aiPhan = Array.isArray(a.phan) ? a.phan : [];
    var phanBD = (c.phan && c.phan.length) ? c.phan : [{ ten: 'Cả câu', diem: c.diemToiDa }];
    var diem = 0, phan = [];
    phanBD.forEach(function (p, pi) {
      var q = aiPhan[pi] || {};
      var kl = CB_KET_LUAN.indexOf(q.ketLuan) >= 0 ? q.ketLuan : 'sai';
      if (!aiPhan[pi]) kl = 'khong_doc_duoc';
      var d = kl === 'dung' ? Number(p.diem) || 0 : kl === 'mot_phan' ? Math.floor((Number(p.diem) || 0) / 2 * 4) / 4 : 0;
      diem += d;
      if (kl === 'khong_doc_duoc') { khongDoc.push('câu ' + c.cau + (p.ten ? ' – ' + p.ten : '')); diemCho += Number(p.diem) || 0; }
      phan.push({ ten: String(p.ten || ''), hsViet: String(q.hsViet || '').slice(0, 400), ketLuan: kl, lyDo: String(q.lyDo || '').slice(0, 200) });
      if (kl !== 'dung') loi.push('Câu ' + c.cau + ' – ' + (p.ten || 'phần ' + (pi + 1)) + ': ' + { mot_phan: 'đúng một phần', sai: 'sai', bo_trong: 'bỏ trống', khong_doc_duoc: 'không đọc được' }[kl]
        + (q.lyDo ? ' (' + String(q.lyDo).slice(0, 80) + ')' : (kl === 'sai' && q.hsViet ? ' (bài ghi: ' + String(q.hsViet).slice(0, 40) + ')' : '')) + ' −' + soVN_((Number(p.diem) || 0) - d));
    });
    return { cau: c.cau, diem: Math.round(diem * 100) / 100, toiDa: Number(c.diemToiDa) || 0, phan: phan };
  });
  var tong = chiTiet.reduce(function (s, c) { return s + c.diem; }, 0);
  var tin = ['cao', 'trungbinh', 'thap'].indexOf(x.doTinCay) >= 0 ? x.doTinCay : 'trungbinh';
  if (khongDoc.length || thieuCau.length) tin = 'thap';
  var ghi = [];
  if (thieuCau.length) ghi.push('AI không trả câu ' + thieuCau.join(', ') + ' (tính 0 điểm), nên xem lại.');
  var tx = phanThemChamBai_(x, thang, coTruTayXoa), xem = tx.canXemLai;
  // Phần không đọc được chưa được tính điểm: nêu rõ để giáo viên chấm bổ sung, không coi là học sinh làm sai
  if (khongDoc.length) xem = ['Chưa tính ' + soVN_(diemCho) + ' điểm của phần không đọc được (' + khongDoc.join('; ') + '), giáo viên chấm phần này'].concat(xem);
  if (thieuCau.length) xem = ['AI không trả câu ' + thieuCau.join(', ')].concat(xem);
  if (tx.ghi) ghi.push(tx.ghi);
  if (loi.length) ghi.push(loi.join('. ') + '.');
  if (x.ghiChu) ghi.push(String(x.ghiChu).slice(0, 300));
  var d = Math.round(Math.min(thang, Math.max(0, tong - tx.trinhBay.tru)) * 100) / 100;
  return {
    stt: Number(x.stt) || 0, hoTenDoc: String(x.hoTenDoc || '').slice(0, 100), trangDau: Number(x.trangDau) || null,
    diem: d, doTinCay: tin, baiDo: x.baiDo === true || x.baiDo === 'true', ghiChu: ghi.join(' ').slice(0, 1200),
    chiTiet: chiTiet, diemBai: Math.round(tong * 100) / 100, trinhBay: tx.trinhBay, loiChinhTa: tx.loiChinhTa, canXemLai: xem, nhanXet: tx.nhanXet
  };
}
