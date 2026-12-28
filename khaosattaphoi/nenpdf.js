/* =====================================================================
 * NÉN TỆP TRƯỚC KHI CHẤM BÀI (chạy hoàn toàn trên trình duyệt, không gửi tệp đi đâu)
 * Bản chụp/scan bằng điện thoại thường nặng 1–3 MB mỗi trang. Mỗi trang được vẽ lại
 * ở khoảng 150 DPI (cạnh dài tối đa NEN_CANH_DAI điểm ảnh), chuyển ảnh JPEG (xám khi chấm AI, giữ màu khi lưu bài kiểm tra) rồi ghép lại
 * thành PDF bằng pdf-lib: chữ viết tay vẫn đủ rõ để AI đọc, tệp nhẹ đi nhiều lần.
 * Tệp vốn đã nhẹ (VD PDF soạn trên máy tính) hoặc nén không lợi thì giữ nguyên tệp gốc.
 * Thư viện: pdfjs/pdf.min.js (Mozilla pdf.js 3.11.174, bản legacy cho trình duyệt cũ), nạp khi cần.
 * ===================================================================== */
const NEN_DPI = 150, NEN_CANH_DAI = 1700, NEN_CHAT_LUONG = 0.6;
const NEN_NGUONG_TRANG = 250 * 1024; // PDF trung bình dưới mức này mỗi trang thì không cần nén
const NEN_NGUONG_ANH = 1.5 * 1048576; // ảnh dưới mức này thì không cần nén
const NEN_LOI_IT_NHAT = 0.85;         // nén xong phải nhỏ hơn 85% tệp gốc mới dùng

// Mức nén tăng dần [tỷ lệ cạnh, chất lượng JPEG, làm sạch nền giấy], chỉ dùng khi tệp phải nằm trong giới hạn dung lượng (mucTieu).
// Làm sạch nền trước, giảm độ nét sau: hạt nhiễu của nền giấy chiếm phần lớn dung lượng ảnh quét.
const NEN_MUC = [[1, NEN_CHAT_LUONG], [1, 0.5, true], [0.85, 0.48, true], [0.72, 0.42, true], [0.6, 0.35, true], [0.5, 0.32, true]];
const NEN_TEP_LON = 40 * 1048576;  // từ mức này đọc tệp theo từng đoạn, không nạp cả tệp vào bộ nhớ
const NEN_DOC_LAI = 150 * 1048576; // đọc được chừng này thì mở lại tệp để giải phóng bộ nhớ

let nenPdfJsNap = null;
const nenNapPdfJs = () => window.pdfjsLib ? Promise.resolve() : nenPdfJsNap || (nenPdfJsNap = new Promise((ok, loi) => {
  const sc = document.createElement('script'); sc.src = 'pdfjs/pdf.min.js';
  sc.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.js'; ok(); };
  sc.onerror = () => { nenPdfJsNap = null; loi(new Error('Không nạp được bộ đọc PDF')); };
  document.head.appendChild(sc);
}));

