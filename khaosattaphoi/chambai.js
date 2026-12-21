/* =====================================================================
 * CHẤM BÀI TỪ PDF
 * Trên màn nhập điểm của một lớp: tải đáp án + file bài làm của cả lớp (một file = một môn,
 * học sinh được chụp/scan lần lượt, tên ghi trên bài) → máy chủ nhờ AI chấm → hiện bảng đối chiếu
 * để giáo viên duyệt → "Điền vào bảng" đưa điểm vào đúng ô môn, cột "Lần này" của đúng học sinh.
 * Chỉ điền vào màn hình; điểm chỉ được ghi vào dữ liệu khi giáo viên bấm "Lưu kết quả".
 * Máy chủ: action 'chamBaiPDF' (xem ChamBaiPDF.gs).
 * ===================================================================== */
const CB = { d: null, mon: '', dong: [], doan: [], ctx: null, dung: false, nen: '', bu: [], dangChay: null };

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

function moChamBai(d) {
  CB.d = d; CB.dong = [];
  const mon = state.dm.monKS || state.dm.mon;
  $('hopNoiDung').innerHTML = `<h3 class="cb-keo" title="Giữ chuột vào đây để kéo hộp chấm bài">📄 Chấm bài từ PDF · Lớp ${esc(d.lop)}</h3>
    <p class="muted">Tải đáp án và file bài làm của cả lớp (một file là một môn, học sinh được chụp/scan lần lượt, tên ghi trên bài).
      AI chấm theo đáp án, bạn <b>kiểm tra lại</b> rồi mới điền vào bảng. Chữ viết tay và câu tự luận có thể chấm lệch, nên các dòng độ tin cậy thấp được đánh dấu.</p>
    <div class="cb-form">
      <label>Môn <select id="cbMon">${mon.map(m => `<option>${esc(m)}</option>`).join('')}</select></label>
      <label>Thang điểm của đề <input id="cbThang" type="number" min="1" max="100" step="1" value="10"></label>
      <label>File đáp án / hướng dẫn chấm (PDF hoặc ảnh, tự nén nếu nặng) <input id="cbDapAn" type="file" accept="application/pdf,image/*"></label>
      <label>File bài làm của cả lớp (PDF, 50–60 trang vẫn được: tự nén và chia nhỏ để chấm) <input id="cbBaiLam" type="file" accept="application/pdf"></label>
      <label>Lưu ý khi chấm (không bắt buộc) <textarea id="cbGhiChu" rows="2" maxlength="500" placeholder="VD: câu 5 cho 0,5 điểm nếu đúng cách làm; làm tròn đến 0,5"></textarea></label>
    </div>
    <div class="cb-act"><button class="btn primary" id="cbCham">🤖 Chấm bài</button><span id="cbTrangThai" class="muted"></span></div>
    <div id="cbKetQua"></div>`;
  $('hopThoai').hidden = false;
  cbChoKeo();
  $('cbCham').onclick = chayChamBai;
  $('cbCham').disabled = true; // khoá trong lúc hỏi máy chủ quyền Chấm bài AI
  cbCoQuyen().then(duoc => { if (CB.d === d) cbKhoaNutCham(duoc); });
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
const CB_GAN = 8, CB_GAC = 3, CB_SONG_SONG = 2, CB_THU_LAI = 3;
const CB_TOI_DA_BAI_MB = 150, CB_TOI_DA_DA_MB = 30; // giới hạn tệp chọn (trước khi nén)
const CB_DA_SAU_NEN_MB = 8;                         // đáp án gửi kèm mọi đoạn nên sau nén phải nhỏ
const cbNghi = ms => new Promise(r => setTimeout(r, ms));
const CB_LOI_DUNG = /quyền|đăng nhập|không hợp lệ|Sai mã|khoá AI|API_KEY|phiên bản/i; // lỗi thử lại cũng vô ích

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
  const thay = new Map(), kq = [];
  dsDoan.forEach(d => (d.kq || []).forEach(x => {
    const t = Number(x.trangDau), coTrang = t >= 1;
    if (coTrang && t > d.soGan) return;
    const khoa = cbBoDau(x.hoTenDoc);
    const moi = { ...x, trang: coTrang ? String(d.tu + t) : (x.trang || ''), trangSo: coTrang ? d.tu + t : d.tu + 1, doanK: d.k };
    const cu = khoa ? thay.get(khoa) : null;
    if (cu && (!coTrang || (cu.doanK !== d.k && Math.abs(cu.trangSo - moi.trangSo) <= CB_GAC + 1))) {
      if (!coTrang) return; // thiếu số trang thì chống trùng theo tên như trước
      const diemHai = [cu.diem, moi.diem].map(v => v === null || v === undefined ? '?' : String(v).replace('.', ','));
      const giu = (CB_HANG_TIN[moi.doTinCay] || 0) > (CB_HANG_TIN[cu.doTinCay] || 0) ? moi : cu;
      giu.xemLai = true;
      if (diemHai[0] !== diemHai[1]) giu.ghiChu = `Bài ở chỗ chia phần được chấm 2 lần (${diemHai.join(' và ')} điểm), đã giữ một kết quả; nên xem lại. ` + (giu.ghiChu || '');
      kq[kq.indexOf(cu)] = giu; thay.set(khoa, giu);
      return;
    }
    if (khoa) thay.set(khoa, moi);
    kq.push(moi);
  }));
  return kq.sort((a, b) => a.trangSo - b.trangSo);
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
  const idx = Array.from({ length: d.den - d.tu }, (_, i) => d.tu + i);
  (await nd.copyPages(nguon, idx)).forEach(p => nd.addPage(p));
  return { mime: 'application/pdf', data: cbBase64(await nd.save()) };
}

