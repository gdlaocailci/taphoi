/* =====================================================================
 * PHÂN QUYỀN NHẬP ĐIỂM – chỉ quản trị
 * Xem / thêm / xoá email quản trị (Danh_Muc cột H) và giáo viên (cột I).
 * Máy chủ kiểm tra lại vai trò quản trị qua Google ID token trước khi ghi.
 * ===================================================================== */
const QUYEN = { d: null, loc: '' };

async function moQuyen(lamMoi) {
  if (QUYEN.d && !lamMoi) { veQuyen(); return; }
  $('quyenKetQua').innerHTML = '<div class="row skeleton"></div>'.repeat(4);
  tai(true);
  try { QUYEN.d = await api.post('dsQuyen', { idToken: AUTH.token }); veQuyen(); }
  catch (e) {
    $('quyenKetQua').innerHTML = `<div class="empty">Không tải được danh sách: ${esc(e.message)}</div>`;
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
  } finally { tai(false); }
}

const tachEmail = s => String(s || '').toLowerCase().split(/[\s,;]+/).map(x => x.trim()).filter(Boolean);
const emailHopLe = e => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(e);

function veQuyen() {
  const d = QUYEN.d, toi = AUTH.email;
  const dong = (e, loai, ghiChu, khoa) => `<li><span class="q-av">${esc(e[0].toUpperCase())}</span>
      <span class="q-mail">${esc(e)}${ghiChu ? ` <em>${ghiChu}</em>` : ''}</span>
      ${khoa ? '' : `<button class="q-xoa" data-loai="${loai}" data-email="${esc(e)}" title="Xoá quyền">✕</button>`}</li>`;
  const loc = QUYEN.loc.trim().toLowerCase();
  const gv = d.gv.filter(e => !loc || e.includes(loc));
  const the = (loai, tieuDe, moTa, ds, sl) => `<section class="q-card">
      <header><h3>${tieuDe} <span class="q-dem">${sl}</span></h3><p class="muted">${moTa}</p></header>
      <form class="q-them" data-loai="${loai}">
        <input type="text" placeholder="Nhập email, nhiều email cách nhau bằng dấu phẩy" autocomplete="off" aria-label="Email ${tieuDe}">
        <button class="btn primary small" type="submit">＋ Thêm</button>
      </form>
      ${loai === 'gv' ? `<input class="q-tim" id="qTim" type="search" placeholder="🔎 Tìm email giáo viên" value="${esc(QUYEN.loc)}">` : ''}
      <ul class="q-list">${ds || '<li class="muted q-trong">Chưa có email nào.</li>'}</ul>
    </section>`;
  $('quyenKetQua').innerHTML =
    the('admin', 'Quản trị', 'Được nhập điểm và quản lý trang Phân quyền.',
      // Quản trị mặc định (Config.gs) không hiển thị; máy chủ vẫn giữ quyền cho email này
      d.admin.filter(e => !d.macDinh.includes(e)).map(e => dong(e, 'admin', e === toi ? 'bạn' : '', e === toi)).join(''),
      d.admin.filter(e => !d.macDinh.includes(e)).length)
    + the('gv', 'Giáo viên nhập điểm', 'Được nhập và lưu điểm khảo sát.',
      gv.map(e => dong(e, 'gv', '', false)).join(''), d.gv.length);

  $('quyenKetQua').querySelectorAll('.q-them').forEach(f => f.onsubmit = ev => {
    ev.preventDefault();
    const inp = f.querySelector('input');
    const ds = tachEmail(inp.value);
    if (!ds.length) { inp.focus(); return; }
    const sai = ds.filter(e => !emailHopLe(e));
    if (sai.length) { bao('Email không hợp lệ: ' + sai.join(', '), 'err'); inp.focus(); return; }
    guiQuyen('them', f.dataset.loai, ds, f.querySelector('button'));
  });
  $('quyenKetQua').querySelectorAll('.q-xoa').forEach(b => b.onclick = () => {
    const ten = b.dataset.loai === 'admin' ? 'quản trị' : 'nhập điểm';
    if (!confirm(`Xoá quyền ${ten} của ${b.dataset.email}?`)) return;
    guiQuyen('xoa', b.dataset.loai, [b.dataset.email], b);
  });
  const tim = $('qTim');
  if (tim) tim.oninput = () => {
    QUYEN.loc = tim.value;
    const pos = tim.selectionStart; veQuyen();
    const t2 = $('qTim'); t2.focus(); t2.setSelectionRange(pos, pos);
  };
}

async function guiQuyen(thaoTac, loai, emails, btn) {
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; tai(true);
  try {
    const r = await api.post('capNhatQuyen', { idToken: AUTH.token, thaoTac, loai, emails });
    QUYEN.d = r;
    veQuyen();
    const ten = loai === 'admin' ? 'quản trị' : 'giáo viên';
    if (!r.thayDoi) bao('Không có thay đổi (email đã có sẵn hoặc không có trong danh sách).', 'warn');
    else bao(thaoTac === 'them' ? `Đã thêm ${r.thayDoi} email ${ten}.` : `Đã xoá quyền ${ten}: ${emails.join(', ')}.`);
  } catch (e) {
    bao(e.message, 'err'); xuLyLoiQuyen(e.message);
    btn.disabled = false; btn.innerHTML = cu;
  } finally { tai(false); }
}

$('btnTaiQuyen').onclick = () => moQuyen(true);
