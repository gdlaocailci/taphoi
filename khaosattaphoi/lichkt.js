/* =====================================================================
 * LỊCH KIỂM TRA (phân công coi, chấm theo biểu mẫu Excel của nhà trường)
 * Biểu mẫu: Thứ/Ngày | Buổi | Tiết, sau đó mỗi lớp hai cột Môn và N dạy; trang ẩn DANH_MUC gồm môn, giáo viên.
 * - Quản trị: tải lên từ Excel hoặc nhập trực tiếp. Cả hai cách dùng chung một bảng nhập, xem lại rồi mới bấm Lưu.
 * - Giáo viên có quyền nhập điểm: xem lịch và tải Excel.
 * Một lịch: { namHoc, dot, diem, lop:[...], buoi:[{ ngay:'yyyy-MM-dd', buoi, o:{ 'tiết|lớp':[môn, người dạy] } }] }
 * Dùng chung: api, state, AUTH, napXlsx (taids.js), chuanLop (lophs.js), ngayVN (dekiemtra.js), NHAP_KEY (quyen.js).
 * ===================================================================== */
const LKT = { d: null, khoa: '', luc: 0, ma: '', nhap: null };
const LKT_BUOI = ['Sáng', 'Chiều'], LKT_SO_TIET = { 'Sáng': 5, 'Chiều': 4 };
try { LKT.nhap = JSON.parse(sessionStorage.getItem(NHAP_KEY + 'lkt') || 'null'); } catch (e) { /* bỏ qua */ }

const gonLKT = s => String(s ?? '').normalize('NFC').replace(/\s+/g, ' ').trim();
const thuLKT = iso => { const t = new Date(iso + 'T00:00:00Z').getUTCDay(); return t ? 'Thứ ' + (t + 1) : 'Chủ nhật'; };
const soTietLKT = b => Math.max(LKT_SO_TIET[b.buoi], ...Object.keys(b.o).map(k => parseInt(k, 10)));
const sapBuoiLKT = l => l.buoi.sort((a, b) => a.ngay.localeCompare(b.ngay) || LKT_BUOI.indexOf(a.buoi) - LKT_BUOI.indexOf(b.buoi));
const giuNhapLKT = () => { try { sessionStorage.setItem(NHAP_KEY + 'lkt', JSON.stringify(LKT.nhap)); } catch (e) { /* hết bộ nhớ tạm */ } };

async function moLichKT(lamMoi) {
  const khoa = [$('namHoc').value, AUTH.email, AUTH.vaiTro].join('|');
  if (lamMoi || !LKT.d || LKT.khoa !== khoa || Date.now() - LKT.luc > 60000) {
    if (!LKT.d) $('lktKetQua').innerHTML = '<div class="row skeleton"></div>'.repeat(4);
    tai(true);
    try { nhanLKT(await api.post('dsLichKiemTra', { idToken: AUTH.token || '', namHoc: $('namHoc').value }), khoa); }
    catch (e) {
      LKT.d = null;
      $('lktKetQua').innerHTML = `<div class="empty">Không tải được lịch kiểm tra: ${esc(e.message)}</div>`;
      bao(e.message, 'err'); return;
    } finally { tai(false); }
  }
  veLichKT();
}
function nhanLKT(d, khoa) {
  Object.assign(LKT, { d, khoa: khoa || [$('namHoc').value, AUTH.email, AUTH.vaiTro].join('|'), luc: Date.now() });
  if (d.ma) LKT.ma = d.ma;
}

