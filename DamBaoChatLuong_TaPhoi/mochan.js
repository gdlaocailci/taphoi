/**
 * MỐC HẠN NỘP TỰ ĐỘNG theo thời điểm hình thành minh chứng trong năm học.
 * Phần mềm đọc tên minh chứng để biết nó thường được lập vào lúc nào (đầu năm, cuối học kỳ I, cuối năm, thường xuyên),
 * rồi lấy mốc hạn tương ứng. Hạn của tiêu chí = mốc sớm nhất mà tiêu chí còn thiếu minh chứng
 * (xét theo các minh chứng gợi ý nguyên văn của Thông tư cho tiêu chí đó).
 * Mã máy chủ HanNop.gs dùng ĐÚNG các hàm dưới đây (chép nguyên, thêm dấu _ ở tên hàm). Sửa ở đây thì sửa cả ở đó.
 */
const MOC_HAN = {
  DN: { ten: 'Đầu năm học', moTa: 'kế hoạch, quyết định, quy chế, danh sách, phân công... lập đầu năm', macDinh: '15/10' },
  HK1: { ten: 'Cuối học kỳ I', moTa: 'sơ kết, đánh giá giữa kỳ, cuối học kỳ I', macDinh: '31/01' },
  TX: { ten: 'Thường xuyên', moTa: 'sổ sách, biên bản, ảnh, sản phẩm phát sinh trong năm: nộp dần, có bản đầu tiên trước cuối học kỳ I', macDinh: '31/01' },
  CN: { ten: 'Cuối năm học', moTa: 'tổng kết, kết quả, so sánh, kiểm kê, khen thưởng', macDinh: '31/05' }
};
const THU_TU_MOC = ['DN', 'HK1', 'TX', 'CN'];

/** Thời điểm hình thành của một minh chứng, đoán theo tên: DN | HK1 | TX | CN. */
function mocHinhThanh(ten) {
  const s = String(ten || '').toLowerCase().normalize('NFC').trim();
  if (/^kế hoạch/.test(s) && !/trong hè|năm học tiếp theo/.test(s)) return 'DN';
  if (/học kỳ i\b|học kỳ 1\b|hk ?i\b|sơ kết|giữa (học )?kỳ/.test(s)) return 'HK1';
  if (/tổng kết|cuối năm|trong hè|kiểm tra lại|hoàn thành chương trình|tốt nghiệp thcs|qua các năm|03 năm|kiểm kê|thanh lý|lên lớp|năm học tiếp theo|năm học mới/.test(s)) return 'CN';
  if (/^(bảng (thống kê )?kết quả|học bạ|bài viết sáng kiến|sáng kiến)/.test(s)) return 'CN';
  if (/đầu năm|căn cứ xây dựng|(thông qua|góp ý|dự thảo|lấy ý kiến|công khai).{0,40}(kế hoạch|tầm nhìn)|trình độ đào tạo|tiêu chuẩn chức danh|hợp đồng|^hồ sơ (học sinh$|tổ chức|nhân viên|giáo viên dạy)|^văn bản phối hợp|^nghị quyết/.test(s)) return 'DN';
  if (/^(quyết định|quy chế|quy định|nội quy|quy tắc|quy trình|sơ đồ|danh sách|danh mục|bảng phân công|phân công|thời khóa biểu|chiến lược|văn bằng|bằng tốt nghiệp|chứng chỉ|giấy chứng nhận quyền|hồ sơ tuyển sinh|hồ sơ bổ nhiệm|hồ sơ phòng|hồ sơ hạ tầng|hồ sơ nguồn nước|mục tiêu|phương án|lịch|bản mô tả|cơ cấu|cam kết|kênh|hộp thư|sơ yếu|phân phối chương trình|văn bản hướng dẫn|bảng chỉ tiêu|bảng thống kê phòng|bảng thống kê giáo viên|bảng đối chiếu số giáo viên|tầm nhìn)/.test(s)) return 'DN';
  if (/^(báo cáo|bảng so sánh|bảng tổng hợp kết quả|kết quả|tỷ lệ|giấy khen|minh chứng kết quả|minh chứng về|bảng đối chiếu với mức|biên bản rà soát|biên bản lấy phiếu|tổng hợp phiếu|bản tự đánh giá|phiếu đánh giá|phiếu tự đánh giá|biên bản họp hội đồng tự đánh giá|biên bản họp hội đồng sư phạm phân tích|bảng theo dõi sự tiến bộ|thống kê|bảng dữ liệu theo dõi|biểu đồ)/.test(s)) return 'CN';
  return 'TX';
}

