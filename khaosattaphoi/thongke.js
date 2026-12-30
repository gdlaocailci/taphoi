/* =====================================================================
 * THỐNG KÊ – TRA CỨU – BẢN ĐỒ ĐỐI CHIẾU CHẤT LƯỢNG
 * Tải toàn bộ điểm của năm học MỘT lần (API duLieuThongKe), sau đó mọi
 * thao tác lọc, tổng hợp, vẽ bản đồ đều tính ngay trên máy, không chờ máy chủ.
 * ===================================================================== */
const TK = { nam: null, d: null, rows: [], tab: 'tabKhaoSat', loc: {}, xuat: {} };
const MUC = [
  { k: 'duoi5', ten: 'Dưới 5', min: -1, max: 5, mau: '#dc2626' },
  { k: '5den7', ten: '5 – dưới 7', min: 5, max: 7, mau: '#f59e0b' },
  { k: '7den9', ten: '7 – dưới 9', min: 7, max: 9, mau: '#3b82f6' },
  { k: 'tu9', ten: 'Từ 9 trở lên', min: 9, max: 99, mau: '#16a34a' }
];
const mucCua = v => MUC.find(m => v >= m.min && v < m.max);
const tb = a => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
const pct = (a, b) => b ? (a / b * 100) : null;
const f1 = v => v === null || v === undefined ? '–' : (Math.round(v * 10) / 10).toLocaleString('vi-VN');
const f2 = v => v === null || v === undefined ? '–' : v.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const opt = (arr, chon) => arr.map(x => {
  const [v, t] = Array.isArray(x) ? x : [x, x];
  return `<option value="${esc(v)}" ${v === chon ? 'selected' : ''}>${esc(t)}</option>`;
}).join('');

/* ---------- Chuyển tab ---------- */
document.querySelectorAll('#tabs .tab').forEach(b => b.onclick = () => chuyenTab(b.dataset.tab));
function chuyenTab(tab) {
  TK.tab = tab;
  document.querySelectorAll('#tabs .tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tabpane').forEach(p => p.hidden = p.id !== tab);
  const ks = tab === 'tabKhaoSat';
  document.body.classList.toggle('tab-quyen', tab === 'tabQuyen');
  document.querySelectorAll('.ks-only').forEach(e => e.hidden = !ks);
  $('thanhLuu').hidden = !ks || $('nhap').hidden;
  document.body.classList.toggle('entry', ks && !$('nhap').hidden);
  if (ks) { $('tkFilters').innerHTML = ''; return; }
  if (tab === 'tabQuyen') { $('tkFilters').innerHTML = ''; moQuyen(); return; }
  if (tab === 'tabDe') { $('tkFilters').innerHTML = ''; moDe(); return; } // dùng lại danh sách vừa tải (≤60 giây)
  if (tab === 'tabBaiKT') { $('tkFilters').innerHTML = ''; moBaiKT(); return; }
  if (tab === 'tabThiDua') { $('tkFilters').innerHTML = ''; moThiDua(); return; }
  if (tab === 'tabLopHS') { $('tkFilters').innerHTML = ''; moLopHS(); return; }
  moThongKe();
}
/** Làm mới dữ liệu của tab đang xem mà không tải lại trang (giữ nguyên phiên đăng nhập). */
$('btnTaiLai').onclick = () => {
  const t = TK.tab;
  if (t === 'tabKhaoSat') taiBanDo();
  else if (t === 'tabQuyen') moQuyen(true);
  else if (t === 'tabDe') moDe(true);
  else if (t === 'tabBaiKT') moBaiKT(true);
  else if (t === 'tabThiDua') moThiDua(true);
  else if (t === 'tabLopHS') moLopHS(true);
  else moThongKe(true);
};
$('namHoc').addEventListener('change', () => {
  if (TK.tab === 'tabDe') moDe(true);
  else if (TK.tab === 'tabBaiKT') moBaiKT(true);
  else if (TK.tab === 'tabThiDua') moThiDua();
  else if (TK.tab === 'tabLopHS') moLopHS();
  else if (!['tabKhaoSat', 'tabQuyen', 'tabLopHS'].includes(TK.tab)) moThongKe();
});