function veLichKT() {
  const d = LKT.d, qt = d.vaiTro === 'admin';
  if (qt && LKT.nhap) { veNhapLKT(); return; }
  if (!d.vaiTro) {
    $('lktKetQua').innerHTML = '<div class="empty">🔒 Lịch kiểm tra chỉ hiện với quản trị và giáo viên có quyền nhập điểm. Hãy đăng nhập Google bằng email được nhà trường cấp quyền.</div>';
    return;
  }
  const l = d.ds.find(x => x.ma === LKT.ma) || d.ds[0];
  $('lktKetQua').innerHTML = `<div class="panel-head"><div><h2>Lịch kiểm tra – năm học ${esc($('namHoc').value)}</h2>
      ${l ? `<p class="muted">Cập nhật lần cuối: ${esc(l.nguoi)}, ${esc(l.capNhat)}</p>` : ''}</div>
    <div class="dl-group">
      ${qt ? '<button class="btn primary" data-v="tep">📥 Tải lên từ Excel</button><button class="btn ghost" data-v="moi">➕ Nhập trực tiếp</button>' : ''}
      ${l ? '<button class="btn ghost" data-v="excel">⬇ Tải Excel</button>' : ''}
      ${l && qt ? '<button class="btn ghost" data-v="sua">✎ Sửa</button><button class="btn ghost de-xoa" data-v="xoa">✕ Xoá</button>' : ''}</div></div>
    ${l ? `<div class="chips">${d.ds.map(x => `<button class="chip ${x === l ? 'active' : ''}" data-ma="${esc(x.ma)}">${esc(x.dot)} · ${esc(x.diem)}</button>`).join('')}</div>
      <div class="tablebox">${bangLKT(l)}</div>` : '<div class="empty">Năm học này chưa có lịch kiểm tra.</div>'}`;
  const viec = { tep: chonTepLKT, moi: () => batDauNhapLKT(lichMoiLKT()), excel: () => xuatLKT(l), xoa: () => xoaLKT(l),
    sua: () => batDauNhapLKT({ ...JSON.parse(JSON.stringify(l)), maCu: l.ma, capNhatCu: l.capNhat }) };
  $('lktKetQua').querySelectorAll('[data-v]').forEach(b => b.onclick = viec[b.dataset.v]);
  $('lktKetQua').querySelectorAll('[data-ma]').forEach(b => b.onclick = () => { LKT.ma = b.dataset.ma; veLichKT(); });
}

/** Bảng theo đúng biểu mẫu; sua = true thì mỗi ô là ô nhập. */
function bangLKT(l, sua) {
  const o = (b, i, t, lop) => {
    const v = b.o[t + '|' + lop] || ['', ''];
    if (!sua) return `<td class="lkt-mon">${esc(v[0])}</td><td>${esc(v[1])}</td>`;
    return [0, 1].map(f => `<td class="lkt-o"><input list="${f ? 'lktGV' : 'lktMon'}" data-b="${i}" data-o="${t}|${esc(lop)}" data-f="${f}" maxlength="${f ? 120 : 40}"
      value="${esc(v[f])}" aria-label="${f ? 'N dạy' : 'Môn'} lớp ${esc(lop)}, tiết ${t} ${b.buoi} ${ngayVN(b.ngay)}"></td>`).join('');
  };
  const dong = l.buoi.map((b, i) => {
    const n = soTietLKT(b), dauNgay = !i || l.buoi[i - 1].ngay !== b.ngay;
    const soHang = l.buoi.filter(x => x.ngay === b.ngay).reduce((s, x) => s + soTietLKT(x), 0);
    return Array.from({ length: n }, (_, k) => `<tr class="${k ? '' : 'lkt-dau'}">
      ${!k && dauNgay ? `<td rowspan="${soHang}" class="lkt-ngay"><b>${thuLKT(b.ngay)}</b>${sua ? `<input type="date" data-ngay="${b.ngay}" value="${b.ngay}" aria-label="Đổi ngày">` : `<br>${ngayVN(b.ngay)}`}</td>` : ''}
      ${k ? '' : `<td rowspan="${n}" class="lkt-buoi">${b.buoi}${sua ? `<button type="button" class="q-xoa" data-bo-buoi="${i}" title="Bỏ buổi này">✕</button>` : ''}</td>`}
      <td class="lkt-tiet">${k + 1}</td>${l.lop.map(x => o(b, i, k + 1, x)).join('')}</tr>`).join('');
  }).join('');
  return `<table class="tbl lkt-tbl"><thead><tr><th rowspan="2">Thứ / Ngày</th><th rowspan="2">Buổi</th><th rowspan="2">Tiết</th>
    ${l.lop.map(x => `<th colspan="2" class="lkt-lop">${esc(x)}${sua ? ` <button type="button" class="q-xoa" data-bo-lop="${esc(x)}" title="Bỏ lớp ${esc(x)}">✕</button>` : ''}</th>`).join('')}</tr>
    <tr class="lkt-h2">${l.lop.map(() => '<th class="lkt-mon">Môn</th><th>N dạy</th>').join('')}</tr></thead><tbody>${dong}</tbody></table>`;
}

