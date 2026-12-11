// =========================================================================
// GỢI Ý NHẬN XÉT GIỜ HỌC THEO XẾP LOẠI (CHỈ DÙNG CHO SỔ ĐẦU BÀI)
// - Khi giáo viên chọn Xếp loại (Tốt / Khá / TB / Yếu) của một tiết, ô "Nhận xét của GV"
//   được tự điền một câu mẫu tương ứng (có tên môn, tên bài, lớp của tiết đó).
// - CHỈ tự điền khi ô nhận xét đang trống hoặc đang là câu tự động; KHÔNG BAO GIỜ ghi đè
//   chữ giáo viên tự gõ. Giáo viên luôn sửa được trước khi bấm Lưu.
// - Nút "↻ Gợi ý câu khác" đổi sang câu mẫu khác cùng mức xếp loại.
// - File độc lập: không sửa luồng lưu/đồng bộ của SoDauBai.js. Câu được điền vào ô nhận xét
//   rồi phát sự kiện 'input' để SoDauBai.js tự đánh dấu dòng thay đổi như khi gõ tay.
// =========================================================================

// -------------------------------------------------------------------------
// BỘ CÂU MẪU: thầy/cô có thể sửa trực tiếp các câu dưới đây.
// Chỗ trống tự điền: {lop} = tên lớp (VD: 3A), {mon} = tên môn, {bai} = bài "Tên bài dạy"
// (khi chưa nhập tên bài thì {bai} thành "bài học").
// Nhóm: 'chung' dùng cho mọi môn; 'toan' và 'tiengViet' được trộn thêm cho môn tương ứng.
// -------------------------------------------------------------------------
window.CAU_MAU_NHAN_XET_SDB = window.CAU_MAU_NHAN_XET_SDB || {
    'Tốt': {
        chung: [
            'Lớp {lop} học tập tích cực, sôi nổi; HS hiểu {bai} và vận dụng tốt vào thực hành. Tiếp tục phát huy, quan tâm thêm một số HS còn rụt rè.',
            'HS chuẩn bị bài chu đáo, hợp tác nhóm hiệu quả, nắm vững kiến thức, kĩ năng môn {mon}. Tiếp tục duy trì nề nếp, khuyến khích HS chia sẻ, giúp đỡ bạn.',
            'Giờ học {mon} đạt mục tiêu; HS tập trung, mạnh dạn phát biểu, hoàn thành tốt nhiệm vụ học tập. Cần bổ sung bài tập vận dụng cho HS tiếp thu nhanh.',
            'Lớp {lop} tự giác, trật tự; HS hợp tác tốt trong nhóm, trình bày kết quả rõ ràng. Tiếp tục rèn kĩ năng tự học và động viên HS còn chậm.',
            'HS hứng thú, chủ động khám phá {bai}; đa số vận dụng kiến thức linh hoạt. Duy trì, phát huy; chú ý thêm cách trình bày vở của một số em.',
            'Không khí học tập sôi nổi, HS tự tin giao tiếp, hoàn thành tốt yêu cầu cần đạt của bài. Tiếp tục phát huy tinh thần học tập của lớp.'
        ],
        toan: [
            'HS nắm chắc kiến thức {bai}, tính toán nhanh, chính xác, biết giải thích cách làm. Tiếp tục bồi dưỡng HS có năng khiếu, kèm thêm HS tính còn chậm.',
            'Lớp {lop} tích cực, hiểu bài, vận dụng tốt vào giải quyết các bài tập thực tế. Duy trì, phát huy; khuyến khích HS tìm nhiều cách giải khác nhau.',
            'HS tư duy linh hoạt, trình bày bài làm khoa học, sạch đẹp. Tiếp tục rèn thói quen kiểm tra lại kết quả sau khi làm bài.',
            'HS sử dụng đồ dùng học tập thành thạo, hiểu bản chất kiến thức, hoàn thành tốt các bài tập. Cần mở rộng thêm bài tập nâng cao cho HS khá, giỏi.',
            'Giờ học Toán sôi nổi, HS hợp tác tốt khi thảo luận nhóm, nêu được cách làm. Tiếp tục phát huy, quan tâm thêm HS còn rụt rè.'
        ],
        tiengViet: [
            'HS đọc to, rõ ràng, lưu loát; hiểu nội dung {bai} và trả lời câu hỏi tốt. Tiếp tục rèn đọc diễn cảm, mở rộng vốn từ cho HS.',
            'Lớp {lop} học tập tích cực; HS viết đúng chính tả, chữ viết đều, đẹp. Tiếp tục duy trì, nhắc HS cẩn thận khi trình bày.',
            'HS mạnh dạn nói, kể, chia sẻ ý kiến; diễn đạt câu rõ ý. Cần khuyến khích thêm HS còn ngại giao tiếp bằng tiếng Việt.',
            'HS nắm vững kiến thức của bài, dùng từ, đặt câu đúng và sáng tạo. Tiếp tục phát huy, mở rộng vốn từ qua đọc sách.',
            'Giờ học hào hứng, HS hợp tác tốt, hoàn thành tốt các nhiệm vụ đọc, viết, nói và nghe. Duy trì và phát huy.'
        ]
    },
    'Khá': {
        chung: [
            'Lớp {lop} học tập nghiêm túc, đa số HS hiểu {bai} và hoàn thành nhiệm vụ. Một số em chưa mạnh dạn phát biểu; cần động viên, tạo cơ hội cho các em tham gia.',
            'HS tích cực tham gia hoạt động, nắm được kiến thức cơ bản môn {mon}. Kĩ năng vận dụng của một số em còn chậm; cần hướng dẫn thêm khi thực hành.',
            'Đa số HS tập trung, hợp tác nhóm khá tốt. Còn vài em chưa chú ý, làm việc riêng; cần nhắc nhở và tổ chức hoạt động hấp dẫn hơn.',
            'Giờ học đạt mục tiêu cơ bản, HS hoàn thành phần lớn bài tập. Cách trình bày của một số em chưa cẩn thận; cần rèn thêm kĩ năng trình bày.',
            'HS có ý thức học tập, nề nếp khá tốt. Một số em còn lúng túng khi trình bày ý kiến; cần tạo thêm cơ hội cho HS chia sẻ, giao tiếp.',
            'Lớp {lop} hiểu bài, tham gia hoạt động khá sôi nổi; một số em tiếp thu chậm, chưa hoàn thành bài đúng thời gian. Cần giao nhiệm vụ phù hợp từng đối tượng.'
        ],
        toan: [
            'Đa số HS nắm được kiến thức {bai}, tính đúng. Một số em còn nhầm lẫn, chưa kiểm tra lại kết quả; cần rèn thêm kĩ năng tính và thói quen kiểm tra.',
            'HS hiểu cách làm, hoàn thành các bài tập cơ bản. Kĩ năng vận dụng vào thực tế của một số em còn hạn chế; cần tăng cường bài tập gắn với thực tế.',
            'Lớp {lop} học tập nghiêm túc, HS biết vận dụng kiến thức vào bài tập. Một số em trình bày chưa khoa học; cần hướng dẫn cách trình bày rõ ràng.',
            'HS tích cực sử dụng đồ dùng học tập, nắm được kiến thức cơ bản. Một vài em còn chậm; cần quan tâm, hỗ trợ thêm trong giờ học.',
            'Đa số HS làm bài đúng, hợp tác nhóm khá tốt. Một số em chưa giải thích được cách làm; cần khuyến khích HS nói lại cách làm của mình.'
        ],
        tiengViet: [
            'Đa số HS đọc đúng, hiểu nội dung {bai}. Một số em đọc còn chậm, ngắt nghỉ chưa đúng; cần tăng cường luyện đọc cá nhân.',
            'HS viết bài tương đối đúng chính tả. Một số em chữ viết chưa đều, còn sai âm, vần; cần luyện viết và chỉ rõ lỗi cho từng em.',
            'Lớp {lop} học tập nghiêm túc, HS trả lời được câu hỏi. Một số em diễn đạt chưa trọn ý; cần rèn kĩ năng nói thành câu, dùng từ chính xác.',
            'HS tham gia hoạt động nói và nghe khá tích cực. Vốn từ của một số em còn hạn chế; cần mở rộng vốn từ qua tranh ảnh, tình huống gần gũi.',
            'Đa số HS hoàn thành nhiệm vụ đọc, viết; vài em còn rụt rè, ngại phát biểu. Cần động viên, tạo cơ hội cho các em trình bày trước lớp.'
        ]
    },
    'TB': {
        chung: [
            'Lớp {lop} hoàn thành nội dung {bai} nhưng HS chưa thật tích cực, nhiều em còn lúng túng khi thực hành. Cần đổi mới hình thức tổ chức, tăng cường thực hành.',
            'HS nắm được một phần kiến thức môn {mon}; kĩ năng vận dụng còn hạn chế, nhiều em chưa hoàn thành bài. Cần củng cố kiến thức cơ bản, kèm cặp HS chậm.',
            'Nề nếp lớp chưa tốt, một số HS còn mất trật tự, thiếu tập trung. Cần tăng cường quản lí lớp, giao nhiệm vụ cụ thể cho từng nhóm.',
            'HS chưa chủ động, ít phát biểu xây dựng bài; hoạt động nhóm chưa hiệu quả. Cần hướng dẫn rõ nhiệm vụ và phân vai trong nhóm.',
            'Giờ học đạt yêu cầu ở mức cơ bản; nhiều HS còn chậm, chưa hoàn thành bài đúng thời gian. Cần điều chỉnh lượng bài tập vừa sức, hỗ trợ cá nhân kịp thời.',
            'Một số HS chưa chuẩn bị bài, đồ dùng học tập; khả năng tiếp thu chưa đồng đều. Cần nhắc nhở chuẩn bị bài, phối hợp với gia đình đôn đốc HS.'
        ],
        toan: [
            'HS nắm kiến thức {bai} chưa chắc, nhiều em tính còn sai, chậm. Cần củng cố bảng tính, cách đặt tính và luyện tập thêm.',
            'Nhiều HS chưa hiểu yêu cầu bài toán, còn lúng túng khi giải. Cần hướng dẫn HS đọc kĩ đề, phân tích bài toán bằng hình vẽ, đồ dùng trực quan.',
            'Lớp {lop} hoàn thành bài ở mức cơ bản; kĩ năng vận dụng của HS còn hạn chế. Cần tăng cường hoạt động thực hành với đồ dùng trực quan.',
            'HS trình bày bài làm chưa khoa học, còn tẩy xóa nhiều. Cần hướng dẫn cách trình bày và rèn thói quen kiểm tra lại kết quả.',
            'Một bộ phận HS chưa hoàn thành bài tập, chưa nắm được cách làm. Cần chia nhỏ yêu cầu, kèm cặp riêng HS còn chậm.'
        ],
        tiengViet: [
            'Nhiều HS đọc còn chậm, đánh vần, chưa hiểu nội dung {bai}. Cần tăng cường luyện đọc, giải nghĩa từ khó bằng tranh ảnh, lời giải thích gần gũi.',
            'Chữ viết của nhiều HS chưa đúng mẫu, còn sai chính tả. Cần luyện viết thường xuyên, chỉ rõ lỗi để HS tự sửa.',
            'HS còn rụt rè, ngại nói, diễn đạt câu chưa rõ ý. Cần tạo môi trường giao tiếp tiếng Việt thân thiện, khuyến khích HS nói thành câu.',
            'Lớp {lop} hoàn thành bài ở mức cơ bản; vốn từ của HS còn ít, dùng từ chưa chính xác. Cần mở rộng vốn từ qua tình huống thực tế.',
            'HS chưa tích cực tham gia hoạt động đọc, viết; nhiều em chưa hoàn thành bài. Cần điều chỉnh nhiệm vụ vừa sức và hỗ trợ cá nhân kịp thời.'
        ]
    },
    'Yếu': {
        chung: [
            'Giờ học chưa đạt mục tiêu; nhiều HS chưa nắm được kiến thức {bai}, chưa hoàn thành nhiệm vụ. Cần củng cố lại kiến thức ở tiết sau và điều chỉnh cách tổ chức cho phù hợp.',
            'Lớp {lop} nề nếp chưa tốt, HS mất trật tự, thiếu tập trung. Cần chấn chỉnh nề nếp, tổ chức hoạt động ngắn, hấp dẫn để thu hút HS.',
            'HS thụ động, rất ít phát biểu; hoạt động nhóm chưa hiệu quả. Cần thiết kế lại hoạt động, giao nhiệm vụ rõ ràng, vừa sức.',
            'Đa số HS chưa đạt yêu cầu cần đạt của bài môn {mon}. Cần phụ đạo HS chưa đạt và phối hợp với gia đình kèm cặp thêm.',
            'Nhiều HS còn nhầm lẫn kiến thức, kĩ năng thực hành chưa đạt. Cần dành thêm thời gian luyện tập, củng cố kiến thức cơ bản ở các tiết sau.',
            'Nhiều HS chưa chuẩn bị sách vở, đồ dùng; khả năng tiếp thu còn hạn chế. Cần nhắc nhở thường xuyên, hỗ trợ từng em và theo dõi sự tiến bộ.'
        ],
        toan: [
            'Nhiều HS chưa nắm được kiến thức {bai}, tính toán còn sai nhiều. Cần củng cố lại kiến thức cơ bản và luyện tập thêm ở các tiết sau.',
            'HS chưa hiểu cách làm, chưa hoàn thành bài tập. Cần sử dụng đồ dùng trực quan, hướng dẫn từng bước và kèm cặp HS chưa đạt.',
            'Lớp {lop} chưa tập trung, kĩ năng tính toán của nhiều em còn yếu. Cần ổn định nề nếp, ôn lại bảng tính và kiến thức nền.',
            'Nhiều HS chưa đọc hiểu được yêu cầu bài toán, chưa tự giải được. Cần hướng dẫn HS đọc kĩ đề, tóm tắt và phân tích bài toán.',
            'Đa số HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo, giao bài tập vừa sức và theo dõi sự tiến bộ của từng em.'
        ],
        tiengViet: [
            'Nhiều HS chưa đọc được, còn đánh vần chậm, chưa hiểu nội dung {bai}. Cần luyện đọc thường xuyên, kèm cặp riêng HS đọc yếu.',
            'HS viết sai chính tả nhiều, chữ viết chưa đúng mẫu, chưa hoàn thành bài. Cần luyện viết âm, vần cơ bản và chỉ rõ lỗi cho từng em.',
            'HS rất ít nói, chưa diễn đạt được thành câu, vốn tiếng Việt còn hạn chế. Cần tăng cường giao tiếp tiếng Việt, dùng tranh ảnh, vật thật hỗ trợ.',
            'Lớp {lop} chưa tập trung, HS thiếu chủ động trong các hoạt động đọc, viết. Cần ổn định nề nếp, tổ chức hoạt động ngắn, vừa sức.',
            'Đa số HS chưa đạt yêu cầu cần đạt của bài. Cần phụ đạo, phối hợp với gia đình rèn đọc, viết cho HS.'
        ]
    }
};

