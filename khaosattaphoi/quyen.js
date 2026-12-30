/* =====================================================================
 * PHÂN QUYỀN NHẬP ĐIỂM – chỉ quản trị
 * Xem / thêm / xoá email quản trị (Danh_Muc cột H) và giáo viên (cột I).
 * Máy chủ kiểm tra lại vai trò quản trị qua Google ID token trước khi ghi.
 * ===================================================================== */
const QUYEN = { d: null, loc: '', chamBai: null }; // chamBai: email GV được dùng Chấm bài AI (null = máy chủ cũ)

/* Giữ nội dung đang nhập (chưa lưu) khi giao diện được vẽ lại, ví dụ khi đổi tab. Xoá khi lưu xong. */
const NHAP_KEY = 'ks_nhap_';
function luuNhap(form, khoa) {
  const d = {};
  form.querySelectorAll('input[name],select[name],textarea[name]').forEach(i => {
    if (i.type !== 'file') d[i.name] = i.type === 'checkbox' ? i.checked : i.value;
  });
  try { sessionStorage.setItem(NHAP_KEY + khoa, JSON.stringify(d)); } catch (e) { /* hết bộ nhớ tạm: bỏ qua */ }
}
function khoiPhucNhap(form, khoa) {
  if (!form) return;
  let d = {};
  try { d = JSON.parse(sessionStorage.getItem(NHAP_KEY + khoa) || '{}'); } catch (e) { d = {}; }
  form.querySelectorAll('input[name],select[name],textarea[name]').forEach(i => {
    if (i.type === 'file' || d[i.name] === undefined) return;
    if (i.type === 'checkbox') i.checked = !!d[i.name]; else i.value = d[i.name];
  });
  form.oninput = form.onchange = () => luuNhap(form, khoa);
}
function xoaNhap(khoa) { try { sessionStorage.removeItem(NHAP_KEY + khoa); } catch (e) { /* bỏ qua */ } }

async function moQuyen(lamMoi) {
  if (QUYEN.d && !lamMoi) { veQuyen(); return; }
  $('quyenKetQua').innerHTML = '<div class="row skeleton"></div>'.repeat(4);
  tai(true);
  moMon();
  moQuyenBai();
  moQuyenThiDua();
  try {
    const [d, cb] = await Promise.all([api.post('dsQuyen', { idToken: AUTH.token }),
      api.post('dsQuyenChamBai', { idToken: AUTH.token }).catch(() => null)]); // máy chủ chưa có: ẩn ô tích
    QUYEN.d = d; QUYEN.chamBai = cb && Array.isArray(cb.emails) ? cb.emails : null;
    veQuyen();
  }
  catch (e) {
    $('quyenKetQua').innerHTML = `<div class="empty">Không tải được danh sách: ${esc(e.message)}</div>`;
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
  } finally { tai(false); }
}

const tachEmail = s => String(s || '').toLowerCase().split(/[\s,;]+/).map(x => x.trim()).filter(Boolean);
const emailHopLe = e => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(e);

