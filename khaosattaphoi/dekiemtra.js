/* =====================================================================
 * ĐỀ KIỂM TRA
 * - Quản trị: thấy mọi đề của năm học đang chọn (ô Năm học ở đầu trang), mọi lúc.
 * - Giáo viên có quyền nhập điểm và quản trị: thêm đề (kèm đáp án nếu có).
 * - Mọi người: chỉ thấy đề trong khung giờ mở (từ 30 phút trước giờ làm bài đến hết ngày kiểm tra);
 *   đáp án hiện từ giờ mở đáp án người nhập đề chọn (sớm nhất là lúc hết giờ làm bài). Ngoài khung giờ chỉ có thông báo "Không có đợt kiểm tra".
 * Việc ẩn/hiện ở đây chỉ để hiển thị: MÁY CHỦ mới là nơi quyết định (lọc danh sách và kiểm tra lại
 * giờ, quyền khi bấm Tải), nên chỉnh đồng hồ máy tính hay sửa trang cũng không lấy được đề sớm.
 * ===================================================================== */
const DE = { d: null, ai: null, hen: null, luc: 0 };
const DE_MON_GOI_Y = ['Toán', 'Tiếng Việt', 'Tiếng Anh', 'Khoa học', 'Lịch sử và Địa lí', 'Tin học', 'Công nghệ'];
const DE_TOI_DA_MB = 10;
const TEN_TRANG_THAI_DE = { chuamo: ['Chưa mở', 'gray'], dangmo: ['Đang mở', 'green'], dadong: ['Đã đóng', 'amber'] };
const ngayVN = iso => iso ? iso.split('-').reverse().join('/') : '';
const TEN_CHE_DO = { chidinh: 'Người được chỉ định nhập điểm', dsde: 'Email được chỉ định tải đề', email: 'Người đăng nhập bằng email', congkhai: 'Bất kỳ ai truy cập web' };
const khoiTen = k => k === 'Tất cả' ? 'Tất cả các khối' : 'Khối ' + k;

/** lamMoi: luôn hỏi máy chủ. Không truyền: dùng danh sách vừa tải nếu chưa quá 60 giây và cùng tài khoản. */
async function moDe(lamMoi) {
  const box = $('deKetQua');
  const cu = !DE.d || Date.now() - DE.luc > 60000 || DE.ai !== AUTH.email + '|' + AUTH.vaiTro;
  if (lamMoi || cu) {
    const ai = AUTH.email + '|' + AUTH.vaiTro;
    if (DE.ai !== ai) { DE.d = null; DE.ai = ai; } // ghi nhận ngay khi hỏi để bộ theo dõi tài khoản không hỏi trùng
    if (!DE.d) box.innerHTML = '<div class="row skeleton"></div>'.repeat(3);
    tai(true);
    try {
      DE.d = await api.post('dsDeKiemTra', { idToken: AUTH.token || '', namHoc: $('namHoc').value });
      DE.luc = Date.now();
    } catch (e) {
      box.innerHTML = `<div class="empty">Không tải được danh sách đề: ${esc(e.message)}</div>`;
      bao(e.message, 'err'); return;
    } finally { tai(false); }
  }
  veDe();
  henLamMoiDe();
}

/** Mỗi phút hỏi lại máy chủ khi đang mở tab, để nút Tải đề tự hiện lúc đến giờ và tự ẩn lúc hết ngày. */
function henLamMoiDe() {
  clearInterval(DE.hen);
  DE.hen = setInterval(() => {
    if (TK.tab !== 'tabDe') { clearInterval(DE.hen); return; }
    // Không vẽ lại khi đang nhập dở form hoặc đang mở hộp sửa, để không mất nội dung đã gõ
    if (document.hidden || !$('hopThoai').hidden || $('deForm') || $('deFormSua')) return;
    moDe(true);
  }, 60000);
}

