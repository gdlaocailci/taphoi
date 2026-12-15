/** Giao diện tự đánh giá theo Thông tư 57/2026/TT-BGDĐT. Dữ liệu thật đọc/ghi qua Apps Script Web App. */
const TrangThai = { danhMuc: null, toi: null, tongQuan: null, phieuCham: [], minhChung: [], duLieu: [], cap: 'TH', tcDangChon: null, maDangSua: null };

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function bao(noiDung, loi = false) {
  const t = $('thongBao');
  t.textContent = noiDung; t.className = loi ? 'loi' : 'ok';
  clearTimeout(bao._h); bao._h = setTimeout(() => t.className = 'an', 6000);
}
async function chay(fn) {
  try { return await fn(); } catch (e) {
    bao(e.message, true);
    if (/đăng nhập|hết hạn/i.test(e.message)) { Api.datToken(''); Api.datPhien(''); }
  }
}
function namHoc() { return TrangThai.tongQuan?.cauHinh?.namHoc || ''; }
function laQuanTri() { return TrangThai.toi?.vaiTro === 'QUAN_TRI'; }
function laHoiDong() { return ['QUAN_TRI', 'HOI_DONG'].includes(TrangThai.toi?.vaiTro); }
function duocSuaTC(ma) {
  const t = TrangThai.toi; if (!t) return false;
  if (t.vaiTro === 'QUAN_TRI') return true;
  if (t.vaiTro !== 'HOI_DONG') return false;
  const ds = String(t.phanCong).split(',').map(s => s.trim());
  return ds.includes('Tất cả') || ds.includes(ma);
}
/** Cùng quy tắc với máy chủ (phamViNopMC_): null = nộp mọi tiêu chí; mảng = chỉ các tiêu chí được giao. */
function phamViNopMC() {
  const t = TrangThai.toi; if (!t || t.vaiTro === 'QUAN_TRI') return null;
  const ds = String(t.phanCong || '').split(',').map(s => s.trim()).filter(Boolean);
  if (ds.includes('Tất cả') || (t.vaiTro === 'NOP_MC' && !ds.length)) return null;
  return ds;
}
function duocNopTC(ma) { const pv = phamViNopMC(); return !pv || pv.includes(ma); }
/** Cùng quy tắc với máy chủ (lyDoNgoaiPhanCong_). tcCu = [] khi nộp mới. */
function lyDoNgoaiPhanCong(tcCu, tcMoi) {
  const pv = phamViNopMC(); if (!pv) return '';
  if (!pv.length) return 'Tài khoản chưa được phân công tiêu chí nào nên chưa nộp, sửa minh chứng được. Đề nghị Quản trị phân công tiêu chí.';
  const ngoai = ds => ds.filter(t => !pv.includes(t)), giao = ' Đồng chí được phân công tiêu chí: ' + pv.join(', ') + '.';
  if (!tcCu.length) { const n = ngoai(tcMoi); return n.length ? 'Không nộp được minh chứng cho tiêu chí ' + n.join(', ') + ' vì chưa được phân công.' + giao : ''; }
  if (ngoai([tcCu[0]]).length) return 'Minh chứng này thuộc tiêu chí ' + tcCu[0] + ', đồng chí chưa được phân công nên không sửa được.' + giao;
  const n = ngoai(tcMoi.filter(t => !tcCu.includes(t)).concat(tcCu.filter(t => !tcMoi.includes(t))));
  return n.length ? 'Không thêm hoặc bỏ được tiêu chí ' + n.join(', ') + ' vì chưa được phân công.' + giao : '';
}
const dsTCcua = r => String(r['Tiêu chí sử dụng'] || '').split(',').map(s => s.trim()).filter(Boolean);
function nhanMuc(m) {
  if (m === 0) return '<span class="nhan m0">Không đạt</span>';
  if (m === 1) return '<span class="nhan m1">Mức 1</span>';
  if (m === 2) return '<span class="nhan m2">Mức 2</span>';
  return '<span class="nhan chua">Chưa chấm</span>';
}
function bang(tieuDe, dong) {
  if (!dong.length) return '<p class="ghichu">Chưa có dữ liệu.</p>';
  return '<table><thead><tr>' + tieuDe.map(h => `<th>${esc(h)}</th>`).join('') + '</tr></thead><tbody>' +
    dong.map(r => '<tr>' + r.map(c => `<td>${c}</td>`).join('') + '</tr>').join('') + '</tbody></table>';
}

// ---------- Danh mục tiêu chí (đọc tệp tĩnh, không cần máy chủ) ----------
async function taiDanhMuc() {
  TrangThai.danhMuc = gopGoiYMinhChung(await (await fetch('danh_muc_tt57.json')).json());
  veDsTieuChi(); NhapMC.veGoiY();
}

function veDsTieuChi() {
  const dm = TrangThai.danhMuc; if (!dm) return;
  const muc = {};
  TrangThai.phieuCham.forEach(r => { muc[r['Mã tiêu chí']] = r['Mức đạt']; });
  const soMC = ma => mcCuaTieuChi(ma).length;
  $('dsTieuChi').innerHTML = dm.tieuChuan.map(tc => `
    <div class="tc-nhom"><h3>Tiêu chuẩn ${tc.ma}. ${esc(tc.ten)}</h3>` +
    dm.tieuChi.filter(c => c.tieuChuan === tc.ma).map(c => `
      <div class="tc-muc ${TrangThai.tcDangChon === c.ma ? 'chon' : ''} ${soMC(c.ma) ? 'co-mc' : ''}" data-ma="${c.ma}">
        <span>${c.ma}. ${esc(c.ten)} ${c.batBuoc ? '<span class="nhan bb">Bắt buộc</span>' : ''}</span>
        <span class="tc-phai">${Api.coToken() ? HanNop.nhan(c.ma, true) + nhanSoMC(soMC(c.ma)) + nhanMuc(muc[c.ma] === '' ? undefined : muc[c.ma]) : ''}</span>
      </div>`).join('') + '</div>').join('');
  document.querySelectorAll('.tc-muc').forEach(el => el.onclick = () => chonTieuChi(el.dataset.ma));
}

/** Minh chứng gắn với tiêu chí, thuộc cấp đang xem (hoặc dùng chung). */
function mcCuaTieuChi(ma) {
  return TrangThai.minhChung.filter(r => String(r['Tiêu chí sử dụng']).split(',').map(s => s.trim()).includes(ma) &&
    (r['Cấp áp dụng'] === TrangThai.cap || r['Cấp áp dụng'] === 'Chung'));
}
function nhanSoMC(n) {
  return n ? `<span class="nhan co-mc" title="Đã có ${n} minh chứng nộp trước">📎 ${n} MC</span>` : '<span class="nhan chua-mc" title="Chưa có minh chứng">Chưa có MC</span>';
}

