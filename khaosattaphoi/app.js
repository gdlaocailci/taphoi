/* ===== Lớp giao tiếp API ===== */
/* Phiên bản Code.gs mà bản web này cần. Mỗi lần sửa Code.gs phải tăng số này ở CẢ HAI nơi
 * (PHIEN_BAN trong Code.gs và ở đây) để web báo ngay khi máy chủ chưa được triển khai đồng bộ.
 * Máy chủ mới hơn số này thì không báo: Code.gs chỉ chạy nhanh hơn, không đổi cách gọi thì không cần tăng ở đây. */
const PHIEN_BAN_CAN = '2026-12-30.1';
const LOI_KET_NOI = 'Không kết nối được máy chủ Apps Script. Thường do Code.gs đang lỗi (dán trùng mã, thiếu tệp) '
  + 'hoặc chưa triển khai Phiên bản mới. Quản trị mở URL Web App trên trình duyệt để xem lỗi cụ thể.';
const api = {
  async get(action, params = {}) {
    const q = new URLSearchParams({ action, key: API_KEY, ...params });
    return goi(action, `${API_URL}?${q}`);
  },
  async post(action, body) {
    // text/plain để tránh preflight CORS với Apps Script
    return goi(action, API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, key: API_KEY, ...body })
    });
  }
};
/* Google từ chối khi quá nhiều người gọi cùng lúc: các hành động chỉ xem, và lưu thi đua (gửi lại vẫn ra đúng một phiếu),
 * được tự thử lại 2 lần, giãn cách ngẫu nhiên để các máy không cùng gọi lại một lúc. Hành động ghi khác không tự gửi lại. */
const THU_LAI = ['danhMuc', 'banDoKhaoSat', 'dsHocSinh', 'duLieuThongKe', 'layThiDua', 'luuThiDua'];
async function goi(action, url, opt) {
  let j;
  for (let con = THU_LAI.includes(action) ? 2 : 0; ; con--) {
    try { j = await (await fetch(url, opt)).json(); break; }
    catch (e) {
      if (!con) { baoMayChu(LOI_KET_NOI); throw new Error(LOI_KET_NOI); }
      await new Promise(r => setTimeout(r, 1000 + Math.random() * 3000));
    }
  }
  kiemPhienBan(j.v);
  if (!j.ok) throw new Error(j.error);
  return j.data;
}
/** Máy chủ chưa đồng bộ với web: hiện dải cảnh báo cố định ở đầu trang (một lần). */
function kiemPhienBan(v) {
  if (v && v.localeCompare(PHIEN_BAN_CAN, 'en', { numeric: true }) >= 0) { const o = document.getElementById('canhBaoMayChu'); if (o && o.dataset.loai === 'pb') o.remove(); return; }
  baoMayChu(`Máy chủ Apps Script đang chạy ${v ? 'phiên bản ' + v : 'bản cũ'}, bản web này cần phiên bản ${PHIEN_BAN_CAN}. `
    + 'Quản trị thay toàn bộ Code.gs bằng bản mới rồi Triển khai > Quản lý triển khai > Sửa > Phiên bản mới.', 'pb');
}
function baoMayChu(msg, loai = 'kn') {
  let o = document.getElementById('canhBaoMayChu');
  if (!o) { o = document.createElement('div'); o.id = 'canhBaoMayChu'; o.className = 'server-warn'; document.body.prepend(o); }
  o.dataset.loai = loai; o.textContent = '⚠ ' + msg;
}

/* ===== Tiện ích ===== */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = d => (d === null || d === undefined) ? '–' : Number(d).toFixed(1).replace('.0', '');
let toastTimer;
function bao(msg, loai = 'ok') {
  const t = $('thongBao');
  t.className = 'toast show ' + loai; t.textContent = msg;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.className = 'toast', 4500);
}
let dangTai = 0;
function tai(bat) { // Thanh tải mảnh ở đầu trang
  dangTai += bat ? 1 : -1;
  $('thanhTai').classList.toggle('on', dangTai > 0);
}
const fill = (sel, arr) => sel.innerHTML = arr.map(x => `<option>${esc(x)}</option>`).join('');

const TRANG_THAI = {
  CAN_KHAO_SAT: { ten: 'Cần khảo sát lại', mau: 'red' },
  CHUA_CO_DIEM: { ten: 'Chưa có điểm gốc', mau: 'blue' },
  HET_LUOT: { ten: 'Đã đủ 3 lần/tháng', mau: 'amber' },
  DAT: { ten: 'Không có HS dưới 5', mau: 'green' },
  CHUA_CO_DU_LIEU: { ten: 'Chưa có dữ liệu', mau: 'gray' }
};
const state = { dm: null, banDo: [], loc: 'TAT_CA', lop: null, dsCache: {} };
const KHOA_NHO = 'ksBanDoNho'; // bản đồ lần trước lưu trên máy để hiện ngay khi mở
const khoaDot = () => `${$('namHoc').value}|${$('thang').value}`;

