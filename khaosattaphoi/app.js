/* ===== Lớp giao tiếp API ===== */
const api = {
  async get(action, params = {}) {
    const q = new URLSearchParams({ action, key: API_KEY, ...params });
    return unwrap(await fetch(`${API_URL}?${q}`));
  },
  async post(action, body) {
    // text/plain để tránh preflight CORS với Apps Script
    return unwrap(await fetch(API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ action, key: API_KEY, ...body })
    }));
  }
};
async function unwrap(res) {
  const j = await res.json();
  if (!j.ok) throw new Error(j.error);
  return j.data;
}

/* ===== Tiện ích ===== */
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = d => (d === null || d === undefined) ? '–' : Number(d).toFixed(1);
function bao(msg, loai = 'ok') {
  $('thongBao').className = loai; $('thongBao').textContent = msg;
  setTimeout(() => $('thongBao').textContent = '', 5000);
}
const fill = (sel, arr) => sel.innerHTML = arr.map(x => `<option>${esc(x)}</option>`).join('');

let state = { dm: null, lopDangNhap: null };

/* ===== Khởi động ===== */
(async function init() {
  try {
    state.dm = await api.get('danhMuc');
    fill($('namHoc'), state.dm.namHoc);
    fill($('thang'), state.dm.thang);
    $('nguoiNhap').value = localStorage.getItem('nguoiNhap') || '';
    await taiBanDo();
  } catch (e) { bao(e.message, 'err'); }
})();

$('btnTai').onclick = taiBanDo;
$('btnQuayLai').onclick = () => { $('nhap').hidden = true; $('banDo').hidden = false; };
$('btnLuu').onclick = luu;

/* ===== Màn 1: Bản đồ ===== */
async function taiBanDo() {
  $('luoiLop').innerHTML = '<p class="muted">Đang tải…</p>';
  const ds = await api.get('banDoKhaoSat', { namHoc: $('namHoc').value, thang: $('thang').value });
  $('luoiLop').innerHTML = ds.map(l => `
    <div class="card ${l.trangThai}" data-lop="${esc(l.lop)}">
      <b>${l.uuTien ? `<span class="uu-tien">#${l.uuTien}</span> ` : ''}${esc(l.lop)}</b>
      ${l.dotTruoc ? `<small>Đợt trước: ${esc(l.dotTruoc.thang)} · ${esc(l.dotTruoc.lan)}</small>
        <div>${l.soYeu}/${l.siSoDot} HS dưới 5 (${l.tyLeYeu}%)</div>
        <small>Đã KS tháng này: ${l.lanTrongThang.length}/3${l.lanTiepTheo ? ' → ' + esc(l.lanTiepTheo) : ''}</small>`
      : '<small>Chưa có dữ liệu</small>'}
    </div>`).join('');
  document.querySelectorAll('.card.CAN_KHAO_SAT')
    .forEach(c => c.onclick = () => moLop(c.dataset.lop));
}

/* ===== Màn 2: Danh sách HS + nhập ===== */
async function moLop(lop) {
  const d = await api.get('dsHocSinh', { namHoc: $('namHoc').value, thang: $('thang').value, lop });
  state.lopDangNhap = d;
  $('tieuDeNhap').textContent = `Lớp ${d.lop} – ${$('thang').value} · ${d.lanTiepTheo}`;
  $('moTaNhap').textContent =
    `So sánh với ${d.dotTruoc.thang} · ${d.dotTruoc.lan}. ${d.hocSinh.length} học sinh cần khảo sát lại. Ô có viền đỏ là môn dưới 5 lần trước.`;
  const mon = d.mon;
  $('bangHS').innerHTML = `
    <thead><tr><th>STT</th><th>Họ và tên</th>
      ${mon.map(m => `<th>${esc(m)}<br><small>Lần trước → Lần này</small></th>`).join('')}</tr></thead>
    <tbody>${d.hocSinh.map((h, i) => `<tr>
      <td>${h.stt}</td><td>${esc(h.hoTen)}</td>
      ${mon.map(m => {
        const yeu = h.monYeu.includes(m);
        return `<td class="${yeu ? 'yeu' : ''}">
          <span class="truoc">${fmt(h.diemTruoc[m])}</span>
          <input type="number" min="0" max="10" step="0.25" data-i="${i}" data-mon="${esc(m)}"
                 ${yeu ? 'required' : 'disabled'}>
        </td>`;
      }).join('')}</tr>`).join('')}</tbody>`;
  // Đổi màu ngay khi nhập: xanh nếu đạt ≥5, đỏ nếu còn dưới 5
  $('bangHS').querySelectorAll('input').forEach(inp => inp.oninput = () => {
    const v = parseFloat(inp.value);
    inp.className = isNaN(v) ? '' : (v >= 5 ? 'tien-bo' : 'van-yeu');
  });
  $('banDo').hidden = true; $('nhap').hidden = false;
}

async function luu() {
  const d = state.lopDangNhap;
  const inputs = [...$('bangHS').querySelectorAll('input:not([disabled])')];
  const thieu = inputs.filter(x => x.value === '');
  if (thieu.length && !confirm(`Còn ${thieu.length} ô chưa nhập. Vẫn lưu?`)) return;
  const ketQua = d.hocSinh.map((h, i) => ({
    stt: h.stt, hoTen: h.hoTen,
    diem: Object.fromEntries(inputs.filter(x => +x.dataset.i === i && x.value !== '')
      .map(x => [x.dataset.mon, x.value]))
  }));
  localStorage.setItem('nguoiNhap', $('nguoiNhap').value);
  $('btnLuu').disabled = true;
  try {
    const r = await api.post('luuKetQua', {
      namHoc: $('namHoc').value, thang: $('thang').value, lan: d.lanTiepTheo,
      lop: d.lop, nguoiNhap: $('nguoiNhap').value, ketQua
    });
    bao(`✅ Đã lưu ${r.soDong} học sinh lớp ${d.lop} lúc ${r.thoiGian}.`);
    $('btnQuayLai').click(); taiBanDo();
  } catch (e) { bao(e.message, 'err'); }
  finally { $('btnLuu').disabled = false; }
}