/** Ngày hạn (yyyy-MM-dd) của mốc theo năm học "2026-2027"; ddmm dạng "15/10". Tháng 8 trở đi tính năm đầu, còn lại năm sau. */
function ngayMocHan(namHoc, ddmm) {
  const y = Number(String(namHoc).slice(0, 4)), m = String(ddmm || '').match(/^(\d{1,2})\/(\d{1,2})$/);
  if (!y || !m) return '';
  const thang = Number(m[2]), nam = thang >= 8 ? y : y + 1;
  return nam + '-' + ('0' + thang).slice(-2) + '-' + ('0' + Number(m[1])).slice(-2);
}

/** Hàm thuần: trạng thái theo một ngày hạn. {loai: xong | chua-dat | con-han | sap-han | hom-nay | qua-han, soNgay} */
function trangThaiTheoNgay(hanIso, homNayIso, daDu, nguong) {
  if (daDu) return { loai: 'xong', soNgay: 0 };
  if (!hanIso) return { loai: 'chua-dat', soNgay: 0 };
  const ngay = s => { const p = s.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); };
  const soNgay = Math.round((ngay(hanIso) - ngay(homNayIso)) / 86400000);
  if (soNgay < 0) return { loai: 'qua-han', soNgay: -soNgay };
  if (soNgay === 0) return { loai: 'hom-nay', soNgay: 0 };
  if (soNgay <= nguong) return { loai: 'sap-han', soNgay: soNgay };
  return { loai: 'con-han', soNgay: soNgay };
}

/**
 * Hàm thuần: trạng thái hạn của một tiêu chí.
 * dsTenTT: tên minh chứng gợi ý của Thông tư cho tiêu chí; dsTenMC: tên minh chứng đã nộp (năm học hiện hành, còn giá trị);
 * h: {han (hạn riêng do quản trị ghi đè, có thể rỗng), daDu}; ngayMoc: {DN: 'yyyy-MM-dd', ...}.
 * Trả về {loai, soNgay, moc (mốc đang xét), han, cacMoc: [{moc, han, can, soMC}]}.
 */
function trangThaiTieuChi(dsTenTT, dsTenMC, h, ngayMoc, homNayIso, nguong) {
  h = h || {};
  const can = {}, dem = {};
  dsTenTT.forEach(t => { can[mocHinhThanh(t)] = true; });
  dsTenMC.forEach(t => { const m = mocHinhThanh(t); dem[m] = (dem[m] || 0) + 1; });
  const cacMoc = THU_TU_MOC.filter(m => can[m] || dem[m]).map(m => ({ moc: m, han: ngayMoc[m], can: !!can[m], soMC: dem[m] || 0 }));
  if (h.daDu) return { loai: 'xong', soNgay: 0, moc: '', han: '', cacMoc: cacMoc };
  if (h.han) {
    const tt = trangThaiTheoNgay(h.han, homNayIso, false, nguong);
    return { loai: tt.loai, soNgay: tt.soNgay, moc: 'RIENG', han: h.han, cacMoc: cacMoc };
  }
  const thieu = cacMoc.filter(x => x.can && !x.soMC && x.han).sort((a, b) => (a.han < b.han ? -1 : a.han > b.han ? 1 : 0));
  if (!thieu.length) return { loai: 'du-moc', soNgay: 0, moc: '', han: '', cacMoc: cacMoc };
  const tt = trangThaiTheoNgay(thieu[0].han, homNayIso, false, nguong);
  return { loai: tt.loai, soNgay: tt.soNgay, moc: thieu[0].moc, han: thieu[0].han, cacMoc: cacMoc };
}
