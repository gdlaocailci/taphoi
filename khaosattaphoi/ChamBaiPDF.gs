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
 *         GEMINI_API_KEY      (dùng Gemini)   — tuỳ chọn GEMINI_MODEL,    mặc định 'gemini-3.5-flash-lite'
 *     Có cả hai thì dùng Claude; Claude lỗi (hết tiền, quá tải...) thì tự chuyển sang Gemini. Không dán khoá vào mã nguồn hay đưa lên GitHub.
 *     Một lượt chấm cả lớp dùng MỘT AI: web gửi lại uuTienAI (AI đã lập biểu điểm) cho mọi phần, chỉ khi AI đó lỗi mới chuyển AI kia.
 *  4) Triển khai > Quản lý triển khai > biểu tượng bút chì > Phiên bản mới > Triển khai (giữ nguyên URL).
 */

var CHAM_BAI_TOI_DA_BYTE = 12 * 1024 * 1024; // sau khi giải mã base64
// Model Gemini mặc định. gemini-2.5-flash đã ngừng cấp cho tài khoản mới (12/2026), Google khuyên dùng gemini-3.5-flash-lite.
var CB_GEMINI_MAC_DINH = 'gemini-3.5-flash-lite';
// Hạt giống cố định cho Gemini: cùng đầu vào thì kết quả ổn định hơn (Gemini 3 không nên hạ temperature).
var CB_GEMINI_SEED = 2018;
// Biểu điểm chuẩn lập từ đáp án được giữ trong bộ nhớ đệm 6 giờ (giới hạn của CacheService), web giữ thêm ở máy.
var CB_BIEU_DIEM_GIAY = 21600;
// Mức chấm: đổi khi đổi quy tắc chấm để biểu điểm cũ trong bộ nhớ đệm không còn được dùng.
var CB_MUC_CHAM = 'nghiem-1';

/* Quy tắc chia điểm dùng chung cho bước lập biểu điểm và bước chấm (giữ giống hệt nhau để kết quả ổn định). */
var CB_QUY_TAC_CHIA =
    '- Cách chia điểm trong một câu: nếu đáp án/biểu điểm đã ghi điểm từng phần thì theo đúng biểu điểm. Nếu chỉ ghi điểm cả câu thì chia đều cho các phần (mỗi ý / mỗi phép tính / mỗi bước giải) và làm tròn đến 0,25. Nếu đáp án không ghi điểm câu thì chia đều thang điểm cho các câu, làm tròn đến 0,25, câu cuối nhận phần còn lại để tổng đúng thang.\n'
  + '- Môn Toán, câu tính (đặt tính rồi tính, tính nhẩm, điền số): mỗi phép tính là một phần.\n'
  + '- Môn Toán, bài toán có lời văn: mỗi bước giải gồm câu lời giải + phép tính + kết quả + danh số (đơn vị); đáp số là một phần riêng nếu biểu điểm có. Nếu biểu điểm không ghi thì danh số 0,25 điểm và câu lời giải 0,25 điểm (không quá một nửa điểm của bước), phần còn lại là phép tính và kết quả.\n'
  + '- Câu TỰ LUẬN: mỗi Ý trong đáp án là một phần; đáp án không chia điểm ý thì chia đều điểm câu cho các ý.\n';