function chonTieuChi(ma) {
  TrangThai.tcDangChon = ma;
  veDsTieuChi();
  const c = TrangThai.danhMuc.tieuChi.find(x => x.ma === ma);
  const p = TrangThai.phieuCham.find(r => r['Mã tiêu chí'] === ma) || {};
  const mc = mcCuaTieuChi(ma);
  const ghiChuCap = TrangThai.cap === 'TH' ? c.ghiChuTH : c.ghiChuTHCS;
  const sua = Api.coToken() && duocSuaTC(ma);
  const chon = (ten, gt) => `<select name="${ten}" ${sua ? '' : 'disabled'}>` +
    ['', 'Đạt', 'Không đạt'].map(v => `<option ${v === gt ? 'selected' : ''}>${v}</option>`).join('') + '</select>';

  $('chiTietTieuChi').innerHTML = `
    <h2>Tiêu chí ${c.ma}. ${esc(c.ten)} ${c.batBuoc ? '<span class="nhan bb">Tiêu chí bắt buộc</span>' : ''}</h2>
    ${HanNop.oChiTiet(c.ma)}
    <h3>Mức 1</h3><div class="noi-dung">${esc(c.muc1)}</div>
    <h3>Mức 2</h3><div class="noi-dung">${esc(c.muc2)}</div>
    <details><summary>Yêu cầu thành phần (tách ý hỗ trợ chấm)</summary>
      <p><b>Mức 1</b></p><ol type="a">${c.yeuCauMuc1.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
      <p><b>Mức 2</b></p><ol type="a">${c.yeuCauMuc2.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
    </details>
    <p><b>Minh chứng gợi ý của Thông tư (nguyên văn):</b> ${esc(c.minhChungGoiY)}</p>
    ${veLuaChonMC(c, mc)}
    <p><b>Dữ liệu định lượng chính:</b> ${esc(c.duLieuDinhLuong)}</p>
    ${ghiChuCap ? `<p class="ghichu">Ghi chú áp dụng (${TrangThai.cap}, đề xuất): ${esc(ghiChuCap)}</p>` : ''}
    <h3>Minh chứng đã gắn (${mc.length})</h3>
    ${mc.length ? '<p class="ghichu">Tiêu chí này đã có minh chứng nộp trước. Nếu có bản mới của cùng văn bản, bấm <b>Sửa/Thay</b> để thay thế (giữ nguyên mã), không nộp mới để tránh trùng.</p>' : ''}
    ${bang(['Mã', 'Tên', 'Trạng thái', ''], mc.sort((a, b) => soSanhMa(a['Mã minh chứng'], b['Mã minh chứng'])).map(r => [oMa(r), esc(r['Tên minh chứng']), esc(r['Trạng thái']), nutSua(r)]))}
    ${Api.coToken() ? `
    <h3>Phiếu chấm năm học ${esc(namHoc())} – ${TrangThai.cap === 'TH' ? 'Tiểu học' : 'THCS'}</h3>
    <p class="ghichu">Đánh giá tuần tự: chỉ xét Mức 2 khi Mức 1 đạt. Mô tả cần trích mã minh chứng, ví dụ (MC.1.1.01).</p>
    <form id="formCham" class="luoi">
      <label class="rong">Mô tả hiện trạng Mức 1<textarea name="moTa1" ${sua ? '' : 'disabled'}>${esc(p['Mô tả hiện trạng Mức 1 (kèm mã MC)'])}</textarea></label>
      ${oGoiY('1', sua)}
      <label>Kết quả Mức 1${chon('kq1', p['Kết quả Mức 1'])}</label><span></span>
      <label class="rong">Mô tả hiện trạng Mức 2<textarea name="moTa2" ${sua ? '' : 'disabled'}>${esc(p['Mô tả hiện trạng Mức 2 (kèm mã MC)'])}</textarea></label>
      ${oGoiY('2', sua)}
      <label>Kết quả Mức 2${chon('kq2', p['Kết quả Mức 2'])}</label><span></span>
      <label>Điểm mạnh<textarea name="diemManh" ${sua ? '' : 'disabled'}>${esc(p['Điểm mạnh'])}</textarea></label>
      <label>Hạn chế<textarea name="hanChe" ${sua ? '' : 'disabled'}>${esc(p['Hạn chế'])}</textarea></label>
      <div class="rong">${sua ? '<button type="submit">Lưu phiếu chấm</button>' : '<p class="ghichu">Tài khoản chỉ được xem tiêu chí này.</p>'}
        Mức đạt hiện tại: ${nhanMuc(p['Mức đạt'] === '' ? undefined : p['Mức đạt'])}</div>
    </form>` : '<p class="ghichu">Đăng nhập để xem và chấm phiếu.</p>'}`;

  document.querySelectorAll('.dacThu').forEach(el => el.onchange = () => {
    luuDacThu([...document.querySelectorAll('.dacThu:checked')].map(x => x.value)); chonTieuChi(ma);
  });
  document.querySelectorAll('.dungMC').forEach(b => b.onclick = () => dungLuaChon(c, Number(b.dataset.i)));
  ganNutSua($('chiTietTieuChi'));
  HanNop.ganChiTiet(ma);
  const f = $('formCham');
  if (f) ganTroLySoanThao(f, c);
  if (f && sua) f.onsubmit = ev => {
    ev.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    if (d.kq2 === 'Đạt' && d.kq1 !== 'Đạt') { bao('Chỉ xét Mức 2 khi Mức 1 đạt.', true); return; }
    chay(async () => {
      const cap = TrangThai.cap;
      const kq = await Api.goi('luuPhieuCham', Object.assign(d, { namHoc: namHoc(), cap, maTC: ma }), true);
      bao(`Đã lưu tiêu chí ${ma}. Mức đạt: ${kq.mucDat === '' ? 'chưa xác định' : kq.mucDat}.`);
      // Máy chủ mới trả luôn phiếu chấm đã cập nhật: không phải gọi thêm một lần nữa.
      if (Array.isArray(kq.phieuCham) && cap === TrangThai.cap) { TrangThai.phieuCham = kq.phieuCham; veDsTieuChi(); veTienDo(); }
      else await taiPhieuCham();
      chonTieuChi(ma);
    });
  };
}

// ---------- Trợ lý soạn thảo mô tả hiện trạng (soanthao.js) ----------
function oGoiY(muc, sua) {
  return `<div class="rong goi-y">${sua ? `<button type="button" class="phu-nut nho goiYMoTa" data-muc="${muc}">Gợi ý khung mô tả Mức ${muc} theo ý yêu cầu và minh chứng</button>` : ''}
    <ul class="canh-bao" id="kiemTra${muc}"></ul></div>`;
}
function maMCHopLe() {
  return new Set(TrangThai.minhChung.filter(r => r['Trạng thái'] === 'Đã duyệt' && (r['Cấp áp dụng'] === TrangThai.cap || r['Cấp áp dụng'] === 'Chung')).map(r => r['Mã minh chứng']));
}
function ganTroLySoanThao(f, c) {
  const kiemTra = muc => {
    const o = f.elements['moTa' + muc], ds = o.value.trim() ? SoanThao.kiemTraMoTa(o.value, maMCHopLe()) : [];
    $('kiemTra' + muc).innerHTML = ds.map(t => `<li>${esc(t)}</li>`).join('');
  };
  ['1', '2'].forEach(muc => { f.elements['moTa' + muc].addEventListener('input', () => kiemTra(muc)); kiemTra(muc); });
  f.querySelectorAll('.goiYMoTa').forEach(b => b.onclick = () => {
    const muc = b.dataset.muc, o = f.elements['moTa' + muc];
    const khung = SoanThao.goiYMoTa(c, muc, TrangThai.cap, TrangThai.minhChung, TrangThai.duLieu);
    o.value = o.value.trim() ? o.value.trimEnd() + '\n\n' + khung : khung;
    kiemTra(muc); o.focus();
    bao('Đã thêm khung mô tả. Viết nội dung vào các chỗ [ ... ], giữ nguyên mã minh chứng, rồi lưu phiếu chấm.');
  });
}