/* ---------- Bảng nhập (nhập trực tiếp, sửa, xem lại tệp Excel) ---------- */
const lichMoiLKT = () => ({ namHoc: $('namHoc').value, dot: LKT.d.dot[0], diem: '', lop: [], buoi: [] });
function batDauNhapLKT(l) { LKT.nhap = l; giuNhapLKT(); veNhapLKT(); }
function dongNhapLKT() { LKT.nhap = null; xoaNhap('lkt'); }

function veNhapLKT() {
  const l = LKT.nhap, d = LKT.d, dm = l.dm || { mon: [], gv: [] };
  const ds = a => [...new Set(a)].map(v => `<option value="${esc(v)}">`).join('');
  $('lktKetQua').innerHTML = `<form id="lktForm" class="de-form">
    <h3>${l.maCu ? 'Sửa lịch kiểm tra' : l.tep ? 'Xem lại lịch từ tệp ' + esc(l.tep) : 'Nhập lịch kiểm tra'}</h3>
    <div class="lkt-thanh">
      <label class="field"><span>Năm học</span><select name="namHoc">${opt(state.dm.namHoc, l.namHoc)}</select></label>
      <label class="field"><span>Đợt kiểm tra</span><select name="dot">${opt(d.dot, l.dot)}</select></label>
      <label class="field"><span>Điểm trường</span><input name="diem" maxlength="40" required value="${esc(l.diem)}" placeholder="Ví dụ: Điểm Pèng"></label>
    </div>
    <div class="lkt-thanh">
      <label class="field"><span>Thêm lớp</span><input id="lktLop" list="lktDsLop" placeholder="1A1, 2A1"></label>
      <button type="button" class="btn ghost" id="lktThemLop">➕ Thêm lớp</button>
      <label class="field"><span>Thêm ngày</span><input type="date" id="lktNgay"></label>
      <label class="field"><span>Buổi</span><select id="lktBuoi"><option>Sáng</option><option>Chiều</option><option>Cả ngày</option></select></label>
      <button type="button" class="btn ghost" id="lktThemBuoi">➕ Thêm buổi</button>
    </div>
    <div id="lktCanhBao"></div>
    <div class="tablebox">${l.lop.length || l.buoi.length ? bangLKT(l, true) : '<p class="empty">Thêm lớp và ngày kiểm tra để hiện bảng nhập.</p>'}</div>
    <div class="de-act"><button type="button" class="btn ghost" id="lktHuy">Huỷ</button> <button class="btn primary" type="submit">💾 Lưu lịch</button>
      <span class="muted de-chua-luu">Nội dung đang nhập được giữ lại khi đổi tab. Bấm Lưu lịch để ghi vào hệ thống.</span></div>
    <datalist id="lktMon">${ds([...d.mon, ...dm.mon, ...(state.dm.mon || []), ...DE_MON_GOI_Y])}</datalist>
    <datalist id="lktGV">${ds([...d.gv, ...dm.gv])}</datalist><datalist id="lktDsLop">${ds(state.dm.lop.map(x => x.lop))}</datalist></form>`;
  veCanhBaoLKT();
  const f = $('lktForm');
  f.oninput = e => {
    const i = e.target, x = i.dataset;
    if (x.o) {
      const o = l.buoi[x.b].o, v = o[x.o] || (o[x.o] = ['', '']);
      v[x.f] = i.value;
      if (!gonLKT(v[0]) && !gonLKT(v[1])) delete o[x.o];
    } else if (['namHoc', 'dot', 'diem'].includes(i.name)) l[i.name] = i.value;
    else return;
    giuNhapLKT();
  };
  f.onchange = e => { if (e.target.dataset.ngay) doiNgayLKT(e.target); else if (e.target.dataset.o) veCanhBaoLKT(); };
  f.onclick = e => {
    const x = e.target.dataset;
    if (x.boBuoi) {
      const b = l.buoi[x.boBuoi];
      if (Object.keys(b.o).length && !confirm(`Bỏ buổi ${b.buoi} ${thuLKT(b.ngay)} ${ngayVN(b.ngay)} và các môn đã nhập?`)) return;
      l.buoi.splice(x.boBuoi, 1); batDauNhapLKT(l);
    } else if (x.boLop) {
      const cua = k => k.slice(k.indexOf('|') + 1) === x.boLop;
      if (l.buoi.some(b => Object.keys(b.o).some(cua)) && !confirm(`Bỏ lớp ${x.boLop} và các môn đã nhập của lớp?`)) return;
      l.lop = l.lop.filter(y => y !== x.boLop);
      l.buoi.forEach(b => Object.keys(b.o).filter(cua).forEach(k => delete b.o[k]));
      batDauNhapLKT(l);
    }
  };
  f.onsubmit = e => { e.preventDefault(); luuLKT(f.querySelector('[type=submit]')); };
  $('lktThemLop').onclick = themLopLKT;
  $('lktThemBuoi').onclick = themBuoiLKT;
  $('lktLop').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); themLopLKT(); } };
  $('lktHuy').onclick = () => { if (confirm('Bỏ nội dung đang nhập, chưa lưu?')) { dongNhapLKT(); veLichKT(); } };
}