function veDe() {
  const d = DE.d, qt = d.vaiTro === 'admin', coQ = !!d.vaiTro;
  let h = '';
  if (coQ) h += formDe();
  if (qt) {
    h += `<div class="panel-head" style="margin-top:18px"><div><h2>Tất cả đề – năm học ${esc($('namHoc').value)}</h2>
      <p class="muted">Quản trị luôn thấy và tải được mọi đề. Đổi năm học ở ô <b>Năm học</b> đầu trang.</p></div></div>`;
    h += d.ds.length ? bangDe(d.ds, true) : '<div class="empty">Năm học này chưa có đề nào.</div>';
  } else {
    h += `<div class="panel-head" style="margin-top:${coQ ? 18 : 0}px"><div><h2>Đề đang mở</h2></div></div>`;
    h += d.ds.length ? `<div class="de-grid">${d.ds.map(theDe).join('')}</div>`
      : '<div class="empty de-trong">📭 Không có đợt kiểm tra</div>';
    if (coQ && d.cuaToi.length) {
      h += `<div class="panel-head" style="margin-top:18px"><div><h2>Đề tôi đã tải lên (chưa đến giờ mở)</h2>
        <p class="muted">Bạn được sửa hoặc xoá đề của mình trước giờ mở đề. Sau đó chỉ quản trị thao tác được.</p></div></div>`;
      h += bangDe(d.cuaToi, false);
    }
  }
  $('deKetQua').innerHTML = h;
  ganSuKienDe();
}

/** Hai ô chọn giờ và phút tên <ten>H, <ten>M; <gio> dạng 'HH:mm' hoặc rỗng */
const chonGio = (ten, gio = '', batBuoc = true) => `<div class="de-gio">
  <select name="${ten}H" ${batBuoc ? 'required' : ''} aria-label="Giờ">${optSo(24, (gio || '').slice(0, 2))}</select><b>:</b>
  <select name="${ten}M" ${batBuoc ? 'required' : ''} aria-label="Phút">${optSo(60, (gio || '').slice(3, 5))}</select></div>`;
const docGio = (g, ten) => g(ten + 'H').value + ':' + g(ten + 'M').value;
/** Ô chọn giờ/phút dạng danh sách: chọn xong là tự đóng (ô nhập giờ của trình duyệt giữ hộp chọn mở) */
const optSo = (n, chon) => '<option value="">--</option>' + Array.from({ length: n }, (_, i) => String(i).padStart(2, '0'))
  .map(v => `<option ${v === chon ? 'selected' : ''}>${v}</option>`).join('');

