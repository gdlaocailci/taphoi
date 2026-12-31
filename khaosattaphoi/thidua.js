/* =====================================================================
 * THI ĐUA HẰNG NGÀY (máy chủ: ThiDua.gs, trang tính ThiDua)
 * - 4 tiêu chí, mỗi tiêu chí 0, 1, 2 sao (điền sẵn 1 sao), tối đa 8 sao một lần chấm. Nghỉ có phép không tính.
 * - Lần chấm đạt từ 6 sao được cắm một cờ. Chấm hằng ngày hoặc mỗi tuần một lần.
 * - Mức tuần = % sao của những lần chấm trong tuần; tháng = trung bình các tuần đã xong; năm = trung bình các tháng.
 * - Chọn một thứ: thanh, màu, hạng, cờ theo đúng ngày đó, so với lần chấm liền trước. Chọn Cả tuần: theo cả tuần. Bậc luôn xét theo tuần.
 * - Bậc: Mầm, Chồi, Hoa, Quả ngọt. Tuần đầu giảm giữ bậc, hai tuần liền giảm hạ một bậc, đạt lại mức cũ trả bậc ngay.
 * - Điểm khảo sát dưới 5 chỉ nhắc giáo viên hỗ trợ, không đổi sao và không hạ bậc.
 * - Tiến bộ, giữ vững, cần cố gắng: luôn so em với chính em ở kỳ trước.
 * - Màn hình giáo viên tô màu thanh của 5 em dẫn đầu lớp theo hạng; màn chiếu và phiếu gửi phụ huynh không hiện hạng.
 * - Chỉ email được giao lớp (tab Phân quyền) chấm được lớp đó; quản trị xem mọi lớp.
 * Phiếu một lần chấm: { họ tên: '2112' (sao từng tiêu chí) hoặc 'N' (nghỉ có phép) }. Em không có trong phiếu: chưa chấm.
 * ===================================================================== */
const TD = { hs: [], tuan: [], ks: {}, homNay: '', nam: '', lop: '', ai: null, luot: 0, kho: {}, xem: 'tuan', vt: { tuan: 0, thang: 0 }, ngay: 0, loc: '', chieu: false,
  dsLop: [], cham: [], doi: 0, goc: '', dangLuu: false, quyen: null, sua: '' };
const TD_THU = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6'];
const TD_TC = [['Nề nếp', 'Nề nếp'], ['Học tập', 'Học tập trên lớp'], ['Tự học', 'Tự học và chuẩn bị bài'], ['Hợp tác', 'Hợp tác, giúp bạn']];
const TD_CO = 6; // số sao để được cắm cờ
const TD_DAU = 5; // số em dẫn đầu được tô màu hạng (màu ở style.css: .td-lop.hang .h1 ... .h5)
const TD_BAC = [[0, '🌱', 'Mầm'], [40, '🌿', 'Chồi'], [60, '🌸', 'Hoa'], [80, '🍎', 'Quả ngọt']];
const TD_LOAI = [['len', 'green', '▲', 'Tiến bộ'], ['giu', '', '＝', 'Giữ vững'], ['xuong', 'amber', '▼', 'Cần cố gắng']];
const tdTB = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const tdNgay = (t, i) => congNgay(t.dau, i);
const tdDM = iso => iso.slice(8) + '/' + iso.slice(5, 7);
const tdDau = n => (n > 0 ? '+' : '') + n;
const tdAi = () => AUTH.bat ? AUTH.email + '|' + AUTH.vaiTro : 'mo';
const tdDuoc = () => AUTH.bat && !!AUTH.email && AUTH.exp - Date.now() > 30000;

