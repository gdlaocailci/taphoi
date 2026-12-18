/* =====================================================================
 * CHẤM BÀI TỪ PDF
 * Trên màn nhập điểm của một lớp: tải đáp án + file bài làm của cả lớp (một file = một môn,
 * học sinh được chụp/scan lần lượt, tên ghi trên bài) → máy chủ nhờ AI chấm → hiện bảng đối chiếu
 * để giáo viên duyệt → "Điền vào bảng" đưa điểm vào đúng ô môn, cột "Lần này" của đúng học sinh.
 * Chỉ điền vào màn hình; điểm chỉ được ghi vào dữ liệu khi giáo viên bấm "Lưu kết quả".
 * Máy chủ: action 'chamBaiPDF' (xem ChamBaiPDF.gs).
 * ===================================================================== */
const CB = { d: null, mon: '', dong: [] };
const CB_TOI_DA_MB = 8; // mỗi file; file lớn hơn nên tách làm hai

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

/* ---- Nút trên màn nhập điểm (gọi từ veBangNhap) ---- */
function ganNutChamBai(d) {
  const bar = $('chonBar');
  if (!bar || $('btnChamBai')) return;
  const b = document.createElement('button');
  b.id = 'btnChamBai'; b.className = 'btn ghost small'; b.textContent = '📄 Chấm bài từ PDF';
  b.onclick = () => moChamBai(state.lop || d);
  bar.appendChild(b);
}

