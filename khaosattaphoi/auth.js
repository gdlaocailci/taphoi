/* =====================================================================
 * ĐĂNG NHẬP GOOGLE & PHÂN QUYỀN NHẬP ĐIỂM
 * - Ai cũng xem được bản đồ, tra cứu, thống kê, lịch.
 * - Chỉ tài khoản có email trong Danh_Muc (cột H: quản trị, cột I: giáo viên)
 *   hoặc quản trị mặc định mới nhập và lưu được điểm.
 * - Web gửi Google ID token; máy chủ tự kiểm tra với Google, không tin email do web khai.
 * - Đăng nhập một lần (SSO): nếu đã đăng nhập ở trang chủ taphoi (sso-client.js lưu
 *   token ở localStorage 'HT_SSO_TOKEN'), web dùng luôn token đó, máy chủ vẫn xác minh.
 * ===================================================================== */
const AUTH = { bat: false, clientId: '', token: '', exp: 0, email: '', ten: '', vaiTro: '', suaLanCu: false, luuLich: false };
const TEN_VAI_TRO = { admin: 'Quản trị', gv: 'Giáo viên' };
const GIS_SRC = 'https://accounts.google.com/gsi/client';

/** Gọi từ app.js sau khi tải danh mục. clientId undefined = máy chủ bản cũ (chưa phân quyền). */
function khoiTaoDangNhap(clientId) {
  if (clientId === undefined) { AUTH.bat = false; veTaiKhoan(); apDungQuyen(); return; }
  AUTH.bat = true; AUTH.clientId = clientId;
  if (!clientId) { veTaiKhoan(); apDungQuyen(); return; }
  try { // Dùng lại phiên trong tab nếu token còn hạn
    const s = JSON.parse(sessionStorage.getItem('ksAuth') || 'null');
    if (s && s.exp - Date.now() > 60000) Object.assign(AUTH, s);
  } catch (e) { /* bỏ qua */ }
  veTaiKhoan(); apDungQuyen();
  thuSSO();
  const s = document.createElement('script');
  s.src = GIS_SRC; s.async = true;
  s.onload = () => {
    google.accounts.id.initialize({ client_id: clientId, callback: nhanToken, auto_select: true, cancel_on_tap_outside: true });
    veTaiKhoan();
  };
  s.onerror = () => bao('Không tải được dịch vụ đăng nhập Google. Kiểm tra kết nối mạng.', 'err');
  document.head.appendChild(s);
}

/** Lấy token SSO còn hạn từ trang chủ (bỏ qua token người dùng vừa chủ động đăng xuất trên trang này). */
function tokenSSO() {
  if (!window.HT_SSO || typeof HT_SSO.getValidToken !== 'function') return null;
  const t = HT_SSO.getValidToken();
  if (!t || t === sessionStorage.getItem('ksBoQuaSSO')) return null;
  const p = docJwt(t);
  return p && p.exp * 1000 - Date.now() > 60000 ? t : null;
}
function thuSSO() {
  const t = tokenSSO();
  if (t && t !== AUTH.token && !(AUTH.vaiTro && AUTH.exp - Date.now() > 60000)) nhanToken({ credential: t }, true);
}
const docJwt = t => { try { return JSON.parse(decodeURIComponent(escape(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))))); } catch (e) { return null; } };
// Đăng nhập / đăng xuất ở trang chủ (tab khác) thì trang này cập nhật theo
window.addEventListener('storage', e => {
  if (e.key !== 'HT_SSO_TOKEN' || !AUTH.bat || !AUTH.clientId) return;
  if (e.newValue) thuSSO();
  else if (AUTH.token && AUTH.token === e.oldValue) dangXuat(true);
});

const coQuyen = () => !AUTH.bat || (!!AUTH.vaiTro && AUTH.exp - Date.now() > 30000);

async function nhanToken(resp, quaSSO) {
  const token = resp.credential;
  const exp = ((docJwt(token) || {}).exp || 0) * 1000;
  sessionStorage.removeItem('ksBoQuaSSO');
  tai(true);
  try {
    const u = await api.post('xacThuc', { idToken: token });
    Object.assign(AUTH, { token, exp, email: u.email, ten: u.ten, vaiTro: u.vaiTro, suaLanCu: !!u.suaLanCu, luuLich: !!u.luuLich });
    sessionStorage.setItem('ksAuth', JSON.stringify({ token, exp, email: u.email, ten: u.ten, vaiTro: u.vaiTro, suaLanCu: !!u.suaLanCu, luuLich: !!u.luuLich }));
    // Không hiện thông báo quyền khi đăng nhập: vai trò đã hiện ở ô tài khoản góc trên
    if (u.vaiTro && !$('nguoiNhap').value.trim() && u.ten) $('nguoiNhap').value = u.ten;
  } catch (e) {
    if (quaSSO) sessionStorage.setItem('ksBoQuaSSO', token); // token trang chủ không dùng được: không thử lại
    else bao(e.message, 'err');
  }
  finally { tai(false); veTaiKhoan(); apDungQuyen(); }
}

function dangXuat(tuTrangChu) {
  if (typeof bktDonKhoXem === 'function') bktDonKhoXem(); // bài kiểm tra đã xem trên máy này
  if (window.google && AUTH.email) google.accounts.id.disableAutoSelect();
  // Đăng xuất trên trang này: không tự đăng nhập lại bằng token trang chủ đang giữ
  if (!tuTrangChu && AUTH.token) sessionStorage.setItem('ksBoQuaSSO', AUTH.token);
  Object.assign(AUTH, { token: '', exp: 0, email: '', ten: '', vaiTro: '', suaLanCu: false, luuLich: false });
  sessionStorage.removeItem('ksAuth');
  veTaiKhoan(); apDungQuyen();
}
function moDangNhap() {
  const t = window.HT_SSO && HT_SSO.getValidToken && HT_SSO.getValidToken();
  if (t && t !== AUTH.token && (docJwt(t) || {}).exp * 1000 - Date.now() > 60000) {
    sessionStorage.removeItem('ksBoQuaSSO'); nhanToken({ credential: t }, true); return;
  }
  if (window.google) google.accounts.id.prompt();
  else bao('Đang tải dịch vụ đăng nhập Google, thử lại sau giây lát.', 'warn');
}

