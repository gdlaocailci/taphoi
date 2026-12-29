/* =====================================================================
 * CHẤM BÀI TỪ PDF
 * Trên màn nhập điểm của một lớp: tải đáp án + file bài làm của cả lớp (một file = một môn,
 * học sinh được chụp/scan lần lượt, tên ghi trên bài) → máy chủ nhờ AI chấm → hiện bảng đối chiếu
 * để giáo viên duyệt → "Điền vào bảng" đưa điểm vào đúng ô môn, cột "Lần này" của đúng học sinh.
 * Chỉ điền vào màn hình; điểm chỉ được ghi vào dữ liệu khi giáo viên bấm "Lưu kết quả".
 * Máy chủ: action 'chamBaiPDF' (xem ChamBaiPDF.gs).
 * ===================================================================== */
const CB = { d: null, mon: '', dong: [], doan: [], ctx: null, dung: false, nen: '', bu: [], dangChay: null, choDen: 0 };

/* ---- Khớp tên học sinh (bỏ dấu, không phân biệt hoa thường, chịu sai lệch chính tả nhỏ) ---- */
const cbBoDau = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
  .toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
function cbKhoangCach(a, b) {
  let p = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const q = [i];
    for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    p = q;
  }
  return p[b.length];
}
const cbDoGiong = (a, b) => (a.length || b.length) ? 1 - cbKhoangCach(a, b) / Math.max(a.length, b.length) : 1;
const cbSapTu = s => s.split(' ').sort().join(' ');
/** Trả về chỉ số học sinh trong ds khớp với tên đọc được, hoặc -1 nếu không có/không chắc (trùng tên cũng trả -1). */
function cbKhop(ten, ds) {
  const t = cbBoDau(ten);
  if (!t) return -1;
  let tot = -1, caoNhat = 0, nhi = 0;
  ds.forEach((h, i) => {
    const n = cbBoDau(h.hoTen);
    const s = n === t ? 1 : Math.max(cbDoGiong(n, t), cbDoGiong(cbSapTu(n), cbSapTu(t)));
    if (s > caoNhat) { nhi = caoNhat; caoNhat = s; tot = i; } else if (s > nhi) nhi = s;
  });
  if (caoNhat === 1) return nhi === 1 ? -1 : tot;
  return caoNhat >= 0.85 && caoNhat - nhi >= 0.05 ? tot : -1;
}

/** Tên AI đọc chưa khớp chắc chắn: tìm trong các em CHƯA có bài một tên gần giống nhất (≥ 0,65, hơn hẳn tên thứ hai).
 *  Dùng để gợi ý (dòng vẫn tô vàng để giáo viên kiểm tra), tránh bài "biến mất" vì AI đọc sai một hai chữ. */
function cbGoiYTen(ten, ds, conThieu) {
  const t = cbBoDau(ten);
  if (!t) return -1;
  let tot = -1, caoNhat = 0, nhi = 0;
  conThieu.forEach(i => {
    const n = cbBoDau(ds[i].hoTen);
    // Tên gọi (chữ cuối) phải gần giống, tránh gợi ý nhầm sang em khác họ tên na ná
    const s = cbDoGiong(n.split(' ').pop(), t.split(' ').pop()) < 0.5 ? 0 : Math.max(cbDoGiong(n, t), cbDoGiong(cbSapTu(n), cbSapTu(t)));
    if (s > caoNhat) { nhi = caoNhat; caoNhat = s; tot = i; } else if (s > nhi) nhi = s;
  });
  return caoNhat >= 0.65 && caoNhat - nhi >= 0.1 ? tot : -1;
}

/* ---- Mã băm tệp (SHA-256) để nhận ra "cùng đáp án / cùng file bài làm" giữa các lần chấm ---- */
const cbHex = async buf => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', buf)).slice(0, 12), b => b.toString(16).padStart(2, '0')).join('');
/** Băm từng phần (tệp băm riêng để không nhân đôi bộ nhớ với file lớn) rồi băm chuỗi gộp. */
async function cbBam(...phan) {
  const ds = [];
  for (const x of phan) ds.push(x instanceof Blob ? await cbHex(await x.arrayBuffer()) : String(x));
  return cbHex(new TextEncoder().encode(ds.join('|')));
}
const cbDocLS = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
function cbGhiLS(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch (e) { // đầy bộ nhớ: xoá bớt dữ liệu chấm bài cũ rồi thử lại một lần
    Object.keys(localStorage).filter(x => /^cb(BD|KQ):/.test(x)).slice(0, 20).forEach(x => localStorage.removeItem(x));
    try { localStorage.setItem(k, JSON.stringify(v)); } catch (e2) { /* bỏ qua */ }
  }
}

/* ---- Quyền dùng Chấm bài AI: quản trị luôn được; giáo viên nhập điểm phải được quản trị tích quyền ----
 * Hỏi máy chủ một lần cho mỗi phiên đăng nhập (token). Máy chủ vẫn kiểm tra lại khi chấm. */
const CBQ = { token: '', p: null };
function cbCoQuyen() {
  if (typeof AUTH !== 'object' || !AUTH.token || !AUTH.vaiTro || AUTH.exp < Date.now()) return Promise.resolve(false);
  if (AUTH.vaiTro === 'admin') return Promise.resolve(true);
  if (CBQ.token === AUTH.token && CBQ.p) return CBQ.p;
  CBQ.token = AUTH.token;
  return CBQ.p = api.post('quyenChamBai', { idToken: AUTH.token })
    .then(r => !!(r && r.duoc))
    .catch(() => { CBQ.token = ''; return false; }); // máy chủ cũ/mạng lỗi: khoá nút, lần mở sau hỏi lại
}

/* ---- Nút trên màn nhập điểm (gọi từ veBangNhap): ai cũng thấy; quyền được xét khi bấm "Chấm bài" ---- */
function ganNutChamBai(d) {
  const bar = $('chonBar');
  if (!bar || $('btnChamBai')) return;
  const b = document.createElement('button');
  b.id = 'btnChamBai'; b.className = 'btn ghost small'; b.textContent = '📄 Chấm bài từ PDF';
  b.onclick = () => moChamBai(state.lop || d);
  bar.appendChild(b);
}

/** Chưa được cấp quyền Chấm bài AI: vẫn xem được hộp thoại, nhưng nút Chấm bài bị khoá kèm cảnh báo. */
function cbKhoaNutCham(duoc) {
  const btn = $('cbCham');
  if (!btn) return;
  btn.disabled = !duoc;
  btn.title = duoc ? '' : 'Cần quản trị cấp quyền Chấm bài AI';
  const cu = $('cbCanhBaoPhi');
  if (duoc) { if (cu) cu.remove(); return; }
  if (cu) return;
  const el = document.createElement('div');
  el.id = 'cbCanhBaoPhi'; el.className = 'cb-canh-bao-phi'; el.setAttribute('role', 'alert');
  el.innerHTML = '⚠ <b>Cảnh báo: bạn cần phải trả phí AI để thực hiện chức năng này.</b><br><small>Liên hệ quản trị để được cấp quyền Chấm bài AI.</small>';
  btn.closest('.cb-act').after(el);
}

const CB_LOI_BAN_CU = 'Máy chủ đang chạy bản chấm bài cũ nên chưa chấm được. Quản trị dán ChamBaiPDF.gs mới, bấm Lưu, rồi vào Triển khai > Quản lý triển khai > Sửa (bút chì) > Phiên bản: Phiên bản mới > Triển khai.';
/** Quy tắc chấm của môn (trang tính "Quy tắc chấm"): { chu, ma, link }. Máy chủ đang chạy bản ChamBaiPDF.gs cũ thì trả về null. */
async function cbLayQuyTac(mon) {
  let q = null;
  try { q = await api.post('chamBaiPDF', { cheDo: 'quyTac', mon, idToken: typeof AUTH === 'object' ? AUTH.token : '' }); }
  catch (e) { if (!/Thiếu file/.test(e.message)) throw e; }
  return q && q.ban >= CB_BAN_CAN ? q : null;
}
async function cbVeQuyTac() {
  const o = $('cbQuyTac'), mon = $('cbMon').value;
  o.textContent = 'Đang đọc quy tắc chấm…';
  let h;
  try {
    const q = await cbLayQuyTac(mon);
    h = !q ? `<b>⛔ ${CB_LOI_BAN_CU}</b>`
      : `<details><summary>Quy tắc chấm môn ${esc(mon)}${q.chu ? '' : ' (chưa ghi thêm)'}</summary><div class="cb-qt">${esc(q.chu || 'Chấm theo quy tắc có sẵn của phần mềm.')}</div></details>`
        + (q.link ? `<a href="${esc(q.link)}" target="_blank" rel="noopener">Sửa quy tắc trên trang tính</a>` : '');
  } catch (e) { h = 'Không đọc được quy tắc chấm: ' + esc(e.message); }
  if (o.isConnected && $('cbMon').value === mon) o.innerHTML = h;
}

/** tep: bài lấy sẵn từ tab Bài kiểm tra { ten, mon, moTa, dien, lay() }; bỏ trống thì giáo viên tự chọn tệp.
 *  dien = false: đợt kiểm tra không có cột điểm trên màn nhập, chỉ xuất Excel. */