function moChamBai(d) {
  if (typeof coQuyen === 'function' && !coQuyen()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền nhập điểm để chấm bài.', 'err'); return; }
  CB.d = d; CB.dong = [];
  const mon = state.dm.monKS || state.dm.mon;
  $('hopNoiDung').innerHTML = `<h3>📄 Chấm bài từ PDF · Lớp ${esc(d.lop)}</h3>
    <p class="muted">Tải đáp án và file bài làm của cả lớp (một file là một môn, học sinh được chụp/scan lần lượt, tên ghi trên bài).
      AI chấm theo đáp án, bạn <b>kiểm tra lại</b> rồi mới điền vào bảng. Chữ viết tay và câu tự luận có thể chấm lệch, nên các dòng độ tin cậy thấp được đánh dấu.</p>
    <div class="cb-form">
      <label>Môn <select id="cbMon">${mon.map(m => `<option>${esc(m)}</option>`).join('')}</select></label>
      <label>Thang điểm của đề <input id="cbThang" type="number" min="1" max="100" step="1" value="10"></label>
      <label>File đáp án / hướng dẫn chấm (PDF hoặc ảnh) <input id="cbDapAn" type="file" accept="application/pdf,image/*"></label>
      <label>File bài làm của cả lớp (PDF) <input id="cbBaiLam" type="file" accept="application/pdf"></label>
      <label>Lưu ý khi chấm (không bắt buộc) <textarea id="cbGhiChu" rows="2" maxlength="500" placeholder="VD: câu 5 cho 0,5 điểm nếu đúng cách làm; làm tròn đến 0,5"></textarea></label>
    </div>
    <div class="cb-act"><button class="btn primary" id="cbCham">🤖 Chấm bài</button><span id="cbTrangThai" class="muted"></span></div>
    <div id="cbKetQua"></div>`;
  $('hopThoai').hidden = false;
  $('cbCham').onclick = chayChamBai;
}

const cbDocFile = f => new Promise((ok, loi) => {
  const r = new FileReader();
  r.onload = () => ok({ mime: f.type || 'application/pdf', data: String(r.result).split(',')[1], ten: f.name });
  r.onerror = () => loi(new Error('Không đọc được tệp ' + f.name));
  r.readAsDataURL(f);
});

async function chayChamBai() {
  const d = CB.d, fa = $('cbDapAn').files[0], fb = $('cbBaiLam').files[0];
  if (!fa || !fb) { bao('Chọn đủ file đáp án và file bài làm.', 'warn'); return; }
  if (fa.size > CB_TOI_DA_MB * 1048576 || fb.size > CB_TOI_DA_MB * 1048576) {
    bao(`Mỗi file tối đa ${CB_TOI_DA_MB} MB. Tách file bài làm làm hai phần rồi chấm từng phần.`, 'warn'); return;
  }
  const thang = Number($('cbThang').value) || 10;
  CB.mon = $('cbMon').value;
  const btn = $('cbCham');
  btn.disabled = true; $('cbTrangThai').textContent = 'Đang chấm… có thể mất 1–3 phút, đừng đóng cửa sổ.'; tai(true);
  try {
    const [dapAn, baiLam] = await Promise.all([cbDocFile(fa), cbDocFile(fb)]);
    const r = await api.post('chamBaiPDF', {
      namHoc: $('namHoc').value, lop: d.lop, mon: CB.mon, thangDiem: thang, ghiChu: $('cbGhiChu').value.trim(),
      dsHocSinh: d.hocSinh.map(h => h.hoTen), dapAn, baiLam,
      idToken: typeof AUTH === 'object' ? AUTH.token : ''
    });
    CB.dong = (r.ketQua || []).map(x => {
      const diem = x.diem === null || x.diem === undefined || isNaN(Number(x.diem)) ? null : Math.min(10, Math.max(0, Math.round(Number(x.diem) * 10 / thang * 10) / 10));
      return { ...x, diem, idx: cbKhop(x.hoTenDoc, d.hocSinh) };
    });
    $('cbTrangThai').textContent = '';
    veKetQuaChamBai(r.canhBao);
  } catch (e) {
    $('cbTrangThai').textContent = '';
    const chuaCo = /action|không hợp lệ|unknown/i.test(e.message);
    bao(chuaCo ? 'Máy chủ chưa có chức năng chấm bài: dán ChamBaiPDF.gs vào Apps Script và triển khai phiên bản mới.' : e.message, 'err');
  } finally { btn.disabled = false; tai(false); }
}

/* ---- Bảng đối chiếu để giáo viên duyệt ---- */
function veKetQuaChamBai(canhBao) {
  const d = CB.d;
  const opt = i => `<option value="-1">— bỏ qua —</option>` + d.hocSinh.map((h, k) => `<option value="${k}"${k === i ? ' selected' : ''}>${esc(h.hoTen)}</option>`).join('');
  const nhan = { cao: 'Cao', trungbinh: 'Trung bình', thap: 'Thấp' };
  $('cbKetQua').innerHTML = `
    ${canhBao ? `<div class="empty">${esc(canhBao)}</div>` : ''}
    <p class="muted">AI nhận ${CB.dong.length} bài. Dòng <span class="cb-vang">vàng</span> cần xem lại (chưa khớp tên hoặc độ tin cậy thấp).</p>
    <table class="ll-bang cb-bang"><thead><tr><th>Tên trên bài</th><th>Học sinh trong lớp</th><th>Điểm</th><th>Tin cậy</th><th>Ghi chú</th></tr></thead>
    <tbody>${CB.dong.map((x, k) => `<tr data-k="${k}" class="${x.idx < 0 || x.doTinCay === 'thap' || x.diem === null ? 'cb-vang' : ''}">
      <td>${esc(x.hoTenDoc)}</td>
      <td><select class="cb-hs">${opt(x.idx)}</select></td>
      <td><input class="cb-diem" type="text" inputmode="decimal" size="4" value="${x.diem === null ? '' : x.diem}"></td>
      <td>${nhan[x.doTinCay] || '–'}</td>
      <td class="muted">${esc(x.ghiChu || '')}${x.trang ? ` <small>(tr. ${esc(x.trang)})</small>` : ''}</td></tr>`).join('')}</tbody></table>
    <div id="cbThieu" class="muted"></div>
    <label class="cb-ghide"><input type="checkbox" id="cbTichThem" checked> Cả học sinh chưa tích chọn (đã đạt): tự tích chọn và điền điểm</label>
    <label class="cb-ghide"><input type="checkbox" id="cbGhiDe"> Ghi đè cả ô đã có điểm</label>
    <div class="cb-act"><button class="btn primary" id="cbDien">⬇️ Điền vào bảng nhập điểm</button></div>`;
  const bang = $('cbKetQua');
  bang.querySelectorAll('tbody tr').forEach(tr => {
    const x = CB.dong[+tr.dataset.k];
    tr.querySelector('.cb-hs').onchange = e => { x.idx = +e.target.value; capNhatThieuCB(); };
    tr.querySelector('.cb-diem').oninput = e => { const v = docDiem(e.target.value); x.diem = v === null ? null : v; };
  });
  $('cbDien').onclick = dienDiemChamBai;
  capNhatThieuCB();
}

function capNhatThieuCB() {
  const co = new Set(CB.dong.filter(x => x.idx >= 0).map(x => x.idx));
  const thieu = CB.d.hocSinh.filter((_, i) => !co.has(i)).map(h => h.hoTen);
  $('cbThieu').innerHTML = thieu.length ? `Chưa thấy bài của ${thieu.length} học sinh: ${esc(thieu.join(', '))}` : 'Đã có bài của mọi học sinh trong lớp.';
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
