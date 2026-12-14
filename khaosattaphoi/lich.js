/* =====================================================================
 * LỊCH KHẢO SÁT THEO TUẦN CHO THÁNG TIẾP THEO
 * Căn cứ: kết quả cộng dồn sau lần khảo sát cuối cùng của "tháng căn cứ"
 * (đợt đầu tháng + điểm các lần khảo sát lại), tính ngay trên máy từ
 * dữ liệu duLieuThongKe đã tải, không cần sửa Apps Script.
 *  - Mỗi lớp khảo sát ít nhất 1 lần trong 4 tuần.
 *  - Lớp có tỷ lệ HS dưới 5 cao được xếp 2 hoặc 3 lần (tối đa 3 lần/tháng).
 *  - Số lớp mỗi tuần được dàn đều; lớp yếu hơn được xếp sớm hơn.
 *  - Số HS dự kiến: lần 1 = cả lớp; lần 2, 3 = số HS còn dưới 5.
 * ===================================================================== */
const LICH = { kq: null };
const MAU_TUAN = {
  1: [[1], [2], [3], [4]],
  2: [[1, 3], [2, 4], [1, 4]],
  3: [[1, 2, 4], [1, 3, 4], [2, 3, 4], [1, 2, 3]]
};

function boLocLich(L, sel) {
  const thangMoi = TK.thangCoDL[TK.thangCoDL.length - 1] || '';
  L.lcThang ??= thangMoi;
  L.lcMon ??= '__chung';
  L.lc3 ??= 30; L.lc2 ??= 10;
  const so = (id, ten, v) => `<label class="field sm"><span>${ten}</span><input id="${id}" type="number" min="0" max="100" step="1" value="${v}"></label>`;
  return sel('lcThang', 'Tháng căn cứ', opt(TK.thangCoDL, L.lcThang))
    + sel('lcMon', 'Môn xét yếu', opt(dsMon(), L.lcMon))
    + so('lc3', '3 lần khi % dưới 5 ≥', L.lc3)
    + so('lc2', '2 lần khi % dưới 5 ≥', L.lc2);
}
function ganSuKienLich(L) {
  ['lc3', 'lc2'].forEach(id => {
    const o = $(id); if (!o) return;
    o.onchange = () => {
      const v = Math.max(0, Math.min(100, Number(o.value) || 0));
      L[id] = v; o.value = v;
      if (L.lc2 > L.lc3) { L.lc2 = L.lc3; $('lc2').value = L.lc3; }
      veLich();
    };
  });
}

/** Tháng kế tiếp theo thứ tự trong Danh_Muc, kèm năm dương lịch suy từ năm học. */
function thangKeTiep(thang) {
  const ds = TK.d.thang, i = ds.indexOf(thang);
  const ten = i >= 0 && i < ds.length - 1 ? ds[i + 1] : null;
  if (!ten) return { ten: null };
  const m = Number((String(ten).match(/\d+/) || [])[0]);
  const nam = (String(TK.nam || '').match(/\d{4}/g) || []).map(Number);
  let y = null;
  if (m && nam.length) y = m >= 8 ? nam[0] : (nam[1] || nam[0] + 1);
  return { ten, m, y };
}
function khoangTuan(tk) {
  const cuoi = tk.m && tk.y ? new Date(tk.y, tk.m, 0).getDate() : null;
  const p = n => String(n).padStart(2, '0');
  const mm = tk.m ? p(tk.m) : '';
  return [[1, 7], [8, 14], [15, 21], [22, cuoi]].map(([a, b]) =>
    tk.m && tk.y ? `${p(a)}/${mm} – ${p(b)}/${mm}/${tk.y}` : (b ? `Ngày ${a} – ${b}` : `Ngày ${a} – cuối tháng`));
}