/* ---------- Tính mức ---------- */
const tdPhieu = t => (t.kieu === 'tuan' ? [t.t] : t.d).filter(Boolean);
const tdSao = (p, h) => !p[h] || p[h] === 'N' ? null : [...p[h]].reduce((a, b) => a + +b, 0);
const tdSaoKy = (ds, h) => ds.flatMap(tdPhieu).map(p => tdSao(p, h)).filter(v => v !== null);
const tdMucTuan = (t, h) => { const v = tdTB(tdSaoKy([t], h)); return v === null ? null : Math.round(v / 8 * 100); };
const tdBacCua = m => TD_BAC.reduce((b, x, i) => m >= x[0] ? i : b, 0);
const tdXong = t => tdNgay(t, 4) < TD.homNay || (t.kieu === 'tuan' ? !!t.t : !!t.d[4]);
const tdThang = () => [...new Set(TD.tuan.map(t => t.thang))];
const tdTuanCua = th => TD.tuan.filter(t => t.thang === th && tdPhieu(t).length);
function tdMucThang(th, h) {
  const ds = tdTuanCua(th), xong = ds.filter(tdXong);
  const v = tdTB((xong.length ? xong : ds).map(t => tdMucTuan(t, h)).filter(x => x !== null));
  return v === null ? null : Math.round(v);
}
/** Giá trị gần nhất trước vị trí i (bỏ qua tuần nghỉ, tháng nghỉ không chấm). */
const tdTruoc = (ds, i, muc) => { for (let j = i - 1; j >= 0; j--) { const v = muc(ds[j]); if (v !== null) return v; } return null; };
/** Bậc sau tuần thứ i; tuần chưa xong không làm giảm bậc. canh: 0 không, 1 mới giảm, 2 giảm hai tuần liền. */
function tdBacTuan(i, h) {
  let bac = null, canh = 0, p1 = null, p2 = null;
  for (const t of TD.tuan.slice(0, i + 1)) {
    const m = tdMucTuan(t, h); if (m === null) continue;
    const goc = tdBacCua(m);
    if (!tdXong(t)) { if (bac === null || goc > bac) bac = goc; continue; }
    canh = p1 === null ? 0 : p2 !== null && m < p1 && p1 < p2 && p2 - m >= 10 ? 2 : p1 - m >= 10 ? 1 : 0;
    if (bac === null || goc >= bac) bac = goc; else if (canh === 2) bac--;
    p2 = p1; p1 = m;
  }
  return { bac, canh };
}
/** Đang xem đúng một ngày (chấm hằng ngày, đã chọn thứ); TD.ngay = -1 là xem cả tuần. */
const tdLaNgay = () => TD.xem === 'tuan' && TD.ngay >= 0 && TD.tuan[TD.vt.tuan].kieu === 'ngay';
/** Mức từng lần chấm của em h đến hết ngày đang chọn: [[nhãn, mức]]; ngày nghỉ, ngày chưa chấm bỏ qua. truocDo: bỏ cả ngày đang chọn. */
function tdCacLan(h, truocDo) {
  const kq = [], i = TD.vt.tuan;
  TD.tuan.slice(0, i + 1).forEach((t, j) => (t.kieu === 'tuan' ? [t.t] : t.d).forEach((p, n) => {
    const v = p && !(j === i && (truocDo ? n >= TD.ngay : n > TD.ngay)) ? tdSao(p, h) : null;
    if (v !== null) kq.push([tdDM(t.kieu === 'tuan' ? t.dau : tdNgay(t, n)), Math.round(v / 8 * 100)]);
  }));
  return kq;
}
/** Mức, mức kỳ trước, số sao, số cờ, bậc của em h ở kỳ đang xem. */
function tdKy(h) {
  let muc, truoc, ds, nguong = 5, bac, canh = 0;
  const th = tdThang();
  if (TD.xem === 'tuan') {
    const i = TD.vt.tuan;
    nguong = 10;
    if (tdLaNgay()) {
      const p = TD.tuan[i].d[TD.ngay], v = p ? tdSao(p, h) : null;
      ds = [{ kieu: 'tuan', t: p }]; muc = v === null ? null : Math.round(v / 8 * 100); truoc = tdCacLan(h, true).at(-1)?.[1] ?? null;
    } else { ds = [TD.tuan[i]]; muc = tdMucTuan(ds[0], h); truoc = tdTruoc(TD.tuan, i, t => tdMucTuan(t, h)); }
    ({ bac, canh } = tdBacTuan(i, h));
  } else if (TD.xem === 'thang') {
    const i = TD.vt.thang;
    ds = tdTuanCua(th[i]); muc = tdMucThang(th[i], h); truoc = tdTruoc(th, i, x => tdMucThang(x, h));
  } else {
    const m = th.map(x => tdMucThang(x, h)).filter(x => x !== null);
    ds = TD.tuan; muc = m.length ? Math.round(tdTB(m)) : null; truoc = m.length > 1 ? m[0] : null;
  }
  if (TD.xem !== 'tuan') bac = muc === null ? null : tdBacCua(muc);
  const sao = tdSaoKy(ds, h), doi = muc === null || truoc === null ? null : muc - truoc;
  return { muc, truoc, doi, bac, canh, sao: sao.reduce((a, b) => a + b, 0), co: sao.filter(v => v >= TD_CO).length,
    loai: muc === null ? '' : doi === null ? 'giu' : doi >= nguong ? 'len' : doi <= -nguong ? 'xuong' : 'giu' };
}
/** Các môn dưới 5 ở tháng khảo sát gần nhất tính đến kỳ đang xem, ví dụ "Toán 4". */
function tdYeu(h) {
  const den = TD.xem === 'tuan' ? TD.tuan[TD.vt.tuan].thang : TD.xem === 'thang' ? tdThang()[TD.vt.thang] : '';
  const ds = state.dm.thang, i = den ? ds.indexOf(den) : ds.length - 1;
  const t = ds.slice(0, i + 1).reverse().find(x => TD.ks[x]);
  return t ? TD.ks[t][h] || '' : '';
}

/** Hạng trong lớp theo mức của kỳ đang xem: Map họ tên → 1..5. Bằng mức thì cùng hạng (hai em hạng 3 thì em kế tiếp hạng 5);
 * nhóm bằng mức không nằm trọn trong 5 em dẫn đầu thì cả nhóm không có hạng. */
function tdHang(ky) {
  const co = ky.filter(k => k.muc !== null), kq = new Map();
  co.forEach(k => {
    const hang = 1 + co.filter(x => x.muc > k.muc).length, bang = co.filter(x => x.muc === k.muc).length;
    if (hang + bang - 1 <= TD_DAU) kq.set(k.h, hang);
  });
  return kq;
}