function veQuyen() {
  const d = QUYEN.d, toi = AUTH.email;
  // Dòng đang sửa đã bị xoá/đổi ở nơi khác thì thoát chế độ sửa
  if (QUYEN.suaTai && !(d.tai || []).some(p => p.khoa === QUYEN.suaTai.khoa)) { QUYEN.suaTai = null; xoaNhap('q_tai'); }
  // Giáo viên: ô tích "Sửa lần đã qua" (máy chủ cũ chưa gửi d.suaLan thì không hiện)
  const suaLan = Array.isArray(d.suaLan) ? d.suaLan : null;
  const chamBai = QUYEN.chamBai;
  const dong = (e, loai, ghiChu, khoa) => `<li><span class="q-av">${esc(e[0].toUpperCase())}</span>
      <span class="q-mail">${esc(e)}${ghiChu ? ` <em>${ghiChu}</em>` : ''}</span>
      ${loai === 'gv' && suaLan ? `<label class="q-sualan" title="Cho phép bổ sung và sửa điểm các lần khảo sát đã lưu (như quản trị)">
        <input type="checkbox" data-sualan="${esc(e)}"${suaLan.includes(e) ? ' checked' : ''}> Sửa lần đã qua</label>` : ''}
      ${loai === 'gv' && chamBai ? `<label class="q-sualan" title="Cho phép dùng nút Chấm bài từ PDF (AI chấm) trên màn nhập điểm">
        <input type="checkbox" data-chambai="${esc(e)}"${chamBai.includes(e) ? ' checked' : ''}> Chấm bài AI</label>` : ''}
      ${khoa ? '' : `<button class="q-xoa" data-loai="${loai}" data-email="${esc(e)}" title="Xoá quyền">✕</button>`}</li>`;
  const loc = QUYEN.loc.trim().toLowerCase();
  const gv = d.gv.filter(e => !loc || e.includes(loc));
  const the = (loai, tieuDe, moTa, ds, sl) => `<section class="q-card">
      <header><h3>${tieuDe} <span class="q-dem">${sl}</span></h3><p class="muted">${moTa}</p></header>
      <form class="q-them" data-loai="${loai}">
        <input type="text" name="email" placeholder="Nhập email, nhiều email cách nhau bằng dấu phẩy" autocomplete="off" aria-label="Email ${tieuDe}">
        ${loai === 'tai' ? oPhamViTai() : ''}
        <button class="btn primary small" type="submit">${loai === 'tai' && QUYEN.suaTai ? '💾 Cập nhật' : '💾 Lưu'}</button>
        ${loai === 'tai' && QUYEN.suaTai ? '<button class="btn ghost small q-huy" type="button">Huỷ sửa</button>' : ''}
      </form>
      ${loai === 'gv' ? `<input class="q-tim" id="qTim" type="search" placeholder="🔎 Tìm email giáo viên" value="${esc(QUYEN.loc)}">` : ''}
      <ul class="q-list">${ds || '<li class="muted q-trong">Chưa có email nào.</li>'}</ul>
    </section>`;
  $('quyenKetQua').innerHTML =
    the('admin', 'Quản trị', 'Được nhập điểm và quản lý trang Phân quyền.' + (chamBai ? ' Luôn được dùng Chấm bài AI.' : ''),
      // Quản trị mặc định (Config.gs) không hiển thị; máy chủ vẫn giữ quyền cho email này
      d.admin.filter(e => !d.macDinh.includes(e)).map(e => dong(e, 'admin', e === toi ? 'bạn' : '', e === toi)).join(''),
      d.admin.filter(e => !d.macDinh.includes(e)).length)
    + the('gv', 'Giáo viên nhập điểm', 'Được nhập và lưu điểm khảo sát.' + (suaLan ? ' Tích "Sửa lần đã qua" để cho bổ sung, sửa điểm các lần đã lưu.' : '')
      + (chamBai ? ' Tích "Chấm bài AI" để hiện nút Chấm bài từ PDF cho email đó.' : ''),
      gv.map(e => dong(e, 'gv', '', false)).join(''), d.gv.length)
    // Máy chủ cũ chưa gửi d.tai thì không hiện thẻ này
    + (Array.isArray(d.tai) ? the('tai', 'Email được tải đề', 'Chỉ dùng cho đề chọn hình thức tải "Email được chỉ định tải đề". Không gồm quyền nhập điểm. Mỗi dòng là một phạm vi môn, khối, ngày thi; để trống là tất cả.',
      d.tai.map(dongTai).join(''), d.tai.length) : '');

  $('quyenKetQua').querySelectorAll('.q-them').forEach(f => f.onsubmit = ev => {
    ev.preventDefault();
    const inp = f.querySelector('input');
    const ds = tachEmail(inp.value);
    if (!ds.length) { inp.focus(); return; }
    const sai = ds.filter(e => !emailHopLe(e));
    if (sai.length) { bao('Email không hợp lệ: ' + sai.join(', '), 'err'); inp.focus(); return; }
    const pv = f.dataset.loai === 'tai'
      ? { mon: f.elements.mon.value.trim(), khoi: f.elements.khoi.value, ngay: f.elements.ngay.value } : {};
    if (f.dataset.loai === 'tai' && QUYEN.suaTai) { suaTai(QUYEN.suaTai, ds, pv, f.querySelector('button[type="submit"]')); return; }
    guiQuyen('them', f.dataset.loai, ds, f.querySelector('button'), pv);
  });
  $('quyenKetQua').querySelectorAll('.q-xoa:not(.q-sua)').forEach(b => b.onclick = () => {
    const ten = { admin: 'quản trị', gv: 'nhập điểm', tai: 'tải đề' }[b.dataset.loai];
    if (!confirm(`Xoá quyền ${ten} của ${b.dataset.email}${b.dataset.pv ? ' (' + b.dataset.pv + ')' : ''}?`)) return;
    guiQuyen('xoa', b.dataset.loai, [b.dataset.email], b, b.dataset.khoa ? { khoa: [b.dataset.khoa] } : {});
  });
  $('quyenKetQua').querySelectorAll('[data-sualan]').forEach(cb => cb.onchange = () =>
    guiQuyen(cb.checked ? 'them' : 'xoa', 'sualan', [cb.dataset.sualan], cb.closest('label')));
  $('quyenKetQua').querySelectorAll('[data-chambai]').forEach(cb => cb.onchange = () =>
    guiQuyenChamBai(cb.checked ? 'them' : 'xoa', cb.dataset.chambai, cb));
  $('quyenKetQua').querySelectorAll('.q-them').forEach(f => khoiPhucNhap(f, 'q_' + f.dataset.loai));
  $('quyenKetQua').querySelectorAll('.q-sua').forEach(b => b.onclick = () => batSuaTai(b.dataset.khoa));
  const huy = $('quyenKetQua').querySelector('.q-huy');
  if (huy) huy.onclick = () => { QUYEN.suaTai = null; xoaNhap('q_tai'); veQuyen(); };
  const tim = $('qTim');
  if (tim) tim.oninput = () => {
    QUYEN.loc = tim.value;
    const pos = tim.selectionStart; veQuyen();
    const t2 = $('qTim'); t2.focus(); t2.setSelectionRange(pos, pos);
  };
}

