/* =====================================================================
 * BÀI KIỂM TRA CỦA HỌC SINH (máy chủ: BaiKiemTra.gs)
 * - Tải lên: mọi người đã đăng nhập bằng email, và quản trị.
 * - Xem, tải xuống: quản trị và người được nhập điểm (mọi bài), người tải lên, người được chỉ định (trang Phân quyền). Người khác không thấy bài.
 * - Hết năm học, bài chuyển sang lưu trữ: chỉ quản trị xem được.
 * - Xoá: chỉ quản trị. Máy chủ kiểm tra lại mọi quyền; ẩn/hiện ở đây chỉ để hiển thị.
 * - Tệp PDF được nén trên trình duyệt (nenpdf.js, giữ màu để còn thấy bút đỏ) rồi gửi lần lượt từng bài.
 * - Tên tệp: [Lớp]_[Môn]_[Đợt]_[Mã hồ sơ].pdf; mã hồ sơ tự điền theo ngày giờ, ví dụ 5A2_Toan_GK1_20261226150312.pdf.
 * ===================================================================== */
const BKT = { d: null, ai: null, nam: '', luc: 0, luot: 0, hang: [], soHang: 0, maCuoi: 0, dangGui: false, loc: { khoi: '', lop: '', mon: '', dot: '' }, quyen: null };
// Phải giống BKT_MAU_TEN_ trong BaiKiemTra.gs
const BKT_MAU_TEN = /^[A-Za-z0-9]{2,10}_[A-Za-z0-9]{2,40}_(?:KST(?:0[1-9]|1[0-2])L[1-9]|GK[12]|CK[12])_[A-Za-z0-9]{1,20}\.pdf$/;
const BKT_KY_HIEU = { 'Giữa kỳ I': 'GK1', 'Cuối kỳ I': 'CK1', 'Giữa kỳ II': 'GK2', 'Cuối kỳ II': 'CK2' };
const BKT_GOC_MB = 500; // tệp gốc tối đa; nenpdf.js đọc tệp lớn theo từng đoạn nên không phải nạp cả tệp vào bộ nhớ
const bktDL = n => n < 1048576 ? Math.max(1, Math.round(n / 1024)) + ' KB' : nenMB(n);
const bktAi = () => AUTH.email + '|' + AUTH.vaiTro;
const bktDaDN = () => !!AUTH.email && AUTH.exp - Date.now() > 30000;
const bktBoDau = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '');
const bktOpt = (ds, chon, dau) => (dau === undefined ? '' : `<option value="">${esc(dau)}</option>`)
  + ds.map(v => `<option value="${esc(v)}"${v === chon ? ' selected' : ''}>${esc(v)}</option>`).join('');
const bktKhoiCua = lop => { const l = (state.dm?.lop || []).find(x => x.lop === lop); return l ? (String(l.khoi).match(/\d+/) || [l.khoi])[0] : ''; };
const bktDsLop = khoi => (state.dm?.lop || []).map(l => l.lop).filter(l => !khoi || bktKhoiCua(l) === khoi);

/* ---------- Mở tab, tải danh sách ---------- */
async function moBaiKT(lamMoi) {
  const box = $('bktKetQua'), nam = $('namHoc').value;
  if (!bktDaDN()) {
    if (BKT.ai) bktDonKhoXem();
    BKT.d = null; BKT.ai = null; BKT.luot++; // bỏ kết quả của lượt đang chờ
    box.innerHTML = `<div class="empty">🔒 Đăng nhập Google bằng email để tải lên và xem bài kiểm tra.
      <p><button class="btn primary" id="bktDN">Đăng nhập</button></p></div>`;
    $('bktDN').onclick = moDangNhap;
    return;
  }
  if (lamMoi || !BKT.d || BKT.ai !== bktAi() || BKT.nam !== nam || Date.now() - BKT.luc > 60000) {
    const luot = ++BKT.luot, ai = bktAi();
    if (BKT.ai !== ai || BKT.nam !== nam) { BKT.d = null; if (!$('bktForm') || BKT.ai !== ai) box.innerHTML = '<div class="row skeleton"></div>'.repeat(3); }
    if (BKT.ai && BKT.ai !== ai) bktDonKhoXem(); // đổi tài khoản: xoá bài người trước đã xem trên máy này
    // Ghi nhận tài khoản NGAY khi hỏi: nếu chờ có kết quả mới ghi, bộ theo dõi 1,5 giây ở cuối tệp sẽ hỏi lại mãi
    BKT.ai = ai; BKT.nam = nam;
    tai(true);
    try {
      const d = await api.post('dsBaiKiemTra', { idToken: AUTH.token, namHoc: nam });
      if (luot !== BKT.luot) return; // đã đổi năm học hoặc tài khoản trong lúc chờ
      BKT.d = d; BKT.luc = Date.now();
    } catch (e) {
      if (luot !== BKT.luot) return;
      box.innerHTML = `<div class="empty">Không tải được danh sách bài kiểm tra: ${esc(e.message)}</div>`;
      bao(e.message, 'err'); xuLyLoiQuyen(e.message); return;
    } finally { tai(false); }
  }
  if (!$('bktForm')) bktVeKhung();
  bktVeHang(); bktVeLoc(); bktVeBang();
}

