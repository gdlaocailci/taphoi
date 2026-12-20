/* =====================================================================
 * TAB DANH SÁCH LỚP: xem, thêm, xoá học sinh từng lớp; nhập danh sách toàn trường từ Excel.
 * Máy chủ: banDoKhaoSat (kemDanhSach), capNhatDanhSach (chỉ thêm em chưa có), xoaHocSinh (ẩn em từ tháng đang chọn),
 *   xoaLop (quản trị xoá lớp chưa có dữ liệu khỏi Danh_Muc).
 * Dùng chung: state, api, napXlsx (taids.js), chuanTen (app.js), hopThoai.
 * ===================================================================== */
const LH = { d: null, khoa: '', lop: '' };
const khoaLH = () => $('namHoc').value + '|' + $('lhThang').value;
const coQuyenLH = () => typeof coQuyen !== 'function' || coQuyen();
const chuanLop = s => String(s || '').normalize('NFC').toUpperCase().replace(/^LỚP\s*/, '').replace(/\s+/g, '');

/** Danh sách chọn Tháng của tab: nạp lại từ danh mục và gán lại giá trị cũ (lần đầu lấy theo tháng của tab Khảo sát). */
function dienThangLH() {
  const o = $('lhThang'), cu = o.value || $('thang').value;
  const ds = (state.dm && state.dm.thang) || [];
  if (o.options.length !== ds.length) o.innerHTML = ds.map(x => `<option>${esc(x)}</option>`).join('');
  if (ds.includes(cu)) o.value = cu;
}

async function moLopHS(lamMoi) {
  if (!state.dm) return;
  dienThangLH();
  const k = khoaLH();
  if (!lamMoi && LH.d && LH.khoa === k) { veLopHS(); return; }
  // Cùng năm học, tháng với bản đồ đang có ở tab Khảo sát: dùng lại, khỏi gọi máy chủ
  if (!lamMoi && $('lhThang').value === $('thang').value && state.banDo.some(x => x.hocSinh)) { ganLH(state.banDo, k, false); veLopHS(); return; }
  $('lhKetQua').innerHTML = '<div class="skeleton lh-cho"></div>';
  tai(true);
  try {
    ganLH(await api.get('banDoKhaoSat', { namHoc: $('namHoc').value, thang: $('lhThang').value, kemDanhSach: 1 }), k, true);
    veLopHS();
  } catch (e) {
    $('lhKetQua').innerHTML = `<div class="empty">Không tải được danh sách: ${esc(e.message)}</div>`;
    bao(e.message, 'err');
  } finally { tai(false); }
}

/** Nhận bản đồ mới từ máy chủ; cùng đợt với tab Khảo sát thì cập nhật luôn bản đồ ở đó. */
function ganLH(banDo, k, dongBo) {
  const thuTu = Object.fromEntries(state.dm.lop.map((x, i) => [x.lop, i]));
  LH.d = [...banDo].sort((a, b) => (thuTu[a.lop] ?? 999) - (thuTu[b.lop] ?? 999));
  LH.khoa = k;
  if (dongBo && k === $('namHoc').value + '|' + $('thang').value) {
    state.banDo = banDo; state.dsCache = {};
    veTongQuan(); veLuoi(); nhoBanDo();
  }
}

const laQT = () => !AUTH.bat || AUTH.vaiTro === 'admin';
const tenLopMoi = () => chuanLop($('lhLopMoi').value);