/* ---------- Tải dữ liệu ---------- */
/** Các tuần học từ thứ Hai đầu tiên tính từ 05/9 đến tuần này (hoặc hết tháng 5), ghép với phiếu đã lưu. */
function tdLapTuan(nam, homNay, luu) {
  const y = +String(nam).slice(0, 4), cuoi = `${y + 1}-05-31`, theo = Object.fromEntries(luu.map(x => [x.dau, x]));
  let dau = `${y}-09-05`; while (new Date(dau + 'T00:00:00Z').getUTCDay() !== 1) dau = congNgay(dau, 1);
  const kq = []; let kieu = 'ngay';
  for (; dau <= homNay && dau <= cuoi; dau = congNgay(dau, 7)) {
    const l = theo[dau]; if (l) kieu = l.kieu; // tuần chưa chấm theo kiểu của tuần gần nhất đã chấm
    kq.push({ dau, ten: 'Tuần ' + tdDM(dau), thang: 'Tháng ' + congNgay(dau, 3).slice(5, 7), kieu, d: l ? l.d : [null, null, null, null, null], t: l ? l.t : null });
  }
  return kq;
}
async function moThiDua(lamMoi) {
  if (!state.dm) return; // danh mục chưa về: bộ theo dõi cuối tệp sẽ gọi lại
  const nam = $('namHoc').value, ai = tdAi();
  if (!tdDuoc()) {
    TD.ai = ai; TD.kho = {}; TD.hs = []; TD.tuan = []; TD.doi = 0; TD.luot++;
    $('tkFilters').innerHTML = '';
    $('tdKetQua').innerHTML = `<div class="empty">🔒 Đăng nhập Google bằng email được giao lớp để chấm và xem thi đua.
      ${AUTH.clientId ? `<p><button class="btn primary" id="tdDN">Đăng nhập</button></p>` : ''}</div>`;
    if ($('tdDN')) $('tdDN').onclick = moDangNhap;
    return;
  }
  if (TD.doi && TD.ai === ai && (lamMoi || TD.nam !== nam)) { $('namHoc').value = TD.nam; tdNhacLuu(); return; }
  if (TD.ai !== ai) { TD.kho = {}; TD.doi = 0; TD.dsLop = []; TD.cham = []; }
  TD.ai = ai; TD.nam = nam;
  if (!TD.lop) try { TD.lop = localStorage.getItem('tdLop') || ''; } catch (e) { /* bỏ qua */ }
  let khoa = nam + '|' + TD.lop; const luot = ++TD.luot;
  if (lamMoi) delete TD.kho[khoa];
  let k = TD.kho[khoa];
  if (!k) {
    TD.hs = []; TD.tuan = []; tdVe();
    $('tdKetQua').innerHTML = '<div class="row skeleton"></div>'.repeat(8);
    tai(true);
    try {
      const d = await api.post('layThiDua', { idToken: AUTH.token, namHoc: nam, lop: TD.lop });
      k = { hs: d.hs, ks: d.ks, homNay: d.homNay, tuan: tdLapTuan(nam, d.homNay, d.tuan) };
      if (luot !== TD.luot) return; // đã đổi lớp, năm học hoặc tài khoản trong lúc chờ
      if (!d.dsLop) throw new Error('máy chủ chưa có bản ThiDua.gs mới. Quản trị dán ThiDua.gs rồi triển khai Phiên bản mới');
      TD.lop = d.lop; TD.dsLop = d.dsLop; TD.cham = d.cham; khoa = nam + '|' + d.lop; // máy chủ chọn lớp nếu lớp cũ không được giao
      TD.kho[khoa] = k;
    } catch (e) {
      if (luot === TD.luot) { $('tdKetQua').innerHTML = `<div class="empty">Không tải được thi đua: ${esc(e.message)}</div>`; xuLyLoiQuyen(e.message); }
      return;
    } finally { tai(false); }
  }
  if (TD.tuan !== k.tuan) { Object.assign(TD, k); TD.vt = { tuan: TD.tuan.length - 1, thang: tdThang().length - 1 }; TD.loc = ''; TD.doi = 0; tdChonNgay(); }
  if (TK.tab === 'tabThiDua') tdVe();
}