// ---------- Lựa chọn minh chứng theo ý yêu cầu và đặc thù đơn vị ----------
function docDacThu() { try { return JSON.parse(localStorage.getItem('dacThuDonVi') || '[]'); } catch (e) { return []; } }
function luuDacThu(ds) { localStorage.setItem('dacThuDonVi', JSON.stringify(ds)); }
/** Ý đã có minh chứng gắn, đọc từ ghi chú dạng "Đáp ứng ý 1.1: 1a 2b". */
function yDaCoMC(ma, dsMC) {
  const co = new Set();
  dsMC.forEach(r => {
    for (const m of String(r['Ghi chú'] || '').matchAll(/Đáp ứng ý (\d\.\d): ((?:[12][a-z] ?)+)/g))
      if (m[1] === ma) m[2].trim().split(/\s+/).forEach(y => co.add(y));
  });
  return co;
}
function locLuaChon(c, dacThu, cap) {
  return c.luaChonMinhChung.map((x, i) => Object.assign({ i }, x)).filter(x =>
    (x.cap === 'Chung' || x.cap === cap) && x.dacThu.some(d => d === 'CHUNG' || dacThu.includes(d)));
}
function veLuaChonMC(c, dsMC) {
  const dm = TrangThai.danhMuc, dacThu = docDacThu(), ds = locLuaChon(c, dacThu, TrangThai.cap), co = yDaCoMC(c.ma, dsMC);
  const nhanDT = x => x.dacThu.filter(d => d !== 'CHUNG').map(d => `<span class="nhan dt">${esc(dm.dacThuDonVi[d])}</span>`).join(' ');
  const nhom = (muc, dsY) => dsY.map((noiDung, k) => {
    const y = muc + String.fromCharCode(97 + k);
    if (noiDung.startsWith('(Lưu ý')) return '';
    const lc = ds.filter(x => x.yeuCau.includes(y));
    return `<tr><td class="y"><b>M${muc}.${y[1]}</b> ${co.has(y) ? '<span class="nhan m2">Đã có MC</span>' : '<span class="nhan chua">Chưa có MC</span>'}<br>${esc(noiDung)}</td><td>${lc.length ? '<ul class="lc">' + lc.map(x => `<li>
      <span class="nhan ${x.nguon === 'Thông tư' ? 'tt' : 'dx'}">${x.nguon === 'Thông tư' ? 'Thông tư' : 'Đề xuất'}</span> ${esc(x.ten)}
      <span class="ghichu">(${esc(dm.dangMinhChung[x.dang])}${x.cap !== 'Chung' ? '; chỉ ' + x.cap : ''})</span> ${nhanDT(x)}
      ${Api.coToken() && duocNopTC(c.ma) ? `<button type="button" class="phu-nut nho dungMC" data-i="${x.i}">Nộp theo mẫu này</button>` : ''}</li>`).join('') + '</ul>' : '<span class="ghichu">Không có lựa chọn phù hợp bộ lọc.</span>'}</td></tr>`;
  }).join('');
  return `<details class="khung-lc" open><summary><b>Lựa chọn minh chứng theo từng ý yêu cầu</b> (${ds.length}/${c.luaChonMinhChung.length} phù hợp đơn vị)</summary>
    <p class="ghichu">Nhãn <span class="nhan tt">Thông tư</span> là gợi ý nguyên văn của Phụ lục II; nhãn <span class="nhan dx">Đề xuất</span> là minh chứng bổ sung để đơn vị tham khảo, không phải quy định. Việc gắn minh chứng với từng ý là đề xuất hỗ trợ chấm; đơn vị chọn minh chứng sẵn có, không bắt buộc đủ các mục. Đánh dấu đặc thù của đơn vị để hiện thêm lựa chọn phù hợp:</p>
    <div class="dac-thu">${Object.entries(dm.dacThuDonVi).filter(([k]) => k !== 'CHUNG').map(([k, v]) =>
      `<label><span><input type="checkbox" class="dacThu" value="${k}" ${dacThu.includes(k) ? 'checked' : ''}> ${esc(v)}</span></label>`).join('')}</div>
    <table class="bang-lc"><thead><tr><th style="width:34%">Ý yêu cầu</th><th>Minh chứng có thể dùng</th></tr></thead><tbody>
      <tr><th colspan="2">Mức 1</th></tr>${nhom('1', c.yeuCauMuc1)}
      <tr><th colspan="2">Mức 2</th></tr>${nhom('2', c.yeuCauMuc2)}</tbody></table></details>`;
}
function dungLuaChon(c, i) {
  const x = c.luaChonMinhChung[i], f = $('formMC');
  f.ten.value = x.ten; f.tieuChi.value = c.ma; f.cap.value = x.cap === 'Chung' ? 'Chung' : x.cap;
  f.yDapUng.value = x.yeuCau.join(' ');
  veMaDuKien(); NhapMC.veGoiY(); NhapMC.veMocTen();
  document.querySelector('[data-tab="minhchung"]').click();
  f.ten.focus(); bao('Đã điền sẵn tên minh chứng và ý đáp ứng; đồng chí sửa tên cho đúng văn bản thực tế rồi nộp.');
}

// ---------- Dữ liệu có đăng nhập ----------
async function taiPhieuCham() {
  TrangThai.phieuCham = await Api.goi('phieuCham', { namHoc: namHoc(), cap: TrangThai.cap });
  veDsTieuChi(); veTienDo();
}
async function taiMinhChung() {
  datMinhChung(await Api.goi('minhChung', {}));
}
function datMinhChung(ds) {
  TrangThai.minhChung = ds;
  veMinhChung(); HanNop.veTatCa();
}
/** Sau khi ghi: dùng danh mục minh chứng máy chủ trả kèm; máy chủ cũ không trả thì tải lại như trước. */
async function capNhatMinhChung(kq) {
  if (Array.isArray(kq?.dsMinhChung)) datMinhChung(kq.dsMinhChung); else await taiMinhChung();
}
function veTienDo() {
  const ds = TrangThai.phieuCham;
  const daCham = ds.filter(r => r['Mức đạt'] !== '' && r['Mức đạt'] !== undefined).length;
  const duyet = TrangThai.minhChung.filter(r => r['Năm học'] === namHoc() && r['Trạng thái'] === 'Đã duyệt').length;
  $('tienDo').innerHTML = `<p>Cấp ${TrangThai.cap === 'TH' ? 'Tiểu học' : 'THCS'}: đã chấm ${daCham}/15 tiêu chí; ${duyet} minh chứng năm học ${esc(namHoc())} đã duyệt.</p>`;
}
function veKetLuan() {
  const v = TrangThai.tongQuan?.ketLuan || [];
  $('bangKetLuan').innerHTML = v.length > 1 ? bang(v[0], v.slice(1).filter(r => r.join('') !== '').map(r => r.map(esc))) : '<p class="ghichu">Chưa tính kết luận.</p>';
}
function veMinhChung() {
  const loc = $('locMC').value.toLowerCase();
  const ds = TrangThai.minhChung.filter(r => !loc || JSON.stringify(r).toLowerCase().includes(loc))
    .sort((a, b) => soSanhMa(a['Mã minh chứng'], b['Mã minh chứng']));
  $('bangMC').innerHTML = bang(['', 'Mã', 'Tên', 'Năm học', 'Cấp', 'Tiêu chí', 'Nguồn', 'Trạng thái', 'Người nộp', ''],
    ds.map(r => [
      laQuanTri() && r['Trạng thái'] === 'Chờ duyệt' ? `<input type="checkbox" class="chonMC" value="${esc(r['Mã minh chứng'])}">` : '',
      oMa(r), esc(r['Tên minh chứng']), esc(r['Năm học']), esc(r['Cấp áp dụng']), esc(r['Tiêu chí sử dụng']), esc(r['Nguồn']) + (r['Vị trí bản giấy'] ? ': ' + esc(r['Vị trí bản giấy']) : ''),
      esc(r['Trạng thái']), esc(r['Người nộp']), nutSua(r)]));
  ganNutSua($('bangMC'));
  veTienDo(); veDsTieuChi(); veMaDuKien();
}

