// =========================================================================
// GỢI Ý NHẬN XÉT GIỜ HỌC THEO XẾP LOẠI (CHỈ DÙNG CHO SỔ ĐẦU BÀI)
// - Chọn Xếp loại (Tốt / Khá / TB / Yếu) của một tiết thì ô "Nhận xét của GV" được tự điền
//   một câu mẫu mang đặc trưng của môn học đó.
// - Tiết ôn tập, kiểm tra, thực hành, tiết 1, chào cờ, sinh hoạt lớp dùng câu riêng của loại bài đó
//   (xem NhanXetLoaiBai.js); thiếu file này thì vẫn chạy theo môn như cũ.
// - CHỈ tự điền khi ô nhận xét đang trống hoặc đang là câu tự động; KHÔNG BAO GIỜ ghi đè
//   chữ giáo viên tự gõ. Giáo viên luôn sửa được trước khi bấm Lưu.
// - Nút "↻ Gợi ý câu khác" đổi sang câu mẫu khác cùng mức.
// - Nguồn câu mẫu (ưu tiên lần lượt):
//     1) Sheet NHANXET_MAU trên máy chủ (quản trị viên tự thêm/sửa/xoá), tải NGẦM sau khi sổ
//        đã hiện, lưu bộ nhớ máy kèm số phiên bản, chỉ tải lại khi sheet thay đổi;
//     2) Bộ câu mặc định trong file NhanXetMauMacDinh.js (khi chưa có sheet, sheet trống, mất mạng).
// - File độc lập: không sửa luồng lưu/đồng bộ của SoDauBai.js. Câu được điền vào ô nhận xét
//   rồi phát sự kiện 'input' để SoDauBai.js tự đánh dấu dòng thay đổi như khi gõ tay.
// =========================================================================
(function () {
    'use strict';

    const PHIEN_BAN_FILE_MAC_DINH = '20261211h';
    const MUC_HOP_LE = ['Tốt', 'Khá', 'TB', 'Yếu'];
    const KHOA_BO_NHO = 'NHANXET_MAU_SDB_' + ((typeof CAU_HINH_FRONTEND !== 'undefined' && CAU_HINH_FRONTEND.MA_DU_AN) || 'MAC_DINH');

    // Ghi nhớ câu tự động đã điền cho từng ô nhận xét (để biết ô nào chưa bị GV sửa)
    const cauTuDongDaDien = new WeakMap();

    // -------------------------------------------------------------------------
    // TIỆN ÍCH CHUỖI
    // -------------------------------------------------------------------------
    function chuanHoaKhoangTrang(s) {
        return String(s || '').replace(/\s+/g, ' ').trim();
    }
    // Chữ thường, bỏ dấu, đ -> d (để so khớp tên môn/nhóm môn không phụ thuộc cách gõ)
    function boDau(s) {
        return chuanHoaKhoangTrang(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd');
    }

    // -------------------------------------------------------------------------
    // BỘ CÂU MẪU ĐANG DÙNG: { khóaNhóm(bỏ dấu): { 'Tốt': [...], 'Khá': [...], ... } }
    // -------------------------------------------------------------------------
    let boCauDangDung = null;      // từ máy chủ / bộ nhớ máy
    let boCauMacDinh = null;       // từ NhanXetMauMacDinh.js
    let huaTaiMacDinh = null;

    // Chuẩn hoá dữ liệu dạng { 'Tên nhóm': { 'Tốt': [...] } } -> chỉ mục theo khóa bỏ dấu
    function lapChiMuc(duLieu) {
        let kq = {};
        if (!duLieu || typeof duLieu !== 'object') return kq;
        Object.keys(duLieu).forEach(tenNhom => {
            let khoa = boDau(tenNhom);
            if (!khoa) return;
            let nguon = duLieu[tenNhom] || {};
            kq[khoa] = kq[khoa] || {};
            MUC_HOP_LE.forEach(muc => {
                let ds = Array.isArray(nguon[muc]) ? nguon[muc].map(chuanHoaKhoangTrang).filter(Boolean) : [];
                if (ds.length) kq[khoa][muc] = (kq[khoa][muc] || []).concat(ds);
            });
        });
        return kq;
    }
    function coDuLieu(chiMuc) { return !!chiMuc && Object.keys(chiMuc).length > 0; }

    function layBoCau() {
        if (coDuLieu(boCauDangDung)) return boCauDangDung;
        if (!boCauMacDinh && window.NHAN_XET_MAU_MAC_DINH_SDB) boCauMacDinh = lapChiMuc(window.NHAN_XET_MAU_MAC_DINH_SDB);
        return boCauMacDinh || {};
    }

    function taiBoMacDinh() {
        if (window.NHAN_XET_MAU_MAC_DINH_SDB) return Promise.resolve();
        if (huaTaiMacDinh) return huaTaiMacDinh;
        huaTaiMacDinh = new Promise(resolve => {
            let s = document.createElement('script');
            s.src = 'NhanXetMauMacDinh.js?v=' + PHIEN_BAN_FILE_MAC_DINH;
            s.onload = () => resolve();
            s.onerror = () => { huaTaiMacDinh = null; resolve(); };
            document.head.appendChild(s);
        });
        return huaTaiMacDinh;
    }

    // Có sẵn câu để dùng ngay chưa (không cần chờ tải)?
    function daSanSang() { return coDuLieu(boCauDangDung) || !!window.NHAN_XET_MAU_MAC_DINH_SDB; }
    function damBaoSanSang() { return daSanSang() ? Promise.resolve() : taiBoMacDinh(); }

    // Đọc bộ câu đã lưu trên máy (đồng bộ, rất nhanh)
    let phienBanTrenMay = '';
    try {
        let o = JSON.parse(localStorage.getItem(KHOA_BO_NHO) || 'null');
        if (o && o.phienBan && o.duLieu) {
            let cm = lapChiMuc(o.duLieu);
            if (coDuLieu(cm)) { boCauDangDung = cm; phienBanTrenMay = String(o.phienBan); }
        }
    } catch (e) {}

    // Tải ngầm bộ câu từ sheet NHANXET_MAU (1 lần mỗi lần mở trang, sau khi sổ đã hiện)
    let daGoiMayChu = false;
    function taiNgamTuMayChu() {
        if (daGoiMayChu) return;
        daGoiMayChu = true;
        if (typeof CAU_HINH_FRONTEND === 'undefined' || !CAU_HINH_FRONTEND.URL_API_MAY_CHU) { taiBoMacDinh(); return; }
        let url = CAU_HINH_FRONTEND.URL_API_MAY_CHU + '?thaoTac=layNhanXetMau&phienBan=' + encodeURIComponent(phienBanTrenMay);
        let ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
        let hen = ctrl ? setTimeout(() => ctrl.abort(), 30000) : null;
        fetch(url, ctrl ? { signal: ctrl.signal } : {})
            .then(r => r.json())
            .then(kq => {
                // Máy chủ chưa cập nhật mã (không có trường phienBan) -> giữ nguyên, dùng bộ hiện có
                if (!kq || kq.trangThai !== 'thanh_cong' || typeof kq.phienBan !== 'string') { if (!daSanSang()) taiBoMacDinh(); return; }
                if (Array.isArray(kq.loi) && kq.loi.length) {
                    console.warn('[Nhận xét mẫu] Sheet NHANXET_MAU có ' + (kq.soDongLoi || kq.loi.length) + ' dòng bị bỏ qua:', kq.loi);
                }
                if (kq.khongDoi) return;
                let cm = lapChiMuc(kq.duLieu);
                if (kq.phienBan && coDuLieu(cm)) {
                    boCauDangDung = cm;
                    try { localStorage.setItem(KHOA_BO_NHO, JSON.stringify({ phienBan: kq.phienBan, duLieu: kq.duLieu })); } catch (e) {}
                } else {
                    // Sheet chưa có / trống -> dùng bộ mặc định trong code
                    boCauDangDung = null;
                    try { localStorage.removeItem(KHOA_BO_NHO); } catch (e) {}
                    taiBoMacDinh();
                }
            })
            .catch(() => { if (!daSanSang()) taiBoMacDinh(); /* Mất mạng: dùng bộ đang có trên máy hoặc bộ mặc định */ })
            .finally(() => { if (hen) clearTimeout(hen); });
    }

    // -------------------------------------------------------------------------
    // NHẬN DIỆN NHÓM MÔN TỪ TÊN MÔN TRÊN THỜI KHOÁ BIỂU
    // -------------------------------------------------------------------------
    const BI_DANH_NHOM = [
        [/toan/, 'toan'],
        [/tieng viet|\btv\b/, 'tieng viet'],
        [/tieng anh|anh van|ngoai ngu|english|^ta\b/, 'tieng anh'],
        [/tin hoc|^tin\b/, 'tin hoc'],
        [/dao duc/, 'dao duc'],
        [/tu nhien|tnxh/, 'tu nhien va xa hoi'],
        [/khoa hoc/, 'khoa hoc'],
        [/lich su|dia li|dia ly|ls ?(&|va)? ?dl|^ls\b/, 'lich su va dia li'],
        [/cong nghe/, 'cong nghe'],
        [/the chat|the duc|gdtc|^td\b/, 'giao duc the chat'],
        [/am nhac|^nhac\b/, 'am nhac'],
        [/mi thuat|my thuat/, 'mi thuat'],
        [/trai nghiem|hdtn|sinh hoat|chao co/, 'hdtn']
    ];

    function layKhoaNhom(tenMon, bo) {
        let m = boDau(tenMon);
        if (!m) return '';
        if (bo[m]) return m;
        for (let i = 0; i < BI_DANH_NHOM.length; i++) {
            if (BI_DANH_NHOM[i][0].test(m) && bo[BI_DANH_NHOM[i][1]]) return BI_DANH_NHOM[i][1];
        }
        // Nhóm do quản trị tự thêm trên sheet (VD: "Tiếng Mông"): tên môn chứa tên nhóm
        let khop = Object.keys(bo).filter(k => k !== 'chung' && m.indexOf(k) !== -1).sort((a, b) => b.length - a.length);
        return khop[0] || '';
    }

    // Câu theo môn: ưu tiên nhóm môn của tiết, không có thì dùng nhóm "Chung"
    function layCauTheoMon(xepLoai, khoa, bo) {
        let ds = (khoa && bo[khoa] && bo[khoa][xepLoai]) || [];
        return ds.length ? ds : ((bo['chung'] && bo['chung'][xepLoai]) || []);
    }

    // Câu theo loại bài: sheet NHANXET_MAU có nhóm "Loại bài: ..." thì dùng, không có thì dùng câu trong NhanXetLoaiBai.js
    function layCauTheoLoai(xepLoai, loai, khoa, bo) {
        let LB = window.NHAN_XET_LOAI_BAI_SDB;
        let ten = khoa === 'tieng anh' ? loai + ' (Tiếng Anh)' : loai;
        let tuSheet = bo[boDau(LB.TIEN_TO_NHOM + ten)];
        if (tuSheet && tuSheet[xepLoai]) return tuSheet[xepLoai];
        return (LB.BO_CAU[ten] && LB.BO_CAU[ten][xepLoai]) || [];
    }

    // Câu của mức xếp loại, đúng loại bài (ôn tập, kiểm tra, tiết 1...) và đúng nội dung bài của tiết
    function layDanhSachCau(xepLoai, ng) {
        let bo = layBoCau();
        let khoa = layKhoaNhom(ng.mon, bo);
        let LB = window.NHAN_XET_LOAI_BAI_SDB;
        if (!LB) return layCauTheoMon(xepLoai, khoa, bo).map(m => dienCho(m, ng, khoa));
        let loai = LB.xacDinhLoai(ng, khoa);
        // Tiết tăng cường dạy trí tuệ nhân tạo: nội dung không phải của môn Toán/Tiếng Việt
        if (LB.laTietTangCuong(ng) && LB.laTietAI(ng)) khoa = '';
        let ds = loai ? LB.locTheoMonThucHanh(layCauTheoLoai(xepLoai, loai, khoa, bo), khoa) : [];
        if (!ds.length) ds = LB.locTheoChuDe(layCauTheoMon(xepLoai, khoa, bo), khoa, ng);
        return ds.map(m => dienCho(m, ng, khoa));
    }

    // Mọi câu tự động có thể có của tiết (mọi mức, mọi loại bài) để nhận ra câu tự động đã lưu trước đó,
    // kể cả khi tên bài đã đổi sang loại khác
    function laCauMau(text, ng) {
        let bo = layBoCau();
        let khoa = layKhoaNhom(ng.mon, bo);
        let LB = window.NHAN_XET_LOAI_BAI_SDB;
        let cacLoai = LB ? Object.keys(LB.BO_CAU).filter(l => l.indexOf('(Tiếng Anh)') === -1) : [];
        let cacKhoa = khoa ? [khoa, ''] : [''];
        return MUC_HOP_LE.some(xl => cacKhoa.some(k =>
            [layCauTheoMon(xl, k, bo)].concat(cacLoai.map(l => layCauTheoLoai(xl, l, k, bo)))
                .some(ds => ds.some(m => dienCho(m, ng, k) === text))));
    }

    // -------------------------------------------------------------------------
    // NGỮ CẢNH TIẾT HỌC & ĐIỀN CHỖ TRỐNG (giữ tương thích nếu câu trên sheet có {lop} {mon} {bai} {kn})
    // -------------------------------------------------------------------------
    function layTenMon(tr) {
        let td = tr.querySelector('td[data-loai="mon"]');
        if (!td) return '';
        let mon = '';
        for (let nd of td.childNodes) { if (nd.nodeType === 3) mon += nd.textContent; }
        return chuanHoaKhoangTrang(mon.replace(/\(.*?\)/g, ' ').replace(/\d+/g, ' '));
    }

    function layNguCanh(tr) {
        let tdBai = tr.querySelector('td[data-loai="tenBai"]');
        let oBai = tdBai ? tdBai.querySelector('textarea, input') : null;
        let chonLop = document.getElementById('chonLopSo');
        let oTiet = tr.querySelector('td[data-loai="tiet"] input');
        return {
            mon: layTenMon(tr),
            tenBai: chuanHoaKhoangTrang(oBai ? oBai.value : (tdBai ? tdBai.innerText : '')),
            lop: chuanHoaKhoangTrang(chonLop ? chonLop.value : ''),
            tietPPCT: oTiet ? oTiet.value : ''
        };
    }

    function dienCho(mau, ng, khoa) {
        if (mau.indexOf('{') === -1) return mau;
        let bai = 'bài học';
        if (ng.tenBai) bai = /^bài\b/i.test(ng.tenBai) ? ng.tenBai : `bài “${ng.tenBai}”`;
        let s = mau.replace(/\{lop\}/g, ng.lop || '').replace(/\{mon\}/g, ng.mon || '').replace(/\{bai\}/g, bai)
            .replace(/\{kn\}/g, () => window.NHAN_XET_LOAI_BAI_SDB ? window.NHAN_XET_LOAI_BAI_SDB.layKyNang(khoa) : 'làm bài tập');
        return chuanHoaKhoangTrang(s.replace(/\s+([,;.])/g, '$1'));
    }

    // -------------------------------------------------------------------------
    // XỬ LÝ Ô NHẬN XÉT
    // -------------------------------------------------------------------------
    function laCauTuDongHoacTrong(oNx, ng) {
        let hienTai = chuanHoaKhoangTrang(oNx.value);
        if (hienTai === '') return true;
        if (cauTuDongDaDien.get(oNx) === hienTai) return true;
        return laCauMau(hienTai, ng);
    }

    // Chọn ngẫu nhiên, ưu tiên câu chưa dùng ở các tiết khác trong bảng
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
        oNx.dispatchEvent(new Event('input', { bubbles: true }));
    }

    function layOChinh(tr) {
        let sel = tr.querySelector('td[data-loai="xepLoai"] select');
        let oNx = tr.querySelector('td[data-loai="nhanXet"] textarea');
        if (!sel || !oNx || sel.disabled || oNx.disabled || oNx.readOnly) return null;
        return { sel: sel, oNx: oNx };
    }

    function capNhatNut(tr) {
        let td = tr.querySelector('td[data-loai="nhanXet"]');
        if (!td) return;
        let o = layOChinh(tr);
        let nut = td.querySelector('.nut-goi-y-nx');
        let canHien = !!(o && MUC_HOP_LE.indexOf(o.sel.value) !== -1);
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
        if (!tr || !layOChinh(tr)) return;
        capNhatNut(tr);
        damBaoSanSang().then(() => {
            let o = layOChinh(tr);
            if (!o) return;
            let ng = layNguCanh(tr);
            if (!laCauTuDongHoacTrong(o.oNx, ng)) return;
            // Bỏ chọn xếp loại thì xoá câu tự động; chọn mức thì điền câu mới của mức đó
            let cau = MUC_HOP_LE.indexOf(o.sel.value) !== -1 ? chonCau(layDanhSachCau(o.sel.value, ng), o.oNx) : '';
            if (cau !== chuanHoaKhoangTrang(o.oNx.value)) ghiVaoO(o.oNx, cau);
        });
    }

    function khiBamGoiYKhac(nut) {
        let tr = nut.closest('tr');
        if (!tr || !layOChinh(tr)) return;
        damBaoSanSang().then(() => {
            let o = layOChinh(tr);
            if (!o || !o.sel.value) return;
            let ng = layNguCanh(tr);
            if (!laCauTuDongHoacTrong(o.oNx, ng) &&
                !confirm('Ô nhận xét đang có nội dung thầy/cô tự nhập.\nThay bằng câu gợi ý theo mức "' + o.sel.value + '"?')) {
                return;
            }
            let cau = chonCau(layDanhSachCau(o.sel.value, ng), o.oNx);
            if (cau) ghiVaoO(o.oNx, cau);
        });
    }

    document.addEventListener('change', function (e) {
        let t = e.target;
        if (t && t.tagName === 'SELECT' && t.closest('#vungHienThiSoDauBai td[data-loai="xepLoai"]')) khiDoiXepLoai(t);
    });

    document.addEventListener('click', function (e) {
        let nut = e.target && e.target.closest ? e.target.closest('#vungHienThiSoDauBai .nut-goi-y-nx') : null;
        if (nut) { e.preventDefault(); khiBamGoiYKhac(nut); }
    });

    // -------------------------------------------------------------------------
    // THEO DÕI BẢNG: gắn nút cho dòng đã có xếp loại; khi sổ hiện lần đầu thì mới tải ngầm bộ câu
    // -------------------------------------------------------------------------
    let henQuet = null;
    let daLenLichTaiNgam = false;
    function lenLichTaiNgam() {
        if (daLenLichTaiNgam) return;
        daLenLichTaiNgam = true;
        // Bộ mặc định chỉ tải khi máy chủ không có bộ câu (hoặc khi GV chọn xếp loại trước lúc tải xong)
        let chay = () => taiNgamTuMayChu();
        // Chờ sổ hiện xong và trình duyệt rảnh, không tranh băng thông với lần tải sổ
        setTimeout(() => {
            if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(chay, { timeout: 2000 });
            else chay();
        }, 3000);
    }
    function quetBang() {
        henQuet = null;
        let vung = document.getElementById('vungHienThiSoDauBai');
        if (!vung) return;
        let cacO = vung.querySelectorAll('td[data-loai="nhanXet"]');
        if (cacO.length) lenLichTaiNgam();
        cacO.forEach(td => capNhatNut(td.closest('tr')));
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

    // Dùng cho kiểm thử; SoDauBai.js gọi capNhatNut ngay khi tải ngầm thay dòng (tránh dòng co lại rồi giãn ra)
    window.goiYNhanXetSDB = { layDanhSachCau: layDanhSachCau, layNguCanh: layNguCanh, capNhatNut: capNhatNut, layKhoaNhom: function (m) { return layKhoaNhom(m, layBoCau()); }, damBaoSanSang: damBaoSanSang };
})();