/* ---------- Tải dữ liệu (một lần mỗi năm học) ---------- */
async function moThongKe(lamMoi) {
  const nam = $('namHoc').value;
  if (!TK.d || TK.nam !== nam || lamMoi) {
    const box = { tabTraCuu: 'tcKetQua', tabThongKe: 'tkKetQua', tabBanDoCL: 'clKetQua', tabLich: 'lichKetQua' }[TK.tab];
    $(box).innerHTML = '<div class="row skeleton"></div>'.repeat(8);
    $('tkFilters').innerHTML = '';
    tai(true);
    try {
      TK.d = await api.get('duLieuThongKe', { namHoc: nam });
      TK.nam = nam;
      chuanHoa_();
    } catch (e) { $(box).innerHTML = `<div class="empty">Không tải được dữ liệu: ${esc(e.message)}</div>`; bao(e.message, 'err'); return; }
    finally { tai(false); }
  }
  veBoLoc();
  veTab();
}

function chuanHoa_() {
  const d = TK.d;
  const khoi = Object.fromEntries(d.lop.map(x => [x.lop, x.khoi]));
  TK.thuTuLop = Object.fromEntries(d.lop.map((x, i) => [x.lop, i]));
  TK.rows = d.rows.map(r => ({
    thang: r[0], lan: r[1], lop: r[2], khoi: khoi[r[2]] || '', stt: r[3], hoTen: r[4],
    diem: Object.fromEntries(d.mon.map((m, i) => [m, r[5 + i] === null || r[5 + i] === '' ? null : Number(r[5 + i])])),
    dot: d.thang.indexOf(r[0]) * 100 + d.lan.indexOf(r[1])
  }));
  TK.thangCoDL = d.thang.filter(t => TK.rows.some(r => r.thang === t));
  TK.khoi = [...new Set(d.lop.map(x => x.khoi))];
}

/* Ảnh chụp chất lượng một tháng của từng HS:
 *  dau  = điểm ở đợt đầu tiên của lớp trong tháng
 *  cuoi = điểm mới nhất từng môn sau các lần khảo sát lại */
function anhThang(thang) {
  TK.cacheThang = TK.cacheThang || {};
  const key = TK.nam + '|' + thang;
  if (TK.cacheThang[key]) return TK.cacheThang[key];
  const theoLop = {};
  TK.rows.filter(r => r.thang === thang).forEach(r => (theoLop[r.lop] = theoLop[r.lop] || []).push(r));
  const kq = [];
  Object.entries(theoLop).forEach(([lop, rs]) => {
    rs.sort((a, b) => a.dot - b.dot);
    const dot0 = rs[0].dot;
    const hs = {};
    // Lớp luôn đủ danh sách: em chưa có điểm trong tháng này mang điểm cuối tháng trước làm mốc
    // (chỉ các em có điểm thật ở tháng trước; cùng quy tắc với Code.gs anhThangLop_).
    mocThangTruoc(thang, lop).filter(h => !h.mangSang).forEach(h => {
      hs[h.hoTen] = { lop, khoi: h.khoi, stt: h.stt, hoTen: h.hoTen, dau: { ...h.cuoi }, cuoi: { ...h.cuoi }, soDot: 1, dots: ['Tháng trước'], mangSang: true };
    });
    rs.forEach(r => {
      const k = r.hoTen;
      if (!hs[k]) {
        if (r.dot !== dot0) return; // HS chỉ có ở đợt sau (không thuộc danh sách đầu tháng) – bỏ qua
        hs[k] = { lop, khoi: r.khoi, stt: r.stt, hoTen: r.hoTen, dau: { ...r.diem }, cuoi: { ...r.diem }, soDot: 1, dots: [r.lan] };
      } else if (hs[k].mangSang) {
        // Em mang sang có điểm trong tháng này: đợt đầu tháng thay mốc đầu tháng, đợt sau là khảo sát lại
        TK.d.mon.forEach(m => { if (r.diem[m] !== null) { if (r.dot === dot0) hs[k].dau[m] = r.diem[m]; hs[k].cuoi[m] = r.diem[m]; } });
        hs[k].mangSang = false; hs[k].stt = r.stt || hs[k].stt;
        if (r.dot === dot0) hs[k].dots = [r.lan]; else { hs[k].soDot++; hs[k].dots.push(r.lan); }
      } else {
        TK.d.mon.forEach(m => { if (r.diem[m] !== null) hs[k].cuoi[m] = r.diem[m]; });
        hs[k].soDot++; hs[k].dots.push(r.lan);
      }
    });
    kq.push(...Object.values(hs));
  });
  return (TK.cacheThang[key] = kq);
}
/** Ảnh cuối của lớp ở tháng gần nhất TRƯỚC tháng đang xét có dữ liệu (theo thứ tự Danh_Muc). */
function mocThangTruoc(thang, lop) {
  const i = TK.d.thang.indexOf(thang);
  for (let j = i - 1; j >= 0; j--) {
    const t = TK.d.thang[j];
    if (TK.rows.some(r => r.thang === t && r.lop === lop)) return anhThang(t).filter(h => h.lop === lop);
  }
  return [];
}
// Điểm của HS theo "môn" đã chọn; "__chung" = yếu nếu có bất kỳ môn dưới 5, điểm = TB các môn
function diemTheo(diem, mon) {
  if (mon !== '__chung') return diem[mon];
  const ds = TK.d.mon.map(m => diem[m]).filter(v => v !== null && v !== undefined);
  return ds.length ? tb(ds) : null;
}
function yeuTheo(diem, mon) {
  if (mon !== '__chung') return diem[mon] !== null && diem[mon] < 5;
  return TK.d.mon.some(m => diem[m] !== null && diem[m] < 5);
}
const dsMon = () => [['__chung', 'Chung (mọi môn)'], ...TK.d.mon.filter(m => TK.rows.some(r => r.diem[m] !== null))];

