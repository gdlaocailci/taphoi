/** Giao diện tab "Soạn báo cáo": nhập thông tin, rà soát, xem trước, tải Word, in PDF (Mẫu số 1, Phụ lục V). Dùng SoanThao (soanthao.js). */
const BaoCao = (() => {
  // [khóa, nhãn, kiểu: 'o' ô một dòng | 'v' vùng văn bản, gợi ý]
  const TRUONG = [
    ['h', 'Bìa và thông tin chung (Phần I, mục 1)'],
    ['coQuanQuanLy', 'Cơ quan quản lý trực tiếp', 'o', 'Ví dụ: UBND xã ...'],
    ['tenTruong', 'Tên cơ sở giáo dục', 'o'],
    ['diaChi', 'Địa chỉ, thông tin liên hệ', 'o'],
    ['loaiHinh', 'Loại hình và cấp học', 'o', 'Ví dụ: Công lập; Tiểu học và THCS'],
    ['namThanhLap', 'Năm thành lập', 'o'],
    ['diaDanh', 'Địa danh ghi ở bìa và ngày ký', 'o'],
    ['hieuTruong', 'Họ tên Hiệu trưởng', 'o'],
    ['quyMo', 'Quy mô (số lớp, số học sinh, số cán bộ quản lý, giáo viên, nhân sự hỗ trợ giáo dục)', 'v'],
    ['hoiDong', 'Thành viên Hội đồng tự đánh giá (mỗi dòng: Họ tên | Chức vụ | Nhiệm vụ)', 'v', 'Nguyễn Văn A | Hiệu trưởng | Chủ tịch Hội đồng'],
    ['vietTat', 'Danh mục chữ viết tắt (mỗi dòng một mục)', 'v'],
    ['h', 'Bối cảnh, mục đích, quá trình (Phần I, mục 2–4)'],
    ['ktxh', 'Điều kiện kinh tế - xã hội địa phương', 'v'],
    ['thuanLoi', 'Thuận lợi', 'v'],
    ['khoKhan', 'Khó khăn', 'v'],
    ['nguoiHoc', 'Đặc điểm người học', 'v'],
    ['thoiGian', 'Thời gian tổng hợp, hoàn thiện báo cáo', 'o', 'Ví dụ: tháng 5/2027'],
    ['lapKeHoach', 'Lập kế hoạch tự đánh giá (quyết định thành lập Hội đồng, kế hoạch tự đánh giá)', 'v'],
    ['toChuc', 'Tổ chức thực hiện (phân công nhiệm vụ, thu thập minh chứng, rà soát hoạt động giáo dục)', 'v'],
    ['kiemTra', 'Kiểm tra, phân tích (phân tích minh chứng, đối chiếu yêu cầu tiêu chí, xác định mức đạt)', 'v'],
    ['tongHopXacNhan', 'Tổng hợp và xác nhận kết quả tự đánh giá', 'v']
  ];
  const TRUONG_CUOI = [
    ['h', 'Kết luận (Phần III)'],
    ['khaiQuat', 'Khái quát mức độ đáp ứng tiêu chuẩn; mức độ ổn định, bền vững của hệ thống bảo đảm chất lượng nội bộ', 'v'],
    ['ghiChuMuc', 'Ghi chú thêm về mức đạt (không bắt buộc)', 'o'],
    ['kienNghiSo', 'Đề xuất, kiến nghị với Sở Giáo dục và Đào tạo', 'v'],
    ['tenUBND', 'Tên Ủy ban nhân dân nhận kiến nghị', 'o', 'Ví dụ: xã ...'],
    ['kienNghiUBND', 'Đề xuất, kiến nghị với Ủy ban nhân dân', 'v'],
    ['kienNghiKhac', 'Đề xuất, kiến nghị với tổ chức, cá nhân liên quan (nếu có)', 'v']
  ];
  const TRUONG_TC = ma => [
    ['h', `Đánh giá chung về Tiêu chuẩn ${ma}`],
    [`tc${ma}_diemManh`, 'Điểm mạnh nổi bật', 'v'],
    [`tc${ma}_hanChe`, 'Điểm hạn chế trọng tâm và nguyên nhân cốt lõi', 'v'],
    [`tc${ma}_xuHuong`, 'Xu hướng chất lượng trong 03 năm học liên tiếp (đã cải thiện, chưa cải thiện, biến động)', 'v'],
    [`tc${ma}_uuTien`, 'Vấn đề trọng tâm cần ưu tiên cải tiến', 'v']
  ];

  const khoa = () => `baoCaoTDG|${namHoc()}|${TrangThai.cap}`;
  function doc() { try { return JSON.parse(localStorage.getItem(khoa()) || '{}'); } catch (e) { return {}; } }
  function ghi(tt) { localStorage.setItem(khoa(), JSON.stringify(tt)); }
  function dsTruong() {
    return TRUONG.concat(...TrangThai.danhMuc.tieuChuan.map(tc => TRUONG_TC(tc.ma)), TRUONG_CUOI);
  }

  function ve() {
    if (!TrangThai.danhMuc) return;
    if (!Api.coToken() || !namHoc()) { $('formBaoCao').innerHTML = '<p class="ghichu">Đăng nhập để soạn báo cáo của năm học hiện hành.</p>'; return; }
    const tt = doc();
    if (!tt.tenTruong && TrangThai.tongQuan?.cauHinh?.tenTruong) tt.tenTruong = TrangThai.tongQuan.cauHinh.tenTruong;
    $('formBaoCao').innerHTML = dsTruong().map(([k, nhan, kieu, goiY]) => k === 'h'
      ? `<h3 class="rong">${esc(nhan)}${nhan.startsWith('Đánh giá chung') ? ` <button type="button" class="phu-nut nho gomTC" data-tc="${nhan.slice(-1)}">Gợi ý từ phiếu chấm</button>` : ''}</h3>`
      : `<label class="${kieu === 'v' ? 'rong' : ''}">${esc(nhan)}${kieu === 'v'
        ? `<textarea name="${k}" placeholder="${esc(goiY || '')}">${esc(tt[k])}</textarea>`
        : `<input name="${k}" value="${esc(tt[k])}" placeholder="${esc(goiY || '')}">`}</label>`).join('');
    $('formBaoCao').oninput = () => ghi(Object.fromEntries(new FormData($('formBaoCao'))));
    document.querySelectorAll('.gomTC').forEach(b => b.onclick = () => gomTieuChuan(b.dataset.tc));
    $('ghiChuBaoCao').textContent = `Bản nháp lưu trên trình duyệt này, theo năm học ${namHoc() || '(chưa đăng nhập)'} và cấp ${TrangThai.cap === 'TH' ? 'Tiểu học' : 'THCS'}. Phần II lấy từ phiếu chấm; danh mục minh chứng lấy các minh chứng đã duyệt.`;
  }

  /** Điền điểm mạnh, hạn chế của tiêu chuẩn từ phiếu chấm vào ô còn trống. */
  function gomTieuChuan(ma) {
    const f = $('formBaoCao'); let n = 0;
    [['diemManh', 'Điểm mạnh'], ['hanChe', 'Hạn chế']].forEach(([k, cot]) => {
      const o = f.elements[`tc${ma}_${k}`], v = SoanThao.gomTieuChuan(TrangThai.danhMuc, ma, TrangThai.phieuCham, cot);
      if (o && !o.value.trim() && v) { o.value = v; n++; }
    });
    ghi(Object.fromEntries(new FormData(f)));
    bao(n ? `Đã điền gợi ý cho Tiêu chuẩn ${ma}; đồng chí rút gọn thành nhận định chung của tiêu chuẩn.` : 'Ô đã có nội dung hoặc phiếu chấm chưa ghi điểm mạnh, hạn chế.', !n);
  }

  /** Gợi ý quy mô từ số liệu đồng bộ (chỉ dùng số đã có, không tự sinh). */
  async function goiYQuyMo() {
    if (!Api.coToken()) { bao('Cần đăng nhập Google.', true); return; }
    const ds = (TrangThai.duLieu = await Api.goi('duLieuDinhLuong', { namHoc: namHoc() }))
      .filter(r => r['Cấp'] === TrangThai.cap && ['Số lớp', 'Tổng số học sinh'].includes(r['Chỉ số']) && r['Giá trị'] !== '');
    if (!ds.length) { bao('Chưa có số lớp, số học sinh đồng bộ cho năm học này (tab Dữ liệu định lượng).', true); return; }
    const o = $('formBaoCao').elements.quyMo;
    o.value = (o.value ? o.value + '\n' : '') + ds.map(r => `${r['Chỉ số']}: ${r['Giá trị']}` + (r['Thời điểm chốt'] ? ` (sổ điện tử, chốt ${r['Thời điểm chốt']})` : '')).join('; ') +
      '; số cán bộ quản lý, giáo viên, nhân sự hỗ trợ giáo dục: [...]';
    ghi(Object.fromEntries(new FormData($('formBaoCao'))));
    bao('Đã thêm số lớp, số học sinh từ sổ điện tử; bổ sung số liệu đội ngũ.');
  }

  function duLieuBaoCao() {
    return { dm: TrangThai.danhMuc, cap: TrangThai.cap, tenCap: TrangThai.cap === 'TH' ? 'Tiểu học' : 'Trung học cơ sở', namHoc: namHoc(),
      phieuCham: TrangThai.phieuCham, minhChung: TrangThai.minhChung, tt: Object.fromEntries(new FormData($('formBaoCao'))) };
  }
  function canDangNhap() {
    if (Api.coToken() && TrangThai.phieuCham.length) return true;
    bao('Cần đăng nhập và có phiếu chấm năm học hiện hành.', true); return false;
  }

  function raSoat() {
    if (!canDangNhap()) return;
    const kq = SoanThao.raSoatBaoCao(duLieuBaoCao());
    $('ketQuaRaSoatBC').innerHTML = kq.length ? bang(['Mục', 'Nội dung cần hoàn thiện'], kq.map(r => r.map(esc)))
      : '<p class="ghichu">Không phát hiện nội dung cần hoàn thiện.</p>';
    bao(kq.length ? `Còn ${kq.length} nội dung cần hoàn thiện trước khi in.` : 'Báo cáo đủ nội dung để in.', kq.length > 0);
  }

  const CSS_IN = `body{font-family:"Times New Roman",serif;font-size:13pt;line-height:1.4}h2{font-size:14pt;margin:18pt 0 6pt}h3{font-size:13pt;margin:10pt 0 4pt}
    p{margin:3pt 0;text-align:justify}table{border-collapse:collapse;width:100%;margin:6pt 0}th,td{border:1px solid #000;padding:3pt 5pt;vertical-align:top;font-size:12pt}
    td p{margin:0 0 3pt}.giua{text-align:center}.tieu-de{font-weight:bold;font-size:15pt;margin:120pt 0 40pt}.bia{border:2px solid #000;padding:20pt;margin-bottom:20pt;page-break-after:always}
    .ky td{border:0;width:50%}.ghi-chu-bc{font-size:11pt;font-style:italic}a{color:#1d4ed8}`;
  function vanBan() {
    return `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Báo cáo tự đánh giá ${esc(namHoc())}</title>
      <style>@page{size:A4;margin:2cm 2cm 2cm 3cm}${CSS_IN}</style></head><body>${SoanThao.taoBaoCao(duLieuBaoCao())}</body></html>`;
  }
  function xemTruoc() {
    if (!canDangNhap()) return;
    $('xemTruocBC').srcdoc = vanBan(); $('xemTruocBC').classList.remove('an');
  }
  function taiWord() {
    if (!canDangNhap()) return;
    // HTML lưu đuôi .doc: Word mở trực tiếp, giữ bảng và liên kết; mở xong chọn Lưu thành .docx nếu cần.
    const blob = new Blob(['﻿' + vanBan()], { type: 'application/msword' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `BaoCaoTDG_${TrangThai.cap}_${namHoc()}.doc`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  function inPdf() {
    if (!canDangNhap()) return;
    const w = window.open('', '_blank');
    if (!w) { bao('Trình duyệt chặn cửa sổ mới; cho phép cửa sổ bật lên rồi thử lại.', true); return; }
    w.document.write(vanBan()); w.document.close(); w.focus(); setTimeout(() => w.print(), 400);
  }

  function khoiTao() {
    $('nutRaSoatBC').onclick = raSoat;
    $('nutXemBC').onclick = xemTruoc;
    $('nutWordBC').onclick = taiWord;
    $('nutInBC').onclick = inPdf;
    $('nutQuyMo').onclick = () => chay(goiYQuyMo);
    document.querySelector('[data-tab="baocao"]').addEventListener('click', ve);
  }
  return { khoiTao, ve };
})();