function moChamBai(d, tep = null) {
  if (CB.ban && $('cbTrangThai')) { $('hopThoai').hidden = false; bao('AI đang chấm một lớp, chờ xong rồi chấm lớp khác.', 'warn'); return; }
  CB.d = d; CB.dong = []; CB.tep = tep;
  const mon = tep ? [tep.mon] : state.dm.monKS || state.dm.mon;
  $('hopNoiDung').innerHTML = `<h3 class="cb-keo" title="Giữ chuột vào đây để kéo hộp chấm bài">${tep ? '🤖 AI chấm' : '📄 Chấm bài từ PDF'} · Lớp ${esc(d.lop)}</h3>
    <p class="muted">${tep ? 'Bài làm được lấy thẳng từ Drive, bạn chỉ cần chọn đáp án. Giữ trang này mở tới khi chấm xong.' : 'Tải đáp án và file bài làm của cả lớp (một file là một môn, học sinh được chụp/scan lần lượt, tên ghi trên bài).'}
      AI chấm theo đáp án, bạn <b>kiểm tra lại</b> rồi mới điền vào bảng. Chữ viết tay và câu tự luận có thể chấm lệch, nên các dòng độ tin cậy thấp được đánh dấu.</p>
    <div class="cb-form">
      <label>Môn <select id="cbMon">${mon.map(m => `<option>${esc(m)}</option>`).join('')}</select></label>
      <label>Thang điểm của đề <input id="cbThang" type="number" min="1" max="100" step="1" value="10"></label>
      <label>File đáp án / hướng dẫn chấm (PDF hoặc ảnh, tự nén nếu nặng) <input id="cbDapAn" type="file" accept="application/pdf,image/*"></label>
      ${tep ? `<div class="cb-tep">Bài làm: <b>${esc(tep.ten)}</b> <span class="muted">${esc(tep.moTa)}</span></div>`
        : '<label>File bài làm của cả lớp (PDF, 50–60 trang vẫn được: tự nén và chia nhỏ để chấm) <input id="cbBaiLam" type="file" accept="application/pdf"></label>'}
      <label>Lưu ý khi chấm (không bắt buộc) <textarea id="cbGhiChu" rows="2" maxlength="500" placeholder="VD: câu 5 cho 0,5 điểm nếu đúng cách làm; làm tròn đến 0,5"></textarea></label>
      <label class="cb-ghide"><input type="checkbox" id="cbHaiLuot"${cbDocLS('cbHaiLuot') === true ? ' checked' : ''}> Chấm 2 lượt để đối chiếu (chính xác hơn nhưng tốn gấp đôi lượt AI; không nên bật khi dùng khoá Gemini miễn phí): bài nào hai lượt lệch quá 1 điểm thì tự chấm lượt 3 và lấy điểm ở giữa</label>
      <label class="cb-ghide"><input type="checkbox" id="cbTayXoa" checked> Trừ điểm trình bày, chữ viết, sạch sẽ toàn bài theo 5 mức: 0; 0,25; 0,5; 0,75; tối đa 1 điểm (thang 10), ghi rõ lý do</label>
      <div id="cbQuyTac" class="muted"></div>
    </div>
    <div class="cb-act"><button class="btn primary" id="cbCham">🤖 Chấm bài</button><span id="cbTrangThai" class="muted"></span></div>
    <div id="cbKetQua"></div>`;
  $('hopThoai').hidden = false;
  cbChoKeo();
  $('cbCham').onclick = chayChamBai;
  $('cbCham').disabled = true; // khoá trong lúc hỏi máy chủ quyền Chấm bài AI
  $('cbMon').onchange = cbVeQuyTac;
  cbCoQuyen().then(duoc => { if (CB.d !== d) return; cbKhoaNutCham(duoc); if (duoc) cbVeQuyTac(); });
}

/* ---- Kéo hộp Chấm bài bằng thanh tiêu đề (chuột + cảm ứng) để xem bảng nhập điểm phía sau ----
 * Dịch .modal-box bằng transform; đóng hộp (mọi cách) thì trả về giữa để các hộp thoại khác dùng chung không bị lệch. */
function cbChoKeo() {
  const hop = $('hopThoai'), box = hop.querySelector('.modal-box'), tay = hop.querySelector('.cb-keo');
  if (!box || !tay) return;
  box.style.transform = '';
  if (!hop.dataset.cbKeo) {
    hop.dataset.cbKeo = '1';
    new MutationObserver(() => { if (hop.hidden) box.style.transform = ''; }).observe(hop, { attributes: true, attributeFilter: ['hidden'] });
    // Thả chuột ra ngoài hộp sau khi kéo thì trình duyệt sinh "click" lên nền: chặn để hộp không bị đóng
    hop.addEventListener('click', e => { if (hop.dataset.vuaKeo) { delete hop.dataset.vuaKeo; e.stopImmediatePropagation(); } }, true);
  }
  let x0 = 0, y0 = 0, dx = 0, dy = 0, r0 = null, keo = false;
  tay.onpointerdown = e => {
    if (e.button !== 0) return;
    const m = /translate\((-?[\d.]+)px, (-?[\d.]+)px\)/.exec(box.style.transform) || [0, 0, 0];
    dx = +m[1]; dy = +m[2]; x0 = e.clientX - dx; y0 = e.clientY - dy; r0 = box.getBoundingClientRect(); keo = false;
    tay.setPointerCapture(e.pointerId);
  };
  tay.onpointermove = e => {
    if (!r0) return;
    // giữ lại ít nhất 80px tiêu đề trong màn hình để luôn kéo về được
    const nx = Math.min(innerWidth - 80 - (r0.left - dx), Math.max(80 - (r0.right - dx), e.clientX - x0));
    const ny = Math.min(innerHeight - 40 - (r0.top - dy), Math.max(-(r0.top - dy), e.clientY - y0));
    if (!keo && Math.abs(nx - dx) + Math.abs(ny - dy) < 4) return;
    keo = true; box.style.transform = `translate(${nx}px, ${ny}px)`;
  };
  tay.onpointerup = tay.onpointercancel = () => { if (keo) { hop.dataset.vuaKeo = '1'; setTimeout(() => delete hop.dataset.vuaKeo, 300); } r0 = null; };
}

/* ---- Chia file lớn thành nhiều đoạn nhỏ chấm song song ----
 * File cả lớp (50–60 trang) gửi một lần dễ quá thời gian 6 phút của Apps Script, bị cắt dở hoặc AI nhầm bài.
 * Nên cắt thành đoạn CB_GAN trang; mỗi đoạn gác thêm CB_GAC trang ở cuối để đọc nốt bài đang dở
 * (bài tối đa CB_GAC+1 trang). Đoạn chỉ chấm bài có tên ở CB_GAN trang đầu; phần gác do đoạn kế tiếp lo. */
const CB_GAN = 8, CB_GAC = 3, CB_SONG_SONG = 4, CB_THU_LAI = 3, CB_CHO_TOI_DA = 6;
const CB_BAN_CAN = 3; // số bản ChamBaiPDF.gs (CB_BAN) mà trang này cần
const CB_TOI_DA_BAI_MB = 150, CB_TOI_DA_DA_MB = 30; // giới hạn tệp chọn (trước khi nén)
const CB_DA_SAU_NEN_MB = 8;                         // đáp án gửi kèm mọi đoạn nên sau nén phải nhỏ
// Mức chấm: đổi khi đổi quy tắc chấm để biểu điểm/điểm lần trước (lưu ở máy) theo quy tắc cũ không còn được dùng làm mốc
const CB_MUC_CHAM = 'trinh-bay-4';
const CB_LOI_CAT = /bị cắt dở/i; // AI trả lời bị cắt (đoạn nhiều bài): chia đôi đoạn chấm lại, không thử lại nguyên đoạn
const cbNghi = ms => new Promise(r => setTimeout(r, ms));
const CB_LOI_DUNG = /quyền|đăng nhập|không hợp lệ|Sai mã|khoá AI|API_KEY|phiên bản|HẾT HẠN MỨC|quota|RESOURCE_EXHAUSTED/i; // lỗi thử lại cũng vô ích
const CB_HET_HAN_MUC = /HẾT HẠN MỨC|quota|RESOURCE_EXHAUSTED/i;
/** Ước số lượt gọi AI của một lần chấm (để giáo viên biết trước, nhất là khi dùng khoá Gemini miễn phí 20 lượt/ngày). */
function cbUocLuot(soTrang, haiLuot, soPhan) {
  soPhan = soPhan || Math.max(1, Math.ceil((soTrang || CB_GAN) / CB_GAN));
  return soPhan * (haiLuot ? 2 : 1);
}

/* ===================== BẢN ĐỒ TRANG (bước 1 trước khi chấm) =====================
 * AI xếp loại từng trang: đầu bài của em nào / trang tiếp / trang trắng. Web cắt đúng trang từng em, xếp 2–4 em một nhóm
 * rồi gửi chấm với danh sách "em nào ở trang nào". AI chấm không còn phải tự đoán ranh giới bài, nên không bỏ sót,
 * không gộp hai em, không chấm nhầm trang của em bên cạnh. */