/* ---------- Vẽ ---------- */
const tdNut = (nhom, ds, chon) => `<div class="td-doan" role="group">${ds.map(([v, t]) => `<button type="button" data-${nhom}="${v}" aria-pressed="${v === chon}">${t}</button>`).join('')}</div>`;
const tdKyTruoc = () => TD.xem === 'nam' ? 'tháng đầu năm học' : TD.xem === 'thang' ? 'tháng trước' : tdLaNgay() ? 'lần chấm trước' : 'tuần trước';
const tdTenKy = () => { const t = TD.tuan[TD.vt.tuan]; return TD.xem === 'nam' ? 'Năm học ' + TD.nam : TD.xem === 'thang' ? tdThang()[TD.vt.thang] : `${tdDM(t.dau)} – ${tdDM(tdNgay(t, 4))}`; };
const tdTenNgay = () => TD_THU[TD.ngay] + ', ' + tdDM(tdNgay(TD.tuan[TD.vt.tuan], TD.ngay));
const tdPhieuNay = () => { const t = TD.tuan[TD.vt.tuan]; return t.kieu === 'tuan' ? t.t : t.d[TD.ngay] || null; };
function tdVe() {
  const co = TD.tuan.length > 0 && TD.hs.length > 0, o = TD.xem, cuoi = (o === 'thang' ? tdThang() : TD.tuan).length - 1;
  $('tkFilters').innerHTML = !TD.dsLop.length ? '' : `<label class="field"><span>Lớp</span><select id="tdLop">${bktOpt(TD.dsLop, TD.lop)}</select></label>`
    + (!co ? '' : tdNut('xem', [['tuan', 'Tuần'], ['thang', 'Tháng'], ['nam', 'Năm học']], o)
    + (o === 'nam' ? '' : `<div class="td-lui"><button type="button" data-lui="-1" aria-label="Kỳ trước"${TD.vt[o] ? '' : ' disabled'}>◀</button><span>${esc(tdTenKy())}</span><button type="button" data-lui="1" aria-label="Kỳ sau"${TD.vt[o] < cuoi ? '' : ' disabled'}>▶</button></div>`)
    + `<label class="td-chieu"><input type="checkbox" id="tdChieu"${TD.chieu ? ' checked' : ''}> Chiếu cho học sinh xem</label>`);
  if (!co) {
    $('tdKetQua').innerHTML = `<div class="empty">${TD.hs.length ? 'Năm học này chưa bắt đầu, chưa có tuần nào để chấm.' : 'Lớp chưa có danh sách học sinh trong năm học này. Thêm ở tab Danh sách lớp.'}</div>`;
    return;
  }
  const t = TD.tuan[TD.vt.tuan], duocCham = TD.cham.includes(TD.lop), suaKieu = o === 'tuan' && !TD.chieu && duocCham, cham = suaKieu && (t.kieu === 'tuan' || TD.ngay >= 0), phieu = tdPhieuNay();
  const ky = TD.hs.map((h, i) => ({ h, stt: i + 1, ...tdKy(h) })), hien = ky.filter(k => !TD.loc || k.loai === TD.loc), hang = TD.chieu ? new Map() : tdHang(ky);
  const cu = $('tdKetQua').querySelector('.td-lop'), cuon = cu ? cu.scrollTop : 0;
  $('tdKetQua').innerHTML = `<div class="td-cham">
    ${suaKieu ? tdNut('kieu', [['ngay', 'Hằng ngày'], ['tuan', 'Mỗi tuần 1 lần']], t.kieu) : ''}
    ${o === 'tuan' && t.kieu === 'ngay' ? `<div class="td-ngay" role="group" aria-label="Chọn ngày xem và chấm">${TD_THU.map((x, i) => `<button type="button" data-ngay="${i}" aria-label="${x}, ${tdDM(tdNgay(t, i))}${t.d[i] ? ', đã chấm' : ''}" title="${x}, ${tdDM(tdNgay(t, i))}" aria-pressed="${i === TD.ngay}"${tdNgay(t, i) > TD.homNay ? ' disabled' : ''}>T${i + 2}${t.d[i] ? ' ✓' : ''}</button>`).join('')}<button type="button" data-ngay="-1" aria-pressed="${TD.ngay < 0}" title="Kết quả gộp các ngày đã chấm trong tuần">Cả tuần</button></div>` : ''}
    ${!duocCham && !TD.chieu ? '<span class="chip" title="Lớp này chưa giao cho tài khoản của bạn. Quản trị giao lớp ở tab Phân quyền.">👁 Chỉ xem</span>' : ''}
    ${TD.chieu ? `<span class="chip">⭐ Cả lớp có <b>${ky.reduce((s, k) => s + k.sao, 0).toLocaleString('vi-VN')}</b> sao</span><span class="chip green"><i></i>▲ <b>${ky.filter(k => k.loai === 'len').length}</b> bạn tiến bộ hơn ${tdKyTruoc()}</span>`
      : TD_LOAI.map(([l, m, k, ten]) => `<button type="button" class="chip ${m}${TD.loc === l ? ' active' : ''}" data-loc="${l}" aria-pressed="${TD.loc === l}"><span>${k}</span> ${ten} <b>${ky.filter(x => x.loai === l).length}</b></button>`).join('')}
    ${cham ? '' : `<span class="td-chugiai"><i></i>${tdKyTruoc()}</span>`}
    ${TD.chieu ? '' : `<div class="td-viec"><button type="button" class="btn ghost" id="tdCach" title="Cách tính sao, cờ và bậc" aria-label="Cách tính">?</button>${TD.doi ? '<button type="button" class="btn ghost" id="tdHuy">Bỏ sửa</button>'
      : `<button type="button" class="btn ghost" id="tdIn" title="In phiếu gửi phụ huynh theo kỳ đang xem (${esc(tdLaNgay() ? tdTenNgay() : tdTenKy())}), mỗi em một phiếu">🖨 In phiếu</button>`}${cham ? `<button type="button" class="btn primary" id="tdLuu"${!TD.dangLuu && (TD.doi || !phieu) ? '' : ' disabled'}>${TD.dangLuu ? '<span class="spin"></span> Đang lưu' : TD.doi || !phieu ? '💾 Lưu ' + (t.kieu === 'tuan' ? 'cả tuần' : 'T' + (TD.ngay + 2) + ', ' + tdDM(tdNgay(t, TD.ngay))) : '✓ Đã lưu'}</button>` : ''}</div>`}
  </div>
  <div class="td-lop${cham ? ' cham' : ' xem'}${TD.chieu ? '' : ' hang'}" tabindex="-1">${cham ? `<div class="td-hs td-dau"><span></span><span>Học sinh</span><div class="td-nut">${TD_TC.map(x => `<span title="${x[1]}">${x[0]}</span>`).join('')}<span title="Nghỉ có phép, không tính sao">Nghỉ</span></div><span class="td-tieude">Thanh tiến độ ${tdLaNgay() ? 'T' + (TD.ngay + 2) : 'tuần'}${phieu ? '' : ' (chưa chấm)'} <span class="td-chugiai"><i></i>${tdLaNgay() ? 'lần trước' : 'tuần trước'}</span><b>Hạng</b></span><span>Cờ</span><span>Thay đổi</span></div>` : ''}${hien.map(k => tdDong(k, cham, phieu, hang.get(k.h))).join('') || '<p class="muted">Không có em nào trong nhóm này.</p>'}</div>`;
  $('tdKetQua').querySelector('.td-lop').scrollTop = cuon;
}
const tdTenBac = b => b === null ? 'Chưa chấm' : TD_BAC[b][1] + ' ' + TD_BAC[b][2];
function tdDong(k, cham, phieu, hang) {
  const v = phieu?.[k.h] || '1111', nghi = v === 'N', kin = TD.chieu && k.doi < 0, yeu = TD.chieu ? '' : tdYeu(k.h);
  const nhan = kin || k.doi === null ? '' : TD_LOAI.find(x => x[0] === k.loai)[2] + ' ' + tdDau(k.doi);
  const nhac = TD.chieu ? [] : [k.canh === 2 ? 'Giảm 2 tuần liền' : k.canh === 1 ? 'Mới giảm, giữ bậc' : '', yeu && 'Cần hỗ trợ ' + yeu].filter(Boolean);
  const thu = TD.xem === 'thang' && k.muc !== null && (k.bac === 3 || k.loai === 'len');
  return `<div class="td-hs ${kin ? 'giu' : k.loai}${hang ? ' h' + hang : ''}"><span class="stt">${k.stt}</span>
    <button type="button" class="td-ten" data-hs="${esc(k.h)}"${TD.chieu ? ' tabindex="-1"' : ''}>${esc(k.h)}<small>${tdTenBac(k.bac)}${thu ? ' <b class="len">· 💌 Thư khen</b>' : ''}${nhac.map(x => ` <b>· ${esc(x)}</b>`).join('')}</small></button>
    ${cham ? `<div class="td-nut" data-em="${esc(k.h)}">${TD_TC.map((x, i) => `<button type="button" class="s${nghi ? '' : v[i]}" data-tc="${i}"${nghi ? ' disabled' : ''} title="${x[1]}" aria-label="${x[1]}: ${nghi ? 'nghỉ' : v[i] + ' sao'}">${nghi ? '–' : ['☆', '★', '★★'][v[i]]}</button>`).join('')}<button type="button" class="nghi" data-tc="N" aria-pressed="${nghi}" title="Nghỉ có phép, không tính sao">Nghỉ</button></div>` : ''}
    <div class="td-duong" title="${k.muc === null ? 'Chưa chấm' : 'Mức ' + k.muc + '%'}${kin || k.truoc === null ? '' : ', ' + tdKyTruoc() + ' ' + k.truoc + '%'}"><i style="width:${k.muc ?? 0}%"></i>${k.truoc === null || kin ? '' : `<u style="left:${k.truoc}%"></u>`}${hang ? `<em title="Hạng ${hang} của lớp" aria-label="Hạng ${hang}">${hang}</em>` : ''}</div>
    <span class="td-dem">🚩 ${k.co}</span><span class="td-doi">${nhan}</span></div>`;
}