const TEN_VAI_TRO = { QUAN_TRI: 'Quản trị', HOI_DONG: 'Thành viên Hội đồng TĐG', NOP_MC: 'Nộp minh chứng', XEM: 'Chỉ xem' };
function veNguoiDung() {
  const t = TrangThai.toi, ten = t.hoTen || t.email, vt = TEN_VAI_TRO[t.vaiTro];
  $('nguoiDung').textContent = ten;
  $('chuCai').textContent = String(ten).trim().split(/\s+/).pop().charAt(0).toUpperCase();
  $('vaiTro').textContent = vt || `Vai trò "${t.vaiTro}" chưa hợp lệ (sửa ở trang PHAN_QUYEN)`;
  $('vaiTro').className = vt ? '' : 'sai';
  $('khoiNguoiDung').title = t.email;
  $('khoiNguoiDung').classList.remove('an');
  $('khoiDangNhap').classList.add('an');
}
// Tên trường, năm học trên thanh tiêu đề; nhớ lại lần sau để hiện ngay cả khi chưa đăng nhập
function namHocHienTai() { const d = new Date(), y = d.getFullYear(); return d.getMonth() >= 7 ? `${y}-${y + 1}` : `${y - 1}-${y}`; }
function veTieuDe(ten, nam, luu) {
  if (ten) { $('tenTruong').textContent = ten; document.title = ten + ' – Tự đánh giá chất lượng giáo dục'; }
  $('namHoc').textContent = nam || namHocHienTai();
  if (luu) try { localStorage.setItem('tieuDeTruong', JSON.stringify({ ten, nam })); } catch (e) { }
}
function veTieuDeDaNho() {
  let c = {}; try { c = JSON.parse(localStorage.getItem('tieuDeTruong') || '{}') || {}; } catch (e) { }
  veTieuDe(c.ten, c.nam, false);
}

/**
 * Mở trang sau đăng nhập. Máy chủ mới: MỘT yêu cầu "khoiDong" trả đủ dữ liệu (người dùng, tổng quan, phiếu chấm,
 * minh chứng, dữ liệu định lượng, hạn nộp). Máy chủ cũ chưa có "khoiDong": gọi từng phần như trước.
 */
async function sauDangNhap() {
  await chay(async () => {
    let kd = null;
    try { kd = await Api.goi('khoiDong', { cap: TrangThai.cap }); }
    catch (e) { if (!/Không có chức năng/.test(e.message)) throw e; }
    if (kd) return apDungKhoiDong(kd);
    TrangThai.toi = await Api.goi('toiLaAi');
    veNguoiDung();
    TrangThai.tongQuan = await Api.goi('tongQuan');
    apDungTongQuan();
    await Promise.all([taiPhieuCham(), taiMinhChung(), taiDuLieu().catch(() => {}),
      HanNop.tai().catch(e => bao('Chưa đọc được hạn nộp minh chứng: ' + e.message + ' (cần cập nhật mã Apps Script).', true))]);
    if (TrangThai.tcDangChon) chonTieuChi(TrangThai.tcDangChon);
    BaoCao.ve();
  });
}
function apDungKhoiDong(kd) {
  TrangThai.toi = kd.toi;
  veNguoiDung();
  TrangThai.tongQuan = kd.tongQuan;
  apDungTongQuan();
  TrangThai.phieuCham = kd.cap === TrangThai.cap ? kd.phieuCham : [];
  datMinhChung(kd.minhChung);
  if (kd.cap !== TrangThai.cap) chay(taiPhieuCham);   // người dùng đổi cấp học trong lúc đang tải
  if (kd.duLieu) veDuLieu(kd.duLieu);
  if (kd.hanNop) HanNop.dat(kd.hanNop);
  else bao('Chưa đọc được hạn nộp minh chứng: ' + (kd.loiHanNop || '') + ' (cần cập nhật mã Apps Script).', true);
  if (TrangThai.tcDangChon) chonTieuChi(TrangThai.tcDangChon);
  BaoCao.ve();
}
function apDungTongQuan() {
  const ch = TrangThai.tongQuan.cauHinh;
  veTieuDe(ch.tenTruong, ch.namHoc, true);
  const sel = $('chonCap');
  [...sel.options].forEach(o => o.disabled = !ch.capHoc.includes(o.value));
  if (!ch.capHoc.includes(TrangThai.cap)) { TrangThai.cap = ch.capHoc[0]; sel.value = TrangThai.cap; }
  document.querySelectorAll('.can-quyen').forEach(b => b.disabled = !laHoiDong());
  $('tabPhanQuyen').classList.toggle('an', !laQuanTri());
  $('nutDongBo').disabled = !laQuanTri();
  $('nutDuyet').disabled = !laQuanTri();   // chỉ quản trị được duyệt minh chứng
  $('nutDuyet').classList.toggle('an', !laQuanTri());
  veChonNamHocMC();
  veKetLuan();
}