function themLopLKT() {
  const moi = $('lktLop').value.split(/[,;\s]+/).map(chuanLop).filter(Boolean);
  if (!moi.length) { $('lktLop').focus(); return; }
  LKT.nhap.lop = [...new Set([...LKT.nhap.lop, ...moi])].sort((a, b) => a.localeCompare(b, 'vi', { numeric: true }));
  batDauNhapLKT(LKT.nhap); $('lktLop').focus();
}
function themBuoiLKT() {
  const ngay = $('lktNgay').value, chon = $('lktBuoi').value, l = LKT.nhap;
  if (!ngay) { $('lktNgay').focus(); bao('Chọn ngày kiểm tra cần thêm.', 'warn'); return; }
  const them = (chon === 'Cả ngày' ? LKT_BUOI : [chon]).filter(b => !l.buoi.some(x => x.ngay === ngay && x.buoi === b));
  if (!them.length) { bao('Buổi này đã có trong bảng.', 'warn'); return; }
  them.forEach(buoi => l.buoi.push({ ngay, buoi, o: {} }));
  sapBuoiLKT(l); batDauNhapLKT(l);
}
function doiNgayLKT(i) {
  const cu = i.dataset.ngay, moi = i.value, l = LKT.nhap;
  if (!moi || l.buoi.some(b => b.ngay === moi)) { i.value = cu; if (moi) bao(`Ngày ${ngayVN(moi)} đã có trong bảng.`, 'warn'); return; }
  l.buoi.forEach(b => { if (b.ngay === cu) b.ngay = moi; });
  sapBuoiLKT(l); batDauNhapLKT(l);
}