/* Lược đồ JSON bắt buộc cho câu trả lời của Claude (structured outputs): AI không thể bỏ trường hay trả sai kiểu. */
function cbDoiTuong_(p) { return { type: 'object', additionalProperties: false, required: Object.keys(p), properties: p }; }
var CB_LUOC_DO_CHAM = cbDoiTuong_({
  ketQua: { type: 'array', items: cbDoiTuong_({
    hoTenDoc: { type: 'string' }, trangDau: { type: 'integer' },
    diem: { anyOf: [{ type: 'number' }, { type: 'null' }] },
    chiTiet: { type: 'array', items: cbDoiTuong_({
      cau: { type: 'string' }, diemToiDa: { type: 'number' }, diem: { type: 'number' },
      tru: { type: 'array', items: cbDoiTuong_({ phan: { type: 'string' }, lyDo: { type: 'string' }, diemTru: { type: 'number' } }) }
    }) },
    doTinCay: { type: 'string', enum: ['cao', 'trungbinh', 'thap'] }, baiDo: { type: 'boolean' }, ghiChu: { type: 'string' }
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

function chamBaiPDF(b) {
  const u = xacThucToken_(b.idToken);
  if (!vaiTro_(u.email)) throw new Error('Tài khoản ' + u.email + ' chưa được cấp quyền nhập điểm. Liên hệ quản trị để thêm email vào Danh_Muc.');
  if (!duocChamBai_(u.email)) throw new Error('Tài khoản ' + u.email + ' chưa được cấp quyền Chấm bài AI. Liên hệ quản trị để được tích quyền ở trang Phân quyền.');
  if (b && b.cheDo === 'bieuDiem') return lapBieuDiemChamBai_(b);
  if (!b || !b.dapAn || !b.baiLam || !b.dapAn.data || !b.baiLam.data) throw new Error('Thiếu file đáp án hoặc file bài làm.');
  if (b.dapAn.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE || b.baiLam.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE) throw new Error('Đoạn bài làm quá lớn, hãy tách nhỏ file.');
  var thang = Number(b.thangDiem) || 10;
  var dsTen = (b.dsHocSinh || []).slice(0, 80).map(String);
  var bieuDiem = chuoiBieuDiem_(b.bieuDiem);
  var lenh = 'Bạn là giáo viên tiểu học đang chấm bài kiểm tra môn ' + String(b.mon || '') + ', lớp ' + String(b.lop || '') + '.\n'
    + 'Tài liệu thứ nhất là ĐÁP ÁN / HƯỚNG DẪN CHẤM. Tài liệu thứ hai là BÀI LÀM của cả lớp: mỗi học sinh vài trang, được chụp hoặc scan lần lượt, tên học sinh ghi trên đầu bài.\n'
    + 'Với MỖI học sinh: đọc tên ghi trên bài, chấm từng câu đúng theo đáp án, cộng điểm trên thang ' + thang + ' điểm (nếu đáp án có điểm từng câu thì dùng điểm đó, nếu không thì chia đều).\n'
    + 'Quy tắc bắt buộc:\n'
    + '- MỨC CHẤM: chấm KHÁCH QUAN, ĐÚNG MỨC như giáo viên chấm thật; không nương tay, không cố cho học sinh điểm cao, cũng không khắt khe quá đáp án. Mỗi phần chỉ được điểm khi trên bài CÓ VIẾT và KHỚP đáp án; phần sai, thiếu, bỏ trắng, không đọc rõ hoặc không chắc chắn đúng thì KHÔNG được điểm phần đó. Không suy đoán ý định của học sinh, không tự sửa giúp, không "hiểu ngầm" là đúng.\n'
    + '- Đối chiếu từng phần: đọc đúng chữ/số học sinh viết rồi so với đáp án. Số, kết quả, đơn vị phải đúng giá trị; trắc nghiệm phải khoanh/chọn đúng MỘT phương án đúng (chọn nhiều phương án, tẩy xoá không rõ chọn gì thì 0 điểm); điền từ/nối/đúng-sai phải đúng từng chỗ, sai chỗ nào mất điểm chỗ đó.\n'
    + '- Chỉ chấm theo đáp án được cung cấp; không tự thêm tiêu chí. Phần nào chữ không đọc rõ: KHÔNG cho điểm phần đó (không đoán), ghi vào tru với lyDo "không đọc rõ" và đặt doTinCay = "thap". Luôn dùng đúng quy tắc này để chấm lại lần nữa vẫn ra cùng điểm.\n'
    + '- Mỗi học sinh đúng một mục, theo thứ tự xuất hiện trong file. Không bỏ sót, không bịa học sinh. Trang không có tên nhưng rõ ràng là đầu một bài mới (đề bắt đầu lại từ Câu 1/phần đầu đề) thì vẫn là một học sinh mới: hoTenDoc = "" và ghi "không thấy tên" vào ghiChu, vẫn chấm điểm.\n'
    + (bieuDiem ? '- BIỂU ĐIỂM CHUẨN (đã lập sẵn từ đáp án, dùng chung cho mọi phần và mọi lần chấm của đề này): ' + bieuDiem + '\n'
      + '  Chấm ĐÚNG theo biểu điểm chuẩn: chiTiet có đúng các câu này, cau ghi đúng mã câu, diemToiDa và điểm từng phần đúng như biểu điểm; KHÔNG tự chia lại điểm. Mỗi lần trừ ghi phan đúng tên phần trong biểu điểm.\n' : '')
    + '- Nếu tên đọc được trùng với một tên trong danh sách lớp dưới đây thì ghi đúng tên trong danh sách vào hoTenDoc; nếu không thì ghi nguyên văn tên đọc được.\n'
    + '- Không đọc được tên hoặc không chấm được thì diem = null và nêu lý do trong ghiChu.\n'
    + '- Câu TỰ LUẬN (trả lời bằng câu/đoạn văn, bài giải, giải thích): chấm theo từng Ý trong đáp án, mỗi ý đúng được điểm của ý đó; cho điểm từng phần, không cho điểm tối đa khi mới đúng một phần ý. Ý nêu chung chung, thiếu nội dung chính, sai kiến thức hoặc lạc đề thì không được điểm ý đó; ý đúng một phần thì chỉ được một phần điểm ý (bội 0,25). Nếu đáp án không chia điểm ý thì chia đều điểm câu cho các ý.\n'
    + '- Tự luận: chấp nhận cách diễn đạt khác của học sinh nếu ĐÚNG Ý theo đáp án; không đòi giống từng chữ. Không trừ điểm vì chữ xấu, gạch xoá hay lỗi chính tả nhẹ không làm sai từ cần trả lời (sai chính tả ở chính từ/tiếng đáp án yêu cầu, hoặc làm đổi nghĩa, thì phần đó sai), trừ khi đáp án có tiêu chí riêng về chính tả/trình bày/chữ viết thì chấm đúng tiêu chí đó. Không cho điểm ý mà học sinh không viết, không tự thêm ý ngoài đáp án.\n'
    + '- NGUYÊN TẮC "LÀM ĐẾN ĐÂU ĐƯỢC ĐIỂM ĐẾN ĐÓ": với mỗi câu, trước hết xác định điểm tối đa (diemToiDa) rồi CHIA điểm câu đó thành các PHẦN theo đáp án/biểu điểm (mỗi ý, mỗi phép tính, mỗi bước giải, đáp số...). Học sinh làm đúng phần nào được điểm phần đó. Chỉ TRỪ điểm của đúng phần bị lỗi, không trừ cả câu, không trừ phần làm đúng. Mỗi lần trừ ghi vào "tru" của câu đó: phan (phần nào), lyDo (lỗi gì), diemTru. diem của câu = diemToiDa trừ tổng diemTru; câu bỏ trắng thì diem = 0 và ghi một mục tru bằng cả diemToiDa (lyDo "không làm").\n'
    + (bieuDiem ? '' : CB_QUY_TAC_CHIA) + '- Tự chia điểm là việc bình thường, KHÔNG ghi gì về việc này vào canhBao hay ghiChu.\n'
    + '- Môn Toán, câu tính (đặt tính rồi tính, tính nhẩm, điền số): mỗi phép tính là một phần; sai kết quả phép nào chỉ mất điểm phép đó.\n'
    + '- Môn Toán, bài toán có lời văn: mỗi bước giải gồm câu lời giải + phép tính + kết quả + danh số (đơn vị); đáp số là một phần riêng nếu biểu điểm có. Trong một bước: phép tính và kết quả ĐÚNG nhưng danh số/đơn vị SAI hoặc THIẾU (ví dụ diện tích ghi cm thay vì cm²) thì chỉ trừ phần danh số (nếu biểu điểm không ghi thì trừ 0,25 điểm, không quá một nửa điểm của bước), giữ điểm phép tính. Thiếu hoặc sai câu lời giải nhưng phép tính đúng thì chỉ trừ phần lời giải (tương tự 0,25). Phép tính đúng nhưng tính sai kết quả thì trừ phần kết quả, giữ điểm phần phép tính đúng.\n'
    + '- Không trừ dây chuyền: bước sau dùng kết quả sai của bước trước nhưng cách làm và phép tính của bước sau đúng thì vẫn cho điểm bước sau (chỉ trừ ở bước gây ra lỗi). Đáp số sai chỉ vì kéo theo kết quả sai trước đó thì trừ phần đáp số theo biểu điểm, không trừ lại các bước.\n'
    + '- Làm đúng cách giải khác mà đáp án chưa nêu (cách làm hợp lý VÀ kết quả đúng, kiểm tra được) thì vẫn cho điểm phần đó; chỉ ghi kết quả đúng mà không có bước làm khi đáp án yêu cầu trình bày thì chỉ được điểm phần kết quả/đáp số, ghi rõ vào ghiChu và đặt doTinCay = "trungbinh".\n'
    + '- Tự luận mà chữ khó đọc, hoặc có thể hiểu theo hai cách, hoặc không chắc đúng ý: chỉ cho điểm phần chắc chắn đúng (phần còn lại không cho điểm), đặt doTinCay = "thap" và ghi rõ trong ghiChu để giáo viên xem lại.\n'
    + '- ghiChu: ngắn gọn, chỉ ghi điều giáo viên cần biết thêm (chữ khó đọc, cách giải khác, nghi ngờ...); KHÔNG cần liệt kê lại các lỗi đã ghi trong "tru" vì hệ thống tự tóm tắt.\n'
    + '- canhBao: để trống "" nếu không có vấn đề. Chỉ ghi khi giáo viên cần xử lý: trang mờ/thiếu trang, bài không đọc được, không thấy tên, file không đúng môn/đề. Không mô tả cách chấm hay cách chia điểm.\n'
    + (b.doan ? '- Tệp bài làm này CHỈ LÀ MỘT ĐOẠN ' + Number(b.doan.soTrang) + ' trang (từ trang ' + (Number(b.doan.tu) + 1) + ' của file gốc ' + Number(b.doan.tong) + ' trang). Chỉ chấm bài có TÊN ghi ở ' + Number(b.doan.soGan) + ' trang ĐẦU của đoạn (trang 1 đến ' + Number(b.doan.soGan) + '); các trang sau đó chỉ để đọc nốt bài đang dở. BỎ QUA: (a) các trang đầu đoạn không có tên (phần tiếp của bài trước), (b) bài mới bắt đầu sau trang ' + Number(b.doan.soGan) + ' (đoạn kế tiếp sẽ chấm).\n' : '')
    + '- trangDau = số thứ tự trang TRONG TỆP NÀY (bắt đầu từ 1) nơi có tên học sinh. chiTiet = từng câu theo đáp án (diemToiDa, diem, tru); tổng diemToiDa các câu bằng ' + thang + '; diem của học sinh phải bằng tổng diem các câu.\n'
    + (Array.isArray(b.chiCham) && b.chiCham.length ? '- LẦN NÀY CHỈ CHẤM bài của các học sinh sau (các bài khác bỏ qua, không đưa vào ketQua): ' + JSON.stringify(b.chiCham.slice(0, 80).map(String)) + '. Không thấy bài của em nào thì thôi, không bịa.\n' : '')
    + '- Trước khi trả kết quả, rà lại từng học sinh: mọi phần được điểm đều phải thấy rõ trên bài và khớp đáp án; mọi lỗi phải có mục trong tru. Bài chỉ đạt điểm tối đa khi KHÔNG còn lỗi nào.\n'
    + '- baiDo = true nếu bài của học sinh đó CHƯA HẾT ở trang cuối cùng của tệp này (còn câu/trang tiếp theo không có trong tệp); ngược lại false.\n'
    + (b.ghiChu ? '- Lưu ý của giáo viên: ' + String(b.ghiChu).slice(0, 500) + '\n' : '')
    + 'Danh sách lớp: ' + JSON.stringify(dsTen) + '\n'
    + 'Chỉ trả về MỘT đối tượng JSON, không kèm chữ nào khác, theo mẫu:\n'
    + '{"ketQua":[{"hoTenDoc":"","trangDau":1,"diem":0,"chiTiet":[{"cau":"1","diemToiDa":0,"diem":0,"tru":[{"phan":"","lyDo":"","diemTru":0}]}],"doTinCay":"cao|trungbinh|thap","baiDo":false,"ghiChu":""}],"canhBao":""}';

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
    return {
      hoTenDoc: String(x.hoTenDoc || '').slice(0, 100), trangDau: Number(x.trangDau) || null,
      diem: d === null ? null : Math.min(thang, Math.max(0, d)),
      doTinCay: tin, ghiChu: ghi.slice(0, 1000), baiDo: x.baiDo === true || x.baiDo === 'true',
      // Điểm từng câu: web hiện trong tệp Excel đối chiếu (máy chủ cũ không trả thì web để trống cột này)
      chiTiet: ct.slice(0, 60).map(function (c) { return { cau: c.cau, diem: c.diem }; })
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
      return { ai: 'gemini', chu: goiGeminiChamBai_(khoa.gemini, props.getProperty('GEMINI_MODEL') || CB_GEMINI_MAC_DINH, b, lenh) };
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
  return JSON.stringify(gon).slice(0, 12000);
}

/** Bước 1 của một lượt chấm: lập BIỂU ĐIỂM CHUẨN từ đáp án một lần, mọi phần (và mọi lần chấm lại) dùng chung.
 *  Đây là nguyên nhân chính khiến hai lần chấm lệch nhau: trước đây mỗi phần, mỗi lần AI tự chia điểm lại. */
function lapBieuDiemChamBai_(b) {
  if (!b.dapAn || !b.dapAn.data) throw new Error('Thiếu file đáp án.');
  if (b.dapAn.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE) throw new Error('File đáp án quá lớn.');
  var thang = Number(b.thangDiem) || 10;
  var khoa = 'cbBD:' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,
    [b.dapAn.data, thang, String(b.mon || ''), String(b.ghiChu || ''), CB_MUC_CHAM].join('|'), Utilities.Charset.UTF_8)).slice(0, 40);
  var cache = CacheService.getScriptCache(), cu = cache.get(khoa);
  if (cu) { try { return JSON.parse(cu); } catch (e) { /* hỏng thì lập lại */ } }
  var lenh = 'Bạn là giáo viên tiểu học. Tài liệu là ĐÁP ÁN / HƯỚNG DẪN CHẤM bài kiểm tra môn ' + String(b.mon || '') + ', thang ' + thang + ' điểm.\n'
    + 'Hãy lập BIỂU ĐIỂM CHI TIẾT để nhiều giáo viên chấm cùng một bài đều ra cùng điểm. Với mỗi câu của đề: cau (mã câu như trên đề, vd "1", "2a", "Bài 3"), diemToiDa, và phan = danh sách phần được chấm riêng (ten ngắn gọn nêu rõ ĐÁP ÁN ĐÚNG cụ thể cần có để được điểm (số, chữ, lựa chọn, ý chính), vd "Phép tính 1: 245 + 136 = 381", "Danh số cm²", "Ý 2: nêu được ...", diem).\n'
    + 'Quy tắc:\n' + CB_QUY_TAC_CHIA
    + '- Tổng diem các phần của một câu bằng diemToiDa của câu; tổng diemToiDa các câu bằng ' + thang + '. Điểm là bội của 0,25.\n'
    + '- Không bịa câu không có trong đáp án. Đáp án không đọc được hoặc không phải đáp án thì ghi canhBao.\n'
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
  var noiDung = [{ type: 'text', text: 'TÀI LIỆU 1 — ĐÁP ÁN:' }, Object.assign(khoiTaiLieuClaude_(b.dapAn), { cache_control: { type: 'ephemeral' } })];
  if (b.baiLam) noiDung.push({ type: 'text', text: 'TÀI LIỆU 2 — BÀI LÀM CỦA CẢ LỚP:' }, khoiTaiLieuClaude_(b.baiLam));
  noiDung.push({ type: 'text', text: lenh });
  function goi(coLuocDo) {
    var than = { model: model, max_tokens: 16000, messages: [{ role: 'user', content: noiDung }] };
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
  if (r.ma !== 200) throw new Error('AI (Claude) báo lỗi: ' + (r.j.error && r.j.error.message || r.ma));
  if (r.j.stop_reason === 'refusal') throw new Error('AI (Claude) từ chối chấm phần này, hãy thử lại.');
  return (r.j.content || []).map(function (c) { return c.type === 'text' ? c.text || '' : ''; }).join('');
}

function goiGeminiChamBai_(khoa, model, b, lenh) {
  model = String(model).replace(/^models\//, '').trim();
  function phan(f) { return { inline_data: { mime_type: f.mime || 'application/pdf', data: f.data } }; }
  // Gemini 3.x: Google khuyên bỏ temperature (để mặc định); model cũ 1.x/2.x giữ temperature 0 như trước
  var cauHinh = { responseMimeType: 'application/json', seed: CB_GEMINI_SEED };
  if (/^gemini-[12]\./.test(model)) cauHinh.temperature = 0;
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-goog-api-key': khoa },
    payload: JSON.stringify({
      contents: [{ parts: [{ text: 'TÀI LIỆU 1 — ĐÁP ÁN:' }, phan(b.dapAn)].concat(b.baiLam ? [{ text: 'TÀI LIỆU 2 — BÀI LÀM CỦA CẢ LỚP:' }, phan(b.baiLam)] : [], [{ text: lenh }]) }],
      generationConfig: cauHinh
    })
  });
  var j = {}; try { j = JSON.parse(res.getContentText()); } catch (e) { /* trả về không phải JSON */ }
  if (res.getResponseCode() !== 200) {
    var loi = (j.error && j.error.message) || String(res.getResponseCode());
    // GEMINI_MODEL trong Thuộc tính tập lệnh còn ghi model đã ngừng (vd gemini-2.5-flash): tự thử lại một lần bằng model mặc định
    if (model !== CB_GEMINI_MAC_DINH && (res.getResponseCode() === 404 || /no longer available|not found|deprecated/i.test(loi))) {
      return goiGeminiChamBai_(khoa, CB_GEMINI_MAC_DINH, b, lenh);
    }
    throw new Error('AI (Gemini) báo lỗi: ' + loi);
  }
  var ung = j.candidates && j.candidates[0];
  if (!ung || !ung.content) throw new Error('AI (Gemini) không trả lời' + (j.promptFeedback && j.promptFeedback.blockReason ? ' (' + j.promptFeedback.blockReason + ')' : '') + ', hãy thử lại.');
  // Bỏ các phần "suy nghĩ" (thought) nếu có, chỉ lấy câu trả lời
  return (ung.content.parts || []).filter(function (p) { return !p.thought; }).map(function (p) { return p.text || ''; }).join('');
}

function tachJsonChamBai_(s) {
  var t = String(s || '').replace(/```json|```/g, ''), a = t.indexOf('{'), z = t.lastIndexOf('}');
  if (a < 0 || z < a) throw new Error('AI trả lời không đúng định dạng, hãy thử lại.');
  try { return JSON.parse(t.slice(a, z + 1)); } catch (e) { throw new Error('AI trả lời bị cắt dở (bài quá nhiều), hãy tách file bài làm làm hai phần.'); }
}