/* Email tải đề: mỗi dòng một phạm vi { email, mon, khoi, ngay, khoa }; ô rỗng = tất cả.
 * Máy chủ cũ trả chuỗi email: coi như tải được tất cả. */
const moTaPhamVi = p => [p.mon || 'Mọi môn', p.khoi ? 'Khối ' + p.khoi : 'Mọi khối', p.ngay ? p.ngay.split('-').reverse().join('/') : 'Mọi ngày'].join(' · ');
function dongTai(p) {
  if (typeof p === 'string') p = { email: p };
  const pv = moTaPhamVi(p);
  const dangSua = QUYEN.suaTai && p.khoa && QUYEN.suaTai.khoa === p.khoa;
  return `<li${dangSua ? ' class="q-dang-sua"' : ''}><span class="q-av">${esc(p.email[0].toUpperCase())}</span>
      <span class="q-mail">${esc(p.email)} <em class="q-pv">${esc(pv)}</em></span>
      ${p.khoa ? `<button class="q-xoa q-sua" type="button" data-khoa="${esc(p.khoa)}" title="Sửa dòng này">✎</button>` : ''}
      <button class="q-xoa" data-loai="tai" data-email="${esc(p.email)}" data-khoa="${esc(p.khoa || '')}" data-pv="${esc(pv)}" title="Xoá dòng này">✕</button></li>`;
}
function oPhamViTai() {
  const mon = typeof DE_MON_GOI_Y !== 'undefined' ? DE_MON_GOI_Y : [];
  return `<input type="text" name="mon" list="qMonTai" maxlength="40" placeholder="Môn (trống = tất cả)" autocomplete="off" aria-label="Môn được tải">
    <datalist id="qMonTai">${mon.map(m => `<option value="${esc(m)}">`).join('')}</datalist>
    <select name="khoi" aria-label="Khối được tải"><option value="">Mọi khối</option>${['1', '2', '3', '4', '5'].map(k => `<option value="${k}">Khối ${k}</option>`).join('')}</select>
    <input type="date" name="ngay" aria-label="Ngày thi (trống = mọi ngày)" title="Ngày thi (để trống = mọi ngày)">`;
}