/** Tính lịch: trả về { thang, tk, tuan:[[muc...]x4], lop:[...] } */
function tinhLich() {
  const L = TK.loc, mon = L.lcMon || '__chung';
  const hs = anhThang(L.lcThang);
  const theoLop = {};
  hs.forEach(h => (theoLop[h.lop] = theoLop[h.lop] || []).push(h));
  const lop = TK.d.lop.map(x => {
    const ds = theoLop[x.lop] || [];
    const siSo = ds.length;
    const yeu = ds.filter(h => yeuTheo(h.cuoi, mon)).length;
    const tyLe = siSo ? yeu / siSo * 100 : null;
    let soLan = 1;
    if (siSo && yeu) soLan = tyLe >= L.lc3 ? 3 : tyLe >= L.lc2 ? 2 : 1;
    return { lop: x.lop, khoi: x.khoi, siSo, yeu, tyLe, soLan, coDL: siSo > 0, tuan: [] };
  });
  // Xếp lớp yếu trước; cùng tỷ lệ thì lớp nhiều HS yếu hơn trước; lớp chưa có dữ liệu xếp cuối
  const thuTu = [...lop].sort((a, b) => (b.tyLe ?? -1) - (a.tyLe ?? -1) || b.yeu - a.yeu || TK.thuTuLop[a.lop] - TK.thuTuLop[b.lop]);
  const soLop = [0, 0, 0, 0, 0], soHS = [0, 0, 0, 0, 0];
  const tuan = [[], [], [], []];
  thuTu.forEach(l => {
    const hsLan = k => k === 0 ? l.siSo : l.yeu;
    let tot = null, khoaTot = null;
    MAU_TUAN[l.soLan].forEach((mau, idx) => {
      const sl = [...soLop]; mau.forEach(w => sl[w]++);
      const khoa = [Math.max(...sl.slice(1)), mau.reduce((s, w) => s + soLop[w], 0), mau[0],
        mau.reduce((s, w, k) => s + soHS[w] + hsLan(k), 0), idx];
      if (!khoaTot || nhoHon(khoa, khoaTot)) {
        tot = mau; khoaTot = khoa;
      }
    });
    tot.forEach((w, k) => {
      soLop[w]++; soHS[w] += hsLan(k) || 0;
      l.tuan.push(w);
      tuan[w - 1].push({ lop: l.lop, khoi: l.khoi, lanThu: k + 1, soLan: l.soLan, soHS: l.coDL ? hsLan(k) : null,
        tyLe: l.tyLe, yeu: l.yeu, siSo: l.siSo, coDL: l.coDL });
    });
  });
  tuan.forEach(ds => ds.sort((a, b) => TK.thuTuLop[a.lop] - TK.thuTuLop[b.lop]));
  return { thang: L.lcThang, mon, tk: thangKeTiep(L.lcThang), tuan, lop, nguong: [L.lc3, L.lc2] };
}

const nhoHon = (a, b) => { const i = a.findIndex((v, k) => v !== b[k]); return i >= 0 && a[i] < b[i]; };
const mauTyLe = t => t === null ? 'gray' : t >= TK.loc.lc3 ? 'red' : t >= TK.loc.lc2 ? 'amber' : 'green';