function veLopHS() {
  const ds = LH.d || [];
  if (!ds.some(x => x.lop === LH.lop)) LH.lop = (ds[0] || {}).lop || '';
  const l = ds.find(x => x.lop === LH.lop);
  const hs = (l && l.hocSinh) || [];
  const tong = ds.reduce((n, x) => n + ((x.hocSinh || []).length), 0);
  const coQ = coQuyenLH();
  $('lhMoTa').textContent = `${ds.length} lớp · ${tong} học sinh · ${$('lhThang').value}`;
  $('lhNhomLen').hidden = !coQ;
  $('btnLenLop').hidden = !coQ || !laQT();
  $('lhLenKieu').querySelector('[value="moi"]').disabled = !laQT();
  if ($('lhLenKieu').value === 'moi' && !laQT()) $('lhLenKieu').value = 'lop';
  $('lhLopMoi').hidden = $('lhLenKieu').value !== 'moi';
  // Nhóm lớp theo khối (đúng thứ tự Danh_Muc)
  const khoi = new Map();
  ds.forEach(x => { const k = x.khoi || 'Khác'; if (!khoi.has(k)) khoi.set(k, []); khoi.get(k).push(x); });
  $('lhKetQua').innerHTML = `<div class="lh-khung">
    <aside class="lh-ds-lop">${[...khoi].map(([k, ls]) => `<div class="lh-khoi"><b>${esc(k)}</b><div class="lh-chips">`
      + ls.map(x => { const n = (x.hocSinh || []).length;
        return `<button class="lh-chip${x.lop === LH.lop ? ' active' : ''}${n ? '' : ' rong'}" data-lh="${esc(x.lop)}" title="${n} học sinh">${esc(x.lop)}<small>${n}</small></button>`; }).join('')
      + '</div></div>').join('')}</aside>
    <section class="lh-lop-ct">
      <div class="lh-dau"><h3>Lớp ${esc(LH.lop)} <span class="muted">· ${hs.length} học sinh</span></h3>
        ${coQ ? `<div class="lh-them"><input id="lhTen" autocomplete="off" maxlength="100" placeholder="Họ và tên học sinh mới" aria-label="Họ và tên học sinh cần thêm">
          <input id="lhStt" type="number" min="1" step="1" inputmode="numeric" placeholder="STT" aria-label="Số thứ tự">
          <button class="btn primary" id="btnLhThem">➕ Thêm</button></div>` : ''}
        ${coQ && laQT() && LH.lop ? `<button class="btn ghost lh-xoa-lop" id="btnLhXoaLop" ${hs.length ? 'disabled title="Lớp còn học sinh: xoá hết học sinh trước"' : `title="Xoá lớp ${esc(LH.lop)} khỏi danh mục (chỉ lớp chưa có dữ liệu)"`}>🗑 Xoá lớp</button>` : ''}</div>
      ${hs.length ? `<ol class="lh-luoi">${hs.map((h, i) => `<li><span class="lh-stt">${esc(h.stt || '')}</span><span class="lh-ten" title="${esc(h.hoTen)}">${esc(h.hoTen)}</span>`
        + (coQ ? `<button class="lh-xoa" data-i="${i}" title="Xoá ${esc(h.hoTen)} khỏi lớp" aria-label="Xoá ${esc(h.hoTen)}">🗑</button>` : '') + '</li>').join('')}</ol>`
        : `<p class="lh-trong">Lớp chưa có học sinh trong ${esc($('lhThang').value)}. Thêm từng em ở trên hoặc chọn "Tải lên".</p>`}
      ${coQ ? '' : '<p class="muted lh-khoa">Đăng nhập Google bằng tài khoản được cấp quyền nhập điểm để thêm, xoá học sinh.</p>'}
    </section></div>`;
  $('lhKetQua').querySelectorAll('[data-lh]').forEach(b => b.onclick = () => { LH.lop = b.dataset.lh; veLopHS(); });
  $('lhKetQua').querySelectorAll('.lh-xoa').forEach(b => b.onclick = () => xoaMotHS(+b.dataset.i));
  if (coQ) {
    $('btnLhThem').onclick = themMotHS;
    if ($('btnLhXoaLop')) $('btnLhXoaLop').onclick = xoaLopHS;
    $('lhTen').onkeydown = $('lhStt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); themMotHS(); } };
  }
}

const thamSoLH = () => ({ namHoc: $('namHoc').value, thang: $('lhThang').value, nguoiNhap: $('nguoiNhap').value,
  idToken: typeof AUTH === 'object' ? AUTH.token : '' });
/** Môn đang khảo sát: cột điểm gốc trong tệp Excel */
const monLH = () => (state.dm && (state.dm.monKS || state.dm.mon)) || [];

function themMotHS() {
  const ten = chuanTen($('lhTen').value);
  if (!ten) { $('lhTen').focus(); bao('Nhập họ và tên học sinh cần thêm.', 'warn'); return; }
  const l = (LH.d || []).find(x => x.lop === LH.lop);
  if (l && (l.hocSinh || []).some(h => chuanTen(h.hoTen).toLowerCase() === ten.toLowerCase())) {
    $('lhTen').focus(); bao(`Lớp ${LH.lop} đã có học sinh "${ten}".`, 'warn'); return;
  }
  const stt = Math.floor(Number($('lhStt').value));
  guiDanhSach([{ lop: LH.lop, hocSinh: [{ stt: stt > 0 ? stt : 0, hoTen: ten }] }], $('btnLhThem'));
}

/** Gửi danh sách (một hoặc nhiều lớp) lên máy chủ; máy chủ chỉ thêm em chưa có. */
async function guiDanhSach(dsLop, btn, lopMoi, ngayKS) {
  if (!coQuyenLH()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền để cập nhật danh sách lớp.', 'err'); return false; }
  const k = khoaLH();
  if (btn) { btn.disabled = true; btn.classList.add('busy'); }
  tai(true);
  try {
    const r = await api.post('capNhatDanhSach', { ...thamSoLH(), lop: dsLop, lopMoi: lopMoi ? { lop: lopMoi } : undefined, ngayKS: ngayKS || undefined });
    // Lớp mới vừa thêm vào Danh_Muc: cập nhật danh mục trên máy rồi chọn lớp đó
    if (r.lopMoi && !state.dm.lop.some(x => x.lop === r.lopMoi.lop)) state.dm.lop.push(r.lopMoi);
    if (r.lopMoi) { LH.lop = r.lopMoi.lop; $('lhLopMoi').value = ''; $('lhLenKieu').value = 'lop'; }
    ganLH(r.banDo, k, true); veLopHS();
    const kq = r.ketQua || [], n = t => kq.reduce((s, x) => s + (x[t] || 0), 0);
    bao(`✅ Đã thêm ${n('them')} học sinh`
      + (n('khoiPhuc') ? `, khôi phục ${n('khoiPhuc')} em đã xoá` : '')
      + (n('diem') ? ` · ghi ${n('diem')} điểm gốc` : '')
      + (n('biChan') ? ` · bỏ qua ${n('biChan')} ô đã có điểm khác (cần quản trị ghi đè)` : '')
      + (n('trung') ? ` · bỏ qua ${n('trung')} em đã có trong lớp` : '') + '.', n('biChan') ? 'warn' : undefined);
    if (n('diem') && typeof NK === 'object') NK.khoa = '';
    if (typeof TK === 'object') TK.nam = null; // thống kê đọc lại dữ liệu mới khi mở
    return true;
  } catch (e) {
    bao(e.message, 'err'); if (typeof xuLyLoiQuyen === 'function') xuLyLoiQuyen(e.message);
    return false;
  } finally {
    tai(false);
    if (btn && btn.isConnected) { btn.disabled = false; btn.classList.remove('busy'); }
  }
}

async function xoaMotHS(i) {
  const l = (LH.d || []).find(x => x.lop === LH.lop), h = l && l.hocSinh[i];
  if (!h) return;
  if (!coQuyenLH()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền để xoá học sinh.', 'err'); return; }
  if (!confirm(`Xoá "${h.hoTen}" khỏi lớp ${l.lop} từ ${$('lhThang').value} trở đi?\n\n`
    + 'Điểm các lần trước vẫn giữ trong thống kê. Muốn khôi phục: thêm lại đúng họ tên này vào lớp.')) return;
  const k = khoaLH();
  tai(true);
  try {
    const r = await api.post('xoaHocSinh', { ...thamSoLH(), lop: l.lop, hoTen: h.hoTen });
    ganLH(r.banDo, k, true); veLopHS();
    if (typeof TK === 'object') TK.nam = null;
    bao(`Đã xoá "${h.hoTen}" khỏi lớp ${l.lop}.`);
  } catch (e) { bao(e.message, 'err'); if (typeof xuLyLoiQuyen === 'function') xuLyLoiQuyen(e.message); }
  finally { tai(false); }
}

/** Xoá lớp khỏi Danh_Muc (chỉ quản trị). Máy chủ từ chối nếu lớp đã có dữ liệu ở bất kỳ năm học nào. */
async function xoaLopHS() {
  const lop = LH.lop, btn = $('btnLhXoaLop');
  if (!lop || !laQT() || !coQuyenLH()) { bao('Chỉ quản trị mới được xoá lớp.', 'err'); return; }
  if (!confirm(`Xoá lớp ${lop} khỏi danh mục (Danh_Muc) cho MỌI năm học?\n\n`
    + 'Chỉ xoá được lớp chưa có dữ liệu điểm, danh sách ở bất kỳ năm học nào. Muốn có lại: tải lên với kiểu "Lớp mới".')) return;
  const k = khoaLH();
  btn.disabled = true; btn.classList.add('busy'); tai(true);
  try {
    const r = await api.post('xoaLop', { ...thamSoLH(), lop });
    state.dm.lop = r.lop || state.dm.lop.filter(x => x.lop !== lop);
    LH.lop = '';
    if (r.banDo) ganLH(r.banDo, k, true); else LH.d = (LH.d || []).filter(x => x.lop !== lop);
    nhoBanDo(); veLopHS();
    if (typeof TK === 'object') TK.nam = null;
    bao(`Đã xoá lớp ${lop} khỏi danh mục.`);
  } catch (e) { bao(e.message, 'err'); if (typeof xuLyLoiQuyen === 'function') xuLyLoiQuyen(e.message); }
  finally { tai(false); if (btn.isConnected) { btn.disabled = false; btn.classList.remove('busy'); } }
}

/* ---------- Nhập từ Excel (toàn trường) ----------
 * Tệp có hàng tiêu đề gồm cột "Họ và tên" (hoặc "Họ đệm" + "Tên"), tuỳ chọn "Lớp", "STT".
 * Không có cột Lớp: lấy theo tên trang tính nếu trùng tên lớp, nếu không thì vào lớp đang chọn.
 */
function docTrangHS(rows, tenTrang, lopCoDinh) {
  const c = s => String(s ?? '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  const iHead = rows.slice(0, 15).findIndex(r => r.some(x => /^họ (và )?tên|^tên$/.test(c(x))));
  if (iHead < 0) return null;
  const h = rows[iHead].map(c), tim = re => h.findIndex(x => re.test(x));
  const cHoTen = tim(/^họ (và )?tên/), cHoDem = tim(/^họ (và )?đệm$|^họ$/), cTen = tim(/^tên$/);
  const cLop = tim(/^lớp$/), cStt = tim(/^(stt|tt|số tt|số thứ tự)$/);
  const cMon = monLH().map(m => [m, h.indexOf(c(m))]).filter(x => x[1] >= 0); // cột điểm gốc (tiêu đề = tên môn)
  const lopTrang = state.dm.lop.find(x => chuanLop(x.lop) === chuanLop(tenTrang));
  return rows.slice(iHead + 1).map(r => {
    const ten = chuanTen(cHoTen >= 0 ? r[cHoTen] : `${cHoDem >= 0 ? r[cHoDem] ?? '' : ''} ${r[cTen] ?? ''}`);
    const lopGoc = lopCoDinh || (cLop >= 0 ? String(r[cLop] ?? '').trim() : (lopTrang ? lopTrang.lop : ''));
    const diem = Object.fromEntries(cMon.map(([m, i]) => [m, String(r[i] ?? '').trim().replace(',', '.')]).filter(x => x[1] !== ''));
    return { lopGoc, hoTen: ten, stt: Math.floor(Number(cStt >= 0 ? r[cStt] : '')) || 0, diem };
  }).filter(x => x.hoTen);
}

async function docTepHS(f, lopCoDinh) {
  const XLSX = await napXlsx();
  const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
  const ds = [];
  let coTieuDe = false;
  wb.SheetNames.forEach(n => {
    const r = docTrangHS(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: false }), n, lopCoDinh);
    if (r) { coTieuDe = true; ds.push(...r); }
  });
  if (!coTieuDe) throw new Error('Không thấy cột "Họ và tên" (hoặc "Họ đệm" + "Tên") trong tệp. Tải xuống Excel để xem mẫu.');
  return ds;
}

/** Xem trước: mỗi lớp bao nhiêu em mới, bao nhiêu em đã có; lớp không có trong Danh_Muc thì báo, không gửi. */
function xemTruocNhap(ds, lopMoi) {
  const theoLop = new Map(), loiLop = new Map();
  const dsLopHopLe = lopMoi && !state.dm.lop.some(y => chuanLop(y.lop) === lopMoi) ? [...state.dm.lop, { lop: lopMoi }] : state.dm.lop;
  ds.forEach(x => {
    const l = dsLopHopLe.find(y => chuanLop(y.lop) === chuanLop(x.lopGoc));
    if (!l) { loiLop.set(x.lopGoc || '(trống)', (loiLop.get(x.lopGoc || '(trống)') || 0) + 1); return; }
    if (!theoLop.has(l.lop)) theoLop.set(l.lop, new Map());
    const m = theoLop.get(l.lop), k = x.hoTen.toLowerCase();
    if (!m.has(k)) m.set(k, { stt: x.stt, hoTen: x.hoTen, diem: x.diem || {} });
  });
  const saiDiem = [];
  const dong = [...theoLop].map(([lop, m]) => {
    const cu = new Set((((LH.d || []).find(x => x.lop === lop) || {}).hocSinh || []).map(h => chuanTen(h.hoTen).toLowerCase()));
    const hs = [...m.values()], moi = hs.filter(h => !cu.has(h.hoTen.toLowerCase()));
    const coDiem = hs.filter(h => Object.keys(h.diem).length);
    coDiem.forEach(h => Object.entries(h.diem).forEach(([mon, v]) => {
      const n = Number(v); if (isNaN(n) || n < 0 || n > 10) saiDiem.push(`${lop} – ${h.hoTen} – ${mon}: "${v}"`);
    }));
    return { lop, hs, moi, coDiem, gui: [...moi, ...coDiem.filter(h => !moi.includes(h))] };
  });
  const tongMoi = dong.reduce((n, x) => n + x.moi.length, 0), tongDiem = dong.reduce((n, x) => n + x.coDiem.length, 0);
  const guiDuoc = (tongMoi || tongDiem) && !saiDiem.length;
  $('hopNoiDung').innerHTML = `<h3>Tải lên danh sách · ${esc($('lhThang').value)}</h3>
    <p class="muted">${lopMoi && dsLopHopLe !== state.dm.lop ? `Tạo lớp mới <b>${esc(lopMoi)}</b> (thêm vào Danh_Muc). ` : ''}Chỉ thêm các em chưa có trong lớp; các em đã có được giữ nguyên.</p>
    ${tongDiem ? `<p class="muted">Có <b>${tongDiem}</b> em kèm <b>điểm gốc</b> (cột ${esc(monLH().join(', '))}): ghi vào đợt đầu tháng của lớp, chỉ ghi ô còn trống;
      ô đã có điểm khác chỉ quản trị ghi đè được.</p>
      <div class="ngay-ks lh-ngay"><label for="lhNgay">📅 Ngày kiểm tra</label><input type="date" id="lhNgay"><small>dùng khi đợt chưa có ngày</small></div>` : ''}
    ${saiDiem.length ? `<p class="bad">Có ${saiDiem.length} điểm không hợp lệ (phải từ 0 đến 10), sửa tệp rồi tải lên lại: ${esc(saiDiem.slice(0, 5).join('; '))}${saiDiem.length > 5 ? '…' : ''}</p>` : ''}
    <div class="tablebox lh-xem"><table class="tbl"><thead><tr><th>Lớp</th><th>Trong tệp</th><th>Sẽ thêm</th><th>Đã có trong lớp</th>${tongDiem ? '<th>Có điểm gốc</th>' : ''}<th>Em mới</th></tr></thead>
    <tbody>${dong.map(x => `<tr><td><b>${esc(x.lop)}</b></td><td>${x.hs.length}</td><td>${x.moi.length}</td><td>${x.hs.length - x.moi.length}</td>${tongDiem ? `<td>${x.coDiem.length}</td>` : ''}`
      + `<td class="lh-ten">${esc(x.moi.slice(0, 4).map(h => h.hoTen).join(', '))}${x.moi.length > 4 ? ` … (+${x.moi.length - 4})` : ''}</td></tr>`).join('')}
    ${[...loiLop].map(([lop, n]) => `<tr class="lh-loi"><td><b>${esc(lop)}</b></td><td>${n}</td><td colspan="${tongDiem ? 4 : 3}">${lop === '(trống)'
      ? 'Không xác định được lớp (tệp thiếu cột Lớp) nên bỏ qua' : 'Không có lớp này trong Danh_Muc nên bỏ qua'}</td></tr>`).join('')}</tbody></table></div>
    <div class="lh-nut"><button class="btn ghost" id="lhHuy">Huỷ</button>
      <button class="btn primary" id="lhGui" ${guiDuoc ? '' : 'disabled'}>💾 ${tongMoi ? `Thêm ${tongMoi} học sinh` : ''}${tongMoi && tongDiem ? ', ' : ''}${tongDiem ? `ghi điểm gốc ${tongDiem} em` : ''}${!tongMoi && !tongDiem ? 'Thêm 0 học sinh' : ''}</button></div>`;
  $('hopThoai').hidden = false;
  if ($('lhNgay')) { $('lhNgay').value = $('lhNgay').max = homNay(); }
  $('lhHuy').onclick = () => $('hopThoai').hidden = true;
  $('lhGui').onclick = async () => {
    const ngay = $('lhNgay') ? $('lhNgay').value : '';
    if ($('lhNgay') && (!ngay || ngay > homNay())) { $('lhNgay').focus(); bao('Chọn ngày kiểm tra hợp lệ (không sau hôm nay).', 'err'); return; }
    const ok = await guiDanhSach(dong.filter(x => x.gui.length).map(x => ({ lop: x.lop, hocSinh: x.gui })), $('lhGui'),
      lopMoi && dsLopHopLe !== state.dm.lop ? lopMoi : '', ngay);
    if (ok) $('hopThoai').hidden = true;
  };
}

/** Tải danh sách lớp đang chọn hoặc toàn trường ra Excel (dùng làm mẫu: sửa, thêm dòng rồi tải lên). */
async function taiMauLH() {
  try {
    const XLSX = await napXlsx();
    const caTruong = $('lhTaiPhamVi').value === 'truong';
    // Cột môn để trống: điền điểm gốc (lần kiểm tra đầu tiên) rồi tải lên; bỏ trống thì chỉ cập nhật danh sách
    const mon = monLH();
    const aoa = [['Lớp', 'STT', 'Họ và tên', ...mon]];
    (LH.d || []).filter(l => caTruong || l.lop === LH.lop).forEach(l => (l.hocSinh || []).forEach(h => aoa.push([l.lop, h.stt || '', h.hoTen])));
    if (aoa.length === 1) aoa.push([LH.lop || (state.dm.lop[0] || {}).lop || '1A1', 1, 'Nguyễn Văn A']);
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 8 }, { wch: 6 }, { wch: 32 }, ...mon.map(m => ({ wch: Math.max(8, m.length + 2) }))];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DanhSach');
    XLSX.writeFile(wb, `DanhSach_${caTruong ? 'ToanTruong' : 'Lop' + LH.lop}_${$('namHoc').value}_${$('lhThang').value.replace(/\s+/g, '')}.xlsx`);
  } catch (e) { bao(e.message, 'err'); }
}

