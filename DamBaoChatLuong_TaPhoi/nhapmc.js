/**
 * Hỗ trợ nhập biểu mẫu Kho minh chứng: hướng dẫn từng ô (dòng ví dụ luôn hiện, nút ⓘ mở giải thích),
 * hộp chọn nhanh tên minh chứng gợi ý theo tiêu chí (Thông tư 57 + gợi ý tham khảo), danh sách gõ gợi ý cho ô Tên.
 */
const NhapMC = (() => {
  /** [dòng ví dụ ngắn, giải thích khi bấm ⓘ] cho từng ô (theo thuộc tính name). */
  const HUONG_DAN = {
    namHoc: ['Mặc định là năm học hiện hành; chọn năm khác nếu nộp bổ sung minh chứng cho năm đó.',
      'Danh sách gồm năm học hiện hành và các năm đã khai báo trên bảng tính (trình đơn Kiểm định TT57 > Khai báo năm học). Năm học đã chốt không hiện trong danh sách vì dữ liệu đã khóa. Tệp được lưu vào thư mục của năm học đã chọn. Khi sửa minh chứng, năm học giữ nguyên.'],
    tieuChi: ['Ví dụ: 1.1   hoặc   1.1, 1.4',
      'Gõ mã tiêu chí mà minh chứng này chứng minh (danh sách ở tab "Tiêu chí và phiếu chấm"). Tiêu chí gõ đầu tiên dùng để cấp mã minh chứng; các tiêu chí sau dùng chung mã đó, không cấp mã mới. Nhiều tiêu chí thì cách nhau dấu phẩy.'],
    goiY: ['Chọn một dòng để điền sẵn tên minh chứng; vẫn sửa lại được.',
      'Danh sách gồm minh chứng gợi ý nguyên văn của Thông tư 57 (nhóm đầu) và các loại hồ sơ tham khảo thường có ở nhà trường (nhóm sau, không phải quy định). Chọn một dòng: phần mềm điền ô "Tên minh chứng" và ô "Ý đáp ứng". Chưa gõ tiêu chí thì danh sách hiện đủ 15 tiêu chí; chọn dòng nào phần mềm điền luôn mã tiêu chí. Không có loại phù hợp thì gõ tên tự do ở ô "Tên minh chứng".'],
    ten: ['Ví dụ: Kế hoạch năm học 2026-2027 của Trường Tiểu học ...',
      'Ghi đúng tên văn bản, hồ sơ như trên bản gốc, có năm học nếu có. Tránh ghi chung chung như "Hồ sơ", "Ảnh". Gõ vài chữ đầu để hiện danh sách tên gợi ý. Nên bắt đầu bằng loại văn bản (Kế hoạch, Quyết định, Biên bản, Báo cáo, Sổ...): phần mềm dựa vào đó để biết minh chứng là văn bản (nộp đầu năm học) hay kết quả (nộp cuối năm học), và tính hạn nộp của tiêu chí.'],
    soKyHieu: ['Ví dụ: 125/KH-TH ngày 05/9/2026. Không có số thì để trống.',
      'Ghi số, ký hiệu và ngày ban hành như trên văn bản. Sổ sách, ảnh, sản phẩm không có số thì để trống hoặc ghi thời gian, ví dụ: Năm học 2026-2027; Tháng 10/2026.'],
    cap: ['TH: tiểu học; THCS; Chung: dùng cho cả hai cấp.',
      'Trường chỉ có tiểu học chọn TH. Trường liên cấp: minh chứng dùng chung cho cả hai cấp (ví dụ kế hoạch năm học của trường) chọn Chung.'],
    nguon: ['Nơi đang lưu bản chính của minh chứng.',
      'Drive: có tệp điện tử (chọn tệp hoặc dán liên kết). Sổ điện tử: dữ liệu nằm trong phần mềm sổ điện tử. CSDL ngành: dữ liệu trên cơ sở dữ liệu ngành. Bản giấy: chỉ có bản giấy, phải ghi vị trí cất giữ.'],
    tep: ['Tệp PDF, ảnh, Word, Excel; tối đa khoảng 20 MB.',
      'Văn bản có chữ ký, đóng dấu nên quét (scan) thành PDF. Tệp lớn hơn 20 MB: tải lên Google Drive trước, rồi dán liên kết ở ô "Liên kết". Khi sửa minh chứng, chọn tệp mới sẽ thay tệp cũ.'],
    nenAnh: ['Chỉ áp dụng cho ảnh JPG, PNG, WebP lớn hơn 1,5 MB; tệp PDF, Word, Excel giữ nguyên.',
      'Ảnh chụp bằng điện thoại thường 3–10 MB, tải lên rất lâu. Khi đánh dấu ô này, phần mềm thu ảnh về cạnh dài tối đa 2400 điểm ảnh (vẫn đọc rõ chữ) và lưu dạng JPG trước khi gửi, nên tải lên nhanh hơn nhiều lần. Cần giữ nguyên ảnh gốc thì bỏ đánh dấu.'],
    lienKet: ['Dán đường dẫn Google Drive nếu tệp đã có trên Drive.',
      'Mở tệp trên Google Drive, bấm Chia sẻ > Sao chép đường liên kết, rồi dán vào đây. Đã chọn tệp ở ô "Tệp" thì để trống ô này.'],
    viTriGiay: ['Ví dụ: Phòng Hiệu trưởng, tủ hồ sơ số 2, ngăn 3.',
      'Bắt buộc khi Nguồn là "Bản giấy". Ghi đủ để người kiểm tra tìm được: phòng, tủ, ngăn, cặp hồ sơ.'],
    yDapUng: ['Ví dụ: 1a 1b 2a (không bắt buộc; chọn từ hộp gợi ý thì tự điền).',
      'Mỗi tiêu chí chia thành các ý: số 1 là Mức 1, số 2 là Mức 2; chữ a, b, c là thứ tự ý (xem tab Tiêu chí, mục "Lựa chọn minh chứng theo từng ý yêu cầu"). Ghi các ý minh chứng này chứng minh, cách nhau dấu cách. Phần mềm dùng thông tin này để đánh dấu ý đã có minh chứng và gợi ý khung mô tả.'],
    hanChe: ['Tích nếu tệp có họ tên, ngày sinh, hoàn cảnh... của học sinh.',
      'Tệp được lưu vào thư mục hạn chế, chỉ người có quyền mới mở được. Ví dụ: danh sách học sinh khuyết tật, hồ sơ tư vấn tâm lý, biên bản xử lý vi phạm.'],
    ghiChu: ['Không bắt buộc. Ví dụ: Bản điều chỉnh lần 2; Trích trang 3-5.',
      'Ghi thông tin giúp người duyệt hiểu minh chứng: bản điều chỉnh, trang cần xem, thời điểm chụp ảnh...']
  };

  /** Thêm dòng ví dụ và nút ⓘ vào các ô có thuộc tính data-hd. */
  function ganHuongDan(form) {
    form.querySelectorAll('[data-hd]').forEach(nhan => {
      const k = nhan.dataset.hd, hd = HUONG_DAN[k]; if (!hd || nhan.querySelector('.nut-hd')) return;
      const tieuDe = nhan.querySelector('.tieu-de-o') || nhan;
      const nut = document.createElement('button');
      nut.type = 'button'; nut.className = 'nut-hd'; nut.textContent = 'ⓘ'; nut.title = 'Xem hướng dẫn ô này';
      nut.setAttribute('aria-label', 'Hướng dẫn');
      tieuDe.appendChild(nut);
      const vd = document.createElement('small'); vd.className = 'vi-du'; vd.textContent = hd[0];
      const ct = document.createElement('small'); ct.className = 'hd-chi-tiet an'; ct.textContent = hd[1];
      nhan.append(vd, ct);
      nut.onclick = ev => { ev.preventDefault(); ev.stopPropagation(); ct.classList.toggle('an'); nut.classList.toggle('mo'); };
    });
  }

  const tcDau = () => ($('formMC').tieuChi.value.split(',').map(s => s.trim()).find(s => /^[1-4]\.[1-5]$/.test(s)) || '');
  const hopCap = (x, cap) => cap === 'Chung' || x.cap === 'Chung' || x.cap === cap;

  /** Vẽ lại hộp chọn gợi ý và danh sách gõ gợi ý của ô Tên theo tiêu chí và cấp đang nhập. */
  function veGoiY() {
    const dm = TrangThai.danhMuc, sel = $('chonGoiYMC'); if (!dm || !sel) return;
    const f = $('formMC'), ma = tcDau(), cap = f.cap.value;
    const dsTC = ma ? dm.tieuChi.filter(c => c.ma === ma) : dm.tieuChi.filter(c => duocNopTC(c.ma));   // chỉ tiêu chí được giao
    const dong = x => `<option value="${x.c}|${x.i}">${esc(x.ten)} (ý ${esc(x.yeuCau.join(', '))}; ${esc(MOC_HAN[mocHinhThanh(x.ten)].ten.toLowerCase())}${x.cap !== 'Chung' ? '; ' + x.cap : ''})</option>`;
    let tong = 0, html = '', ten = new Set();
    dsTC.forEach(c => {
      const ds = c.luaChonMinhChung.map((x, i) => Object.assign({ i, c: c.ma }, x)).filter(x => hopCap(x, cap));
      tong += ds.length; ds.forEach(x => ten.add(x.ten));
      const tt = ds.filter(x => x.nguon === 'Thông tư'), tk = ds.filter(x => x.nguon !== 'Thông tư');
      if (ma) html += `<optgroup label="Gợi ý của Thông tư 57 (nguyên văn) – ${tt.length} mục">${tt.map(dong).join('')}</optgroup>` +
        `<optgroup label="Gợi ý tham khảo thường có ở nhà trường – ${tk.length} mục">${tk.map(dong).join('')}</optgroup>`;
      else html += `<optgroup label="Tiêu chí ${c.ma}. ${esc(c.ten)}">${tt.concat(tk).map(dong).join('')}</optgroup>`;
    });
    sel.innerHTML = `<option value="">${ma ? `— Chọn tên minh chứng gợi ý cho tiêu chí ${ma} (${tong} mục) —` : `— Chưa gõ tiêu chí: chọn trong ${tong} gợi ý của ${dsTC.length === 15 ? 'cả 15' : dsTC.length} tiêu chí —`}</option>` + html;
    $('dsTenGoiY').innerHTML = [...ten].map(t => `<option value="${esc(t)}">`).join('');
  }

  function chonGoiY() {
    const sel = $('chonGoiYMC'), f = $('formMC'); if (!sel.value) return;
    const [ma, i] = sel.value.split('|'), c = TrangThai.danhMuc.tieuChi.find(x => x.ma === ma), x = c.luaChonMinhChung[Number(i)];
    if (!tcDau()) f.tieuChi.value = ma;
    f.ten.value = x.ten;
    if (tcDau() === ma) f.yDapUng.value = x.yeuCau.join(' ');
    if (x.cap !== 'Chung' && f.cap.value !== x.cap && [...f.cap.options].some(o => o.value === x.cap && !o.disabled)) f.cap.value = x.cap;
    veMaDuKien(); veGoiY(); veMocTen(); sel.value = '';
    f.ten.focus(); f.ten.select();
    bao('Đã điền tên gợi ý "' + x.ten + '". Đồng chí sửa lại cho đúng tên văn bản thực tế (thêm số, năm học...) rồi nộp.');
  }

  /** Dòng "Thời điểm hình thành" dưới ô Tên: phần mềm tự nhận biết theo tên để tính hạn nộp. */
  function veMocTen() {
    const f = $('formMC'), o = $('mocTen'), ten = f.ten.value.trim();
    o.innerHTML = ten ? `🗓 Thời điểm hình thành (phần mềm tự nhận biết theo tên): <b>${esc(HanNop.moTaMoc(ten))}</b>` : '';
  }

  function khoiTao() {
    const f = $('formMC');
    ganHuongDan(f);
    const moc = document.createElement('small'); moc.id = 'mocTen'; moc.className = 'moc-ten';
    f.ten.closest('label').appendChild(moc);
    f.ten.addEventListener('input', veMocTen);
    f.addEventListener('reset', () => setTimeout(veMocTen, 0));
    $('chonGoiYMC').onchange = chonGoiY;
    f.tieuChi.addEventListener('input', veGoiY);
    f.cap.addEventListener('change', veGoiY);
    f.addEventListener('reset', () => setTimeout(veGoiY, 0));
  }

  return { khoiTao, veGoiY, veMocTen, ganHuongDan, HUONG_DAN };
})();