function formDe(x) {
  const d = DE.d, sua = !!x;
  x = x || { namHoc: $('namHoc').value, dot: d.dot[0], khoi: 'Tất cả', phut: 40 };
  const opt = (ds, chon, nhan = v => v) => ds.map(v => `<option value="${esc(v)}" ${v === chon ? 'selected' : ''}>${esc(nhan(v))}</option>`).join('');
  const mon = [...new Set((state.dm?.mon || []).concat(DE_MON_GOI_Y))];
  return `<form class="de-form ${sua ? 'sua' : 'q-card'}" id="${sua ? 'deFormSua' : 'deForm'}" data-ma="${esc(x.ma || '')}">
    ${sua ? `<h3>Sửa đề ${esc(x.mon)} – ${esc(khoiTen(x.khoi))}</h3>` : '<header><h3>➕ Thêm đề kiểm tra</h3><p class="muted">Đề và đáp án lưu trong thư mục ĐỀ THI trên Google Drive, không chia sẻ công khai. Tệp PDF, Word hoặc tệp nén (.zip, .rar), tối đa ' + DE_TOI_DA_MB + ' MB.</p></header>'}
    <div class="de-fields">
     <div class="de-hang">
      <label class="field"><span>Năm học</span><select name="namHoc">${opt(state.dm?.namHoc || [x.namHoc], x.namHoc)}</select></label>
      <label class="field"><span>Môn kiểm tra</span><input name="mon" list="deMonGoiY" maxlength="40" required value="${esc(x.mon || '')}" placeholder="Chọn hoặc gõ tên môn"></label>
      <label class="field"><span>Khối</span><select name="khoi">${opt(d.khoi, x.khoi, khoiTen)}</select></label>
      <label class="field"><span>Ngày kiểm tra</span><input type="date" name="ngay" required value="${esc(x.ngay || '')}"></label>
      <div class="field"><span>Giờ làm bài</span>${chonGio('gio', x.gio)}</div>
      <div class="field"><span>Giờ mở đề</span>${chonGio('gioMo', x.gio && x.gioMoDe > x.gio ? '00:00' : x.gioMoDe)}</div>
      <label class="field"><span>Số phút</span><input type="number" name="phut" min="5" max="240" required value="${esc(x.phut)}"></label>
     </div>
      <label class="field"><span>Đợt kiểm tra</span><select name="dot">${opt(d.dot, x.dot)}</select></label>
      <label class="field"><span>Hình thức tải đề</span><select name="cheDo">${opt(Object.keys(TEN_CHE_DO), x.cheDo || d.cheDoMacDinh || 'chidinh', v => TEN_CHE_DO[v])}</select></label>
      <label class="field grow"><span>Ghi chú</span><input name="ghiChu" maxlength="300" value="${esc(x.ghiChu || '')}" placeholder="Ví dụ: Đề chẵn"></label>
      <label class="field grow"><span>Tệp đề${sua ? ' (chọn nếu muốn thay)' : ''}</span><input type="file" name="de" accept=".pdf,.doc,.docx,.zip,.rar" ${sua ? '' : 'required'}>
        ${sua && x.tenDe ? `<small class="muted">Đang có: ${esc(x.tenDe)}</small>` : ''}</label>
      <label class="field grow"><span>Tệp đáp án (không bắt buộc)</span><input type="file" name="dapAn" accept=".pdf,.doc,.docx,.zip,.rar">
        ${sua && x.tenDapAn ? `<small class="muted">Đang có: ${esc(x.tenDapAn)} · <label class="de-chk"><input type="checkbox" name="xoaDapAn"> Bỏ đáp án</label></small>` : ''}</label>
      <div class="field"><span>Giờ mở đáp án</span>${chonGio('gioMoDA', sua && x.coDapAn ? x.gioMoDapAn : '', false)}</div>
    </div>
    <p class="muted de-luu-y">Nút Tải đề hiện từ giờ mở đề đến hết ngày kiểm tra; nút Tải đáp án hiện từ giờ mở đáp án (bắt buộc khi có đáp án, sớm nhất là lúc hết giờ làm bài). Hình thức tải đề áp dụng riêng cho đề này.</p>
    <div class="de-act"><button class="btn primary" type="submit">${sua ? '💾 Lưu thay đổi' : '💾 Lưu đề'}</button>
      ${sua ? '' : '<span class="muted de-chua-luu">Nội dung đang nhập được giữ lại khi đổi tab. Bấm Lưu đề để ghi vào hệ thống.</span>'}</div>
    <datalist id="deMonGoiY">${mon.map(m => `<option value="${esc(m)}">`).join('')}</datalist>
  </form>`;
}

function bangDe(ds, qt) {
  return `<div class="tablebox"><table class="tbl de-tbl"><thead><tr>
    <th>Môn kiểm tra</th><th>Khối</th><th>Ngày kiểm tra</th><th>Giờ làm bài</th><th>Thời gian</th><th>Đợt kiểm tra</th><th>Hình thức tải</th><th>Ghi chú</th>
    ${qt ? '<th>Người tải lên</th>' : ''}<th>Trạng thái</th><th></th></tr></thead><tbody>
    ${ds.map(x => {
      const [tt, mau] = TEN_TRANG_THAI_DE[x.trangThai];
      return `<tr><td><b>${esc(x.mon)}</b></td><td>${esc(x.khoi)}</td><td>${ngayVN(x.ngay)}</td><td>${esc(x.gio)}</td><td>${x.phut} phút</td>
        <td>${esc(x.dot)}</td><td>${esc(TEN_CHE_DO[x.cheDo] || '')}</td><td class="de-gc">${esc(x.ghiChu)}</td>${qt ? `<td>${esc(x.nguoi)}</td>` : ''}
        <td><span class="badge ${mau}">${tt}</span><small class="muted de-mo">Mở đề ${x.gioMoDe}${x.coDapAn ? ' · đáp án ' + x.gioMoDapAn : ''}</small></td>
        <td class="de-nut">${x.taiDe ? nutTai(x.ma, 'de') : ''}${x.taiDapAn ? nutTai(x.ma, 'dapan') : ''}
          ${x.suaXoa ? `<button class="btn ghost small" data-sua="${esc(x.ma)}">✎ Sửa</button><button class="btn ghost small de-xoa" data-xoa="${esc(x.ma)}">✕ Xoá</button>` : ''}</td></tr>`;
    }).join('')}</tbody></table></div>`;
}
const nutTai = (ma, loai) => `<button class="btn ${loai === 'de' ? 'primary' : 'ghost'} small" data-tai="${esc(ma)}" data-loai="${loai}">${loai === 'de' ? '⬇ Tải đề' : '⬇ Đáp án'}</button>`;