/* ---------- Bộ lọc theo từng tab ---------- */
function veBoLoc() {
  const L = TK.loc;
  const thangMoi = TK.thangCoDL[TK.thangCoDL.length - 1] || '';
  const sel = (id, nhan, options) => `<label class="field"><span>${nhan}</span><select id="${id}">${options}</select></label>`;
  let h = '';
  if (TK.tab === 'tabTraCuu') {
    L.tcThang ??= thangMoi;
    const lans = [...new Set(TK.rows.map(r => r.lan))].sort((a, b) => TK.d.lan.indexOf(a) - TK.d.lan.indexOf(b));
    h = sel('tcThang', 'Tháng', opt([['', 'Tất cả'], ...TK.thangCoDL], L.tcThang))
      + sel('tcLan', 'Đợt', opt([['', 'Tất cả'], ...lans], L.tcLan || ''))
      + sel('tcKhoi', 'Khối', opt([['', 'Tất cả'], ...TK.khoi], L.tcKhoi || ''))
      + sel('tcLop', 'Lớp', opt([['', 'Tất cả'], ...TK.d.lop.filter(x => !L.tcKhoi || x.khoi === L.tcKhoi).map(x => x.lop)], L.tcLop || ''))
      + sel('tcMon', 'Môn', opt([['', 'Tất cả'], ...TK.d.mon], L.tcMon || ''))
      + sel('tcMuc', 'Mức điểm', opt([['', 'Tất cả'], ...MUC.map(m => [m.k, m.ten])], L.tcMuc || ''))
      + `<label class="field grow"><span>Tìm tên</span><input id="tcTen" placeholder="Gõ tên học sinh" value="${esc(L.tcTen || '')}"></label>`;
  } else if (TK.tab === 'tabThongKe') {
    L.tkThang ??= thangMoi;
    const lans = [...new Set(TK.rows.filter(r => r.thang === L.tkThang).map(r => r.lan))].sort((a, b) => TK.d.lan.indexOf(a) - TK.d.lan.indexOf(b));
    h = sel('tkThang', 'Tháng', opt(TK.thangCoDL, L.tkThang))
      + sel('tkDot', 'Thời điểm', opt([['__cuoi', 'Sau khảo sát lại (điểm mới nhất)'], ['__dau', 'Đầu tháng (đợt đầu)'], ...lans.map(l => [l, 'Riêng ' + l])], L.tkDot || '__cuoi'))
      + sel('tkMon', 'Môn', opt(dsMon(), L.tkMon || '__chung'))
      + sel('tkKhoi', 'Khối', opt([['', 'Toàn trường'], ...TK.khoi], L.tkKhoi || ''))
      + sel('tkNhom', 'Nhóm theo', opt([['lop', 'Lớp'], ['khoi', 'Khối']], L.tkNhom || 'lop'));
  } else if (TK.tab === 'tabBanDoCL') {
    L.hqThang ??= thangMoi;
    h = sel('clChiSo', 'Chỉ số', opt([['yeu', '% học sinh dưới 5'], ['dtb', 'Điểm trung bình']], L.clChiSo || 'yeu'))
      + sel('clThoiDiem', 'Thời điểm', opt([['cuoi', 'Sau khảo sát lại'], ['dau', 'Đầu tháng']], L.clThoiDiem || 'cuoi'))
      + sel('clMon', 'Môn', opt(dsMon(), L.clMon || '__chung'))
      + sel('hqThang', 'Tháng (hiệu quả KS lại)', opt(TK.thangCoDL, L.hqThang));
  } else if (TK.tab === 'tabLich') {
    h = boLocLich(L, sel);
  }
  h += '<button class="btn ghost small" id="tkLamMoi" title="Tải lại dữ liệu mới nhất">⟳ Làm mới</button>';
  $('tkFilters').innerHTML = h;
  $('tkFilters').querySelectorAll('select').forEach(s => s.onchange = () => {
    L[s.id] = s.value;
    if (s.id === 'tcKhoi') L.tcLop = '';
    if (s.id === 'tkThang') L.tkDot = '__cuoi';
    if (['tcKhoi', 'tkThang'].includes(s.id)) veBoLoc();
    veTab();
  });
  const ten = $('tcTen');
  if (TK.tab === 'tabLich') ganSuKienLich(L);
  if (ten) { let t; ten.oninput = () => { clearTimeout(t); t = setTimeout(() => { L.tcTen = ten.value; veTab(); }, 200); }; }
  $('tkLamMoi').onclick = () => { TK.cacheThang = {}; moThongKe(true); };
}

