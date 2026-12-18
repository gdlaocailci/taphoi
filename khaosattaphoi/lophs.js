/* =====================================================================
 * TAB DANH SÁCH LỚP: xem, thêm, xoá học sinh từng lớp; nhập danh sách toàn trường từ Excel.
 * Máy chủ: banDoKhaoSat (kemDanhSach), capNhatDanhSach (chỉ thêm em chưa có), xoaHocSinh (ẩn em từ tháng đang chọn).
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

function veLopHS() {
  const ds = LH.d || [];
  if (!ds.some(x => x.lop === LH.lop)) LH.lop = (ds[0] || {}).lop || '';
  const l = ds.find(x => x.lop === LH.lop);
  const hs = (l && l.hocSinh) || [];
  const tong = ds.reduce((n, x) => n + ((x.hocSinh || []).length), 0);
  const coQ = coQuyenLH();
  $('lhMoTa').textContent = `${ds.length} lớp · ${tong} học sinh · ${$('lhThang').value}. `
    + 'Nhập Excel chỉ thêm các em chưa có trong lớp. Xoá học sinh là ẩn em khỏi lớp từ tháng đang chọn, điểm cũ vẫn giữ cho thống kê.';
  $('btnLhExcel').hidden = !coQ;
  $('lhKetQua').innerHTML = `<div class="chips lh-lop">${ds.map(x => `<button class="chip${x.lop === LH.lop ? ' active' : ''}" data-lh="${esc(x.lop)}">`
      + `${esc(x.lop)}<em>${(x.hocSinh || []).length}</em></button>`).join('')}</div>
    <div class="tablebox lh-bang"><table class="tbl">
      <thead><tr><th>STT</th><th>Họ và tên</th>${coQ ? '<th></th>' : ''}</tr></thead>
      <tbody>${hs.length ? hs.map((h, i) => `<tr><td>${esc(h.stt || '')}</td><td>${esc(h.hoTen)}</td>`
        + (coQ ? `<td class="lh-tt"><button class="btn ghost small lh-xoa" data-i="${i}" title="Xoá khỏi lớp">🗑 Xoá</button></td>` : '') + '</tr>').join('')
        : `<tr><td colspan="3" class="muted">Lớp ${esc(LH.lop)} chưa có học sinh trong ${esc($('lhThang').value)}. Thêm từng em bên dưới hoặc nhập từ Excel.</td></tr>`}</tbody>
    </table></div>
    ${coQ ? `<div class="them-hs"><span class="chon-lbl">Thêm vào lớp ${esc(LH.lop)}:</span>
      <input id="lhTen" autocomplete="off" maxlength="100" placeholder="Họ và tên học sinh" aria-label="Họ và tên học sinh cần thêm">
      <input id="lhStt" type="number" min="1" step="1" inputmode="numeric" placeholder="STT" aria-label="Số thứ tự">
      <button class="btn ghost small" id="btnLhThem">➕ Thêm</button></div>`
      : '<p class="muted lh-khoa">Đăng nhập Google bằng tài khoản được cấp quyền nhập điểm để thêm, xoá học sinh.</p>'}`;
  $('lhKetQua').querySelectorAll('[data-lh]').forEach(b => b.onclick = () => { LH.lop = b.dataset.lh; veLopHS(); });
  $('lhKetQua').querySelectorAll('.lh-xoa').forEach(b => b.onclick = () => xoaMotHS(+b.dataset.i));
  if (coQ) {
    $('btnLhThem').onclick = themMotHS;
    $('lhTen').onkeydown = $('lhStt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); themMotHS(); } };
  }
}

const thamSoLH = () => ({ namHoc: $('namHoc').value, thang: $('lhThang').value, nguoiNhap: $('nguoiNhap').value,
  idToken: typeof AUTH === 'object' ? AUTH.token : '' });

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
async function guiDanhSach(dsLop, btn) {
  if (!coQuyenLH()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền để cập nhật danh sách lớp.', 'err'); return false; }
  const k = khoaLH();
  if (btn) { btn.disabled = true; btn.classList.add('busy'); }
  tai(true);
  try {
    const r = await api.post('capNhatDanhSach', { ...thamSoLH(), lop: dsLop });
    ganLH(r.banDo, k, true); veLopHS();
    const kq = r.ketQua || [], n = t => kq.reduce((s, x) => s + (x[t] || 0), 0);
    bao(`✅ Đã thêm ${n('them')} học sinh`
      + (n('khoiPhuc') ? `, khôi phục ${n('khoiPhuc')} em đã xoá` : '')
      + (n('trung') ? ` · bỏ qua ${n('trung')} em đã có trong lớp` : '') + '.');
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

/* ---------- Nhập từ Excel (toàn trường) ----------
 * Tệp có hàng tiêu đề gồm cột "Họ và tên" (hoặc "Họ đệm" + "Tên"), tuỳ chọn "Lớp", "STT".
 * Không có cột Lớp: lấy theo tên trang tính nếu trùng tên lớp, nếu không thì vào lớp đang chọn.
 */
function docTrangHS(rows, tenTrang) {
  const c = s => String(s ?? '').normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
  const iHead = rows.slice(0, 15).findIndex(r => r.some(x => /^họ (và )?tên|^tên$/.test(c(x))));
  if (iHead < 0) return null;
  const h = rows[iHead].map(c), tim = re => h.findIndex(x => re.test(x));
  const cHoTen = tim(/^họ (và )?tên/), cHoDem = tim(/^họ (và )?đệm$|^họ$/), cTen = tim(/^tên$/);
  const cLop = tim(/^lớp$/), cStt = tim(/^(stt|tt|số tt|số thứ tự)$/);
  const lopTrang = state.dm.lop.find(x => chuanLop(x.lop) === chuanLop(tenTrang));
  return rows.slice(iHead + 1).map(r => {
    const ten = chuanTen(cHoTen >= 0 ? r[cHoTen] : `${cHoDem >= 0 ? r[cHoDem] ?? '' : ''} ${r[cTen] ?? ''}`);
    const lopGoc = cLop >= 0 ? String(r[cLop] ?? '').trim() : (lopTrang ? lopTrang.lop : LH.lop);
    return { lopGoc, hoTen: ten, stt: Math.floor(Number(cStt >= 0 ? r[cStt] : '')) || 0 };
  }).filter(x => x.hoTen);
}