function veLich() {
  const kq = LICH.kq = tinhLich();
  const tenMon = kq.mon === '__chung' ? 'có ít nhất một môn dưới 5' : 'dưới 5 môn ' + kq.mon;
  if (!kq.tk.ten) {
    $('lichMoTa').textContent = '';
    $('lichKetQua').innerHTML = `<div class="empty">${esc(kq.thang)} là tháng cuối trong danh mục của năm học nên không có tháng tiếp theo để lập lịch. Hãy chọn tháng căn cứ khác.</div>`;
    $('lichLop').innerHTML = '';
    return;
  }
  const khoang = khoangTuan(kq.tk);
  const dem = n => kq.lop.filter(l => l.soLan === n).length;
  const tongLuot = kq.tuan.reduce((s, t) => s + t.length, 0);
  const tongHS = kq.tuan.flat().reduce((s, x) => s + (x.soHS || 0), 0);
  const chuaCo = kq.lop.filter(l => !l.coDL).length;
  $('lichMoTa').innerHTML = `Lịch <b>${esc(kq.tk.ten)}</b> căn cứ kết quả cộng dồn sau lần khảo sát cuối của <b>${esc(kq.thang)}</b>; HS yếu = ${esc(tenMon)}. `
    + `Số lớp mỗi tuần được dàn đều, lớp yếu hơn được xếp sớm hơn.`;
  const the = (n, t, cls = '') => `<div class="lc-stat ${cls}"><b>${n}</b><span>${t}</span></div>`;
  let h = `<div class="lc-stats">${the(kq.lop.length, 'lớp được xếp lịch')}${the(dem(3), 'lớp 3 lần', 'red')}${the(dem(2), 'lớp 2 lần', 'amber')}`
    + `${the(dem(1), 'lớp 1 lần', 'green')}${the(tongLuot, 'lượt khảo sát')}${the(tongHS.toLocaleString('vi-VN'), 'lượt HS dự kiến')}</div>`;
  if (chuaCo) h += `<p class="muted lc-note">⚠ ${chuaCo} lớp chưa có dữ liệu ${esc(kq.thang)} nên được xếp 1 lần, số HS dự kiến để trống (–).</p>`;
  h += '<div class="lc-board">' + kq.tuan.map((ds, i) => {
    const hsT = ds.reduce((s, x) => s + (x.soHS || 0), 0);
    return `<section class="lc-week"><header><h3>Tuần ${i + 1}</h3><small>${esc(khoang[i])}</small>
      <div class="lc-sum"><span>${ds.length} lớp</span><span>${hsT.toLocaleString('vi-VN')} HS</span></div></header>
      <div class="lc-items">${ds.map(x => `<div class="lc-item ${mauTyLe(x.tyLe)}" title="${esc(x.lop)}: ${x.coDL ? `${x.yeu}/${x.siSo} HS dưới 5 (${f1(x.tyLe)}%)` : 'chưa có dữ liệu'}">
        <b>${esc(x.lop)}</b><span class="lc-lan">Lần ${x.lanThu}/${x.soLan}</span><span class="lc-hs">${x.soHS ?? '–'} HS</span></div>`).join('') || '<div class="muted">Không có lớp</div>'}</div></section>`;
  }).join('') + '</div>';
  $('lichKetQua').innerHTML = h;

  const ds = [...kq.lop].sort((a, b) => (b.tyLe ?? -1) - (a.tyLe ?? -1) || b.yeu - a.yeu || TK.thuTuLop[a.lop] - TK.thuTuLop[b.lop]);
  $('lichLop').innerHTML = `<table class="tbl"><thead><tr><th>STT</th><th>Lớp</th><th>Khối</th><th>Sĩ số khảo sát</th><th>HS dưới 5</th><th>Tỷ lệ</th>
    <th>Số lần</th><th>Tuần 1</th><th>Tuần 2</th><th>Tuần 3</th><th>Tuần 4</th></tr></thead><tbody>`
    + ds.map((l, i) => `<tr><td class="num">${i + 1}</td><td><b>${esc(l.lop)}</b></td><td class="num">${esc(l.khoi)}</td>
      <td class="num">${l.coDL ? l.siSo : '–'}</td><td class="num">${l.coDL ? l.yeu : '–'}</td>
      <td class="num"><span class="pill ${mauTyLe(l.tyLe)}">${l.coDL ? f1(l.tyLe) + '%' : '–'}</span></td><td class="num"><b>${l.soLan}</b></td>`
      + [1, 2, 3, 4].map(w => { const k = l.tuan.indexOf(w); return `<td class="num">${k < 0 ? '' : `<span class="lc-dot">L${k + 1} · ${(k === 0 ? l.siSo : l.yeu) || (l.coDL ? 0 : '–')}</span>`}</td>`; }).join('')
      + '</tr>').join('') + '</tbody></table>';
}