function veTab() {
  if (TK.tab === 'tabTraCuu') veTraCuu();
  else if (TK.tab === 'tabThongKe') veThongKe();
  else if (TK.tab === 'tabBanDoCL') { veBanDoCL(); veHieuQua(); }
  else if (TK.tab === 'tabLich') veLich();
}
const tdDiem = v => v === null || v === undefined ? '<td class="num muted">–</td>'
  : `<td class="num ${v < 5 ? 'lo' : v >= 9 ? 'hi' : ''}">${f1(v)}</td>`;

/* ---------- 1. Tra cứu ---------- */
function veTraCuu() {
  const L = TK.loc, mon = TK.d.mon;
  const khongDau = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  const ten = khongDau(L.tcTen || '').trim();
  const muc = MUC.find(m => m.k === L.tcMuc);
  const trungMuc = r => {
    if (!muc) return true;
    const ds = L.tcMon ? [r.diem[L.tcMon]] : mon.map(m => r.diem[m]);
    return ds.some(v => v !== null && v >= muc.min && v < muc.max);
  };
  const kq = TK.rows.filter(r => (!L.tcThang || r.thang === L.tcThang) && (!L.tcLan || r.lan === L.tcLan)
      && (!L.tcKhoi || r.khoi === L.tcKhoi) && (!L.tcLop || r.lop === L.tcLop)
      && (!L.tcMon || r.diem[L.tcMon] !== null) && trungMuc(r) && (!ten || khongDau(r.hoTen).includes(ten)))
    ;
  // Nhóm theo từng học sinh: các lần khảo sát của một em nằm liền nhau theo thời gian
  const nhom = new Map();
  kq.forEach(r => { const k = r.lop + '|' + r.hoTen; if (!nhom.has(k)) nhom.set(k, []); nhom.get(k).push(r); });
  const sttGoc = rs => (rs.reduce((a, b) => (b.dot < a.dot ? b : a)).stt) || 9999;
  const ds = [...nhom.values()].map(rs => rs.sort((a, b) => a.dot - b.dot))
    .sort((a, b) => TK.thuTuLop[a[0].lop] - TK.thuTuLop[b[0].lop] || sttGoc(a) - sttGoc(b) || a[0].hoTen.localeCompare(b[0].hoTen, 'vi'));
  $('tcMoTa').textContent = `Tìm thấy ${kq.length} lượt kết quả của ${ds.length} học sinh, xếp theo từng em (lớp, STT), các lần khảo sát theo thứ tự thời gian. `
    + '▲▼ so với lần trước của chính em đó. Bấm vào tên để xem biểu đồ.';
  const GIOI_HAN = 400;
  const dtb = r => { const v = mon.map(m => r.diem[m]).filter(x => x !== null); return v.length ? tb(v) : null; };
  const cot = ['STT', 'Lớp', 'Họ và tên', 'Tháng', 'Đợt', ...mon, 'ĐTB'];
  const dong = [];
  ds.forEach((rs, i) => rs.forEach(r => dong.push([i + 1, r.lop, r.hoTen, r.thang, r.lan, ...mon.map(m => r.diem[m]), dtb(r)])));
  TK.xuat.tc = { ten: 'tra-cuu-theo-hoc-sinh', cot, dong };
  const tdTD = (v, truoc) => {
    if (v === null || v === undefined) return '<td class="num muted">–</td>';
    const mt = truoc === null || truoc === undefined || Math.abs(v - truoc) < 1e-9 ? ''
      : v > truoc ? ' <i class="td up">▲</i>' : ' <i class="td down">▼</i>';
    return `<td class="num ${v < 5 ? 'lo' : v >= 9 ? 'hi' : ''}">${f1(v)}${mt}</td>`;
  };
  let soDong = 0, html = '';
  for (let i = 0; i < ds.length && soDong < GIOI_HAN; i++) {
    const rs = ds[i], n = rs.length, truoc = {};
    let tbTruoc = null;
    html += '<tbody class="hs-grp">' + rs.map((r, k) => {
      const o = mon.map(m => { const c = tdTD(r.diem[m], truoc[m]); if (r.diem[m] !== null) truoc[m] = r.diem[m]; return c; }).join('');
      const d = dtb(r), oTb = tdTD(d, tbTruoc).replace('<td class="num', '<td class="num b'); if (d !== null) tbTruoc = d;
      const dau = k === 0 ? `<td class="ctr" rowspan="${n}">${i + 1}</td><td class="ctr" rowspan="${n}"><b>${esc(r.lop)}</b></td>
        <td rowspan="${n}" class="tc-ten"><a href="#" class="hs-link" data-lop="${esc(r.lop)}" data-ten="${esc(r.hoTen)}">${esc(r.hoTen)}</a>
        <small>${n} lần</small></td>` : '';
      return `<tr>${dau}<td>${esc(r.thang)}</td><td>${esc(r.lan)}</td>${o}${oTb}</tr>`;
    }).join('') + '</tbody>';
    soDong += n;
  }
  $('tcKetQua').innerHTML = kq.length ? `<table class="tbl tc-tbl"><thead><tr>${cot.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    ${html}</table>${soDong < kq.length ? `<div class="note">Đang hiện ${soDong}/${kq.length} dòng đầu. Thu hẹp bộ lọc hoặc bấm "Xuất Excel" để lấy đủ.</div>` : ''}`
    : '<div class="empty">Không có kết quả phù hợp bộ lọc.</div>';
  $('tcKetQua').querySelectorAll('.hs-link').forEach(a => a.onclick = e => { e.preventDefault(); lichSuHS(a.dataset.lop, a.dataset.ten); });
}