// ---------- Nộp minh chứng ----------
/** Mã kế tiếp theo Phụ lục IV: MC.(tiêu chuẩn).(tiêu chí).(số thứ tự 2 chữ số); cùng quy tắc với máy chủ (maKeTiep_). */
function maKeTiep(dsMa, maTC) {
  const tienTo = 'MC.' + maTC + '.';
  const lon = dsMa.filter(m => String(m).startsWith(tienTo)).reduce((a, m) => Math.max(a, Number(String(m).slice(tienTo.length)) || 0), 0);
  return tienTo + String(lon + 1).padStart(2, '0');
}
/** Hộp chọn năm học ở biểu mẫu nộp minh chứng: các năm đang mở (máy chủ trả dsNamHoc), mặc định năm hiện hành. */
function dsNamHocMo() {
  const ch = TrangThai.tongQuan?.cauHinh || {};
  const daChot = String(ch.namHocDaChot || '').split(',').map(s => s.trim());
  const ds = Array.isArray(ch.dsNamHoc) ? ch.dsNamHoc : [ch.namHoc];   // máy chủ cũ chưa trả dsNamHoc
  return [...new Set(ds.map(s => String(s || '').trim()))].filter(n => n && !daChot.includes(n));
}
function veChonNamHocMC() {
  const sel = $('chonNamHocMC'), ds = dsNamHocMo(), hh = namHoc();
  if (!ds.length) { sel.innerHTML = '<option value="">Không có năm học đang mở</option>'; sel.disabled = true; return; }
  sel.innerHTML = ds.map(n => `<option value="${esc(n)}"${n === hh ? ' selected' : ''}>${esc(n)}${n === hh ? ' (hiện hành)' : ''}</option>`).join('');
  sel.disabled = false;
  $('khoiKhaiBaoNam').classList.toggle('an', !laQuanTri());
}
/** Quản trị khai báo năm học mới ngay trên web (máy chủ: API khaiBaoNamHoc). */
async function khaiBaoNamMoi() {
  const o = $('oNamMoi'), nh = o.value.trim(), datHH = $('datNamHienHanh').checked;
  if (!/^\d{4}-\d{4}$/.test(nh) || Number(nh.slice(5)) !== Number(nh.slice(0, 4)) + 1) { bao('Năm học phải có dạng 2026-2027.', true); o.focus(); return; }
  const nut = $('nutKhaiBaoNam'); nut.disabled = true;
  await chay(async () => {
    const kq = await Api.goi('khaiBaoNamHoc', { namHoc: nh, datHienHanh: datHH }, true);
    o.value = ''; $('datNamHienHanh').checked = false;
    bao('Đã khai báo năm học ' + kq.namHoc + (datHH ? ' và đặt làm năm học hiện hành.' : '.'));
    if (datHH) { await sauDangNhap(); return; }
    TrangThai.tongQuan.cauHinh.dsNamHoc = kq.dsNamHoc;
    veChonNamHocMC(); $('formMC').namHoc.value = kq.namHoc;
  });
  nut.disabled = false;
}
function soSanhMa(a, b) { return String(a).localeCompare(String(b), 'vi', { numeric: true }); }
function veMaDuKien() {
  const ds = $('formMC').tieuChi.value.split(',').map(s => s.trim()).filter(Boolean), o = $('maDuKien');
  if (TrangThai.maDangSua) {
    o.innerHTML = `Đang sửa minh chứng <b>${esc(TrangThai.maDangSua)}</b>: mã giữ nguyên. Chọn tệp mới nếu muốn thay tệp cũ (tệp cũ chuyển vào thùng rác Drive, khôi phục được trong 30 ngày).`;
    o.className = 'rong ma-du-kien dang-sua'; return;
  }
  const sai = ds.filter(x => !/^[1-4]\.[1-5]$/.test(x)), pv = Api.coToken() ? phamViNopMC() : null;
  const giao = pv ? (pv.length ? ' Đồng chí được nộp minh chứng cho tiêu chí: ' + pv.join(', ') + '.' : ' Tài khoản chưa được phân công tiêu chí nào nên chưa nộp được minh chứng.') : '';
  if (!ds.length) { o.textContent = 'Nhập tiêu chí để xem mã minh chứng sẽ được cấp.' + giao; o.className = 'rong ma-du-kien'; return; }
  if (sai.length) { o.textContent = 'Mã tiêu chí không hợp lệ: ' + sai.join(', ') + ' (dạng 1.1, 2.3...).'; o.className = 'rong ma-du-kien loi'; return; }
  const lyDoPC = pv ? lyDoNgoaiPhanCong([], ds) : '';
  if (lyDoPC) { o.textContent = lyDoPC; o.className = 'rong ma-du-kien loi'; return; }
  const ma = maKeTiep(TrangThai.minhChung.map(r => r['Mã minh chứng']), ds[0]);
  const daCo = TrangThai.minhChung.filter(r => String(r['Tiêu chí sử dụng']).split(',').map(s => s.trim()).includes(ds[0]))
    .sort((a, b) => soSanhMa(a['Mã minh chứng'], b['Mã minh chứng']));
  const h = HanNop.nhan(ds[0]);   // rỗng khi chưa đăng nhập
  o.innerHTML = (h ? `<div class="han-mc">Hạn nộp minh chứng tiêu chí ${esc(ds[0])}: ${h}</div>` : '') + `Mã dự kiến: <b>${ma}</b>` + (ds.length > 1 ? ` · dùng chung cho tiêu chí ${ds.slice(1).join(', ')} (không cấp mã mới, Phụ lục IV mục I.2)` : '') +
    ' <span class="ghichu">(mã chính thức do máy chủ cấp khi nộp, theo thứ tự nộp)</span>' +
    (daCo.length ? `<div class="da-co-mc">📎 Tiêu chí ${esc(ds[0])} đã có ${daCo.length} minh chứng. Nếu đây là bản mới của minh chứng cũ, bấm Sửa/Thay để thay thế:
      <ul>${daCo.map(r => `<li><b>${esc(r['Mã minh chứng'])}</b> ${esc(r['Tên minh chứng'])} <span class="ghichu">(${esc(r['Trạng thái'])})</span> ${nutSua(r)}</li>`).join('')}</ul></div>` : '');
  o.className = 'rong ma-du-kien';
  ganNutSua(o);
}

// ---------- Sửa / thay thế minh chứng ----------
function oMa(r) {
  return r['Liên kết'] ? `<a href="${esc(r['Liên kết'])}" target="_blank" rel="noopener">${esc(r['Mã minh chứng'])}</a>` : esc(r['Mã minh chứng']);
}
/** Cùng quy tắc với máy chủ (lyDoKhongSuaMC_, lyDoNgoaiPhanCong_): Quản trị sửa mọi minh chứng; Hội đồng sửa minh chứng
 *  có tiêu chí đầu thuộc phạm vi được giao; người nộp sửa minh chứng của mình đang chờ duyệt. */
function duocSuaMC(r) {
  const t = TrangThai.toi; if (!t || !Api.coToken()) return false;
  const daChot = String(TrangThai.tongQuan?.cauHinh?.namHocDaChot || '').split(',').map(s => s.trim()).includes(r['Năm học']);
  if (daChot) return false;
  const tc = dsTCcua(r), pv = phamViNopMC();
  if (pv && (!tc.length || !pv.includes(tc[0]))) return false;
  if (laHoiDong()) return true;
  return t.vaiTro === 'NOP_MC' && String(r['Người nộp']).toLowerCase() === String(t.email).toLowerCase() && r['Trạng thái'] === 'Chờ duyệt';
}
/** Cùng quy tắc với máy chủ (lyDoKhongXoaMC_): Quản trị xóa mọi minh chứng; Hội đồng, người nộp xóa minh chứng
 *  do chính mình nộp đang chờ duyệt. Năm học đã chốt thì không xóa. Máy chủ còn chặn khi mã đang trích trong phiếu chấm. */