$('lhThang').onchange = () => moLopHS();
$('btnLhMau').onclick = taiMauLH;
$('lhLenKieu').onchange = () => { $('lhLopMoi').hidden = $('lhLenKieu').value !== 'moi'; if (!$('lhLopMoi').hidden) $('lhLopMoi').focus(); };
$('btnLhExcel').onclick = () => {
  if (!coQuyenLH()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền để tải lên danh sách.', 'err'); return; }
  const kieu = $('lhLenKieu').value;
  if (kieu === 'lop' && !LH.lop) { bao('Chưa chọn lớp.', 'warn'); return; }
  if (kieu === 'moi' && !/^[0-9A-Z]{1,10}$/.test(tenLopMoi())) { $('lhLopMoi').focus(); bao('Nhập tên lớp mới (chữ, số, ví dụ 3A2).', 'warn'); return; }
  $('lhTep').value = ''; $('lhTep').click();
};
$('lhTep').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  const kieu = $('lhLenKieu').value;
  const lopCoDinh = kieu === 'lop' ? LH.lop : kieu === 'moi' ? tenLopMoi() : '';
  tai(true);
  try { xemTruocNhap(await docTepHS(f, lopCoDinh), kieu === 'moi' ? tenLopMoi() : ''); }
  catch (err) { bao(err.message, 'err'); }
  finally { tai(false); }
};

