/* =====================================================================
 * TẢI / IN DANH SÁCH HỌC SINH CẦN KHẢO SÁT LẠI
 * - Excel (.xlsx có kẻ khung, tô màu): một trang tính cho mỗi lớp
 * - In / Lưu PDF: mỗi lớp một trang A4, có chỗ ký
 * ===================================================================== */
const XLSX_CDN = 'https://cdn.jsdelivr.net/npm/xlsx-js-style@1.2.0/dist/xlsx.bundle.js';
let xlsxDangTai = null;
function napXlsx() {
  if (window.XLSX) return Promise.resolve(window.XLSX);
  return xlsxDangTai ||= new Promise((ok, loi) => {
    const s = document.createElement('script');
    s.src = XLSX_CDN; s.onload = () => ok(window.XLSX);
    s.onerror = () => { xlsxDangTai = null; loi(new Error('Không tải được thư viện Excel. Kiểm tra kết nối mạng.')); };
    document.head.appendChild(s);
  });
}

/** Chuẩn bị dữ liệu một lớp: các em đã chọn và các môn của các em đó. */
function goiDanhSach(d) {
  // Chỉ các em được chọn làm đối tượng khảo sát lại (mặc định: các em có môn dưới 5)
  const hs = hsDaChon(d);
  const mon = (state.dm.monKS || state.dm.mon).filter(m => hs.some(h => h.diemTruoc[m] !== null && h.diemTruoc[m] !== undefined));
  return { lop: d.lop, thang: d.thang || $('thang').value, namHoc: $('namHoc').value, lan: d.lanTiepTheo, dotTruoc: d.dotTruoc, mon, hs };
}

/** Lấy danh sách của mọi lớp cần khảo sát (đã có sẵn nếu máy chủ gửi kèm). */
async function layTatCaLop() {
  const can = state.banDo.filter(l => l.trangThai === 'CAN_KHAO_SAT');
  const kq = [];
  tai(true);
  try {
    for (const l of can) {
      let d = l.hocSinh ? l : state.dsCache[khoaDot() + l.lop];
      if (!d) {
        d = await api.get('dsHocSinh', { namHoc: $('namHoc').value, thang: $('thang').value, lop: l.lop });
        state.dsCache[khoaDot() + l.lop] = d;
      }
      const L = goiDanhSach(d);
      if (L.hs.length) kq.push(L);
    }
  } finally { tai(false); }
  return kq;
}

