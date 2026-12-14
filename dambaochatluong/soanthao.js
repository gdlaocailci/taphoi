/**
 * TRỢ LÝ SOẠN THẢO VĂN BẢN TỰ ĐÁNH GIÁ (Thông tư 57/2026/TT-BGDĐT).
 * - Gợi ý khung "Mô tả hiện trạng" theo từng ý yêu cầu, trích mã minh chứng đã gắn (Phụ lục IV, mục II.2).
 * - Kiểm tra trích dẫn mã minh chứng trong nội dung mô tả.
 * - Lập Báo cáo tự đánh giá theo Mẫu số 1, Phụ lục V.
 * Chỉ dùng dữ liệu đã có trong phần mềm (phiếu chấm, minh chứng, số liệu đồng bộ, thông tin người dùng nhập).
 * Chỗ cần nhà trường tự viết được để trong ngoặc vuông [ ... ]; không tự sinh số liệu.
 * Phần hàm thuần (SoanThao) chạy được trong Node để kiểm thử.
 */
const SoanThao = (() => {
  const BAT_BUOC = ['1.3', '1.4', '2.1', '2.2', '3.1', '3.2', '4.1', '4.2'];
  const DS_TC = ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3', '3.1', '3.2', '3.3', '3.4', '3.5', '4.1', '4.2', '4.3'];
  const MA_MC = /MC\.\d\.\d\.\d{2}/g;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dsTC = r => String(r['Tiêu chí sử dụng'] || '').split(',').map(s => s.trim());
  const hopCap = (r, cap) => r['Cấp áp dụng'] === cap || r['Cấp áp dụng'] === 'Chung';
  const conHieuLuc = r => r['Trạng thái'] === 'Đã duyệt' || r['Trạng thái'] === 'Chờ duyệt';

  /** Mức đạt dạng số 0/1/2, hoặc null nếu chưa chấm. */
  function mucSo(p) {
    const v = p ? p['Mức đạt'] : '';
    return v === 0 || v === 1 || v === 2 ? v : (v === '0' || v === '1' || v === '2' ? Number(v) : null);
  }

  /** Minh chứng của tiêu chí theo từng ý (ghi chú "Đáp ứng ý 1.1: 1a 2b") và minh chứng chưa gắn ý. */
  function mcTheoY(ma, cap, dsMC) {
    const theoY = {}, khac = [];
    dsMC.filter(r => conHieuLuc(r) && hopCap(r, cap) && dsTC(r).includes(ma)).forEach(r => {
      let gan = false;
      for (const m of String(r['Ghi chú'] || '').matchAll(/Đáp ứng ý (\d\.\d): ((?:[12][a-e] ?)+)/g)) {
        if (m[1] !== ma) continue;
        m[2].trim().split(/\s+/).forEach(y => { (theoY[y] = theoY[y] || []).push(r); gan = true; });
      }
      if (!gan) khac.push(r);
    });
    return { theoY, khac };
  }

  function trichDan(ds) {
    const duyet = ds.filter(r => r['Trạng thái'] === 'Đã duyệt').map(r => r['Mã minh chứng']);
    const cho = ds.filter(r => r['Trạng thái'] === 'Chờ duyệt').map(r => r['Mã minh chứng']);
    return (duyet.length ? ' (' + duyet.join(', ') + ')' : '') + (cho.length ? ' [minh chứng chờ duyệt: ' + cho.join(', ') + ']' : '');
  }

  /**
   * Khung mô tả hiện trạng một mức. c: tiêu chí trong danh mục; muc: '1' | '2';
   * duLieu: các dòng DU_LIEU_DL đã lọc năm học (không bắt buộc).
   */
  function goiYMoTa(c, muc, cap, dsMC, duLieu = []) {
    const { theoY, khac } = mcTheoY(c.ma, cap, dsMC);
    const dsY = muc === '1' ? c.yeuCauMuc1 : c.yeuCauMuc2;
    const dong = [`Nhà trường thực hiện các yêu cầu Mức ${muc} như sau:`];
    dsY.forEach((nd, k) => {
      if (nd.startsWith('(Lưu ý')) return;
      const ds = theoY[muc + String.fromCharCode(97 + k)] || [];
      dong.push(`- ${nd}: ` + (ds.length
        ? `[mô tả việc nhà trường đã thực hiện, kết quả, số liệu cụ thể]${trichDan(ds)}.`
        : '[chưa có minh chứng gắn với ý này; bổ sung minh chứng hoặc ghi rõ hiện trạng].'));
    });
    if (muc === '1' && khac.length) dong.push(`- Minh chứng khác của tiêu chí (chưa gắn ý):${trichDan(khac)}.`);
    const sl = duLieu.filter(r => r['Mã tiêu chí'] === c.ma && r['Cấp'] === cap && r['Giá trị'] !== '' && r['Giá trị'] !== undefined);
    if (muc === '1' && sl.length) dong.push('- Số liệu đồng bộ từ sổ điện tử: ' +
      sl.map(r => `${r['Chỉ số']}: ${r['Giá trị']}` + (r['Thời điểm chốt'] ? ` (chốt ${r['Thời điểm chốt']})` : '')).join('; ') + '.');
    return dong.join('\n');
  }

  /** Kiểm tra trích dẫn: trả về danh sách nhắc nhở (rỗng là đạt). maHopLe: Set mã minh chứng có trong danh mục. */
  function kiemTraMoTa(text, maHopLe) {
    const t = String(text || '').trim(), loi = [];
    if (!t) return ['Chưa có nội dung mô tả.'];
    const ma = [...new Set(t.match(MA_MC) || [])];
    if (!ma.length) loi.push('Chưa trích dẫn mã minh chứng (Phụ lục IV, mục II.2).');
    const la = ma.filter(m => !maHopLe.has(m));
    if (la.length) loi.push('Mã không có trong danh mục minh chứng: ' + la.join(', ') + '.');
    if (/\[[^\]]*\]/.test(t)) loi.push('Còn nội dung trong ngoặc vuông [ ] cần hoàn thiện.');
    return loi;
  }

  /** Kết luận mức của một cấp học theo Điều 5 khoản 3 (cùng quy tắc với ketLuanCapHoc_ ở máy chủ). */
  function ketLuanCap(muc) {
    if (DS_TC.some(m => muc[m] === null || muc[m] === undefined)) return null;
    const bb = BAT_BUOC.map(m => muc[m]), con = DS_TC.filter(m => !BAT_BUOC.includes(m)).map(m => muc[m]);
    const dem = (a, f) => a.filter(f).length;
    if (dem(bb, v => v === 2) === 8 && dem(con, v => v === 2) >= 5 && dem(con, v => v >= 1) === 7) return 2;
    if (dem(bb, v => v >= 1) === 8 && dem(con, v => v >= 1) >= 5) return 1;
    return 0;
  }

  /** Bảng tổng hợp theo tiêu chuẩn: số tiêu chí, SL/% theo mức đạt cao nhất. */
  function tongHop(dm, muc) {
    const dong = dm.tieuChuan.map(tc => {
      const ds = dm.tieuChi.filter(c => c.tieuChuan === tc.ma).map(c => muc[c.ma]);
      return { ma: tc.ma, tong: ds.length, m0: ds.filter(v => v === 0).length, m1: ds.filter(v => v === 1).length, m2: ds.filter(v => v === 2).length };
    });
    const cong = ['tong', 'm0', 'm1', 'm2'].reduce((o, k) => (o[k] = dong.reduce((s, d) => s + d[k], 0), o), { ma: 'Cộng chung' });
    return dong.concat([cong]);
  }
  const phanTram = (a, b) => b ? (Math.round(a * 1000 / b) / 10).toString().replace('.', ',') : '0';

  /** Gợi ý điểm mạnh/hạn chế của tiêu chuẩn: gom từ phiếu chấm các tiêu chí (kèm mã tiêu chí). */
  function gomTieuChuan(dm, maTC, phieu, cot) {
    return dm.tieuChi.filter(c => c.tieuChuan === maTC).map(c => {
      const p = phieu.find(r => r['Mã tiêu chí'] === c.ma);
      const v = p && String(p[cot] || '').trim();
      return v ? `- Tiêu chí ${c.ma}: ${v}` : '';
    }).filter(Boolean).join('\n');
  }

  const doan = t => String(t || '').split(/\n+/).map(s => s.trim()).filter(Boolean).map(s => `<p>${s}</p>`).join('') || '<p>...</p>';
  /** Gắn liên kết điện tử cho mã minh chứng trong đoạn văn đã thoát ký tự (Phụ lục IV, mục II.3). */
  function ganLienKet(html, lienKet) {
    return html.replace(MA_MC, m => lienKet[m] ? `<a href="${esc(lienKet[m])}">${m}</a>` : m);
  }
  const x = b => b ? '×' : '';

  /**
   * Lập Báo cáo tự đánh giá (Mẫu số 1, Phụ lục V) dạng HTML.
   * d = {dm, cap, tenCap, namHoc, phieuCham, minhChung, tt (thông tin người dùng nhập)}
   */
  function taoBaoCao(d) {
    const { dm, cap, namHoc, phieuCham, minhChung } = d, tt = d.tt || {};
    const g = k => esc(tt[k] || '');
    const phieu = ma => phieuCham.find(r => r['Mã tiêu chí'] === ma) || {};
    const muc = {}; dm.tieuChi.forEach(c => { muc[c.ma] = mucSo(phieu(c.ma)); });
    const dsMC = minhChung.filter(r => r['Trạng thái'] === 'Đã duyệt' && hopCap(r, cap));
    const lienKet = {}; dsMC.forEach(r => { if (r['Liên kết']) lienKet[r['Mã minh chứng']] = r['Liên kết']; });
    const vb = t => ganLienKet(doan(esc(t)), lienKet);
    const nam = String(namHoc).slice(-4);
    const tieuDeBia = `<p class="giua">${g('coQuanQuanLy') || '... (CƠ QUAN QUẢN LÝ TRỰC TIẾP)'}<br><b><u>${g('tenTruong') || '... (CƠ SỞ GIÁO DỤC)'}</u></b></p>`;
    const kq = m => m === null ? 'chưa chấm' : (m === 0 ? 'không đạt Mức 1' : 'đạt Mức ' + m);
    const out = [];

    // Bìa ngoài, bìa trong
    out.push(`<div class="bia">${tieuDeBia}<p class="giua tieu-de">BÁO CÁO<br>TỰ ĐÁNH GIÁ CƠ SỞ GIÁO DỤC</p>
      <p class="giua">Cấp học: ${esc(d.tenCap)} · Năm học ${esc(namHoc)}</p><p class="giua">${g('diaDanh') || '....'} - NĂM ${esc(nam)}</p></div>`);
    const hd = String(tt.hoiDong || '').split('\n').map(s => s.split('|').map(t => t.trim())).filter(r => r[0]);
    out.push(`<div class="bia">${tieuDeBia}<p class="giua tieu-de">BÁO CÁO<br>TỰ ĐÁNH GIÁ CƠ SỞ GIÁO DỤC</p>
      <p class="giua"><b>DANH SÁCH VÀ CHỮ KÝ<br>THÀNH VIÊN HỘI ĐỒNG TỰ ĐÁNH GIÁ</b></p>
      <table><tr><th>TT</th><th>Họ và tên</th><th>Chức vụ</th><th>Nhiệm vụ</th><th>Chữ ký</th></tr>
      ${(hd.length ? hd : [['', '', 'Chủ tịch Hội đồng'], ['', '', 'Phó Chủ tịch Hội đồng'], ['', '', 'Thư ký Hội đồng'], ['', '', 'Ủy viên Hội đồng']])
        .map((r, i) => `<tr><td>${i + 1}</td><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td></td></tr>`).join('')}</table>
      <p class="giua">${g('diaDanh') || '....'} - NĂM ${esc(nam)}</p></div>`);

    // Mục lục
    out.push('<h2 class="giua">MỤC LỤC</h2><table><tr><th>NỘI DUNG</th></tr>' +
      ['Danh mục các chữ viết tắt', '<b>Phần I. TỔNG QUAN</b>', '<b>Phần II. TỰ ĐÁNH GIÁ</b>']
        .concat(...dm.tieuChuan.map(tc => [`<b>Tiêu chuẩn ${tc.ma}</b>`].concat(
          dm.tieuChi.filter(c => c.tieuChuan === tc.ma).map(c => `Tiêu chí ${c.ma}`), [`<b>Kết luận về Tiêu chuẩn ${tc.ma}</b>`])),
        ['<b>Phần III. KẾT LUẬN CHUNG</b>', '<b>Phần IV. PHỤ LỤC</b>']).map(t => `<tr><td>${t}</td></tr>`).join('') + '</table>');
    out.push(`<h2 class="giua">DANH MỤC CÁC CHỮ VIẾT TẮT</h2>${vb(tt.vietTat || 'CSGD: Cơ sở giáo dục\nMC: Minh chứng\nTĐG: Tự đánh giá')}`);

    // Phần I
    out.push(`<h2 class="giua">Phần I. TỔNG QUAN</h2><h3>1. Thông tin chung</h3>
      <p>a) Tên cơ sở giáo dục: ${g('tenTruong') || '...'}</p><p>b) Địa chỉ, thông tin liên hệ: ${g('diaChi') || '...'}</p>
      <p>c) Cơ quan quản lý trực tiếp: ${g('coQuanQuanLy') || '...'}</p><p>d) Loại hình và cấp học: ${g('loaiHinh') || '...'}</p>
      <p>đ) Năm thành lập: ${g('namThanhLap') || '...'}</p><p>e) Quy mô:</p>${vb(tt.quyMo)}
      <h3>2. Bối cảnh và đặc điểm</h3><p>a) Điều kiện kinh tế - xã hội địa phương:</p>${vb(tt.ktxh)}
      <p>b) Thuận lợi:</p>${vb(tt.thuanLoi)}<p>c) Khó khăn:</p>${vb(tt.khoKhan)}<p>d) Đặc điểm người học:</p>${vb(tt.nguoiHoc)}
      <h3>3. Mục đích, phạm vi, thời gian thực hiện tự đánh giá</h3>
      <p>a) Mục đích</p><p>Báo cáo tự đánh giá được xây dựng nhằm:</p>
      <p>- Phân tích thực trạng chất lượng giáo dục của cơ sở giáo dục trên cơ sở các tiêu chuẩn, tiêu chí bảo đảm chất lượng;</p>
      <p>- Xác định điểm mạnh, điểm hạn chế và nguyên nhân của những hạn chế trong quá trình tổ chức và thực hiện hoạt động giáo dục;</p>
      <p>- Làm căn cứ để xây dựng, điều chỉnh và triển khai kế hoạch cải tiến chất lượng giáo dục theo hướng liên tục, thực chất và có minh chứng;</p>
      <p>- Tăng cường năng lực tự chủ, tự chịu trách nhiệm của cơ sở giáo dục trong quản lý và bảo đảm chất lượng.</p>
      <p>b) Phạm vi</p><p>Phạm vi tự đánh giá bao gồm toàn bộ hoạt động của cơ sở giáo dục liên quan đến việc bảo đảm chất lượng giáo dục, cụ thể:</p>
      <p>- Các điều kiện bảo đảm chất lượng (đội ngũ, cơ sở vật chất, thiết bị, môi trường giáo dục...);</p>
      <p>- Hoạt động tổ chức và thực hiện chương trình giáo dục;</p><p>- Hoạt động giáo dục, dạy học, trải nghiệm và hỗ trợ người học;</p>
      <p>- Kết quả giáo dục và sự phát triển toàn diện của người học;</p><p>- Công tác quản lý, điều hành và cải tiến chất lượng của cơ sở giáo dục.</p>
      <p>Việc tự đánh giá được thực hiện theo từng tiêu chuẩn, tiêu chí quy định, bảo đảm tính hệ thống, đầy đủ và dựa trên minh chứng.</p>
      <p>c) Thời gian thực hiện tự đánh giá</p>
      <p>- Tự đánh giá được thực hiện định kỳ hằng năm, gắn với chu kỳ kế hoạch năm học của cơ sở giáo dục;</p>
      <p>- Thời gian tổng hợp, hoàn thiện báo cáo tự đánh giá: ${g('thoiGian') || '...'};</p>
      <p>- Kết quả tự đánh giá được cập nhật liên tục làm cơ sở cho việc xây dựng và điều chỉnh kế hoạch cải tiến chất lượng giáo dục của năm học tiếp theo.</p>
      <h3>4. Quá trình thực hiện tự đánh giá</h3><p>a) Lập kế hoạch tự đánh giá:</p>${vb(tt.lapKeHoach)}
      <p>b) Tổ chức thực hiện:</p>${vb(tt.toChuc)}<p>c) Kiểm tra, phân tích:</p>${vb(tt.kiemTra)}<p>d) Tổng hợp và xác nhận kết quả tự đánh giá:</p>${vb(tt.tongHopXacNhan)}`);

    // Phần II
    out.push('<h2 class="giua">Phần II. TỰ ĐÁNH GIÁ</h2>');
    dm.tieuChuan.forEach(tc => {
      const dsC = dm.tieuChi.filter(c => c.tieuChuan === tc.ma);
      out.push(`<h3>Tiêu chuẩn ${tc.ma}: ${esc(tc.ten)}</h3>`);
      dsC.forEach(c => {
        const p = phieu(c.ma), m = muc[c.ma];
        out.push(`<p><b><i>Tiêu chí ${c.ma}: ${esc(c.ten)}</i></b>${c.batBuoc ? ' (tiêu chí bắt buộc)' : ''}</p>
          <p><i>Mức 1:</i> ${esc(c.muc1)}</p><p><i>Mức 2:</i> ${esc(c.muc2)}</p>
          <p><i>Không đạt Mức 1:</i> Không đáp ứng một trong các yêu cầu của Mức 1.</p><p>Mô tả hiện trạng:</p>
          <table><tr><th>Mức</th><th>Hiện trạng, kết quả đạt được của tiêu chí đến thời điểm đánh giá (kèm theo mã minh chứng)</th><th>Đánh giá (Đạt/Không đạt)</th></tr>
          <tr><td>Mức 1</td><td>${vb(p['Mô tả hiện trạng Mức 1 (kèm mã MC)'])}</td><td>${esc(p['Kết quả Mức 1'])}</td></tr>
          <tr><td>Mức 2</td><td>${vb(p['Mô tả hiện trạng Mức 2 (kèm mã MC)'])}</td><td>${esc(p['Kết quả Mức 2'])}</td></tr></table>
          <p>Tự đánh giá: Tiêu chí ${kq(m)}.</p>`);
      });
      const k = 'tc' + tc.ma + '_';
      out.push(`<p><b>Đánh giá chung về Tiêu chuẩn ${tc.ma}:</b></p>
        <p><b>1. Điểm mạnh nổi bật của Tiêu chuẩn ${tc.ma}:</b></p>${vb(tt[k + 'diemManh'])}
        <p><b>2. Điểm hạn chế trọng tâm của Tiêu chuẩn ${tc.ma} và nguyên nhân cốt lõi:</b></p>${vb(tt[k + 'hanChe'])}
        <p><b>3. Định hướng cải tiến chất lượng:</b></p>
        <p>a) Phân tích chung về xu hướng chất lượng của Tiêu chuẩn ${tc.ma} trong 03 năm học liên tiếp trước thời điểm tự đánh giá:</p>${vb(tt[k + 'xuHuong'])}
        <p>b) Các vấn đề trọng tâm cần ưu tiên cải tiến ở Tiêu chuẩn ${tc.ma}:</p>${vb(tt[k + 'uuTien'])}
        <p><b>4. Tổng hợp kết quả đánh giá các tiêu chí của Tiêu chuẩn ${tc.ma}:</b></p>
        <table><tr><th rowspan="2">Tiêu chí</th><th rowspan="2">Không đạt</th><th colspan="2">Đạt</th></tr><tr><th>Mức 1</th><th>Mức 2</th></tr>
        ${dsC.map(c => `<tr><td>Tiêu chí ${c.ma}</td><td class="giua">${x(muc[c.ma] === 0)}</td><td class="giua">${x(muc[c.ma] >= 1)}</td><td class="giua">${x(muc[c.ma] === 2)}</td></tr>`).join('')}</table>`);
    });

    // Phần III
    const th = tongHop(dm, muc), mucCS = ketLuanCap(muc);
    out.push(`<h2 class="giua">Phần III. KẾT LUẬN</h2><h3>1. Khái quát về mức độ đáp ứng tiêu chuẩn chất lượng giáo dục của cơ sở giáo dục</h3>${vb(tt.khaiQuat)}
      <h3>2. Tổng hợp kết quả tự đánh giá</h3><p>a) Bảng tổng hợp kết quả đánh giá tiêu chí</p>
      <table><tr><th rowspan="2">Tiêu chuẩn, Tiêu chí</th><th rowspan="2">Không đạt Mức 1</th><th colspan="2">Đạt</th></tr><tr><th>Mức 1</th><th>Mức 2</th></tr>
      ${dm.tieuChuan.map(tc => `<tr><td><b>Tiêu chuẩn ${tc.ma}</b></td><td></td><td></td><td></td></tr>` +
        dm.tieuChi.filter(c => c.tieuChuan === tc.ma).map(c => `<tr><td>Tiêu chí ${c.ma}</td><td class="giua">${x(muc[c.ma] === 0)}</td><td class="giua">${x(muc[c.ma] >= 1)}</td><td class="giua">${x(muc[c.ma] === 2)}</td></tr>`).join('')).join('')}
      <tr><td><b>Cộng chung</b></td><td class="giua">${th[4].m0}</td><td class="giua">${th[4].m1 + th[4].m2}</td><td class="giua">${th[4].m2}</td></tr></table>
      <p>b) Bảng tổng hợp chung</p>
      <table><tr><th rowspan="3">Tiêu chuẩn</th><th rowspan="3">Tổng số tiêu chí</th><th colspan="6">Tổng hợp kết quả đánh giá tiêu chí trong tiêu chuẩn</th></tr>
      <tr><th colspan="2">Không đạt</th><th colspan="2">Mức 1</th><th colspan="2">Mức 2</th></tr><tr><th>SL</th><th>%</th><th>SL</th><th>%</th><th>SL</th><th>%</th></tr>
      ${th.map(r => `<tr><td>${r.ma === 'Cộng chung' ? '<b>Cộng chung</b>' : 'Tiêu chuẩn ' + r.ma}</td><td class="giua">${r.tong}</td>` +
        ['m0', 'm1', 'm2'].map(k => `<td class="giua">${r[k]}</td><td class="giua">${phanTram(r[k], r.tong)}</td>`).join('') + '</tr>').join('')}</table>
      <p class="ghi-chu-bc">Ghi chú: cột Mức 1, Mức 2 của bảng b tính theo mức đạt cao nhất của từng tiêu chí.</p>
      <h3>3. Mức đạt của cơ sở giáo dục</h3>
      <p>${mucCS === null ? 'Chưa chấm đủ 15 tiêu chí: chưa xác định được mức đạt.' : (mucCS ? `Cơ sở giáo dục đạt Mức ${mucCS}.` : 'Cơ sở giáo dục không đạt Mức 1.')}${tt.ghiChuMuc ? ' ' + g('ghiChuMuc') : ''}</p>
      <h3>4. Đề xuất, kiến nghị</h3><p>a) Với Sở Giáo dục và Đào tạo:</p>${vb(tt.kienNghiSo)}
      <p>b) Với Ủy ban nhân dân${tt.tenUBND ? ' ' + g('tenUBND') : '...'}:</p>${vb(tt.kienNghiUBND)}<p>c) Với tổ chức, cá nhân liên quan (nếu có):</p>${vb(tt.kienNghiKhac)}
      <p>Hiệu trưởng (Giám đốc) cơ sở giáo dục chịu trách nhiệm về tính trung thực, chính xác của thông tin, số liệu và minh chứng trong báo cáo tự đánh giá./.</p>
      <table class="ky"><tr><td></td><td class="giua"><i>${g('diaDanh') || '...'}, ngày ... tháng ... năm ${esc(nam)}</i><br><b>HIỆU TRƯỞNG</b><br><i>(Ký tên, đóng dấu)</i><br><br><br><br><b>${g('hieuTruong')}</b></td></tr></table>`);

    // Phần IV
    const daTrich = new Set(phieuCham.flatMap(p => (String(p['Mô tả hiện trạng Mức 1 (kèm mã MC)'] || '') + ' ' + String(p['Mô tả hiện trạng Mức 2 (kèm mã MC)'] || '')).match(MA_MC) || []));
    const dsPL = dsMC.slice().sort((a, b) => String(a['Mã minh chứng']).localeCompare(String(b['Mã minh chứng']), 'vi', { numeric: true }));
    out.push(`<h2 class="giua">Phần IV. PHỤ LỤC</h2><p class="giua"><i>(Kèm theo báo cáo tự đánh giá)</i></p><p>Phụ lục kèm theo báo cáo tự đánh giá gồm có:</p>
      <p>1. Cơ sở dữ liệu (theo biểu mẫu đính kèm).</p><p>2. Các tư liệu, tài liệu liên quan: Quyết định thành lập Hội đồng TĐG, Thư ký; kế hoạch TĐG; các bảng biểu tổng hợp, thống kê.</p>
      <p>3. Danh mục minh chứng.</p><p>4. Văn bản, tài liệu khác có liên quan.</p>
      <h3 class="giua">DANH MỤC MINH CHỨNG</h3>
      <table><tr><th>TT</th><th>Mã minh chứng</th><th>Tên minh chứng</th><th>Định dạng, vị trí lưu trữ hoặc đường dẫn điện tử</th><th>Ghi chú</th></tr>
      ${dsPL.map((r, i) => `<tr><td>${i + 1}</td><td>${ganLienKet(esc(r['Mã minh chứng']), lienKet)}</td><td>${esc(r['Tên minh chứng'])}${r['Số/ký hiệu, ngày ban hành'] ? '; ' + esc(r['Số/ký hiệu, ngày ban hành']) : ''}</td>
        <td>${[r['Định dạng'], r['Nguồn'], r['Vị trí bản giấy']].filter(Boolean).map(esc).join('; ')}${r['Liên kết'] ? `<br><a href="${esc(r['Liên kết'])}">Mở tệp</a>` : ''}</td>
        <td>${daTrich.has(r['Mã minh chứng']) ? '' : 'Chưa trích dẫn trong báo cáo'}</td></tr>`).join('')}</table>`);
    return out.join('\n');
  }

  /** Rà soát trước khi in: tiêu chí chưa chấm, mô tả thiếu/sai trích dẫn, mục Phần I còn trống. */
  function raSoatBaoCao(d) {
    const { dm, cap, phieuCham, minhChung } = d, tt = d.tt || {};
    const maHopLe = new Set(minhChung.filter(r => r['Trạng thái'] === 'Đã duyệt' && hopCap(r, cap)).map(r => r['Mã minh chứng']));
    const kq = [];
    dm.tieuChi.forEach(c => {
      const p = phieuCham.find(r => r['Mã tiêu chí'] === c.ma) || {}, m = mucSo(p);
      if (m === null) { kq.push([c.ma, 'Chưa chấm tiêu chí.']); return; }
      kiemTraMoTa(p['Mô tả hiện trạng Mức 1 (kèm mã MC)'], maHopLe).forEach(t => kq.push([c.ma + ' Mức 1', t]));
      if (m === 2 || p['Kết quả Mức 2']) kiemTraMoTa(p['Mô tả hiện trạng Mức 2 (kèm mã MC)'], maHopLe).forEach(t => kq.push([c.ma + ' Mức 2', t]));
    });
    [['tenTruong', 'Tên cơ sở giáo dục'], ['coQuanQuanLy', 'Cơ quan quản lý trực tiếp'], ['quyMo', 'Quy mô'], ['khaiQuat', 'Phần III, mục 1'], ['hieuTruong', 'Họ tên Hiệu trưởng']]
      .forEach(([k, t]) => { if (!String(tt[k] || '').trim()) kq.push(['Thông tin chung', `Chưa nhập: ${t}.`]); });
    return kq;
  }

  return { mucSo, mcTheoY, goiYMoTa, kiemTraMoTa, ketLuanCap, tongHop, gomTieuChuan, taoBaoCao, raSoatBaoCao, esc };
})();
if (typeof module !== 'undefined') module.exports = SoanThao;