function duocXoaMC(r) {
  const t = TrangThai.toi; if (!t || !Api.coToken()) return false;
  const daChot = String(TrangThai.tongQuan?.cauHinh?.namHocDaChot || '').split(',').map(s => s.trim()).includes(r['Năm học']);
  if (daChot) return false;
  if (laQuanTri()) return true;
  return ['HOI_DONG', 'NOP_MC'].includes(t.vaiTro) && String(r['Người nộp']).toLowerCase() === String(t.email).toLowerCase() && r['Trạng thái'] === 'Chờ duyệt';
}
/** Nút Sửa/Thay và nút Xóa của một minh chứng (hiện theo quyền). */
function nutSua(r) {
  const ma = esc(r['Mã minh chứng']);
  return (duocSuaMC(r) ? `<button type="button" class="phu-nut nho suaMC" data-ma="${ma}">Sửa/Thay</button>` : '') +
    (duocXoaMC(r) ? `<button type="button" class="phu-nut nho nut-xoa xoaMC" data-ma="${ma}" title="Xóa minh chứng và tệp đã tải lên">Xóa</button>` : '');
}
function ganNutSua(vung) {
  vung.querySelectorAll('.suaMC').forEach(b => b.onclick = () => moSuaMC(b.dataset.ma));
  vung.querySelectorAll('.xoaMC').forEach(b => b.onclick = () => xoaMC(b.dataset.ma, b));
}
async function xoaMC(ma, nut) {
  const r = TrangThai.minhChung.find(x => x['Mã minh chứng'] === ma);
  if (!r) return;
  const coTep = !!r['File ID'];
  const hoi = `Xóa minh chứng ${ma}?\n"${r['Tên minh chứng']}"\n\n` +
    (coTep ? 'Tệp đã tải lên sẽ được chuyển vào thùng rác Google Drive (tài khoản chủ thư mục minh chứng khôi phục được trong 30 ngày).'
      : 'Minh chứng này không có tệp tải lên; chỉ xóa dòng trong danh mục, tệp gốc theo liên kết (nếu có) giữ nguyên.') +
    (r['Trạng thái'] === 'Đã duyệt' ? '\n\nLưu ý: minh chứng này ĐÃ DUYỆT.' : '');
  if (!confirm(hoi)) return;
  if (nut) nut.disabled = true;
  await chay(async () => {
    let kq;
    try { kq = await Api.goi('xoaMinhChung', { ma }, true); }
    catch (e) { throw /Không có chức năng/.test(e.message) ? new Error('Máy chủ chưa có chức năng xóa minh chứng: cần dán bộ mã Apps Script mới rồi triển khai lại.') : e; }
    if (TrangThai.maDangSua === ma) huySua();
    bao('Đã xóa minh chứng ' + ma + ({ thung_rac: ', tệp đã chuyển vào thùng rác Drive.', loi: '. Không xóa được tệp trên Drive, đề nghị Quản trị xóa tay.' })[kq.tep] || '.');
    await capNhatMinhChung(kq);
    if (TrangThai.tcDangChon) chonTieuChi(TrangThai.tcDangChon);
  });
  if (nut) nut.disabled = false;
}
function moSuaMC(ma) {
  const r = TrangThai.minhChung.find(x => x['Mã minh chứng'] === ma), f = $('formMC');
  if (!r) return;
  const m = String(r['Ghi chú'] || '').match(/^Đáp ứng ý \d\.\d: ((?:[12][a-z] ?)+)(?:\.\s*)?([\s\S]*)$/);
  f.reset();
  f.ten.value = r['Tên minh chứng']; f.soKyHieu.value = r['Số/ký hiệu, ngày ban hành'] || '';
  f.cap.value = r['Cấp áp dụng']; f.nguon.value = r['Nguồn'] || 'Drive'; f.tieuChi.value = r['Tiêu chí sử dụng'];
  f.yDapUng.value = m ? m[1].trim() : ''; f.ghiChu.value = m ? m[2] : (r['Ghi chú'] || '');
  f.lienKet.value = r['Liên kết'] || ''; f.viTriGiay.value = r['Vị trí bản giấy'] || '';
  const sel = f.namHoc, nam = String(r['Năm học'] || '');   // năm học giữ nguyên khi sửa
  if (nam && ![...sel.options].some(o => o.value === nam)) sel.add(new Option(nam, nam));
  sel.value = nam; sel.disabled = true;
  TrangThai.maDangSua = ma;
  $('tieuDeFormMC').textContent = 'Sửa / thay thế minh chứng ' + ma;
  f.querySelector('button[type="submit"]').textContent = 'Lưu thay đổi';
  $('nutHuySua').classList.remove('an'); f.classList.add('dang-sua');
  veMaDuKien();
  document.querySelector('[data-tab="minhchung"]').click();
  $('tieuDeFormMC').scrollIntoView({ behavior: 'smooth', block: 'start' });
  f.ten.focus({ preventScroll: true });
}
function huySua() {
  const f = $('formMC');
  TrangThai.maDangSua = null; f.reset(); f.classList.remove('dang-sua');
  $('tieuDeFormMC').textContent = 'Nộp minh chứng';
  f.querySelector('button[type="submit"]').textContent = 'Nộp minh chứng';
  $('nutHuySua').classList.add('an');
  veChonNamHocMC();
  veMaDuKien();
}
/**
 * Giảm dung lượng ảnh chụp lớn trước khi tải lên (người dùng có thể bỏ chọn ô "Tự giảm dung lượng ảnh").
 * Chỉ ảnh JPG/PNG/WebP trên 1,5 MB; thu về cạnh dài tối đa 2400 px, JPG chất lượng 0,85.
 * Ảnh mới không nhỏ hơn rõ rệt (dưới 80% ảnh gốc) hoặc trình duyệt không xử lý được thì giữ nguyên ảnh gốc.
 */