const CB_BD_TRANG = 20;  // số trang mỗi lần lập bản đồ
const CB_NHOM_TRANG = 8, CB_NHOM_HS = 4; // mỗi nhóm chấm tối đa 8 trang, 4 em
async function cbLapBanDo(nguon) {
  const c = CB.ctx, tong = nguon.getPageCount(), trang = new Array(tong).fill(null), canhBao = [];
  let xong = 0;
  const bao1 = () => { $('cbTrangThai').textContent = `Đang xác định trang của từng em: ${xong}/${tong} trang…`; };
  const hoi = async so => { // so: các trang cần hỏi (0-based)
    const r = await cbThuLai(async () => api.post('chamBaiPDF', { cheDo: 'banDo', namHoc: c.namHoc, lop: c.lop, mon: CB.mon, dsHocSinh: c.dsTen,
      baiLam: await cbCatDoan(nguon, { trang: so }), soTrang: so.length, uuTienAI: c.ai || '', idToken: typeof AUTH === 'object' ? AUTH.token : '' }), {});
    if (r && r.ai && !c.ai) c.ai = r.ai;
    if (r.canhBao) canhBao.push(r.canhBao);
    return new Map((r.trang || []).map(t => [so[Number(t.so) - 1], t]).filter(([i]) => i !== undefined));
  };
  const doan = [];
  for (let tu = 0; tu < tong; tu += CB_BD_TRANG) doan.push(Array.from({ length: Math.min(tong, tu + CB_BD_TRANG) - tu }, (_, i) => tu + i));
  bao1();
  await cbSongSong(doan, async so => { (await hoi(so)).forEach((t, i) => { trang[i] = t; }); xong += so.length; bao1(); });
  // Trang AI bỏ sót, hoặc bài dài bất thường khi số bài còn ít hơn sĩ số (dễ là hai em bị gộp): hỏi lại riêng các trang đó một lần
  const bai = cbBaiTheoBanDo(trang), dai = bai.map(b => b.den - b.tu).sort((a, b) => a - b), giua = dai[dai.length >> 1] || 1;
  const nghi = new Set(trang.map((t, i) => t ? -1 : i).filter(i => i >= 0));
  if (bai.length < c.dsTen.length) bai.filter(b => b.den - b.tu > giua + 1).forEach(b => { for (let i = b.tu; i < b.den; i++) nghi.add(i); });
  const can = [...nghi].sort((a, b) => a - b);
  for (let i = 0; i < can.length; i += CB_BD_TRANG) {
    $('cbTrangThai').textContent = `Đang kiểm tra lại ${can.length} trang chưa rõ của em nào…`;
    (await hoi(can.slice(i, i + CB_BD_TRANG))).forEach((t, k) => { if (!trang[k] || t.loai === 'dau_bai') trang[k] = t; });
  }
  return { trang, canhBao };
}
/** Chạy fn cho từng phần tử, tối đa CB_SONG_SONG việc một lúc. */
async function cbSongSong(ds, fn) {
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(CB_SONG_SONG, ds.length) }, async () => { while (i < ds.length && !CB.dung) await fn(ds[i++]); }));
}
/** Bản đồ trang -> danh sách bài [{hoTen, lop, tu, den}] (tu, den: trang 0-based, den không tính). Trang AI bỏ sót coi là trang tiếp. */
function cbBaiTheoBanDo(trang) {
  const bai = [];
  trang.forEach((t, i) => {
    const loai = t ? t.loai : 'tiep';
    if (loai === 'trong') return;
    if (loai === 'dau_bai' || !bai.length) bai.push({ hoTen: loai === 'dau_bai' ? t.hoTen || '' : '', lop: t && t.lop || '', tu: i, den: i + 1 });
    else bai[bai.length - 1].den = i + 1;
  });
  return bai;
}
/** Xếp các bài liền nhau thành nhóm chấm (≤ CB_NHOM_TRANG trang, ≤ CB_NHOM_HS em). */
function cbXepNhom(bai, nguon) {
  const ds = [];
  let g = null;
  bai.forEach(b => {
    if (!g || g.nhom.length >= CB_NHOM_HS || b.den - g.tu > CB_NHOM_TRANG) { g = { k: ds.length, tu: b.tu, den: b.den, nguon, tong: nguon.getPageCount(), nhom: [] }; ds.push(g); }
    g.den = b.den; g.soGan = g.den - g.tu;
    g.nhom.push({ hoTen: b.hoTen, lop: b.lop, tu: b.tu - g.tu + 1, den: b.den - g.tu });
  });
  return ds;
}
/** Gọi máy chủ, tự thử lại (4s, 12s, 36s) khi quá tải/mạng lỗi; lỗi quyền/hết hạn mức/bị cắt thì dừng ngay.
 *  Gemini giới hạn theo phút ("TẠM CHỜ AI [n giây]"): mọi phần cùng chờ đủ thời gian Google yêu cầu rồi chạy tiếp, không tính là lỗi. */