function theDe(x) {
  return `<article class="de-card"><header><h3>${esc(x.mon)}</h3><span class="badge">${esc(khoiTen(x.khoi))}</span></header>
    <dl><dt>Ngày kiểm tra</dt><dd>${ngayVN(x.ngay)}</dd><dt>Giờ làm bài</dt><dd>${esc(x.gio)}</dd>
      <dt>Thời gian làm bài</dt><dd>${x.phut} phút</dd><dt>Đợt kiểm tra</dt><dd>${esc(x.dot)}</dd>
      ${x.ghiChu ? `<dt>Ghi chú</dt><dd>${esc(x.ghiChu)}</dd>` : ''}</dl>
    <div class="de-nut">${x.taiDe ? nutTai(x.ma, 'de') : ''}${x.taiDapAn ? nutTai(x.ma, 'dapan') : ''}</div></article>`;
}

function ganSuKienDe() {
  const box = $('deKetQua');
  const f = $('deForm');
  if (f) { f.onsubmit = ev => { ev.preventDefault(); guiDe(f, 'themDeKiemTra'); }; khoiPhucNhap(f, 'de'); }
  box.querySelectorAll('[data-tai]').forEach(b => b.onclick = () => taiDe(b.dataset.tai, b.dataset.loai, b));
  box.querySelectorAll('[data-sua]').forEach(b => b.onclick = () => moSuaDe(b.dataset.sua));
  box.querySelectorAll('[data-xoa]').forEach(b => b.onclick = () => xoaDe(b.dataset.xoa, b));
}

/** Đọc tệp người dùng chọn → { ten, b64 } */
function docTep(inp, loai) {
  const f = inp && inp.files[0];
  if (!f) return Promise.resolve(null);
  if (!/\.(pdf|docx?|zip|rar)$/i.test(f.name)) return Promise.reject(new Error(`Tệp ${loai} phải là PDF, Word hoặc tệp nén (.pdf, .doc, .docx, .zip, .rar).`));
  if (f.size > DE_TOI_DA_MB * 1024 * 1024) return Promise.reject(new Error(`Tệp ${loai} vượt quá ${DE_TOI_DA_MB} MB.`));
  return new Promise((ok, loi) => {
    const r = new FileReader();
    r.onload = () => ok({ ten: f.name, b64: String(r.result).split(',')[1] || '' });
    r.onerror = () => loi(new Error('Không đọc được tệp ' + f.name));
    r.readAsDataURL(f);
  });
}