const NEN_ANH = { nguong: 1.5 * 1024 * 1024, canhDai: 2400, chatLuong: 0.85 };
async function giamDungLuongAnh(tep) {
  if (!/^image\/(jpeg|png|webp)$/.test(tep.type) || tep.size <= NEN_ANH.nguong || !window.createImageBitmap) return tep;
  try {
    const anh = await createImageBitmap(tep, { imageOrientation: 'from-image' });
    const tiLe = Math.min(1, NEN_ANH.canhDai / Math.max(anh.width, anh.height));
    const cv = document.createElement('canvas');
    cv.width = Math.round(anh.width * tiLe); cv.height = Math.round(anh.height * tiLe);
    const g = cv.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);   // nền trắng cho ảnh PNG trong suốt
    g.drawImage(anh, 0, 0, cv.width, cv.height);
    anh.close?.();
    const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', NEN_ANH.chatLuong));
    if (!blob || blob.size > tep.size * 0.8) return tep;
    return new File([blob], tep.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch (e) { return tep; }
}
function docTepBase64(tep) {
  return new Promise((ok, loi) => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.onerror = loi; r.readAsDataURL(tep); });
}
async function nopMC(ev) {
  ev.preventDefault();
  if (!Api.coToken()) { bao('Cần đăng nhập Google.', true); return; }
  const f = ev.target, d = Object.fromEntries(new FormData(f));
  d.tieuChi = d.tieuChi.split(',').map(s => s.trim()).filter(s => /^[1-4]\.[1-5]$/.test(s));
  if (!d.tieuChi.length) { bao('Tiêu chí không hợp lệ (dạng 1.1, 2.3...).', true); return; }
  const rCu = TrangThai.maDangSua ? TrangThai.minhChung.find(x => x['Mã minh chứng'] === TrangThai.maDangSua) : null;
  const lyDoPC = lyDoNgoaiPhanCong(rCu ? dsTCcua(rCu) : [], d.tieuChi);
  if (lyDoPC) { bao(lyDoPC, true); return; }
  if (d.nguon === 'Bản giấy' && !d.viTriGiay) { bao('Minh chứng bản giấy phải ghi rõ vị trí lưu trữ (Phụ lục IV).', true); return; }
  const yDU = String(d.yDapUng || '').toLowerCase().split(/[\s,;]+/).filter(Boolean);
  if (yDU.some(y => !/^[12][a-e]$/.test(y))) { bao('Ý đáp ứng ghi dạng 1a, 1b, 2a... cách nhau dấu cách.', true); return; }
  if (yDU.length) d.ghiChu = `Đáp ứng ý ${d.tieuChi[0]}: ${yDU.join(' ')}` + (d.ghiChu ? '. ' + d.ghiChu : '');
  delete d.yDapUng;
  d.hanChe = !!f.hanChe.checked;
  if (!TrangThai.maDangSua && !d.namHoc) { bao('Chọn năm học của minh chứng.', true); return; }
  let tep = f.tep.files[0];
  delete d.tep;
  const nenAnh = !!f.nenAnh?.checked;
  delete d.nenAnh;
  if (tep && nenAnh) {
    const goc = tep.size;
    tep = await giamDungLuongAnh(tep);
    if (tep.size < goc) bao(`Đã giảm ảnh từ ${(goc / 1048576).toFixed(1)} MB xuống ${(tep.size / 1048576).toFixed(1)} MB, đang tải lên…`);
  }
  if (tep) {
    if (tep.size > 20 * 1024 * 1024) { bao('Tệp lớn hơn 20 MB: hãy tải lên Drive rồi dán liên kết.', true); return; }
    d.tep = { ten: tep.name, mime: tep.type || 'application/octet-stream', base64: await docTepBase64(tep) };
  } else if (d.nguon === 'Drive' && !d.lienKet) { bao('Cần chọn tệp hoặc dán liên kết.', true); return; }
  const nut = f.querySelector('button[type="submit"]'), sua = TrangThai.maDangSua;
  nut.disabled = true;
  await chay(async () => {
    let kq;
    if (sua) {
      kq = await Api.goi('suaMinhChung', Object.assign(d, { ma: sua }), true);
      bao('Đã lưu thay đổi minh chứng ' + kq.ma + (tep ? ' (đã thay tệp mới).' : '.'));
      huySua();
    } else {
      kq = await Api.goi('nopMinhChung', d, true);
      bao('Đã nộp, mã minh chứng ' + kq.ma + ' (năm học ' + d.namHoc + ', chờ duyệt).');
      f.reset(); f.namHoc.value = d.namHoc;   // giữ năm học vừa chọn cho lần nộp tiếp
    }
    await capNhatMinhChung(kq);
    if (TrangThai.tcDangChon) chonTieuChi(TrangThai.tcDangChon);
  });
  nut.disabled = false;
}

// ---------- Khởi động ----------
/**
 * Đăng nhập Google. Đăng nhập một lần (SSO, bật bằng KET_NOI.TU_DONG_DANG_NHAP):
 * - sau lần đăng nhập Google đầu tiên, máy chủ cấp một MÃ PHIÊN của phần mềm (mặc định 30 ngày) lưu trên máy;
 *   mở lại trang là vào ngay bằng mã này, không cần Google tự đăng nhập. Cách này chạy được cả trong cửa sổ web
 *   của các ứng dụng (ứng dụng nhúng trang web), nơi tính năng tự đăng nhập của Google (One Tap) không chạy;
 * - máy chủ cũ chưa có mã phiên: dùng phiên Google (khoảng 1 giờ), sắp hết hạn thì tự xin phiên mới như trước;
 * - bấm "Đăng xuất": hủy mã phiên trên máy chủ, xóa trên máy và tắt tự đăng nhập Google.
 * - nút "Không mở được cửa sổ đăng nhập?": đăng nhập bằng cách chuyển hẳn sang trang Google rồi quay về,
 *   dùng khi cửa sổ bật lên (popup) bị chặn.
 * Máy chủ vẫn kiểm tra mọi mã ở mỗi lần gọi (chữ ký Google, PHAN_QUYEN, SSO_TEN_MIEN); trình duyệt không tự quyết quyền.
 */