/* Sửa một dòng tải đề: đưa dữ liệu dòng lên ô nhập (qua bản nháp để giữ khi vẽ lại), nút Lưu thành Cập nhật. */
function batSuaTai(khoa) {
  const p = (QUYEN.d.tai || []).find(x => x.khoa === khoa);
  if (!p) return;
  QUYEN.suaTai = p;
  try { sessionStorage.setItem(NHAP_KEY + 'q_tai', JSON.stringify({ email: p.email, mon: p.mon || '', khoi: p.khoi || '', ngay: p.ngay || '' })); } catch (e) { /* bỏ qua */ }
  veQuyen();
  const o = $('quyenKetQua').querySelector('.q-them[data-loai="tai"] input[name="email"]');
  if (o) { o.scrollIntoView({ block: 'center', behavior: 'smooth' }); o.focus(); }
}
/* Thêm phạm vi mới trước rồi mới xoá dòng cũ: lỗi giữa chừng thì cùng lắm thừa một dòng, không mất quyền. */
async function suaTai(cu, emails, pv, btn) {
  const khoa = e => [e, pv.mon.replace(/\|/g, ' ').trim().slice(0, 40), pv.khoi, pv.ngay].join('|');
  const giuCu = emails.some(e => khoa(e) === cu.khoa);
  if (giuCu && emails.length === 1) { bao('Không có thay đổi.', 'warn'); return; }
  const nhan = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    let r = await api.post('capNhatQuyen', { idToken: AUTH.token, thaoTac: 'them', loai: 'tai', emails, ...pv });
    if (!giuCu) r = await api.post('capNhatQuyen', { idToken: AUTH.token, thaoTac: 'xoa', loai: 'tai', emails: [cu.email], khoa: [cu.khoa] });
    QUYEN.d = r; QUYEN.suaTai = null; xoaNhap('q_tai');
    veQuyen();
    bao(`Đã cập nhật quyền tải đề: ${emails.join(', ')} (${moTaPhamVi(pv)}).`);
  } catch (e) {
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    btn.disabled = false; btn.innerHTML = nhan;
    moQuyen(true); // nạp lại để thấy đúng trạng thái nếu đã thêm xong mà chưa xoá được dòng cũ
  } finally { tai(false); }
}

async function guiQuyen(thaoTac, loai, emails, btn, them = {}) {
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    const r = await api.post('capNhatQuyen', { idToken: AUTH.token, thaoTac, loai, emails, ...them });
    QUYEN.d = r;
    if (thaoTac === 'them') xoaNhap('q_' + loai);
    veQuyen();
    const ten = { admin: 'quản trị', gv: 'giáo viên', tai: 'tải đề', sualan: 'sửa lần đã qua' }[loai];
    if (!r.thayDoi) bao('Không có thay đổi (email đã có sẵn hoặc không có trong danh sách).', 'warn');
    else bao(thaoTac === 'them' ? `Đã thêm ${r.thayDoi} email ${ten}.` : `Đã xoá quyền ${ten}: ${emails.join(', ')}.`);
  } catch (e) {
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    btn.disabled = false; btn.innerHTML = cu;
    if (loai === 'sualan') veQuyen(); // vẽ lại ô tích về trạng thái cũ, gắn lại sự kiện
  } finally { tai(false); }
}

/* Tích / bỏ tích quyền Chấm bài AI cho một email giáo viên (lưu ở máy chủ, xem ChamBaiPDF.gs). */
async function guiQuyenChamBai(thaoTac, email, cb) {
  cb.disabled = true; tai(true);
  try {
    const r = await api.post('capNhatQuyenChamBai', { idToken: AUTH.token, thaoTac, emails: [email] });
    QUYEN.chamBai = r.emails;
    bao(thaoTac === 'them' ? `Đã cho ${email} dùng Chấm bài AI.` : `Đã bỏ quyền Chấm bài AI của ${email}.`);
  } catch (e) { bao(e.message, 'err'); xuLyLoiQuyen(e.message); }
  finally { tai(false); veQuyen(); } // vẽ lại theo dữ liệu máy chủ (lỗi thì ô tích trở về như cũ)
}