async function guiDe(f, action) {
  if (!coQuyen()) { bao('Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.', 'err'); moDangNhap(); return; }
  const btn = f.querySelector('button[type=submit]'), cu = btn.innerHTML;
  const g = n => f.elements[n];
  const body = { idToken: AUTH.token, ma: f.dataset.ma, namHoc: g('namHoc').value, mon: g('mon').value.trim(), khoi: g('khoi').value,
    ngay: g('ngay').value, gio: docGio(g, 'gio'), gioMo: docGio(g, 'gioMo'), gioMoDA: docGio(g, 'gioMoDA'), phut: Number(g('phut').value), dot: g('dot').value, cheDo: g('cheDo').value, ghiChu: g('ghiChu').value.trim(),
    xoaDapAn: !!(g('xoaDapAn') && g('xoaDapAn').checked) };
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Đang tải lên…'; f.dataset.dangGui = '1'; tai(true);
  try {
    // Kiểm tra giờ mở đáp án trước khi gửi tệp (máy chủ kiểm tra lại)
    const coDA = !!(g('dapAn').files.length || (f.querySelector('.de-chk') && !body.xoaDapAn));
    if (body.gioMoDA.length !== 5) {
      if (body.gioMoDA !== ':' || coDA) throw new Error('Cần chọn đủ giờ và phút mở đáp án.');
      body.gioMoDA = '';
    }
    const phut = s => +s.slice(0, 2) * 60 + +s.slice(3);
    if (body.gioMoDA && phut(body.gioMoDA) < phut(body.gio) + body.phut) throw new Error('Giờ mở đáp án phải từ lúc hết giờ làm bài trở đi.');
    const [de, dapAn] = await Promise.all([docTep(g('de'), 'đề'), docTep(g('dapAn'), 'đáp án')]);
    if (de) body.de = de;
    if (dapAn) body.dapAn = dapAn;
    if (action === 'themDeKiemTra' && !de) throw new Error('Cần chọn tệp đề.');
    // Máy chủ trả lại danh sách của năm học vừa ghi; quản trị chuyển ô Năm học đầu trang theo cho khớp
    const r = await api.post(action, body);
    if (r.vaiTro === 'admin') $('namHoc').value = body.namHoc;
    DE.d = r; DE.luc = Date.now();
    $('hopThoai').hidden = true;
    veDe();
    if (action === 'themDeKiemTra') xoaNhap('de');
    bao(action === 'themDeKiemTra' ? `Đã thêm đề ${body.mon} – ${khoiTen(body.khoi)}.` : 'Đã lưu thay đổi.');
  } catch (e) {
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    btn.disabled = false; btn.innerHTML = cu;
  } finally { delete f.dataset.dangGui; tai(false); }
}

function timDe(ma) { return DE.d.ds.concat(DE.d.cuaToi || []).find(x => x.ma === ma); }

function moSuaDe(ma) {
  const x = timDe(ma); if (!x) return;
  $('hopNoiDung').innerHTML = formDe(x);
  $('hopThoai').hidden = false;
  const f = $('deFormSua');
  f.onsubmit = ev => { ev.preventDefault(); guiDe(f, 'suaDeKiemTra'); };
}

async function xoaDe(ma, btn) {
  const x = timDe(ma); if (!x) return;
  if (!confirm(`Xoá đề ${x.mon} – ${khoiTen(x.khoi)}, ${x.dot}, ngày ${ngayVN(x.ngay)}?\nTệp đề và đáp án được chuyển vào thùng rác Drive (khôi phục được trong 30 ngày).`)) return;
  btn.disabled = true; tai(true);
  try {
    DE.d = await api.post('xoaDeKiemTra', { idToken: AUTH.token, ma, namHoc: $('namHoc').value }); DE.luc = Date.now();
    veDe(); bao('Đã xoá đề.');
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); btn.disabled = false; }
  finally { tai(false); }
}

async function taiDe(ma, loai, btn) {
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    const r = await api.post('taiDeKiemTra', { idToken: AUTH.token || '', ma, loai });
    const bytes = Uint8Array.from(atob(r.b64), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: r.mime }));
    const a = document.createElement('a');
    a.href = url; a.download = r.ten; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  } catch (e) {
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    if (/Không có đợt kiểm tra/.test(e.message)) moDe(true); // Hết giờ: vẽ lại theo máy chủ
  } finally { btn.disabled = false; btn.innerHTML = cu; tai(false); }
}

/** Đổi tài khoản (đăng nhập, đăng xuất, hết hạn) thì tải lại danh sách theo quyền mới. */
setInterval(() => {
  if (TK.tab === 'tabDe' && DE.d && DE.ai !== AUTH.email + '|' + AUTH.vaiTro) moDe(true);
}, 1500);