/** Chấm một đoạn, tự thử lại (chờ 4s, 12s, 36s) khi quá tải/mạng lỗi; lỗi quyền/cấu hình thì dừng ngay. */
async function cbChamMotDoan(d) {
  const c = CB.ctx;
  for (let lan = 0; ; lan++) {
    try {
      if (!d.tep) d.tep = d.nguon ? await cbCatDoan(d.nguon, d) : c.baiLamNguyen;
      return await api.post('chamBaiPDF', {
        namHoc: c.namHoc, lop: c.lop, mon: CB.mon, thangDiem: c.thang, ghiChu: c.ghiChu, dsHocSinh: c.dsTen,
        dapAn: c.dapAn, baiLam: d.tep, doan: d.nguon ? { tu: d.tu, soGan: d.soGan, soTrang: d.den - d.tu, tong: d.tong } : null,
        chiCham: d.chiCham || null,
        idToken: typeof AUTH === 'object' ? AUTH.token : ''
      });
    } catch (e) {
      if (CB_LOI_DUNG.test(e.message)) { CB.dung = true; throw e; }
      if (lan >= CB_THU_LAI || CB.dung) throw e;
      d.lanThu = lan + 1; capNhatTienDoCB();
      await cbNghi(4000 * 3 ** lan);
    }
  }
}
function capNhatTienDoCB() {
  const ds = CB.dangChay || CB.doan, xong = ds.filter(d => d.kq).length, loi = ds.filter(d => d.loi).length, thu = ds.filter(d => d.lanThu && !d.kq && !d.loi).length;
  const el = $('cbTrangThai');
  if (el) el.textContent = `Đã chấm ${xong}/${ds.length} phần` + (thu ? ` · ${thu} phần đang thử lại` : '') + (loi ? ` · ${loi} phần lỗi` : '') + '…';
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
  finally { CB.dangChay = null; }
}