function lichSuHS(lop, hoTen) {
  const mon = TK.d.mon.filter(m => TK.rows.some(r => r.lop === lop && r.hoTen === hoTen && r.diem[m] !== null));
  const rs = TK.rows.filter(r => r.lop === lop && r.hoTen === hoTen).sort((a, b) => a.dot - b.dot);
  const spark = m => {
    const v = rs.map(r => r.diem[m]).filter(x => x !== null);
    if (v.length < 2) return '';
    const w = 160, h = 36, x = i => 4 + i * (w - 8) / (v.length - 1), y = s => h - 4 - s / 10 * (h - 8);
    return `<svg width="${w}" height="${h}" class="spark"><line x1="0" x2="${w}" y1="${y(5)}" y2="${y(5)}" class="mid"/>
      <polyline points="${v.map((s, i) => x(i) + ',' + y(s)).join(' ')}"/>${v.map((s, i) => `<circle cx="${x(i)}" cy="${y(s)}" r="3" class="${s < 5 ? 'lo' : ''}"/>`).join('')}</svg>`;
  };
  $('hopNoiDung').innerHTML = `<h3>${esc(hoTen)} <span class="muted">· Lớp ${esc(lop)}</span></h3>
    <div class="sparks">${mon.map(m => `<div><span>${esc(m)}</span>${spark(m)}</div>`).join('')}</div>
    <table class="tbl"><thead><tr><th>Tháng</th><th>Đợt</th>${mon.map(m => `<th>${esc(m)}</th>`).join('')}</tr></thead>
    <tbody>${rs.map(r => `<tr><td>${esc(r.thang)}</td><td>${esc(r.lan)}</td>${mon.map(m => tdDiem(r.diem[m])).join('')}</tr>`).join('')}</tbody></table>`;
  $('hopThoai').hidden = false;
}
$('dongHop').onclick = () => $('hopThoai').hidden = true;
$('hopThoai').onclick = e => { if (e.target.id === 'hopThoai') $('hopThoai').hidden = true; };

