/**
 * Hạn nộp minh chứng theo tiêu chí: TỰ ĐỘNG theo thời điểm hình thành minh chứng (mochan.js).
 * Nhãn cảnh báo, khung tổng hợp đầu trang, bảng theo dõi ở tab Tổng quan.
 * Quản trị chỉ cần (nếu muốn) đổi ngày của 2 mốc (đầu năm, cuối năm); hạn riêng từng tiêu chí là tùy chọn ghi đè.
 * Dữ liệu lưu ở trang HAN_NOP và CAU_HINH (HanNop.gs).
 */
const HanNop = (() => {
  let duLieu = { han: {}, nguong: 7, namHoc: '', moc: {} };

  const homNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const doiNgay = s => s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '';
  const namHocHan = () => duLieu.namHoc || namHoc();
  function ngayMoc() {
    const kq = {};
    THU_TU_MOC.forEach(m => { kq[m] = ngayMocHan(namHocHan(), duLieu.moc?.[m] || MOC_HAN[m].macDinh); });
    return kq;
  }
  const tenTT = maTC => (TrangThai.danhMuc?.tieuChi.find(c => c.ma === maTC)?.luaChonMinhChung || []).filter(x => x.nguon === 'Thông tư').map(x => x.ten);
  const mcTC = maTC => TrangThai.minhChung.filter(r => r['Năm học'] === namHocHan() && r['Trạng thái'] !== 'Hết giá trị' &&
    String(r['Tiêu chí sử dụng']).split(',').map(s => s.trim()).includes(maTC));

  function trangThai(maTC) {
    return trangThaiTieuChi(tenTT(maTC), mcTC(maTC).map(r => r['Tên minh chứng']), duLieu.han[maTC], ngayMoc(), homNay(), duLieu.nguong);
  }
  const CHU = {
    'xong': () => '✓ Đã đủ minh chứng',
    'du-moc': () => '✓ Đã có MC các mốc',
    'chua-dat': () => 'Chưa có hạn',
    'con-han': n => `Còn ${n} ngày`,
    'sap-han': n => `⚠ Sắp đến hạn: còn ${n} ngày`,
    'hom-nay': () => '⚠ Hôm nay là hạn cuối',
    'qua-han': n => `⛔ Quá hạn ${n} ngày`
  };
  const tenMoc = m => m === 'RIENG' ? 'hạn riêng do quản trị đặt' : (MOC_HAN[m]?.ten || '');
  /** Nhãn màu; gon = true dùng trong danh sách tiêu chí. */
  function nhan(maTC, gon) {
    if (!Api.coToken() || !TrangThai.danhMuc) return '';
    const tt = trangThai(maTC);
    const chu = CHU[tt.loai](tt.soNgay);   // cùng một chữ ở mọi nơi (danh sách tiêu chí, chi tiết, Tổng quan, khung đầu trang)
    const goiY = tt.han ? `Hạn nộp ${doiNgay(tt.han)} (mốc ${tenMoc(tt.moc)}): tiêu chí còn thiếu minh chứng của mốc này` :
      tt.loai === 'du-moc' ? 'Đã có minh chứng cho mọi mốc của tiêu chí' : '';
    return `<span class="nhan han-${tt.loai}" title="${esc(goiY)}">${esc(chu)}</span>`;
  }

  /** Tiêu chí người đang đăng nhập phụ trách. Hội đồng: tiêu chí được phân công hoặc có email trong ô nhắc thêm; vai trò khác: tất cả. */
  function tieuChiCuaToi() {
    const t = TrangThai.toi, tatCa = TrangThai.danhMuc.tieuChi.map(c => c.ma);
    if (!t || t.vaiTro !== 'HOI_DONG') return tatCa;
    const pc = String(t.phanCong).split(',').map(s => s.trim());
    return tatCa.filter(ma => pc.includes('Tất cả') || pc.includes(ma) ||
      String(duLieu.han[ma]?.emailThem || '').toLowerCase().includes(String(t.email).toLowerCase()));
  }
  const duocDanhDauDu = ma => duocSuaTC(ma);   // Quản trị hoặc Hội đồng được phân công

  async function tai() {
    dat(await Api.goi('hanNop'));
  }
  /** Nhận dữ liệu hạn nộp đã có sẵn (máy chủ trả kèm khi mở trang hoặc khi lưu). */
  function dat(d) {
    duLieu = d;
    veTatCa();
  }
  /** Sau khi lưu: dùng dữ liệu trả kèm nếu có, không thì tải lại như trước. */
  async function capNhat(kq) {
    if (kq && kq.hanNop) dat(kq.hanNop); else await tai();
  }
  function veTatCa() {
    veBanner(); veQuanLy(); veDsTieuChi();
    if (TrangThai.tcDangChon && $('chiTietHan')) { $('chiTietHan').outerHTML = oChiTiet(TrangThai.tcDangChon); ganChiTiet(TrangThai.tcDangChon); }
  }

  // ---------- Khung cảnh báo đầu trang ----------
  function veBanner() {
    const o = $('canhBaoHan');
    if (!Api.coToken() || !TrangThai.danhMuc) { o.className = 'an'; return; }
    const ds = tieuChiCuaToi().map(ma => ({ ma, tt: trangThai(ma) }));
    const dem = (...loai) => ds.filter(x => loai.includes(x.tt.loai)).length;
    const dem2 = (chu, lop, n) => `<span class="nhan ${n ? 'han-' + lop : 'han-chua-dat'}">${chu}: ${n}</span>`;
    const gap = ds.filter(x => ['qua-han', 'hom-nay', 'sap-han'].includes(x.tt.loai)).sort((a, b) => (a.tt.han < b.tt.han ? -1 : 1));
    const ai = TrangThai.toi?.vaiTro === 'HOI_DONG' ? 'các tiêu chí đồng chí phụ trách' : 'toàn trường';
    o.innerHTML = `<b>⏰ Hạn nộp minh chứng (${ai}):</b>
      ${dem2('Quá hạn', 'qua-han', dem('qua-han'))} ${dem2('Sắp đến hạn', 'sap-han', dem('sap-han', 'hom-nay'))}
      ${dem2('Còn hạn', 'con-han', dem('con-han'))} ${dem2('Đã có MC các mốc', 'du-moc', dem('du-moc', 'xong'))}
      ${gap.length ? '<div class="han-gap">Cần nộp gấp: ' + gap.slice(0, 8).map(x =>
        `<button type="button" class="phu-nut nho moTCHan" data-ma="${x.ma}" title="Hạn ${doiNgay(x.tt.han)}">Tiêu chí ${x.ma} · ${esc(tenMoc(x.tt.moc))} · ${esc(CHU[x.tt.loai](x.tt.soNgay))}</button>`).join(' ') + (gap.length > 8 ? ` <span class="ghichu">và ${gap.length - 8} tiêu chí khác (xem bảng ở tab Tổng quan)</span>` : '') + '</div>' :
        '<span class="ghichu"> Không có tiêu chí nào sắp đến hạn.</span>'}`;
    o.className = 'canh-bao-han ' + (dem('qua-han') ? 'do' : gap.length ? 'vang' : 'xanh');
    o.querySelectorAll('.moTCHan').forEach(b => b.onclick = () => {
      document.querySelector('[data-tab="tieuchi"]').click(); chonTieuChi(b.dataset.ma); window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  // ---------- Khung hạn nộp trong chi tiết tiêu chí: hạn từng mốc ----------
  function oChiTiet(maTC) {
    if (!Api.coToken() || !TrangThai.danhMuc) return '';
    const h = duLieu.han[maTC] || {}, tt = trangThai(maTC), dsTT = tenTT(maTC);
    const dong = tt.cacMoc.map(x => {
      // Chỉ mốc đang tính hạn mới mang nhãn hạn (trùng nhãn ở Tổng quan); mốc thiếu khác ghi trung tính để không lệch cảnh báo.
      const dangTinh = x.can && !x.soMC && x.mocHan === tt.moc;
      const ttMoc = x.soMC ? { loai: 'du-moc' } : dangTinh ? tt : { loai: 'chua-dat' };
      const chu = x.soMC ? `✓ Đã có ${x.soMC} MC` : !x.can ? '' : dangTinh ? CHU[tt.loai](tt.soNgay) : (tt.moc === 'RIENG' ? 'Chưa có MC' : 'Chưa có MC (xét sau khi xong mốc trước)');
      const loaiTT = dsTT.filter(t => mocHinhThanh(t) === x.moc);
      return `<tr${dangTinh ? ' class="moc-dang-tinh"' : ''}><td><b>${esc(MOC_HAN[x.moc].ten)}</b>${dangTinh ? ' ◀' : ''}</td><td>${doiNgay(x.han)}</td>
        <td>${chu ? `<span class="nhan han-${ttMoc.loai}">${esc(chu)}</span>` : ''}</td>
        <td class="ghichu">${loaiTT.length ? esc(loaiTT.join('; ')) : '(không có trong gợi ý Thông tư)'}</td></tr>`;
    }).join('');
    const sua = duocDanhDauDu(maTC);
    return `<div class="han-chi-tiet" id="chiTietHan"><div><b>Hạn nộp minh chứng của tiêu chí (giống tab Tổng quan):</b> ${nhan(maTC)}
        ${tt.han ? `<span class="ghichu">mốc ${esc(tenMoc(tt.moc))}, hạn ${doiNgay(tt.han)}</span>` : ''}
        <span class="ghichu">· Tiêu chí ${esc(MOC_HAN[tt.mocTC].ten.toLowerCase())}</span>
        ${h.ghiChu ? `<span class="ghichu">· ${esc(h.ghiChu)}</span>` : ''}</div>
      <table class="bang-moc"><thead><tr><th>Mốc</th><th>Hạn</th><th>Tình trạng</th><th>Minh chứng Thông tư thuộc mốc này</th></tr></thead><tbody>${dong}</tbody></table>
      <p class="ghichu">Phần mềm đọc tên minh chứng: văn bản (kế hoạch, quyết định, quy chế...) nộp đầu năm học, kết quả (báo cáo, biên bản, sổ, bảng tổng hợp...) nộp cuối năm học. Tiêu chí chủ yếu là văn bản (kế hoạch, tổ chức, đội ngũ) là tiêu chí đầu năm; tiêu chí về tổ chức hoạt động, kết quả là tiêu chí cuối năm, khi đó văn bản cũng nộp chậm nhất ở mốc cuối năm. Hạn của tiêu chí là mốc sớm nhất còn thiếu minh chứng.${h.han ? ' Tiêu chí này đang dùng hạn riêng do quản trị đặt.' : ''}</p>
      ${sua ? `<label class="dong"><span><input type="checkbox" id="chonDaDu" ${h.daDu ? 'checked' : ''}> Đã đủ minh chứng cho tiêu chí này (tắt cảnh báo và email nhắc)</span></label>` : ''}</div>`;
  }
  function ganChiTiet(maTC) {
    const o = $('chonDaDu'); if (!o) return;
    o.onchange = () => chay(async () => {
      const h = duLieu.han[maTC] || {};
      let kq = null;
      try {
        kq = await Api.goi('luuHanNop', { dsTieuChi: [{ maTC, han: h.han || '', emailThem: h.emailThem || '', ghiChu: h.ghiChu || '', daDu: o.checked }] }, true);
        bao(o.checked ? `Đã đánh dấu tiêu chí ${maTC} đủ minh chứng.` : `Đã bỏ đánh dấu đủ minh chứng của tiêu chí ${maTC}.`);
      } finally { await capNhat(kq); }
    });
  }

  /** Mốc của một tên minh chứng, kèm ngày hạn: dùng ở Kho minh chứng. */
  function moTaMoc(ten) {
    const m = mocHinhThanh(ten), ngay = ngayMoc()[m];
    return `${MOC_HAN[m].ten}${ngay ? ' – hạn ' + doiNgay(ngay) : ''}`;
  }

  // ---------- Bảng theo dõi hạn (tab Tổng quan) ----------
  function veQuanLy() {
    const o = $('bangHanNop');
    if (!Api.coToken() || !TrangThai.danhMuc) { o.innerHTML = 'Đăng nhập để xem.'; return; }
    const qt = laQuanTri(), nm = ngayMoc();
    const dong = TrangThai.danhMuc.tieuChi.map((c, k) => {
      const h = duLieu.han[c.ma] || {}, du = duocDanhDauDu(c.ma), tt = trangThai(c.ma);
      const demMoc = tt.cacMoc.filter(x => x.can).map(x => `<span class="nhan ${x.soMC ? 'han-du-moc' : 'han-chua-dat'}">${esc(MOC_HAN[x.moc].ten)}: ${x.soMC}</span>`).join(' ');
      return `<tr data-ma="${c.ma}">
        <td><b>${c.ma}</b> ${esc(c.ten)}</td>
        <td>${tt.han ? doiNgay(tt.han) + `<br><span class="ghichu">${esc(tenMoc(tt.moc))}</span>` : '<span class="ghichu">—</span>'}</td>
        <td>${nhan(c.ma)}</td>
        <td>${demMoc}</td>
        <td class="giua"><input type="checkbox" class="oDu" ${h.daDu ? 'checked' : ''} ${du ? '' : 'disabled'}></td>
        <td>${qt ? `<input type="date" class="oHan" value="${esc(h.han || '')}" title="Để trống để dùng hạn tự động">` : (h.han ? doiNgay(h.han) : '')}</td>
        <td>${qt ? `<input class="oEmail" value="${esc(h.emailThem || '')}" ${k ? '' : 'placeholder="vd: gv.a@gmail.com"'}>` : esc(h.emailThem || '')}</td>
        <td>${qt ? `<input class="oGhiChu" value="${esc(h.ghiChu || '')}" ${k ? '' : 'placeholder="vd: nộp bản có chữ ký"'}>` : esc(h.ghiChu || '')}</td></tr>`;
    }).join('');
    const coSua = TrangThai.danhMuc.tieuChi.some(c => duocDanhDauDu(c.ma));
    const oMoc = m => qt ? `<label class="dong">${esc(MOC_HAN[m].ten)}: <input class="oMoc" data-moc="${m}" value="${esc(duLieu.moc?.[m] || MOC_HAN[m].macDinh)}" size="6" placeholder="dd/mm"></label>`
      : `<span>${esc(MOC_HAN[m].ten)}: <b>${doiNgay(nm[m])}</b></span>`;
    o.innerHTML = `
      <details class="huong-dan"><summary>📘 Hạn nộp được tính thế nào? (bấm để xem)</summary><ol>
        <li>Phần mềm đọc <b>tên minh chứng</b> để xếp vào 2 nhóm:
          <ul>${THU_TU_MOC.map(m => `<li><b>${esc(MOC_HAN[m].ten)}</b>: ${esc(MOC_HAN[m].moTa)}.</li>`).join('')}</ul></li>
        <li>Mỗi tiêu chí cần các nhóm có trong minh chứng gợi ý của Thông tư 57 cho tiêu chí đó (xem khung "Hạn nộp" khi mở từng tiêu chí).</li>
        <li><b>Tính chất tiêu chí</b>: tiêu chí có minh chứng gợi ý chủ yếu là văn bản (kế hoạch, tổ chức bộ máy, đội ngũ) là tiêu chí <b>đầu năm</b>; tiêu chí về tổ chức hoạt động, kết quả (ví dụ các tiêu chí 3.x, 4.x) là tiêu chí <b>cuối năm</b>, khi đó cả văn bản của tiêu chí cũng nộp chậm nhất ở mốc cuối năm.</li>
        <li><b>Hạn của tiêu chí</b> là mốc sớm nhất mà tiêu chí chưa có minh chứng thuộc nhóm đó. Nộp xong nhóm này thì hạn tự chuyển sang mốc kế tiếp.</li>
        <li>Không cần nhập hạn từng tiêu chí. ${qt ? 'Quản trị chỉ đổi ngày các mốc (nếu lịch của trường khác) rồi bấm Lưu.' : 'Quản trị có thể đổi ngày các mốc.'} Cột "Hạn riêng" chỉ dùng khi một tiêu chí cần hạn khác hẳn.</li>
        <li>Tích <b>Đã đủ</b> khi tiêu chí đã đủ minh chứng để tắt cảnh báo và email nhắc.</li>
        ${qt ? '<li>Email nhắc: bấm <b>Gửi email nhắc ngay</b>, hoặc bật nhắc tự động mỗi sáng trong bảng tính: trình đơn <b>Kiểm định TT57 &gt; Bật email nhắc hạn nộp hằng ngày</b>.</li>' : ''}
      </ol><p class="ghichu">Màu: <span class="nhan han-con-han">Còn hạn</span> <span class="nhan han-sap-han">Sắp đến hạn (còn ${duLieu.nguong} ngày trở xuống)</span> <span class="nhan han-hom-nay">Hôm nay là hạn</span> <span class="nhan han-qua-han">Quá hạn</span> <span class="nhan han-du-moc">Đã có MC các mốc</span>. Ngày các mốc là đề xuất theo lịch năm học thông thường, không phải quy định của Thông tư.</p></details>
      <div class="loc moc-han"><b>Ngày các mốc năm học ${esc(namHocHan())}:</b> ${THU_TU_MOC.map(oMoc).join(' ')}</div>
      <table class="bang-han"><thead><tr><th>Tiêu chí</th><th>Hạn tự động</th><th>Trạng thái</th><th>Số MC theo nhóm</th><th>Đã đủ</th><th>Hạn riêng (không bắt buộc)</th><th>Email nhận nhắc thêm</th><th>Ghi chú</th></tr></thead><tbody>${dong}</tbody></table>
      ${coSua ? `<button type="button" id="nutLuuHan">Lưu</button>` : ''}
      ${qt ? ' <button type="button" class="phu-nut" id="nutGuiNhac">Gửi email nhắc ngay</button>' : ''}
      <p class="ghichu">Số MC: minh chứng đã nộp trong năm học (kể cả đang chờ duyệt), xếp nhóm theo tên.</p>`;
    if ($('nutLuuHan')) $('nutLuuHan').onclick = () => chay(async () => {
      const moc = {};
      o.querySelectorAll('.oMoc').forEach(i => { moc[i.dataset.moc] = i.value.trim(); });
      if (Object.values(moc).some(v => !/^\d{1,2}\/\d{1,2}$/.test(v))) { bao('Ngày mốc ghi dạng ngày/tháng, ví dụ 15/10.', true); return; }
      const ds = [...o.querySelectorAll('tbody tr')].filter(tr => duocDanhDauDu(tr.dataset.ma)).map(tr => {
        const ma = tr.dataset.ma, h = duLieu.han[ma] || {};
        return { maTC: ma, daDu: tr.querySelector('.oDu').checked,
          han: qt ? tr.querySelector('.oHan').value : (h.han || ''),
          emailThem: qt ? tr.querySelector('.oEmail').value : (h.emailThem || ''),
          ghiChu: qt ? tr.querySelector('.oGhiChu').value : (h.ghiChu || '') };
      });
      const nut = $('nutLuuHan'); nut.disabled = true;
      let kq = null;
      try { kq = await Api.goi('luuHanNop', qt ? { dsTieuChi: ds, moc } : { dsTieuChi: ds }, true); bao('Đã lưu.'); }
      finally { await capNhat(kq); }
    });
    if ($('nutGuiNhac')) $('nutGuiNhac').onclick = () => chay(async () => {
      if (!window.confirm('Gửi email nhắc cho người phụ trách các tiêu chí sắp đến hạn hoặc quá hạn (chưa đánh dấu Đã đủ)?')) return;
      const kq = await Api.goi('guiNhacHanNop', {}, true);
      bao(kq.soEmail ? `Đã gửi ${kq.soEmail} email nhắc hạn nộp.` : 'Không có tiêu chí nào sắp đến hạn hoặc quá hạn, nên chưa gửi email.');
    });
  }

  return { tai, dat, nhan, oChiTiet, ganChiTiet, veTatCa, trangThai, moTaMoc, doiNgay };
})();
