/** Lớp gọi máy chủ Apps Script Web App. */
const Api = (() => {
  let idToken = '';   // mã đăng nhập Google (khoảng 1 giờ)
  let phien = '';     // mã phiên của phần mềm do máy chủ cấp (mặc định 30 ngày), lưu trên máy để mở lại là vào

  let lamMoiPhien = null;   // hàm lấy phiên Google mới (đăng nhập một lần), do app.js gán
  let khiMatPhien = null;   // hàm xóa phiên đã lưu trên máy, do app.js gán
  function datToken(t) { idToken = t || ''; }
  /** Đặt mã phiên; đặt rỗng thì xóa luôn bản lưu trên máy. */
  function datPhien(p) { phien = p || ''; if (!phien && khiMatPhien) khiMatPhien(); }
  function coPhien() { return !!phien; }
  function coToken() { return !!(idToken || phien); }
  function datLamMoi(f) { lamMoiPhien = f; }
  function datKhiMatPhien(f) { khiMatPhien = f; }

  /** Gọi máy chủ; nếu phiên hết hạn thì lặng lẽ lấy phiên mới và gọi lại MỘT lần (máy chủ từ chối trước khi ghi gì). */
  async function goi(action, duLieu = {}, ghi = false) {
    try { return await goiMotLan(action, duLieu, ghi); }
    catch (e) {
      if (!coToken() || !/hết hạn/i.test(e.message)) throw e;
      if (phien) {                       // phiên lưu trên máy đã hết hạn hoặc bị hủy
        datPhien('');
        if (idToken) return goiMotLan(action, duLieu, ghi);
      }
      if (!lamMoiPhien || !(await lamMoiPhien())) throw e;
      return goiMotLan(action, duLieu, ghi);
    }
  }

  async function goiMotLan(action, duLieu, ghi) {
    if (!KET_NOI.WEB_APP_URL) throw new Error('Chưa cấu hình WEB_APP_URL trong ketnoi.js.');
    const batDau = performance.now();
    const thamSo = Object.assign({ action }, phien ? { phien } : { idToken }, duLieu);
    let res;
    try {
      if (ghi) {
        // text/plain để trình duyệt không gửi yêu cầu preflight (Apps Script không hỗ trợ OPTIONS)
        res = await fetch(KET_NOI.WEB_APP_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(thamSo) });
      } else {
        const qs = new URLSearchParams();
        Object.keys(thamSo).forEach(k => { if (thamSo[k] !== undefined && thamSo[k] !== '') qs.set(k, thamSo[k]); });
        const url = KET_NOI.WEB_APP_URL + '?' + qs.toString();
        // Đọc dữ liệu: mạng chập chờn thì thử lại một lần (ghi dữ liệu không thử lại để tránh ghi hai lần)
        try { res = await fetch(url); } catch (e) { await new Promise(r => setTimeout(r, 1500)); res = await fetch(url); }
      }
    } catch (e) {
      throw new Error('Không kết nối được máy chủ Apps Script (' + e.message + '). Thường do: (1) mã .gs vừa dán bị thiếu/lỗi ' +
        'hoặc chưa bấm Triển khai "Phiên bản mới"; (2) mạng hoặc ứng dụng đang mở trang chặn địa chỉ script.google.com. ' +
        'Kiểm tra: mở địa chỉ ' + KET_NOI.WEB_APP_URL + '?action=danhMuc trong Chrome, nếu thấy chữ "ok":true là máy chủ chạy tốt.');
    }
    let kq;
    try { kq = await res.json(); }
    catch (e) { throw new Error('Máy chủ Apps Script trả về trang lỗi thay vì dữ liệu. Hãy mở địa chỉ ' + KET_NOI.WEB_APP_URL + '?action=danhMuc trong Chrome để xem lỗi.'); }
    ghiThoiGian(action, batDau, kq.ms);
    if (!kq.ok) throw new Error(kq.loi || 'Lỗi máy chủ.');
    return kq.duLieu;
  }

  /** Đo tốc độ: mở Công cụ cho nhà phát triển (F12) > Console để xem thời gian từng lần gọi máy chủ. */
  const nhatKyTocDo = [];
  function ghiThoiGian(action, batDau, msMayChu) {
    const tong = Math.round(performance.now() - batDau);
    nhatKyTocDo.push({ action, tong, mayChu: msMayChu });
    if (nhatKyTocDo.length > 100) nhatKyTocDo.shift();
    console.info(`[Tốc độ] ${action}: ${tong} ms` + (msMayChu !== undefined ? ` (máy chủ xử lý ${msMayChu} ms)` : ''));
  }

  return { datToken, datPhien, coPhien, coToken, datLamMoi, datKhiMatPhien, goi, nhatKyTocDo };
})();
