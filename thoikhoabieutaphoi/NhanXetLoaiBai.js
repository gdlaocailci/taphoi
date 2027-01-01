// =========================================================================
// NHẬN XÉT GIỜ HỌC THEO LOẠI BÀI (bổ trợ cho GoiYNhanXet.js, chỉ dùng cho Sổ đầu bài)
// 1) xacDinhLoai: đọc Tên bài + Tiết PPCT để biết tiết đó là Kiểm tra, Ôn tập, Thực hành, Tiết 1 (bài mới),
//    Chào cờ hay Sinh hoạt lớp. Không nhận ra thì trả '' -> dùng câu theo môn như trước.
// 2) BO_CAU: câu mẫu cho từng loại bài. {kn} được thay bằng kĩ năng đặc trưng của môn.
//    Quản trị thay được câu trên sheet NHANXET_MAU: cột Nhóm môn ghi "Loại bài: Ôn tập", "Loại bài: Tiết 1"...
// 3) locTheoChuDe: bỏ câu theo môn nói về nội dung không có trong bài (VD: "phân số" ở bài xem đồng hồ).
// =========================================================================
(function () {
    'use strict';

    // Chữ thường, GIỮ DẤU (để "độc đáo" không bị hiểu là "đọc"), chỉ còn chữ và số, có khoảng trắng hai đầu
    function chuanHoa(s) {
        return ' ' + String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim() + ' ';
    }

    // Kĩ năng đặc trưng của môn, điền vào {kn}. Khóa là tên nhóm môn bỏ dấu như trong GoiYNhanXet.js
    const KY_NANG = {
        'toan': 'tính và giải toán',
        'tieng viet': 'đọc, viết, nói và nghe',
        'tin hoc': 'thao tác trên máy tính',
        'dao duc': 'xử lí tình huống',
        'tu nhien va xa hoi': 'quan sát và liên hệ thực tế',
        'khoa hoc': 'giải thích hiện tượng',
        'lich su va dia li': 'khai thác tư liệu, bản đồ',
        'cong nghe': 'sử dụng đồ dùng công nghệ',
        'giao duc the chat': 'thực hiện động tác',
        'am nhac': 'hát và gõ đệm',
        'mi thuat': 'vẽ và tạo sản phẩm',
        'hdtn': 'xử lí tình huống'
    };
    const KY_NANG_CHUNG = 'làm bài tập';

    // ---------------------------------------------------------------------
    // NHẬN BIẾT LOẠI BÀI
    // ---------------------------------------------------------------------
    // Các đoạn của tên bài sau khi bỏ "Bài 12.", "Chủ đề 4:", "Tuần 17 -"
    function tachDoan(tenBai) {
        return String(tenBai || '').split(/[:.;_–—]|-\s|\s-/).map(chuanHoa)
            .filter(d => d.trim() && !/^ (bài|chủ đề|tuần|tiết) \d+\p{L}? $/u.test(d));
    }

    // Tiết 1 của bài dạy từ 2 tiết trở lên: "(Tiết 1)", "tiết 1/3", "(T1)", "- T1", "(1/7)". "Tiết 1/1" không tính.
    function laTietDau(tenBai) {
        let s = String(tenBai || '').normalize('NFC').toLowerCase();
        let m = s.match(/(?:^|[^\p{L}\p{N}])(?:tiết|t)\s*1(?![\d.])(?:\s*\/\s*(\d+))?/u) || s.match(/\(\s*1\s*\/\s*(\d+)\s*\)/);
        return !!m && m[1] !== '1';
    }

    function laTietAI(ng) { return /(^|[^A-Za-zÀ-ỹ])(GD)?AI(?![A-Za-zÀ-ỹ])|trí tuệ nhân tạo|TTNT/.test(String(ng.tenBai || '')); }
    function laTietTangCuong(ng) { return /^ (tc|tăng cường) /.test(chuanHoa(ng.mon)); }

    function xacDinhLoai(ng, khoaMon) {
        if (String(ng.tietPPCT || '').trim().toUpperCase() === 'KT') return 'Kiểm tra';
        let t = chuanHoa(ng.tenBai);
        let doan = tachDoan(ng.tenBai);
        let dau = doan[0] || ' ';

        if (khoaMon === 'hdtn') {
            if (/ (dưới cờ|chào cờ|shdc) /.test(t)) return 'Chào cờ';
            if (/ (sinh hoạt lớp|shl|sinh hoạt sao|sơ kết tuần) /.test(t)) return 'Sinh hoạt lớp';
        }

        // "Ôn tập và đánh giá cuối HKI - Kiểm tra viết": phần kiểm tra ghi riêng thì tính là kiểm tra
        if (doan.some(d => /^ (kiểm tra|khảo sát|phiếu đánh giá) /.test(d))) return 'Kiểm tra';

        // Âm nhạc: một tiết thường ghép "học hát - ôn nhạc cụ", chỉ tính ôn tập khi phần ôn đứng đầu
        let choOn = khoaMon === 'am nhac' ? dau : t;
        if (/ (ôn tập|ôn luyện|luyện tập|củng cố|review) /.test(choOn) || /^ (ôn|luyện (đọc|viết|toán)) /.test(dau)) return 'Ôn tập';

        if (/ (kiểm tra|đánh giá|khảo sát) (định (kì|kỳ)|cuối|giữa|học (kì|kỳ)|hk|ck|chk)/.test(t) ||
            (khoaMon === 'tieng anh' && / test /.test(t))) return 'Kiểm tra';

        if (doan.some(d => /^ (thực hành|trải nghiệm|vận dụng|trưng bày|sáng tạo âm nhạc|làm sản phẩm|tổ chức hoạt động vận dụng) /.test(d))) return 'Thực hành';

        if (laTietAI(ng)) return laTietDau(ng.tenBai) ? 'Tiết 1' : '';
        if (laTietTangCuong(ng)) return 'Ôn tập';     // Tiết tăng cường là tiết củng cố, luyện tập
        if (khoaMon !== 'hdtn' && laTietDau(ng.tenBai)) return 'Tiết 1';
        return '';
    }

    // ---------------------------------------------------------------------
    // LỌC CÂU THEO MÔN CHO ĐÚNG NỘI DUNG BÀI
    // cau: dấu hiệu chủ đề trong câu mẫu; bai: tên bài phải có dấu hiệu này thì câu mới được dùng.
    // khiRo: chỉ lọc khi tên bài nêu rõ một trong các chủ đề của môn (VD tên bài có ghi "Đọc", "Viết").
    // khoiTu / khoiDen: câu chỉ hợp với khối lớp trong khoảng này.
    // ---------------------------------------------------------------------
    const CHU_DE = {
        'toan': [
            { cau: / phân số /, bai: / (phân số|hỗn số|tỉ số) / },
            { cau: / (hình|các hình|dụng cụ đo) /, bai: / (hình|đường thẳng|đường tròn|đường gấp khúc|đường cong|đoạn thẳng|điểm|góc|chu vi|diện tích|thể tích|song song|vuông góc) / },
            { cau: / đơn vị /, bai: / (đơn vị|đo|đo lường|mét|gam|lít|yến|tạ|tấn|khối lượng|độ dài|dung tích|diện tích|thể tích|héc ta|ki lô mét|ki lô gam|tiền) / },
            { cau: / biểu thức /, bai: / (biểu thức|tính chất) / },
            { cau: / (số liệu|biểu đồ) /, bai: / (số liệu|biểu đồ|thống kê|kiểm đếm|khả năng|xác suất) / },
            { cau: / (đồng hồ|thời gian|xem được giờ) /, bai: / (đồng hồ|thời gian|giờ|phút|ngày|lịch|thế kỉ|thế kỷ|vận tốc) / },
            // Câu về phép tính không dùng cho bài hình học, xem giờ, xem lịch
            { cau: / (phép tính|các phép tính|đặt tính|tính nhẩm|tính nhanh|tính đúng|bảng tính|các số|sắp xếp số|số lớn) /, khongBai: / (hình|đường thẳng|đường tròn|đường gấp khúc|đoạn thẳng|góc|song song|vuông góc|đồng hồ|ngày|lịch|vị trí) / }
        ],
        'tieng viet': [
            { cau: / (so sánh|nhân hoá|nhân hóa|từ loại|đoạn văn|đoạn ngắn|diễn cảm|ngữ pháp|kiểu câu|các kiểu câu) /, khoiTu: 2 },
            { cau: / (so sánh|nhân hoá|nhân hóa) /, khoiTu: 3 },
            { cau: / (đánh vần|âm vần|đọc liền từ) /, khoiDen: 2 },
            { cau: / (đọc|bài đọc|nhân vật) /, bai: / (đọc|tập đọc) /, khiRo: true },
            { cau: / (viết|chính tả|đoạn văn) /, bai: / (viết|chính tả|đoạn văn|bài văn|văn tả) /, khiRo: true },
            { cau: / (kể|nói) /, bai: / (nói và nghe|kể chuyện|kể lại) /, khiRo: true },
            { cau: / (từ ngữ|đặt câu|dấu câu|kiểu câu|từ loại|so sánh|nhận biết từ) /, bai: / (luyện từ|từ ngữ|dấu câu|từ chỉ|tính từ|động từ|danh từ|đại từ|biện pháp|kết từ) /, khiRo: true }
        ],
        'tin hoc': [
            { cau: / (gõ|bàn phím) /, bai: / (bàn phím|gõ|soạn thảo|văn bản) / },
            { cau: / (tệp|thư mục) /, bai: / (tệp|thư mục|sắp xếp|lưu) / },
            { cau: / (soạn thảo|soạn được văn bản) /, bai: / (soạn thảo|văn bản) / },
            { cau: / trình chiếu /, bai: / (trình chiếu|trang chiếu|hiệu ứng) / },
            { cau: / (chương trình|lệnh|các lệnh) /, bai: / (chương trình|lệnh|lập trình|scratch|nhân vật) / },
            { cau: / (thông tin|internet|trên mạng) /, bai: / (thông tin|internet|mạng|tìm kiếm|ai) / }
        ],
        'tu nhien va xa hoi': [
            { cau: / thời tiết /, bai: / (thời tiết|nắng|mưa|mùa|các mùa|thiên tai|bão) / },
            { cau: / (thành viên|các thành viên) /, bai: / (gia đình|thành viên|họ hàng|thế hệ|nghề|trường) / },
            { cau: / (cây|con vật) /, bai: / (cây|con vật|thực vật|động vật|vật nuôi) / },
            { cau: / (vệ sinh|sức khoẻ|sức khỏe) /, bai: / (cơ thể|cơ quan|vệ sinh|sức khoẻ|sức khỏe|ăn|giác quan) / },
            { cau: / (cảnh quan|ở địa phương) /, bai: / (địa phương|cộng đồng|quê|cảnh|hàng hoá|hàng hóa|tết|lễ hội|di tích) / },
            { cau: / (nguy hiểm|an toàn) /, bai: / (an toàn|nguy hiểm|phòng tránh|giao thông|ngộ độc|hoả hoạn|hỏa hoạn|cháy) / }
        ],
        'khoa hoc': [
            { cau: / (vòng đời|chuỗi thức ăn) /, bai: / (vòng đời|phát triển|sinh sản|chuỗi|thức ăn) / },
            { cau: / (của chất|vật chất|vật liệu theo|vật liệu quen) /, bai: / (chất|vật liệu|nước|không khí|dung dịch|hỗn hợp) / },
            { cau: / (sức khoẻ|sức khỏe) /, bai: / (sức khoẻ|sức khỏe|dinh dưỡng|ăn|ăn uống|bệnh|cơ thể|tuổi) / },
            { cau: / (môi trường|năng lượng) /, bai: / (môi trường|năng lượng|ô nhiễm|bảo vệ|nguồn nước|điện) / }
        ],
        'cong nghe': [
            { cau: / chăm sóc cây /, bai: / (cây|hoa) / },
            { cau: / (lắp ghép|mô hình) /, bai: / (lắp ghép|lắp ráp|mô hình) / },
            { cau: / vạch dấu /, bai: / (làm|thủ công|đồ chơi|biển báo) / },
            { cau: / (sản phẩm|vật liệu) /, bai: / (làm|thủ công|đồ chơi|biển báo|cây|hoa|lắp ghép|lắp ráp|mô hình|sản phẩm|thiết kế) / }
        ],
        'giao duc the chat': [
            { cau: / bóng /, bai: / bóng / },
            { cau: / chạy nhảy /, bai: / (chạy|nhảy|bật|bật xa) / }
        ],
        'am nhac': [
            { cau: / đọc nhạc /, bai: / (đọc nhạc|lý thuyết âm nhạc|lí thuyết âm nhạc) /, khiRo: true },
            { cau: / nghe nhạc /, bai: / (nghe nhạc|thường thức|ttan|ttân|tttan) /, khiRo: true },
            { cau: / nhạc cụ /, bai: / (nhạc cụ|tiết tấu|trống|quả nhạc) /, khiRo: true },
            { cau: / gõ đệm /, bai: / (hát|bài hát|nhạc cụ|tiết tấu|trống) /, khiRo: true },
            { cau: / (hát|bài hát|lời ca) /, bai: / (hát|bài hát) /, khiRo: true }
        ],
        'dao duc': [
            { cau: / (nhận lỗi|sửa lỗi) /, bai: / lỗi / }
        ],
        'hdtn': [
            { cau: / (sinh hoạt lớp|cán bộ lớp) /, bai: / (sinh hoạt lớp|shl) / },
            { cau: / (việc nhà|tự phục vụ) /, bai: / (nhà|việc nhà|tự lực|tự phục vụ|gia đình|ngăn nắp) / },
            { cau: / kế hoạch nhóm /, bai: / (kế hoạch|kinh doanh|gây quỹ|quỹ) / },
            { cau: / (điểm mạnh|sở thích) /, bai: / (điểm mạnh|sở thích|bản thân|khả năng|tự hào) / },
            { cau: / quê hương /, bai: / (quê|quê hương|gia đình|trường|yêu thương) / }
        ]
    };

    function locTheoChuDe(dsCau, khoaMon, ng) {
        let quyTac = CHU_DE[khoaMon];
        if (!quyTac) return dsCau;
        let t = chuanHoa(ng.tenBai);
        let khoi = parseInt((String(ng.lop || '').match(/\d+/) || [])[0], 10) || 0;
        let tenBaiRo = quyTac.some(q => q.khiRo && q.bai.test(t));
        let kq = dsCau.filter(cau => {
            let c = chuanHoa(cau);
            let khop = quyTac.filter(q => q.cau.test(c));
            // Giới hạn khối lớp và bài cấm: vi phạm một điều là bỏ câu
            if (khop.some(q => khoi && ((q.khoiTu && khoi < q.khoiTu) || (q.khoiDen && khoi > q.khoiDen)))) return false;
            if (khop.some(q => q.khongBai && q.khongBai.test(t))) return false;
            // Chủ đề: câu nói về nhiều chủ đề thì chỉ cần bài có một trong số đó
            let canBai = khop.filter(q => q.bai && (!q.khiRo || tenBaiRo));
            return !canBai.length || canBai.some(q => q.bai.test(t));
        });
        return kq.length ? kq : dsCau;
    }

    // Môn thực hành (thể chất, âm nhạc, mĩ thuật) không làm bài viết: bỏ câu nói về đề, câu hỏi, nộp bài
    function locTheoMonThucHanh(dsCau, khoaMon) {
        if (['giao duc the chat', 'am nhac', 'mi thuat'].indexOf(khoaMon) === -1) return dsCau;
        let kq = dsCau.filter(c => !/ (đề|câu|nộp|trình bày|bỏ trống) /.test(chuanHoa(c)));
        return kq.length ? kq : dsCau;
    }

    // ---------------------------------------------------------------------
    // CÂU MẪU THEO LOẠI BÀI (chỉ mô tả, đánh giá tiết học; không ghi tên môn, tên bài)
    // ---------------------------------------------------------------------
    const BO_CAU = {
        'Ôn tập': {
            'Tốt': [
                'HS hệ thống được kiến thức đã học, vận dụng chắc chắn khi {kn}. Giờ ôn tập hiệu quả.',
                'HS nhớ kiến thức cũ, hoàn thành tốt các bài luyện tập. Tiết ôn tập đạt mục tiêu.',
                'Kĩ năng {kn} của HS được củng cố vững chắc. Giờ ôn tập đạt kết quả tốt.',
                'HS tự giác luyện tập, biết phát hiện và sửa lỗi sai của mình. Giờ ôn tập hiệu quả.',
                'HS nhắc lại đúng nội dung trọng tâm, làm bài nhanh và chính xác. Tiết ôn tập đạt mục tiêu.',
                'HS trao đổi nhóm sôi nổi để tổng hợp kiến thức, trình bày rõ ràng. Giờ ôn tập hiệu quả.',
                'HS liên kết tốt kiến thức giữa các bài đã học, trả lời đúng câu hỏi. Giờ học hiệu quả.',
                'HS tham gia trò chơi ôn tập hào hứng, khắc sâu kiến thức đã học. Lớp học sôi nổi.',
                'HS tiến bộ rõ khi {kn}, tự tin chia sẻ cách làm. Tiết ôn tập đạt kết quả tốt.',
                'HS chủ động hỏi lại phần chưa rõ, hoàn thành đủ nhiệm vụ ôn tập. Giờ học hiệu quả.',
                'HS nắm vững kiến thức trọng tâm, giúp đỡ bạn cùng ôn luyện. Tiết ôn tập đạt mục tiêu.',
                'HS làm đúng các dạng bài đã học, trình bày cẩn thận, sạch đẹp. Giờ ôn tập hiệu quả.'
            ],
            'Khá': [
                'HS nhớ được kiến thức cơ bản; vài em còn lúng túng khi {kn}. Giờ ôn tập đạt khá.',
                'HS hoàn thành các bài luyện tập; vài em làm còn chậm. Tiết ôn tập đạt kết quả khá.',
                'HS nhắc lại được nội dung đã học; hệ thống kiến thức chưa thật đầy đủ. Kết quả đạt khá.',
                'HS ôn luyện nghiêm túc; vài em còn lặp lại lỗi sai cũ. Giờ ôn tập đạt khá.',
                'Đa số HS nắm chắc kiến thức; vài em còn quên nội dung đã học. Kết quả đạt khá.',
                'HS tham gia ôn tập tích cực; liên kết kiến thức giữa các bài còn hạn chế. Kết quả đạt khá.',
                'Kĩ năng {kn} được củng cố; vài em chưa thành thạo. Tiết ôn tập đạt khá.',
                'HS làm đúng bài quen thuộc; gặp dạng bài tổng hợp còn lúng túng. Kết quả đạt khá.',
                'HS trao đổi nhóm khá tốt; vài em chưa chủ động nhắc lại kiến thức. Lớp học tập nghiêm túc.',
                'HS trả lời được câu hỏi ôn tập; vài em diễn đạt chưa đủ ý. Kết quả đạt khá.',
                'HS biết sửa lỗi khi được gợi ý; vài em chưa tự kiểm tra bài. Giờ ôn tập đạt khá.',
                'HS hoàn thành nhiệm vụ ôn tập; vài em trình bày chưa cẩn thận. Kết quả chung đạt khá.'
            ],
            'TB': [
                'HS nhớ kiến thức chưa chắc, còn lúng túng khi {kn}. Hiệu quả giờ ôn tập chưa cao.',
                'HS mới nhắc lại được một phần nội dung đã học. Kết quả ôn tập chưa đồng đều.',
                'Nhiều HS còn quên kiến thức cũ, làm bài luyện tập chậm. Hiệu quả giờ ôn tập chưa cao.',
                'HS còn lặp lại lỗi sai cũ khi làm bài, ít phát biểu. Không khí ôn tập còn trầm.',
                'HS chưa hệ thống được kiến thức giữa các bài đã học. Giờ ôn tập đạt yêu cầu tối thiểu.',
                'Một số HS chưa hoàn thành bài luyện tập đúng thời gian. Kết quả ôn tập chưa đồng đều.'
            ],
            'Yếu': [
                'HS quên nhiều kiến thức đã học, chưa làm được bài luyện tập. Giờ ôn tập chưa đạt mục tiêu.',
                'Kĩ năng {kn} của HS còn yếu, chưa được củng cố. Tiết ôn tập chưa đạt mục tiêu.',
                'HS chưa nhắc lại được nội dung trọng tâm đã học. Hiệu quả giờ ôn tập còn thấp.',
                'HS thụ động, chưa tham gia ôn luyện, nhiều em bỏ trống bài. Giờ ôn tập chưa đạt yêu cầu.',
                'Đa số HS làm sai các dạng bài đã học. Kết quả tiết ôn tập còn thấp.',
                'HS chưa tập trung, nề nếp giờ ôn tập chưa tốt. Mục tiêu củng cố kiến thức chưa đạt.'
            ]
        },
        'Kiểm tra': {
            'Tốt': [
                'HS làm bài nghiêm túc, tự giác, đúng thời gian quy định. Giờ kiểm tra diễn ra đúng yêu cầu.',
                'Lớp trật tự, HS đọc kĩ yêu cầu, hoàn thành đầy đủ bài kiểm tra. Tiết học đạt mục tiêu.',
                'HS chuẩn bị đồ dùng chu đáo, tập trung làm bài, không trao đổi riêng. Giờ kiểm tra nghiêm túc.',
                'HS tự tin, bình tĩnh làm bài, trình bày rõ ràng, sạch đẹp. Giờ kiểm tra đạt yêu cầu.',
                'HS hiểu rõ nhiệm vụ, thực hiện độc lập, hoàn thành đúng giờ. Giờ kiểm tra đạt kết quả tốt.',
                'HS vận dụng tốt kiến thức đã học để hoàn thành nhiệm vụ kiểm tra. Nề nếp lớp rất tốt.',
                'HS có ý thức tự giác, trung thực trong suốt giờ kiểm tra. Cả lớp hoàn thành bài đúng giờ.',
                'HS biết phân bổ thời gian hợp lí, soát lại bài trước khi nộp. Giờ kiểm tra nghiêm túc.'
            ],
            'Khá': [
                'HS làm bài nghiêm túc; vài em hoàn thành còn chậm. Giờ kiểm tra đạt yêu cầu khá.',
                'Lớp trật tự; vài em chưa đọc kĩ yêu cầu của đề. Giờ kiểm tra diễn ra đúng quy định.',
                'Đa số HS hoàn thành bài đúng giờ; vài em còn bỏ sót câu. Giờ kiểm tra đạt khá.',
                'HS có ý thức tự giác làm bài; vài em trình bày chưa cẩn thận. Giờ kiểm tra đạt khá.',
                'HS tập trung làm bài; vài em chưa soát lại trước khi nộp. Nề nếp lớp khá tốt.',
                'HS hiểu nhiệm vụ; vài em còn thiếu tự tin khi làm bài. Giờ kiểm tra đạt yêu cầu khá.',
                'HS chuẩn bị đồ dùng khá đầy đủ; vài em phân bổ thời gian chưa hợp lí. Kết quả đạt khá.',
                'HS thực hiện được yêu cầu kiểm tra; vài em còn lúng túng ở phần vận dụng. Kết quả đạt khá.'
            ],
            'TB': [
                'Một số HS chưa hoàn thành bài kiểm tra đúng thời gian quy định. Kết quả chưa đồng đều.',
                'HS làm được phần cơ bản, còn lúng túng ở phần vận dụng. Giờ kiểm tra đạt yêu cầu tối thiểu.',
                'Nhiều HS chưa đọc kĩ đề, còn bỏ sót câu hỏi. Kết quả giờ kiểm tra chưa cao.',
                'Vài HS chưa tập trung, lớp còn có lúc mất trật tự. Nề nếp giờ kiểm tra chưa tốt.'
            ],
            'Yếu': [
                'Nhiều HS chưa hoàn thành bài kiểm tra, còn bỏ trống nhiều câu. Giờ kiểm tra chưa đạt yêu cầu.',
                'HS chưa hiểu yêu cầu của đề, làm bài sai nhiều. Kết quả giờ kiểm tra còn thấp.',
                'Lớp mất trật tự, HS chưa tự giác khi làm bài. Nề nếp giờ kiểm tra chưa đạt.',
                'HS chưa nắm kiến thức đã học nên chưa làm được bài. Kết quả giờ kiểm tra còn thấp.'
            ]
        },
        'Thực hành': {
            'Tốt': [
                'HS thực hành đúng các bước, thao tác thành thạo, an toàn. Giờ thực hành đạt kết quả tốt.',
                'HS vận dụng tốt kiến thức đã học vào hoạt động thực hành. Tiết học đạt mục tiêu.',
                'HS tích cực trải nghiệm, hợp tác nhóm ăn ý, hoàn thành đủ nhiệm vụ. Giờ thực hành hiệu quả.',
                'HS chuẩn bị đồ dùng chu đáo, thực hành cẩn thận, đúng yêu cầu. Giờ học hiệu quả.',
                'HS tự tin trình bày kết quả thực hành, biết nhận xét bài của bạn. Tiết học đạt mục tiêu.',
                'HS hứng thú thực hành, mạnh dạn nêu ý tưởng, cách làm sáng tạo. Lớp học sôi nổi.',
                'HS liên hệ tốt bài thực hành với tình huống trong cuộc sống. Giờ học đạt kết quả tốt.',
                'HS phân công nhóm hợp lí, mọi thành viên đều được thực hành. Giờ thực hành hiệu quả.',
                'HS nắm chắc cách làm, tự hoàn thành nhiệm vụ, hỗ trợ bạn kịp thời. Giờ học hiệu quả.',
                'HS thực hành đúng thời gian, kết quả chính xác, thu dọn đồ dùng gọn gàng. Giờ học hiệu quả.'
            ],
            'Khá': [
                'HS thực hành đúng các bước chính; vài em thao tác còn chậm. Giờ thực hành đạt khá.',
                'HS vận dụng được kiến thức vào thực hành; vài em còn lúng túng. Kết quả đạt khá.',
                'HS tham gia trải nghiệm tích cực; vài em còn để bạn làm thay. Giờ thực hành đạt khá.',
                'HS hoàn thành nhiệm vụ thực hành; kết quả của vài nhóm chưa thật chính xác. Tiết học đạt khá.',
                'HS chuẩn bị đồ dùng khá đầy đủ; vài em thực hành chưa cẩn thận. Kết quả đạt khá.',
                'HS trình bày được kết quả thực hành; vài em nói còn thiếu tự tin. Giờ học đạt khá.',
                'HS hiểu cách làm; vài em chưa thực hiện đúng thứ tự các bước. Giờ thực hành đạt khá.',
                'HS hợp tác nhóm khá tốt; phân công công việc chưa thật đồng đều. Kết quả thực hành đạt khá.',
                'HS làm được theo hướng dẫn; ý tưởng riêng còn ít. Giờ thực hành đạt mục tiêu cơ bản.',
                'HS hứng thú thực hành; liên hệ với cuộc sống còn hạn chế. Kết quả chung đạt khá.'
            ],
            'TB': [
                'HS thực hành còn lúng túng, chưa nhớ thứ tự các bước. Hiệu quả giờ thực hành chưa cao.',
                'Nhóm thực hành chưa hiệu quả, vài em còn đứng ngoài hoạt động. Kết quả chưa đồng đều.',
                'Một số HS chưa hoàn thành nhiệm vụ thực hành đúng thời gian. Giờ học đạt yêu cầu tối thiểu.',
                'HS chưa chuẩn bị đủ đồ dùng, thực hành còn chậm. Hiệu quả giờ học chưa cao.',
                'HS làm theo mẫu nhưng chưa hiểu rõ cách làm, kết quả còn sai sót. Hiệu quả chưa cao.'
            ],
            'Yếu': [
                'HS chưa thực hiện được các bước thực hành theo yêu cầu. Giờ thực hành chưa đạt mục tiêu.',
                'HS thiếu đồ dùng, nhiều em chưa tham gia thực hành. Hiệu quả giờ học còn thấp.',
                'HS thụ động, chưa vận dụng được kiến thức vào thực hành. Tiết học chưa đạt mục tiêu.',
                'Nề nếp giờ thực hành chưa tốt, nhiều nhóm chưa hoàn thành nhiệm vụ. Kết quả còn thấp.',
                'Đa số HS chưa biết cách làm, kết quả thực hành sai nhiều. Mục tiêu tiết học chưa đạt.'
            ]
        },
        'Tiết 1': {
            'Tốt': [
                'HS tiếp cận kiến thức mới nhanh, hiểu nội dung trọng tâm. Tiết mở đầu bài học hiệu quả.',
                'HS hứng thú với bài mới, tích cực khám phá, phát biểu sôi nổi. Tiết học đạt mục tiêu.',
                'HS kết nối tốt điều đã biết với kiến thức mới. Giờ học đạt kết quả tốt.',
                'HS chủ động tìm hiểu bài mới, trả lời đúng câu hỏi gợi mở. Giờ học hiệu quả.',
                'HS nắm được kiến thức mới, bước đầu vận dụng đúng khi {kn}. Tiết học đạt mục tiêu.',
                'HS khởi động vui, tập trung theo dõi, tự rút ra kiến thức mới. Giờ học hiệu quả.',
                'HS chuẩn bị bài chu đáo, mạnh dạn nêu hiểu biết về bài mới. Lớp học sôi nổi.',
                'HS thảo luận nhóm tích cực để hình thành kiến thức mới. Tiết học đạt kết quả tốt.',
                'HS hiểu bài ngay tại lớp, làm đúng các bài tập đầu tiên. Giờ học hiệu quả.',
                'HS quan sát kĩ, nhận xét đúng, phát hiện được điểm mới của bài. Tiết học đạt mục tiêu.',
                'HS tự tin đặt câu hỏi, trao đổi ý kiến về nội dung mới. Không khí lớp học sôi nổi.',
                'HS ghi nhớ nhanh nội dung mới, thực hiện tốt nhiệm vụ học tập. Giờ học hiệu quả.'
            ],
            'Khá': [
                'HS hiểu kiến thức mới; vài em tiếp thu còn chậm. Kết quả tiết học đạt khá.',
                'HS tập trung tìm hiểu bài mới; vài em chưa mạnh dạn phát biểu. Kết quả đạt khá.',
                'HS nắm được nội dung chính; vài em còn lúng túng khi {kn}. Tiết học đạt khá.',
                'HS kết nối được kiến thức cũ với bài mới; vài em còn cần gợi ý. Kết quả đạt khá.',
                'HS tham gia khám phá bài mới; tự rút ra kiến thức còn hạn chế. Giờ học đạt khá.',
                'HS trả lời được câu hỏi gợi mở; vài em diễn đạt chưa rõ ý. Kết quả đạt khá.',
                'HS bước đầu hiểu bài; vận dụng kiến thức mới còn chậm. Giờ học đạt mục tiêu cơ bản.',
                'HS thảo luận nhóm khá tích cực; vài em chưa nắm chắc điểm mới. Kết quả đạt khá.',
                'HS theo dõi bài nghiêm túc; vài em ghi nhớ nội dung mới chưa chắc. Tiết học đạt khá.',
                'HS làm được bài tập đầu tiên; vài em còn nhầm lẫn kiến thức mới. Kết quả đạt khá.',
                'HS quan sát, nhận xét khá tốt; nêu kết luận còn chưa đầy đủ. Kết quả chung đạt khá.',
                'HS hứng thú với bài mới; vài em chuẩn bị bài chưa chu đáo. Giờ học đạt khá.'
            ],
            'TB': [
                'HS tiếp thu kiến thức mới còn chậm, chưa hiểu rõ nội dung trọng tâm. Hiệu quả chưa cao.',
                'HS mới nắm được một phần bài, còn lúng túng khi {kn}. Kết quả chưa đồng đều.',
                'HS ít phát biểu, chưa chủ động tìm hiểu bài mới. Không khí lớp học còn trầm.',
                'HS chưa kết nối được kiến thức cũ với bài mới. Hiệu quả giờ học chưa cao.',
                'Một số HS còn nhầm lẫn kiến thức mới, làm bài chậm. Giờ học đạt yêu cầu tối thiểu.',
                'HS chưa chuẩn bị bài, trả lời câu hỏi gợi mở còn lúng túng. Hiệu quả chưa cao.'
            ],
            'Yếu': [
                'HS chưa hiểu kiến thức mới, chưa trả lời được câu hỏi của bài. Tiết học chưa đạt mục tiêu.',
                'HS thụ động, chưa tham gia tìm hiểu bài mới. Hiệu quả giờ học còn thấp.',
                'Đa số HS chưa nắm được nội dung trọng tâm của bài mới. Tiết học chưa đạt mục tiêu.',
                'HS thiếu tập trung, nề nếp chưa tốt khi học bài mới. Mục tiêu tiết học chưa đạt.',
                'HS hổng kiến thức cũ nên chưa tiếp thu được bài mới. Kết quả học tập còn thấp.',
                'HS chưa thực hiện được nhiệm vụ đầu tiên của bài. Giờ học chưa đạt yêu cầu đề ra.'
            ]
        },
        'Chào cờ': {
            'Tốt': [
                'HS tập trung nhanh, hàng ngũ ngay ngắn, chào cờ nghiêm trang. Buổi sinh hoạt đạt mục tiêu.',
                'HS hát Quốc ca đúng, to, rõ, trang phục gọn gàng. Buổi sinh hoạt dưới cờ nghiêm túc.',
                'HS chú ý lắng nghe, tích cực hưởng ứng chủ đề sinh hoạt. Buổi sinh hoạt dưới cờ hiệu quả.',
                'HS mạnh dạn giao lưu, trả lời đúng câu hỏi theo chủ đề. Không khí sinh hoạt sôi nổi.',
                'HS giữ trật tự, nắm được nội dung thi đua của tuần. Buổi sinh hoạt đạt kết quả tốt.',
                'HS tham gia văn nghệ, trò chơi dưới cờ hào hứng, đoàn kết. Buổi sinh hoạt hiệu quả.'
            ],
            'Khá': [
                'HS chào cờ nghiêm túc; vài em xếp hàng còn chậm. Buổi sinh hoạt dưới cờ đạt khá.',
                'HS lắng nghe nội dung chủ đề; vài em còn nói chuyện riêng. Buổi sinh hoạt đạt khá.',
                'HS hát Quốc ca khá đều; vài em hát còn nhỏ. Nề nếp sinh hoạt dưới cờ khá tốt.',
                'HS tham gia đầy đủ; vài em chưa mạnh dạn giao lưu theo chủ đề. Kết quả đạt khá.',
                'HS nắm được nội dung thi đua; hưởng ứng chủ đề chưa thật sôi nổi. Kết quả đạt khá.',
                'Hàng ngũ tương đối ngay ngắn; vài em trang phục chưa gọn gàng. Buổi sinh hoạt đạt khá.'
            ],
            'TB': [
                'HS tập trung còn chậm, hàng ngũ chưa thật ngay ngắn. Nề nếp sinh hoạt dưới cờ chưa cao.',
                'Một số HS chưa chú ý lắng nghe, còn nói chuyện riêng. Hiệu quả buổi sinh hoạt chưa cao.',
                'HS ít hưởng ứng chủ đề, còn rụt rè khi giao lưu. Không khí buổi sinh hoạt còn trầm.'
            ],
            'Yếu': [
                'HS xếp hàng chậm, mất trật tự trong giờ chào cờ. Buổi sinh hoạt chưa đạt yêu cầu.',
                'Nhiều HS chưa tập trung, chưa nắm được nội dung sinh hoạt. Hiệu quả buổi sinh hoạt thấp.',
                'HS chưa nghiêm túc khi chào cờ, nề nếp chưa tốt. Mục tiêu buổi sinh hoạt chưa đạt.'
            ]
        },
        'Sinh hoạt lớp': {
            'Tốt': [
                'Cán bộ lớp điều hành tự tin, các tổ báo cáo rõ ràng. Giờ sinh hoạt lớp hiệu quả.',
                'HS nhận xét hoạt động trong tuần khách quan, chân thành. Giờ sinh hoạt đạt mục tiêu.',
                'HS mạnh dạn nhận khuyết điểm, biết khen ngợi bạn tiến bộ. Không khí sinh hoạt thân thiện, cởi mở.',
                'HS thảo luận sôi nổi, thống nhất được kế hoạch tuần tới. Giờ sinh hoạt lớp hiệu quả.',
                'HS tích cực chia sẻ theo chủ đề, liên hệ tốt với bản thân. Giờ sinh hoạt đạt mục tiêu.',
                'HS thực hiện tốt nề nếp, hào hứng tham gia hoạt động tập thể. Giờ sinh hoạt vui tươi.'
            ],
            'Khá': [
                'Cán bộ lớp điều hành khá tốt; vài tổ báo cáo còn ngắn. Giờ sinh hoạt lớp đạt khá.',
                'HS nhận xét được hoạt động trong tuần; ý kiến còn chung chung. Giờ sinh hoạt đạt khá.',
                'HS thực hiện nề nếp tương đối tốt; vài em còn vi phạm nội quy. Kết quả tuần đạt khá.',
                'HS nắm được kế hoạch tuần tới; vài em chưa mạnh dạn góp ý. Giờ sinh hoạt đạt khá.',
                'HS tham gia chia sẻ theo chủ đề; liên hệ bản thân còn hạn chế. Giờ sinh hoạt đạt khá.',
                'HS tham gia hoạt động tập thể đầy đủ; vài em chưa thật chủ động. Kết quả đạt khá.'
            ],
            'TB': [
                'Cán bộ lớp điều hành còn lúng túng, HS ít phát biểu. Hiệu quả giờ sinh hoạt chưa cao.',
                'HS nhận xét hoạt động trong tuần còn sơ sài. Giờ sinh hoạt lớp đạt yêu cầu tối thiểu.',
                'Nề nếp trong tuần chưa đều, vài em còn vi phạm nội quy. Hiệu quả giờ sinh hoạt chưa cao.'
            ],
            'Yếu': [
                'HS mất trật tự, chưa tham gia nhận xét hoạt động trong tuần. Giờ sinh hoạt chưa đạt yêu cầu.',
                'Nhiều HS vi phạm nội quy, chưa nhận ra khuyết điểm của mình. Nề nếp lớp trong tuần chưa đạt.',
                'HS thụ động, chưa nắm được kế hoạch tuần tới. Hiệu quả giờ sinh hoạt còn thấp.'
            ]
        },
        // Môn Tiếng Anh: câu viết bằng tiếng Anh, 6–10 từ
        'Ôn tập (Tiếng Anh)': {
            'Tốt': [
                'Pupils recalled vocabulary and structures accurately and confidently.',
                'Pupils completed all review tasks quickly and correctly.',
                'Pupils used learned structures fluently in pair work.',
                'Pupils joined review games actively and remembered key words.',
                'Pupils corrected their own mistakes during the review.',
                'Pupils showed clear progress across the reviewed units.'
            ],
            'Khá': [
                'Most pupils recalled key words; some needed prompts.',
                'Pupils completed review tasks; some worked rather slowly.',
                'Pupils remembered structures; some made small grammar mistakes.',
                'Pupils joined review games; a few stayed quiet.',
                'Most pupils reviewed well; some forgot earlier vocabulary.',
                'Pupils answered review questions; some answers were incomplete.'
            ],
            'TB': [
                'Pupils remembered only part of the reviewed vocabulary.',
                'Many pupils repeated old mistakes in review tasks.',
                'Some pupils did not finish the review tasks.'
            ],
            'Yếu': [
                'Most pupils forgot the vocabulary and structures reviewed.',
                'Pupils could not complete the basic review tasks.',
                'Pupils were passive; review objectives were not met.'
            ]
        },
        'Kiểm tra (Tiếng Anh)': {
            'Tốt': [
                'Pupils worked seriously and finished the test on time.',
                'Pupils followed test instructions carefully and worked independently.',
                'Pupils stayed focused and checked their answers carefully.',
                'The class was quiet, honest and well prepared.'
            ],
            'Khá': [
                'Pupils worked seriously; some needed more time.',
                'Most pupils finished the test; some missed questions.',
                'Pupils followed instructions; a few misread some questions.',
                'The class was orderly; some answers were untidy.'
            ],
            'TB': [
                'Some pupils did not finish the test on time.',
                'Many pupils answered only the basic test questions.',
                'Some pupils lost focus during the test.'
            ],
            'Yếu': [
                'Many pupils left most test questions unanswered.',
                'Pupils did not understand the test instructions.',
                'Pupils were noisy and not serious during testing.'
            ]
        },
        'Tiết 1 (Tiếng Anh)': {
            'Tốt': [
                'Pupils learned the new words quickly and accurately.',
                'Pupils explored the new lesson actively and confidently.',
                'Pupils understood the new structure and used it correctly.',
                'Pupils linked the new language to prior knowledge well.',
                'Pupils repeated the new language clearly and answered eagerly.'
            ],
            'Khá': [
                'Most pupils understood the new words; some were slow.',
                'Pupils followed the new lesson; some needed prompts.',
                'Pupils used the new structure; some made mistakes.',
                'Pupils repeated new words well; a few mispronounced them.',
                'Most pupils joined in; some hesitated with new language.'
            ],
            'TB': [
                'Pupils learned the new words slowly and hesitantly.',
                'Many pupils were confused by the new structure.',
                'Pupils rarely spoke while exploring the new lesson.'
            ],
            'Yếu': [
                'Most pupils did not understand the new language.',
                'Pupils could not repeat or recognise the new words.',
                'Pupils were passive; the new lesson objectives were unmet.'
            ]
        },
        'Thực hành (Tiếng Anh)': {
            'Tốt': [
                'Pupils practised actively and completed every task well.',
                'Pupils applied the language confidently in practical activities.',
                'Pupils cooperated well and presented their work clearly.'
            ],
            'Khá': [
                'Pupils practised well; some relied on their partners.',
                'Most pupils completed the practice; some were slow.',
                'Pupils presented their work; some lacked confidence.'
            ],
            'TB': [
                'Pupils practised with difficulty and needed constant prompts.',
                'Some groups did not finish the practical task.'
            ],
            'Yếu': [
                'Most pupils could not complete the practical task.',
                'Pupils did not take part in the practice activities.'
            ]
        }
    };

    window.NHAN_XET_LOAI_BAI_SDB = {
        BO_CAU: BO_CAU,
        TIEN_TO_NHOM: 'Loại bài: ',
        xacDinhLoai: xacDinhLoai,
        laTietAI: laTietAI,
        laTietTangCuong: laTietTangCuong,
        locTheoChuDe: locTheoChuDe,
        locTheoMonThucHanh: locTheoMonThucHanh,
        layKyNang: function (khoaMon) { return KY_NANG[khoaMon] || KY_NANG_CHUNG; }
    };
})();