/* ---------- 2. Thống kê theo mức điểm ---------- */
function veThongKe() {
  const L = TK.loc, mon = L.tkMon || '__chung', dot = L.tkDot || '__cuoi', nhom = L.tkNhom || 'lop';
  let ds; // [{lop, khoi, diem}]
  if (dot === '__cuoi' || dot === '__dau') ds = anhThang(L.tkThang).map(h => ({ lop: h.lop, khoi: h.khoi, diem: dot === '__cuoi' ? h.cuoi : h.dau }));
  else ds = TK.rows.filter(r => r.thang === L.tkThang && r.lan === dot);
  if (L.tkKhoi) ds = ds.filter(x => x.khoi === L.tkKhoi);
  const nhomCua = x => nhom === 'lop' ? x.lop : x.khoi;
  const thuTu = nhom === 'lop' ? TK.d.lop.map(x => x.lop) : TK.khoi;
  const tinh = arr => {
    const v = arr.map(x => diemTheo(x.diem, mon)).filter(s => s !== null && s !== undefined);
    const yeu = arr.filter(x => yeuTheo(x.diem, mon)).length;
    const dem = MUC.map(m => v.filter(s => mucCua(s) === m).length);
    if (mon === '__chung') dem[0] = yeu; // "Chung": dưới 5 = HS có ít nhất 1 môn dưới 5
    const n = mon === '__chung' ? arr.filter(x => diemTheo(x.diem, mon) !== null).length : v.length;
    if (mon === '__chung') { // phân các HS còn lại theo điểm TB
      const conLai = arr.filter(x => !yeuTheo(x.diem, mon)).map(x => diemTheo(x.diem, mon)).filter(s => s !== null);
      dem[1] = conLai.filter(s => s < 7).length; dem[2] = conLai.filter(s => s >= 7 && s < 9).length; dem[3] = conLai.filter(s => s >= 9).length;
    }
    return { n, dem, dtb: tb(v) };
  };
  const nhomDL = thuTu.map(k => ({ ten: k, ...tinh(ds.filter(x => nhomCua(x) === k)) })).filter(x => x.n);
  const tong = { ten: L.tkKhoi || 'Toàn trường', ...tinh(ds) };
  const tenDot = { __cuoi: 'sau khảo sát lại (điểm mới nhất từng môn)', __dau: 'đầu tháng (đợt khảo sát đầu tiên)' }[dot] || dot;
  $('tkMoTa').textContent = `${L.tkThang} · ${tenDot} · ${mon === '__chung' ? 'chung mọi môn: "Dưới 5" là HS có ít nhất một môn dưới 5, các mức khác xếp theo điểm TB các môn' : mon}`;
  const cot = [nhom === 'lop' ? 'Lớp' : 'Khối', 'Số HS', ...MUC.flatMap(m => ['SL ' + m.ten, '% ' + m.ten]), 'ĐTB'];
  const dong = [...nhomDL, tong].map(x => [x.ten, x.n, ...x.dem.flatMap(c => [c, pct(c, x.n)]), x.dtb]);
  TK.xuat.tk = { ten: 'thong-ke', cot, dong };
  const hang = (x, cls = '') => `<tr class="${cls}"><td><b>${esc(x.ten)}</b></td><td class="num">${x.n}</td>
    ${x.dem.map((c, i) => `<td class="num ${i === 0 && c ? 'lo' : ''}">${c}<small>${f1(pct(c, x.n))}%</small></td>`).join('')}
    <td class="num"><b>${f2(x.dtb)}</b></td>
    <td class="stack-cell"><div class="stack">${x.dem.map((c, i) => `<i style="width:${pct(c, x.n) || 0}%;background:${MUC[i].mau}" title="${MUC[i].ten}: ${c}"></i>`).join('')}</div></td></tr>`;
  $('tkKetQua').innerHTML = nhomDL.length ? `<div class="legend-inline">${MUC.map(m => `<span><i style="background:${m.mau}"></i>${m.ten}</span>`).join('')}</div>
    <table class="tbl"><thead><tr><th>${cot[0]}</th><th>Số HS</th>${MUC.map(m => `<th>${m.ten}</th>`).join('')}<th>ĐTB</th><th class="stack-cell">Phân bố</th></tr></thead>
    <tbody>${nhomDL.map(x => hang(x)).join('')}${hang(tong, 'total')}</tbody></table>`
    : '<div class="empty">Chưa có dữ liệu cho lựa chọn này.</div>';
}