(function () {
    'use strict';

    // Ghi nhớ câu tự động đã điền cho từng ô nhận xét (để biết ô nào chưa bị GV sửa)
    const cauTuDongDaDien = new WeakMap();

    function chuanHoaKhoangTrang(s) {
        return String(s || '').replace(/\s+/g, ' ').trim();
    }

    // Lấy tên môn hiển thị (chỉ phần chữ, bỏ nút giáo án và phần trong ngoặc/số)
    function layTenMon(tr) {
        let td = tr.querySelector('td[data-loai="mon"]');
        if (!td) return '';
        let mon = '';
        for (let nd of td.childNodes) { if (nd.nodeType === 3) mon += nd.textContent; }
        return chuanHoaKhoangTrang(mon.replace(/\(.*?\)/g, ' ').replace(/\d+/g, ' '));
    }

    function layNhomMon(tenMon) {
        let m = String(tenMon || '').toLowerCase();
        if (m.indexOf('toán') !== -1) return 'toan';
        if (m.indexOf('tiếng việt') !== -1 || /^tv\b/.test(m)) return 'tiengViet';
        return '';
    }

    function layNguCanh(tr) {
        let tdBai = tr.querySelector('td[data-loai="tenBai"]');
        let oBai = tdBai ? tdBai.querySelector('textarea, input') : null;
        let tenBai = chuanHoaKhoangTrang(oBai ? oBai.value : (tdBai ? tdBai.innerText : ''));
        let chonLop = document.getElementById('chonLopSo');
        return {
            mon: layTenMon(tr),
            tenBai: tenBai,
            lop: chuanHoaKhoangTrang(chonLop ? chonLop.value : '')
        };
    }

    function dienCho(mau, ng) {
        let bai = 'bài học';
        if (ng.tenBai) bai = /^bài\b/i.test(ng.tenBai) ? ng.tenBai : `bài “${ng.tenBai}”`;
        let s = mau
            .replace(/\{lop\}/g, ng.lop || '')
            .replace(/\{mon\}/g, ng.mon || '')
            .replace(/\{bai\}/g, bai);
        return chuanHoaKhoangTrang(s.replace(/\s+([,;.])/g, '$1'));
    }

    // Danh sách câu (đã điền chỗ trống) của một mức xếp loại, theo nhóm môn của tiết
    function layDanhSachCau(xepLoai, ng) {
        let bo = (window.CAU_MAU_NHAN_XET_SDB || {})[xepLoai];
        if (!bo) return [];
        let nhom = layNhomMon(ng.mon);
        let mau = [].concat((nhom && bo[nhom]) || [], bo.chung || []);
        return mau.map(m => dienCho(m, ng));
    }

    // Ô nhận xét đang trống hoặc đang là câu tự động (của bất kỳ mức nào) thì được phép thay
    function laCauTuDongHoacTrong(oNx, ng) {
        let hienTai = chuanHoaKhoangTrang(oNx.value);
        if (hienTai === '') return true;
        if (cauTuDongDaDien.get(oNx) === hienTai) return true;
        return Object.keys(window.CAU_MAU_NHAN_XET_SDB || {}).some(xl => layDanhSachCau(xl, ng).indexOf(hienTai) !== -1);
    }

    // Chọn ngẫu nhiên, ưu tiên câu chưa dùng ở các tiết khác trong bảng để các tiết không giống hệt nhau
    function chonCau(dsCau, oNx) {
        if (dsCau.length === 0) return '';
        let hienTai = chuanHoaKhoangTrang(oNx.value);
        let bang = oNx.closest('table');
        let daDung = new Set();
        if (bang) bang.querySelectorAll('td[data-loai="nhanXet"] textarea').forEach(t => {
            if (t !== oNx) daDung.add(chuanHoaKhoangTrang(t.value));
        });
        let ungVien = dsCau.filter(c => c !== hienTai && !daDung.has(c));
        if (ungVien.length === 0) ungVien = dsCau.filter(c => c !== hienTai);
        if (ungVien.length === 0) ungVien = dsCau;
        return ungVien[Math.floor(Math.random() * ungVien.length)];
    }

    function ghiVaoO(oNx, cau) {
        oNx.value = cau;
        if (cau) cauTuDongDaDien.set(oNx, cau); else cauTuDongDaDien.delete(oNx);
        oNx.style.height = 'auto';
        oNx.style.height = oNx.scrollHeight + 'px';
        // Để SoDauBai.js đánh dấu dòng thay đổi / chưa lưu như khi gõ tay
        oNx.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function layOChinh(tr) {
        let sel = tr.querySelector('td[data-loai="xepLoai"] select');
        let oNx = tr.querySelector('td[data-loai="nhanXet"] textarea');
        if (!sel || !oNx || sel.disabled || oNx.disabled || oNx.readOnly) return null;
        return { sel: sel, oNx: oNx };
    }

    // Hiện/ẩn nút "Gợi ý câu khác" theo trạng thái xếp loại của dòng
    function capNhatNut(tr) {
        let o = layOChinh(tr);
        let td = tr.querySelector('td[data-loai="nhanXet"]');
        if (!td) return;
        let nut = td.querySelector('.nut-goi-y-nx');
        let canHien = !!(o && o.sel.value && window.CAU_MAU_NHAN_XET_SDB[o.sel.value]);
        if (canHien && !nut) {
            nut = document.createElement('button');
            nut.type = 'button';
            nut.className = 'nut-goi-y-nx hide-on-print mt-0.5 px-1 text-[11px] leading-tight font-semibold text-blue-600 hover:text-blue-800 hover:underline cursor-pointer';
            nut.title = 'Đổi sang câu nhận xét mẫu khác theo mức xếp loại đã chọn';
            nut.textContent = '↻ Gợi ý câu khác';
            td.appendChild(nut);
        } else if (!canHien && nut) {
            nut.remove();
        }
    }

    function khiDoiXepLoai(sel) {
        let tr = sel.closest('tr');
        if (!tr) return;
        let o = layOChinh(tr);
        if (!o) return;
        let ng = layNguCanh(tr);
        if (laCauTuDongHoacTrong(o.oNx, ng)) {
            // Bỏ chọn xếp loại thì xóa câu tự động; chọn mức thì điền câu mới của mức đó
            let cau = o.sel.value ? chonCau(layDanhSachCau(o.sel.value, ng), o.oNx) : '';
            if (cau !== chuanHoaKhoangTrang(o.oNx.value)) ghiVaoO(o.oNx, cau);
        }
        capNhatNut(tr);
    }

    function khiBamGoiYKhac(nut) {
        let tr = nut.closest('tr');
        let o = tr ? layOChinh(tr) : null;
        if (!o || !o.sel.value) return;
        let ng = layNguCanh(tr);
        if (!laCauTuDongHoacTrong(o.oNx, ng) &&
            !confirm('Ô nhận xét đang có nội dung thầy/cô tự nhập.\nThay bằng câu gợi ý theo mức "' + o.sel.value + '"?')) {
            return;
        }
        let cau = chonCau(layDanhSachCau(o.sel.value, ng), o.oNx);
        if (cau) ghiVaoO(o.oNx, cau);
    }

    document.addEventListener('change', function (e) {
        let t = e.target;
        if (t && t.tagName === 'SELECT' && t.closest('#vungHienThiSoDauBai td[data-loai="xepLoai"]')) {
            khiDoiXepLoai(t);
        }
    });

    document.addEventListener('click', function (e) {
        let nut = e.target && e.target.closest ? e.target.closest('#vungHienThiSoDauBai .nut-goi-y-nx') : null;
        if (nut) { e.preventDefault(); khiBamGoiYKhac(nut); }
    });

    // Bảng Sổ đầu bài được vẽ lại / đồng bộ ngầm nhiều lần: quét lại để gắn nút cho các dòng đã có xếp loại
    let henQuet = null;
    function quetBang() {
        henQuet = null;
        let vung = document.getElementById('vungHienThiSoDauBai');
        if (!vung) return;
        vung.querySelectorAll('td[data-loai="nhanXet"]').forEach(td => capNhatNut(td.closest('tr')));
    }
    function batDauTheoDoi() {
        let vung = document.getElementById('vungHienThiSoDauBai');
        if (!vung) return;
        new MutationObserver(function () {
            if (!henQuet) henQuet = setTimeout(quetBang, 150);
        }).observe(vung, { childList: true, subtree: true });
        quetBang();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', batDauTheoDoi);
    else batDauTheoDoi();

    // Dùng cho kiểm thử
    window.goiYNhanXetSDB = { layDanhSachCau: layDanhSachCau, layNguCanh: layNguCanh };
})();