async function chayChamBai() {
  if (!(await cbCoQuyen())) { cbKhoaNutCham(false); return; }
  const d = CB.d, fa = $('cbDapAn').files[0], fb = $('cbBaiLam').files[0];
  if (!fa || !fb) { bao('Chọn đủ file đáp án và file bài làm.', 'warn'); return; }
  if (fa.size > CB_TOI_DA_DA_MB * 1048576 || fb.size > CB_TOI_DA_BAI_MB * 1048576) {
    bao(`File đáp án tối đa ${CB_TOI_DA_DA_MB} MB, file bài làm tối đa ${CB_TOI_DA_BAI_MB} MB.`, 'warn'); return;
  }
  CB.mon = $('cbMon').value; CB.dung = false; CB.doan = []; CB.nen = ''; CB.bu = [];
  const btn = $('cbCham');
  btn.disabled = true; $('cbKetQua').innerHTML = ''; $('cbTrangThai').textContent = 'Đang chuẩn bị file…'; tai(true);
  try {
    // Nén lần lượt từng tệp (không song song để máy yếu, điện thoại đỡ hết bộ nhớ)
    const trangThai = t => { $('cbTrangThai').textContent = t; };
    const ta = await nenTep(fa, (i, n) => trangThai(`Đang nén file đáp án: trang ${i}/${n}…`));
    if (ta.sau > CB_DA_SAU_NEN_MB * 1048576) throw new Error(`File đáp án sau khi nén vẫn nặng ${nenMB(ta.sau)} (tối đa ${CB_DA_SAU_NEN_MB} MB). Hãy chụp/scan lại ít trang hơn.`);
    const tb = await nenTep(fb, (i, n) => trangThai(`Đang nén file bài làm: trang ${i}/${n}…`));
    CB.nen = [['đáp án', ta], ['bài làm', tb]].filter(([, t]) => t.sau < t.truoc)
      .map(([ten, t]) => `${ten} ${nenMB(t.truoc)} → ${nenMB(t.sau)}`).join('; ');
    trangThai(CB.nen ? `Đã nén ${CB.nen}. Đang chia phần để chấm…` : 'Đang chia phần để chấm…');
    const dapAn = { mime: ta.mime, data: cbBase64(ta.u8), ten: ta.ten };
    const baiLam = { mime: tb.mime, data: cbBase64(tb.u8), ten: tb.ten };
    CB.ctx = { namHoc: $('namHoc').value, lop: d.lop, thang: Number($('cbThang').value) || 10, ghiChu: $('cbGhiChu').value.trim(),
      dsTen: d.hocSinh.map(h => h.hoTen), dapAn, baiLamNguyen: baiLam };
    let nguon = null;
    if (baiLam.mime === 'application/pdf') {
      try {
        await cbNapPdfLib();
        nguon = await PDFLib.PDFDocument.load(tb.u8, { ignoreEncryption: true });
      } catch (e) { bao('Không cắt được file PDF, sẽ gửi cả file (chậm hơn, dễ lỗi với file dài).', 'warn'); }
    }
    CB.doan = nguon && nguon.getPageCount() > CB_GAN
      ? cbLapKeHoach(nguon.getPageCount()).map(k => ({ ...k, nguon }))
      : [{ k: 0, tu: 0, soGan: 1e9, den: 0, tong: 0, nguon: null }];
    capNhatTienDoCB();
    await cbChayCacDoan(CB.doan);
    hoanTatChamBai();
  } catch (e) {
    $('cbTrangThai').textContent = '';
    const chuaCo = /action|không hợp lệ|unknown/i.test(e.message);
    bao(chuaCo ? 'Máy chủ chưa có chức năng chấm bài: dán ChamBaiPDF.gs vào Apps Script và triển khai phiên bản mới.' : e.message, 'err');
  } finally { tai(false); cbCoQuyen().then(cbKhoaNutCham); }
}

/** Gộp kết quả các đoạn đã xong, hiện bảng đối chiếu; đoạn lỗi được liệt kê kèm nút chấm lại. */
function hoanTatChamBai() {
  const d = CB.d, thang = CB.ctx.thang;
  CB.dong = cbGopKetQua(CB.doan.filter(x => x.kq)).map(x => cbThanhDong(x, d, thang));
  // Bài tìm thêm khi "Chấm lại học sinh còn thiếu": giữ lại nếu lần chấm chính vẫn chưa có học sinh đó
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  CB.bu.forEach(x => { if (!co.has(x.idx)) { CB.dong.push({ ...x }); co.add(x.idx); } });
  CB.dong.sort((a, b) => a.trangSo - b.trangSo);
  CB.luc = new Date();
  const loi = CB.doan.filter(x => x.loi);
  // Cảnh báo máy chủ trả về (VD AI thấy trang mờ, không đọc được bài...): gộp, bỏ trùng
  const canhBao = [...new Set(CB.doan.filter(x => x.kq && x.canhBao).map(x => x.canhBao))];
  $('cbTrangThai').textContent = '';
  veKetQuaChamBai(canhBao, loi);
  if (loi.length && !CB.dong.length) bao(loi[0].loi, 'err');
}
/** Một bài AI trả về -> một dòng của bảng đối chiếu (điểm quy về thang 10, khớp tên trong lớp). */
function cbThanhDong(x, d, thang) {
  const so = x.diem === null || x.diem === undefined || isNaN(Number(x.diem)) ? null : Number(x.diem);
  const diem = so === null ? null : Math.min(10, Math.max(0, Math.round(so * 10 / thang * 10) / 10));
  // Bài chưa hết ở trang cuối của phần gửi đi: có thể thiếu trang sau, đánh dấu xem lại
  const ghiChu = x.baiDo ? 'Bài có thể bị cắt (còn trang sau chưa đọc được), nên xem lại. ' + (x.ghiChu || '') : x.ghiChu;
  return { ...x, ghiChu, xemLai: x.xemLai || !!x.baiDo, diem, diemDe: so, idx: cbKhop(x.hoTenDoc, d.hocSinh) };
}