/* ---------- 3. Bản đồ đối chiếu chất lượng (lớp × tháng) ---------- */
function chiSoNhom(hs, L) {
  const mon = L.clMon || '__chung', td = L.clThoiDiem || 'cuoi';
  const ds = hs.map(h => td === 'cuoi' ? h.cuoi : h.dau).filter(d => diemTheo(d, mon) !== null && diemTheo(d, mon) !== undefined);
  if (!ds.length) return null;
  return (L.clChiSo || 'yeu') === 'yeu' ? pct(ds.filter(d => yeuTheo(d, mon)).length, ds.length) : tb(ds.map(d => diemTheo(d, mon)));
}
function mauO(v, chiSo) {
  if (v === null) return '#f8fafc';
  // tỷ lệ yếu: 0% xanh → 40%+ đỏ ; ĐTB: 4 đỏ → 8 xanh
  const t = chiSo === 'yeu' ? Math.min(v / 40, 1) : 1 - Math.min(Math.max((v - 4) / 4, 0), 1);
  const hue = 130 - 130 * t; // 130 xanh lá → 0 đỏ
  return `hsl(${hue} 70% ${92 - 22 * t}%)`;
}
function veBanDoCL() {
  const L = TK.loc, chiSo = L.clChiSo || 'yeu', thangs = TK.thangCoDL;
  const anh = Object.fromEntries(thangs.map(t => [t, anhThang(t)]));
  const fmtV = v => v === null ? '–' : chiSo === 'yeu' ? f1(v) + '%' : f2(v);
  const nhomHang = [];
  TK.khoi.forEach(k => {
    TK.d.lop.filter(x => x.khoi === k).forEach(x => nhomHang.push({ ten: x.lop, loc: h => h.lop === x.lop }));
    nhomHang.push({ ten: 'Cộng ' + k, loc: h => h.khoi === k, cls: 'sub' });
  });
  nhomHang.push({ ten: 'Toàn trường', loc: () => true, cls: 'total' });
  const bang = nhomHang.map(g => ({ ...g, v: thangs.map(t => chiSoNhom(anh[t].filter(g.loc), L)) }))
    .filter(g => g.v.some(v => v !== null));
  const tenThoiDiem = (L.clThoiDiem || 'cuoi') === 'cuoi' ? 'sau khảo sát lại' : 'đầu tháng';
  $('clMoTa').textContent = `${chiSo === 'yeu' ? 'Tỷ lệ HS dưới 5' : 'Điểm trung bình'} ${tenThoiDiem} · ${(L.clMon || '__chung') === '__chung' ? 'chung mọi môn' : L.clMon}. Cột "Thay đổi" so tháng gần nhất với tháng trước đó; ${chiSo === 'yeu' ? 'số âm (xanh) là tiến bộ' : 'số dương (xanh) là tiến bộ'}.`;
  $('clLegend').innerHTML = chiSo === 'yeu'
    ? `<span>Tốt</span><i style="background:linear-gradient(90deg,${mauO(0, 'yeu')},${mauO(20, 'yeu')},${mauO(40, 'yeu')})"></i><span>Cần quan tâm (≥40%)</span>`
    : `<span>Cần quan tâm (≤4)</span><i style="background:linear-gradient(90deg,${mauO(4, 'dtb')},${mauO(6, 'dtb')},${mauO(8, 'dtb')})"></i><span>Tốt (≥8)</span>`;
  const delta = g => {
    const v = g.v.filter(x => x !== null);
    if (v.length < 2) return null;
    return v[v.length - 1] - v[v.length - 2];
  };
  const tdDelta = d => {
    if (d === null) return '<td class="num muted">–</td>';
    const tot = chiSo === 'yeu' ? d < 0 : d > 0;
    return `<td class="num ${Math.abs(d) < 0.05 ? 'muted' : tot ? 'up' : 'down'}">${d > 0 ? '▲ +' : d < 0 ? '▼ ' : ''}${chiSo === 'yeu' ? f1(d) : f2(d)}</td>`;
  };
  TK.xuat.cl = { ten: 'ban-do-chat-luong', cot: ['Đơn vị', ...thangs, 'Thay đổi'], dong: bang.map(g => [g.ten, ...g.v, delta(g)]) };
  $('clKetQua').innerHTML = bang.length ? `<table class="tbl heat"><thead><tr><th>Lớp</th>${thangs.map(t => `<th>${esc(t)}</th>`).join('')}<th>Thay đổi</th></tr></thead>
    <tbody>${bang.map(g => `<tr class="${g.cls || ''}"><td><b>${esc(g.ten)}</b></td>
      ${g.v.map(v => `<td class="num heatcell" style="background:${mauO(v, chiSo)}">${fmtV(v)}</td>`).join('')}${tdDelta(delta(g))}</tr>`).join('')}
    </tbody></table>` : '<div class="empty">Chưa có dữ liệu.</div>';
}