/* ---------- Biểu đồ riêng của một em, cách tính, phiếu in ---------- */
const tdChuoi = h => tdLaNgay() ? tdCacLan(h).slice(-10) : (TD.xem === 'tuan' ? TD.tuan.slice(0, TD.vt.tuan + 1).map(t => [tdDM(t.dau), tdMucTuan(t, h)])
  : tdThang().slice(0, TD.xem === 'nam' ? 99 : TD.vt.thang + 1).map(x => [x, tdMucThang(x, h)])).filter(d => d[1] !== null);
const tdCau = k => k.muc === null ? 'Em chưa được chấm trong kỳ này.' : k.doi === null ? 'Đây là kỳ đầu tiên của em. Cùng cố gắng nhé!'
  : k.loai === 'len' ? `Em tiến bộ hơn ${tdKyTruoc()} ${k.doi} điểm %. Cố gắng giữ vững nhé!`
    : k.loai === 'xuong' ? `Em lùi ${-k.doi} điểm % so với ${tdKyTruoc()}. Em chọn một việc nhỏ để làm tốt hơn nhé!`
      : `Em đang giữ vững mức của ${tdKyTruoc()}.`;
function tdMoEm(h) {
  const k = tdKy(h), diem = tdChuoi(h);
  const goiY = k.loai === 'len' ? 'khen em trước lớp, nói rõ em tiến bộ ở việc nào.' + (TD.xem === 'tuan' ? '' : ' Có thể gửi thư khen về gia đình, cho em chọn sách hoặc chọn trò chơi cho lớp.')
    : k.canh === 2 ? 'em giảm hai tuần liền. Nên gặp riêng em, giao một mục tiêu nhỏ và trao đổi với gia đình.'
      : k.loai === 'xuong' ? 'hỏi riêng em để tìm nguyên nhân, không nêu tên trước lớp. Cờ em đã có vẫn giữ nguyên.' : 'động viên em nhận thêm một việc mới để tiến lên.';
  $('hopNoiDung').innerHTML = `<h3>${esc(h)} · lớp ${esc(TD.lop)}</h3><p class="td-loi">${tdCau(k)}</p><p class="muted">${tdTenBac(k.bac)} · ${k.sao} sao · ${k.co} cờ</p>
    <div class="td-ve"><div class="td-hinh"></div><div class="td-chu" hidden></div></div>
    <div class="td-goiy"><b>Gợi ý cho giáo viên:</b> ${goiY}</div><p><button type="button" class="btn ghost" id="tdInEm">🖨 In phiếu của em</button></p>`;
  $('hopThoai').hidden = false;
  $('tdInEm').onclick = () => tdInPhieu([h]);
  const hinh = $('hopNoiDung').querySelector('.td-hinh'), chu = $('hopNoiDung').querySelector('.td-chu'), W = hinh.clientWidth, v = tdDuong(diem, W, 240);
  hinh.innerHTML = v.svg;
  hinh.onpointermove = ev => {
    if (!diem.length) return;
    const px = ev.clientX - hinh.getBoundingClientRect().left;
    const i = diem.reduce((b, d, j) => Math.abs(v.x(j) - px) < Math.abs(v.x(b) - px) ? j : b, 0);
    chu.hidden = false; chu.textContent = `${diem[i][0]}: ${diem[i][1]}%`;
    chu.style.left = Math.max(50, Math.min(W - 50, v.x(i))) + 'px'; chu.style.top = Math.max(40, v.y(diem[i][1])) + 'px';
  };
  hinh.onpointerleave = () => { chu.hidden = true; };
}
function tdDuong(diem, W, H) {
  const l = 44, r = 44, tr = 14, b = 28, n = diem.length, c = n - 1;
  const x = i => n < 2 ? (l + W - r) / 2 : l + (W - l - r) * i / c, y = v => tr + (H - tr - b) * (1 - v / 100);
  const buoc = Math.ceil(n / Math.max(2, Math.floor((W - l - r) / 74)));
  return { x, y, svg: `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Mức tiến bộ qua từng kỳ">`
    + [0, 50, 100].map(v => `<line x1="${l}" x2="${W - r}" y1="${y(v)}" y2="${y(v)}" stroke="${v === 50 ? '#94a3b8' : '#e2e8f0'}"${v === 50 ? ' stroke-dasharray="5 4"' : ''}/><text x="${l - 8}" y="${y(v) + 4}" text-anchor="end">${v}%</text>`).join('')
    + `<polyline fill="none" stroke="#2563eb" stroke-width="2" stroke-linejoin="round" points="${diem.map((d, i) => x(i) + ',' + y(d[1])).join(' ')}"/>`
    + diem.map((d, i) => `<circle cx="${x(i)}" cy="${y(d[1])}" r="${i === c ? 6 : 4}" fill="#2563eb" stroke="#fff" stroke-width="2"/>${(c - i) % buoc ? '' : `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(d[0])}</text>`}`).join('')
    + (n ? `<text class="cuoi" x="${x(c) + 10}" y="${y(diem[c][1]) + 5}">${diem[c][1]}%</text>` : '') + '</svg>' };
}
function tdMoCach() {
  $('hopNoiDung').innerHTML = `<h3>Sao, cờ và bậc được tính thế nào?</h3><ul class="td-cach">
    <li>Mỗi lần chấm có 4 tiêu chí: ${TD_TC.map(x => x[1].toLowerCase()).join('; ')}. Bấm vào ô để đổi: ★★ tiến bộ, ★ đạt, ☆ cần cố gắng. Phần mềm điền sẵn ★, thầy cô chỉ sửa em khác mức đó rồi bấm Lưu.</li>
    <li>Chọn một thứ (T2 đến T6): thanh, màu, hạng và cờ theo đúng ngày đó, so với lần chấm liền trước. Chọn Cả tuần: gộp các ngày đã chấm trong tuần, so với tuần trước. Bậc và lời nhắc giảm luôn xét theo tuần.</li>
    <li>Thanh tiến độ là phần trăm số sao, nên tự tiến khi em tích cực và tự lùi khi em giảm. Vạch đen là mức kỳ trước, vạch đứt là mức đạt (50%).</li>
    <li>Lần chấm đạt từ ${TD_CO}/8 sao được cắm một cờ 🚩. Ngày nghỉ có phép không tính.</li>
    <li>Thanh tháng là trung bình các tuần đã xong, thanh năm học là trung bình các tháng.</li>
    <li>Bậc: ${TD_BAC.map((b, i) => `${b[1]} ${b[2]} ${i ? 'từ ' + b[0] + '%' : 'dưới ' + TD_BAC[1][0] + '%'}`).join(', ')}.</li>
    <li>▲ Tiến bộ: ngày hoặc tuần tăng từ 10 điểm %, tháng hoặc năm tăng từ 5 điểm % so với chính em kỳ trước.</li>
    <li>Màu thanh là hạng trong lớp ở kỳ đang xem: <span class="td-mau">${['vàng kim', 'tím', 'hồng', 'xanh ngọc', 'xanh dương'].map((m, i) => `<i class="h${i + 1}">${i + 1}</i> ${m}`).join(', ')}</span>, các em còn lại xám xanh. Các em bằng mức thì cùng hạng, cùng màu; nhóm bằng mức vượt quá ${TD_DAU} em dẫn đầu thì giữ màu xám xanh. Hạng chỉ hiện trên màn hình giáo viên, không hiện khi chiếu và trên phiếu gửi phụ huynh.</li>
    <li>Tuần đầu giảm từ 10 điểm %: giữ bậc và nhắc giáo viên. Hai tuần liền giảm và mức đã thấp hơn bậc đang giữ: hạ một bậc. Đạt lại mức cũ thì trả bậc ngay, cờ và sao đã có không bị trừ.</li>
    <li>Điểm khảo sát dưới 5 chỉ nhắc giáo viên hỗ trợ, không hạ bậc.</li></ul>`;
  $('hopThoai').hidden = false;
}
/** Phiếu gửi phụ huynh theo kỳ đang xem, hai phiếu một trang A4. Em chưa được chấm trong kỳ thì bỏ qua. */
function tdInPhieu(ds) {
  if (TD.doi) { tdNhacLuu(); return; }
  const co = ds.map(h => ({ h, ...tdKy(h) })).filter(k => k.muc !== null);
  if (!co.length) { bao('Chưa có em nào được chấm trong kỳ đang xem.', 'err'); return; }
  const w = window.open('', '_blank');
  if (!w) { bao('Trình duyệt đã chặn cửa sổ in. Hãy cho phép cửa sổ bật lên.', 'err'); return; }
  const ky = tdLaNgay() ? tdTenNgay() : TD.xem === 'tuan' ? 'Tuần ' + tdTenKy() : tdTenKy();
  w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Phiếu thi đua lớp ${esc(TD.lop)}</title><style>
    @page{size:A4;margin:12mm}body{font:12.5pt "Times New Roman",serif;color:#000;margin:0}
    .p{height:131mm;box-sizing:border-box;border:1px solid #000;padding:6mm 8mm;margin:0 1mm 6mm;break-inside:avoid;display:flex;flex-direction:column}
    .p:nth-child(2n){margin-bottom:0;break-after:page}.p:last-child{break-after:auto}
    h1{font-size:15pt;text-align:center;margin:0}p{margin:5px 0}.g{text-align:center}svg{display:block;margin:4px auto;max-width:100%}
    text{font:11px "Times New Roman",serif}.cuoi{font-weight:bold;font-size:13px}.y{flex:1}.y span{display:block;border-bottom:1px dotted #000;height:7mm}.k{display:flex;justify-content:space-between;text-align:center}
    .k div{width:45%;height:20mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>${co.map(k => `<section class="p">
      <h1>PHIẾU THEO DÕI SỰ TIẾN BỘ</h1><p class="g">${esc(ky)}${TD.xem === 'nam' ? '' : ' · Năm học ' + esc(TD.nam)}</p>
      <p>Họ và tên: <b>${esc(k.h)}</b> · Lớp: <b>${esc(TD.lop)}</b></p>
      <p>Bậc: <b>${tdTenBac(k.bac)}</b> · Số sao: <b>${k.sao}</b> · Số cờ: <b>${k.co}</b> · Mức đạt: <b>${k.muc}%</b></p>
      <p><i>${tdCau(k)}</i></p>${tdDuong(tdChuoi(k.h), 620, 165).svg}
      <p class="y">Ý kiến của gia đình:<span></span><span></span></p>
      <div class="k"><div><b>Gia đình</b></div><div><b>Giáo viên chủ nhiệm</b></div></div></section>`).join('')}
    <script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
  w.document.close();
}

/* ---------- Thao tác ---------- */
function tdChonNgay() {
  const t = TD.tuan[TD.vt.tuan]; if (!t) return;
  // Tuần này: ngày hôm nay; tuần đã qua: cả tuần
  let i = tdNgay(t, 4) < TD.homNay ? -1 : 4; while (i > 0 && tdNgay(t, i) > TD.homNay) i--;
  TD.ngay = i;
}
const tdNhacLuu = () => bao('Bạn chưa lưu phần vừa chấm. Hãy bấm Lưu hoặc Bỏ sửa trước.', 'err');
/** Rời chỗ đang chấm: phần chưa lưu thì nhắc, không tự bỏ. */
function tdRoi(lam) { if (TD.doi || TD.dangLuu) { tdNhacLuu(); tdVe(); } else { lam(); tdVe(); } }
/** Ghi nhận một thay đổi trên phiếu; lần đầu thì giữ bản gốc để còn Bỏ sửa. */
function tdSua(lam) {
  const t = TD.tuan[TD.vt.tuan];
  if (!TD.doi) TD.goc = JSON.stringify(t);
  if (!tdPhieuNay()) { const p = Object.fromEntries(TD.hs.map(h => [h, '1111'])); if (t.kieu === 'tuan') t.t = p; else t.d[TD.ngay] = p; }
  lam(tdPhieuNay()); TD.doi++;
}
async function tdLuu() {
  if (!TD.doi) tdSua(() => {}); // cả lớp ở mức đạt: lưu phiếu điền sẵn
  const t = TD.tuan[TD.vt.tuan], lan = TD.doi, tk = TD.tuan;
  TD.dangLuu = true; tdVe(); tai(true);
  try {
    await api.post('luuThiDua', { idToken: AUTH.token, namHoc: TD.nam, lop: TD.lop, dau: t.dau, kieu: t.kieu, ngay: TD.ngay, phieu: tdPhieuNay() });
    if (TD.tuan === tk && TD.doi === lan) TD.doi = 0; // còn sửa thêm trong lúc chờ thì vẫn cần lưu tiếp
    bao(`Đã lưu thi đua lớp ${TD.lop}.`);
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); }
  finally { TD.dangLuu = false; tai(false); if (TK.tab === 'tabThiDua' && TD.tuan.length) tdVe(); }
}
function tdBam(ev) {
  const b = ev.target.closest('button'); if (!b || TK.tab !== 'tabThiDua') return;
  const d = b.dataset, t = TD.tuan[TD.vt.tuan];
  if (d.tc !== undefined) {
    const h = b.parentElement.dataset.em;
    tdSua(p => {
      if (d.tc === 'N') p[h] = p[h] === 'N' ? '1111' : 'N';
      else { const v = [...(p[h] || '1111')]; v[d.tc] = (+v[d.tc] + 1) % 3; p[h] = v.join(''); }
    });
    tdVe();
    [...$('tdKetQua').querySelectorAll('.td-nut')].find(x => x.dataset.em === h)?.querySelector(`[data-tc="${d.tc}"]`)?.focus({ preventScroll: true });
  } else if (d.hs) { if (!TD.chieu) tdMoEm(d.hs); }
  else if (d.loc) { TD.loc = TD.loc === d.loc ? '' : d.loc; tdVe(); }
  else if (d.xem) tdRoi(() => { TD.xem = d.xem; TD.loc = ''; });
  else if (d.lui) tdRoi(() => { TD.vt[TD.xem] += +d.lui; if (TD.xem === 'tuan') tdChonNgay(); });
  else if (d.ngay) tdRoi(() => { TD.ngay = +d.ngay; });
  else if (d.kieu) tdRoi(() => { t.kieu = d.kieu; });
  else if (b.id === 'tdCach') tdMoCach();
  else if (b.id === 'tdIn') tdInPhieu(TD.hs);
  else if (b.id === 'tdLuu') tdLuu();
  else if (b.id === 'tdHuy' && !TD.dangLuu) { Object.assign(t, JSON.parse(TD.goc)); TD.doi = 0; tdVe(); }
}
$('tkFilters').addEventListener('click', tdBam);
$('tdKetQua').addEventListener('click', tdBam);
$('tkFilters').addEventListener('change', ev => {
  if (ev.target.id === 'tdChieu') { const v = ev.target.checked; tdRoi(() => { TD.chieu = v; TD.loc = ''; }); }
  if (ev.target.id === 'tdLop') {
    if (TD.doi || TD.dangLuu) { tdNhacLuu(); ev.target.value = TD.lop; return; }
    TD.lop = ev.target.value; try { localStorage.setItem('tdLop', TD.lop); } catch (e) { /* bỏ qua */ }
    moThiDua();
  }
});
window.addEventListener('beforeunload', ev => { if (TD.doi) ev.preventDefault(); });
/* ---------- Bảng giao lớp ở tab Phân quyền (chỉ quản trị) ---------- */
async function moQuyenThiDua() {
  try { TD.quyen = (await api.post('dsQuyenThiDua', { idToken: AUTH.token })).ds; TD.sua = ''; tdVeQuyen(); }
  catch (e) { $('tdQuyen').innerHTML = `<div class="empty">Không tải được danh sách người chấm thi đua: ${esc(e.message)}</div>`; }
}
function tdVeQuyen() {
  const ds = TD.quyen, sua = ds.find(x => x.email === TD.sua), khoi = new Map();
  state.dm.lop.forEach(l => khoi.set(l.khoi, [...(khoi.get(l.khoi) || []), l.lop]));
  const trong = state.dm.lop.map(l => l.lop).filter(l => !ds.some(x => x.lop.includes(l)));
  $('tdQuyen').innerHTML = `<section class="q-card"><header><h3>Người chấm thi đua <span class="q-dem">${ds.length}</span></h3>
      <p class="muted">Email nào được giao lớp nào thì chỉ xem và chấm thi đua lớp đó. Người nhập điểm và quản trị không tự có quyền chấm; quản trị chỉ xem.</p></header>
    <form id="tdQForm"><div class="q-them"><input type="text" name="email" placeholder="Nhập email, nhiều email cách nhau bằng dấu phẩy" autocomplete="off" aria-label="Email người chấm thi đua"${sua ? ` value="${esc(sua.email)}" readonly` : ''}>
        <button class="btn primary small" type="submit">💾 ${sua ? 'Lưu lớp' : 'Giao lớp'}</button>${sua ? '<button class="btn ghost small" type="button" id="tdQHuy">Thôi sửa</button>' : ''}</div>
      <div class="td-qlop">${[...khoi].map(([k, ls]) => `<fieldset><legend>${esc(k)}</legend>${ls.map(l => `<label><input type="checkbox" name="lop_${esc(l)}" value="${esc(l)}"${sua && sua.lop.includes(l) ? ' checked' : ''}> ${esc(l)}</label>`).join('')}</fieldset>`).join('')}</div></form>
    ${ds.length ? `<div class="scroll-x"><table class="tbl td-qbang"><thead><tr><th>Email</th><th>Lớp được chấm</th><th></th></tr></thead><tbody>${ds.map(x => `<tr${x.email === TD.sua ? ' class="sub"' : ''}><td>${esc(x.email)}</td><td>${x.lop.map(l => `<em class="q-pv">${esc(l)}</em>`).join(' ')}</td>
      <td><button type="button" class="btn ghost small" data-sua="${esc(x.email)}">Sửa</button> <button type="button" class="q-xoa" data-xoa="${esc(x.email)}" title="Bỏ quyền chấm của email này" aria-label="Bỏ quyền chấm của ${esc(x.email)}">✕</button></td></tr>`).join('')}</tbody></table></div>` : ''}
    ${trong.length ? `<p class="muted td-qtrong"><b>Chưa có người chấm (${trong.length} lớp):</b> ${trong.map(esc).join(', ')}</p>` : ''}</section>`;
  const f = $('tdQForm');
  if (!sua) khoiPhucNhap(f, 'q_td');
  f.onsubmit = ev => {
    ev.preventDefault();
    const o = f.elements.email, emails = tachEmail(o.value), sai = emails.filter(e => !emailHopLe(e)), lop = [...f.querySelectorAll('.td-qlop input:checked')].map(i => i.value);
    if (!emails.length) { o.focus(); return; }
    if (sai.length) { bao('Email không hợp lệ: ' + sai.join(', '), 'err'); return; }
    if (!lop.length) { bao('Bạn chọn ít nhất một lớp. Muốn bỏ quyền thì bấm ✕ ở dòng của email.', 'err'); return; }
    tdGuiQuyen({ thaoTac: sua ? 'dat' : 'them', emails, lop }, f.querySelector('[type=submit]'));
  };
  if (sua) $('tdQHuy').onclick = () => { TD.sua = ''; tdVeQuyen(); };
  $('tdQuyen').querySelectorAll('[data-sua]').forEach(b => b.onclick = () => { TD.sua = b.dataset.sua; tdVeQuyen(); $('tdQuyen').scrollIntoView({ block: 'start' }); });
  $('tdQuyen').querySelectorAll('[data-xoa]').forEach(b => b.onclick = () => {
    if (confirm(`Bỏ quyền chấm thi đua của ${b.dataset.xoa}? Kết quả đã chấm vẫn giữ nguyên.`)) tdGuiQuyen({ thaoTac: 'xoa', emails: [b.dataset.xoa] }, b);
  });
}
async function tdGuiQuyen(noiDung, btn) {
  btn.disabled = true; tai(true);
  try {
    TD.quyen = (await api.post('capNhatQuyenThiDua', { idToken: AUTH.token, ...noiDung })).ds;
    if (noiDung.thaoTac === 'them') xoaNhap('q_td');
    if (!TD.doi) TD.ai = null; // quyền của chính mình có thể vừa đổi: tab Thi đua tải lại
    TD.sua = ''; tdVeQuyen(); bao('Đã cập nhật người chấm thi đua.');
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); btn.disabled = false; }
  finally { tai(false); }
}

/** Danh mục vừa về, đăng nhập, đăng xuất, đổi tài khoản khi đang mở tab: vẽ lại theo quyền mới. */
setInterval(() => {
  if (TK.tab !== 'tabThiDua' || !state.dm || TD.dangLuu) return;
  if (tdDuoc() ? TD.ai !== tdAi() || $('tdDN') : TD.ai !== tdAi() || TD.tuan.length) moThiDua();
}, 1500);
