/* =====================================================================
 * NGÀY KHẢO SÁT (trang Lich_KS trên Google Sheet)
 *  - Quản trị ghi "Ngày dự kiến" của từng lượt từ lịch tuần (tab Lịch khảo sát).
 *  - Màn nhập điểm tự điền ngày: ngày đã lưu → ngày dự kiến → hôm nay (sửa được trước khi lưu).
 *  - Bảng "Ngày khảo sát từng lần": ai cũng xem được; quản trị sửa ngày (máy chủ ghi nhật ký).
 * ===================================================================== */
const NK = { khoa: '', ds: null, dangTai: false };
const isoHomNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const laQuanTri = () => typeof AUTH === 'object' && AUTH.vaiTro === 'admin' && AUTH.exp > Date.now();

/* ---------- Ghi ngày dự kiến từ lịch tuần ---------- */
async function ghiLichDuKien() {
  const kq = typeof LICH === 'object' && LICH.kq;
  if (!kq || !kq.tk.ten) { bao('Chưa có lịch để ghi.', 'err'); return; }
  if (!laQuanTri()) { bao('Chỉ quản trị mới ghi được lịch dự kiến.', 'err'); return; }
  if (!kq.tk.y) { bao('Không xác định được năm của ' + kq.tk.ten + ' từ năm học.', 'err'); return; }
  await taiChiTiet(kq.tk.ten); // lượt đã lưu chi tiết giữ ngày đã chọn
  const ds = kq.tuan.flatMap((t, i) => t.map(x => ({ lop: x.lop, lan: 'Lần ' + x.lanThu, ngay: ngayCuaLuot(kq, x, i) })));
  if (!confirm(`Ghi ${ds.length} lượt khảo sát ${kq.tk.ten} vào trang Lich_KS với ngày dự kiến là ${kq.thu} của từng tuần?\n`
    + 'Lớp đã lưu chi tiết giữ nguyên ngày đã chọn.\n'
    + 'Lượt dự kiến cũ của tháng này không còn trong lịch mới (và chưa khảo sát) sẽ được bỏ. Ngày khảo sát đã ghi giữ nguyên.')) return;
  const r = await api.post('ghiLichDuKien', { namHoc: TK.nam, thang: kq.tk.ten, ds, idToken: AUTH.token });
  bao(`✅ Đã ghi lịch dự kiến ${kq.tk.ten}: ${r.soLuot} lượt (thêm ${r.them}, đổi ngày ${r.doi}, bỏ ${r.xoa}).`);
  LICH.ct = null; veLich(); // tải lại chi tiết theo lịch vừa ghi
  NK.khoa = ''; $('nkThang') && ($('nkThang').value = kq.tk.ten);
  veNgayKS(kq.tk.ten);
  if (state.banDo.length) taiBanDo(); // để màn nhập điểm lấy ngày dự kiến mới
}
$('btnGhiLich').onclick = e => chayNut(e.currentTarget, ghiLichDuKien);