/* ===== Khởi động ===== */
(async function init() {
  tai(true);
  // Gọi bản đồ SONG SONG với danh mục theo năm học/tháng lần trước (thường trùng), khỏi chờ nối tiếp 2 lượt
  let doan = null, nho = null;
  try {
    doan = JSON.parse(localStorage.getItem('ksDotMacDinh') || 'null');
    nho = JSON.parse(localStorage.getItem(KHOA_NHO) || 'null');
  } catch (e) { /* bỏ qua */ }
  const banDoTruoc = doan && api.get('banDoKhaoSat', { namHoc: doan.namHoc, thang: doan.thang, kemDanhSach: 1 }).catch(() => null);
  // Hiện ngay bản đồ lần trước (đã lưu trên máy) thay cho khung xám, rồi cập nhật khi máy chủ trả dữ liệu mới
  const daVe = !!(nho && doan && nho.namHoc === doan.namHoc && nho.thang === doan.thang && nho.dm && Array.isArray(nho.banDo));
  if (daVe) {
    state.dm = nho.dm;
    fill($('namHoc'), nho.dm.namHoc); fill($('thang'), nho.dm.thang);
    $('namHoc').value = nho.namHoc; $('thang').value = nho.thang;
    $('nguoiNhap').value = localStorage.getItem('nguoiNhap') || '';
    state.banDo = nho.banDo; veTongQuan(); veLuoi();
  } else khungChoBanDo();
  try {
    state.dm = await api.get('danhMuc');
    // Người dùng đã tự chọn năm học/tháng trong lúc chờ danh mục: nhớ để gán lại sau khi nạp lại danh sách chọn
    const giu = state.tayChon && { namHoc: $('namHoc').value, thang: $('thang').value };
    fill($('namHoc'), state.dm.namHoc);
    fill($('thang'), state.dm.thang);
    if (giu) {
      if (state.dm.namHoc.includes(giu.namHoc)) $('namHoc').value = giu.namHoc;
      if (state.dm.thang.includes(giu.thang)) $('thang').value = giu.thang;
    } else {
      // Mặc định chọn tháng hiện tại nếu có trong danh mục
      const m = 'Tháng ' + String(new Date().getMonth() + 1).padStart(2, '0');
      if (state.dm.thang.includes(m)) $('thang').value = m;
    }
    $('nguoiNhap').value = localStorage.getItem('nguoiNhap') || '';
    if (typeof khoiTaoDangNhap === 'function') khoiTaoDangNhap(state.dm.googleClientId);
    if (giu) return; // bản đồ đã tải theo lựa chọn của người dùng, không tải đè đợt mặc định
    const chon = { namHoc: $('namHoc').value, thang: $('thang').value };
    localStorage.setItem('ksDotMacDinh', JSON.stringify(chon));
    await taiBanDo(doan && doan.namHoc === chon.namHoc && doan.thang === chon.thang ? banDoTruoc : null, daVe);
  } catch (e) { bao(e.message, 'err'); }
  finally { tai(false); }
})();

$('btnTai').onclick = taiBanDo;
$('namHoc').onchange = $('thang').onchange = () => { state.tayChon = true; taiBanDo(); };
$('btnQuayLai').onclick = veBanDo;
$('btnLuu').onclick = luu;
window.addEventListener('popstate', () => { if (!$('nhap').hidden) veBanDo(true); });
// Phím Esc trên màn nhập điểm: quay lại bản đồ (không áp dụng khi đang gõ trong ô điểm hoặc đang mở hộp thoại)
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape' || $('nhap').hidden || !$('hopThoai').hidden) return;
  if (e.target.matches && e.target.matches('input,select,textarea')) { e.target.blur(); return; }
  veBanDo();
});

/* ===== Màn 1: Bản đồ ===== */
function khungChoBanDo() {
  $('tongQuan').innerHTML = Array(4).fill('<div class="stat skeleton"></div>').join('');
  $('luoiLop').innerHTML = Array(12).fill('<div class="card skeleton"></div>').join('');
}

/** sanCo: lượt gọi banDoKhaoSat đã chạy sẵn (lúc khởi động); rỗng hoặc lỗi thì gọi mới.
 *  giuCu: đang hiện bản đồ đã lưu trên máy thì giữ nguyên, không thay bằng khung xám. */
async function taiBanDo(sanCo, giuCu) {
  const btn = $('btnTai');
  btn.disabled = true; btn.classList.add('busy');
  if (giuCu !== true) khungChoBanDo();
  tai(true);
  try {
    // kemDanhSach=1: lấy luôn danh sách HS yếu của mọi lớp, bấm lớp là hiện ngay
    state.banDo = (sanCo instanceof Promise && await sanCo)
      || await api.get('banDoKhaoSat', { namHoc: $('namHoc').value, thang: $('thang').value, kemDanhSach: 1 });
    state.dsCache = {};
    veTongQuan(); veLuoi();
    nhoBanDo();
  } catch (e) {
    $('luoiLop').innerHTML = `<div class="empty">Không tải được dữ liệu: ${esc(e.message)}</div>`;
    bao(e.message, 'err');
  } finally { btn.disabled = false; btn.classList.remove('busy'); tai(false); }
}

/** Lưu bản đồ của năm học/tháng mặc định để lần mở sau hiện ngay (đầy bộ nhớ thì bỏ qua) */
function nhoBanDo() {
  try {
    const md = JSON.parse(localStorage.getItem('ksDotMacDinh') || 'null');
    if (!md || md.namHoc !== $('namHoc').value || md.thang !== $('thang').value) return;
    localStorage.setItem(KHOA_NHO, JSON.stringify({ namHoc: md.namHoc, thang: md.thang, dm: state.dm, banDo: state.banDo }));
  } catch (e) { try { localStorage.removeItem(KHOA_NHO); } catch (e2) { /* bỏ qua */ } }
}

function veTongQuan() {
  const ds = state.banDo;
  const can = ds.filter(l => l.trangThai === 'CAN_KHAO_SAT');
  const tongYeu = can.reduce((s, l) => s + l.soYeu, 0);
  const coDL = ds.filter(l => l.siSoDot);
  const tongHS = coDL.reduce((s, l) => s + l.siSoDot, 0);
  const tongYeuAll = coDL.reduce((s, l) => s + l.soYeu, 0);
  $('tongQuan').innerHTML = `
    <div class="stat red"><b>${can.length}</b><span>lớp cần khảo sát lại</span></div>
    <div class="stat"><b>${tongYeu}</b><span>học sinh cần khảo sát</span></div>
    <div class="stat"><b>${tongHS ? (tongYeuAll / tongHS * 100).toFixed(1) : 0}%</b><span>tỷ lệ dưới 5 (đợt trước)</span></div>
    <div class="stat green"><b>${ds.filter(l => l.trangThai === 'DAT').length}</b><span>lớp không có HS dưới 5</span></div>`;
  const dem = k => ds.filter(l => l.trangThai === k).length;
  $('boLoc').innerHTML = [['TAT_CA', 'Tất cả', ds.length, ''], ...Object.entries(TRANG_THAI).map(([k, v]) => [k, v.ten, dem(k), v.mau])]
    .map(([k, ten, n, mau]) => `<button class="chip ${mau} ${state.loc === k ? 'active' : ''}" data-k="${k}"><i></i>${ten}<em>${n}</em></button>`).join('');
  $('boLoc').querySelectorAll('.chip').forEach(c => c.onclick = () => { state.loc = c.dataset.k; veTongQuan(); veLuoi(); });
}