/* ---------- Excel ---------- */
async function taiExcel(dsLop, tenTep) {
  if (!dsLop.length) { bao('Không có lớp nào cần khảo sát lại.', 'err'); return; }
  const XLSX = await napXlsx();
  const vien = { style: 'thin', color: { rgb: '94A3B8' } };
  const khung = { top: vien, bottom: vien, left: vien, right: vien };
  const S = {
    tieuDe: { font: { bold: true, sz: 14, color: { rgb: '1E3A8A' } }, alignment: { horizontal: 'center' } },
    phu: { font: { italic: true, sz: 11, color: { rgb: '475569' } }, alignment: { horizontal: 'center' } },
    dau: { font: { bold: true, color: { rgb: 'FFFFFF' } }, fill: { fgColor: { rgb: '1E3A8A' } }, alignment: { horizontal: 'center', vertical: 'center', wrapText: true }, border: khung },
    dau2: { font: { bold: true, color: { rgb: '1E3A8A' } }, fill: { fgColor: { rgb: 'DBEAFE' } }, alignment: { horizontal: 'center', vertical: 'center' }, border: khung },
    o: { border: khung, alignment: { vertical: 'center' } },
    giua: { border: khung, alignment: { horizontal: 'center', vertical: 'center' } },
    yeu: { border: khung, font: { bold: true, color: { rgb: 'DC2626' } }, fill: { fgColor: { rgb: 'FEF2F2' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    nhap: { border: khung, fill: { fgColor: { rgb: 'FFFBEB' } } },
    dat: { border: khung, font: { color: { rgb: '16A34A' }, italic: true }, fill: { fgColor: { rgb: 'F0FDF4' } }, alignment: { horizontal: 'center', vertical: 'center' } },
    ky: { font: { italic: true }, alignment: { horizontal: 'center' } },
    kyDam: { font: { bold: true }, alignment: { horizontal: 'center' } }
  };
  const wb = XLSX.utils.book_new();
  const tenDaDung = new Set();
  dsLop.forEach(L => {
    const soCot = 2 + L.mon.length * 2;
    const ws = {}; const merges = [];
    const dat = (r, c, v, s) => { ws[XLSX.utils.encode_cell({ r, c })] = { v: v ?? '', t: typeof v === 'number' ? 'n' : 's', s }; };
    const gop = (r1, c1, r2, c2) => merges.push({ s: { r: r1, c: c1 }, e: { r: r2, c: c2 } });
    dat(0, 0, 'DANH SÁCH HỌC SINH CẦN KHẢO SÁT LẠI', S.tieuDe); gop(0, 0, 0, soCot - 1);
    dat(1, 0, `Lớp ${L.lop} · ${L.thang} · ${L.lan} · Năm học ${L.namHoc}`, S.phu); gop(1, 0, 1, soCot - 1);
    dat(2, 0, `Điểm lần trước: ${L.dotTruoc.thang} · ${L.dotTruoc.lan}. Ô vàng: môn dưới 5, bắt buộc ghi. Ô trắng: môn đã đạt, ghi khi kiểm tra tính bền vững.`, S.phu); gop(2, 0, 2, soCot - 1);
    for (let c = 1; c < soCot; c++) { dat(0, c, '', S.tieuDe); dat(1, c, '', S.phu); dat(2, c, '', S.phu); }
    // Đầu bảng 2 dòng
    dat(4, 0, 'STT', S.dau); dat(5, 0, '', S.dau); gop(4, 0, 5, 0);
    dat(4, 1, 'Họ và tên', S.dau); dat(5, 1, '', S.dau); gop(4, 1, 5, 1);
    L.mon.forEach((m, i) => {
      const c = 2 + i * 2;
      dat(4, c, m, S.dau); dat(4, c + 1, '', S.dau); gop(4, c, 4, c + 1);
      dat(5, c, 'Lần trước', S.dau2); dat(5, c + 1, 'Lần này', S.dau2);
    });
    L.hs.forEach((h, k) => {
      const r = 6 + k;
      dat(r, 0, k + 1, S.giua); dat(r, 1, h.hoTen, S.o);
      L.mon.forEach((m, i) => {
        const c = 2 + i * 2, v = h.diemTruoc[m];
        if (v === null || v === undefined) { dat(r, c, '–', S.giua); dat(r, c + 1, '', S.giua); gop(r, c, r, c + 1); }
        else if (h.monYeu.includes(m)) { dat(r, c, v, S.yeu); dat(r, c + 1, '', S.nhap); }
        else { dat(r, c, v, S.dat); dat(r, c + 1, '', S.o); } // môn đã đạt: ghi nếu kiểm tra tính bền vững
      });
    });
    const rKy = 6 + L.hs.length + 2;
    const cPhai = Math.max(2, soCot - 2);
    dat(rKy, cPhai, '......, ngày ..... tháng ..... năm 20.....', S.ky); gop(rKy, cPhai, rKy, soCot - 1);
    dat(rKy + 1, 1, 'Người duyệt', S.kyDam); dat(rKy + 1, cPhai, 'Giáo viên khảo sát', S.kyDam); gop(rKy + 1, cPhai, rKy + 1, soCot - 1);
    dat(rKy + 2, 1, '(Ký, ghi rõ họ tên)', S.ky); dat(rKy + 2, cPhai, '(Ký, ghi rõ họ tên)', S.ky); gop(rKy + 2, cPhai, rKy + 2, soCot - 1);
    ws['!ref'] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rKy + 2, c: soCot - 1 } });
    ws['!merges'] = merges;
    ws['!cols'] = [{ wch: 6 }, { wch: 26 }, ...L.mon.flatMap(() => [{ wch: 11 }, { wch: 11 }])];
    ws['!rows'] = [{ hpt: 22 }, {}, {}, {}, { hpt: 20 }, { hpt: 18 }, ...L.hs.map(() => ({ hpt: 22 }))];
    let ten = L.lop.replace(/[\\/?*[\]:]/g, '-').slice(0, 31);
    while (tenDaDung.has(ten)) ten += '_';
    tenDaDung.add(ten);
    XLSX.utils.book_append_sheet(wb, ws, ten);
  });
  XLSX.writeFile(wb, tenTep);
}

