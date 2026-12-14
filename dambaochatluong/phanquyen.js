/** Tab "Phân quyền": quản trị thêm, sửa, xóa thành viên trang PHAN_QUYEN. Máy chủ kiểm tra lại mọi thay đổi. */
const PhanQuyen = (() => {
  let ds = [], dangSua = '';
  const MO_TA = {
    QUAN_TRI: 'Làm được mọi việc, chấm mọi tiêu chí, duyệt minh chứng, cấp quyền.',
    HOI_DONG: 'Chấm và sửa phiếu các tiêu chí được phân công; nộp, sửa minh chứng (không duyệt); rà soát.',
    NOP_MC: 'Chỉ nộp minh chứng và xem.',
    XEM: 'Chỉ xem.'
  };

  async function tai() {
    ds = await Api.goi('dsPhanQuyen');
    veBang();
  }
  /** Sau khi lưu/xóa: dùng danh sách máy chủ trả kèm; máy chủ cũ không trả thì tải lại như trước. */
  async function capNhat(kq) {
    if (Array.isArray(kq?.ds)) { ds = kq.ds; veBang(); } else await tai();
  }

  function veBang() {
    $('bangPhanQuyen').innerHTML = bang(['Email', 'Họ tên', 'Vai trò', 'Tiêu chí phân công', 'Ghi chú', ''],
      ds.map(r => [esc(r.email), esc(r.hoTen), oVaiTro(r),
        esc(r.phanCong), esc(r.ghiChu),
        `<button type="button" class="phu-nut nho suaPQ" data-email="${esc(r.email)}">Sửa</button>` +
        (r.email === TrangThai.toi.email || r.macDinh ? '' : `<button type="button" class="phu-nut nho xoaPQ" data-email="${esc(r.email)}">Xóa</button>`)]));
    document.querySelectorAll('.suaPQ').forEach(b => b.onclick = () => moForm(ds.find(r => r.email === b.dataset.email)));
    document.querySelectorAll('.chonVaiTro').forEach(o => o.onchange = () => doiVaiTro(o.dataset.email, o.value));
    document.querySelectorAll('.xoaPQ').forEach(b => b.onclick = () => xoa(b.dataset.email));
  }

  /** Ô Vai trò trong bảng: chọn trực tiếp; quản trị mặc định cố định. */
  function oVaiTro(r) {
    if (r.macDinh) return '<b>Quản trị</b> <span class="nhan dt">mặc định</span>';
    const hopLe = !!TEN_VAI_TRO[r.vaiTro];
    return `<select class="chonVaiTro${hopLe ? '' : ' sai'}" data-email="${esc(r.email)}">` +
      (hopLe ? '' : `<option selected disabled>${esc(r.vaiTro || '(trống)')} – chưa hợp lệ</option>`) +
      Object.keys(TEN_VAI_TRO).map(k => `<option value="${k}" ${k === r.vaiTro ? 'selected' : ''}>${TEN_VAI_TRO[k]}</option>`).join('') + '</select>';
  }

  function doiVaiTro(email, vaiTro) {
    const r = ds.find(x => x.email === email);
    if (vaiTro === 'HOI_DONG' && r.vaiTro !== 'HOI_DONG') {   // cần chọn tiêu chí phân công
      moForm(Object.assign({}, r, { vaiTro, phanCong: '' }));
      bao('Chọn tiêu chí phân công cho thành viên Hội đồng rồi bấm Lưu.'); return;
    }
    chay(async () => {
      let kq = null;
      try {
        kq = await Api.goi('luuPhanQuyen', { emailCu: email, email, hoTen: r.hoTen, vaiTro, phanCong: r.phanCong, ghiChu: r.ghiChu }, true);
        bao(`Đã đổi vai trò của ${email} thành ${TEN_VAI_TRO[vaiTro]}.`);
      } finally { await capNhat(kq); }
    });
  }

  function moForm(r) {
    r = r || { email: '', hoTen: '', vaiTro: 'HOI_DONG', phanCong: '', ghiChu: '' };
    dangSua = r.email;
    const pc = String(r.phanCong).split(',').map(s => s.trim());
    const f = $('formPhanQuyen');
    f.classList.remove('an');
    f.innerHTML = `<h3 class="rong">${dangSua ? 'Sửa quyền: ' + esc(dangSua) : 'Thêm thành viên'}</h3>
      <label>Email Google dùng để đăng nhập<input name="email" type="email" required value="${esc(r.email)}" ${dangSua === TrangThai.toi.email || r.macDinh ? 'readonly' : ''}></label>
      <label>Họ tên<input name="hoTen" value="${esc(r.hoTen)}"></label>
      <label>Vai trò<select name="vaiTro" ${r.macDinh ? 'disabled' : ''}>${Object.keys(TEN_VAI_TRO).map(k => `<option value="${k}" ${k === r.vaiTro ? 'selected' : ''}>${TEN_VAI_TRO[k]}</option>`).join('')}</select>
        <span class="ghichu" id="moTaVaiTro"></span></label>
      <label>Ghi chú<input name="ghiChu" value="${esc(r.ghiChu)}"></label>
      <fieldset class="rong" id="oPhanCong"><legend>Tiêu chí phân công</legend>
        <label class="dong"><span><input type="checkbox" id="pcTatCa" ${pc.includes('Tất cả') ? 'checked' : ''}> <b>Tất cả tiêu chí</b></span></label>
        <div class="luoi-tc">${TrangThai.danhMuc.tieuChuan.map(tc => `<div><b>Tiêu chuẩn ${tc.ma}</b>` +
          TrangThai.danhMuc.tieuChi.filter(c => c.tieuChuan === tc.ma).map(c =>
            `<label class="dong"><span><input type="checkbox" class="pcTC" value="${c.ma}" ${pc.includes(c.ma) ? 'checked' : ''}> ${c.ma}. ${esc(c.ten)}</span></label>`).join('') + '</div>').join('')}</div>
      </fieldset>
      <div class="rong"><button type="submit">Lưu</button> <button type="button" class="phu-nut" id="huyPQ">Hủy</button></div>`;
    const capNhat = () => {
      const vt = f.vaiTro.value, tatCa = $('pcTatCa').checked;
      $('moTaVaiTro').textContent = MO_TA[vt];
      $('oPhanCong').classList.toggle('an', vt !== 'HOI_DONG');
      document.querySelectorAll('.pcTC').forEach(o => { o.disabled = tatCa; });
    };
    f.vaiTro.onchange = capNhat; $('pcTatCa').onchange = capNhat; capNhat();
    $('huyPQ').onclick = () => f.classList.add('an');
    f.onsubmit = ev => { ev.preventDefault(); luu(); };
    f.scrollIntoView({ behavior: 'smooth' });
  }

  function luu() {
    const f = $('formPhanQuyen');
    const phanCong = $('pcTatCa').checked ? 'Tất cả' : [...document.querySelectorAll('.pcTC:checked')].map(o => o.value).join(', ');
    const d = { emailCu: dangSua, email: f.email.value.trim(), hoTen: f.hoTen.value.trim(), vaiTro: f.vaiTro.disabled ? 'QUAN_TRI' : f.vaiTro.value, phanCong, ghiChu: f.ghiChu.value.trim() };
    if (d.vaiTro === 'HOI_DONG' && !phanCong) { bao('Chọn ít nhất một tiêu chí cho thành viên Hội đồng.', true); return; }
    chay(async () => {
      const kq = await Api.goi('luuPhanQuyen', d, true);
      bao('Đã lưu quyền cho ' + d.email + '.');
      f.classList.add('an'); await capNhat(kq);
    });
  }

  function xoa(email) {
    if (!confirm('Xóa quyền truy cập của ' + email + '?')) return;
    chay(async () => { const kq = await Api.goi('xoaPhanQuyen', { email }, true); bao('Đã xóa ' + email + '.'); await capNhat(kq); });
  }

  function khoiTao() {
    $('nutThemPQ').onclick = () => moForm(null);
    document.querySelector('[data-tab="phanquyen"]').addEventListener('click', () => { if (laQuanTri()) chay(tai); });
  }
  return { khoiTao };
})();