/* ---------- Lên lớp: chuyển danh sách sang năm học mới (chỉ quản trị) ----------
 * Lấy danh sách cuối năm cũ (tháng cuối trong Danh_Muc), ghép lớp cũ → lớp mới bằng cách tăng số khối
 * (4A1 → 5A1), khối cuối (KHOI_CUOI) ra trường. Quản trị sửa tên lớp mới, bỏ tích em lưu ban/chuyển trường rồi gửi.
 * Máy chủ lenLop: thêm năm học, lớp chưa có vào Danh_Muc, ghi danh sách vào đợt đầu tháng chọn; năm cũ giữ nguyên.
 */
const KHOI_CUOI = 5;
const tangLop = l => { const m = String(l).match(/^(\d+)(.*)$/); if (!m) return ''; const k = +m[1] + 1; return k > KHOI_CUOI ? '' : k + m[2]; };
const namSau = n => { const m = String(n).match(/^(\d{4})\s*-\s*(\d{4})$/); return m ? `${+m[1] + 1}-${+m[2] + 1}` : ''; };

async function moLenLop() {
  if (!laQT() || !coQuyenLH()) { bao('Chỉ quản trị mới được chuyển lên lớp.', 'err'); return; }
  const namCu = $('namHoc').value, dsT = state.dm.thang;
  let bd;
  tai(true);
  try { bd = await api.get('banDoKhaoSat', { namHoc: namCu, thang: dsT[dsT.length - 1], kemDanhSach: 1 }); }
  catch (e) { bao(e.message, 'err'); return; }
  finally { tai(false); }
  const thuTu = Object.fromEntries(state.dm.lop.map((x, i) => [x.lop, i]));
  const ds = bd.filter(l => (l.hocSinh || []).length).sort((a, b) => (thuTu[a.lop] ?? 999) - (thuTu[b.lop] ?? 999));
  if (!ds.length) { bao(`Năm học ${namCu} chưa có danh sách lớp nào để chuyển.`, 'warn'); return; }
  $('hopNoiDung').innerHTML = `<h3>🎓 Lên lớp · từ năm học ${esc(namCu)}</h3>
    <p class="muted">Danh sách cuối năm ${esc(namCu)} được chép sang năm học mới (điểm để trống, nhập điểm gốc sau). Dữ liệu năm cũ giữ nguyên.
      Ô lớp mới để trống = không chuyển (khối ${KHOI_CUOI} ra trường). Bỏ tích em lưu ban, chuyển trường; các em đó thêm sau ở tab này.</p>
    <div class="ll-chon"><label>Năm học mới <input id="llNam" value="${esc(namSau(namCu))}" maxlength="9" placeholder="2027-2028"></label>
      <label>Ghi vào <select id="llThang">${dsT.map(t => `<option>${esc(t)}</option>`).join('')}</select></label></div>
    <div class="tablebox lh-xem"><table class="tbl ll-bang"><thead><tr><th>Lớp cũ</th><th>Sĩ số</th><th>Lớp mới</th><th>Học sinh chuyển</th></tr></thead>
    <tbody>${ds.map((l, r) => `<tr data-r="${r}"><td><b>${esc(l.lop)}</b></td><td>${l.hocSinh.length}</td>
      <td><input class="ll-lop" value="${esc(tangLop(l.lop))}" maxlength="10" placeholder="ra trường" aria-label="Lớp mới của ${esc(l.lop)}"></td>
      <td><details><summary><span class="ll-dem">${l.hocSinh.length}</span> em · bỏ tích em không chuyển</summary><div class="ll-hs">${l.hocSinh.map((h, i) =>
        `<label><input type="checkbox" checked data-i="${i}"> ${esc(h.stt || '')}. ${esc(h.hoTen)}</label>`).join('')}</div></details></td></tr>`).join('')}</tbody></table></div>
    <div class="lh-nut"><button class="btn ghost" id="llHuy">Huỷ</button><button class="btn primary" id="llGui">🎓 Chuyển lên lớp</button></div>`;
  $('hopThoai').hidden = false;
  $('llHuy').onclick = () => $('hopThoai').hidden = true;
  $('hopNoiDung').querySelectorAll('.ll-bang tbody tr').forEach(tr => tr.onchange = () => {
    tr.querySelector('.ll-dem').textContent = tr.querySelectorAll('.ll-hs input:checked').length;
  });
  $('llGui').onclick = () => guiLenLop(namCu, ds);
}