const nenMB = n => (n / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB';

/** Đưa nền giấy (kể cả chỗ ố, bóng mờ) về trắng, giữ màu và độ đậm của nét chữ.
 * Nền được ước lượng theo ô 32 điểm ảnh (mức sáng của phần lớn điểm sáng trong ô), nội suy giữa các ô rồi chia từng điểm cho nền. */
function nenSachNen(ctx, rong, cao) {
  const O = 32, im = ctx.getImageData(0, 0, rong, cao), p = im.data;
  const cot = Math.ceil(rong / O), hang = Math.ceil(cao / O), nen = [0, 1, 2].map(() => new Float32Array(cot * hang));
  const dem = [0, 1, 2].map(() => new Uint16Array(256));
  for (let h = 0; h < hang; h++) for (let c = 0; c < cot; c++) {
    let tong = 0;
    dem.forEach(d => d.fill(0));
    for (let y = h * O; y < Math.min(cao, (h + 1) * O); y += 2) for (let x = c * O; x < Math.min(rong, (c + 1) * O); x += 2) {
      const i = (y * rong + x) * 4; dem[0][p[i]]++; dem[1][p[i + 1]]++; dem[2][p[i + 2]]++; tong++;
    }
    for (let k = 0; k < 3; k++) { let v = 255, s = 0; while (v > 0 && (s += dem[k][v]) < tong * 0.3) v--; nen[k][h * cot + c] = v; }
  }
  // Ô có màu rõ hoặc tối hơn hẳn xung quanh là hình in, mảng tô chứ không phải giấy: lấy nền từ các ô giấy gần nhất để không làm sai màu hình
  const so = cot * hang, sang = i => Math.max(nen[0][i], nen[1][i], nen[2][i]), nhatMau = i => sang(i) - Math.min(nen[0][i], nen[1][i], nen[2][i]) < sang(i) * 0.22;
  let giay = Uint8Array.from({ length: so }, (_, i) => {
    if (!nhatMau(i)) return 0;
    const h = Math.floor(i / cot), c = i % cot; let m = 0;
    for (let y = Math.max(0, h - 6); y <= Math.min(hang - 1, h + 6); y++) for (let x = Math.max(0, c - 6); x <= Math.min(cot - 1, c + 6); x++) if (nhatMau(y * cot + x)) m = Math.max(m, sang(y * cot + x));
    return sang(i) >= Math.max(90, m * 0.72) ? 1 : 0;
  });
  if (!giay.includes(1)) return; // cả trang là ảnh: giữ nguyên
  while (giay.includes(0)) {
    const moi = giay.slice();
    for (let i = 0; i < so; i++) if (!giay[i]) {
      const h = Math.floor(i / cot), c = i % cot, t = [0, 0, 0]; let d = 0;
      for (let y = Math.max(0, h - 1); y <= Math.min(hang - 1, h + 1); y++) for (let x = Math.max(0, c - 1); x <= Math.min(cot - 1, c + 1); x++) {
        const o = y * cot + x; if (giay[o]) { d++; t.forEach((_, k) => { t[k] += nen[k][o]; }); }
      }
      if (d) { nen.forEach((a, k) => { a[i] = t[k] / d; }); moi[i] = 1; }
    }
    giay = moi;
  }
  for (let y = 0; y < cao; y++) {
    const fy = Math.min(hang - 1, Math.max(0, y / O - 0.5)), h0 = Math.floor(fy), h1 = Math.min(hang - 1, h0 + 1), ty = fy - h0;
    for (let x = 0; x < rong; x++) {
      const fx = Math.min(cot - 1, Math.max(0, x / O - 0.5)), c0 = Math.floor(fx), c1 = Math.min(cot - 1, c0 + 1), tx = fx - c0, i = (y * rong + x) * 4;
      for (let k = 0; k < 3; k++) {
        const a = nen[k], n = (a[h0 * cot + c0] * (1 - tx) + a[h0 * cot + c1] * tx) * (1 - ty) + (a[h1 * cot + c0] * (1 - tx) + a[h1 * cot + c1] * tx) * ty;
        const t = p[i + k] / n; // 1 = đúng màu giấy; từ 0,9 trở lên là giấy và nhiễu
        p[i + k] = t >= 0.9 ? 255 : t > 0.8 ? 204 + (t - 0.8) * 510 : t * 255;
      }
    }
  }
  ctx.putImageData(im, 0, 0);
}

/** Vẽ nguồn (trang PDF hoặc ảnh) lên canvas nền trắng, chuyển xám (trừ khi giuMau), trả về byte JPEG. */
async function nenVeJpeg(rong, cao, ve, giuMau, chatLuong = NEN_CHAT_LUONG, sachNen = false) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(rong)); cv.height = Math.max(1, Math.round(cao));
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  await ve(ctx, cv);
  if (sachNen) nenSachNen(ctx, cv.width, cv.height);
  if (!giuMau) {
    const im = ctx.getImageData(0, 0, cv.width, cv.height), p = im.data;
    for (let i = 0; i < p.length; i += 4) { const y = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = p[i + 1] = p[i + 2] = y; }
    ctx.putImageData(im, 0, 0);
  }
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', chatLuong));
  cv.width = cv.height = 0; // giải phóng bộ nhớ ngay, máy yếu/điện thoại đỡ treo
  if (!blob) throw new Error('Trình duyệt không tạo được ảnh JPEG');
  return new Uint8Array(await blob.arrayBuffer());
}

/** Mở PDF từ tệp người dùng chọn. Tệp lớn: pdf.js chỉ xin đúng đoạn cần cho trang đang vẽ. hong(lỗi): báo khi không đọc được tệp. */
async function nenMoPdf(file, hong) {
  if (file.size < NEN_TEP_LON) return { doc: await pdfjsLib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise, daDoc: () => 0 };
  let daDoc = 0;
  const range = new pdfjsLib.PDFDataRangeTransport(file.size, null);
  range.requestDataRange = (tu, den) => {
    daDoc += den - tu;
    file.slice(tu, den).arrayBuffer().then(b => range.onDataRange(tu, new Uint8Array(b)), hong);
  };
  const doc = await pdfjsLib.getDocument({ range, rangeChunkSize: 1048576, disableAutoFetch: true, disableStream: true, isEvalSupported: false }).promise;
  return { doc, daDoc: () => daDoc };
}

/** Nén một tệp PDF (File). tienDo(i, n) báo trang đang nén. Trả về Uint8Array mới, hoặc null nếu không cần/không lợi.
 * mucTieu (byte, không bắt buộc): tệp lớn hơn mức này thì luôn nén, trang nào quá phần dung lượng của mình thì nén mạnh hơn. */