const DangNhap = (() => {
  const KHOA_PHIEN = 'phienDangNhap', KHOA_NONCE = 'dangNhapNonce';
  let choLamMoi = null, henGio = null;
  const batSSO = () => KET_NOI.TU_DONG_DANG_NHAP !== false;
  function docMa(t) {   // phần nội dung của mã Google (không dùng để quyết quyền, máy chủ mới kiểm tra)
    try { return JSON.parse(decodeURIComponent(escape(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return {}; }
  }
  const hanPhien = t => (docMa(t).exp || 0) * 1000;   // thời điểm hết hạn (ms), chỉ để hẹn giờ gia hạn

  // ----- Mã phiên của phần mềm lưu trên máy -----
  function docPhienLuu() {
    try {
      const p = JSON.parse(localStorage.getItem(KHOA_PHIEN) || 'null');
      if (p && p.ma && p.het > Date.now() + 60000) return p;
    } catch (e) { }
    xoaPhienLuu(); return null;
  }
  function xoaPhienLuu() { try { localStorage.removeItem(KHOA_PHIEN); } catch (e) { } }
  /** Xin máy chủ mã phiên bằng phiên Google vừa có. Máy chủ cũ chưa có chức năng này: bỏ qua, dùng phiên Google. */
  async function taoPhien() {
    if (!batSSO()) return;
    try {
      const kq = await Api.goi('taoPhien', {}, true);
      if (!kq || !kq.phien) return;
      try { localStorage.setItem(KHOA_PHIEN, JSON.stringify({ ma: kq.phien, het: kq.het })); } catch (e) { }
      Api.datPhien(kq.phien);
    } catch (e) { console.info('[Đăng nhập] Chưa tạo được mã phiên: ' + e.message); }
  }
  /** Phiên trên máy hết hạn/bị hủy: hiện lại nút đăng nhập. */
  function khiMatPhien() {
    xoaPhienLuu();
    if (!Api.coToken()) { $('khoiDangNhap').classList.remove('an'); $('khoiNguoiDung').classList.add('an'); }
  }

  async function nhan(r) {
    if (!r || !r.credential) return;
    Api.datToken(r.credential);
    Api.datPhien('');   // đăng nhập Google mới (có thể là tài khoản khác): bỏ mã phiên cũ
    henGiaHan(r.credential);
    if (choLamMoi) { const xong = choLamMoi; choLamMoi = null; xong(true); taoPhien(); return; }   // gia hạn: không tải lại trang
    await taoPhien();
    sauDangNhap();
  }
  function henGiaHan(t) {
    clearTimeout(henGio);
    const h = hanPhien(t); if (!batSSO() || !h) return;
    henGio = setTimeout(() => { if (!Api.coPhien()) lamMoi(); }, Math.max(60000, h - Date.now() - 5 * 60000));   // trước khi hết hạn 5 phút
  }
  /** Xin phiên mới từ Google; trả true nếu có. */
  let dangLamMoi = null;   // nhiều yêu cầu cùng hết hạn thì dùng chung một lần xin phiên
  function lamMoi() {
    if (!batSSO() || !window.google?.accounts?.id) return Promise.resolve(false);
    if (dangLamMoi) return dangLamMoi;
    dangLamMoi = new Promise(xong => {
      choLamMoi = xong;
      try { google.accounts.id.prompt(); } catch (e) { }
      setTimeout(() => { if (choLamMoi === xong) { choLamMoi = null; xong(false); } }, 20000);
    }).finally(() => { dangLamMoi = null; });
    return dangLamMoi;
  }

  // ----- Đăng nhập bằng cách chuyển trang (khi cửa sổ bật lên bị chặn) -----
  const diaChiQuayVe = () => location.origin + location.pathname.replace(/index\.html$/, '');
  function chuyenTrang() {
    const nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(KHOA_NONCE, nonce); } catch (e) { }
    const q = new URLSearchParams({
      client_id: KET_NOI.GOOGLE_CLIENT_ID, response_type: 'id_token', scope: 'openid email profile',
      redirect_uri: diaChiQuayVe(), nonce, prompt: 'select_account'
    });
    location.href = 'https://accounts.google.com/o/oauth2/v2/auth?' + q.toString();
  }
  /** Nhận mã Google khi quay về từ trang đăng nhập; trả true nếu đang quay về. */
  function nhanQuayVe() {
    if (!/[#&](id_token|error)=/.test(location.hash)) return false;
    const h = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);   // xóa mã khỏi thanh địa chỉ
    let nonce = ''; try { nonce = localStorage.getItem(KHOA_NONCE) || ''; localStorage.removeItem(KHOA_NONCE); } catch (e) { }
    const t = h.get('id_token');
    if (!t) { bao('Chưa đăng nhập được (' + (h.get('error') || 'không rõ lý do') + '). Hãy thử lại.', true); return false; }
    if (!nonce || docMa(t).nonce !== nonce) { bao('Đăng nhập không thành công: mã trả về không khớp. Hãy thử lại.', true); return false; }
    nhan({ credential: t });
    return true;
  }

  async function dangXuat() {
    if (Api.coPhien()) { try { await Api.goi('huyPhien', {}, true); } catch (e) { } }
    Api.datPhien(''); Api.datToken('');
    try { google.accounts.id.disableAutoSelect(); } catch (e) { }
    location.reload();
  }

  function khoiTaoGoogle(tuDong) {
    if (!window.google?.accounts?.id) { setTimeout(() => khoiTaoGoogle(tuDong), 300); return; }
    google.accounts.id.initialize({
      client_id: KET_NOI.GOOGLE_CLIENT_ID,
      callback: nhan,
      auto_select: batSSO(),
      itp_support: true,
      use_fedcm_for_prompt: true
    });
    google.accounts.id.renderButton($('nutDangNhap'), { theme: 'outline', shape: 'rectangular', size: 'large', text: 'signin_with' });
    if (batSSO()) Api.datLamMoi(lamMoi);
    if (tuDong) google.accounts.id.prompt();   // tự đăng nhập bằng tài khoản đã dùng (trình duyệt hỗ trợ)
  }
  function khoiTao() {
    Api.datKhiMatPhien(khiMatPhien);
    $('nutChuyenTrang').onclick = chuyenTrang;
    $('nutDangXuat').onclick = dangXuat;
    let daVao = nhanQuayVe();
    if (!daVao && batSSO()) {
      const p = docPhienLuu();
      if (p) { Api.datPhien(p.ma); sauDangNhap(); daVao = true; }   // vào ngay bằng mã phiên đã lưu
    }
    khoiTaoGoogle(batSSO() && !daVao);
  }
  return { khoiTao };
})();

document.addEventListener('DOMContentLoaded', () => {
  veTieuDeDaNho();
  const doCao = () => document.documentElement.style.setProperty('--cao-dinh', $('vungDinh').offsetHeight + 8 + 'px');
  doCao(); window.addEventListener('resize', doCao); new ResizeObserver(doCao).observe($('vungDinh'));
  document.querySelectorAll('nav button').forEach(b => b.onclick = () => {
    document.querySelectorAll('nav button').forEach(x => x.classList.toggle('chon', x === b));
    document.querySelectorAll('main > section').forEach(s => s.classList.toggle('an', s.id !== 'tab-' + b.dataset.tab));
  });
  $('chonCap').onchange = e => { TrangThai.cap = e.target.value; BaoCao.ve(); if (Api.coToken()) chay(async () => { await taiPhieuCham(); if (TrangThai.tcDangChon) chonTieuChi(TrangThai.tcDangChon); }); else if (TrangThai.tcDangChon) chonTieuChi(TrangThai.tcDangChon); };
  $('formMC').onsubmit = nopMC;
  $('nutKhaiBaoNam').onclick = khaiBaoNamMoi;
  $('nutHuySua').onclick = huySua;
  $('formMC').tieuChi.addEventListener('input', veMaDuKien);
  $('locMC').oninput = veMinhChung;
  $('nutDuyet').onclick = () => chay(async () => {
    const ds = [...document.querySelectorAll('.chonMC:checked')].map(x => x.value);
    if (!ds.length) { bao('Chưa chọn minh chứng nào.', true); return; }
    const kq = await Api.goi('duyetMinhChung', { dsMa: ds }, true);
    bao('Đã duyệt ' + kq.soLuong + ' minh chứng.'); await capNhatMinhChung(kq);
  });
  $('nutTinhKetLuan').onclick = () => chay(async () => {
    await Api.goi('tinhKetLuan', {}, true);
    TrangThai.tongQuan = await Api.goi('tongQuan'); veKetLuan(); bao('Đã tính lại kết luận.');
  });
  $('nutRaSoat').onclick = () => chay(async () => {
    const kq = await Api.goi('raSoat', {}, true);
    $('bangRaSoat').innerHTML = bang(['Loại', 'Năm học', 'Cấp', 'Đối tượng', 'Nội dung'], kq.map(r => r.map(esc)));
    bao('Rà soát xong: ' + kq.length + ' nội dung cần xử lý.');
  });
  $('nutDongBo').onclick = () => chay(async () => {
    const kq = await Api.goi('dongBoSoDienTu', {}, true);
    bao('Đã cập nhật ' + kq.soChiSo + ' chỉ số.'); await taiDuLieu();
  });
  document.querySelector('[data-tab="dulieu"]').addEventListener('click', () => { if (Api.coToken()) chay(taiDuLieu); });
  document.querySelectorAll('.can-quyen').forEach(b => b.disabled = true);
  BaoCao.khoiTao();
  PhanQuyen.khoiTao();
  NhapMC.khoiTao();
  chay(async () => { await taiDanhMuc(); BaoCao.ve(); });
  DangNhap.khoiTao();
});

async function taiDuLieu() {
  veDuLieu(await Api.goi('duLieuDinhLuong', { namHoc: namHoc() }));
}
function veDuLieu(ds) {
  TrangThai.duLieu = ds;
  $('bangDuLieu').innerHTML = bang(['Cấp', 'Tiêu chí', 'Chỉ số', 'Giá trị', 'Nguồn', 'Thời điểm chốt', 'Cách tính'],
    ds.map(r => [r['Cấp'], r['Mã tiêu chí'], r['Chỉ số'], r['Giá trị'], r['Nguồn'], r['Thời điểm chốt'], r['Cách tính']].map(esc)));
}