/* ---------- Danh mục môn khảo sát ---------- */
async function moMon() {
  $('monKetQua').innerHTML = '<div class="row skeleton"></div>'.repeat(2);
  try { QUYEN.mon = await api.post('dsMon', { idToken: AUTH.token }); veMon(); }
  catch (e) { $('monKetQua').innerHTML = `<div class="empty">Không tải được danh mục môn: ${esc(e.message)}</div>`; }
}
function veMon() {
  const d = QUYEN.mon, ds = d.mon, dang = ds.filter(m => !m.ngung).length;
  $('monKetQua').innerHTML = `<section class="q-card">
    <header><h3>Môn khảo sát <span class="q-dem">${dang}/${ds.length} đang khảo sát</span></h3>
      <p class="muted">Tối đa ${d.toiDa} môn. Thứ tự dưới đây là thứ tự cột điểm trong DaTa.</p></header>
    <form class="q-them" id="monThem">
      <input type="text" name="ten" maxlength="40" placeholder="Tên môn mới, ví dụ: Tin học" autocomplete="off" aria-label="Tên môn mới" ${ds.length >= d.toiDa ? 'disabled' : ''}>
      <button class="btn primary small" type="submit" ${ds.length >= d.toiDa ? 'disabled' : ''}>💾 Lưu môn</button>
    </form>
    <ul class="q-list mon-list">${ds.map((m, i) => `<li class="${m.ngung ? 'ngung' : ''}">
      <span class="q-av">${i + 1}</span>
      <span class="q-mail"><b>${esc(m.ten)}</b> <em class="${m.ngung ? 'off' : 'on'}">${m.ngung ? 'Ngừng khảo sát' : 'Đang khảo sát'}</em>
        <small>${m.soDiem ? m.soDiem.toLocaleString('vi-VN') + ' điểm đã lưu' : 'Chưa có điểm'}${m.coCot ? '' : ' · chưa có cột trong DaTa'}</small></span>
      <button class="btn ghost small mon-bt" data-tt="${m.ngung ? 'molai' : 'ngung'}" data-ten="${esc(m.ten)}">${m.ngung ? '▶ Mở lại' : 'Ngừng'}</button>
      ${m.soDiem ? '' : `<button class="q-xoa mon-bt" data-tt="xoa" data-ten="${esc(m.ten)}" title="Xoá hẳn (môn chưa có điểm)">✕</button>`}
    </li>`).join('')}</ul></section>`;
  $('monThem').onsubmit = ev => {
    ev.preventDefault();
    const inp = ev.target.querySelector('input'), ten = inp.value.trim();
    if (!ten) { inp.focus(); return; }
    if (!confirm(`Thêm môn "${ten}"?\nHệ thống sẽ ghi vào Danh_Muc cột F và chèn cột "${ten}" vào DaTa ngay sau môn cuối.`)) return;
    guiMon('them', ten, ev.target.querySelector('button'));
  };
  khoiPhucNhap($('monThem'), 'mon');
  $('monKetQua').querySelectorAll('.mon-bt').forEach(b => b.onclick = () => {
    const ten = b.dataset.ten, tt = b.dataset.tt;
    const hoi = { ngung: `Ngừng khảo sát môn "${ten}"?\nDữ liệu cũ vẫn giữ nguyên để thống kê.`, molai: `Mở lại khảo sát môn "${ten}"?`,
      xoa: `Xoá hẳn môn "${ten}" (chưa có điểm)?\nCột "${ten}" trong DaTa cũng bị xoá.` }[tt];
    if (confirm(hoi)) guiMon(tt, ten, b);
  });
}
async function guiMon(thaoTac, ten, btn) {
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    QUYEN.mon = await api.post('capNhatMon', { idToken: AUTH.token, thaoTac, ten });
    if (thaoTac === 'them') xoaNhap('mon');
    veMon();
    const viec = { them: 'Đã thêm môn', ngung: 'Đã ngừng khảo sát môn', molai: 'Đã mở lại khảo sát môn', xoa: 'Đã xoá môn' }[thaoTac];
    bao(`${viec} "${ten}". Tải lại trang (F5) để các màn hình khác cập nhật.`);
  } catch (e) {
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    btn.disabled = false; btn.innerHTML = cu;
  } finally { tai(false); }
}

$('btnTaiQuyen').onclick = () => moQuyen(true);