/* ---------- Xuất Excel ---------- */
async function xuatLichExcel() {
  const kq = LICH.kq;
  if (!kq || !kq.tk.ten) { bao('Chưa có lịch để xuất.', 'err'); return; }
  const XLSX = await napXlsx();
  const vien = { style: 'thin', color: { rgb: '94A3B8' } };
  const khung = { top: vien, bottom: vien, left: vien, right: vien };
  const giua = { horizontal: 'center', vertical: 'center', wrapText: true };
  const S = {
    tieuDe: { font: { bold: true, sz: 14, color: { rgb: '1E3A8A' } }, alignment: { horizontal: 'center' } },
    phu: { font: { italic: true, sz: 11, color: { rgb: '475569' } }, alignment: { horizontal: 'center', wrapText: true } },
    dau: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1E3A8A' } }, alignment: giua, border: khung },
    tuan: { font: { bold: true, color: { rgb: '1E3A8A' } }, fill: { fgColor: { rgb: 'EFF6FF' } }, alignment: giua, border: khung },
    o: { border: khung, alignment: { vertical: 'center' } },
    giua: { border: khung, alignment: giua },
    cong: { font: { bold: true }, fill: { fgColor: { rgb: 'F1F5F9' } }, border: khung, alignment: giua },
    tong: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '334155' } }, border: khung, alignment: giua },
    red: { border: khung, alignment: giua, font: { bold: true, color: { rgb: 'DC2626' } }, fill: { fgColor: { rgb: 'FEF2F2' } } },
    amber: { border: khung, alignment: giua, font: { bold: true, color: { rgb: 'B45309' } }, fill: { fgColor: { rgb: 'FFFBEB' } } },
    green: { border: khung, alignment: giua, font: { color: { rgb: '15803D' } }, fill: { fgColor: { rgb: 'F0FDF4' } } },
    gray: { border: khung, alignment: giua, font: { color: { rgb: '64748B' } } },
    ky: { font: { italic: true }, alignment: { horizontal: 'center' } },
    kyDam: { font: { bold: true }, alignment: { horizontal: 'center' } }
  };
  const khoang = khoangTuan(kq.tk);
  const tenMon = kq.mon === '__chung' ? 'có ít nhất một môn dưới 5' : 'dưới 5 môn ' + kq.mon;
  const moTa = `Căn cứ kết quả cộng dồn sau lần khảo sát cuối ${kq.thang} – Năm học ${TK.nam}. HS yếu: ${tenMon}. `
    + `Lớp có tỷ lệ dưới 5 ≥ ${kq.nguong[0]}%: 3 lần; ≥ ${kq.nguong[1]}%: 2 lần; còn lại: 1 lần.`;
  const taoTrang = (cot, rongCot, dong, tieuDe) => {
    const ws = {}, merges = [];
    const dat = (r, c, v, s) => { ws[XLSX.utils.encode_cell({ r, c })] = { v: v ?? '', t: typeof v === 'number' ? 'n' : 's', s }; };
    const gop = (r1, c1, r2, c2) => merges.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
    const n = cot.length;
    dat(0, 0, tieuDe, S.tieuDe); gop(0, 0, 0, n - 1);
    dat(1, 0, moTa, S.phu); gop(1, 0, 1, n - 1);
    cot.forEach((t, c) => dat(3, c, t, S.dau));
    const r = dong(dat, gop, 4);
    const rKy = r + 2;
    dat(rKy, Math.max(0, n - 2), `Ngày ...... tháng ...... năm ${kq.tk.y || '......'}`, S.ky); gop(rKy, Math.max(0, n - 2), rKy, n - 1);
    dat(rKy + 1, Math.max(0, n - 2), 'NGƯỜI LẬP', S.kyDam); gop(rKy + 1, Math.max(0, n - 2), rKy + 1, n - 1);
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rKy + 1, c: n - 1 } });
    ws['!merges'] = merges;
    ws['!cols'] = rongCot.map(w => ({ wch: w }));
    ws['!rows'] = [{ hpt: 22 }, { hpt: 32 }, {}, { hpt: 30 }];
    return ws;
  };
  const tieuDe = `LỊCH KHẢO SÁT ${String(kq.tk.ten).toUpperCase()}${kq.tk.y ? ' NĂM ' + kq.tk.y : ''}`;
  const wb = XLSX.utils.book_new();

  // Trang 1: Tuần | Lớp khảo sát | Số lượng HS dự kiến khảo sát | Lần trong tháng | Căn cứ
  const ws1 = taoTrang(['Tuần', 'Lớp khảo sát', 'Số lượng học sinh dự kiến khảo sát', 'Lần trong tháng', 'Căn cứ (HS dưới 5 / sĩ số)'],
    [24, 14, 20, 14, 26], (dat, gop, r) => {
      let tong = 0;
      kq.tuan.forEach((ds, i) => {
        const r0 = r;
        ds.forEach(x => {
          dat(r, 1, x.lop, S.giua);
          dat(r, 2, x.soHS ?? '–', S.giua);
          dat(r, 3, `Lần ${x.lanThu}/${x.soLan}`, S.giua);
          dat(r, 4, x.coDL ? `${x.yeu}/${x.siSo} (${f1(x.tyLe)}%)` : 'Chưa có dữ liệu', S[mauTyLe(x.tyLe)]);
          r++;
        });
        if (!ds.length) { [1, 2, 3, 4].forEach(c => dat(r, c, '', S.giua)); r++; }
        dat(r0, 0, `Tuần ${i + 1}\n(${khoang[i]})`, S.tuan);
        for (let k = r0 + 1; k < r; k++) dat(k, 0, '', S.tuan);
        if (r - 1 > r0) gop(r0, 0, r - 1, 0);
        const hsT = ds.reduce((s, x) => s + (x.soHS || 0), 0); tong += hsT;
        dat(r, 0, `Cộng tuần ${i + 1}`, S.cong); dat(r, 1, `${ds.length} lớp`, S.cong); dat(r, 2, hsT, S.cong); dat(r, 3, '', S.cong); dat(r, 4, '', S.cong);
        r++;
      });
      dat(r, 0, 'TỔNG CẢ THÁNG', S.tong); dat(r, 1, `${kq.tuan.reduce((s, t) => s + t.length, 0)} lượt lớp`, S.tong);
      dat(r, 2, tong, S.tong); dat(r, 3, '', S.tong); dat(r, 4, '', S.tong);
      return r + 1;
    }, tieuDe);
  XLSX.utils.book_append_sheet(wb, ws1, 'Lịch theo tuần');

  // Trang 2: Tổng hợp theo lớp
  const ds = [...kq.lop].sort((a, b) => (b.tyLe ?? -1) - (a.tyLe ?? -1) || b.yeu - a.yeu || TK.thuTuLop[a.lop] - TK.thuTuLop[b.lop]);
  const ws2 = taoTrang(['STT', 'Lớp', 'Sĩ số khảo sát', 'HS dưới 5', 'Tỷ lệ dưới 5 (%)', 'Số lần trong tháng', 'Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'],
    [6, 10, 12, 10, 12, 12, 11, 11, 11, 11], (dat, gop, r) => {
      ds.forEach((l, i) => {
        dat(r, 0, i + 1, S.giua); dat(r, 1, l.lop, S.giua);
        dat(r, 2, l.coDL ? l.siSo : '–', S.giua); dat(r, 3, l.coDL ? l.yeu : '–', S.giua);
        dat(r, 4, l.coDL ? Math.round(l.tyLe * 10) / 10 : '–', S[mauTyLe(l.tyLe)]);
        dat(r, 5, l.soLan, S.giua);
        [1, 2, 3, 4].forEach(w => { const k = l.tuan.indexOf(w); dat(r, 5 + w, k < 0 ? '' : `Lần ${k + 1}: ${l.coDL ? (k === 0 ? l.siSo : l.yeu) : '–'} HS`, S.giua); });
        r++;
      });
      return r;
    }, 'TỔNG HỢP XẾP LỊCH THEO LỚP – ' + String(kq.tk.ten).toUpperCase());
  XLSX.utils.book_append_sheet(wb, ws2, 'Theo lớp');

  const tep = `Lich_khao_sat_${String(kq.tk.ten).replace(/\s+/g, '_')}_${String(TK.nam).replace(/\W+/g, '-')}.xlsx`;
  XLSX.writeFile(wb, tep);
  bao('Đã tải ' + tep, 'ok');
}
$('btnLichExcel').onclick = e => chayNut(e.currentTarget, xuatLichExcel);