async function cbThuLai(fn, d) {
  for (let lan = 0, cho = 0; ; ) {
    while (CB.choDen > Date.now()) await cbNghi(Math.min(1000, CB.choDen - Date.now()));
    try { return await fn(); }
    catch (e) {
      if (CB_LOI_DUNG.test(e.message)) { CB.dung = true; throw e; }
      const tam = /TẠM CHỜ AI \[(\d+)/.exec(e.message);
      if (CB_LOI_CAT.test(e.message) || CB.dung || (tam ? ++cho > CB_CHO_TOI_DA : ++lan > CB_THU_LAI)) throw e;
      if (tam) CB.choDen = Math.max(CB.choDen, Date.now() + (+tam[1] + 1) * 1000);
      d.lanThu = lan + cho; capNhatTienDoCB();
      if (!tam) await cbNghi(4000 * 3 ** (lan - 1));
    }
  }
}

/** Kế hoạch cắt: mỗi đoạn lấy trang [tu, den) (0-based), trong đó soGan trang đầu là phần được phân công. */
function cbLapKeHoach(tong, gan = CB_GAN, gac = CB_GAC) {
  const ds = [];
  for (let tu = 0; tu < tong; tu += gan) {
    const soGan = Math.min(gan, tong - tu);
    ds.push({ k: ds.length, tu, soGan, den: Math.min(tong, tu + soGan + gac), tong });
  }
  return ds;
}

/** Kế hoạch cắt lệch nửa đoạn (dùng khi chấm lại học sinh còn thiếu): chỗ chia đoạn cũ nay nằm giữa đoạn mới. */
function cbLapKeHoachLech(tong, gan = CB_GAN, gac = CB_GAC) {
  const lech = Math.floor(gan / 2), ds = [];
  for (let tu = 0; tu < tong; tu = tu === 0 ? lech : tu + gan) {
    const soGan = Math.min(tu === 0 ? lech : gan, tong - tu);
    ds.push({ k: ds.length, tu, soGan, den: Math.min(tong, tu + soGan + gac), tong });
  }
  return ds;
}

const CB_HANG_TIN = { cao: 3, trungbinh: 2, thap: 1 };
/** Gộp kết quả các đoạn: bỏ bài có tên nằm ngoài phần được phân công của đoạn (đoạn kế tiếp đã chấm), bỏ trùng.
 *  Cùng một tên do hai đoạn liền nhau cùng chấm (AI đếm nhầm trang ở chỗ chia đoạn): giữ bài tin cậy hơn, đánh dấu xem lại. */
function cbGopKetQua(dsDoan) {
  const thay = new Map(), kq = [], duPhong = [];
  dsDoan.forEach(d => (d.kq || []).forEach(x => {
    const t = Number(x.trangDau), coTrang = t >= 1;
    // Bài bắt đầu ngoài phần phân công: đoạn kế tiếp chấm. Giữ làm dự phòng để không mất bài nếu đoạn kế tiếp bỏ sót.
    if (coTrang && t > d.soGan) { duPhong.push({ ...x, trang: String(d.tu + t), trangSo: d.tu + t, doanK: d.k, duPhong: true }); return; }
    const khoa = cbBoDau(x.hoTenDoc);
    const moi = { ...x, trang: coTrang ? String(d.tu + t) : (x.trang || ''), trangSo: coTrang ? d.tu + t : d.tu + 1, doanK: d.k };
    const cu = khoa ? thay.get(khoa) : null;
    // Theo bản đồ trang, mỗi mục là một bài ở trang riêng: trùng tên thường do đọc nhầm, giữ cả hai để giáo viên chọn
    if (d.nhom) {
      if (cu) { moi.xemLai = cu.xemLai = true; moi.trungTen = true; moi.ghiChu = `Tên đọc được trùng với bài ở trang ${cu.trang}, cần chọn đúng học sinh. ` + (moi.ghiChu || ''); }
      else if (khoa) thay.set(khoa, moi);
      kq.push(moi); return;
    }
    if (cu && (!coTrang || (cu.doanK !== d.k && Math.abs(cu.trangSo - moi.trangSo) <= CB_GAC + 1))) {
      if (!coTrang) return; // thiếu số trang thì chống trùng theo tên như trước
      const diemHai = [cu.diem, moi.diem].map(v => v === null || v === undefined ? '?' : String(v).replace('.', ','));
      const giu = (CB_HANG_TIN[moi.doTinCay] || 0) > (CB_HANG_TIN[cu.doTinCay] || 0) ? moi : cu;
      giu.xemLai = true;
      if (cbLechQua(cu.diem, moi.diem, (CB.ctx || {}).thang)) giu.lech = [cu.diem, moi.diem];
      else if (diemHai[0] !== diemHai[1]) giu.ghiChu = `Bài ở chỗ chia phần được chấm 2 lần (${diemHai.join(' và ')} điểm), đã giữ một kết quả; nên xem lại. ` + (giu.ghiChu || '');
      kq[kq.indexOf(cu)] = giu; thay.set(khoa, giu);
      return;
    }
    if (khoa) thay.set(khoa, moi);
    kq.push(moi);
  }));
  // Dự phòng: chỉ thêm bài mà không đoạn nào khác đã chấm (khác tên và khác trang đầu)
  duPhong.forEach(x => {
    const khoa = cbBoDau(x.hoTenDoc);
    if ((khoa && thay.has(khoa)) || kq.some(y => Math.abs(y.trangSo - x.trangSo) <= 0)) return;
    if (khoa) thay.set(khoa, x);
    kq.push(x);
  });
  return kq.sort((a, b) => a.trangSo - b.trangSo);
}

/** Hai điểm (thang của đề) lệch nhau quá 1 điểm khi quy về thang 10. */
function cbLechQua(a, b, thang = 10) {
  if (a === null || a === undefined || b === null || b === undefined || isNaN(a) || isNaN(b)) return false;
  return Math.abs(Number(a) - Number(b)) * 10 / (Number(thang) || 10) > 1 + 1e-9;
}
const cbSo = v => v === null || v === undefined ? '?' : String(Math.round(Number(v) * 100) / 100).replace('.', ',');

/** Ghép 2 lượt chấm của cùng một phần: cặp theo tên đọc được, rồi theo trang đầu.
 *  Lệch ≤ 1 điểm (thang 10): lấy trung bình, làm tròn 0,25. Lệch quá 1 điểm: ghi lại cả hai, KHÔNG tự điền.
 *  Bài chỉ một lượt thấy: vẫn giữ (để không mất bài) nhưng tô vàng. */
function cbGhepHaiLuot(a, b, thang) {
  if (!b) return a.map(x => ({ ...x, xemLai: true, ghiChu: 'Lượt chấm đối chiếu bị lỗi, chỉ có một kết quả; nên xem lại. ' + (x.ghiChu || '') }));
  const dung = new Set(), kq = [];
  const tim = x => {
    const k = cbBoDau(x.hoTenDoc);
    let j = k ? b.findIndex((y, i) => !dung.has(i) && cbBoDau(y.hoTenDoc) === k) : -1;
    if (j < 0 && Number(x.trangDau) >= 1) j = b.findIndex((y, i) => !dung.has(i) && Number(y.trangDau) === Number(x.trangDau));
    return j;
  };
  a.forEach(x => {
    const j = tim(x);
    if (j < 0) { kq.push({ ...x, xemLai: true, ghiChu: 'Chỉ một lượt chấm thấy bài này; nên xem lại. ' + (x.ghiChu || '') }); return; }
    dung.add(j);
    const y = b[j], n = v => v === null || v === undefined || isNaN(Number(v)) ? null : Number(v);
    const d1 = n(x.diem), d2 = n(y.diem);
    const moi = { ...x, baiDo: x.baiDo || y.baiDo, luot: [d1, d2],
      doTinCay: (CB_HANG_TIN[y.doTinCay] || 0) < (CB_HANG_TIN[x.doTinCay] || 0) ? y.doTinCay : x.doTinCay };
    if (d1 === null || d2 === null) { moi.diem = d1 === null ? d2 : d1; moi.xemLai = true; }
    else if (cbLechQua(d1, d2, thang)) moi.lech = [d1, d2];
    else moi.diem = Math.round((d1 + d2) / 2 * 4) / 4;
    kq.push(moi);
  });
  b.forEach((y, i) => { if (!dung.has(i)) kq.push({ ...y, xemLai: true, ghiChu: 'Chỉ một lượt chấm thấy bài này; nên xem lại. ' + (y.ghiChu || '') }); });
  return kq;
}

function cbBase64(u8) {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
  return btoa(s);
}
let cbPdfLibNap = null;
const cbNapPdfLib = () => window.PDFLib ? Promise.resolve() : cbPdfLibNap || (cbPdfLibNap = new Promise((ok, loi) => {
  const sc = document.createElement('script'); sc.src = 'pdf-lib.min.js';
  sc.onload = ok; sc.onerror = () => { cbPdfLibNap = null; loi(new Error('Không nạp được bộ cắt PDF')); };
  document.head.appendChild(sc);
}));
async function cbCatDoan(nguon, d) {
  const nd = await PDFLib.PDFDocument.create();
  const idx = d.trang || Array.from({ length: d.den - d.tu }, (_, i) => d.tu + i);
  (await nd.copyPages(nguon, idx)).forEach(p => nd.addPage(p));
  return { mime: 'application/pdf', data: cbBase64(await nd.save()) };
}

/** Một lần gọi máy chủ chấm một đoạn, tự thử lại (chờ 4s, 12s, 36s) khi quá tải/mạng lỗi; lỗi quyền/cấu hình thì dừng ngay.
 *  Gửi kèm biểu điểm chuẩn và AI ưu tiên để mọi phần, mọi lượt chấm theo cùng một cách. */
async function cbGoiMotLuot(d) {
  const c = CB.ctx;
  return cbThuLai(async () => {
    if (!d.tep) d.tep = d.nguon ? await cbCatDoan(d.nguon, d) : c.baiLamNguyen;
    const r = await api.post('chamBaiPDF', {
      namHoc: c.namHoc, lop: c.lop, mon: CB.mon, thangDiem: c.thang, ghiChu: c.ghiChu, dsHocSinh: c.dsTen,
      dapAn: c.dapAn, baiLam: d.tep, doan: d.nguon && !d.nhom ? { tu: d.tu, soGan: d.soGan, soTrang: d.den - d.tu, tong: d.tong } : null,
      nhom: d.nhom || null,
      chiCham: d.chiCham || null, bieuDiem: c.bieuDiem || null, uuTienAI: c.ai || '', truTayXoa: c.truTayXoa !== false,
      idToken: typeof AUTH === 'object' ? AUTH.token : ''
    });
    (r && r.ketQua || []).forEach(x => { x.ghiGoc = x.ghiChu || ''; }); // để tách cảnh báo web ghi thêm phía trước
    if (r && r.ai && !c.ai) c.ai = r.ai; // giữ cùng một AI cho các phần sau
    return r;
  }, d);
}
/** Chấm một đoạn. AI trả lời bị cắt dở (đoạn có nhiều bài) thì chia đôi phần phân công và chấm từng nửa,
 *  để không mất cả đoạn bài như trước (trước đây thử lại nguyên đoạn 3 lần rồi báo lỗi). */
async function cbChamMotDoan(d) {
  try { return await cbChamDoanGoc(d); }
  catch (e) {
    if (!CB_LOI_CAT.test(e.message) || !d.nguon || CB.dung) throw e;
    if (d.nhom) { // nhóm theo bản đồ trang: chia đôi theo học sinh, không cắt ngang bài
      if (d.nhom.length < 2) throw e;
      const giua = Math.ceil(d.nhom.length / 2), kq = [], canhBao = [];
      for (const phan of [d.nhom.slice(0, giua), d.nhom.slice(giua)]) {
        const tu = d.tu + phan[0].tu - 1, den = d.tu + phan[phan.length - 1].den;
        const con = { k: d.k, tu, den, soGan: den - tu, tong: d.tong, nguon: d.nguon,
          nhom: phan.map(n => ({ ...n, tu: n.tu - (tu - d.tu), den: n.den - (tu - d.tu) })) };
        const r = await cbChamMotDoan(con);
        canhBao.push(r.canhBao);
        (r.ketQua || []).forEach(y => kq.push(Number(y.trangDau) >= 1 ? { ...y, trangDau: Number(y.trangDau) + tu - d.tu } : y));
      }
      return { ketQua: kq, canhBao: [...new Set(canhBao.filter(Boolean))].join(' ') };
    }
    if (d.soGan < 2) throw e;
    const nua = Math.ceil(d.soGan / 2);
    const con = [[d.tu, nua], [d.tu + nua, d.soGan - nua]].map(([tu, soGan]) =>
      ({ k: d.k, tu, soGan, den: Math.min(d.tong, tu + soGan + CB_GAC), tong: d.tong, nguon: d.nguon, chiCham: d.chiCham }));
    const kq = [], canhBao = [];
    for (const x of con) {
      const r = await cbChamMotDoan(x);
      canhBao.push(r.canhBao);
      // Đổi số trang về theo đoạn cha; bài bắt đầu ngoài phần của nửa này thì nửa sau đã chấm
      (r.ketQua || []).forEach(y => {
        const t = Number(y.trangDau);
        if (t >= 1 && t > x.soGan) return;
        kq.push(t >= 1 ? { ...y, trangDau: t + x.tu - d.tu } : y);
      });
    }
    return { ketQua: kq, canhBao: [...new Set(canhBao.filter(Boolean))].join(' ') };
  }
}
/** Một lượt, hoặc hai lượt song song rồi ghép (khi giáo viên chọn "Chấm 2 lượt"). Bài hai lượt lệch quá 1 điểm
 *  được chấm lượt 3 (chỉ các em đó) và lấy điểm ở giữa của 3 lượt, thay vì để trống như trước. */
async function cbChamDoanGoc(d) {
  const c = CB.ctx;
  if (!c.haiLuot) return cbGoiMotLuot(d);
  if (!d.tep) d.tep = d.nguon ? await cbCatDoan(d.nguon, d) : c.baiLamNguyen;
  const [r1, r2] = await Promise.allSettled([cbGoiMotLuot(d), cbGoiMotLuot(d)]);
  if (r1.status === 'rejected' && r2.status === 'rejected') throw r1.reason;
  const [a, b] = r1.status === 'fulfilled' ? [r1.value, r2.status === 'fulfilled' ? r2.value : null] : [r2.value, null];
  const ketQua = cbGhepHaiLuot(a.ketQua || [], b ? b.ketQua || [] : null, c.thang);
  const canBa = ketQua.filter(x => x.lech && x.hoTenDoc);
  if (canBa.length && !CB.dung) {
    try {
      const r3 = await cbGoiMotLuot(d.nhom ? { ...d } : { ...d, chiCham: canBa.map(x => x.hoTenDoc) });
      canBa.forEach(x => {
        const y = (r3.ketQua || []).find(z => cbBoDau(z.hoTenDoc) === cbBoDau(x.hoTenDoc));
        const d3 = y && y.diem !== null && y.diem !== undefined && !isNaN(Number(y.diem)) ? Number(y.diem) : null;
        if (d3 === null) return;
        const ba = [...x.lech, d3].sort((m, n) => m - n), giua = ba[1];
        x.ghiChu = `Hai lượt lệch (${cbSo(x.lech[0])} và ${cbSo(x.lech[1])}), lượt 3: ${cbSo(d3)} → lấy điểm ở giữa ${cbSo(giua)}; nên xem lại. ` + (x.ghiChu || '');
        x.diem = giua; x.luot = [...x.lech, d3]; x.lech = null; x.xemLai = true;
      });
    } catch (e) {
      if (CB_LOI_DUNG.test(e.message) && !CB_HET_HAN_MUC.test(e.message)) throw e;
      // Lượt 3 lỗi (kể cả hết hạn mức): KHÔNG làm mất bài; lấy điểm thấp hơn của hai lượt, tô vàng, ghi rõ
      canBa.forEach(x => {
        if (!x.lech) return;
        const thap = Math.min(...x.lech);
        x.ghiChu = `Hai lượt lệch (${cbSo(x.lech[0])} và ${cbSo(x.lech[1])}), chưa chấm được lượt 3 (${CB_HET_HAN_MUC.test(e.message) ? 'hết hạn mức AI' : 'lỗi'}); tạm lấy điểm thấp hơn, cô/thầy xem lại. ` + (x.ghiChu || '');
        x.diem = thap; x.luot = x.lech; x.lech = null; x.xemLai = true;
      });
      if (CB_HET_HAN_MUC.test(e.message)) { CB.dung = true; CB.loiHanMuc = e.message; }
    }
  }
  return { ...a, ketQua, canhBao: a.canhBao || (b && b.canhBao) || '' };
}

/** Bước đầu của lượt chấm: lập BIỂU ĐIỂM CHUẨN từ đáp án một lần. Cùng đáp án + thang + môn + lưu ý thì dùng lại
 *  biểu điểm đã lưu trên máy này, nên chấm lại hôm khác vẫn cùng cách chia điểm. Máy chủ cũ/lỗi thì chấm như trước. */
async function cbLapBieuDiem(c, khoa) {
  const cu = cbDocLS(khoa);
  if (cu && Array.isArray(cu.bieuDiem) && cu.bieuDiem.length) { c.bieuDiem = cu.bieuDiem; c.ai = cu.ai || ''; c.bieuDiemTong = cu.tong; return; }
  try {
    const r = await api.post('chamBaiPDF', { cheDo: 'bieuDiem', namHoc: c.namHoc, lop: c.lop, mon: CB.mon, thangDiem: c.thang, ghiChu: c.ghiChu,
      dapAn: c.dapAn, idToken: typeof AUTH === 'object' ? AUTH.token : '' });
    if (r && Array.isArray(r.bieuDiem) && r.bieuDiem.length) {
      c.bieuDiem = r.bieuDiem; c.ai = r.ai || ''; c.bieuDiemTong = r.tong; c.canhBaoBieuDiem = String(r.canhBao || '').trim();
      if (!c.canhBaoBieuDiem) cbGhiLS(khoa, { bieuDiem: r.bieuDiem, tong: r.tong, ai: r.ai || '', luc: Date.now() });
    }
  } catch (e) { if (CB_LOI_DUNG.test(e.message) && !/không hợp lệ/i.test(e.message)) throw e; }
}
function capNhatTienDoCB() {
  const ds = CB.dangChay || CB.doan, xong = ds.filter(d => d.kq).length, loi = ds.filter(d => d.loi).length, thu = ds.filter(d => d.lanThu && !d.kq && !d.loi).length;
  const el = $('cbTrangThai');
  const soBai = k => k.reduce((s, d) => s + (d.nhom ? d.nhom.length : 0), 0), cho = Math.ceil((CB.choDen - Date.now()) / 1000);
  if (el) el.textContent = (soBai(ds) ? `Đã chấm ${soBai(ds.filter(d => d.kq))}/${soBai(ds)} bài` : `Đã chấm ${xong}/${ds.length} phần`) + (cho > 0 ? ` · Gemini yêu cầu chờ ${cho} giây` : '') + (thu ? ` · ${thu} phần đang thử lại` : '') + (loi ? ` · ${loi} phần lỗi` : '') + '…';
}
async function cbChayCacDoan(ds) {
  let i = 0; CB.dangChay = ds;
  const lam = async () => {
    while (i < ds.length && !CB.dung) {
      const d = ds[i++];
      d.loi = null; d.lanThu = 0;
      try { const r = await cbChamMotDoan(d); d.kq = r.ketQua || []; d.canhBao = String(r.canhBao || '').trim(); } catch (e) { d.loi = e.message; }
      capNhatTienDoCB();
    }
  };
  try { await Promise.all(Array.from({ length: Math.min(CB_SONG_SONG, ds.length) }, lam)); }
  finally {
    CB.dangChay = null;
    // Dừng giữa chừng (hết hạn mức...): ghi rõ phần chưa chấm, để không hiểu nhầm là học sinh vắng và để bấm chấm tiếp được
    ds.forEach(d => { if (!d.kq && !d.loi) d.loi = (ds.find(y => y.loi) || {}).loi || CB.loiHanMuc || 'Chưa chấm.'; });
  }
}

async function chayChamBai() {
  if (!(await cbCoQuyen())) { cbKhoaNutCham(false); return; }
  const d = CB.d, tep = CB.tep, fa = $('cbDapAn').files[0];
  let fb = tep ? null : $('cbBaiLam').files[0];
  if (!fa || (!tep && !fb)) { bao(tep ? 'Chọn file đáp án.' : 'Chọn đủ file đáp án và file bài làm.', 'warn'); return; }
  if (fa.size > CB_TOI_DA_DA_MB * 1048576 || (fb && fb.size > CB_TOI_DA_BAI_MB * 1048576)) {
    bao(`File đáp án tối đa ${CB_TOI_DA_DA_MB} MB, file bài làm tối đa ${CB_TOI_DA_BAI_MB} MB.`, 'warn'); return;
  }
  CB.mon = $('cbMon').value; CB.dung = false; CB.doan = []; CB.nen = ''; CB.bu = []; CB.loiHanMuc = ''; CB.choDen = 0;
  const btn = $('cbCham');
  CB.ban = true; btn.disabled = true; $('cbKetQua').innerHTML = ''; $('cbTrangThai').textContent = 'Đang chuẩn bị file…'; tai(true);
  try {
    // Nén lần lượt từng tệp (không song song để máy yếu, điện thoại đỡ hết bộ nhớ)
    const trangThai = t => { $('cbTrangThai').textContent = t; };
    const ta = await nenTep(fa, (i, n) => trangThai(`Đang nén file đáp án: trang ${i}/${n}…`));
    if (ta.sau > CB_DA_SAU_NEN_MB * 1048576) throw new Error(`File đáp án sau khi nén vẫn nặng ${nenMB(ta.sau)} (tối đa ${CB_DA_SAU_NEN_MB} MB). Hãy chụp/scan lại ít trang hơn.`);
    let tb;
    if (tep) { // bài trên hệ thống đã nén lúc tải lên, không nén lại để khỏi mất nét
      trangThai('Đang lấy bài làm từ Drive…');
      fb = await tep.lay();
      tb = { u8: new Uint8Array(await fb.arrayBuffer()), mime: 'application/pdf', ten: tep.ten, truoc: fb.size, sau: fb.size };
    } else tb = await nenTep(fb, (i, n) => trangThai(`Đang nén file bài làm: trang ${i}/${n}…`));
    trangThai('Đang đọc quy tắc chấm…');
    const quyTac = await cbLayQuyTac(CB.mon);
    if (!quyTac) throw new Error(CB_LOI_BAN_CU); // bản cũ tự đoán ranh giới bài: thiếu em, tốn lượt
    CB.nen = [['đáp án', ta], ['bài làm', tb]].filter(([, t]) => t.sau < t.truoc)
      .map(([ten, t]) => `${ten} ${nenMB(t.truoc)} → ${nenMB(t.sau)}`).join('; ');
    trangThai(CB.nen ? `Đã nén ${CB.nen}. Đang chia phần để chấm…` : 'Đang chia phần để chấm…');
    const dapAn = { mime: ta.mime, data: cbBase64(ta.u8), ten: ta.ten };
    const baiLam = { mime: tb.mime, data: cbBase64(tb.u8), ten: tb.ten };
    CB.ctx = { namHoc: $('namHoc').value, lop: d.lop, thang: Number($('cbThang').value) || 10, ghiChu: $('cbGhiChu').value.trim(),
      dsTen: d.hocSinh.map(h => h.hoTen), dapAn, baiLamNguyen: baiLam, haiLuot: (cbGhiLS('cbHaiLuot', $('cbHaiLuot').checked), $('cbHaiLuot').checked), truTayXoa: $('cbTayXoa').checked, ai: '', bieuDiem: null };
    // Nhận ra cùng đáp án / cùng file bài làm giữa các lần chấm (băm tệp gốc, không phụ thuộc cách nén)
    try {
      const bamDA = await cbBam(fa, CB.ctx.thang, CB.mon, CB.ctx.ghiChu, CB_MUC_CHAM, ...(quyTac.ma ? [quyTac.ma] : []));
      CB.ctx.bamDA = bamDA;
      CB.ctx.khoaKQ = 'cbKQ:' + await cbBam(bamDA, fb, d.lop, CB.ctx.truTayXoa ? 'tx' : '');
      trangThai('Đang lập biểu điểm chuẩn từ đáp án…');
      await cbLapBieuDiem(CB.ctx, 'cbBD:' + bamDA);
    } catch (e) { if (CB.ctx.bieuDiem === null && CB_LOI_DUNG.test(e.message)) throw e; }
    let nguon = null;
    if (baiLam.mime === 'application/pdf') {
      try {
        await cbNapPdfLib();
        nguon = await PDFLib.PDFDocument.load(tb.u8, { ignoreEncryption: true });
      } catch (e) { bao('Không cắt được file PDF, sẽ gửi cả file (chậm hơn, dễ lỗi với file dài).', 'warn'); }
    }
    // Bước 1: bản đồ trang (trang nào của em nào). Lỗi thì dừng: chấm khi chưa rõ trang của em nào sẽ thiếu bài và tốn lượt AI.
    CB.banDo = null;
    if (nguon && nguon.getPageCount() > 1) {
      const bd = await cbLapBanDo(nguon), bai = cbBaiTheoBanDo(bd.trang);
      if (!bai.length) throw new Error('Không tìm thấy bài làm nào trong tệp.');
      CB.banDo = { ...bd, bai }; CB.doan = cbXepNhom(bai, nguon);
    }
    if (!CB.doan.length) CB.doan = nguon && nguon.getPageCount() > CB_GAN
      ? cbLapKeHoach(nguon.getPageCount()).map(k => ({ ...k, nguon }))
      : [{ k: 0, tu: 0, soGan: 1e9, den: 0, tong: 0, nguon: null }];
    capNhatTienDoCB();
    // Cho giáo viên biết trước số lượt AI (khoá Gemini miễn phí chỉ 20 lượt/ngày)
    bao((CB.banDo ? `Bản đồ trang: ${CB.banDo.bai.length} bài. ` : '') + `Chấm ${CB.doan.length} phần, dùng khoảng ${cbUocLuot(0, CB.ctx.haiLuot, CB.doan.length)} lượt gọi AI`
      + (CB.ctx.haiLuot ? ' (chấm 2 lượt, chưa tính lượt 3 khi lệch).' : '.'), 'ok');
    await cbChayCacDoan(CB.doan);
    // Bài AI bỏ sót trong một nhóm: chấm riêng từng em đó một lần
    if (!CB.dung && CB.banDo) await cbChamLaiBaiThieuTrongNhom();
    hoanTatChamBai();
    // Còn học sinh chưa thấy bài: tự tìm lại một lần (cắt lệch nửa đoạn để bài ở chỗ chia phần nằm trọn trong một phần)
    // Bỏ qua khi có phần lỗi/hết hạn mức: giáo viên bấm "Chấm lại phần lỗi" trước, tránh tốn thêm lượt AI vô ích
    // Đã có bản đồ trang thì mọi trang đều đã được chấm: em còn thiếu là vắng hoặc chưa khớp tên, quét lại cả tệp chỉ tốn lượt
    if (!CB.banDo && !CB.dung && !CB.doan.some(x => x.loi) && CB.dong.length && cbHocSinhThieu().length) await chamLaiHocSinhThieu(true);
    // Chấm trọn cả lớp thì xuất luôn báo cáo Word; sửa điểm xong bấm nút để tải lại
    if (!CB.dung && !CB.doan.some(x => x.loi) && CB.dong.some(x => x.trinhBay)) cbTaiWord();
  } catch (e) {
    $('cbTrangThai').textContent = '';
    const chuaCo = /action|không hợp lệ|unknown/i.test(e.message);
    bao(chuaCo ? 'Máy chủ chưa có chức năng chấm bài: dán ChamBaiPDF.gs vào Apps Script và triển khai phiên bản mới.' : e.message, 'err');
    if (!chuaCo) $('cbKetQua').innerHTML = `<div class="empty cb-loi">⚠ ${esc(e.message)}</div>`; // thông báo nổi tự ẩn sau vài giây, lỗi dài cần giữ lại để đọc
  } finally { CB.ban = false; tai(false); cbCoQuyen().then(cbKhoaNutCham); }
}

/** Gộp kết quả các đoạn đã xong, hiện bảng đối chiếu; đoạn lỗi được liệt kê kèm nút chấm lại. */
function hoanTatChamBai() {
  const d = CB.d, thang = CB.ctx.thang;
  const tatCa = cbGopKetQua(CB.doan.filter(x => x.kq)).map(x => cbThanhDong(x, d, thang));
  // Bài dự phòng (ngoài phần phân công) chỉ giữ khi học sinh đó chưa có bài chính
  const coChinh = new Set(tatCa.filter(x => !x.duPhong && x.idx >= 0).map(x => x.idx));
  CB.dong = tatCa.filter(x => !x.duPhong || x.idx < 0 || !coChinh.has(x.idx));
  // Bài tìm thêm khi "Chấm lại học sinh còn thiếu": giữ lại nếu lần chấm chính vẫn chưa có học sinh đó
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  CB.bu.forEach(x => { if (!co.has(x.idx)) { CB.dong.push({ ...x }); co.add(x.idx); } });
  CB.dong.forEach(x => { if (x.trungTen) x.idx = -1; });
  // Tên chưa khớp: gợi ý em gần giống nhất trong số em chưa có bài (vẫn tô vàng để kiểm tra)
  CB.dong.filter(x => x.idx < 0 && x.hoTenDoc && !x.trungTen).forEach(x => {
    const conThieu = d.hocSinh.map((_, i) => i).filter(i => !CB.dong.some(y => y.idx === i));
    const i = cbGoiYTen(x.hoTenDoc, d.hocSinh, conThieu);
    if (i >= 0) { x.idx = i; x.xemLai = true; x.ghiChu = `Tên trên bài gần giống "${d.hocSinh[i].hoTen}", đã gợi ý; kiểm tra lại. ` + (x.ghiChu || ''); }
  });
  CB.dong.sort((a, b) => a.trangSo - b.trangSo);
  cbSoVoiLanTruoc();
  CB.luc = new Date();
  const loi = CB.doan.filter(x => x.loi);
  // Cảnh báo máy chủ trả về (VD AI thấy trang mờ, không đọc được bài...): gộp, bỏ trùng
  const canhBao = [...new Set([CB.ctx.canhBaoBieuDiem, ...CB.doan.filter(x => x.kq && x.canhBao).map(x => x.canhBao)].filter(Boolean))];
  $('cbTrangThai').textContent = '';
  veKetQuaChamBai(canhBao, loi);
  if (loi.length && !CB.dong.length) bao(loi[0].loi, 'err');
}
/** Một bài AI trả về -> một dòng của bảng đối chiếu (điểm quy về thang 10, khớp tên trong lớp).
 *  Hai lượt/hai phần chấm lệch quá 1 điểm (x.lech): để trống điểm, ghi rõ hai điểm, giáo viên tự chấm. */
function cbThanhDong(x, d, thang) {
  const so = x.lech || x.diem === null || x.diem === undefined || isNaN(Number(x.diem)) ? null : Number(x.diem);
  const diem = so === null ? null : Math.min(10, Math.max(0, Math.round(so * 10 / thang * 10) / 10));
  // Bài chưa hết ở trang cuối của phần gửi đi: có thể thiếu trang sau, đánh dấu xem lại
  let ghiChu = x.baiDo ? 'Bài có thể bị cắt (còn trang sau chưa đọc được), nên xem lại. ' + (x.ghiChu || '') : (x.ghiChu || '');
  if (x.lech) ghiChu = `Hai lượt AI chấm lệch quá 1 điểm: ${cbSo(x.lech[0])} và ${cbSo(x.lech[1])} (thang ${thang}). Chưa điền, cô/thầy chấm lại bài này. ` + ghiChu;
  return { ...x, ghiChu, xemLai: x.xemLai || !!x.baiDo || !!x.lech || !!(x.canXemLai || []).length, diem, diemDe: so, idx: cbKhop(x.hoTenDoc, d.hocSinh) };
}

/** So với lần chấm trước của CÙNG file bài làm + cùng đáp án (lưu trên máy này): lệch quá 1 điểm thì để trống, tô vàng.
 *  Sau đó lưu điểm AI lần này (trước khi bị để trống) làm mốc cho lần sau. */
function cbSoVoiLanTruoc() {
  const c = CB.ctx, d = CB.d;
  if (!c || !c.khoaKQ) return;
  if (!c.truoc) c.truoc = (cbDocLS(c.khoaKQ) || {}).diem || {}; // mốc đọc một lần cho cả lượt (hàm chạy lại sau mỗi lần chấm bổ sung)
  const truoc = c.truoc, moc = { ...truoc };
  CB.dong.forEach(x => {
    if (x.idx < 0) return;
    const ten = d.hocSinh[x.idx].hoTen;
    if (x.diemAI === undefined) x.diemAI = x.diem;
    const cu = truoc[ten];
    if (x.diemAI !== null && cu !== undefined && cu !== null && Math.abs(cu - x.diemAI) > 1 + 1e-9 && x.lechLanTruoc === undefined) {
      x.lechLanTruoc = cu; x.xemLai = true;
      x.ghiChu = `Lần chấm trước cùng file: ${cbSo(cu)} điểm, lần này: ${cbSo(x.diemAI)} điểm (thang 10), lệch quá 1 điểm; nên xem lại bài này. ` + (x.ghiChu || '');
    }
    if (x.diemAI !== null) moc[ten] = x.diemAI;
  });
  cbGhiLS(c.khoaKQ, { diem: moc, luc: Date.now() });
}

/** Học sinh trong lớp chưa có bài trong bảng đối chiếu (theo lựa chọn hiện tại của giáo viên).
 *  canCham: chỉ tính em phải nhập điểm môn này (ô không phải "Tùy chọn"), dùng cho lần tự tìm lại. */
function cbHocSinhThieu(canCham = false) {
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  const bang = $('bangHS');
  const batBuoc = i => {
    const o = bang && [...bang.querySelectorAll('input[data-mon]')].find(el => +el.dataset.i === i && el.dataset.mon === CB.mon);
    return !o || !o.classList.contains('opt');
  };
  return CB.d.hocSinh.map((h, i) => i).filter(i => !co.has(i) && (!canCham || batBuoc(i)));
}

/** Chấm lại riêng học sinh còn thiếu: cắt file lệch nửa đoạn để chỗ chia đoạn cũ nằm giữa đoạn mới, AI chỉ chấm các tên này. */
async function chamLaiHocSinhThieu(tuDong = false) {
  const d = CB.d, thieu = cbHocSinhThieu();
  if (!thieu.length) return;
  const nguon = (CB.doan.find(x => x.nguon) || {}).nguon || null;
  const ten = thieu.map(i => d.hocSinh[i].hoTen);
  const ds = (nguon ? cbLapKeHoachLech(nguon.getPageCount()) : [{ k: 0, tu: 0, soGan: 1e9, den: 0, tong: 0 }])
    .map(k => ({ ...k, nguon, chiCham: ten }));
  CB.dung = false; if ($('cbChamThieu')) $('cbChamThieu').disabled = true;
  $('cbTrangThai').textContent = `${tuDong ? 'Tự tìm lại' : 'Đang tìm'} bài của ${thieu.length} học sinh còn thiếu…`; tai(true);
  try { await cbChayCacDoan(ds); } finally { tai(false); }
  const canTim = new Set(thieu);
  const them = cbGopKetQua(ds.filter(x => x.kq)).map(x => cbThanhDong(x, d, CB.ctx.thang))
    .map(x => { if (x.idx < 0) x.idx = cbGoiYTen(x.hoTenDoc, d.hocSinh, [...canTim]); return x; })
    .filter(x => canTim.has(x.idx) && canTim.delete(x.idx)).map(x => ({ ...x, xemLai: true }));
  CB.bu.push(...them);
  $('cbTrangThai').textContent = '';
  hoanTatChamBai();
  const loi = ds.filter(x => x.loi).length;
  if (tuDong && !them.length) return; // tự tìm không thấy thêm: danh sách "Chưa thấy bài" vẫn hiện bên dưới bảng
  bao(them.length ? `Đã tìm thêm bài của ${them.length} học sinh (đánh dấu vàng để xem lại).` + (loi ? ` ${loi} phần bị lỗi.` : '')
    : 'Không tìm thấy thêm bài của học sinh còn thiếu' + (loi ? ` (${loi} phần bị lỗi, thử lại sau).` : '. Có thể các em vắng hoặc bài chưa được scan.'), them.length ? 'ok' : 'warn');
}

/** Nhóm có em AI không trả kết quả (thieu): cắt riêng trang của em đó, chấm lại một lần, thay vào kết quả của nhóm. */
async function cbChamLaiBaiThieuTrongNhom() {
  const le = [];
  CB.doan.filter(g => g.nhom && g.kq).forEach(g => g.kq.forEach((x, i) => {
    if (!x.thieu || !g.nhom[i]) return;
    const n = g.nhom[i], tu = g.tu + n.tu - 1, den = g.tu + n.den;
    le.push({ cha: g, i, d: { k: g.k, tu, den, soGan: den - tu, tong: g.tong, nguon: g.nguon, nhom: [{ ...n, tu: 1, den: den - tu }] } });
  }));
  if (!le.length) return;
  $('cbTrangThai').textContent = `Chấm lại ${le.length} bài AI còn sót…`;
  await cbChayCacDoan(le.map(x => x.d));
  le.forEach(({ cha, i, d }) => { const y = d.kq && d.kq[0]; if (y && !y.thieu) cha.kq[i] = { ...y, trangDau: Number(y.trangDau) + d.tu - cha.tu }; });
}

async function chamLaiDoanLoi() {
  const ds = CB.doan.filter(x => x.loi);
  if (!ds.length) return;
  CB.dung = false; $('cbChamLai').disabled = true; $('cbTrangThai').textContent = 'Đang chấm lại các phần lỗi…'; tai(true);
  try { await cbChayCacDoan(ds); } finally { tai(false); }
  hoanTatChamBai();
}

/** Đối chiếu trang: mọi trang của tệp thuộc bài nào, trang nào trống. */
function cbTomTatTrang() {
  const t = CB.banDo.trang, trong = t.map((x, i) => x && x.loai === 'trong' ? i + 1 : 0).filter(Boolean), sot = t.map((x, i) => x ? 0 : i + 1).filter(Boolean);
  return `Đã xem ${t.length - sot.length}/${t.length} trang: ${CB.banDo.bai.length} bài trên sĩ số ${CB.d.hocSinh.length}` + (trong.length ? `, trang trống ${trong.join(', ')}` : '')
    + (sot.length ? `, trang ${sot.join(', ')} AI không trả lời nên tính vào bài liền trước` : '') + ' (bấm để xem trang của từng em)';
}

/* ---- Bảng đối chiếu để giáo viên duyệt ---- */
function veKetQuaChamBai(canhBao = [], loi = []) {
  const d = CB.d;
  const opt = i => `<option value="-1">— bỏ qua —</option>` + d.hocSinh.map((h, k) => `<option value="${k}"${k === i ? ' selected' : ''}>${esc(h.hoTen)}</option>`).join('');
  const nhan = CB_NHAN_TIN, dien = !CB.tep || CB.tep.dien;
  CB.xuat = { canhBao, loi };
  $('cbKetQua').innerHTML = `
    ${canhBao.length ? `<div class="empty cb-canh-bao">⚠ ${canhBao.map(esc).join('<br>')}</div>` : ''}
    ${loi.some(x => CB_HET_HAN_MUC.test(x.loi)) || CB.loiHanMuc ? `<div class="empty cb-loi"><b>⛔ HẾT HẠN MỨC AI.</b> ${esc(CB.loiHanMuc || loi.find(x => CB_HET_HAN_MUC.test(x.loi)).loi)}<br>Các phần chưa chấm không có bài trong bảng dưới; học sinh ở các phần đó hiện là "Chưa thấy bài" nhưng KHÔNG phải vắng.</div>` : ''}
    ${loi.length ? `<div class="empty cb-loi">⚠ ${loi.length} phần chưa chấm được (${loi.map(x => x.nguon ? `trang ${x.tu + 1}–${x.tu + x.soGan}` : 'cả file').join('; ')}): ${esc(loi[0].loi)}<br>
      <button class="btn small" id="cbChamLai">🔁 Chấm lại phần lỗi</button></div>` : ''}
    ${CB.nen ? `<p class="muted">Đã nén trước khi gửi: ${esc(CB.nen)}.</p>` : ''}
    ${CB.banDo ? `<details class="muted"><summary>${cbTomTatTrang()}</summary><ul>${CB.banDo.bai.map(b => `<li>Trang ${b.tu + 1}${b.den - b.tu > 1 ? '–' + b.den : ''}: ${esc(b.hoTen || '(không thấy tên)')}${b.lop ? ` · lớp ghi "${esc(b.lop)}"` : ''}</li>`).join('')}</ul>${CB.banDo.canhBao.length ? `<p>⚠ ${esc(CB.banDo.canhBao.join(' '))}</p>` : ''}</details>` : ''}
    <p class="muted">AI nhận ${CB.dong.length} bài${CB.ctx.bieuDiem ? `, chấm theo biểu điểm chuẩn ${CB.ctx.bieuDiem.length} câu` : ''}${CB.ctx.haiLuot ? ', mỗi bài chấm 2 lượt' : ''}. Dòng <span class="cb-vang">vàng</span> cần xem lại (chưa khớp tên, độ tin cậy thấp, hoặc hai lượt chấm lệch nhau).</p>
    ${CB.ctx.bieuDiem ? `<details class="muted"><summary>Xem biểu điểm chuẩn AI dùng để chấm</summary><ul>${CB.ctx.bieuDiem.map(c => `<li><b>Câu ${esc(c.cau)}</b> (${cbSo(c.diemToiDa)} đ): ${c.phan.map(p => `${esc(p.ten)} – ${cbSo(p.diem)}`).join('; ')}</li>`).join('')}</ul></details>` : ''}
    <table class="ll-bang cb-bang"><thead><tr><th>Tên trên bài</th><th>Học sinh trong lớp</th><th>Điểm</th><th>Tin cậy</th><th>Ghi chú</th></tr></thead>
    <tbody>${CB.dong.map((x, k) => `<tr data-k="${k}" class="${cbCanXem(x) ? 'cb-vang' : ''}">
      <td>${esc(x.hoTenDoc)}</td>
      <td><select class="cb-hs">${opt(x.idx)}</select></td>
      <td><input class="cb-diem" type="text" inputmode="decimal" size="4" value="${x.diem === null ? '' : x.diem}"${x.lech || x.lechLanTruoc !== undefined ? ' placeholder="chấm tay"' : ''}></td>
      <td>${nhan[x.doTinCay] || '–'}</td>
      <td class="muted">${(x.canXemLai || []).length ? `<b>⚠ Cần xem lại:</b> ${esc(x.canXemLai.join('; '))}<br>` : ''}<span${(x.ghiChu || '').length > 220 ? ` title="${esc(x.ghiChu)}"` : ''}>${esc(cbRutGon(x.ghiChu))}</span>${x.trang ? ` <small>(trang ${esc(x.trang)})</small>` : ''}</td></tr>`).join('')}</tbody></table>
    <div id="cbThieu" class="muted"></div>
    ${dien ? '' : `<p class="cb-canh-bao">${esc(CB.tep.lyDo)} Hãy tải báo cáo Word hoặc Excel đối chiếu để lấy điểm.</p>`}
    <div${dien ? '' : ' hidden'}><label class="cb-ghide"><input type="checkbox" id="cbTichThem" checked> Cả học sinh chưa tích chọn (đã đạt): tự tích chọn và điền điểm</label>
    <label class="cb-ghide"><input type="checkbox" id="cbGhiDe"> Ghi đè cả ô đã có điểm</label></div>
    <div class="cb-act">${dien ? '<button class="btn primary" id="cbDien">⬇️ Điền vào bảng nhập điểm</button>' : ''}
      ${CB.dong.length ? '<button class="btn ghost" id="cbExcel">📊 Tải Excel đối chiếu</button>' : ''}
      ${CB.dong.some(x => x.trinhBay) ? '<button class="btn ghost" id="cbWord">📝 Tải báo cáo Word</button>' : ''}</div>`;
  const bang = $('cbKetQua');
  bang.querySelectorAll('tbody tr').forEach(tr => {
    const x = CB.dong[+tr.dataset.k];
    tr.querySelector('.cb-hs').onchange = e => {
      const i = +e.target.value, giu = i < 0 ? null : CB.dong.find(y => y !== x && y.idx === i);
      if (giu) { // mỗi em chỉ một bài: báo ngay và trả về lựa chọn cũ
        e.target.value = x.idx;
        bao(`Trùng: ${d.hocSinh[i].hoTen} đã được chọn cho bài "${giu.hoTenDoc || 'không rõ tên'}". Chọn em khác, hoặc chuyển bài kia về "bỏ qua" trước.`, 'err');
        return;
      }
      x.idx = i; capNhatThieuCB();
    };
    tr.querySelector('.cb-diem').oninput = e => { const v = docDiem(e.target.value); x.diem = v === null ? null : v; x.suaTay = true; };
  });
  if (dien) $('cbDien').onclick = dienDiemChamBai;
  if ($('cbExcel')) $('cbExcel').onclick = () => cbTaiExcel().catch(e => bao(e.message, 'err'));
  if ($('cbWord')) $('cbWord').onclick = () => cbTaiWord();
  if ($('cbChamLai')) $('cbChamLai').onclick = chamLaiDoanLoi;
  capNhatThieuCB();
}

const CB_NHAN_TIN = { cao: 'Cao', trungbinh: 'Trung bình', thap: 'Thấp' };
const cbRutGon = s => { s = String(s || ''); return s.length > 220 ? s.slice(0, 220) + '…' : s; };
const cbCanXem = x => x.idx < 0 || x.doTinCay === 'thap' || x.diem === null || !!x.xemLai;

function capNhatThieuCB() {
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  const thieu = CB.d.hocSinh.filter((_, i) => !co.has(i)).map(h => h.hoTen);
  const loi = (CB.doan || []).filter(x => x.loi);
  // Có phần chưa chấm được thì nói rõ: các em "chưa thấy bài" có thể nằm trong phần đó, không phải vắng
  const luuY = loi.length ? ` <b>Lưu ý: còn ${loi.length} phần chưa chấm được (${loi.map(x => x.nguon ? `trang ${x.tu + 1}–${x.tu + x.soGan}` : 'cả file').join('; ')}), bài của các em này có thể nằm ở đó.</b>` : '';
  const la = CB.dong.filter(x => x.idx < 0).map(x => x.trang);
  $('cbThieu').innerHTML = thieu.length ? `Chưa có bài của ${thieu.length} học sinh: ${esc(thieu.join(', '))}.${luuY}`
    + (la.length ? ` <b>Còn ${la.length} bài chưa khớp tên (trang ${esc(la.join(', '))}): chọn đúng học sinh ở bảng trên.</b>` : CB.banDo && !loi.length ? ' Mọi trang của tệp đã được chấm, các em này có thể vắng hoặc bài chưa được quét.' : '')
    + (CB.banDo ? '' : ` <button class="btn small" id="cbChamThieu">🔎 Chấm lại học sinh còn thiếu</button>`) : 'Đã có bài của mọi học sinh trong lớp.';
  if ($('cbChamThieu')) $('cbChamThieu').onclick = () => chamLaiHocSinhThieu().catch(e => { tai(false); bao(e.message, 'err'); });
}

/* ---- Điền điểm vào đúng ô (môn, học sinh): cột "Lần này" của môn đã chọn (ô nhập có data-mon + data-i) ---- */
function dienDiemChamBai() {
  if (state.lop !== CB.d) { bao(`Bảng nhập điểm đang mở không phải của lần chấm này (lớp ${CB.d.lop}). Tải Excel đối chiếu để giữ điểm, hoặc mở lại lớp rồi chấm lại.`, 'err'); return; }
  const dem = new Map();
  CB.dong.forEach(x => { if (x.idx >= 0) dem.set(x.idx, (dem.get(x.idx) || 0) + 1); });
  const trung = [...dem].filter(([, n]) => n > 1).map(([i]) => CB.d.hocSinh[i].hoTen);
  if (trung.length) { bao(`Có học sinh được chọn cho nhiều bài: ${trung.join(', ')}. Chọn lại cho đúng.`, 'err'); return; }
  const ghiDe = $('cbGhiDe').checked, tichThem = $('cbTichThem').checked;
  const o = [...$('bangHS').querySelectorAll('input[data-mon]')];
  let n = 0, daCo = 0, loi = 0, chuaChon = 0, khoa = 0, lech = 0, dau = null;
  CB.dong.forEach(x => {
    if (x.idx < 0) return;
    if (x.diem === null && (x.lech || x.lechLanTruoc !== undefined)) { lech++; return; }
    if (x.diem === null || x.diem < 0 || x.diem > 10) { loi++; return; }
    const inp = o.find(el => +el.dataset.i === x.idx && el.dataset.mon === CB.mon);
    if (!inp) { loi++; return; }
    const cb = inp.closest('tr').querySelector('.chon-hs');
    if (cb && !cb.checked) {
      if (!tichThem) { chuaChon++; return; }
      cb.checked = true; cb.dispatchEvent(new Event('change')); // tích chọn thì ô nhập mới được mở
    }
    if (inp.disabled) { khoa++; return; } // ô bị khoá (VD điểm đã lưu cần quản trị sửa) thì không ghi
    if (inp.value.trim() !== '' && !ghiDe) { daCo++; return; }
    inp.value = String(x.diem);
    inp.dispatchEvent(new Event('input'));
    inp.classList.add('cb-moi'); setTimeout(() => inp.classList.remove('cb-moi'), 4000);
    if (!dau) dau = inp;
    n++;
  });
  $('hopThoai').hidden = true;
  if (dau) dau.scrollIntoView({ block: 'center', behavior: 'smooth' });
  bao(`Đã điền ${n} điểm môn ${CB.mon} vào cột "Lần này".`
    + (daCo ? ` Giữ nguyên ${daCo} ô đã có điểm.` : '') + (chuaChon ? ` Bỏ qua ${chuaChon} em chưa tích chọn.` : '')
    + (khoa ? ` ${khoa} ô bị khoá.` : '') + (loi ? ` ${loi} dòng thiếu điểm hoặc sai.` : '')
    + (lech ? ` ${lech} em hai lần chấm lệch quá 1 điểm nên chưa điền, cần chấm tay.` : '')
    + ' Kiểm tra rồi bấm Lưu kết quả.', n ? 'ok' : 'warn');
}

/* ---- Tệp Excel đối chiếu AI ↔ giáo viên: mỗi bài một dòng, 3 cột cuối để GV nhập/so sánh ----
 * Dùng napXlsx() của taids.js (xlsx-js-style). Lấy đúng lựa chọn học sinh/điểm GV đang để trên màn hình. */
async function cbTaiExcel() {
  if (!CB.dong.length) { bao('Chưa có kết quả chấm để tải.', 'err'); return; }
  const XLSX = await napXlsx();
  const d = CB.d, ctx = CB.ctx || {}, xuat = CB.xuat || { canhBao: [], loi: [] };
  const thang = d.thang || $('thang').value, lan = d.lanTiepTheo || '';
  const vien = { style: 'thin', color: { rgb: '94A3B8' } }, khung = { top: vien, bottom: vien, left: vien, right: vien };
  const S = {
    tieuDe: { font: { bold: true, sz: 14, color: { rgb: '1E3A8A' } } },
    phu: { font: { italic: true, color: { rgb: '475569' } }, alignment: { wrapText: true, vertical: 'top' } },
    dau: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1E3A8A' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: khung },
    dauGV: { font: { bold: true, color: { rgb: '1E3A8A' } }, fill: { fgColor: { rgb: 'DBEAFE' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: khung },
    o: { border: khung, alignment: { vertical: 'top', wrapText: true } },
    giua: { border: khung, alignment: { horizontal: 'center', vertical: 'top' } },
    nhap: { border: khung, fill: { fgColor: { rgb: 'FFFBEB' } }, alignment: { vertical: 'top', wrapText: true } }
  };
  const vang = st => ({ ...st, fill: { fgColor: { rgb: 'FEF3C7' } } });
  const ws = {}, gop = [];
  const dat = (r, c, v, s) => {
    const o = typeof v === 'number' ? { v, t: 'n', s } : { v: String(v ?? ''), t: 's', s }; // chữ luôn kiểu chuỗi: "=..." không thành công thức
    ws[XLSX.utils.encode_cell({ r, c })] = o; return o;
  };
  const SO_COT = 13;
  let r = 0;
  const dongPhu = txt => { dat(r, 0, txt, S.phu); gop.push({ s: { r, c: 0 }, e: { r, c: SO_COT - 1 } }); r++; };
  dat(r, 0, 'ĐỐI CHIẾU KẾT QUẢ CHẤM BÀI AI VỚI GIÁO VIÊN', S.tieuDe); gop.push({ s: { r, c: 0 }, e: { r, c: SO_COT - 1 } }); r++;
  dongPhu(`Lớp ${d.lop} · Môn ${CB.mon} · Năm học ${ctx.namHoc || $('namHoc').value} · ${thang}${lan ? ' · ' + lan : ''} · Thang điểm của đề: ${ctx.thang || 10}`);
  dongPhu(`AI chấm lúc ${(CB.luc || new Date()).toLocaleDateString('vi-VN')} ${(CB.luc || new Date()).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} · ${CB.dong.length} bài · Dòng vàng cần xem lại (chưa khớp tên hoặc độ tin cậy thấp).`);
  xuat.canhBao.forEach(t => dongPhu('⚠ Cảnh báo của AI: ' + t));
  if (xuat.loi.length) dongPhu(`⚠ ${xuat.loi.length} phần chưa chấm được (${xuat.loi.map(x => x.nguon ? `trang ${x.tu + 1}–${x.tu + x.soGan}` : 'cả file').join('; ')}): ${xuat.loi[0].loi}`);
  r++;
  const dau = ['STT', 'Trang', 'Tên trên bài (AI đọc)', 'Học sinh trong lớp', 'Điểm AI (thang 10)', `Điểm AI (thang ${ctx.thang || 10})`,
    'Độ tin cậy', 'Cần xem lại', 'Điểm từng câu', 'Nhận xét, ghi chú của AI', 'Điểm GV chấm', 'Chênh lệch (GV − AI)', 'Nhận xét của GV'];
  dau.forEach((t, c) => dat(r, c, t, c >= 10 ? S.dauGV : S.dau));
  const rDau = r++;
  CB.dong.forEach((x, k) => {
    const can = cbCanXem(x), st = can ? vang : (s => s);
    const hs = x.idx >= 0 ? d.hocSinh[x.idx].hoTen : '';
    const cau = Array.isArray(x.chiTiet) ? x.chiTiet.map(c => `${c.cau}: ${c.diem === null ? '?' : String(c.diem).replace('.', ',')}`).join('; ') : '';
    [k + 1, x.trang ? Number(x.trang) || x.trang : '', x.hoTenDoc, hs, x.diem === null ? '' : x.diem, x.diemDe === null || x.diemDe === undefined ? '' : x.diemDe,
      CB_NHAN_TIN[x.doTinCay] || '', can ? 'Có' : 'Không', cau, ((x.canXemLai || []).length ? 'Cần xem lại: ' + x.canXemLai.join('; ') + '. ' : '') + (x.ghiChu || '')].forEach((v, c) => dat(r, c, v, st([0, 1, 4, 5, 6, 7].includes(c) ? S.giua : S.o)));
    dat(r, 10, '', S.nhap);
    const ex = r + 1;
    const o = dat(r, 11, '', S.nhap); o.f = `IF(OR(K${ex}="",E${ex}=""),"",K${ex}-E${ex})`; delete o.v;
    dat(r, 12, '', S.nhap);
    r++;
  });
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  const thieu = d.hocSinh.filter((_, i) => !co.has(i)).map(h => h.hoTen);
  r++;
  dongPhu(thieu.length ? `Chưa thấy bài của ${thieu.length} học sinh: ${thieu.join(', ')}` : 'Đã có bài của mọi học sinh trong lớp.');
  ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: r - 1, c: SO_COT - 1 } });
  ws['!merges'] = gop;
  ws['!cols'] = [5, 6, 22, 22, 9, 9, 10, 8, 26, 60, 9, 11, 30].map(wch => ({ wch }));
  ws['!rows'] = []; ws['!rows'][rDau] = { hpt: 32 };
  ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: rDau, c: 0 }, e: { r: rDau + CB.dong.length, c: SO_COT - 1 } }) };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Doi chieu');
  XLSX.writeFile(wb, cbBoDau(`Doi chieu AI ${d.lop} ${CB.mon} ${thang} ${lan}`).replace(/\s+/g, '-') + '.xlsx');
  bao('Đã tải tệp Excel đối chiếu. Nhập điểm GV vào cột K để tự tính chênh lệch.', 'ok');
}
