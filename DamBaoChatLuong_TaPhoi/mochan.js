/**
 * MỐC HẠN NỘP TỰ ĐỘNG theo tính chất minh chứng.
 * Minh chứng là VĂN BẢN (kế hoạch, quyết định, quy chế, danh sách, phân công...) thường ban hành đầu năm học: hạn mốc Đầu năm học.
 * Minh chứng là KẾT QUẢ (báo cáo, biên bản, sổ, bảng tổng hợp, ảnh, sản phẩm, khen thưởng...) thường có vào cuối năm học: hạn mốc Cuối năm học.
 * Phần mềm đọc tên minh chứng để xếp nhóm. Mỗi TIÊU CHÍ cũng có tính chất riêng (mocTieuChi): tiêu chí chủ yếu là văn bản
 * (kế hoạch, tổ chức bộ máy, đội ngũ) là tiêu chí Đầu năm; tiêu chí về tổ chức hoạt động, kết quả là tiêu chí Cuối năm.
 * Ở tiêu chí Cuối năm, văn bản cũng nộp chậm nhất ở mốc Cuối năm. Hạn của tiêu chí = mốc sớm nhất còn thiếu minh chứng
 * (xét theo các minh chứng gợi ý nguyên văn của Thông tư cho tiêu chí đó).
 * Mã máy chủ HanNop.gs dùng ĐÚNG các hàm dưới đây (chép nguyên, thêm dấu _ ở tên hàm). Sửa ở đây thì sửa cả ở đó.
 */
const MOC_HAN = {
  DN: { ten: 'Đầu năm học', moTa: 'minh chứng là văn bản: kế hoạch, quyết định, quy chế, quy định, danh sách, phân công, hợp đồng, văn bằng', macDinh: '15/10' },
  CN: { ten: 'Cuối năm học', moTa: 'minh chứng là kết quả: báo cáo, biên bản, sổ sách, bảng tổng hợp, ảnh, sản phẩm, khen thưởng', macDinh: '31/05' }
};
const THU_TU_MOC = ['DN', 'CN'];

/** Mốc nộp của một minh chứng, đoán theo tên: DN (văn bản, đầu năm) | CN (kết quả, cuối năm). */
function mocHinhThanh(ten) {
  const s = String(ten || '').toLowerCase().normalize('NFC').trim();
  if (/tổng kết|cuối năm|trong hè|kiểm tra lại|năm học tiếp theo|sổ đầu bài|chưa đạt/.test(s)) return 'CN';
  if (/đầu năm|căn cứ xây dựng|(thông qua|góp ý|dự thảo|lấy ý kiến|công khai).{0,40}(kế hoạch|tầm nhìn)|trình độ đào tạo|tiêu chuẩn chức danh/.test(s)) return 'DN';
  if (/^(kế hoạch|quyết định|quy chế|quy định|nội quy|quy tắc|quy trình|nghị quyết|công văn|tờ trình|thông báo|văn bản|chiến lược|đề án|sơ đồ|danh sách|danh mục|bảng phân công|phân công|thời khóa biểu|phân phối chương trình|lịch|phương án|mục tiêu|tầm nhìn|cơ cấu|bản mô tả|cam kết|hợp đồng|văn bằng|bằng tốt nghiệp|chứng chỉ|giấy chứng nhận quyền|sơ yếu|kênh|hộp thư|bảng chỉ tiêu|bảng thống kê (phòng|giáo viên)|bảng đối chiếu số giáo viên|hồ sơ (tuyển sinh|bổ nhiệm|nguồn nước|học sinh$|tổ chức|nhân viên|giáo viên dạy))/.test(s)) return 'DN';
  return 'CN';
}

/** Tính chất tiêu chí theo các minh chứng gợi ý của Thông tư: DN khi văn bản nhiều hơn kết quả, còn lại CN. */
function mocTieuChi(dsTenTT) {
  let dn = 0, cn = 0;
  dsTenTT.forEach(t => { if (mocHinhThanh(t) === 'DN') dn++; else cn++; });
  return dn > cn ? 'DN' : 'CN';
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
 * Trả về {loai, soNgay, moc (mốc của hạn đang xét), han, mocTC, cacMoc: [{moc, mocHan, han, can, soMC}]}.
 * mocHan: mốc tính hạn của nhóm; ở tiêu chí Cuối năm, nhóm văn bản cũng tính hạn Cuối năm.
 */
function trangThaiTieuChi(dsTenTT, dsTenMC, h, ngayMoc, homNayIso, nguong) {
  h = h || {};
  const can = {}, dem = {};
  dsTenTT.forEach(t => { can[mocHinhThanh(t)] = true; });
  dsTenMC.forEach(t => { const m = mocHinhThanh(t); dem[m] = (dem[m] || 0) + 1; });
  const mocTC = mocTieuChi(dsTenTT), viTri = m => THU_TU_MOC.indexOf(m);
  const cacMoc = THU_TU_MOC.filter(m => can[m] || dem[m]).map(m => {
    const mocHan = viTri(m) < viTri(mocTC) ? mocTC : m;
    return { moc: m, mocHan: mocHan, han: ngayMoc[mocHan], can: !!can[m], soMC: dem[m] || 0 };
  });
  if (h.daDu) return { loai: 'xong', soNgay: 0, moc: '', han: '', mocTC: mocTC, cacMoc: cacMoc };
  if (h.han) {
    const tt = trangThaiTheoNgay(h.han, homNayIso, false, nguong);
    return { loai: tt.loai, soNgay: tt.soNgay, moc: 'RIENG', han: h.han, mocTC: mocTC, cacMoc: cacMoc };
  }
  const thieu = cacMoc.filter(x => x.can && !x.soMC && x.han).sort((a, b) => (a.han < b.han ? -1 : a.han > b.han ? 1 : 0));
  if (!thieu.length) return { loai: 'du-moc', soNgay: 0, moc: '', han: '', mocTC: mocTC, cacMoc: cacMoc };
  const tt = trangThaiTheoNgay(thieu[0].han, homNayIso, false, nguong);
  return { loai: tt.loai, soNgay: tt.soNgay, moc: thieu[0].mocHan, han: thieu[0].han, mocTC: mocTC, cacMoc: cacMoc };
}