/** Khung tab vẽ một lần, để không mất lựa chọn và tệp đang chờ khi danh sách được tải lại. */
function bktVeKhung() {
  const dm = state.dm || {}, m = 'Tháng ' + String(new Date().getMonth() + 1).padStart(2, '0');
  $('bktKetQua').innerHTML = `<form class="de-form" id="bktForm">
    <div class="bkt-nhap">
      <label class="field"><span>Lớp</span><select name="lop" required>${bktOpt(bktDsLop(''), '', 'Chọn lớp')}</select></label>
      <label class="field"><span>Môn</span><select name="mon" required>${bktOpt(BKT.d.mon, '', 'Chọn môn')}</select></label>
      <label class="field"><span>Đợt kiểm tra</span><select name="dot" required>${bktOpt(['Khảo sát', ...Object.keys(BKT_KY_HIEU)], '', 'Chọn đợt')}</select></label>
      <label class="field bkt-ks" hidden><span>Tháng</span><select name="thang">${bktOpt(dm.thang || [], m)}</select></label>
      <label class="field bkt-ks" hidden><span>Lần</span><select name="lan">${bktOpt((dm.lan || []).filter(l => /^Lần \d$/.test(l)), '')}</select></label>
    <label class="bkt-tha" id="bktTha"><input type="file" id="bktTep" accept=".pdf,application/pdf" multiple>
      <b>📄 Kéo thả tệp PDF vào đây</b><span class="muted">hoặc bấm để chọn, chọn được nhiều tệp một lúc</span></label>
    </div>
    <div id="bktHang"></div>
  </form>
  <div class="panel-head bkt-dau"><div><h2>Bài kiểm tra đã tải lên</h2><p class="muted" id="bktMoTa"></p></div>
    <div class="bkt-loc" id="bktLoc"></div></div>
  <div id="bktBang"></div>`;
  const f = $('bktForm'), tha = $('bktTha'), tep = $('bktTep');
  khoiPhucNhap(f, 'bkt');
  const doi = () => { f.querySelectorAll('.bkt-ks').forEach(e => e.hidden = f.elements.dot.value !== 'Khảo sát'); bktVeHang(); };
  f.querySelectorAll('select').forEach(s => s.addEventListener('change', doi));
  doi();
  f.onsubmit = ev => { ev.preventDefault(); bktGui(); };
  tep.onchange = () => { bktThemTep(tep.files); tep.value = ''; };
  ['dragenter', 'dragover'].forEach(t => tha.addEventListener(t, ev => { ev.preventDefault(); tha.classList.add('keo'); }));
  ['dragleave', 'drop'].forEach(t => tha.addEventListener(t, ev => { ev.preventDefault(); tha.classList.remove('keo'); }));
  tha.addEventListener('drop', ev => bktThemTep(ev.dataTransfer.files));
}

/* ---------- Hàng chờ tải lên ---------- */
/** Mã hồ sơ tự động: ngày giờ Việt Nam lúc chọn tệp, dạng 20261226150312; các tệp chọn cùng lúc cách nhau 1 giây để không trùng. */
function bktMaTuDong() {
  BKT.maCuoi = Math.max(Math.floor(Date.now() / 1000), BKT.maCuoi + 1);
  return new Date((BKT.maCuoi + 7 * 3600) * 1000).toISOString().slice(0, 19).replace(/\D/g, '');
}
/** Tệp đã đặt tên đúng mẫu thì giữ mã trong tên, còn lại dùng mã tự động. */
const bktMaTep = ten => BKT_MAU_TEN.test(ten) ? ten.slice(ten.lastIndexOf('_') + 1, -4) : bktMaTuDong();
function bktThemTep(files) {
  if (BKT.dangGui) { bao('Đang tải lên, vui lòng chờ xong rồi thêm tệp.', 'warn'); return; }
  const loi = [];
  [...files].forEach(f => {
    if (!/\.pdf$/i.test(f.name)) loi.push(f.name + ' không phải PDF');
    else if (f.size > BKT_GOC_MB * 1048576) loi.push(`${f.name} vượt quá ${BKT_GOC_MB} MB`);
    else BKT.hang.push({ id: ++BKT.soHang, f, maHS: bktMaTep(f.name), tt: 'cho', pt: 0, moTa: '' });
  });
  if (loi.length) bao('Bỏ qua: ' + loi.join('; '), 'err');
  bktVeHang();
}
/** Phần đầu tên tệp theo lựa chọn hiện tại, ví dụ "5A2_Toan_GK1"; rỗng nếu chưa chọn đủ. */
function bktDauTen() {
  const g = $('bktForm').elements, lop = g.lop.value, mon = g.mon.value, dot = g.dot.value;
  if (!lop || !mon || !dot) return '';
  let kh = BKT_KY_HIEU[dot];
  if (!kh) {
    const t = g.thang.value.match(/(\d{1,2})$/), l = g.lan.value.match(/(\d)$/);
    if (!t || !l) return '';
    kh = 'KST' + t[1].padStart(2, '0') + 'L' + l[1];
  }
  return [bktBoDau(lop), bktBoDau(mon), kh].join('_');
}
/** Kiểm tra một dòng chờ: { ten, loi, canh } */
function bktKiem(x, dau) {
  if (!dau) return { ten: '', loi: 'Chọn lớp, môn, đợt' };
  if (!x.maHS) return { ten: '', loi: 'Mã hồ sơ đang để trống' };
  const ten = `${dau}_${x.maHS}.pdf`, thuong = ten.toLowerCase();
  if (!BKT_MAU_TEN.test(ten)) return { ten, loi: 'Mã hồ sơ chỉ gồm chữ không dấu và số, tối đa 20 ký tự' };
  if (BKT.hang.some(y => y !== x && y.maHS.toLowerCase() === x.maHS.toLowerCase())) return { ten, loi: 'Trùng mã hồ sơ với tệp khác' };
  if (BKT.d && BKT.d.ds.some(y => y.ten.toLowerCase() === thuong && y.trangThai === 'Đã lưu')) return { ten, loi: 'Bài này đã có trên hệ thống' };
  const goc = x.f.name;
  return { ten, canh: BKT_MAU_TEN.test(goc) && goc.slice(0, goc.lastIndexOf('_')).toLowerCase() !== dau.toLowerCase() };
}
function bktTTHang(x, k) {
  if (x.tt === 'chay') return `<progress max="100" value="${x.pt}"></progress><small>${esc(x.moTa)}</small>`;
  if (x.tt === 'xong') return `<span class="badge green">Đã lưu</span><small>${esc(x.moTa)}</small>`;
  if (x.tt === 'loi') return `<span class="badge red">Lỗi</span><small>${esc(x.moTa)}</small>`;
  if (k.loi) return `<span class="badge amber">Cần bổ sung</span><small>${esc(k.loi)}</small>`;
  if (k.canh) return '<span class="badge amber">Kiểm tra lại</span><small>Tên tệp gốc ghi lớp, môn hoặc đợt khác</small>';
  return '<span class="badge">Sẵn sàng</span>';
}
function bktVeHang() {
  const box = $('bktHang'); if (!box) return;
  const g = $('bktForm').elements;
  ['lop', 'mon', 'dot', 'thang', 'lan'].forEach(n => g[n].disabled = BKT.dangGui);
  $('bktTep').disabled = BKT.dangGui;
  if (!BKT.hang.length) { box.innerHTML = ''; return; }
  const dau = bktDauTen();
  box.innerHTML = `<div class="tablebox"><table class="tbl de-tbl"><thead><tr><th>Tệp đã chọn</th><th>Mã hồ sơ (tự động)</th><th>Tên lưu trên hệ thống</th><th>Trạng thái</th><th></th></tr></thead><tbody>
    ${BKT.hang.map(x => `<tr data-id="${x.id}"><td>${esc(x.f.name)}<small class="muted de-mo">${bktDL(x.f.size)}</small></td>
      <td><input class="bkt-ma" value="${esc(x.maHS)}" maxlength="20" aria-label="Mã hồ sơ" ${BKT.dangGui ? 'disabled' : ''}></td>
      <td class="bkt-ten"></td><td class="bkt-tt"></td>
      <td class="de-nut">${BKT.dangGui ? '' : '<button type="button" class="btn ghost small bkt-bo" title="Bỏ tệp này">✕</button>'}</td></tr>`).join('')}</tbody></table></div>
    <div class="bkt-tong" id="bktTong" ${BKT.dangGui ? '' : 'hidden'}><progress max="100" value="0"></progress><span></span></div>
    <div class="de-act"><button class="btn primary" type="submit" id="bktNutGui"></button></div>`;
  box.querySelectorAll('tr[data-id]').forEach(tr => {
    const x = BKT.hang.find(y => y.id === +tr.dataset.id), o = tr.querySelector('.bkt-ma'), bo = tr.querySelector('.bkt-bo');
    o.oninput = () => { x.maHS = o.value.trim(); if (x.tt === 'loi') x.tt = 'cho'; bktCapNhatHang(); };
    o.onkeydown = ev => { if (ev.key === 'Enter') ev.preventDefault(); }; // Enter ở ô mã hồ sơ không gửi cả loạt
    if (bo) bo.onclick = () => { BKT.hang = BKT.hang.filter(y => y !== x); bktVeHang(); };
  });
  bktCapNhatHang(dau);
}
/** Cập nhật tên, trạng thái từng dòng và nút gửi mà không vẽ lại ô đang gõ. */
function bktCapNhatHang(dau = bktDauTen()) {
  const box = $('bktHang'); if (!box) return;
  let san = 0;
  BKT.hang.forEach(x => {
    const tr = box.querySelector(`tr[data-id="${x.id}"]`); if (!tr) return;
    const k = x.tt === 'cho' || x.tt === 'loi' ? bktKiem(x, dau) : { ten: x.ten };
    if ((x.tt === 'cho' || x.tt === 'loi') && !k.loi) san++;
    tr.querySelector('.bkt-ten').textContent = k.ten || '–';
    tr.querySelector('.bkt-tt').innerHTML = bktTTHang(x, k);
  });
  const n = $('bktNutGui');
  if (n) { n.disabled = BKT.dangGui || !san; n.innerHTML = BKT.dangGui ? '<span class="spin"></span> Đang tải lên…' : `💾 Lưu ${san} bài lên hệ thống`; }
}
function bktTienDo(ds, i, phan) {
  const t = $('bktTong'); if (!t) return;
  t.querySelector('progress').value = (i + phan) / ds.length * 100;
  t.querySelector('span').textContent = `${i}/${ds.length} bài`;
}