/* ---------- In / Lưu PDF ---------- */
function inDanhSach(dsLop) {
  if (!dsLop.length) { bao('Không có lớp nào cần khảo sát lại.', 'err'); return; }
  const trang = dsLop.map(L => `<section class="trang">
    <h1>DANH SÁCH HỌC SINH CẦN KHẢO SÁT LẠI</h1>
    <p class="phu">Lớp <b>${esc(L.lop)}</b> · ${esc(L.thang)} · ${esc(L.lan)} · Năm học ${esc(L.namHoc)}</p>
    <p class="phu nho">Điểm lần trước: ${esc(L.dotTruoc.thang)} · ${esc(L.dotTruoc.lan)}. Điểm in đậm: môn dưới 5, bắt buộc khảo sát lại. Điểm in nghiêng: môn đã đạt, ghi khi kiểm tra tính bền vững.</p>
    <table><thead>
      <tr><th rowspan="2" style="width:7%">STT</th><th rowspan="2">Họ và tên</th>${L.mon.map(m => `<th colspan="2">${esc(m)}</th>`).join('')}</tr>
      <tr>${L.mon.map(() => '<th class="nho">Lần trước</th><th class="nho">Lần này</th>').join('')}</tr></thead>
      <tbody>${L.hs.map((h, k) => `<tr><td class="c">${k + 1}</td><td>${esc(h.hoTen)}</td>
        ${L.mon.map(m => {
          const v = h.diemTruoc[m];
          if (v === null || v === undefined) return '<td class="c" colspan="2">–</td>';
          return h.monYeu.includes(m) ? `<td class="c yeu">${fmt(v)}</td><td class="bb"></td>` : `<td class="c dat">${fmt(v)}</td><td></td>`;
        }).join('')}</tr>`).join('')}</tbody></table>
    <div class="ky"><div><b>Người duyệt</b><i>(Ký, ghi rõ họ tên)</i></div>
      <div><span>......, ngày ..... tháng ..... năm 20.....</span><b>Giáo viên khảo sát</b><i>(Ký, ghi rõ họ tên)</i></div></div>
  </section>`).join('');
  const w = window.open('', '_blank');
  if (!w) { bao('Trình duyệt đã chặn cửa sổ in. Hãy cho phép cửa sổ bật lên.', 'err'); return; }
  w.document.write(`<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>Danh sách khảo sát lại</title>
  <style>
    @page{size:A4;margin:14mm 12mm}
    body{font-family:"Times New Roman",serif;color:#000;margin:0}
    .trang{page-break-after:always;padding:4mm 0}.trang:last-child{page-break-after:auto}
    h1{font-size:15pt;text-align:center;margin:0 0 4px}
    .phu{text-align:center;margin:2px 0;font-size:12pt}.nho{font-size:10.5pt;font-style:italic}
    table{width:100%;border-collapse:collapse;margin-top:10px;font-size:12pt}
    th,td{border:1px solid #000;padding:5px 6px}
    th{background:#e5e7eb}.c{text-align:center}
    td.yeu{font-weight:bold;width:12%}
    td.dat{text-align:center;font-style:italic;color:#444}td.bb{background:#fff8dc}
    tbody tr{height:30px}
    .ky{display:flex;justify-content:space-between;margin-top:18px;font-size:12pt}
    .ky div{text-align:center;width:45%;display:flex;flex-direction:column;gap:2px}
    .ky i{font-size:11pt}.ky span{font-style:italic}
    *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
  </style></head><body>${trang}<script>window.onload=()=>setTimeout(()=>window.print(),300)<\/script></body></html>`);
  w.document.close();
}

/* ---------- Gắn nút ---------- */
async function chayNut(btn, viec) {
  const cu = btn.innerHTML;
  btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Đang chuẩn bị…';
  try { await viec(); } catch (e) { bao(e.message, 'err'); }
  finally { btn.disabled = false; btn.innerHTML = cu; }
}
const tenTepLop = L => `DS-khao-sat-lai_${L.lop}_${L.thang}_${L.lan}.xlsx`.replace(/\s+/g, '-');
const lopDaChon = () => { const L = goiDanhSach(state.lop); if (!L.hs.length) { bao('Chưa chọn học sinh nào để tải.', 'warn'); return null; } return L; };
$('btnTaiLop').onclick = e => { const L = lopDaChon(); if (L) chayNut(e.currentTarget, () => taiExcel([L], tenTepLop(L))); };
$('btnInLop').onclick = () => { const L = lopDaChon(); if (L) inDanhSach([L]); };
$('btnTaiTatCa').onclick = e => chayNut(e.currentTarget, async () => {
  const ds = await layTatCaLop();
  await taiExcel(ds, `DS-khao-sat-lai_tat-ca-lop_${$('thang').value}.xlsx`.replace(/\s+/g, '-'));
});
$('btnInTatCa').onclick = e => chayNut(e.currentTarget, async () => inDanhSach(await layTatCaLop()));