/** Học sinh trong lớp chưa có bài trong bảng đối chiếu (theo lựa chọn hiện tại của giáo viên). */
function cbHocSinhThieu() {
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  return CB.d.hocSinh.map((h, i) => i).filter(i => !co.has(i));
}

/** Chấm lại riêng học sinh còn thiếu: cắt file lệch nửa đoạn để chỗ chia đoạn cũ nằm giữa đoạn mới, AI chỉ chấm các tên này. */
async function chamLaiHocSinhThieu() {
  const d = CB.d, thieu = cbHocSinhThieu();
  if (!thieu.length) return;
  const nguon = (CB.doan.find(x => x.nguon) || {}).nguon || null;
  const ten = thieu.map(i => d.hocSinh[i].hoTen);
  const ds = (nguon ? cbLapKeHoachLech(nguon.getPageCount()) : [{ k: 0, tu: 0, soGan: 1e9, den: 0, tong: 0 }])
    .map(k => ({ ...k, nguon, chiCham: ten }));
  CB.dung = false; $('cbChamThieu').disabled = true; $('cbTrangThai').textContent = 'Đang tìm bài của học sinh còn thiếu…'; tai(true);
  try { await cbChayCacDoan(ds); } finally { tai(false); }
  const canTim = new Set(thieu);
  const them = cbGopKetQua(ds.filter(x => x.kq)).map(x => cbThanhDong(x, d, CB.ctx.thang))
    .filter(x => canTim.has(x.idx) && canTim.delete(x.idx)).map(x => ({ ...x, xemLai: true }));
  CB.bu.push(...them);
  $('cbTrangThai').textContent = '';
  hoanTatChamBai();
  const loi = ds.filter(x => x.loi).length;
  bao(them.length ? `Đã tìm thêm bài của ${them.length} học sinh (đánh dấu vàng để xem lại).` + (loi ? ` ${loi} phần bị lỗi.` : '')
    : 'Không tìm thấy thêm bài của học sinh còn thiếu' + (loi ? ` (${loi} phần bị lỗi, thử lại sau).` : '. Có thể các em vắng hoặc bài chưa được scan.'), them.length ? 'ok' : 'warn');
}

async function chamLaiDoanLoi() {
  const ds = CB.doan.filter(x => x.loi);
  if (!ds.length) return;
  CB.dung = false; $('cbChamLai').disabled = true; $('cbTrangThai').textContent = 'Đang chấm lại các phần lỗi…'; tai(true);
  try { await cbChayCacDoan(ds); } finally { tai(false); }
  hoanTatChamBai();
}