function veLuoi() {
  const ds = state.banDo.filter(l => state.loc === 'TAT_CA' || l.trangThai === state.loc);
  if (!ds.length) { $('luoiLop').innerHTML = '<div class="empty">Không có lớp nào ở trạng thái này.</div>'; return; }
  $('luoiLop').innerHTML = ds.map(l => {
    const tt = TRANG_THAI[l.trangThai];
    const coDL = !!l.dotTruoc;
    const daKS = coDL ? l.lanTrongThang.length : 0;
    const dots = [0, 1, 2].map(i => `<span class="dot ${i < daKS ? 'on' : ''}"></span>`).join('');
    const can = l.trangThai === 'CAN_KHAO_SAT', goc = l.trangThai === 'CHUA_CO_DIEM' && l.dotGoc, click = can || goc || daKS > 0;
    return `<${click ? 'button' : 'div'} class="card ${tt.mau}${click ? ' clickable' : ''}" data-lop="${esc(l.lop)}">
      <div class="card-top">
        <span class="lop">${esc(l.lop)}</span>
        ${l.uuTien ? `<span class="rank">Ưu tiên ${l.uuTien}</span>` : `<span class="badge ${tt.mau}">${tt.ten}</span>`}
      </div>
      ${goc ? `
      <div class="ratio"><b>${l.soChuaDiem}</b> học sinh chưa có điểm</div>
      <div class="meta"><span>Danh sách ${esc(l.dotGoc.thang)} · ${esc(l.dotGoc.lan)}</span></div>
      <div class="cta">Nhập điểm gốc <span>→</span></div>`
      : coDL ? `
      <div class="ratio"><b>${l.soYeu}</b>/${l.siSoDot} HS dưới 5 <span>${l.tyLeYeu}%</span></div>
      <div class="bar"><i style="width:${Math.min(l.tyLeYeu, 100)}%"></i></div>
      <div class="meta"><span>${esc(l.dotTruoc.thang)} · ${esc(l.dotTruoc.lan)}</span>
        <span class="dots" title="Số đợt đã khảo sát trong tháng">${dots}</span></div>
      ${l.soChuaDiem && l.dotGoc ? `<div class="meta chua-diem">${l.soChuaDiem} em chưa có điểm gốc: chọn ${esc(l.dotGoc.thang)} · ${esc(l.dotGoc.lan)} ở ô Lần khảo sát</div>` : ''}
      ${can ? `<div class="cta">Nhập ${esc(l.lanTiepTheo)} <span>→</span></div>`
        : click ? `<div class="cta">Xem / bổ sung ${esc(cacLan(l).slice(-1)[0])} <span>→</span></div>` : ''}`
      : '<div class="meta muted">Chưa có kết quả khảo sát</div>'}
      <span class="spin"></span>
    </${click ? 'button' : 'div'}>`;
  }).join('');
  document.querySelectorAll('.card.clickable').forEach(c => c.onclick = () => moLop(c.dataset.lop, c));
}

/* ===== Màn 2: Danh sách HS + nhập ===== */
/** Lần mới cần nhập của lớp (null nếu không cần khảo sát lại) */
const lanMoi = ban => ban.trangThai === 'CAN_KHAO_SAT' ? ban.lanTiepTheo : null;
/** Các lần chọn được: những lần đã khảo sát trong tháng (xem, bổ sung, sửa) + lần mới cần nhập */
function cacLan(ban) {
  const ds = state.dm && state.dm.lan || [];
  const da = [...(ban.lanTrongThang || [])].sort((a, b) => ds.indexOf(a) - ds.indexOf(b));
  const moi = lanMoi(ban);
  return moi && !da.includes(moi) ? [...da, moi] : da;
}

/** Em đã có ít nhất một điểm trước lần đang mở */
const coDiemHS = h => Object.values(h.diemTruoc || {}).some(v => v !== null && v !== undefined);
/** Màn nhập điểm gốc: cả lớp chưa có điểm nào trước lần đang mở */
const laGoc = d => !!(d && d.hocSinh && d.hocSinh.length && !d.hocSinh.some(coDiemHS));

/** Mọi lần chọn được trong hộp "Lần khảo sát": máy chủ gửi ban.dsDot = mọi lần đã lưu của MỌI tháng tới tháng đang xem
 *  + lần còn thiếu của từng tháng (nhập bù lần cũ). Máy chủ cũ chưa có dsDot: lấy các lần suy ra được như trước.
 *  Mỗi mục { thang, lan, daLuu }. */
function cacDot(ban) {
  const t = $('thang').value, dsT = state.dm.thang, dsL = state.dm.lan, m = new Map();
  const them = (thang, lan, daLuu = true) => {
    if (thang && lan && dsT.indexOf(thang) <= dsT.indexOf(t) && !m.has(thang + '|' + lan)) m.set(thang + '|' + lan, { thang, lan, daLuu });
  };
  (ban.dsDot || []).forEach(x => them(x.thang, x.lan, !!x.daLuu));
  if (ban.dotTruoc) them(ban.dotTruoc.thang, ban.dotTruoc.lan);
  if (ban.dotGoc) them(ban.dotGoc.thang, ban.dotGoc.lan);
  // Mọi đợt đã có dữ liệu của lớp (máy chủ từ bản 2026-12-18.12): mở lại được cả đợt đầu tiên (điểm gốc)
  (ban.cacDot || []).forEach(k => { const [thang, lan] = String(k).split('|'); them(thang, lan); });
  (ban.hocSinh || []).forEach(h => Object.values(h.nguon || {}).forEach(n => them(n.thang, n.lan)));
  cacLan(ban).forEach(l => them(t, l, (ban.lanTrongThang || []).includes(l)));
  return [...m.values()].sort((a, b) => dsT.indexOf(a.thang) - dsT.indexOf(b.thang) || dsL.indexOf(a.lan) - dsL.indexOf(b.lan));
}

/** lan: lần muốn mở; bỏ trống = lần mới cần nhập, không có thì lần gần nhất đã khảo sát.
 *  thang: tháng của lần đó (bỏ trống = tháng đang xem). */
