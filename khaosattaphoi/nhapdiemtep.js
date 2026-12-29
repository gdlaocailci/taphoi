/* =====================================================================
 * NHẬP ĐIỂM TỪ TỆP WORD, EXCEL
 * Trên màn nhập điểm của một lớp: chọn tệp bảng kết quả (.docx, .xlsx, .xls) → tìm cột họ tên, cột điểm
 * → bảng đối chiếu để giáo viên duyệt → điền vào cột "Lần này" của đúng môn, đúng học sinh.
 * Đọc ngay trên trình duyệt: không dùng AI, không gửi tệp đi đâu. Điểm chỉ được ghi khi bấm "Lưu kết quả".
 * Dùng chung: cbBoDau, cbKhop (chambai.js), napXlsx (taids.js), boChon, oBiKhoa, docDiem (app.js).
 * ===================================================================== */
const NT = { d: null, ten: '', bang: [], toanVan: '', b: null, cot: -1, mon: '', dong: [], ghiDe: false, luot: 0 };
const NT_TOI_DA_MB = 20;

/* ---------- 1. Đọc tệp thành { bang: [{ ten, truoc, dong: [[ô]] }], toanVan } ---------- */
/** Lấy một tệp con trong .docx (zip): đọc mục lục ở cuối tệp, giải nén bằng DecompressionStream của trình duyệt. */
async function ntGiaiNen(buf, ten) {
  const v = new DataView(buf), u = new Uint8Array(buf), td = new TextDecoder();
  let p = buf.byteLength - 22;
  while (p >= 0 && v.getUint32(p, true) !== 0x06054b50) p--;
  if (p < 0) throw new Error('Tệp Word bị hỏng hoặc không đúng định dạng .docx.');
  let n = v.getUint16(p + 10, true), o = v.getUint32(p + 16, true);
  for (; n > 0; n--) {
    const dai = v.getUint16(o + 28, true);
    if (td.decode(u.subarray(o + 46, o + 46 + dai)) === ten) {
      const dau = v.getUint32(o + 42, true), than = dau + 30 + v.getUint16(dau + 26, true) + v.getUint16(dau + 28, true);
      const nen = u.subarray(than, than + v.getUint32(o + 20, true));
      if (v.getUint16(o + 10, true) === 0) return td.decode(nen);
      if (!window.DecompressionStream) throw new Error('Trình duyệt quá cũ, hãy cập nhật Chrome/Edge/Safari rồi thử lại.');
      return new Response(new Blob([nen]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    o += 46 + dai + v.getUint16(o + 30, true) + v.getUint16(o + 32, true);
  }
  throw new Error('Tệp Word không có nội dung đọc được.');
}
const NT_BO = ['del', 'moveFrom', 'Fallback', 'tbl']; // chữ đã xoá (theo dõi thay đổi), bản lặp của khung chữ, bảng lồng
function ntChu(e) {
  let s = '';
  for (const c of e.children) {
    const t = c.localName;
    if (NT_BO.includes(t)) continue;
    s += t === 't' ? c.textContent : t === 'br' || t === 'cr' ? '\n' : t === 'tab' ? ' ' : t === 'p' ? (s ? '\n' : '') + ntChu(c) : ntChu(c);
  }
  return s;
}
/** Phần tử con tên ten, bỏ qua lớp vỏ (điều khiển nội dung sdt, ins...). */
const ntCon = (e, ten) => [...e.children].flatMap(c => c.localName === ten ? [c] : ['sdt', 'sdtContent', 'customXml', 'ins'].includes(c.localName) ? ntCon(c, ten) : []);
const ntThuoc = (e, ...duong) => { for (const t of duong) { e = e && [...e.children].find(c => c.localName === t); } return e; };
const ntVal = e => e ? [...e.attributes].find(a => a.localName === 'val')?.value : undefined;
/** Bảng Word → lưới ô; ô gộp ngang/dọc được chép chữ sang mọi vị trí nó chiếm. */
function ntLuoiWord(tbl) {
  const luoi = [];
  ntCon(tbl, 'tr').forEach((tr, r) => {
    const dong = Array(+ntVal(ntThuoc(tr, 'trPr', 'gridBefore')) || 0).fill('');
    ntCon(tr, 'tc').forEach(tc => {
      const gop = ntThuoc(tc, 'tcPr', 'vMerge'), noi = gop && ntVal(gop) !== 'restart';
      const chu = noi && r ? luoi[r - 1][dong.length] ?? '' : ntChu(tc).trim();
      for (let k = Math.min(60, +ntVal(ntThuoc(tc, 'tcPr', 'gridSpan')) || 1); k > 0; k--) dong.push(chu);
    });
    luoi.push(dong);
  });
  return luoi;
}
async function ntDocWord(buf) {
  const xml = new DOMParser().parseFromString(await ntGiaiNen(buf, 'word/document.xml'), 'application/xml');
  if (xml.getElementsByTagName('parsererror').length) throw new Error('Không đọc được nội dung tệp Word.');
  const bang = []; let chu = '';
  (function duyet(e) {
    for (const c of e.children) {
      if (NT_BO.slice(0, 3).includes(c.localName)) continue;
      if (c.localName === 'p') chu += ntChu(c) + '\n';
      else if (c.localName === 'tbl') {
        const dong = ntLuoiWord(c);
        bang.push({ ten: `Bảng ${bang.length + 1}`, truoc: chu, dong });
        chu += dong.map(d => d.join(' | ')).join('\n') + '\n';
        // bảng nằm trong ô của bảng khung (bố cục)
        ntCon(c, 'tr').forEach(tr => ntCon(tr, 'tc').forEach(tc => ntCon(tc, 'tbl').forEach(t => duyet({ children: [t] }))));
      } else duyet(c);
    }
  })(xml.documentElement);
  return { bang, toanVan: chu };
}
async function ntDocExcel(buf) {
  const XLSX = await napXlsx();
  let wb;
  try { wb = XLSX.read(buf, { type: 'array' }); } catch (e) { throw new Error('Không đọc được tệp Excel (tệp hỏng hoặc có mật khẩu).'); }
  const bang = wb.SheetNames.map(ten => {
    const ws = wb.Sheets[ten], dong = [];
    if (!ws || !ws['!ref']) return null;
    const v = XLSX.utils.decode_range(ws['!ref']), R = Math.min(v.e.r, 2000), C = Math.min(v.e.c, 80);
    for (let r = 0; r <= R; r++) for (let c = 0; c <= C; c++) {
      const o = ws[XLSX.utils.encode_cell({ r, c })];
      // Ô số: lấy giá trị thật, không lấy chữ hiển thị (có thể đã bị Excel làm tròn)
      (dong[r] ||= [])[c] = !o || o.v === undefined ? '' : o.t === 'n' ? String(Math.round(o.v * 1e4) / 1e4) : String(o.v).trim();
    }
    (ws['!merges'] || []).forEach(m => {
      for (let r = m.s.r; r <= Math.min(m.e.r, R); r++) for (let c = m.s.c; c <= Math.min(m.e.c, C); c++) dong[r][c] = dong[m.s.r][m.s.c];
    });
    return { ten, truoc: ten + '\n', dong };
  }).filter(Boolean);
  return { bang, toanVan: '' };
}

/* ---------- 2. Tìm cột họ tên, cột điểm, môn, lớp ---------- */
const ntTu = s => ` ${String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `; // giữ dấu, cách đều
const NT_LA_TEN = /^(ho va ten|ho ten|ho dem|ho va dem|ho lot|ten hoc sinh|ten hs|hoc sinh)\b/;
const NT_KHONG_DIEM = /^(stt|tt|so tt|so thu tu|lop|trang|ma|sbd|nhan xet|ghi chu|muc|xep loai|loi)\b|ngay sinh|nam sinh|gioi tinh|tin cay|chenh lech|can xem/;

/** Tìm hàng đầu bảng; trả về { cotTen: [], nhan: [nhãn từng cột], dau: hàng dữ liệu đầu tiên } hoặc null. */
function ntDauBang(dong) {
  for (let r = 0; r < Math.min(dong.length, 40); r++) {
    const o = dong[r].map(cbBoDau);
    let c0 = o.findIndex(s => s.length <= 40 && NT_LA_TEN.test(s));
    if (c0 < 0 || new Set(o.filter(Boolean)).size < 2) continue;
    const cotTen = [c0];
    // Họ và tên tách hai cột ("Họ đệm" | "Tên") hoặc một tiêu đề gộp trên hai cột
    while (o[c0 + 1] !== undefined && (o[c0 + 1] === 'ten' || o[c0 + 1] === o[cotTen[0]])) cotTen.push(++c0);
    // Đầu bảng có thể nhiều hàng: hàng tiếp theo còn lặp nhãn cột tên (ô gộp dọc) hoặc để trống cột tên
    let dau = r + 1;
    while (dau < dong.length && cotTen.every(c => !dong[dau][c] || dong[dau][c] === dong[r][c])) dau++;
    const nhan = dong[r].map((_, c) => [...new Set(dong.slice(r, dau).map(d => d[c]).filter(Boolean))].join(' · ').replace(/\s+/g, ' '));
    return { cotTen, nhan, dau, r };
  }
  return null;
}
/** Điểm trong ô: "6,5 (*)", "8,5/10", "7 điểm". diem = null nếu trống hoặc không phải điểm; sao = tệp đánh dấu (*). */
function ntDiem(o) {
  const s = String(o ?? '').split('\n')[0], sao = s.includes('*');
  const m = /^(\d{1,2}(?:[.,]\d+)?)\s*(?:đ|điểm|\/\s*10(?:[.,]0+)?)?\.?$/i.exec(s.replace(/\(?\*+\)?/g, '').replace(/\s+/g, ' ').trim());
  return { diem: m ? docDiem(m[1]) : null, sao };
}
/** Thang điểm ghi ở tiêu đề cột "Tổng điểm (10đ)", không có thì tìm "Tổng điểm: 6,5/10" trong văn bản. */
function ntThang(nhan) {
  const m = /(\d+(?:[.,]\d+)?)\s*(?:đ|điểm)(?!\p{L})/iu.exec(nhan) || /thang\s*(?:điểm\s*)?(\d+)/i.exec(nhan)
    || (/tổng/i.test(nhan) && /tổng điểm[^\n/]{0,25}\/\s*(\d+)/i.exec(NT.toanVan));
  return m ? docDiem(m[1]) : null;
}
/** Các cột có thể là cột điểm, hợp nhất đứng đầu. */
function ntCotDiem(b, mon) {
  const dsMon = state.dm.monKS || state.dm.mon, coMon = (t, m) => ntTu(t).includes(ntTu(m));
  return b.dau.nhan.map((nhan, c) => {
    const n = cbBoDau(nhan);
    if (b.dau.cotTen.includes(c) || NT_KHONG_DIEM.test(n)) return null;
    const so = b.dong.slice(b.dau.dau).filter(d => ntDiem(d[c]).diem !== null).length;
    if (!so) return null;
    let uuTien = 0;
    if (/\btong\b/.test(n)) uuTien += 60; else if (/\bdiem\b/.test(n)) uuTien += 30;
    if (/lan nay|gv cham/.test(n)) uuTien += 40;
    if (/lan truoc|\bcau\b|trinh bay|\btru\b/.test(n)) uuTien -= 60;
    if (mon && coMon(nhan, mon)) uuTien += 100;
    else if (dsMon.some(m => coMon(nhan, m))) uuTien -= 100;
    const thang = ntThang(nhan);
    if (thang === 10) uuTien += 5; else if (thang) uuTien -= 50;
    return { c, nhan: nhan || `Cột ${c + 1}`, uuTien, thang };
  }).filter(Boolean).sort((a, b2) => b2.uuTien - a.uuTien || a.c - b2.c);
}
/** Đoán môn: "môn X" ở tiêu đề → tên tệp → tiêu đề cột. Không chắc (nhiều môn hoặc không thấy) thì trả '' để giáo viên chọn. */
function ntDoanMon(b) {
  const ds = state.dm.monKS || state.dm.mon, bd = s => ` ${cbBoDau(s)} `;
  const thu = [m => ntTu(b.tieuDe).includes(' môn' + ntTu(m)), m => bd(NT.ten).includes(bd(m)), m => ntTu(b.dau.nhan.join(' ')).includes(ntTu(m)), m => ntTu(b.tieuDe).includes(ntTu(m))];
  for (const f of thu) { const co = ds.filter(f); if (co.length === 1) return co[0]; if (co.length) return ''; }
  return '';
}
const ntMaLop = s => cbBoDau(s).replace(/ /g, '');
/** Các lớp ghi ở tiêu đề hoặc tên tệp ("Lớp: 3B1", "Toan_3B1"). */
function ntLopTrongTep(b) {
  const t = cbBoDau(b.tieuDe), ds = [...t.matchAll(/\blop (\d{1,2} ?[a-z] ?\d{0,2})\b/g), ...cbBoDau(NT.ten + ' ' + b.ten).matchAll(/\b(\d{1,2}[a-z]\d{0,2})\b/g)];
  return [...new Set(ds.map(m => ntMaLop(m[1])))];
}

/* ---------- 3. Khớp học sinh ---------- */
/** Mỗi dòng: { ten, diem, sao, tho, idx, muc: dung|dau|gan|khong, nghi, ungVien, tay }. Mỗi em chỉ gán cho MỘT dòng.
 *  nghi: vì sao phải kiểm tra tên; ungVien: các em có thể là chủ dòng; tay: giáo viên đã tự tích/bỏ tích. */
const ntTenGoc = s => ntTu(String(s || '').replace(/\([^)]*\)/g, ' ')); // bỏ phần ghi thêm trong ngoặc: "Nguyễn Văn A (B)"
function ntLapDong(b, cot) {
  const ds = NT.d.hocSinh, dung = new Set();
  const dong = b.dong.slice(b.dau.dau).map(o => ({
    ten: [...new Set(b.dau.cotTen.map(c => (o[c] || '').replace(/\s+/g, ' ').trim()))].filter(Boolean).join(' '),
    tho: o[cot] || '', ...ntDiem(o[cot]), idx: -1, muc: 'khong'
  })).filter(x => /\p{L}/u.test(x.ten) || x.diem !== null && !x.ten);
  // Lượt 1: đúng từng chữ, từng dấu. Lượt 2: chỉ khác dấu hoặc gần giống, chỉ xét các em chưa có ở lượt 1
  dong.forEach(x => {
    if (!x.ten) return;
    const co = ds.flatMap((h, i) => ntTu(h.hoTen) === ntTu(x.ten) ? [i] : []);
    if (co.length === 1) { x.idx = co[0]; x.muc = 'dung'; dung.add(co[0]); }
    else if (co.length) { x.ungVien = co; x.nghi = `Lớp có ${co.length} em trùng tên này, chọn đúng em`; }
  });
  const con = ds.map((h, i) => ({ hoTen: h.hoTen, i })).filter(h => !dung.has(h.i));
  dong.forEach(x => {
    if (x.idx >= 0 || x.ungVien || !x.ten) return;
    const k = cbKhop(x.ten, con);
    if (k >= 0) { x.idx = con[k].i; x.muc = cbBoDau(x.ten) === cbBoDau(con[k].hoTen) ? 'dau' : 'gan'; }
    if (x.muc === 'gan') x.nghi = 'Tên gần giống, kiểm tra rồi tích chọn';
  });
  // Nhiều dòng cùng khớp một em: không gán dòng nào, để giáo viên chọn
  const nhom = new Map();
  dong.forEach(x => { if (x.idx >= 0) nhom.set(x.idx, [...(nhom.get(x.idx) || []), x]); });
  nhom.forEach((ds2, i) => {
    const anhEm = ds.flatMap((h, k) => k !== i && ntTenGoc(h.hoTen) === ntTenGoc(ds[i].hoTen) ? [k] : []);
    if (ds2.length > 1) ds2.forEach(x => {
      x.idx = -1; x.muc = 'khong'; x.ungVien = [i, ...anhEm];
      x.nghi = `${ds2.length} dòng cùng khớp ${ds[i].hoTen}, chọn đúng em cho từng dòng`;
    });
    // Lớp có "A" và "A (ghi thêm)" mà tệp chỉ ghi một "A": chưa chắc là em nào
    else if (anhEm.some(k => !nhom.has(k))) { ds2[0].muc = 'gan'; ds2[0].nghi = `Lớp còn em ${anhEm.map(k => ds[k].hoTen).join(', ')}, kiểm tra đúng em rồi tích chọn`; }
  });
  return dong.filter(x => x.idx >= 0 || x.ungVien || x.diem !== null); // bỏ dòng ký tên, ghi chú cuối bảng
}

/* ---------- 4. Hộp thoại ---------- */
function ganNutNhapTep() {
  if ($('btnNhapTep')) return;
  const b = document.createElement('button');
  b.id = 'btnNhapTep'; b.className = 'btn ghost small'; b.textContent = '📥 Nhập điểm từ tệp';
  b.title = 'Lấy điểm từ bảng kết quả Word hoặc Excel';
  b.onclick = () => moNhapTep(state.lop);
  $('chonBar').appendChild(b);
}
function moNhapTep(d) {
  if (!d) return;
  if (CB.ban) { bao('AI đang chấm bài, chờ xong rồi nhập điểm từ tệp.', 'warn'); return; }
  Object.assign(NT, { d, ten: '', bang: [], toanVan: '', b: null, cot: -1, mon: '', dong: [], ghiDe: false });
  $('hopNoiDung').innerHTML = `<h3>📥 Nhập điểm từ tệp · Lớp ${esc(d.lop)} · ${esc(d.thang || $('thang').value)} · ${esc(d.lanTiepTheo)}</h3>
    <p class="muted">Chọn tệp Word hoặc Excel có bảng gồm cột họ tên và cột điểm. Tệp được đọc ngay trên máy này, không gửi đi đâu.</p>
    ${coQuyen() ? '' : '<div class="cb-canh-bao">🔒 Bạn chưa đăng nhập bằng tài khoản được nhập điểm, nên chỉ xem được bảng đối chiếu. Đóng hộp này, đăng nhập rồi mở lại để điền điểm.</div>'}
    <div class="cb-form"><label>Tệp kết quả (.docx, .xlsx, .xls) <input id="ntTep" type="file" accept=".docx,.xlsx,.xls,.xlsm"></label></div>
    <div id="ntKetQua"></div>`;
  $('hopThoai').hidden = false;
  $('ntTep').onchange = e => ntChonTep(e.target.files[0]);
}
async function ntChonTep(tep) {
  if (!tep) return;
  const o = $('ntKetQua'), luot = ++NT.luot;
  o.innerHTML = '<p class="muted"><span class="spin"></span> Đang đọc tệp…</p>';
  try {
    if (tep.size > NT_TOI_DA_MB * 1048576) throw new Error(`Tệp lớn hơn ${NT_TOI_DA_MB} MB.`);
    if (/\.doc$/i.test(tep.name)) throw new Error('Tệp .doc đời cũ chưa đọc được. Mở bằng Word, chọn Lưu thành .docx rồi tải lại.');
    if (!/\.(docx|xlsx|xls|xlsm)$/i.test(tep.name)) throw new Error('Chỉ đọc được tệp .docx, .xlsx, .xls.');
    const buf = await tep.arrayBuffer();
    const kq = await (/\.docx$/i.test(tep.name) ? ntDocWord(buf) : ntDocExcel(buf));
    if (luot !== NT.luot || !o.isConnected) return; // đã chọn tệp khác hoặc đóng hộp
    NT.ten = tep.name.replace(/\.\w+$/, ''); NT.toanVan = kq.toanVan;
    const tenLop = new Set(NT.d.hocSinh.map(h => ntTu(h.hoTen)));
    NT.bang = kq.bang.map(b => {
      const dau = ntDauBang(b.dong); if (!dau) return null;
      const n = b.dong.slice(dau.dau).filter(x => tenLop.has(ntTu(dau.cotTen.map(c => x[c]).filter((s, i, a) => a.indexOf(s) === i).join(' ')))).length;
      return { ...b, dau, n, tieuDe: b.truoc + b.dong.slice(0, dau.r).map(d => [...new Set(d)].join(' ')).join('\n') };
    }).filter(b => b && ntCotDiem(b, '').length).sort((a, b) => b.n - a.n); // bảng có nhiều em của lớp này nhất đứng đầu
    if (!NT.bang.length) throw new Error('Không tìm thấy bảng có cột "Họ và tên" và cột điểm trong tệp. Kiểm tra lại tiêu đề cột.');
    ntChonBang(NT.bang[0]);
  } catch (e) { if (luot === NT.luot && o.isConnected) o.innerHTML = `<div class="cb-canh-bao-phi" role="alert">⚠ ${esc(e.message)}</div>`; }
}
function ntChonBang(b) { NT.b = b; NT.mon = ntDoanMon(b); ntChonMon(); }
function ntChonMon() { NT.cot = ntCotDiem(NT.b, NT.mon)[0].c; ntDocCot(); }
function ntDocCot() { NT.dong = ntLapDong(NT.b, NT.cot); ntVe(); }

const ntO = x => x.idx < 0 || !NT.mon ? null : [...$('bangHS').querySelectorAll(`tr[data-i="${x.idx}"] input[data-mon]`)].find(i => i.dataset.mon === NT.mon);
const ntDaTich = x => boChon(NT.d).has(NT.d.hocSinh[x.idx].hoTen);
/** Dòng khác đang giữ em i (mỗi em chỉ một dòng) */
const ntDongGiu = (i, x) => i < 0 ? undefined : NT.dong.find(y => y !== x && y.idx === i);
/** Tên hiện trong ô chọn: thêm STT nếu lớp có em trùng tên */
const ntTenChon = i => { const ds = NT.d.hocSinh, t = ds[i].hoTen; return ds.some((h, k) => k !== i && ntTu(h.hoTen) === ntTu(t)) ? `${t} (STT ${i + 1})` : t; };
/** Chọn tay học sinh cho dòng x. Em đã có dòng khác giữ thì báo ngay và giữ nguyên lựa chọn cũ. */
function ntChonHS(x, i) {
  const giu = ntDongGiu(i, x);
  NT.dong.forEach(y => delete y.loi);
  if (giu) {
    x.loi = `Trùng: ${ntTenChon(i)} đã được chọn cho dòng "${giu.ten || 'trống tên'}" (${String(giu.diem ?? 'chưa có').replace('.', ',')} điểm). Chọn em khác, hoặc chuyển dòng kia về "không điền" trước`;
    bao(x.loi + '.', 'err');
  } else { x.idx = i; x.muc = i < 0 ? 'khong' : 'dung'; x.nghi = i < 0 ? 'Đã chọn không điền' : ''; x.tay = i < 0 ? undefined : true; }
  ntVeGiuCuon();
}
const ntCotThang = () => { const c = ntCotDiem(NT.b, NT.mon).find(k => k.c === NT.cot); return c && c.thang && c.thang !== 10 ? c.thang : 0; };
/** Lý do không điền được ('' = điền được) */
function ntChan(x) {
  if (x.idx < 0) {
    if (x.ungVien && x.ungVien.every(i => ntDongGiu(i, x))) return `Trùng: ${x.ungVien.length} em có tên này đều đã có dòng khác`;
    return x.nghi || (x.ten ? 'Không có trong lớp' : 'Dòng không có họ tên');
  }
  if (x.diem === null) return x.tho ? `"${x.tho.slice(0, 30)}" không phải điểm` : 'Tệp không có điểm';
  if (x.diem < 0 || x.diem > 10) return 'Điểm phải từ 0 đến 10';
  const o = ntO(x);
  if (!o) return '';
  if (oBiKhoa(o)) return 'Ô đã khoá, cần quản trị sửa';
  return o.value.trim() !== '' && !NT.ghiDe ? `Giữ điểm đang có: ${o.value}` : '';
}
/** Có điền dòng này không: giáo viên đã tự chọn thì theo lựa chọn đó; mặc định chỉ điền dòng chắc chắn của em đã tích khảo sát lại. */
const ntDien = x => !ntChan(x) && (x.tay ?? (x.muc !== 'gan' && ntDaTich(x)));

function ntVe() {
  const { d, b, dong } = NT, cot = ntCotDiem(b, NT.mon), thang = ntCotThang();
  const mon = state.dm.monKS || state.dm.mon, lop = ntLopTrongTep(b), khacLop = lop.length && !lop.includes(ntMaLop(d.lop));
  const chon = (id, ds, v) => `<select id="${id}">${ds.map(([k, t]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  const hang = x => {
    const chan = ntChan(x), nhac = [];
    if (x.muc === 'dau') nhac.push('Tên khác dấu với danh sách');
    if (x.idx >= 0 && x.nghi) nhac.push(x.nghi);
    if (x.sao) nhac.push('Tệp đánh dấu (*), nên xem lại bài gốc');
    if (chan) nhac.unshift(chan);
    const o = ntO(x), mau = x.loi || x.idx < 0 && !x.ungVien ? 'nt-do' : nhac.length ? 'cb-vang' : 'nt-xanh';
    if (!chan && o && o.value.trim() !== '') nhac.push(`Ghi đè điểm ${o.value}`);
    return `<tr class="${mau}" data-k="${dong.indexOf(x)}">
      <td><input type="checkbox" class="nt-chon" aria-label="Điền điểm của ${esc(x.ten)}"${ntDien(x) ? ' checked' : ''}${chan ? ' disabled' : ''}></td>
      <td>${esc(x.ten || '(trống)')}</td>
      <td><select class="nt-hs" aria-label="Học sinh trong lớp"><option value="-1">— không điền —</option>${d.hocSinh.map((h, i) => `<option value="${i}"${i === x.idx ? ' selected' : ''}>${esc(ntTenChon(i))}${ntDongGiu(i, x) ? ' ✓ đã chọn' : ''}</option>`).join('')}</select></td>
      <td><input class="cb-diem nt-diem" type="text" inputmode="decimal" aria-label="Điểm" value="${x.diem === null ? '' : String(x.diem).replace('.', ',')}"></td>
      <td class="muted">${x.loi ? `<b class="nt-loi" role="alert">⛔ ${esc(x.loi)}.</b> ` : ''}${esc(nhac.join('. ')) || (x.tay ? 'Đã chọn' : 'Khớp đúng tên')}</td></tr>`;
  };
  const chuaTich = dong.filter(x => x.idx >= 0 && !ntDaTich(x)), chinh = dong.filter(x => !chuaTich.includes(x));
  const co = new Set(dong.map(x => x.idx)), thieu = d.hocSinh.filter((h, i) => !co.has(i)).map(h => h.hoTen);
  const n = dong.filter(ntDien).length, duocTich = chuaTich.filter(x => !ntChan(x) && x.muc !== 'gan');
  $('ntKetQua').innerHTML = `
    ${khacLop ? `<div class="cb-canh-bao-phi" role="alert">⚠ <b>Tệp ghi lớp ${esc(lop.join(', ').toUpperCase())}, còn bạn đang mở lớp ${esc(d.lop)}.</b> Kiểm tra lại đúng tệp trước khi điền.</div>` : ''}
    ${thang ? `<div class="cb-canh-bao-phi" role="alert">⚠ Cột này có thang ${String(thang).replace('.', ',')} điểm, không phải thang 10 nên không điền được. Chọn cột khác.</div>` : ''}
    <div class="nt-chon-cot">
      ${NT.bang.length > 1 ? `<label>Bảng trong tệp ${chon('ntBang', NT.bang.map((k, i) => [i, `${k.ten} (${k.n} em của lớp)`]), NT.bang.indexOf(b))}</label>` : ''}
      <label>Môn ${chon('ntMon', [...(NT.mon ? [] : [['', '— chọn môn —']]), ...mon.map(m => [m, m])], NT.mon)}</label>
      <label>Cột điểm ${chon('ntCot', cot.map(k => [k.c, k.nhan.slice(0, 60)]), NT.cot)}</label></div>
    ${NT.mon ? '' : '<div class="cb-canh-bao">Tệp không ghi rõ môn (hoặc ghi nhiều môn). Chọn môn để tiếp tục.</div>'}
    <div class="nt-cuon"><table class="ll-bang cb-bang nt-bang"><thead><tr><th>Điền</th><th>Tên trong tệp</th><th>Học sinh trong lớp</th><th>Điểm</th><th>Ghi chú</th></tr></thead>
      <tbody>${chinh.map(hang).join('')}</tbody>
      ${chuaTich.length ? `<tbody><tr class="nt-nhom"><td><input type="checkbox" id="ntTichThem" aria-label="Điền cả các em chưa tích khảo sát lại"${duocTich.length && duocTich.every(ntDien) ? ' checked' : ''}${duocTich.length ? '' : ' disabled'}></td>
        <td colspan="4"><b>${chuaTich.length} em có điểm trong tệp nhưng chưa được tích khảo sát lại.</b> Tích ở đây để điền cả nhóm, hoặc tích từng em.</td></tr>${chuaTich.map(hang).join('')}</tbody>` : ''}</table></div>
    ${thieu.length ? `<p class="muted">Tệp không có ${thieu.length} em của lớp: ${esc(thieu.join(', '))}.</p>` : ''}
    <label class="cb-ghide"><input type="checkbox" id="ntGhiDe"${NT.ghiDe ? ' checked' : ''}> Ghi đè cả ô đã có điểm</label>
    <div class="cb-act"><button class="btn primary" id="ntDien"${n && NT.mon && !thang && coQuyen() ? '' : ' disabled'}>⬇️ Điền ${n} điểm${NT.mon ? ' môn ' + esc(NT.mon) : ''} vào bảng</button>
      <span class="muted">Chưa ghi vào dữ liệu cho tới khi bạn bấm Lưu kết quả.</span></div>`;
  if ($('ntBang')) $('ntBang').onchange = e => ntChonBang(NT.bang[+e.target.value]);
  $('ntMon').onchange = e => { NT.mon = e.target.value; ntChonMon(); };
  $('ntCot').onchange = e => { NT.cot = +e.target.value; ntDocCot(); };
  $('ntGhiDe').onchange = e => { NT.ghiDe = e.target.checked; ntVeGiuCuon(); };
  if ($('ntTichThem')) $('ntTichThem').onchange = e => { duocTich.forEach(x => x.tay = e.target.checked); ntVeGiuCuon(); };
  $('ntKetQua').querySelectorAll('tr[data-k]').forEach(tr => {
    const x = dong[+tr.dataset.k];
    tr.querySelector('.nt-chon').onchange = e => { x.tay = e.target.checked; ntVeGiuCuon(); };
    tr.querySelector('.nt-hs').onchange = e => ntChonHS(x, +e.target.value);
    tr.querySelector('.nt-diem').onchange = e => { x.tho = e.target.value.trim(); Object.assign(x, ntDiem(x.tho)); ntVeGiuCuon(); };
  });
  $('ntDien').onclick = ntDienVaoBang;
}
function ntVeGiuCuon() { const o = $('ntKetQua').querySelector('.nt-cuon'), y = o ? o.scrollTop : 0; ntVe(); $('ntKetQua').querySelector('.nt-cuon').scrollTop = y; }

/* ---------- 5. Điền vào cột "Lần này" ---------- */
function ntDienVaoBang() {
  if (state.lop !== NT.d) { bao('Bảng nhập điểm đã đổi sang lớp hoặc lần khác. Đóng hộp này rồi mở lại.', 'err'); return; }
  if (!coQuyen()) { bao('Cần đăng nhập bằng tài khoản được cấp quyền để nhập điểm.', 'err'); return; }
  const ds = NT.dong.filter(ntDien);
  const c = boChon(NT.d);
  ds.forEach(x => c.add(NT.d.hocSinh[x.idx].hoTen)); // em chưa tích mà giáo viên quyết định điền: tích chọn để mở ô
  apDungChon();
  let n = 0, trungCu = 0, dau = null;
  ds.forEach(x => {
    const o = ntO(x);
    if (!o || o.disabled) return;
    o.value = String(x.diem);
    o.dispatchEvent(new Event('input'));
    o.classList.add('cb-moi'); setTimeout(() => o.classList.remove('cb-moi'), 4000);
    if (o.classList.contains('same')) trungCu++;
    dau ||= o; n++;
  });
  $('hopThoai').hidden = true;
  if (dau) dau.scrollIntoView({ block: 'center', behavior: 'smooth' });
  bao(`Đã điền ${n} điểm môn ${NT.mon} vào cột "Lần này".` + (n < ds.length ? ` ${ds.length - n} ô bị khoá.` : '')
    + (trungCu ? ` ${trungCu} điểm trùng lần trước nên sẽ không lưu.` : '') + ' Kiểm tra rồi bấm Lưu kết quả.', n ? 'ok' : 'warn');
}
