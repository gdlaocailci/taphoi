/* =====================================================================
 * BÁO CÁO WORD KẾT QUẢ CHẤM BÀI (gọi từ chambai.js, sau khi AI chấm xong)
 * Mẫu theo skill chấm bài của nhà trường (29/12/2026): I. Bảng tổng hợp 9 cột; II. Lỗi phổ biến; III. Chi tiết từng em.
 * Tệp .docx được ghi trực tiếp (XML + zip không nén), không cần thư viện ngoài. Times New Roman, A4.
 * ===================================================================== */
const BCW_TRUONG = 'Trường TH&THCS Tả Phời';
const bcwX = s => String(s ?? '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const bcwSo = v => v === null || v === undefined || isNaN(v) ? '…' : (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');

/* ---- Ghép tệp .docx ---- */
const BCW_CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
function bcwZip(tep) {
  const te = new TextEncoder(), than = [], muc = [];
  let vt = 0, dai = 0;
  Object.entries(tep).forEach(([ten, chu]) => {
    const t = te.encode(ten), d = te.encode(chu);
    let c = ~0; for (const b of d) c = BCW_CRC[(c ^ b) & 255] ^ (c >>> 8);
    const chung = new DataView(new ArrayBuffer(26)); // phần giống nhau của tiêu đề tệp và mục lục
    [[0, 20], [2, 0x800], [8, 0x21]].forEach(([o, v]) => chung.setUint16(o, v, true)); // 0x800: tên tệp UTF-8; 0x21: ngày 01/01/1980
    chung.setUint32(10, ~c >>> 0, true); chung.setUint32(14, d.length, true); chung.setUint32(18, d.length, true); chung.setUint16(22, t.length, true);
    const u = new Uint8Array(chung.buffer), cuoi = new DataView(new ArrayBuffer(14));
    cuoi.setUint32(10, vt, true);
    than.push(new Uint8Array([80, 75, 3, 4]), u, t, d);
    muc.push(new Uint8Array([80, 75, 1, 2, 20, 0]), u, new Uint8Array(cuoi.buffer), t);
    vt += 30 + t.length + d.length; dai += 46 + t.length;
  });
  const n = Object.keys(tep).length, het = new DataView(new ArrayBuffer(22));
  het.setUint32(0, 0x06054b50, true); het.setUint16(8, n, true); het.setUint16(10, n, true); het.setUint32(12, dai, true); het.setUint32(16, vt, true);
  return new Blob([...than, ...muc, het.buffer], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
const bcwChu = (s, o = {}) => `<w:r><w:rPr>${o.dam ? '<w:b/>' : ''}<w:sz w:val="${o.co || 26}"/></w:rPr>${String(s ?? '').split('\n').map(d => `<w:t xml:space="preserve">${bcwX(d)}</w:t>`).join('<w:br/>')}</w:r>`;
/** Đoạn văn; s là chữ hoặc mảng các bcwChu đã dựng. */
const bcwDoan = (s, o = {}) => `<w:p><w:pPr>${o.giu ? '<w:keepNext/>' : ''}<w:spacing w:before="${o.truoc || 0}" w:after="${o.sau ?? 60}"/><w:jc w:val="${o.can || 'left'}"/></w:pPr>${Array.isArray(s) ? s.join('') : bcwChu(s, o)}</w:p>`;
function bcwBang(rong, dau, dong, giua) {
  const o = (s, i, d) => `<w:tc><w:tcPr><w:tcW w:w="${rong[i]}" w:type="dxa"/>${d ? '<w:shd w:val="clear" w:color="auto" w:fill="DBEAFE"/>' : ''}<w:vAlign w:val="${d ? 'center' : 'top'}"/></w:tcPr>${bcwDoan(s, { co: 24, dam: d, sau: 0, can: d || giua.includes(i) ? 'center' : 'left' })}</w:tc>`;
  const vien = ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(k => `<w:${k} w:val="single" w:sz="4" w:space="0" w:color="64748B"/>`).join('');
  return `<w:tbl><w:tblPr><w:tblW w:w="${rong.reduce((a, b) => a + b)}" w:type="dxa"/><w:tblBorders>${vien}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="70" w:type="dxa"/><w:right w:w="70" w:type="dxa"/></w:tblCellMar></w:tblPr>
    <w:tblGrid>${rong.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>
    <w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${dau.map((s, i) => o(s, i, true)).join('')}</w:tr>
    ${dong.map(r => `<w:tr>${r.map((s, i) => o(s, i, false)).join('')}</w:tr>`).join('')}</w:tbl>`;
}

/* ---- Nội dung ---- */
/** Số liệu một em theo thang của đề. Điểm giáo viên đã sửa trên bảng đối chiếu được ưu tiên. */
function bcwEm(x, thang) {
  const tong = x.diem === null ? null : x.suaTay || x.diemDe === null ? x.diem * thang / 10 : x.diemDe;
  const tru = (x.trinhBay || {}).tru || 0, bai = x.diemBai ?? null;
  const web = x.ghiGoc !== undefined && String(x.ghiChu || '').endsWith(x.ghiGoc) ? x.ghiChu.slice(0, x.ghiChu.length - x.ghiGoc.length).trim() : ''; // cảnh báo web ghi thêm
  const lech = tong !== null && bai !== null && Math.abs(Math.max(0, bai - tru) - tong) > 0.01;
  const xem = [x.idx < 0 ? `Chưa khớp tên với danh sách lớp (đọc được: ${x.hoTenDoc || 'không thấy tên'})` : '', ...(x.canXemLai || []), web,
    lech ? (x.suaTay ? 'Tổng điểm đã được giáo viên điều chỉnh' : 'Tổng điểm lấy từ hai lượt chấm đối chiếu') : '', tong === null ? 'Chưa có điểm' : '',
    x.doTinCay === 'thap' && !(x.canXemLai || []).length && !web ? 'AI đọc bài với độ tin cậy thấp' : ''].filter(Boolean);
  const sai = (x.chiTiet || []).flatMap(c => (c.phan || []).filter(p => !['dung', 'khong_doc_duoc'].includes(p.ketLuan))
    .map(p => `Câu ${c.cau}: ${p.ketLuan === 'bo_trong' ? 'bỏ trống' : p.lyDo || (p.ketLuan === 'mot_phan' ? 'đúng một phần' : 'sai')}`)
    .concat(c.phan || !c.lyDo ? [] : `Câu ${c.cau}: ${c.lyDo}`));
  return { tong, tru, bai, xem: xem.join('; ') || 'Không có', chinhTa: (x.loiChinhTa || []).join('; ') || 'Không có', kienThuc: [...new Set(sai)].join('; ') || 'Không có' };
}
/** Lỗi phổ biến do máy đếm từ kết quả từng phần: [câu mất điểm nhiều nhất, phần hay bỏ trống, lỗi chính tả gặp ở nhiều em]. */
function bcwLoiPhoBien(ds) {
  const kq = [], n = ds.length, sai = new Map(), trong = new Map(), ct = new Map();
  const them = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  ds.forEach(x => {
    (x.chiTiet || []).forEach(c => (c.phan || []).forEach(p => {
      if (p.ketLuan === 'sai' || p.ketLuan === 'mot_phan') them(sai, `câu ${c.cau} (${p.ten})`);
      if (p.ketLuan === 'bo_trong') them(trong, `câu ${c.cau} (${p.ten})`);
    }));
    new Set((x.loiChinhTa || []).map(s => s.toLowerCase())).forEach(s => them(ct, s));
  });
  const top = (m, it) => [...m].filter(([, k]) => k >= it).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s, k]) => `${s}: ${k}/${n} em`).join('; ');
  const a = top(sai, 2), b = top(trong, 2), c = top(ct, 2);
  if (a) kq.push('Lỗi kiến thức, làm sai hoặc chưa đủ: ' + a + '.');
  if (b) kq.push('Bỏ trống, thiếu ý: ' + b + '.');
  if (c) kq.push('Lỗi chính tả thường gặp: ' + c + '.');
  return kq.length ? kq : ['Chưa có lỗi nào từ 2 em trở lên cùng mắc.'];
}
function bcwTaiLieu() {
  const d = CB.d, c = CB.ctx, thang = c.thang || 10, lan = d.lanTiepTheo || '';
  const dot = (d.thang || $('thang').value) + (lan ? ' - ' + lan : ''), dinhKy = /giữa kỳ|cuối kỳ/i.test(dot), T = '/ ' + thang;
  const ds = CB.dong.filter(x => !x.thieu), trang = CB.banDo ? CB.banDo.trang.length : 0;
  const ten = x => x.idx >= 0 ? d.hocSinh[x.idx].hoTen : (x.hoTenDoc || 'Chưa rõ tên');
  const em = ds.map(x => ({ x, ten: ten(x), ...bcwEm(x, thang) }));
  // Thông tư 27: bài định kỳ không cho điểm 0 và điểm thập phân; máy chỉ đề xuất, giáo viên quyết định
  const nguyen = e => dinhKy && e.tong !== null ? ` (đề xuất điểm nguyên: ${Math.max(1, Math.round(e.tong))})` : '';
  const co = new Set(ds.map(x => x.idx)), thieu = d.hocSinh.filter((_, i) => !co.has(i)).map(h => h.hoTen);
  const trangCua = x => { const b = CB.banDo && CB.banDo.bai.find(b => b.tu + 1 === x.trangSo); return b && b.den > b.tu + 1 ? `${b.tu + 1}-${b.den}` : x.trang || '?'; };
  let h = bcwDoan(`BÁO CÁO KẾT QUẢ CHẤM BÀI KIỂM TRA ${dot.toUpperCase()}`, { dam: 1, co: 28, can: 'center' })
    + bcwDoan(`MÔN: ${CB.mon.toUpperCase()} - LỚP ${d.lop} | NĂM HỌC: ${c.namHoc}`, { dam: 1, can: 'center' })
    + bcwDoan(`${BCW_TRUONG} | Sĩ số: ${d.hocSinh.length} học sinh${trang ? ` (${trang} trang)` : ''}`, { can: 'center' })
    + bcwDoan('Bản chấm nháp của AI, giáo viên kiểm tra lại trước khi dùng.', { can: 'center', sau: 120 })
    + bcwDoan(`I. BẢNG TỔNG HỢP KẾT QUẢ CHẤM BÀI LỚP ${d.lop}`, { dam: 1, giu: 1 })
    + bcwBang([600, 1900, 1000, 1000, 1300, 2200, 2800, 2200, 2200], ['STT', 'Họ và tên', 'Điểm bài làm', 'Trừ trình bày', 'Tổng điểm', 'Lỗi chính tả', 'Lỗi kiến thức', 'Nhận xét (TT27)', 'Cần xem lại'],
      em.map((e, i) => [i + 1, e.ten, bcwSo(e.bai), '-' + bcwSo(e.tru), bcwSo(e.tong) + (nguyen(e) ? `\n${nguyen(e).trim()}` : ''), e.chinhTa, e.kienThuc, e.x.nhanXet || '', e.xem]), [0, 2, 3, 4])
    + (thieu.length ? bcwDoan(`Chưa thấy bài của ${thieu.length} học sinh: ${thieu.join(', ')}.`, { truoc: 80 }) : '')
    + bcwDoan('II. TỔNG HỢP CÁC LỖI PHỔ BIẾN CẦN ÔN TẬP', { dam: 1, truoc: 200, giu: 1 })
    + bcwLoiPhoBien(ds).map((s, i) => bcwDoan(`${i + 1}. ${s}`)).join('')
    + bcwDoan('III. CHI TIẾT BÀI CHẤM CỦA TỪNG HỌC SINH', { dam: 1, truoc: 200, giu: 1 });
  em.forEach((e, i) => {
    const x = e.x, dong = (nhan, s) => bcwDoan([bcwChu('- ' + nhan + ': ', { dam: 1 }), bcwChu(s)], { sau: 20 });
    h += bcwDoan(`${i + 1}. ${e.ten} – Lớp ${d.lop} – Trang ${trangCua(x)}`, { dam: 1, truoc: 200, giu: 1 })
      + bcwBang([900, 5000, 4500, 1300, 3500], ['Câu', 'Bài làm của học sinh', 'Đáp án', 'Điểm', 'Lý do trừ điểm'], (x.chiTiet || []).map(q => {
        const p = q.phan || [], KL = { mot_phan: 'đúng một phần', sai: 'sai', bo_trong: 'bỏ trống', khong_doc_duoc: 'không đọc được, giáo viên xem' };
        return [q.cau, p.map(y => y.hsViet || (y.ketLuan === 'bo_trong' ? '(bỏ trống)' : '(không đọc được)')).join('\n'), p.map(y => y.ten).join('\n'),
          bcwSo(q.diem) + (q.toiDa ? ' / ' + bcwSo(q.toiDa) : ''), p.length ? p.filter(y => y.ketLuan !== 'dung').map(y => `${y.ten}: ${y.lyDo || KL[y.ketLuan]}`).join('\n') : q.lyDo || ''];
      }), [0, 3])
      + dong('Điểm bài làm', `${bcwSo(e.bai)} ${T}`) + dong('Lỗi chính tả phát hiện', e.chinhTa)
      + dong('Trừ điểm trình bày, chữ viết, sạch sẽ', `-${bcwSo(e.tru)} điểm${x.trinhBay && x.trinhBay.lyDo ? ` (${x.trinhBay.lyDo})` : ''}`)
      + dong('Tổng điểm', `${bcwSo(e.tong)} ${T}${nguyen(e)}`) + dong('Cần giáo viên xem lại', e.xem) + dong('Nhận xét', x.nhanXet || '');
  });
  return h;
}
function cbTaiWord() {
  const W = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"', X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const P = 'http://schemas.openxmlformats.org/package/2006/', O = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/', M = 'application/vnd.openxmlformats-officedocument.wordprocessingml.';
  try {
    const tep = bcwZip({
      '[Content_Types].xml': `${X}<Types xmlns="${P}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="${M}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${M}styles+xml"/></Types>`,
      '_rels/.rels': `${X}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${O}officeDocument" Target="word/document.xml"/></Relationships>`,
      'word/_rels/document.xml.rels': `${X}<Relationships xmlns="${P}relationships"><Relationship Id="rId1" Type="${O}styles" Target="styles.xml"/></Relationships>`,
      'word/styles.xml': `${X}<w:styles ${W}><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="26"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault></w:docDefaults></w:styles>`,
      // A4 ngang để bảng 9 cột đủ chỗ
      'word/document.xml': `${X}<w:document ${W}><w:body>${bcwTaiLieu()}<w:sectPr><w:pgSz w:w="16838" w:h="11906" w:orient="landscape"/><w:pgMar w:top="1134" w:right="794" w:bottom="1134" w:left="794" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`
    });
    const a = document.createElement('a'), d = CB.d;
    a.href = URL.createObjectURL(tep);
    a.download = cbBoDau(`Bao cao cham bai ${d.lop} ${CB.mon} ${d.thang || $('thang').value} ${d.lanTiepTheo || ''}`).replace(/\s+/g, '-') + '.docx';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    bao('Đã tải báo cáo Word. Sửa điểm trên bảng thì bấm "Tải báo cáo Word" để tải lại.', 'ok');
  } catch (e) { bao('Không tạo được báo cáo Word: ' + e.message, 'err'); }
}
