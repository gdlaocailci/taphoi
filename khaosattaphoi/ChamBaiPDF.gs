/**
 * CHẤM BÀI TỪ PDF — máy chủ (Google Apps Script), tệp thứ ba của dự án "KHẢO SÁT HỌC SINH".
 *
 * CÁCH GẮN VÀO DỰ ÁN (chỉ sửa 2 chỗ nhỏ trong Code.gs, không cần dán lại cả tệp):
 *  1) Tạo tệp ChamBaiPDF.gs (hoặc mở tệp đã có), dán đè toàn bộ nội dung tệp này.
 *  2) Trong Code.gs: đổi dòng  const PHIEN_BAN = '2026-12-18.14';  thành  '2026-12-18.15'
 *     và thêm 4 tên vào cuối danh sách routes (sau taiDeKiemTra):
 *         ..., taiDeKiemTra, chamBaiPDF, quyenChamBai, dsQuyenChamBai, capNhatQuyenChamBai };
 *  3) Cài đặt dự án > Thuộc tính tập lệnh: thêm MỘT trong hai khoá
 *         ANTHROPIC_API_KEY   (dùng Claude)   — tuỳ chọn ANTHROPIC_MODEL, mặc định 'claude-sonnet-5-5'
 *         GEMINI_API_KEY      (dùng Gemini)   — tuỳ chọn GEMINI_MODEL,    mặc định 'gemini-2.5-flash'
 *     Có cả hai thì dùng Claude; Claude lỗi (hết tiền, quá tải...) thì tự chuyển sang Gemini. Không dán khoá vào mã nguồn hay đưa lên GitHub.
 *  4) Triển khai > Quản lý triển khai > biểu tượng bút chì > Phiên bản mới > Triển khai (giữ nguyên URL).
 */