function veTaiKhoan() {
  const box = $('taiKhoan');
  if (!AUTH.bat) { box.innerHTML = ''; return; }
  if (!AUTH.clientId) { box.innerHTML = '<span class="acc-chip warn" title="Quản trị cần điền GOOGLE_CLIENT_ID trong Config.gs">🔒 Chưa cấu hình đăng nhập</span>'; return; }
  if (AUTH.email && AUTH.exp > Date.now()) {
    box.innerHTML = `<span class="acc-chip ${AUTH.vaiTro ? 'ok' : 'no'}" title="${esc(AUTH.email)}">
      <span class="acc-av">${esc((AUTH.ten || AUTH.email)[0].toUpperCase())}</span>
      <span class="acc-txt"><b>${esc(AUTH.ten || AUTH.email)}</b><small>${AUTH.vaiTro ? TEN_VAI_TRO[AUTH.vaiTro] : 'Không có quyền nhập'}</small></span></span>
      <button class="btn ghost small acc-out" id="btnDangXuat">Đăng xuất</button>`;
    $('btnDangXuat').onclick = () => dangXuat();
    return;
  }
  box.innerHTML = '<div id="nutGoogle"></div>';
  if (window.google) google.accounts.id.renderButton($('nutGoogle'),
    { theme: 'outline', size: 'medium', shape: 'pill', text: 'signin_with', locale: 'vi' });
  else box.innerHTML = '<button class="btn ghost small" id="btnDangNhap">Đăng nhập Google</button>', $('btnDangNhap').onclick = moDangNhap;
}

/** Khoá / mở phần nhập điểm theo quyền. Gọi lại mỗi khi vẽ bảng nhập hoặc đổi tài khoản. */
function apDungQuyen() {
  const ok = coQuyen();
  const laQT = AUTH.vaiTro === 'admin' && AUTH.exp > Date.now();
  const nut = $('nutTabQuyen');
  if (nut) {
    nut.hidden = !laQT;
    if (!laQT && typeof QUYEN === 'object') QUYEN.d = null;
    if (!laQT && typeof TK === 'object' && TK.tab === 'tabQuyen') chuyenTab('tabKhaoSat');
  }
  document.body.classList.toggle('khoa-nhap', !ok);
  document.querySelectorAll('#bangHS input[data-mon]').forEach(i => i.disabled = !ok || !!i.closest('tr.bo') || (typeof oBiKhoa === 'function' && oBiKhoa(i)));
  if (typeof ghiChuLan === 'function' && state.lop) ghiChuLan(state.lop);
  if (typeof ganNutChamBai === 'function' && state.lop) ganNutChamBai(state.lop); // đổi tài khoản: hiện/ẩn nút Chấm bài
  const btn = $('btnLuu');
  if (btn && !btn.classList.contains('busy')) {
    btn.disabled = !ok;
    btn.innerHTML = ok ? '💾 Lưu kết quả' : '🔒 Cần quyền nhập điểm';
  }
  let note = $('ghiChuQuyen');
  if (!ok) {
    if (!note) {
      note = document.createElement('div'); note.id = 'ghiChuQuyen'; note.className = 'lock-note';
      $('bangHS').before(note);
    }
    const lyDo = !AUTH.clientId ? 'Máy chủ chưa cấu hình đăng nhập Google (GOOGLE_CLIENT_ID trong Config.gs).'
      : AUTH.email && AUTH.exp > Date.now() ? `Tài khoản <b>${esc(AUTH.email)}</b> chưa có trong danh sách tài khoản được nhập điểm. Liên hệ quản trị để được cấp quyền.`
      : AUTH.email ? 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại.'
      : 'Chỉ giáo viên được cấp quyền mới nhập được điểm. Vui lòng <b>đăng nhập Google</b> bằng email đã đăng ký với nhà trường.';
    const daDN = AUTH.email && AUTH.exp > Date.now();
    note.innerHTML = `<span>🔒 ${lyDo} Bạn vẫn xem và tải được danh sách.</span>`
      + (AUTH.clientId ? ` <button class="btn primary small" id="btnDNNhap">${daDN ? 'Đổi tài khoản' : 'Đăng nhập'}</button>` : '');
    const b = $('btnDNNhap'); if (b) b.onclick = moDangNhap;
  } else if (note) note.remove();
  // Tab Danh sách lớp: hiện/ẩn nút thêm, xoá theo quyền vừa đổi
  if (typeof LH === 'object' && LH.d && !$('tabLopHS').hidden) veLopHS();
}
/** Hết hạn token giữa chừng: báo và mời đăng nhập lại. */
function xuLyLoiQuyen(msg) {
  if (/đăng nhập/i.test(msg)) {
    if (AUTH.token) sessionStorage.setItem('ksBoQuaSSO', AUTH.token);
    Object.assign(AUTH, { exp: 0 });
    sessionStorage.removeItem('ksAuth');
    veTaiKhoan(); apDungQuyen();
    if (tokenSSO()) thuSSO(); else moDangNhap();
  }
}
setInterval(() => { if (AUTH.bat && AUTH.email && AUTH.exp && AUTH.exp < Date.now()) { veTaiKhoan(); apDungQuyen(); } }, 60000);