async function guiLenLop(namCu, ds) {
  const namMoi = $('llNam').value.trim().replace(/\s+/g, '');
  if (!/^\d{4}-\d{4}$/.test(namMoi) || namMoi === namCu) { $('llNam').focus(); bao('Nhập năm học mới hợp lệ, khác năm cũ (ví dụ 2027-2028).', 'warn'); return; }
  // Gom theo lớp mới (hai lớp cũ cùng vào một lớp mới thì ghép, đánh lại số thứ tự)
  const theoLop = new Map();
  let sai = '';
  $('hopNoiDung').querySelectorAll('.ll-bang tbody tr').forEach(tr => {
    const lop = chuanLop(tr.querySelector('.ll-lop').value);
    if (!lop) return;
    if (!/^[0-9A-Z]{1,10}$/.test(lop)) { sai = sai || lop; return; }
    const l = ds[+tr.dataset.r], hs = [...tr.querySelectorAll('.ll-hs input:checked')].map(c => l.hocSinh[+c.dataset.i]);
    if (!theoLop.has(lop)) theoLop.set(lop, []);
    theoLop.get(lop).push(...hs.map(h => ({ stt: h.stt, hoTen: h.hoTen })));
  });
  if (sai) { bao(`Tên lớp mới "${sai}" không hợp lệ (chữ, số, ví dụ 5A1).`, 'warn'); return; }
  const lop = [...theoLop].map(([ten, hs]) => {
    const da = new Set(), ghep = hs.filter(h => { const k = chuanTen(h.hoTen).toLowerCase(); return !da.has(k) && da.add(k); });
    const nhieuNguon = new Set(ghep.map(h => h.stt)).size < ghep.length;
    return { lop: ten, hocSinh: nhieuNguon ? ghep.map((h, i) => ({ ...h, stt: i + 1 })) : ghep };
  }).filter(l => l.hocSinh.length);
  const tong = lop.reduce((n, l) => n + l.hocSinh.length, 0);
  if (!tong) { bao('Chưa có học sinh nào được chuyển.', 'warn'); return; }
  if (!confirm(`Chuyển ${tong} học sinh vào ${lop.length} lớp của năm học ${namMoi} (${$('llThang').value})?\nDữ liệu năm ${namCu} giữ nguyên.`)) return;
  const btn = $('llGui');
  btn.disabled = true; btn.classList.add('busy'); tai(true);
  try {
    const r = await api.post('lenLop', { namCu, namMoi, thang: $('llThang').value, lop, nguoiNhap: $('nguoiNhap').value,
      idToken: typeof AUTH === 'object' ? AUTH.token : '' });
    // Cập nhật danh mục trên máy: năm học mới, lớp mới
    if (Array.isArray(r.namHoc)) { const cu = $('namHoc').value; state.dm.namHoc = r.namHoc; fill($('namHoc'), r.namHoc); $('namHoc').value = cu; }
    lop.forEach(l => { if (!state.dm.lop.some(x => x.lop === l.lop)) state.dm.lop.push({ lop: l.lop, khoi: 'Khối ' + ((l.lop.match(/^\d+/) || [''])[0]) }); });
    nhoBanDo();
    const kq = r.ketQua || [], n = t => kq.reduce((s, x) => s + (x[t] || 0), 0);
    $('hopThoai').hidden = true;
    bao(`✅ Đã chuyển ${n('them') + n('khoiPhuc')} học sinh vào ${kq.length} lớp năm học ${namMoi}`
      + (n('trung') ? ` (bỏ qua ${n('trung')} em đã có)` : '') + `. Chọn năm học ${namMoi} để xem và nhập điểm gốc.`);
  } catch (e) { bao(e.message, 'err'); if (typeof xuLyLoiQuyen === 'function') xuLyLoiQuyen(e.message); }
  finally { tai(false); if (btn.isConnected) { btn.disabled = false; btn.classList.remove('busy'); } }
}
$('btnLenLop').onclick = moLenLop;