var CHAM_BAI_TOI_DA_BYTE = 12 * 1024 * 1024; // sau khi giải mã base64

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
  if (!b || !b.dapAn || !b.baiLam || !b.dapAn.data || !b.baiLam.data) throw new Error('Thiếu file đáp án hoặc file bài làm.');
  if (b.dapAn.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE || b.baiLam.data.length * 0.75 > CHAM_BAI_TOI_DA_BYTE) throw new Error('Đoạn bài làm quá lớn, hãy tách nhỏ file.');
  var thang = Number(b.thangDiem) || 10;
  var dsTen = (b.dsHocSinh || []).slice(0, 80).map(String);
  var lenh = 'Bạn là giáo viên tiểu học đang chấm bài kiểm tra môn ' + String(b.mon || '') + ', lớp ' + String(b.lop || '') + '.\n'
    + 'Tài liệu thứ nhất là ĐÁP ÁN / HƯỚNG DẪN CHẤM. Tài liệu thứ hai là BÀI LÀM của cả lớp: mỗi học sinh vài trang, được chụp hoặc scan lần lượt, tên học sinh ghi trên đầu bài.\n'
    + 'Với MỖI học sinh: đọc tên ghi trên bài, chấm từng câu đúng theo đáp án, cộng điểm trên thang ' + thang + ' điểm (nếu đáp án có điểm từng câu thì dùng điểm đó, nếu không thì chia đều).\n'
    + 'Quy tắc bắt buộc:\n'
    + '- Chỉ chấm theo đáp án được cung cấp; không tự thêm tiêu chí, không đoán khi chữ không đọc rõ — hãy cho điểm thấp hơn tin cậy và ghi doTinCay = "thap".\n'
    + '- Mỗi học sinh đúng một mục, theo thứ tự xuất hiện trong file. Không bỏ sót, không bịa học sinh.\n'
    + '- Nếu tên đọc được trùng với một tên trong danh sách lớp dưới đây thì ghi đúng tên trong danh sách vào hoTenDoc; nếu không thì ghi nguyên văn tên đọc được.\n'
    + '- Không đọc được tên hoặc không chấm được thì diem = null và nêu lý do trong ghiChu.\n'
    + '- Câu TỰ LUẬN (trả lời bằng câu/đoạn văn, bài giải, giải thích): chấm theo từng Ý trong đáp án, mỗi ý đúng được điểm của ý đó; cho điểm từng phần, không cho điểm tối đa khi mới đúng một phần ý. Nếu đáp án không chia điểm ý thì chia đều điểm câu cho các ý.\n'
    + '- Tự luận: chấp nhận cách diễn đạt khác của học sinh nếu ĐÚNG Ý theo đáp án; không đòi giống từng chữ. Không trừ điểm vì chữ xấu, gạch xoá hay lỗi chính tả nhẹ, trừ khi đáp án có tiêu chí riêng về chính tả/trình bày/chữ viết thì chấm đúng tiêu chí đó. Không cho điểm ý mà học sinh không viết, không tự thêm ý ngoài đáp án.\n'
    + '- Tự luận môn Toán: chấm cả phép tính/lời giải và đáp số theo đáp án. Làm đúng cách giải khác mà đáp án chưa nêu thì vẫn cho điểm phần đó, ghi rõ vào ghiChu và đặt doTinCay = "trungbinh". Đúng cách làm nhưng sai đáp số do tính nhầm thì chỉ trừ phần kết quả, không trừ cả câu.\n'
    + '- Tự luận mà chữ khó đọc, hoặc có thể hiểu theo hai cách, hoặc không chắc đúng ý: cho điểm phần chắc chắn, đặt doTinCay = "thap" và ghi rõ trong ghiChu để giáo viên xem lại.\n'
    + '- ghiChu: ngắn gọn, nêu các câu làm sai/thiếu (ví dụ "sai câu 3, 7"); với tự luận nêu rõ ý còn thiếu (ví dụ "câu 9: thiếu ý 2").\n'
    + (b.doan ? '- Tệp bài làm này CHỈ LÀ MỘT ĐOẠN ' + Number(b.doan.soTrang) + ' trang (từ trang ' + (Number(b.doan.tu) + 1) + ' của file gốc ' + Number(b.doan.tong) + ' trang). Chỉ chấm bài có TÊN ghi ở ' + Number(b.doan.soGan) + ' trang ĐẦU của đoạn (trang 1 đến ' + Number(b.doan.soGan) + '); các trang sau đó chỉ để đọc nốt bài đang dở. BỎ QUA: (a) các trang đầu đoạn không có tên (phần tiếp của bài trước), (b) bài mới bắt đầu sau trang ' + Number(b.doan.soGan) + ' (đoạn kế tiếp sẽ chấm).\n' : '')
    + '- trangDau = số thứ tự trang TRONG TỆP NÀY (bắt đầu từ 1) nơi có tên học sinh. chiTiet = điểm từng câu theo đáp án; diem phải bằng tổng chiTiet.\n'
    + (b.ghiChu ? '- Lưu ý của giáo viên: ' + String(b.ghiChu).slice(0, 500) + '\n' : '')
    + 'Danh sách lớp: ' + JSON.stringify(dsTen) + '\n'
    + 'Chỉ trả về MỘT đối tượng JSON, không kèm chữ nào khác, theo mẫu:\n'
    + '{"ketQua":[{"hoTenDoc":"","trangDau":1,"diem":0,"chiTiet":[{"cau":"1","diem":0}],"doTinCay":"cao|trungbinh|thap","ghiChu":""}],"canhBao":""}';

  var props = PropertiesService.getScriptProperties();
  var khoaClaude = props.getProperty('ANTHROPIC_API_KEY'), khoaGemini = props.getProperty('GEMINI_API_KEY');
  if (!khoaClaude && !khoaGemini) throw new Error('Máy chủ chưa có khoá AI (ANTHROPIC_API_KEY hoặc GEMINI_API_KEY) trong Thuộc tính tập lệnh.');
  // Ưu tiên Claude; Claude lỗi (hết tiền, quá tải, khoá sai...) mà có khoá Gemini thì tự chuyển sang Gemini
  var chu = null, loiClaude = '';
  if (khoaClaude) {
    try { chu = goiClaudeChamBai_(khoaClaude, props.getProperty('ANTHROPIC_MODEL') || 'claude-sonnet-5-5', b, lenh); }
    catch (e) { if (!khoaGemini) throw e; loiClaude = String(e.message || e); }
  }
  if (chu === null) chu = goiGeminiChamBai_(khoaGemini, props.getProperty('GEMINI_MODEL') || 'gemini-2.5-flash', b, lenh);
  var j = tachJsonChamBai_(chu);
  var ds = (j.ketQua || []).map(function (x) {
    var d = (x.diem === null || x.diem === undefined || x.diem === '') ? null : Number(x.diem);
    if (d !== null && isNaN(d)) d = null;
    var ct = Array.isArray(x.chiTiet) ? x.chiTiet : [];
    var tong = ct.reduce(function (t, c) { var v = Number(c && c.diem); return t + (isNaN(v) ? 0 : v); }, 0);
    var tin = ['cao', 'trungbinh', 'thap'].indexOf(x.doTinCay) >= 0 ? x.doTinCay : 'thap';
    var ghi = String(x.ghiChu || '');
    // Điểm tổng AI ghi khác tổng điểm từng câu: tin tổng từng câu (kiểm tra chéo) và đánh dấu để giáo viên xem lại
    if (ct.length && (d === null || Math.abs(tong - d) > 0.05)) {
      d = Math.round(tong * 10) / 10; ghi = 'Điểm tính lại từ chi tiết từng câu. ' + ghi;
      if (tin === 'cao') tin = 'trungbinh';
    }
    return {
      hoTenDoc: String(x.hoTenDoc || '').slice(0, 100), trangDau: Number(x.trangDau) || null,
      diem: d === null ? null : Math.min(thang, Math.max(0, d)),
      doTinCay: tin, ghiChu: ghi.slice(0, 1000),
      // Điểm từng câu: web hiện trong tệp Excel đối chiếu (máy chủ cũ không trả thì web để trống cột này)
      chiTiet: ct.slice(0, 60).map(function (c) {
        var v = (c && c.diem !== null && c.diem !== '') ? Number(c.diem) : NaN;
        return { cau: String((c && c.cau) || '').slice(0, 20), diem: isNaN(v) ? null : v };
      })
    };
  });
  if (!ds.length) throw new Error('AI không đọc được bài nào. Kiểm tra lại file (ảnh rõ, đúng môn) rồi thử lại.');
  var canhBao = String(j.canhBao || '').slice(0, 300);
  if (loiClaude) canhBao = ('Claude không dùng được (' + loiClaude.slice(0, 120) + ') nên đã chấm bằng Gemini, nên kiểm tra kỹ hơn. ' + canhBao).trim();
  return { ketQua: ds, canhBao: canhBao };
}