async function moLop(lop, card, lan, thang) {
  if (card) card.classList.add('pressed');
  const ban = state.banDo.find(x => x.lop === lop);
  // Lớp chưa có điểm: mở đợt gốc (đợt ghi danh sách) để nhập điểm gốc
  if (!lan && ban.trangThai === 'CHUA_CO_DIEM' && ban.dotGoc) { lan = ban.dotGoc.lan; thang = ban.dotGoc.thang; }
  thang = thang || $('thang').value;
  const cungThang = thang === $('thang').value;
  lan = lan || lanMoi(ban) || cacLan(ban).slice(-1)[0];
  const laMoi = cungThang && lan === lanMoi(ban);
  const khoa = khoaDot() + lop + (laMoi ? '' : '|' + thang + '|' + lan);
  let d = laMoi && ban.hocSinh ? ban : state.dsCache[khoa];
  taiSanLan(ban, thang, lan);
  if (!d || d instanceof Promise) {
    // Lần đã khảo sát (hoặc máy chủ cũ chưa gửi kèm danh sách): hiện ngay khung chờ rồi tải
    // (đang tải sẵn ngầm thì chờ lượt đó, không gọi lại)
    hienManNhap(ban, null, lan, thang);
    tai(true);
    try {
      d = (d && await d) || await layLan(lop, lan, thang);
      state.dsCache[khoa] = d;
    } catch (e) { bao(e.message, 'err'); veBanDo(); return; }
    finally { tai(false); if (card) card.classList.remove('pressed'); }
  } else if (card) setTimeout(() => card.classList.remove('pressed'), 300);
  hienManNhap(ban, d, lan, thang);
}

/** Danh sách lớp tại một lần đã lưu (máy chủ đọc DaTa mỗi lượt nên mất vài giây). */
async function layLan(lop, lan, thang) {
  const d = await api.get('dsHocSinh', { namHoc: $('namHoc').value, thang, lop, lan });
  if (thang !== $('thang').value) d.thang = thang; // lần của tháng trước: lưu vào đúng tháng đó
  return d;
}
/** Tải sẵn ngầm tối đa 3 lần đã lưu gần nhất của lớp (trừ lần đang mở) để đổi hộp chọn Lần khảo sát hiện ngay.
 *  Lượt đang chờ được giữ trong dsCache dạng Promise; dsCache bị thay mới (sau khi lưu) thì kết quả cũ bị bỏ. */
function taiSanLan(ban, thang, lan) {
  const kho = state.dsCache;
  cacDot(ban).filter(x => x.daLuu && !(x.thang === thang && x.lan === lan)
    && !(x.thang === $('thang').value && x.lan === lanMoi(ban))).slice(-3).forEach(x => {
    const k = khoaDot() + ban.lop + '|' + x.thang + '|' + x.lan;
    if (kho[k]) return;
    kho[k] = layLan(ban.lop, x.lan, x.thang).then(d => (kho[k] = d), () => { delete kho[k]; return null; });
  });
}

function hienManNhap(ban, d, lan, thang) {
  state.lop = d;
  thang = thang || $('thang').value;
  const cungThang = thang === $('thang').value;
  const dot = cacDot(ban).find(x => x.thang === thang && x.lan === lan);
  const daCo = dot ? dot.daLuu : !cungThang || (ban.lanTrongThang || []).includes(lan);
  $('tieuDeNhap').textContent = `Lớp ${ban.lop} · ${thang} · ${lan}` + (d && laGoc(d) ? ' · Điểm gốc' : daCo ? ' (đã lưu)' : '');
  $('moTaNhap').textContent = d && laGoc(d)
    ? `Nhập điểm gốc (điểm kiểm tra đầu tiên) của ${d.hocSinh.length} học sinh. Chưa xong có thể lưu, lần sau mở lại nhập tiếp ô còn trống.`
    : daCo
    ? `"Lần trước" = điểm trước ${lan}. Ô đã điền là điểm đã lưu ở ${lan}: sửa hoặc nhập thêm môn, thêm em rồi bấm Lưu.`
    : `"Lần trước" = lần kiểm tra gần nhất của từng em (ghi dưới điểm) — ${(d && d.soYeu !== undefined ? d : ban).soYeu} học sinh có môn dưới 5`
      + (d && d.hocSinh.length > ban.soYeu ? ` · sĩ số ${d.hocSinh.length}` : '');
  // Hộp chọn lần: lần đã lưu mở lại bảng kết quả lần đó để xem/bổ sung/sửa; lần mới để nhập tiếp
  $('chonLan').innerHTML = `<label for="lanKS">🔁 Lần khảo sát</label><select id="lanKS">${cacDot(ban).map(x => {
    const moi = x.thang === $('thang').value ? 'nhập mới' : 'chưa nhập';
    return `<option value="${esc(x.thang + '|' + x.lan)}"${x.thang === thang && x.lan === lan ? ' selected' : ''}>${esc(x.thang)} · ${esc(x.lan)} (${x.daLuu ? 'đã lưu' : moi})</option>`;
  }).join('')}</select>`;
  $('lanKS').onchange = e => { const [t, l] = e.target.value.split('|'); moLop(ban.lop, null, l, t); };
  ganNgayNhap(daCo || !cungThang ? (d || {}) : ban);
  // Lần đã lưu có ngày: giữ nguyên ngày (quản trị sửa ở mục Ngày khảo sát)
  const giuNgay = daCo && !!(d && d.ngayKS && d.ngayKS.khaoSat);
  $('ngayKS').disabled = giuNgay;
  if (giuNgay) $('ngayKSNguon').textContent = 'ngày đã lưu của lần này';
  if ($('nhap').hidden) history.pushState({ nhap: 1 }, '');
  $('banDo').hidden = true; $('nhap').hidden = false; $('thanhLuu').hidden = !d;
  document.body.classList.add('entry');
  window.scrollTo(0, 0);
  if (!d) {
    $('tienDo').textContent = '';
    $('chonBar').innerHTML = '';
    $('bangHS').innerHTML = Array(6).fill('<div class="row skeleton"></div>').join('');
    return;
  }
  veBangNhap(d);
}