async function nenPdf(file, tienDo, giuMau, mucTieu) {
  await Promise.all([nenNapPdfJs(), cbNapPdfLib()]);
  let hong;
  const docLoi = new Promise((_, loi) => { hong = () => loi(new Error('Không đọc được tệp, có thể tệp đã bị di chuyển hoặc đổi tên')); });
  const luot = muc => Promise.race([nenPdfLuot(file, tienDo, giuMau, mucTieu, muc, hong), docLoi]);
  let r = await luot(0);
  // Vẫn vượt giới hạn mà còn nhiều trang chưa nén hết mức (trang nặng dồn về cuối tệp): nén lại cả tệp ở mức cao nhất
  if (r && mucTieu && r.kq.length > mucTieu && r.conMuc > 0.1) r = await luot(NEN_MUC.length - 1);
  return r && r.kq;
}
/** Một lượt nén. Trả về { kq, conMuc: tỷ lệ trang chưa nén ở mức cao nhất } hoặc null. */
async function nenPdfLuot(file, tienDo, giuMau, mucTieu, mucDau, hong) {
  let mo = await nenMoPdf(file, hong);
  try {
    const n = mo.doc.numPages;
    const epNen = !!mucTieu && file.size > mucTieu;
    if (!n || (!epNen && file.size / n < NEN_NGUONG_TRANG)) return null;
    let muc = mucDau, daDung = 0, chuaHet = 0;
    const moi = await PDFLib.PDFDocument.create();
    for (let i = 1; i <= n; i++) {
      if (tienDo) tienDo(i, n);
      if (mo.daDoc() > NEN_DOC_LAI) { await mo.doc.destroy(); mo = await nenMoPdf(file, hong); }
      const trang = await mo.doc.getPage(i);
      const goc = trang.getViewport({ scale: 1 }); // đơn vị điểm (1/72 inch), đã tính xoay trang
      const tl = Math.min(NEN_DPI / 72, NEN_CANH_DAI / Math.max(goc.width, goc.height));
      const ve = ([tyLe, chatLuong, sachNen]) => {
        const vp = trang.getViewport({ scale: tl * tyLe });
        return nenVeJpeg(vp.width, vp.height, ctx => trang.render({ canvasContext: ctx, viewport: vp, background: '#fff' }).promise, giuMau, chatLuong, sachNen);
      };
      const phan = mucTieu ? (mucTieu * 0.98 - daDung) / (n - i + 1) : Infinity; // phần dung lượng còn lại chia đều các trang còn lại
      let jpg = await ve(NEN_MUC[muc]);
      while (jpg.length > phan && muc < NEN_MUC.length - 1) jpg = await ve(NEN_MUC[++muc]);
      daDung += jpg.length;
      if (muc < NEN_MUC.length - 1) chuaHet++;
      if (muc > mucDau && jpg.length < phan / 2) muc--; // trang nhẹ: trang sau nén bớt mạnh
      const anh = await moi.embedJpg(jpg);
      moi.addPage([goc.width, goc.height]).drawImage(anh, { x: 0, y: 0, width: goc.width, height: goc.height });
      trang.cleanup();
    }
    const kq = await moi.save();
    return kq.length < file.size * (epNen ? 1 : NEN_LOI_IT_NHAT) ? { kq, conMuc: chuaHet / n } : null;
  } finally { mo.doc.destroy(); }
}

/** Nén một ảnh lớn (đáp án chụp bằng điện thoại). Trả về Uint8Array JPEG, hoặc null nếu không cần/không lợi. */
async function nenAnh(file) {
  if (file.size < NEN_NGUONG_ANH) return null;
  const bm = await createImageBitmap(file);
  try {
    const tl = Math.min(1, NEN_CANH_DAI / Math.max(bm.width, bm.height));
    const kq = await nenVeJpeg(bm.width * tl, bm.height * tl, (ctx, cv) => ctx.drawImage(bm, 0, 0, cv.width, cv.height));
    return kq.length < file.size * NEN_LOI_IT_NHAT ? kq : null;
  } finally { if (bm.close) bm.close(); }
}

/**
 * Đọc và nén một tệp người dùng chọn. Không nén được (máy yếu, PDF hỏng/có mật khẩu...) thì dùng nguyên tệp gốc.
 * Trả về { mime, u8, ten, truoc, sau } — truoc/sau là dung lượng trước/sau nén (bằng nhau nếu giữ nguyên).
 * giuMau: giữ màu (bút đỏ chấm bài) thay vì chuyển xám. mucTieu: giới hạn dung lượng (byte) cần đạt, xem nenPdf.
 * loi: lý do không nén được (rỗng nếu bình thường). Tệp vẫn lớn hơn mucTieu mà không nén được thì u8 = null (không nạp tệp gốc vào bộ nhớ).
 */
async function nenTep(file, tienDo, giuMau, mucTieu) {
  const laPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  let u8 = null, loi = '', mime = laPdf ? 'application/pdf' : (file.type || 'application/pdf');
  try {
    if (laPdf) u8 = await nenPdf(file, tienDo, giuMau, mucTieu);
    else if (/^image\//.test(file.type)) { u8 = await nenAnh(file); if (u8) mime = 'image/jpeg'; }
  } catch (e) { console.warn('Không nén được ' + file.name + ', dùng tệp gốc:', e); u8 = null; loi = e.message || String(e); }
  if (!u8) { u8 = mucTieu && file.size > mucTieu ? null : new Uint8Array(await file.arrayBuffer()); mime = laPdf ? 'application/pdf' : (file.type || 'application/pdf'); }
  return { mime, u8, ten: file.name, truoc: file.size, sau: u8 ? u8.length : file.size, loi };
}