function khoiTaiLieuClaude_(f) {
  var loai = f.mime === 'application/pdf' ? 'document' : 'image';
  return { type: loai, source: { type: 'base64', media_type: f.mime || 'application/pdf', data: f.data } };
}

function goiClaudeChamBai_(khoa, model, b, lenh) {
  var res = UrlFetchApp.fetch('https://api.anthropic.com/v1/messages', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-api-key': khoa, 'anthropic-version': '2023-06-01' },
    payload: JSON.stringify({
      model: model, max_tokens: 16000,
      messages: [{ role: 'user', content: [
        { type: 'text', text: 'TÀI LIỆU 1 — ĐÁP ÁN:' }, Object.assign(khoiTaiLieuClaude_(b.dapAn), { cache_control: { type: 'ephemeral' } }),
        { type: 'text', text: 'TÀI LIỆU 2 — BÀI LÀM CỦA CẢ LỚP:' }, khoiTaiLieuClaude_(b.baiLam),
        { type: 'text', text: lenh }
      ] }]
    })
  });
  var j = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) throw new Error('AI (Claude) báo lỗi: ' + (j.error && j.error.message || res.getResponseCode()));
  return j.content.map(function (c) { return c.text || ''; }).join('');
}

function goiGeminiChamBai_(khoa, model, b, lenh) {
  function phan(f) { return { inline_data: { mime_type: f.mime || 'application/pdf', data: f.data } }; }
  var res = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(model) + ':generateContent', {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    headers: { 'x-goog-api-key': khoa },
    payload: JSON.stringify({
      contents: [{ parts: [{ text: 'TÀI LIỆU 1 — ĐÁP ÁN:' }, phan(b.dapAn), { text: 'TÀI LIỆU 2 — BÀI LÀM CỦA CẢ LỚP:' }, phan(b.baiLam), { text: lenh }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json' }
    })
  });
  var j = JSON.parse(res.getContentText());
  if (res.getResponseCode() !== 200) throw new Error('AI (Gemini) báo lỗi: ' + (j.error && j.error.message || res.getResponseCode()));
  return (j.candidates[0].content.parts || []).map(function (p) { return p.text || ''; }).join('');
}

function tachJsonChamBai_(s) {
  var t = String(s || '').replace(/```json|```/g, ''), a = t.indexOf('{'), z = t.lastIndexOf('}');
  if (a < 0 || z < a) throw new Error('AI trả lời không đúng định dạng, hãy thử lại.');
  try { return JSON.parse(t.slice(a, z + 1)); } catch (e) { throw new Error('AI trả lời bị cắt dở (bài quá nhiều), hãy tách file bài làm làm hai phần.'); }
}