/** Vẽ bảng chọn đối tượng + nhập điểm của lớp d (dùng lại khi thêm học sinh mà không đổi ngày, không cuộn trang). */
function veBangNhap(d) {
  // Hiện các môn mà nhóm HS này có điểm lần trước (môn dưới 5: bắt buộc; môn đã đạt: tuỳ chọn, kiểm tra tính bền vững)
  // Hiện đủ các môn đang khảo sát, kể cả môn chưa có điểm (VD Tiếng Việt chưa nhập lần trước) để nhập bổ sung
  const coDiem = v => v !== null && v !== undefined;
  const mon = state.dm.monKS || state.dm.mon;
  const goc = laGoc(d); // cả lớp chưa có điểm trước: bỏ cột "Lần trước", chỉ nhập điểm
  // Thanh chọn đối tượng nằm trong khung đầu cố định (#dauNhap), không cuộn theo bảng
  $('chonBar').innerHTML = `<span class="chon-lbl">Đối tượng khảo sát lại:</span>
      <button class="btn ghost small" data-chon="yeu">Chỉ HS có môn dưới 5</button>
      <button class="btn ghost small" data-chon="tat">Chọn tất cả</button>
      <button class="btn ghost small" data-chon="bo">Bỏ chọn</button>
      <span id="chonTomTat" class="chon-tt"></span>`;
  $('bangHS').innerHTML = `<div id="ghiChuLan" class="ghi-chu-lan" hidden></div>
    <table class="entry-tbl${goc ? ' goc' : ''}">
    <colgroup><col class="c-stt"><col class="c-name">${mon.map(() => (goc ? '' : '<col class="c-prev">') + '<col class="c-in">').join('')}</colgroup>
    <thead>
      <tr><th rowspan="2">STT</th><th rowspan="2" class="left">Họ và tên <small>(tích chọn để ${goc ? 'nhập điểm' : 'khảo sát lại'})</small></th>${mon.map(m => `<th colspan="${goc ? 1 : 2}" class="grp">${esc(m)}</th>`).join('')}</tr>
      <tr>${mon.map(() => goc ? '<th class="subh">Điểm gốc</th>' : '<th class="subh">Lần trước</th><th class="subh">Lần này</th>').join('')}</tr>
    </thead>
    <tbody>${d.hocSinh.map((h, i) => `<tr data-i="${i}">
      <td class="stt">${i + 1}</td>
      <td class="name"><label class="chon-o"><input type="checkbox" class="chon-hs" aria-label="Chọn ${esc(h.hoTen)}">
        <span>${esc(h.hoTen)}</span>${h.moi ? ' <em class="tag-moi">mới thêm</em>' : h.monYeu && h.monYeu.length || goc ? ''
          : coDiemHS(h) ? ' <em class="tag-dat">đã đạt</em>' : ' <em class="tag-moi">chưa có điểm</em>'}</label></td>
      ${mon.map(m => {
        const v = h.diemTruoc[m], luu = h.diemLan && h.diemLan[m];
        // Điểm đã lưu ở lần đang mở (bổ sung/sửa): điền sẵn, giữ nguyên thì không ghi lại
        const dl = coDiem(luu) ? ` data-luu="${luu}" value="${luu}"` : '';
        // Học sinh mới thêm hoặc môn chưa có điểm lần trước: nhập bổ sung được (không bắt buộc)
        if (h.moi || !coDiem(v)) return (goc ? '' : `<td class="prev-td moi-td" data-mon="${esc(m)}"><span class="prev">–</span></td>`) + `
           <td class="in-td" data-mon="${esc(m)}"><input type="text" inputmode="decimal" autocomplete="off" data-i="${i}" data-mon="${esc(m)}"${dl}
             class="moi" placeholder="Điểm" aria-label="${esc(h.hoTen)} – ${esc(m)}"></td>`;
        const yeu = h.monYeu.includes(m);
        return `<td class="prev-td ${yeu ? '' : 'pass'}" data-mon="${esc(m)}"><span class="prev">${fmt(v)}</span>${nhanNguon(h.nguon && h.nguon[m])}</td>
           <td class="in-td"><input type="text" inputmode="decimal" autocomplete="off" data-i="${i}" data-mon="${esc(m)}" data-prev="${v}"${dl}
             class="${yeu ? 'req' : 'opt'}" placeholder="${yeu ? 'Điểm' : 'Tùy chọn'}" aria-label="${esc(h.hoTen)} – ${esc(m)}"></td>`;
      }).join('')}
    </tr>`).join('')}</tbody></table>
    <div class="them-hs"><span class="chon-lbl">Thêm học sinh chưa có trong danh sách:</span>
      <input id="themTen" autocomplete="off" maxlength="100" placeholder="Họ và tên học sinh" aria-label="Họ và tên học sinh cần thêm">
      <input id="themStt" type="number" min="1" step="1" inputmode="numeric" placeholder="STT" aria-label="Số thứ tự">
      <button class="btn ghost small" id="btnThemHS">➕ Thêm vào lớp</button></div>`;
  $('btnThemHS').onclick = themHocSinh;
  $('themTen').onkeydown = $('themStt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); themHocSinh(); } };
  const inputs = [...$('bangHS').querySelectorAll('input[data-mon]')];
  inputs.forEach((inp, k) => {
    if (inp.value) danhGiaO(inp);
    inp.oninput = () => { danhGiaO(inp); capNhatTienDo(); };
    inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); (inputs[k + 1] || $('btnLuu')).focus(); } };
  });
  $('bangHS').querySelectorAll('.chon-hs').forEach(cb => cb.onchange = () => {
    const h = d.hocSinh[+cb.closest('tr').dataset.i], c = boChon(d);
    cb.checked ? c.add(h.hoTen) : c.delete(h.hoTen);
    apDungChon();
  });
  $('chonBar').querySelectorAll('[data-chon]').forEach(b => b.onclick = () => chonNhanh(b.dataset.chon));
  apDungChon();
  if (typeof ganNutChamBai === 'function') ganNutChamBai(d);
  if (typeof ganNutNhapTep === 'function') ganNutNhapTep();
  if (typeof apDungQuyen === 'function') apDungQuyen();
}

/* ===== Thêm học sinh vào lớp =====
 * Em chưa có trong danh sách (mới chuyển đến, bị sót...): thêm tạm vào lớp đang nhập, chọn sẵn để khảo sát.
 * Vẽ lại bảng rồi gán lại điểm đã gõ và giữ nguyên danh sách đã chọn. Em chỉ được ghi vào DaTa khi bấm Lưu và có điểm. */