/* ---------- 4. Hiệu quả khảo sát lại trong tháng ---------- */
function veHieuQua() {
  const L = TK.loc, thang = L.hqThang, mon = L.clMon || '__chung';
  const hs = anhThang(thang);
  const tinh = arr => {
    const yeuDau = arr.filter(h => yeuTheo(h.dau, mon));
    const daKS = yeuDau.filter(h => h.soDot > 1);
    const vuot = daKS.filter(h => !yeuTheo(h.cuoi, mon));
    return { yeuDau: yeuDau.length, daKS: daKS.length, vuot: vuot.length, con: yeuDau.length - vuot.length, soDot: Math.max(0, ...arr.map(h => h.soDot)) };
  };
  const hang = [];
  TK.khoi.forEach(k => {
    TK.d.lop.filter(x => x.khoi === k).forEach(x => { const a = hs.filter(h => h.lop === x.lop); if (a.length) hang.push({ ten: x.lop, ...tinh(a) }); });
    const a = hs.filter(h => h.khoi === k); if (a.length) hang.push({ ten: 'Cộng ' + k, cls: 'sub', ...tinh(a) });
  });
  if (hs.length) hang.push({ ten: 'Toàn trường', cls: 'total', ...tinh(hs) });
  $('hqMoTa').textContent = `${thang} · ${mon === '__chung' ? 'chung mọi môn' : mon}: so sánh HS dưới 5 ở đợt đầu tháng với kết quả mới nhất sau các lần khảo sát lại.`;
  TK.xuat.hq = { ten: 'hieu-qua-khao-sat-lai', cot: ['Đơn vị', 'Số đợt', 'HS dưới 5 đầu tháng', 'Đã khảo sát lại', 'Đã đạt từ 5', 'Còn dưới 5', '% đã đạt'],
    dong: hang.map(x => [x.ten, x.soDot, x.yeuDau, x.daKS, x.vuot, x.con, pct(x.vuot, x.yeuDau)]) };
  $('hqKetQua').innerHTML = hang.length ? `<table class="tbl"><thead><tr><th>Lớp</th><th>Số đợt</th><th>HS dưới 5 đầu tháng</th><th>Đã khảo sát lại</th><th>Đã đạt từ 5</th><th>Còn dưới 5</th><th class="stack-cell">Tỷ lệ đã đạt</th></tr></thead>
    <tbody>${hang.map(x => `<tr class="${x.cls || ''}"><td><b>${esc(x.ten)}</b></td><td class="num">${x.soDot}</td><td class="num">${x.yeuDau}</td>
      <td class="num">${x.daKS}</td><td class="num up">${x.vuot}</td><td class="num ${x.con ? 'lo' : ''}">${x.con}</td>
      <td class="stack-cell"><div class="stack"><i style="width:${pct(x.vuot, x.yeuDau) || 0}%;background:#16a34a"></i></div><small>${x.yeuDau ? f1(pct(x.vuot, x.yeuDau)) + '%' : '–'}</small></td></tr>`).join('')}
    </tbody></table>` : '<div class="empty">Chưa có dữ liệu tháng này.</div>';
}

/* ---------- Xuất CSV (mở được bằng Excel, giữ tiếng Việt) ---------- */
document.querySelectorAll('[data-export]').forEach(b => b.onclick = () => {
  const x = TK.xuat[b.dataset.export];
  if (!x || !x.dong.length) { bao('Chưa có dữ liệu để xuất.', 'err'); return; }
  const o = v => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'number') return String(Math.round(v * 100) / 100).replace('.', ',');
    return '"' + String(v).replace(/"/g, '""') + '"';
  };
  const csv = '﻿' + [x.cot, ...x.dong].map(r => r.map(o).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `${x.ten}-${TK.nam}.csv`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
});