/** Điểm cần xem lại (không chặn lưu): một người ở hai lớp cùng tiết, lớp lạ, có người dạy mà thiếu môn. */
function canhBaoLKT(l) {
  const kq = [...(l.canhBao || [])];
  const la = l.lop.filter(x => !state.dm.lop.some(y => chuanLop(y.lop) === x));
  if (la.length) kq.push(`Lớp chưa có trong Danh_Muc: ${la.join(', ')}.`);
  l.buoi.forEach(b => {
    const viTri = {}, luc = `${b.buoi} ${thuLKT(b.ngay)} ${ngayVN(b.ngay)}`;
    Object.entries(b.o).forEach(([k, [mon, nguoi]]) => {
      const [t, lop] = k.split('|');
      if (!gonLKT(mon)) kq.push(`Lớp ${lop}, tiết ${t}, ${luc}: có người dạy nhưng chưa có môn.`);
      gonLKT(nguoi).split(/\s*[,;]\s*/).filter(Boolean).forEach(n => {
        const v = viTri[t + '|' + n.toLowerCase()] ||= { n, t, lop: [] };
        if (!v.lop.includes(lop)) v.lop.push(lop);
      });
    });
    Object.values(viTri).filter(v => v.lop.length > 1).forEach(v => kq.push(`${v.n} bị xếp ở ${v.lop.join(' và ')} cùng tiết ${v.t}, ${luc}.`));
  });
  return kq;
}
function veCanhBaoLKT() {
  const kq = canhBaoLKT(LKT.nhap);
  $('lktCanhBao').innerHTML = kq.length ? `<div class="note lkt-cb"><b>Cần xem lại (${kq.length}):</b><ul>${kq.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : '';
}

async function luuLKT(btn) {
  const l = LKT.nhap, cungTen = x => gonLKT(x.diem).toLowerCase() === gonLKT(l.diem).toLowerCase();
  if (!l.buoi.some(b => Object.keys(b.o).length)) { bao('Lịch chưa có môn nào.', 'warn'); return; }
  const body = { idToken: AUTH.token, namHoc: l.namHoc, dot: l.dot, diem: l.diem, lop: l.lop, buoi: l.buoi, dm: l.dm, maCu: l.maCu, capNhatCu: l.capNhatCu };
  if (!l.maCu) {
    const cu = LKT.d.ds.find(x => x.namHoc === l.namHoc && x.dot === l.dot && cungTen(x));
    if (cu && !confirm(`Đã có lịch ${cu.dot} – ${cu.diem} năm học ${cu.namHoc}. Thay toàn bộ bằng lịch này?`)) return;
    if (cu) body.capNhatCu = cu.capNhat;
  }
  const nhan = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Đang lưu…'; tai(true);
  try {
    const r = await api.post('luuLichKiemTra', body);
    $('namHoc').value = l.namHoc; // máy chủ trả lại lịch của năm học vừa lưu
    nhanLKT(r); dongNhapLKT();
    if (TK.tab === 'tabLichKT') { veLichKT(); window.scrollTo(0, 0); }
    bao(`Đã lưu lịch ${l.dot} – ${l.diem}.`);
  } catch (e) {
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    btn.disabled = false; btn.innerHTML = nhan;
  } finally { tai(false); }
}

async function xoaLKT(l) {
  if (!confirm(`Xoá lịch ${l.dot} – ${l.diem} năm học ${l.namHoc}?\nMuốn giữ bản lưu, hãy bấm Tải Excel trước khi xoá.`)) return;
  tai(true);
  try { nhanLKT(await api.post('xoaLichKiemTra', { idToken: AUTH.token, ma: l.ma, namHoc: l.namHoc })); veLichKT(); bao('Đã xoá lịch.'); }
  catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); }
  finally { tai(false); }
}

/* ---------- Đọc tệp Excel ---------- */
function chonTepLKT() { $('lktTep').value = ''; $('lktTep').click(); }
$('lktTep').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  tai(true);
  try {
    const XLSX = await napXlsx();
    batDauNhapLKT(docTepLKT(XLSX, XLSX.read(await f.arrayBuffer(), { type: 'array' }), f.name));
  } catch (err) { bao(err.message, 'err'); }
  finally { tai(false); }
};

/** Trang tính → bảng chữ, ô gộp được điền đủ giá trị (N dạy của hai tiết liền nhau thường gộp một ô). */
function bangChuLKT(XLSX, ws) {
  const v = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '', raw: true, blankrows: true, range: 0 });
  (ws['!merges'] || []).forEach(({ s, e }) => {
    for (let r = s.r; r <= e.r; r++) for (let c = s.c; c <= e.c; c++) if (v[r]) v[r][c] = (v[s.r] || [])[s.c] ?? '';
  });
  return v;
}
/** 'Thứ 2 (28/12/2026)', '28/12' (năm lấy theo năm học) hoặc ô kiểu ngày của Excel → 'yyyy-MM-dd'; không đọc được → '' */
function ngayLKT(v, namHoc) {
  if (typeof v === 'number') return v > 40000 && v < 80000 ? new Date(Math.round((v - 25569) * 864e5)).toISOString().slice(0, 10) : '';
  const k = String(v).match(/(\d{1,2})\s*[\/.-]\s*(\d{1,2})(?:\s*[\/.-]\s*(\d{4}))?/);
  if (!k) return '';
  const y = k[3] || (namHoc.match(/\d{4}/g) || [])[+k[2] >= 7 ? 0 : 1], iso = `${y}-${k[2].padStart(2, '0')}-${k[1].padStart(2, '0')}`;
  const d = new Date(iso + 'T00:00:00Z');
  return !isNaN(d) && d.toISOString().slice(0, 10) === iso ? iso : '';
}

function docTepLKT(XLSX, wb, tenTep) {
  const thuong = x => gonLKT(x).toLowerCase(), namHoc = $('namHoc').value;
  const trang = wb.SheetNames.map(ten => {
    const v = bangChuLKT(XLSX, wb.Sheets[ten]);
    const r = v.slice(0, 15).findIndex(x => x.some(y => thuong(y) === 'buổi') && x.some(y => thuong(y) === 'tiết'));
    return { ten, v, r };
  }).filter(x => x.r >= 0);
  if (!trang.length) throw new Error('Tệp không đúng biểu mẫu: không thấy hàng tiêu đề có cột Thứ / Ngày, Buổi, Tiết.');
  const { ten, v, r: h } = trang[0], canhBao = [];
  if (trang.length > 1) canhBao.push(`Tệp có ${trang.length} trang lịch, chỉ đọc trang "${ten}".`);
  const cot = re => v[h].findIndex(x => re.test(thuong(x)));
  const cNgay = cot(/^thứ|ngày/), cBuoi = cot(/^buổi$/), cTiet = cot(/^tiết$/);
  // Hàng tiêu đề 1: tên lớp (gộp hai cột); hàng tiêu đề 2: Môn, N dạy
  const cua = {}; let lop = '';
  for (let c = cTiet + 1; c < v[h].length; c++) {
    lop = chuanLop(v[h][c]) || lop;
    const t = thuong((v[h + 1] || [])[c]);
    if (lop && t) (cua[lop] ||= {})[/^môn/.test(t) ? 'mon' : 'nguoi'] ??= c;
  }
  const dsLop = Object.keys(cua).filter(x => cua[x].mon !== undefined);
  if (cNgay < 0 || !dsLop.length) throw new Error('Tệp không đúng biểu mẫu: thiếu cột Thứ / Ngày hoặc cột Môn, N dạy của lớp.');

  const l = { namHoc, tep: tenTep, lop: dsLop, buoi: [], canhBao }, saiNgay = new Set();
  let oNgay = '', ngay = '', buoi = '';
  v.slice(h + 2).forEach((r, i) => {
    const n = gonLKT(r[cNgay]), b = thuong(r[cBuoi]), t = Number(r[cTiet]);
    if (n && n !== oNgay) {
      oNgay = n; ngay = ngayLKT(r[cNgay], namHoc); buoi = '';
      const thu = n.match(/^(thứ \d|chủ nhật)/i);
      if (ngay && thu && thu[0].toLowerCase() !== thuLKT(ngay).toLowerCase()) canhBao.push(`Tệp ghi "${n}" nhưng ngày ${ngayVN(ngay)} là ${thuLKT(ngay)}.`);
    }
    if (b) buoi = /chiều/.test(b) ? 'Chiều' : 'Sáng';
    if (!gonLKT(r[cTiet]) || !Number.isInteger(t) || t < 1 || t > 10) return; // dòng ghi chú, chữ ký cuối bảng
    const o = dsLop.map(x => [t + '|' + x, [gonLKT(r[cua[x].mon]), gonLKT(r[cua[x].nguoi]).replace(/\s*[,;]\s*/g, ', ')]]).filter(x => x[1][0] || x[1][1]);
    if (!ngay) { if (o.length) saiNgay.add(oNgay || `dòng ${h + 3 + i}`); return; }
    let g = l.buoi.find(x => x.ngay === ngay && x.buoi === (buoi || 'Sáng'));
    if (!g) l.buoi.push(g = { ngay, buoi: buoi || 'Sáng', o: {} });
    Object.assign(g.o, Object.fromEntries(o));
  });
  if (saiNgay.size) throw new Error(`Không đọc được ngày kiểm tra: ${[...saiNgay].join('; ')}. Ghi dạng Thứ 2 (28/12/2026) rồi tải lại.`);
  if (!l.buoi.length) throw new Error('Tệp không có dòng lịch nào.');
  sapBuoiLKT(l);

  // Gợi ý đợt theo tên trang hoặc tên tệp, điểm trường theo tên tệp; người nhập sửa lại được trước khi lưu
  const s = (ten + ' ' + tenTep).normalize('NFC').toUpperCase(), ky = /HK\s*II|KỲ\s*II|HK\s*2/.test(s) ? 'II' : 'I';
  const dot = [...LKT.d.dot].sort((a, b) => b.length - a.length).find(x => s.includes(x.toUpperCase()))
    || (/GHK|GK|GIỮA/.test(s) ? 'Giữa kỳ ' : 'Cuối kỳ ') + ky;
  l.dot = LKT.d.dot.includes(dot) ? dot : LKT.d.dot[0];
  l.diem = gonLKT((tenTep.normalize('NFC').match(/điểm\s+[^().\d_-]+/i) || [''])[0]).toLowerCase().replace(/(^|\s)\S/g, x => x.toUpperCase());
  const dm = wb.SheetNames.find(x => /^DANH[_ ]?M[UỤ]C$/i.test(x.normalize('NFC').trim()));
  if (dm) {
    const d = bangChuLKT(XLSX, wb.Sheets[dm]), c = i => [...new Set(d.map(r => gonLKT(r[i])).filter(Boolean))];
    l.dm = { mon: c(0), gv: c(1) };
  }
  return l;
}

/* ---------- Tải Excel theo đúng biểu mẫu (tải lên lại được) ---------- */
async function xuatLKT(l) {
  try {
    const XLSX = await napXlsx(), ws = {}, gop = [], hang = [];
    const vien = { style: 'thin', color: { rgb: '94A3B8' } }, khung = { top: vien, bottom: vien, left: vien, right: vien };
    const kieu = (dam, nen) => ({ font: { name: 'Times New Roman', sz: 12, bold: dam }, border: khung,
      alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, ...(nen ? { fill: { fgColor: { rgb: 'DBEAFE' } } } : {}) });
    const dau = kieu(true, true), dam = kieu(true), thuong = kieu(false), soCot = 3 + l.lop.length * 2;
    const dat = (r, c, v, s) => { ws[XLSX.utils.encode_cell({ r, c })] = { v, t: 's', s }; };
    const gopO = (r1, c1, r2, c2) => { if (r1 !== r2 || c1 !== c2) gop.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } }); };
    ['Thứ / Ngày', 'Buổi', 'Tiết'].forEach((t, c) => { dat(0, c, t, dau); dat(1, c, '', dau); gopO(0, c, 1, c); });
    l.lop.forEach((x, i) => { const c = 3 + i * 2; dat(0, c, x, dau); dat(0, c + 1, '', dau); gopO(0, c, 0, c + 1); dat(1, c, 'Môn', dau); dat(1, c + 1, 'N dạy', dau); });
    let r = 2, rNgay = 2;
    l.buoi.forEach((b, i) => {
      const n = soTietLKT(b);
      if (!i || l.buoi[i - 1].ngay !== b.ngay) rNgay = r;
      for (let k = 0; k < n; k++) {
        dat(r + k, 0, r + k === rNgay ? `${thuLKT(b.ngay)}\n(${ngayVN(b.ngay)})` : '', dam);
        dat(r + k, 1, k ? '' : b.buoi, dam); dat(r + k, 2, String(k + 1), thuong);
        l.lop.forEach((x, j) => (b.o[`${k + 1}|${x}`] || ['', '']).forEach((v, f) => dat(r + k, 3 + j * 2 + f, v, f ? thuong : dam)));
      }
      gopO(r, 1, r + n - 1, 1); r += n;
      if (!l.buoi[i + 1] || l.buoi[i + 1].ngay !== b.ngay) gopO(rNgay, 0, r - 1, 0);
    });
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: r - 1, c: soCot - 1 } });
    ws['!merges'] = gop;
    ws['!cols'] = [{ wch: 15 }, { wch: 8 }, { wch: 6 }, ...l.lop.flatMap(() => [{ wch: 13 }, { wch: 14 }])];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Lịch kiểm tra');
    XLSX.writeFile(wb, `Lịch kiểm tra ${l.dot} ${l.diem} ${l.namHoc}.xlsx`.replace(/[\\/:*?"<>|]/g, '-'));
  } catch (e) { bao(e.message, 'err'); }
}