const chuanTen = s => String(s || '').normalize('NFC').trim().replace(/\s+/g, ' ');
function themHocSinh() {
  const d = state.lop; if (!d) return;
  if (typeof coQuyen === 'function' && !coQuyen()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền để thêm học sinh.', 'err'); return; }
  const ten = chuanTen($('themTen').value);
  if (!ten) { $('themTen').focus(); bao('Nhập họ và tên học sinh cần thêm.', 'warn'); return; }
  if (d.hocSinh.some(h => chuanTen(h.hoTen).toLowerCase() === ten.toLowerCase())) {
    $('themTen').focus(); bao(`Lớp ${d.lop} đã có học sinh "${ten}".`, 'warn'); return;
  }
  const sttNhap = Math.floor(Number($('themStt').value));
  const stt = sttNhap > 0 ? sttNhap : Math.max(0, ...d.hocSinh.map(h => Number(h.stt) || 0)) + 1;
  giuDiemDaGo(d, () => {
    d.hocSinh.push({ stt, hoTen: ten, diemTruoc: {}, nguon: {}, monYeu: [], moi: true });
    d.hocSinh.sort((a, b) => (Number(a.stt) || 0) - (Number(b.stt) || 0));
    boChon(d).add(ten);
    veBangNhap(d);
  });
  bao(`Đã thêm "${ten}" (STT ${stt}) vào lớp ${d.lop}. Nhập điểm rồi bấm Lưu để ghi vào dữ liệu.`);
  const o = $('bangHS').querySelector(`tr[data-i="${d.hocSinh.findIndex(h => h.hoTen === ten)}"] input[data-mon]`);
  if (o && !o.disabled) o.focus();
}

/* ===== Quyền với lần đã lưu (máy chủ kiểm tra lại khi lưu) =====
 * Quản trị và giáo viên được tích "Sửa lần đã qua" (tab Phân quyền): bổ sung và sửa mọi ô. Giáo viên: chỉ bổ sung ô còn trống, trong hạn (mặc định 7 ngày) sau ngày khảo sát. */
const laQT_ = () => typeof AUTH === 'object' && AUTH.vaiTro === 'admin' && AUTH.exp > Date.now();
const congNgay = (iso, n) => { const t = new Date(iso + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
function cheDoLan(d) {
  if (!d || !d.daCo) return 'moi';
  if (laQT_() || (typeof AUTH === 'object' && AUTH.suaLanCu && AUTH.exp > Date.now())) return 'sua';
  const ngay = d.ngayKS && d.ngayKS.khaoSat;
  return ngay && congNgay(ngay, d.hanBoSung || 7) >= homNay() ? 'bosung' : 'khoa';
}
/** Ô bị khoá theo quyền của lần đang mở (dùng cả ở apDungQuyen) */
function oBiKhoa(i) {
  const c = cheDoLan(state.lop), dauTien = i.classList.contains('moi') && i.dataset.luu === undefined; // ô điểm gốc: luôn nhập được
  return (c === 'khoa' && !dauTien) || (c === 'bosung' && i.dataset.luu !== undefined);
}
function ghiChuLan(d) {
  const o = $('ghiChuLan'); if (!o) return;
  const c = cheDoLan(d), lan = d.lanTiepTheo, han = d.hanBoSung || 7, ngay = d.ngayKS && d.ngayKS.khaoSat;
  const dmy = iso => iso.split('-').reverse().join('/');
  o.hidden = c === 'moi';
  o.className = 'ghi-chu-lan ' + (c === 'khoa' && laGoc(d) ? 'bosung' : c);
  o.innerHTML = c === 'khoa' && laGoc(d) ? '✏️ <b>Điểm gốc</b>: giáo viên nhập được mọi ô còn trống; ô đã lưu chỉ quản trị sửa được.'
    : c === 'sua' ? `🔓 <b>${laQT_() ? 'Quản trị' : 'Được cấp quyền sửa lần đã qua'}</b>: được bổ sung và sửa mọi điểm của ${esc(lan)}. Mọi thay đổi được ghi nhật ký (điểm cũ → mới).`
    : c === 'bosung' ? `✏️ <b>Giáo viên</b>: chỉ bổ sung ô còn trống của ${esc(lan)}, hạn đến hết ngày <b>${dmy(congNgay(ngay, han))}</b>. Ô đã có điểm bị khoá, cần quản trị sửa.`
    : `🔒 ${esc(lan)} ${ngay ? `đã quá hạn bổ sung (${han} ngày sau ngày khảo sát ${dmy(ngay)})` : 'chưa có ngày khảo sát'}. Chỉ <b>quản trị</b> bổ sung hoặc sửa được; giáo viên vẫn xem được kết quả`
      + (d.hocSinh.some(h => h.moi || mon_(h).some(m => !coDiemO(h, m))) ? ' và nhập <b>điểm gốc</b> (ô của em chưa từng có điểm môn đó).' : '.');
}

const mon_ = () => (state.dm && (state.dm.monKS || state.dm.mon)) || [];
const coDiemO = (h, m) => [h.diemTruoc && h.diemTruoc[m], h.diemLan && h.diemLan[m]].some(v => v !== null && v !== undefined);

/** Vẽ lại bảng (ve) mà giữ điểm đã gõ, khớp theo họ tên + môn. */
function giuDiemDaGo(d, ve) {
  const daGo = {};
  $('bangHS').querySelectorAll('input[data-mon]').forEach(i => {
    if (i.value !== '') daGo[d.hocSinh[+i.dataset.i].hoTen + '|' + i.dataset.mon] = i.value;
  });
  ve();
  $('bangHS').querySelectorAll('input[data-mon]').forEach(i => {
    const v = daGo[d.hocSinh[+i.dataset.i].hoTen + '|' + i.dataset.mon];
    if (v !== undefined) { i.value = v; danhGiaO(i); }
  });
  capNhatTienDo();
}

/** Nhãn lần kiểm tra gần nhất của một môn: "L3" (cùng tháng đang nhập) hoặc "T11·L1" (tháng trước). */
function nhanNguon(n) {
  if (!n || !n.lan) return '';
  const lan = /^Lần\s*(\d+)/i.test(n.lan) ? 'L' + n.lan.match(/\d+/)[0] : /giữa/i.test(n.lan) ? 'GK' : /cuối/i.test(n.lan) ? 'CK' : n.lan;
  const cungThang = n.thang === ((state.lop && state.lop.thang) || $('thang').value);
  const t = cungThang ? lan : 'T' + (String(n.thang).match(/\d+/) || [n.thang])[0] + '·' + lan;
  return `<small class="nguon${cungThang ? '' : ' cu'}" title="Kiểm tra gần nhất: ${esc(n.thang)} · ${esc(n.lan)}">${esc(t)}</small>`;
}

/* ===== Ngày khảo sát của lần đang nhập =====
 * Tự điền: ngày đã lưu (Lich_KS) → ngày dự kiến theo lịch tuần → hôm nay. Giáo viên sửa được trước khi lưu. */
const homNay = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function ganNgayNhap(ban) {
  const n = ban.ngayKS || {}, o = $('ngayKS');
  let v = n.khaoSat, nguon = 'đã lưu trước đó';
  if (!v && n.duKien && n.duKien <= homNay()) { v = n.duKien; nguon = 'theo lịch dự kiến'; }
  if (!v) { v = homNay(); nguon = n.duKien ? `hôm nay (lịch dự kiến ${n.duKien.split('-').reverse().join('/')} chưa đến)` : 'hôm nay'; }
  o.value = v; o.max = homNay(); o.dataset.goc = v;
  o.title = n.ma ? 'Mã lần khảo sát: ' + n.ma : '';
  o.oninput = () => kiemNgayNhap(nguon);
  kiemNgayNhap(nguon);
}
function kiemNgayNhap(nguon) {
  const o = $('ngayKS'), g = $('ngayKSNguon');
  const m = Number((((state.lop && state.lop.thang) || $('thang').value).match(/\d+/) || [])[0]);
  const lech = o.value && m && Number(o.value.slice(5, 7)) !== m;
  g.className = !o.value || o.value > homNay() || lech ? 'warn' : '';
  g.textContent = !o.value ? 'Chưa chọn ngày' : o.value > homNay() ? 'Không được sau hôm nay'
    : (o.value === o.dataset.goc ? nguon : 'đã chỉnh') + (lech ? ' · khác tháng đang nhập' : '');
}

/* ===== Chọn đối tượng khảo sát lại =====
 * Máy chủ gửi toàn bộ lớp; mặc định chọn các em có môn dưới 5. Lựa chọn được nhớ theo năm học|tháng|lớp. */
state.chon = {};
const khoaChon = d => khoaDot() + '|' + (d.thang || '') + '|' + d.lop + '|' + d.lanTiepTheo;
function boChon(d) {
  const k = khoaChon(d);
  // Mặc định: em có môn dưới 5 + em đã có điểm lưu ở lần đang mở (bổ sung/sửa)
  // và em chưa có điểm nào (cần nhập điểm gốc)
  if (!state.chon[k]) state.chon[k] = new Set(d.hocSinh.filter(h => !h.monYeu || h.monYeu.length
    || (h.diemLan && Object.keys(h.diemLan).length) || !coDiemHS(h)).map(h => h.hoTen));
  return state.chon[k];
}
const hsDaChon = d => { const c = boChon(d); return d.hocSinh.filter(h => c.has(h.hoTen)); };
/** Ô điểm của các em đang được chọn */
const oNhap = () => [...$('bangHS').querySelectorAll('tr:not(.bo) input[data-mon]')];
function apDungChon() {
  const d = state.lop; if (!d) return;
  const c = boChon(d);
  const coQ = typeof coQuyen !== 'function' || coQuyen();
  $('bangHS').querySelectorAll('tbody tr').forEach(tr => {
    const h = d.hocSinh[+tr.dataset.i], chon = c.has(h.hoTen);
    tr.classList.toggle('bo', !chon);
    tr.querySelector('.chon-hs').checked = chon;
    tr.querySelectorAll('input[data-mon]').forEach(i => i.disabled = !chon || !coQ || oBiKhoa(i));
  });
  ghiChuLan(d);
  const yeu = d.hocSinh.filter(h => h.monYeu && h.monYeu.length).length;
  $('chonTomTat').innerHTML = `Đã chọn <b>${c.size}</b>/${d.hocSinh.length} em (${yeu} em có môn dưới 5)`;
  capNhatTienDo();
}
function chonNhanh(kieu) {
  const d = state.lop, c = boChon(d);
  c.clear();
  d.hocSinh.forEach(h => { if (kieu === 'tat' || (kieu === 'yeu' && (h.moi || h.monYeu && h.monYeu.length))) c.add(h.hoTen); });
  apDungChon();
}

const docDiem = s => { const v = parseFloat(String(s).replace(',', '.')); return isNaN(v) ? null : v; };
function danhGiaO(inp) {
  const v = docDiem(inp.value);
  inp.classList.remove('up', 'down', 'invalid', 'same', 'daluu');
  inp.title = '';
  if (inp.value.trim() === '') return;
  if (v === null || v < 0 || v > 10) { inp.classList.add('invalid'); return; }
  inp.classList.add(v >= 5 ? 'up' : 'down');
  if (inp.dataset.luu !== undefined) { // ô đã lưu ở lần đang mở: so với điểm đã lưu
    if (Math.abs(Number(inp.dataset.luu) - v) < 1e-9) { inp.classList.add('daluu'); inp.title = 'Điểm đã lưu ở lần này'; }
  } else if (inp.dataset.prev !== undefined && Math.abs(Number(inp.dataset.prev) - v) < 1e-9) {
    inp.classList.add('same'); inp.title = 'Trùng điểm lần trước – sẽ không lưu';
  }
}
function capNhatTienDo() {
  const inputs = oNhap();
  const batBuoc = inputs.filter(x => x.classList.contains('req'));
  const tuyChon = inputs.filter(x => x.classList.contains('opt') && x.value.trim() !== '');
  const da = batBuoc.filter(x => x.value.trim() !== '').length;
  const dat = batBuoc.filter(x => x.classList.contains('up')).length;
  const duoi = batBuoc.filter(x => x.classList.contains('down')).length;
  const tutLai = tuyChon.filter(x => x.classList.contains('down')).length;
  const seLuu = inputs.filter(x => x.value.trim() !== '' && !x.classList.contains('same') && !x.classList.contains('daluu') && !x.classList.contains('invalid')).length;
  if (laGoc(state.lop)) { // màn điểm gốc: đếm ô đã có điểm
    const co = inputs.filter(x => x.value.trim() !== '').length;
    $('tienDo').innerHTML = `<b>${co}</b>/${inputs.length} ô điểm gốc đã nhập`;
    $('tomTatLuu').innerHTML = `Điểm gốc: <b>${co}/${inputs.length}</b> ô · <span class="ok">${inputs.filter(x => x.classList.contains('up')).length} từ 5 trở lên</span>`
      + ` · <span class="bad">${inputs.filter(x => x.classList.contains('down')).length} dưới 5</span> · Sẽ lưu: <b>${seLuu}</b> điểm`;
    return;
  }
  $('tienDo').innerHTML = `<b>${da}</b>/${batBuoc.length} môn dưới 5 đã nhập`;
  $('tomTatLuu').innerHTML = `Môn dưới 5: <b>${da}/${batBuoc.length}</b> · <span class="ok">${dat} đạt</span> · <span class="bad">${duoi} còn dưới 5</span>`
    + (tuyChon.length ? ` · Bền vững: <b>${tuyChon.length}</b> ô${tutLai ? ` (<span class="bad">${tutLai} tụt dưới 5</span>)` : ''}` : '')
    + ` · Sẽ lưu: <b>${seLuu}</b> điểm thay đổi`;
}

function veBanDo(tuPopstate) {
  $('nhap').hidden = true; $('thanhLuu').hidden = true; $('banDo').hidden = false;
  document.body.classList.remove('entry');
  if (!tuPopstate && history.state && history.state.nhap) history.back();
}

async function luu() {
  if (typeof coQuyen === 'function' && !coQuyen()) { apDungQuyen(); bao('Cần đăng nhập bằng tài khoản được cấp quyền để lưu điểm.', 'err'); return; }
  const d = state.lop;
  const inputs = oNhap();
  const sai = inputs.filter(x => x.classList.contains('invalid'));
  if (sai.length) { sai[0].focus(); bao('Có điểm không hợp lệ (phải từ 0 đến 10).', 'err'); return; }
  // Chỉ lấy ô có nhập VÀ khác điểm hiện tại; HS không có ô nào thay đổi thì bỏ qua
  const doi = x => x.value.trim() !== '' && !x.classList.contains('same') && !x.classList.contains('daluu');
  if (!boChon(d).size) { bao('Chưa chọn học sinh nào để khảo sát lại.', 'warn'); return; }
  const ngayKS = $('ngayKS').value;
  if (!ngayKS || ngayKS > homNay()) { $('ngayKS').focus(); bao('Chọn ngày khảo sát hợp lệ (không sau hôm nay).', 'err'); return; }
  const ketQua = d.hocSinh.map((h, i) => ({
    stt: h.stt, hoTen: h.hoTen, moi: h.moi ? 1 : undefined,
    diem: Object.fromEntries(inputs.filter(x => +x.dataset.i === i && doi(x)).map(x => [x.dataset.mon, String(docDiem(x.value))]))
  })).filter(h => Object.keys(h.diem).length);
  if (!ketQua.length) {
    bao(d.daCo ? 'Không có điểm nào mới hoặc đã sửa nên không lưu.' : 'Không có điểm nào thay đổi so với lần trước nên không lưu.', 'warn');
    return;
  }
  const soO = ketQua.reduce((s, h) => s + Object.keys(h.diem).length, 0);
  const khongDoi = inputs.filter(x => x.classList.contains('same')).length;
  const thieu = inputs.filter(x => x.classList.contains('req') && x.value.trim() === '').length;
  const boQua = boChon(d).size - ketQua.length;
  if (!confirm((d.daCo ? `Bổ sung/sửa ${d.lanTiepTheo} (đã lưu trước đó).\n` : '') + `Sẽ lưu ${ketQua.length} học sinh có thay đổi (${soO} điểm), ngày khảo sát ${ngayKS.split('-').reverse().join('/')}.`
    + (boQua ? `\nBỏ qua ${boQua} học sinh không nhập hoặc không đổi điểm.` : '')
    + (khongDoi ? `\n${khongDoi} ô trùng điểm cũ sẽ không ghi.` : '')
    + (thieu ? `\nCòn ${thieu} ô môn dưới 5 chưa nhập.` : '')
    + '\n\nĐồng ý lưu?')) return;
  localStorage.setItem('nguoiNhap', $('nguoiNhap').value);
  const btn = $('btnLuu');
  btn.disabled = true; btn.classList.add('busy'); btn.innerHTML = '<span class="spin"></span> Đang lưu…'; tai(true);
  try {
    const r = await api.post('luuKetQua', {
      namHoc: $('namHoc').value, thang: d.thang || $('thang').value, lan: d.lanTiepTheo,
      lop: d.lop, nguoiNhap: $('nguoiNhap').value, ketQua, ngayKS, kemBanDo: 1,
      idToken: typeof AUTH === 'object' ? AUTH.token : ''
    });
    if (r.khongDoi) { bao('Không có điểm nào thay đổi so với lần trước nên không lưu.', 'warn'); return; }
    bao(`✅ Đã lưu ${r.soDong} học sinh (${r.soO ?? soO} điểm thay đổi) lớp ${d.lop}, ngày khảo sát ${(r.ngayKS || ngayKS).split('-').reverse().join('/')}.`
      + (r.biChan ? ` Bỏ qua ${r.biChan} ô sửa điểm đã lưu (cần quản trị).` : ''));
    if (typeof NK === 'object') NK.khoa = '';
    veBanDo();
    // Máy chủ gửi kèm bản đồ mới thì vẽ luôn, khỏi gọi lại (máy chủ cũ chưa gửi thì tải như trước)
    // Lần của tháng khác: bản đồ gửi kèm là của tháng đó, không dùng cho tháng đang xem
    if (Array.isArray(r.banDo) && (!d.thang || d.thang === $('thang').value)) { state.banDo = r.banDo; state.dsCache = {}; veTongQuan(); veLuoi(); nhoBanDo(); } else taiBanDo();
  } catch (e) { bao(e.message, 'err'); if (typeof xuLyLoiQuyen === 'function') xuLyLoiQuyen(e.message); }
  finally {
    btn.disabled = false; btn.classList.remove('busy'); btn.innerHTML = '💾 Lưu kết quả'; tai(false);
    if (typeof apDungQuyen === 'function') apDungQuyen();
  }
}

/* Cố định khung đầu màn nhập (#dauNhap) dưới thanh trên cùng; đầu bảng điểm dính ngay dưới khung.
 * Đo chiều cao vào biến CSS --cao-top, --cao-dau, --cao-h1 (đổi khi xoay máy, xuống dòng chữ, vẽ lại bảng). */
(function () {
  const tren = document.querySelector('.topbar'), dau = $('dauNhap');
  if (!dau || !window.ResizeObserver) return;
  const goc = document.documentElement.style;
  const doCao = () => {
    goc.setProperty('--cao-top', (tren ? tren.offsetHeight : 0) + 'px');
    goc.setProperty('--cao-dau', dau.offsetHeight + 'px');
    const h1 = document.querySelector('#bangHS thead tr'); // hàng tên môn: hàng Lần trước/Lần này dính ngay dưới
    if (h1 && h1.offsetHeight) goc.setProperty('--cao-h1', h1.offsetHeight + 'px');
  };
  const ro = new ResizeObserver(doCao);
  if (tren) ro.observe(tren);
  ro.observe(dau);
  ro.observe($('bangHS'));
})();