/* ---------- Bảng ngày khảo sát từng lần ---------- */
function thangMacDinhNK() {
  const ds = TK.d.thang;
  const m = 'Tháng ' + String(new Date().getMonth() + 1).padStart(2, '0');
  return ds.includes(m) ? m : (TK.thangCoDL[TK.thangCoDL.length - 1] || ds[0]);
}
async function veNgayKS(thangChon) {
  if (!TK.d) return;
  const sel = $('nkThang');
  if (!sel.options.length || sel.dataset.nam !== TK.nam) {
    sel.innerHTML = opt(TK.d.thang, thangChon || thangMacDinhNK()); sel.dataset.nam = TK.nam;
  } else if (thangChon) sel.value = thangChon;
  const thang = sel.value;
  const khoa = TK.nam + '|' + thang + '|' + (laQuanTri() ? AUTH.email : '');
  $('btnGhiLich').hidden = !laQuanTri();
  if (NK.khoa === khoa && NK.ds) { veBangNK(); return; }
  NK.khoa = khoa; NK.ds = null;
  $('nkKetQua').innerHTML = '<div class="row skeleton"></div>'.repeat(3);
  try {
    const ds = await api.post('ketQuaKhaoSat', { namHoc: TK.nam, thang, idToken: laQuanTri() ? AUTH.token : '' });
    if (NK.khoa !== khoa) return; // đã đổi tháng trong lúc tải
    NK.ds = ds; veBangNK();
  } catch (e) {
    NK.khoa = '';
    $('nkKetQua').innerHTML = `<div class="empty">Không tải được ngày khảo sát: ${esc(e.message)}. `
      + 'Nếu máy chủ chưa cập nhật Code.gs mới, quản trị cần dán Code.gs và triển khai Phiên bản mới.</div>';
  }
}
function veBangNK() {
  const ds = NK.ds || [], qt = laQuanTri(), thang = $('nkThang').value;
  const daKS = ds.filter(x => x.trangThai === 'DA_KHAO_SAT');
  const coNgay = daKS.filter(x => x.khaoSat).length;
  $('nkMoTa').innerHTML = ds.length
    ? `${esc(thang)}: <b>${daKS.length}</b> lần đã khảo sát (${coNgay} lần có ngày), <b>${ds.length - daKS.length}</b> lượt còn dự kiến.`
      + (qt ? ' Quản trị sửa ngày ở cột "Ngày khảo sát" rồi bấm Lưu; mỗi lần sửa được ghi vào nhật ký KS_NhatKy.' : '')
    : '';
  if (!ds.length) { $('nkKetQua').innerHTML = `<div class="empty">${esc(thang)} chưa có lần khảo sát hoặc lịch dự kiến nào.</div>`; return; }
  $('nkKetQua').innerHTML = `<table class="tbl nk-tbl"><thead><tr><th>STT</th><th>Mã lần KS</th><th>Lớp</th><th>Lần</th><th>Ngày dự kiến</th>
    <th>Ngày khảo sát</th><th>Người nhập</th><th>Kết quả</th>${qt ? '<th></th>' : ''}</tr></thead><tbody>`
    + ds.map((x, i) => {
      const kq = x.trangThai === 'DA_KHAO_SAT'
        ? `<span class="pill ${x.soDat === x.soHS ? 'green' : x.soDat / x.soHS >= .5 ? 'amber' : 'red'}">${x.soDat}/${x.soHS} em đạt</span>`
        : '<span class="pill gray">Dự kiến</span>';
      const ngay = qt
        ? `<input type="date" class="nk-ngay" data-i="${i}" value="${esc(x.khaoSat)}" max="${isoHomNay()}">`
        : (x.khaoSat ? dmy(x.khaoSat) : '<span class="muted">–</span>');
      return `<tr><td class="num">${i + 1}</td><td><code>${esc(x.ma)}</code></td><td><b>${esc(x.lop)}</b></td><td>${esc(x.lan)}</td>
        <td class="num">${x.duKien ? dmy(x.duKien) : '<span class="muted">–</span>'}</td><td class="num">${ngay}</td>
        <td>${esc(x.nguoiNhap)}${qt && x.email ? `<br><small class="muted">${esc(x.email)}</small>` : ''}</td>
        <td title="${esc(x.noiDung)}">${kq}</td>${qt ? `<td><button class="btn ghost small nk-luu" data-i="${i}" disabled>Lưu</button></td>` : ''}</tr>`;
    }).join('') + '</tbody></table>';
  $('nkKetQua').querySelectorAll('.nk-ngay').forEach(inp => inp.oninput = () => {
    const x = ds[+inp.dataset.i];
    $('nkKetQua').querySelector(`.nk-luu[data-i="${inp.dataset.i}"]`).disabled = inp.value === (x.khaoSat || '');
  });
  $('nkKetQua').querySelectorAll('.nk-luu').forEach(b => b.onclick = () => chayNut(b, () => suaNgay(+b.dataset.i)));
}
async function suaNgay(i) {
  const x = NK.ds[i];
  const moi = $('nkKetQua').querySelector(`.nk-ngay[data-i="${i}"]`).value;
  if (moi && moi > isoHomNay()) { bao('Ngày khảo sát không được sau ngày hôm nay.', 'err'); return; }
  const lyDo = prompt(`Sửa ngày khảo sát ${x.ma}\n${x.khaoSat ? dmy(x.khaoSat) : '(trống)'} → ${moi ? dmy(moi) : '(xoá ngày)'}\n\nLý do sửa (không bắt buộc):`, '');
  if (lyDo === null) return;
  try {
    const r = await api.post('suaNgayKS', { namHoc: x.namHoc, thang: x.thang, lop: x.lop, lan: x.lan, ngayKS: moi, lyDo, idToken: AUTH.token });
    bao(`✅ Đã sửa ngày ${r.ma}: ${dmy(r.truoc) || '(trống)'} → ${dmy(r.ngayKS) || '(trống)'}` + (r.soDong ? ` (${r.soDong} dòng DaTa).` : '.'));
    NK.khoa = ''; veNgayKS();
  } catch (e) { bao(e.message, 'err'); if (typeof xuLyLoiQuyen === 'function') xuLyLoiQuyen(e.message); }
}
$('nkThang').onchange = () => veNgayKS();
$('btnNkTai').onclick = () => { NK.khoa = ''; veNgayKS(); };
