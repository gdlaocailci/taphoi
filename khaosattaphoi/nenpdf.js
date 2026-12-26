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

let nenPdfJsNap = null;
const nenNapPdfJs = () => window.pdfjsLib ? Promise.resolve() : nenPdfJsNap || (nenPdfJsNap = new Promise((ok, loi) => {
  const sc = document.createElement('script'); sc.src = 'pdfjs/pdf.min.js';
  sc.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdfjs/pdf.worker.min.js'; ok(); };
  sc.onerror = () => { nenPdfJsNap = null; loi(new Error('Không nạp được bộ đọc PDF')); };
  document.head.appendChild(sc);
}));

const nenMB = n => (n / 1048576).toLocaleString('vi-VN', { maximumFractionDigits: 1 }) + ' MB';

/** Vẽ nguồn (trang PDF hoặc ảnh) lên canvas nền trắng, chuyển xám (trừ khi giuMau), trả về byte JPEG. */
async function nenVeJpeg(rong, cao, ve, giuMau) {
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.round(rong)); cv.height = Math.max(1, Math.round(cao));
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
  await ve(ctx, cv);
  if (!giuMau) {
    const im = ctx.getImageData(0, 0, cv.width, cv.height), p = im.data;
    for (let i = 0; i < p.length; i += 4) { const y = (p[i] * 77 + p[i + 1] * 150 + p[i + 2] * 29) >> 8; p[i] = p[i + 1] = p[i + 2] = y; }
    ctx.putImageData(im, 0, 0);
  }
  const blob = await new Promise(ok => cv.toBlob(ok, 'image/jpeg', NEN_CHAT_LUONG));
  cv.width = cv.height = 0; // giải phóng bộ nhớ ngay, máy yếu/điện thoại đỡ treo
  if (!blob) throw new Error('Trình duyệt không tạo được ảnh JPEG');
  return new Uint8Array(await blob.arrayBuffer());
}

/** Nén một tệp PDF. tienDo(i, n) báo trang đang nén. Trả về Uint8Array mới, hoặc null nếu không cần/không lợi. */
async function nenPdf(u8, tienDo, giuMau) {
  await Promise.all([nenNapPdfJs(), cbNapPdfLib()]);
  const doc = await pdfjsLib.getDocument({ data: u8.slice(), isEvalSupported: false }).promise; // slice: pdf.js chiếm bộ đệm gốc
  try {
    const n = doc.numPages;
    if (!n || u8.length / n < NEN_NGUONG_TRANG) return null;
    const moi = await PDFLib.PDFDocument.create();
    for (let i = 1; i <= n; i++) {
      if (tienDo) tienDo(i, n);
      const trang = await doc.getPage(i);
      const goc = trang.getViewport({ scale: 1 }); // đơn vị điểm (1/72 inch), đã tính xoay trang
      const tl = Math.min(NEN_DPI / 72, NEN_CANH_DAI / Math.max(goc.width, goc.height));
      const vp = trang.getViewport({ scale: tl });
      const jpg = await nenVeJpeg(vp.width, vp.height, ctx => trang.render({ canvasContext: ctx, viewport: vp, background: '#fff' }).promise, giuMau);
      const anh = await moi.embedJpg(jpg);
      moi.addPage([goc.width, goc.height]).drawImage(anh, { x: 0, y: 0, width: goc.width, height: goc.height });
      trang.cleanup();
    }
    const kq = await moi.save();
    return kq.length < u8.length * NEN_LOI_IT_NHAT ? kq : null;
  } finally { doc.destroy(); }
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
 * giuMau: giữ màu (bút đỏ chấm bài) thay vì chuyển xám.
 */
async function nenTep(file, tienDo, giuMau) {
  const goc = new Uint8Array(await file.arrayBuffer());
  const laPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  let u8 = null, mime = laPdf ? 'application/pdf' : (file.type || 'application/pdf');
  try {
    if (laPdf) u8 = await nenPdf(goc, tienDo, giuMau);
    else if (/^image\//.test(file.type)) { u8 = await nenAnh(file); if (u8) mime = 'image/jpeg'; }
  } catch (e) { console.warn('Không nén được ' + file.name + ', dùng tệp gốc:', e); u8 = null; }
  if (!u8) { u8 = goc; mime = laPdf ? 'application/pdf' : (file.type || 'application/pdf'); }
  return { mime, u8, ten: file.name, truoc: file.size, sau: u8.length };
}