async function bktGui() {
  if (BKT.dangGui) return;
  if (!BKT.d) { bao('Danh sách đang tải, vui lòng bấm Lưu lại sau giây lát.', 'warn'); return; }
  if (!bktDaDN()) { bao('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 'err'); moDangNhap(); return; }
  const dau = bktDauTen(), ds = [];
  let canh = 0;
  BKT.hang.forEach(x => {
    if (x.tt !== 'cho' && x.tt !== 'loi') return;
    const k = bktKiem(x, dau); if (k.loi) return;
    x.ten = k.ten; if (k.canh) canh++; ds.push(x);
  });
  if (!ds.length) return;
  if (canh && !confirm(`${canh} tệp có tên gốc ghi lớp, môn hoặc đợt khác với lựa chọn hiện tại (${dau}).\nVẫn lưu theo lựa chọn hiện tại?`)) return;
  const g = $('bktForm').elements, toiDaMB = BKT.d.toiDaMB; // BKT.d có thể được tải lại giữa chừng
  const chung = { namHoc: $('namHoc').value, lop: g.lop.value, mon: g.mon.value, dot: g.dot.value, thang: g.thang.value, lan: g.lan.value };
  BKT.dangGui = true; bktVeHang(); tai(true);
  let xong = 0;
  for (let i = 0; i < ds.length; i++) {
    const x = ds[i];
    const buoc = (pt, moTa) => { x.pt = pt; x.moTa = moTa; bktCapNhatHang(dau); bktTienDo(ds, i, pt / 100); };
    x.tt = 'chay'; buoc(2, 'Đang đọc tệp…');
    try {
      const t = await nenTep(x.f, (tr, n) => buoc(5 + 55 * tr / n, `Đang nén trang ${tr}/${n}${x.f.size > NEN_TEP_LON ? ', giữ tab này mở' : ''}`), true, toiDaMB * 1048576);
      if (t.sau > toiDaMB * 1048576) throw new Error(t.loi
        ? `Không nén được tệp (${/password/i.test(t.loi) ? 'PDF có mật khẩu' : t.loi}), tệp gốc ${bktDL(t.truoc)} vượt quá ${toiDaMB} MB.`
        : `Đã nén mức cao nhất vẫn còn ${bktDL(t.sau)}, vượt quá ${toiDaMB} MB. Hãy tách thành nhiều tệp nhỏ hơn rồi tải lại.`);
      buoc(65, `Đang gửi ${bktDL(t.sau)}…`);
      const r = await api.post('themBaiKiemTra', { idToken: AUTH.token, ...chung, maHS: x.maHS, truoc: t.truoc, b64: cbBase64(t.u8) });
      await bktCatKho(r, new Blob([t.u8], { type: 'application/pdf' })); // vừa tải lên: mở xem ngay, không phải tải về
      x.tt = 'xong'; xong++;
      buoc(100, t.sau < t.truoc ? `Đã nén ${bktDL(t.truoc)} còn ${bktDL(t.sau)}` : 'Tệp đã nhẹ, giữ nguyên');
    } catch (e) {
      x.tt = 'loi'; buoc(100, e.message);
      if (/đăng nhập/i.test(e.message)) { xuLyLoiQuyen(e.message); break; } // hết phiên: các bài còn lại giữ trong hàng chờ
    }
  }
  BKT.dangGui = false; tai(false);
  const con = ds.length - xong;
  // Bài đã lưu có trong danh sách bên dưới nên bỏ khỏi khung tải lên; bài lỗi hoặc chưa đủ thông tin thì giữ lại
  BKT.hang = BKT.hang.filter(x => x.tt !== 'xong');
  const f = $('bktForm');
  if (f && !BKT.hang.length) { f.elements.lop.value = ''; luuNhap(f, 'bkt'); } // loạt sau phải chọn lại lớp, tránh lưu nhầm lớp cũ
  if (f) bktVeHang();
  bao(con ? `Đã lưu ${xong} bài, còn ${con} bài chưa lưu. Xem lý do ở từng dòng rồi bấm Lưu lại.` : `Đã lưu ${xong} bài kiểm tra.`, con ? 'err' : 'ok');
  if (xong) { BKT.luc = 0; if (TK.tab === 'tabBaiKT') moBaiKT(true); }
}
window.addEventListener('beforeunload', ev => { if (BKT.dangGui) ev.preventDefault(); });

/* ---------- Bộ lọc và bảng ---------- */
function bktVeLoc() {
  const L = BKT.loc, ds = BKT.d.ds;
  const co = k => [...new Set(ds.map(x => x[k]))].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  const o = (k, nhan, gt, tat) => {
    if (L[k] && !gt.includes(L[k])) L[k] = '';
    return `<label class="field"><span>${nhan}</span><select data-loc="${k}">${bktOpt(gt, L[k], tat)}</select></label>`;
  };
  $('bktLoc').innerHTML = o('khoi', 'Khối', co('khoi'), 'Tất cả') + o('lop', 'Lớp', co('lop').filter(l => !L.khoi || ds.some(x => x.lop === l && x.khoi === L.khoi)), 'Tất cả')
    + o('mon', 'Môn', co('mon'), 'Tất cả') + o('dot', 'Đợt', co('dot'), 'Tất cả');
  $('bktLoc').querySelectorAll('[data-loc]').forEach(s => s.onchange = () => { L[s.dataset.loc] = s.value; if (BKT.d) { bktVeLoc(); bktVeBang(); } });
}
function bktVeBang() {
  const L = BKT.loc, ds = BKT.d.ds.filter(x => Object.keys(L).every(k => !L[k] || x[k] === L[k]));
  const an = BKT.d.luuTru && !BKT.d.xoa; // năm học đã lưu trữ, người xem không phải quản trị
  $('bktMoTa').textContent = BKT.d.xoa ? (BKT.d.luuTru ? 'Năm học đã lưu trữ: chỉ quản trị thấy các bài này.' : 'Quản trị thấy mọi bài.') : BKT.d.xemHet && !BKT.d.luuTru ? 'Bạn được nhập điểm nên xem được mọi bài.' : 'Chỉ gồm bài bạn tải lên và bài bạn được chỉ định xem.';
  $('bktBang').innerHTML = !ds.length ? `<div class="empty">${an ? '🗄 Năm học này đã kết thúc, bài kiểm tra chuyển sang lưu trữ và chỉ quản trị xem được.' : BKT.d.ds.length ? 'Không có bài nào khớp bộ lọc.' : 'Chưa có bài kiểm tra nào trong năm học này.'}</div>`
    : `<div class="tablebox"><table class="tbl de-tbl"><thead><tr><th>Tên tệp</th><th>Lớp</th><th>Môn</th><th>Đợt</th><th>Ngày tải</th><th>Người tải</th><th>Trạng thái</th><th></th></tr></thead><tbody>
    ${ds.map(x => { const con = x.trangThai === 'Đã lưu';
      return `<tr><td><b>${esc(x.ten)}</b></td><td>${esc(x.lop)}</td><td>${esc(x.mon)}</td><td>${esc(x.dot)}</td>
      <td>${esc(ngayVN(x.ngay.slice(0, 10)) + x.ngay.slice(10))}</td><td>${esc(x.nguoi)}${x.cuaToi ? ' <span class="muted">(bạn)</span>' : ''}</td>
      <td><span class="badge ${con ? 'green' : 'red'}">${esc(x.trangThai)}</span><small class="muted de-mo">${bktDL(x.sau)}${x.sau < x.truoc ? ' (gốc ' + bktDL(x.truoc) + ')' : ''}</small></td>
      <td class="de-nut">${con && AUTH.vaiTro ? `<button class="btn primary small" data-ai="${esc(x.ma)}" title="AI chấm cả bài theo đáp án, không cần mở bài">🤖 AI chấm</button>` : ''}<button class="btn ghost small" data-xem="${esc(x.ma)}">👁 Xem</button><button class="btn ghost small" data-gem="${esc(x.ma)}" title="Mở bài kèm lệnh chấm chép sẵn để dán vào Gemini">✨ Gemini</button><button class="btn primary small" data-taive="${esc(x.ma)}">⬇ Tải xuống</button>
        ${BKT.d.xoa ? `<button class="btn ghost small de-xoa" data-bo="${esc(x.ma)}">✕ Xoá</button>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
  $('bktBang').querySelectorAll('[data-xem]').forEach(b => b.onclick = () => bktLay(b.dataset.xem, true, b));
  $('bktBang').querySelectorAll('[data-ai]').forEach(b => b.onclick = () => bktAICham(b.dataset.ai, b));
  $('bktBang').querySelectorAll('[data-gem]').forEach(b => b.onclick = () => bktGemini(b.dataset.gem, b));
  $('bktBang').querySelectorAll('[data-taive]').forEach(b => b.onclick = () => bktLay(b.dataset.taive, false, b));
  $('bktBang').querySelectorAll('[data-bo]').forEach(b => b.onclick = () => bktXoa(b.dataset.bo, b));
}
/* ---------- AI chấm: không cần mở bài ----------
 * Lấy bài từ Drive, mở hộp chấm bài (chambai.js) với lớp, môn, bài đã chọn sẵn.
 * Bài khảo sát: mở luôn bảng nhập điểm đúng tháng, lần để điền điểm. Đợt không có cột điểm (giữa kỳ, cuối kỳ): chỉ xuất Excel. */
async function bktAICham(ma, btn) {
  const x = BKT.d?.ds.find(y => y.ma === ma);
  if (!x) return;
  if (CB.ban) { moChamBai(CB.d); return; }
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    const dsT = state.dm.thang, ks = x.dot.match(/^Khảo sát (.+) - (Lần \d)$/), thang = ks && ks[1], lan = ks ? ks[2] : x.dot.replace(/ II$/, ' 2').replace(/ I$/, ' 1'); // Danh_Muc ghi "Cuối kỳ 1"
    // Bảng nhập điểm chỉ mở được các lần tới tháng đang xem: bài của tháng sau thì chuyển sang tháng đó
    const doiThang = thang && dsT.indexOf(thang) > dsT.indexOf($('thang').value);
    if (doiThang) $('thang').value = thang;
    if (doiThang || !state.banDo.length || $('btnTai').disabled) await taiBanDo();
    const ban = state.banDo.find(l => l.lop === x.lop);
    if (!ban) throw new Error(`Không tìm thấy danh sách học sinh lớp ${x.lop}.`);
    const cac = cacDot(ban), dot = cac.find(y => y.lan === lan && (!thang || y.thang === thang));
    const coMon = (state.dm.monKS || state.dm.mon).includes(x.mon);
    const tep = { ten: x.ten, mon: x.mon, moTa: `${x.dot}, ${bktDL(x.sau)}`, dien: !!dot && coMon,
      lyDo: coMon ? `Lớp ${x.lop} chưa có cột điểm ${x.dot} trên bảng nhập điểm.` : `Môn ${x.mon} không có trên bảng nhập điểm.`,
      lay: async () => (await bktNoiDung(x, true, () => {})).blob };
    if (tep.dien) {
      const doDang = !$('nhap').hidden && oNhap().some(i => i.value.trim() !== '' && !i.classList.contains('same') && !i.classList.contains('daluu'));
      if (doDang && !confirm('Bảng nhập điểm đang mở có điểm chưa lưu. Bỏ các điểm đó để mở lớp này?')) return;
      chuyenTab('tabKhaoSat');
      await moLop(x.lop, null, dot.lan, dot.thang);
      if (!state.lop || state.lop.lop !== x.lop) return; // moLop đã báo lỗi
      moChamBai(state.lop, tep);
    } else {
      const gan = cac.filter(y => y.daLuu).pop();
      const d = gan ? await layLan(x.lop, gan.lan, gan.thang) : ban;
      if (!d.hocSinh?.length) throw new Error(`Lớp ${x.lop} chưa có danh sách học sinh.`);
      moChamBai({ ...d, thang: x.dot, lanTiepTheo: '' }, tep);
    }
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); }
  finally { btn.disabled = false; btn.innerHTML = cu; tai(false); }
}
/* ---------- Chấm bằng Gemini ngay trên trình duyệt ----------
 * Nút Xem luôn mở nguyên cả bài. Nút Gemini mở cả bài kèm lệnh chấm chép sẵn; chia phần chỉ là lựa chọn phụ,
 * dùng khi Gemini báo đọc thiếu trang ở bài dài.
 * Mỗi phần có thêm BKT_TRANG_GAC trang của phần sau, để đọc trọn bài của em nằm ở chỗ chia. */
const BKT_TRANG_PHAN = 10, BKT_TRANG_GAC = 3; // 3 trang gối: đủ cho bài 4 trang mỗi em
/** Chia n trang thành các phần { so, tu, den, cuoi }: chấm em có trang đầu trong tu–den, đọc tiếp tới trang cuoi. */
function bktChiaPhan(n) {
  if (n <= BKT_TRANG_PHAN + BKT_TRANG_GAC) return [{ so: 1, tu: 1, den: n, cuoi: n }];
  return Array.from({ length: Math.ceil(n / BKT_TRANG_PHAN) }, (_, i) => {
    const den = Math.min(n, (i + 1) * BKT_TRANG_PHAN);
    return { so: i + 1, tu: i * BKT_TRANG_PHAN + 1, den, cuoi: Math.min(n, den + BKT_TRANG_GAC) };
  });
}
/** Bài viết tay không có lớp chữ: không dặn trước thì Gemini có thể chạy mã tìm chữ trong PDF rồi báo không chấm được. */
function bktLenhGemini(x, p, tong, soPhan) {
  const soTrang = p.cuoi - p.tu + 1, moi = p.den - p.tu + 1;
  const phan = soPhan === 1 ? '' : `
PHẠM VI PHẦN NÀY
- Tệp đang mở là phần ${p.so}/${soPhan}: ${soTrang} trang, từ trang ${p.tu} đến trang ${p.cuoi} trong tổng số ${tong} trang của cả lớp. Khi ghi số trang, dùng số trang của cả lớp (trang đầu tệp này là trang ${p.tu}).
${p.so > 1 ? '- Nếu những trang đầu chưa thấy họ tên thì đó là bài của em ở phần trước: bỏ qua.\n' : ''}${p.cuoi > p.den ? `- Chỉ chấm những em có trang ghi họ tên (Full name) nằm trong ${moi} trang đầu của tệp. Các trang còn lại chỉ dùng để đọc tiếp bài của em cuối cùng.\n` : ''}`;
  return `Hãy chấm bài kiểm tra trong tệp PDF đang mở hoặc gửi kèm: ${x.ten} (lớp ${x.lop}, môn ${x.mon}, ${x.dot}).
${phan}
CÁCH ĐỌC BÀI
- Mỗi trang là ảnh chụp bài viết tay của học sinh. Hãy NHÌN TRỰC TIẾP từng trang như nhìn ảnh để đọc chữ viết tay, đáp án trắc nghiệm, đường nối và họ tên.
- Không chạy mã, không trích lớp chữ của PDF, không cần OCR (tesseract, easyocr...). PDF không có lớp chữ là bình thường.
- Chữ nào không đọc được thì ghi "Cần giáo viên xem" kèm số trang. Không đoán.

CÁCH LÀM
1. Báo số trang bạn đọc được (phải đủ ${soTrang} trang). Nếu thiếu thì nói rõ thiếu trang nào và dừng lại.
2. Lập danh sách học sinh và số trang của từng em (bài của một em có thể gồm nhiều trang liền nhau).
3. Đối chiếu với đáp án và biểu điểm tôi gửi kèm. Nếu chưa có thì hỏi tôi, chưa chấm.
4. Chấm liên tục hết các em, không dừng để hỏi: ghi lại câu trả lời của em, điểm từng câu, lý do trừ điểm, điểm trừ trình bày (tối đa 1 điểm), tổng điểm, chỗ cần giáo viên xem lại.
5. Chấm xong thì xuất tệp Word báo cáo đúng mẫu trong skill chấm bài. Nếu chưa chấm hết được thì nói rõ còn những em nào.`;
}
/** Bấm nút Gemini: hiện dưới dòng của bài các phần để mở lần lượt; bấm lần nữa thì đóng. */
async function bktGemini(ma, btn) {
  const x = BKT.d?.ds.find(y => y.ma === ma), dong = btn.closest('tr');
  if (!x) return;
  if (dong.nextElementSibling?.matches('.bkt-gem')) { dong.nextElementSibling.remove(); return; }
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    const { blob } = await bktNoiDung(x, true, () => {});
    await cbNapPdfLib();
    let doc;
    try { doc = await PDFLib.PDFDocument.load(await blob.arrayBuffer()); }
    catch (e) { throw new Error('Không chia được tệp này thành từng phần. Hãy tải xuống rồi gửi thẳng vào Gemini.'); }
    if (!dong.isConnected) return; // bảng đã vẽ lại trong lúc chờ
    const tong = doc.getPageCount(), phan = bktChiaPhan(tong), hang = document.createElement('tr');
    hang.className = 'bkt-gem';
    hang.innerHTML = `<td colspan="${dong.cells.length}"><div><b>${tong} trang.</b> <span class="muted">Bài mở ở thẻ mới, lệnh chấm chép sẵn để dán vào Gemini kèm đáp án.</span>
      <button class="btn primary small" data-phan="">Mở cả bài</button>
      ${phan.length > 1 ? '<span class="muted">Nếu Gemini đọc thiếu trang:</span>' + phan.map((p, i) => `<button class="btn ghost small" data-phan="${i}">Trang ${p.tu}–${p.den}</button>`).join('') : ''}</div></td>`;
    dong.after(hang);
    hang.querySelectorAll('[data-phan]').forEach(b => b.onclick = async () => {
      b.disabled = true;
      const le = b.dataset.phan !== '';
      try { await bktMoPhan(x, doc, blob, le ? phan[+b.dataset.phan] : { so: 1, tu: 1, den: tong, cuoi: tong }, le ? phan.length : 1); b.classList.add('da-mo'); }
      catch (e) { bao(e.message, 'err'); }
      finally { b.disabled = false; }
    });
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); }
  finally { btn.disabled = false; btn.innerHTML = cu; tai(false); }
}
async function bktMoPhan(x, doc, blob, p, soPhan) {
  const lenh = bktLenhGemini(x, p, doc.getPageCount(), soPhan);
  // Chép trước khi mở thẻ mới: trang mất tiêu điểm thì trình duyệt không cho chép
  try { await navigator.clipboard.writeText(lenh); bao('Đã chép lệnh. Dán vào Gemini kèm đáp án.'); }
  catch (e) { prompt('Trình duyệt chặn sao chép tự động. Hãy chép lệnh dưới đây rồi dán vào Gemini:', lenh); }
  const cua = window.open('', '_blank');
  let tep = x;
  if (soPhan > 1) {
    const moi = await PDFLib.PDFDocument.create();
    (await moi.copyPages(doc, Array.from({ length: p.cuoi - p.tu + 1 }, (_, i) => p.tu - 1 + i))).forEach(t => moi.addPage(t));
    blob = new Blob([await moi.save()], { type: 'application/pdf' });
    tep = { ...x, ten: x.ten.replace(/\.pdf$/i, `_phan${p.so}_trang${p.tu}-${p.cuoi}.pdf`) };
  }
  await bktMoTep(cua, tep, blob, await bktCatKho(tep, blob), bktBatSW());
}
/* Xem bài bằng địa chỉ https thay cho blob:, để Gemini trong Chrome đọc được bài (xem sw-xembai.js). */
const BKT_KHO_XEM = 'ks-xem-bai', BKT_PHUT_XEM = 60, BKT_SO_KHO = 20;
const BKT_CO_PHAN = 1.2 * 1048576, BKT_SO_PHAN = 5; // bài nặng tải tối đa 5 phần song song, mỗi phần khoảng 1,2 MB trở lên
/** Xoá mọi bài trong kho xem tạm trên máy này; chiQuaHan: chỉ xoá bài đã quá hạn. */
async function bktDonKhoXem(chiQuaHan) {
  if (!window.caches) return;
  try {
    if (!chiQuaHan) { await caches.delete(BKT_KHO_XEM); return; }
    if (!await caches.has(BKT_KHO_XEM)) return;
    const kho = await caches.open(BKT_KHO_XEM);
    for (const k of await kho.keys()) if (!(Number((await kho.match(k))?.headers.get('X-Het-Han')) > Date.now())) await kho.delete(k);
  } catch (e) { /* trình duyệt chặn kho tạm: không có gì để xoá */ }
}
bktDonKhoXem(true);
const bktDiaChi = x => new URL(`xem-bai/${x.ma}/${x.ten}`, location.href).href;
/** Cất bài vào kho tạm trên máy này (giữ BKT_SO_KHO bài mới nhất) để lần mở sau không phải tải lại. */
async function bktCatKho(x, blob) {
  try {
    await bktDonKhoXem(true);
    const kho = await caches.open(BKT_KHO_XEM);
    await kho.put(bktDiaChi(x), new Response(blob, { headers: { 'Content-Type': 'application/pdf', 'Content-Length': String(blob.size),
      'Content-Disposition': `inline; filename="${x.ten}"`, 'Cache-Control': 'no-store', 'X-Het-Han': String(Date.now() + BKT_PHUT_XEM * 60000) } }));
    const ds = await kho.keys();
    for (const k of ds.slice(0, Math.max(0, ds.length - BKT_SO_KHO))) await kho.delete(k);
    return true;
  } catch (e) { console.warn('Không dùng được kho tạm:', e); return false; }
}
/** Bài còn hạn trong kho tạm → Blob, không có → null. */
async function bktTrongKho(x) {
  try {
    const r = await caches.has(BKT_KHO_XEM) && await (await caches.open(BKT_KHO_XEM)).match(bktDiaChi(x));
    return r && Number(r.headers.get('X-Het-Han')) > Date.now() + 60000 ? await r.blob() : null;
  } catch (e) { return null; }
}
/** Bật sw-xembai.js để trả lời các địa chỉ xem-bai/; trình duyệt không hỗ trợ thì trả về false. */
async function bktBatSW() {
  try {
    const reg = await navigator.serviceWorker.register('sw-xembai.js', { scope: 'xem-bai/' });
    const sw = reg.active || reg.waiting || reg.installing;
    if (sw.state !== 'activated') await new Promise((ok, loi) => {
      setTimeout(() => loi(new Error('Quá thời gian chờ')), 5000);
      sw.addEventListener('statechange', () => { if (sw.state === 'activated') ok(); else if (sw.state === 'redundant') loi(new Error('Không khởi động được')); });
    });
    return true;
  } catch (e) { console.warn('Xem bài bằng blob:', e); return false; }
}
const bktGiaiMa = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0));
/** Tải nội dung bài từ máy chủ. Bài nặng thì tải nhiều phần song song; phần nào hỏng thì tải lại cả tệp một lượt. */
async function bktTaiNoiDung(x, xem, tienDo) {
  const goi = them => api.post('layBaiKiemTra', { idToken: AUTH.token, ma: x.ma, xem, ...them });
  const n = BKT.d?.chiaPhan ? Math.min(BKT_SO_PHAN, Math.ceil(x.sau / BKT_CO_PHAN)) : 1;
  if (n > 1) {
    let xong = 0;
    tienDo(0, n);
    try {
      const phan = await Promise.all(Array.from({ length: n }, (_, i) => goi({ phan: i, soPhan: n }).then(r => { tienDo(++xong, n); return bktGiaiMa(r.b64); })));
      const blob = new Blob(phan, { type: 'application/pdf' });
      if (blob.size === x.sau && /%%EOF/.test(await blob.slice(-2048).text())) return blob; // đủ dung lượng và còn dấu kết thúc PDF
    } catch (e) { if (!/từng phần/.test(e.message)) throw e; }
  }
  tienDo(0, 0);
  return new Blob([bktGiaiMa((await goi({})).b64)], { type: 'application/pdf' });
}
/** Nội dung bài { blob, coKho }: lấy từ kho tạm, chưa có thì tải về và cất. */
async function bktNoiDung(x, xem, tienDo) {
  const ai = BKT.ai, san = await bktTrongKho(x);
  if (san) return { blob: san, coKho: true };
  const blob = await bktTaiNoiDung(x, xem, tienDo);
  if (BKT.ai !== ai) throw new Error('Tài khoản đã thay đổi, vui lòng mở lại bài.');
  return { blob, coKho: await bktCatKho(x, blob) };
}
/** Đưa bài vào thẻ đã mở (cua); không có thẻ (Tải xuống, hoặc trình duyệt chặn thẻ mới) thì tải xuống. */
async function bktMoTep(cua, x, blob, coKho, sw) {
  if (cua && coKho && await sw) { cua.location.href = bktDiaChi(x); return; }
  const url = URL.createObjectURL(blob);
  if (cua) cua.location.href = url;
  else {
    const a = document.createElement('a');
    a.href = url; a.download = x.ten; document.body.appendChild(a); a.click(); a.remove();
  }
  setTimeout(() => URL.revokeObjectURL(url), 600000);
}
async function bktLay(ma, xem, btn) {
  const x = BKT.d?.ds.find(y => y.ma === ma);
  if (!x) return;
  // Mở thẻ mới ngay lúc bấm, nếu chờ máy chủ trả lời mới mở thì trình duyệt chặn
  const cua = xem ? window.open('', '_blank') : null;
  if (cua) {
    cua.document.title = x.ten;
    cua.document.body.innerHTML = `<div style="font:16px system-ui,sans-serif;max-width:420px;margin:18vh auto;text-align:center;color:#1e3a8a">
      <b>Đang mở bài kiểm tra</b><p style="color:#64748b;margin:6px 0 14px">${esc(x.ten)} · ${bktDL(x.sau)}</p><progress style="width:100%;height:12px"></progress></div>`;
  }
  const tienDo = (i, n) => { // thẻ mới có thể đã bị người dùng đóng
    const p = cua && !cua.closed && cua.document.querySelector('progress');
    if (!p) return;
    if (n) { p.max = n; p.value = i; } else p.removeAttribute('value');
  };
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    const sw = cua ? bktBatSW() : false; // khởi động song song với việc tải
    const { blob, coKho } = await bktNoiDung(x, xem, tienDo);
    await bktMoTep(cua, x, blob, coKho, sw);
  } catch (e) {
    if (cua) cua.close();
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    if (/không còn trên Drive|Không tìm thấy/.test(e.message)) moBaiKT(true);
  } finally { btn.disabled = false; btn.innerHTML = cu; tai(false); }
}
async function bktXoa(ma, btn) {
  const x = BKT.d?.ds.find(y => y.ma === ma);
  if (!x || !confirm(`Xoá bài ${x.ten}?\nBài bị xoá khỏi trang tính, tệp được chuyển vào thùng rác Drive (khôi phục được trong 30 ngày).`)) return;
  btn.disabled = true; tai(true);
  try {
    await api.post('xoaBaiKiemTra', { idToken: AUTH.token, ma });
    BKT.d.ds = BKT.d.ds.filter(y => y.ma !== ma);
    bktVeLoc(); bktVeBang(); bktCapNhatHang();
    bao('Đã xoá bài ' + x.ten + '.');
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); btn.disabled = false; }
  finally { tai(false); }
}

/* ---------- Trang Phân quyền: người được chỉ định xem bài kiểm tra ---------- */
async function moQuyenBai() {
  $('bktQuyen').innerHTML = '<div class="row skeleton"></div>';
  try { BKT.quyen = await api.post('dsQuyenXemBai', { idToken: AUTH.token }); bktVeQuyen(); }
  catch (e) { $('bktQuyen').innerHTML = `<div class="empty">Không tải được danh sách: ${esc(e.message)}</div>`; }
}
const bktTenLop = l => !l ? 'Mọi lớp' : /^K\d$/.test(l) ? 'Khối ' + l[1] : 'Lớp ' + l;
function bktVeQuyen() {
  const d = BKT.quyen, khoi = [...new Set(d.lop.map(bktKhoiCua))].filter(k => /^\d$/.test(k)).sort();
  $('bktQuyen').innerHTML = `<section class="q-card"><header><h3>Người được xem bài kiểm tra <span class="q-dem">${d.ds.length}</span></h3>
      <p class="muted">Xem và tải xuống được bài trong phạm vi đã chọn, không xoá được. Người tải lên, quản trị và giáo viên nhập điểm (xem được mọi bài) không cần thêm vào đây.</p></header>
    <form class="q-them" data-loai="tai" id="bktQThem">
      <input type="text" name="email" placeholder="Nhập email, nhiều email cách nhau bằng dấu phẩy" autocomplete="off" aria-label="Email được xem bài kiểm tra">
      <select name="mon" aria-label="Môn được xem">${bktOpt(d.mon, '', 'Mọi môn')}</select>
      <select name="lop" aria-label="Lớp được xem"><option value="">Mọi lớp</option>${khoi.map(k => `<option value="K${k}">Khối ${k}</option>`).join('')}${d.lop.map(l => `<option value="${esc(l)}">Lớp ${esc(l)}</option>`).join('')}</select>
      <button class="btn primary small" type="submit">💾 Lưu</button></form>
    <ul class="q-list">${d.ds.map(p => `<li><span class="q-av">${esc(p.email[0].toUpperCase())}</span>
      <span class="q-mail">${esc(p.email)} <em class="q-pv">${esc((p.mon || 'Mọi môn') + ' · ' + bktTenLop(p.lop))}</em></span>
      <button class="q-xoa" data-khoa="${esc(p.khoa)}" title="Xoá dòng này">✕</button></li>`).join('') || '<li class="muted q-trong">Chưa chỉ định ai.</li>'}</ul></section>`;
  const f = $('bktQThem');
  khoiPhucNhap(f, 'q_bkt');
  f.onsubmit = ev => {
    ev.preventDefault();
    const g = f.elements, emails = tachEmail(g.email.value), sai = emails.filter(e => !emailHopLe(e));
    if (!emails.length) { g.email.focus(); return; }
    if (sai.length) { bao('Email không hợp lệ: ' + sai.join(', '), 'err'); return; }
    bktGuiQuyen({ thaoTac: 'them', emails, mon: g.mon.value, lop: g.lop.value }, f.querySelector('button'));
  };
  $('bktQuyen').querySelectorAll('.q-xoa').forEach(b => b.onclick = () => {
    if (confirm(`Xoá quyền xem bài kiểm tra của ${b.dataset.khoa.split('|')[0]}?`)) bktGuiQuyen({ thaoTac: 'xoa', khoa: b.dataset.khoa }, b);
  });
}
async function bktGuiQuyen(noiDung, btn) {
  btn.disabled = true; tai(true);
  try {
    BKT.quyen = await api.post('capNhatQuyenXemBai', { idToken: AUTH.token, ...noiDung });
    if (noiDung.thaoTac === 'them') xoaNhap('q_bkt');
    bktVeQuyen(); bao('Đã cập nhật người được xem bài kiểm tra.');
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); btn.disabled = false; }
  finally { tai(false); }
}

/** Đăng nhập, đăng xuất, đổi tài khoản khi đang mở tab: vẽ lại theo quyền mới. */
setInterval(() => {
  if (TK.tab !== 'tabBaiKT' || BKT.dangGui) return;
  if (bktDaDN() ? BKT.ai !== bktAi() : !$('bktDN')) moBaiKT();
}, 1500);