async function docTepHS(f) {
  const XLSX = await napXlsx();
  const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
  const ds = [];
  let coTieuDe = false;
  wb.SheetNames.forEach(n => {
    const r = docTrangHS(XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, defval: '', raw: false }), n);
    if (r) { coTieuDe = true; ds.push(...r); }
  });
  if (!coTieuDe) throw new Error('Không thấy cột "Họ và tên" (hoặc "Họ đệm" + "Tên") trong tệp. Bấm "Tải danh sách mẫu" để xem mẫu.');
  return ds;
}

/** Xem trước: mỗi lớp bao nhiêu em mới, bao nhiêu em đã có; lớp không có trong Danh_Muc thì báo, không gửi. */
function xemTruocNhap(ds) {
  const theoLop = new Map(), loiLop = new Map();
  ds.forEach(x => {
    const l = state.dm.lop.find(y => chuanLop(y.lop) === chuanLop(x.lopGoc));
    if (!l) { loiLop.set(x.lopGoc || '(trống)', (loiLop.get(x.lopGoc || '(trống)') || 0) + 1); return; }
    if (!theoLop.has(l.lop)) theoLop.set(l.lop, new Map());
    const m = theoLop.get(l.lop), k = x.hoTen.toLowerCase();
    if (!m.has(k)) m.set(k, { stt: x.stt, hoTen: x.hoTen });
  });
  const dong = [...theoLop].map(([lop, m]) => {
    const cu = new Set((((LH.d || []).find(x => x.lop === lop) || {}).hocSinh || []).map(h => chuanTen(h.hoTen).toLowerCase()));
    const hs = [...m.values()], moi = hs.filter(h => !cu.has(h.hoTen.toLowerCase()));
    return { lop, hs, moi };
  });
  const tongMoi = dong.reduce((n, x) => n + x.moi.length, 0);
  $('hopNoiDung').innerHTML = `<h3>Nhập danh sách từ Excel · ${esc($('lhThang').value)}</h3>
    <p class="muted">Chỉ thêm các em chưa có trong lớp; các em đã có được giữ nguyên.</p>
    <div class="tablebox lh-xem"><table class="tbl"><thead><tr><th>Lớp</th><th>Trong tệp</th><th>Sẽ thêm</th><th>Đã có (bỏ qua)</th><th>Em mới</th></tr></thead>
    <tbody>${dong.map(x => `<tr><td><b>${esc(x.lop)}</b></td><td>${x.hs.length}</td><td>${x.moi.length}</td><td>${x.hs.length - x.moi.length}</td>`
      + `<td class="lh-ten">${esc(x.moi.slice(0, 4).map(h => h.hoTen).join(', '))}${x.moi.length > 4 ? ` … (+${x.moi.length - 4})` : ''}</td></tr>`).join('')}
    ${[...loiLop].map(([lop, n]) => `<tr class="lh-loi"><td><b>${esc(lop)}</b></td><td>${n}</td><td colspan="3">Không có lớp này trong Danh_Muc nên bỏ qua</td></tr>`).join('')}</tbody></table></div>
    <div class="lh-nut"><button class="btn ghost" id="lhHuy">Huỷ</button>
      <button class="btn primary" id="lhGui" ${tongMoi ? '' : 'disabled'}>💾 Thêm ${tongMoi} học sinh vào ${dong.filter(x => x.moi.length).length} lớp</button></div>`;
  $('hopThoai').hidden = false;
  $('lhHuy').onclick = () => $('hopThoai').hidden = true;
  $('lhGui').onclick = async () => {
    const ok = await guiDanhSach(dong.filter(x => x.moi.length).map(x => ({ lop: x.lop, hocSinh: x.moi })), $('lhGui'));
    if (ok) $('hopThoai').hidden = true;
  };
}

/** Tải danh sách hiện có của mọi lớp ra Excel (dùng làm mẫu: sửa, thêm dòng rồi nhập lại). */
async function taiMauLH() {
  try {
    const XLSX = await napXlsx();
    const aoa = [['Lớp', 'STT', 'Họ và tên']];
    (LH.d || []).forEach(l => (l.hocSinh || []).forEach(h => aoa.push([l.lop, h.stt || '', h.hoTen])));
    if (aoa.length === 1) aoa.push([(state.dm.lop[0] || {}).lop || '1A1', 1, 'Nguyễn Văn A']);
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [{ wch: 8 }, { wch: 6 }, { wch: 32 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'DanhSach');
    XLSX.writeFile(wb, `DanhSachLop_${$('namHoc').value}_${$('lhThang').value.replace(/\s+/g, '')}.xlsx`);
  } catch (e) { bao(e.message, 'err'); }
}

$('lhThang').onchange = () => moLopHS();
$('btnLhMau').onclick = taiMauLH;
$('btnLhExcel').onclick = () => {
  if (!coQuyenLH()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền để nhập danh sách.', 'err'); return; }
  $('lhTep').value = ''; $('lhTep').click();
};
$('lhTep').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  tai(true);
  try { xemTruocNhap(await docTepHS(f)); }
  catch (err) { bao(err.message, 'err'); }
  finally { tai(false); }
};