/* ---- Bảng đối chiếu để giáo viên duyệt ---- */
function veKetQuaChamBai(canhBao = [], loi = []) {
  const d = CB.d;
  const opt = i => `<option value="-1">— bỏ qua —</option>` + d.hocSinh.map((h, k) => `<option value="${k}"${k === i ? ' selected' : ''}>${esc(h.hoTen)}</option>`).join('');
  const nhan = CB_NHAN_TIN;
  CB.xuat = { canhBao, loi };
  $('cbKetQua').innerHTML = `
    ${canhBao.length ? `<div class="empty cb-canh-bao">⚠ ${canhBao.map(esc).join('<br>')}</div>` : ''}
    ${loi.length ? `<div class="empty cb-loi">⚠ ${loi.length} phần chưa chấm được (${loi.map(x => x.nguon ? `trang ${x.tu + 1}–${x.tu + x.soGan}` : 'cả file').join('; ')}): ${esc(loi[0].loi)}<br>
      <button class="btn small" id="cbChamLai">🔁 Chấm lại phần lỗi</button></div>` : ''}
    ${CB.nen ? `<p class="muted">Đã nén trước khi gửi: ${esc(CB.nen)}.</p>` : ''}
    <p class="muted">AI nhận ${CB.dong.length} bài. Dòng <span class="cb-vang">vàng</span> cần xem lại (chưa khớp tên hoặc độ tin cậy thấp).</p>
    <table class="ll-bang cb-bang"><thead><tr><th>Tên trên bài</th><th>Học sinh trong lớp</th><th>Điểm</th><th>Tin cậy</th><th>Ghi chú</th></tr></thead>
    <tbody>${CB.dong.map((x, k) => `<tr data-k="${k}" class="${cbCanXem(x) ? 'cb-vang' : ''}">
      <td>${esc(x.hoTenDoc)}</td>
      <td><select class="cb-hs">${opt(x.idx)}</select></td>
      <td><input class="cb-diem" type="text" inputmode="decimal" size="4" value="${x.diem === null ? '' : x.diem}"></td>
      <td>${nhan[x.doTinCay] || '–'}</td>
      <td class="muted"${(x.ghiChu || '').length > 220 ? ` title="${esc(x.ghiChu)}"` : ''}>${esc(cbRutGon(x.ghiChu))}${x.trang ? ` <small>(trang ${esc(x.trang)})</small>` : ''}</td></tr>`).join('')}</tbody></table>
    <div id="cbThieu" class="muted"></div>
    <label class="cb-ghide"><input type="checkbox" id="cbTichThem" checked> Cả học sinh chưa tích chọn (đã đạt): tự tích chọn và điền điểm</label>
    <label class="cb-ghide"><input type="checkbox" id="cbGhiDe"> Ghi đè cả ô đã có điểm</label>
    <div class="cb-act"><button class="btn primary" id="cbDien">⬇️ Điền vào bảng nhập điểm</button>
      ${CB.dong.length ? '<button class="btn ghost" id="cbExcel">📊 Tải Excel đối chiếu</button>' : ''}</div>`;
  const bang = $('cbKetQua');
  bang.querySelectorAll('tbody tr').forEach(tr => {
    const x = CB.dong[+tr.dataset.k];
    tr.querySelector('.cb-hs').onchange = e => { x.idx = +e.target.value; capNhatThieuCB(); };
    tr.querySelector('.cb-diem').oninput = e => { const v = docDiem(e.target.value); x.diem = v === null ? null : v; };
  });
  $('cbDien').onclick = dienDiemChamBai;
  if ($('cbExcel')) $('cbExcel').onclick = () => cbTaiExcel().catch(e => bao(e.message, 'err'));
  if ($('cbChamLai')) $('cbChamLai').onclick = chamLaiDoanLoi;
  capNhatThieuCB();
}

const CB_NHAN_TIN = { cao: 'Cao', trungbinh: 'Trung bình', thap: 'Thấp' };
const cbRutGon = s => { s = String(s || ''); return s.length > 220 ? s.slice(0, 220) + '…' : s; };
const cbCanXem = x => x.idx < 0 || x.doTinCay === 'thap' || x.diem === null || !!x.xemLai;

function capNhatThieuCB() {
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  const thieu = CB.d.hocSinh.filter((_, i) => !co.has(i)).map(h => h.hoTen);
  $('cbThieu').innerHTML = thieu.length ? `Chưa thấy bài của ${thieu.length} học sinh: ${esc(thieu.join(', '))}`
    + ` <button class="btn small" id="cbChamThieu">🔎 Chấm lại học sinh còn thiếu</button>` : 'Đã có bài của mọi học sinh trong lớp.';
  if ($('cbChamThieu')) $('cbChamThieu').onclick = () => chamLaiHocSinhThieu().catch(e => { tai(false); bao(e.message, 'err'); });
}

/* ---- Điền điểm vào đúng ô (môn, học sinh): cột "Lần này" của môn đã chọn (ô nhập có data-mon + data-i) ---- */
function dienDiemChamBai() {
  const dem = new Map();
  CB.dong.forEach(x => { if (x.idx >= 0) dem.set(x.idx, (dem.get(x.idx) || 0) + 1); });
  const trung = [...dem].filter(([, n]) => n > 1).map(([i]) => CB.d.hocSinh[i].hoTen);
  if (trung.length) { bao(`Có học sinh được chọn cho nhiều bài: ${trung.join(', ')}. Chọn lại cho đúng.`, 'err'); return; }
  const ghiDe = $('cbGhiDe').checked, tichThem = $('cbTichThem').checked;
  const o = [...$('bangHS').querySelectorAll('input[data-mon]')];
  let n = 0, daCo = 0, loi = 0, chuaChon = 0, khoa = 0, dau = null;
  CB.dong.forEach(x => {
    if (x.idx < 0) return;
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
      CB_NHAN_TIN[x.doTinCay] || '', can ? 'Có' : 'Không', cau, x.ghiChu || ''].forEach((v, c) => dat(r, c, v, st([0, 1, 4, 5, 6, 7].includes(c) ? S.giua : S.o)));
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
