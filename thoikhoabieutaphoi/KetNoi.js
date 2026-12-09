const CAU_HINH_FRONTEND = {
    URL_API_MAY_CHU: 'https://script.google.com/macros/s/AKfycbx9kV7IwtO2tFRaG3vQwQFuc4nSPxHVLnNfJma2T5H60dNFRIeeQzOe97ZDgOy7rnIqyw/exec',
    VGCA_UPLOAD_HANDLER_URL: 'https://vgca-upload.tulieuhopthanh.workers.dev/',
    TEN_DU_AN: 'QUẢN LÝ CHƯƠNG TRÌNH DẠY - HỌC THÔNG MINH',
    MA_DU_AN: 'TRUONG_TP',
    // Cấu hình chữ ký Footer hiển thị 2 dòng
    TIEU_DE_TAC_GIA: 'Thiết kế và phát triển',
    TAC_GIA_THIET_KE: 'Hoàng Ngọc Lâm',

    LINK_LOGO_TRANG_CHU: 'https://i.ibb.co/RpbMSrzj/Logo-nh-tr-ng-s-a.png',
    LINK_ICON_BANG: 'https://i.ibb.co/RpbMSrzj/Logo-nh-tr-ng-s-a.png',
    LINK_ICON_DANG_TAI: 'https://i.postimg.cc/xjzpvXCm/Logo-HL.png',
    LINK_ICON_TRONG: 'https://i.ibb.co/RpbMSrzj/Logo-nh-tr-ng-s-a.png',
    LINK_ICON_LAM_MOI: 'https://i.postimg.cc/xjzpvXCm/Logo-HL.png'
};
// =========================================================================
// KHỐI 4: CẤU HÌNH XÁC THỰC (GOOGLE IDENTITY)
// =========================================================================
const SKT_GOOGLE_CLIENT_ID = "1097384743947-1jdc5rhhmbu0s9jp5vgt814g4f4id7lu.apps.googleusercontent.com";

// =========================================================================
// KHỐI 5: PHIÊN ĐĂNG NHẬP MÁY CHỦ (BẢO MẬT)
// Sau khi đăng nhập Google, máy chủ cấp "mã phiên" (30 ngày). Mọi lời gọi tới máy chủ
// tự động gửi kèm mã phiên để máy chủ biết chính xác ai đang thao tác và kiểm tra quyền.
// =========================================================================
(function () {
    const KHOA_PHIEN = 'HT_PHIEN_MAY_CHU_' + CAU_HINH_FRONTEND.MA_DU_AN;
    window.layPhienMayChu = function () {
        try {
            const o = JSON.parse(localStorage.getItem(KHOA_PHIEN) || 'null');
            if (o && o.phien && o.hetHan && o.hetHan > Date.now()) return o;
        } catch (e) {}
        return null;
    };
    window.luuPhienMayChu = function (o) {
        try { localStorage.setItem(KHOA_PHIEN, JSON.stringify(o)); } catch (e) {}
    };
    window.xoaPhienMayChu = function () {
        try { localStorage.removeItem(KHOA_PHIEN); } catch (e) {}
    };

    const fetchGoc = window.fetch.bind(window);
    window.fetch = function (input, init) {
        try {
            const url = typeof input === 'string' ? input : ((input && input.url) || '');
            if (url && url.indexOf(CAU_HINH_FRONTEND.URL_API_MAY_CHU) === 0) {
                const p = window.layPhienMayChu();
                const method = String((init && init.method) || 'GET').toUpperCase();
                if (p) {
                    if (method === 'GET' && typeof input === 'string' && !/[?&]phien=/.test(input)) {
                        input += (input.indexOf('?') !== -1 ? '&' : '?') + 'phien=' + encodeURIComponent(p.phien);
                    } else if (method === 'POST' && init && typeof init.body === 'string') {
                        try {
                            const b = JSON.parse(init.body);
                            if (b && typeof b === 'object' && !Array.isArray(b) && !b.phien) {
                                b.phien = p.phien;
                                init = Object.assign({}, init, { body: JSON.stringify(b) });
                            }
                        } catch (eBody) {}
                    }
                }
                const ketQua = fetchGoc(input, init);
                if (method === 'POST') {
                    // Phiên hết hạn -> xoá phiên cũ để lần mở trang sau hiện lại nút Đăng nhập
                    ketQua.then(res => {
                        try {
                            res.clone().json().then(j => {
                                if (j && j.trangThai === 'loi_phien' && j.maLoi === 'PHIEN_HET_HAN') {
                                    window.xoaPhienMayChu();
                                    if (typeof window.xoaPhienDangNhap === 'function') window.xoaPhienDangNhap();
                                    if (typeof window.hienThongBaoNoiHeThong === 'function') window.hienThongBaoNoiHeThong('⏰ Phiên đăng nhập đã hết hạn. Vui lòng Đăng xuất rồi Đăng nhập lại để tiếp tục lưu dữ liệu.', 'loi');
                                }
                            }).catch(() => {});
                        } catch (eClone) {}
                    }).catch(() => {});
                }
                return ketQua;
            }
        } catch (e) {}
        return fetchGoc(input, init);
    };
})();
