let duLieuKhoaSoToanCuc = {}; // Lưu map { 1: { daKhoa: true, nguoiThucHien: '...', thoiGian: '...' } }
window.kiemTraTuanDaKhoa = function(tuan) {
    if (!tuan) return false;
    let t = parseInt(String(tuan).replace(/\D/g, ''), 10);
    return !!(duLieuKhoaSoToanCuc[t] && duLieuKhoaSoToanCuc[t].daKhoa);
};

// =========================================================================
// [QUAN TRỌNG]: HÀM CHUẨN HÓA ĐỒNG NHẤT DẤU TIẾNG VIỆT (PHỤC HỒI LẠI)
// =========================================================================
window.chuanHoaDinhDanhGiaoVien = function(tenGV) {
    if (!tenGV) return '';
    // Gộp mọi loại khoảng trắng (kể cả NBSP) và bỏ ký tự vô hình để "Phương B1" khớp dù gõ thừa/thiếu dấu cách
    let tenChuan = String(tenGV).replace(/[\u200b-\u200d\ufeff]/g, '').replace(/\s+/g, ' ').trim().toLowerCase().normalize('NFC');
    const tuDienDau = {
        'òa': 'oà', 'óa': 'oá', 'ỏa': 'oả', 'õa': 'oã', 'ọa': 'oạ',
        'òe': 'oè', 'óe': 'oé', 'ỏe': 'oẻ', 'õe': 'oẽ', 'ọe': 'oẹ',
        'ùy': 'uỳ', 'úy': 'uý', 'ủy': 'uỷ', 'ũy': 'uỹ', 'ụy': 'uỵ'
    };
    for (let [kieuCu, kieuMoi] of Object.entries(tuDienDau)) {
        tenChuan = tenChuan.replace(new RegExp(kieuCu, 'g'), kieuMoi);
    }
    return tenChuan;
};
// =========================================================================
// KHỐI 1: KIỂM SOÁT ĐĂNG NHẬP VÀ BỘ MÁY TỊNH TIẾN SỔ ĐẦU BÀI
// =========================================================================
let daTaiDuLieuSoDauBai = false;
let dangTaiDuLieuSoDauBai = false;
let duLieuTKBGopDaMap = [];
let tuDienPPCTToanCuc = {}; 
let dinhMucKhungCT = {}; 
let tuDienQuyenPhanCong = {};
let coToanQuyenSDB = false;
let maGvDangNhapHeThong = '';
let danhSachGiaoVienToanCuc = []; // [NÂNG CẤP]: Mảng lưu danh sách giáo viên toàn cục
let mapTkbToanTapToanCuc = {}; // [NÂNG CẤP]: Mảng lưu TKB toàn tập để đối chiếu sự khác biệt
let tuDienGvcnTheoLopToanCuc = {}; // [NÂNG CẤP]: Map Mã Lớp -> Mã GVCN (từ cột C sheet DM_LOP)
let tuDienSiSoTheoLopToanCuc = {}; // [NÂNG CẤP]: Map Mã Lớp -> Tổng Sĩ Số chuẩn (từ cột D sheet DM_LOP)
window.duLieuDiemDanhSDB = {}; // [NÂNG CẤP]: Map "tuan_LOP_Thu_buoi_tiet" -> { tongSiSo, coMat, vangCoPhep, vangKhongPhep, dsVangCoPhep, dsVangKhongPhep }
let tuDienHoTenGVToanCuc = {}; // [NÂNG CẤP]: Map Mã GV chuẩn hóa -> Họ Tên đầy đủ (từ cột B sheet DM_GIAOVIEN)
let quyenKhoaSdbServer = false; // [NÂNG CẤP]: Quyền khóa Sổ đầu bài (BGH) từ ma trận phân quyền máy chủ
let namHocHeThongSDB = ''; // Lưu năm học hiện tại từ máy chủ để đồng nhất khóa lưu trữ
window.duLieuTongHopSDB = {}; // [NÂNG CẤP]: Bộ nhớ cục bộ lưu nhận xét & chữ ký GVCN, BGH theo { "tuan_LOP": { nxGVCN, kyGVCN, nxBGH, kyBGH, daLuu } }
let boNhoTamTongHopVuaLuu = {}; // Bảo vệ dữ liệu nhận xét vừa lưu khỏi bị ghi đè bởi tiến trình đồng bộ ngầm

// Các biến toàn cục hỗ trợ kiểm soát trạng thái chưa lưu (Chống mất dữ liệu)
let tuanTruocDo_SDB = '';
let lopTruocDo_SDB = '';
let coThayDoiChuaLuu_SDB = false;
let dinhDanhDaNapSDB = null; // Lưu lại tài khoản đã nạp SĐB để tự động ánh xạ quyền ngay khi đăng nhập / đăng xuất
let chiMucTuanLopSDB = {}; // Chỉ mục O(1) tra cứu nhanh danh sách tiết theo "tuanSo_LOP"
let chiMucLopSDB = {}; // Chỉ mục O(1) tra cứu nhanh danh sách tiết theo "LOP"
let tapTuanChuaLuuTheoLopSDB = {}; // Chỉ mục O(1) kiểm tra nhanh các tuần có môn nhưng chưa lưu của từng lớp

// Hàm chuẩn hóa khóa số nguyên dòng thời gian O(1) - Không dùng Regex, miễn nhiễm lỗi Unicode NFC/NFD
window.tinhTimelineKeySDB = function(d) {
    let thuStr = String(d['Thứ'] || '');
    let thuOrder = 99;
    for (let i = 0; i < thuStr.length; i++) {
        let code = thuStr.charCodeAt(i);
        if (code >= 50 && code <= 55) { // Mã ASCII từ '2' đến '7'
            thuOrder = code - 48;
            break;
        }
    }
    if (thuOrder === 99 && thuStr.length > 0) {
        let low = thuStr.toLowerCase().normalize('NFC');
        if (low.indexOf('nhật') !== -1 || low.indexOf('nhat') !== -1 || low === 'cn') thuOrder = 8;
        else if (low.indexOf('hai') !== -1) thuOrder = 2;
        else if (low.indexOf('ba') !== -1) thuOrder = 3;
        else if (low.indexOf('tư') !== -1 || low.indexOf('bốn') !== -1) thuOrder = 4;
        else if (low.indexOf('năm') !== -1) thuOrder = 5;
        else if (low.indexOf('sáu') !== -1) thuOrder = 6;
        else if (low.indexOf('bảy') !== -1) thuOrder = 7;
    }

    let buoiRaw = String(d['Buổi'] || '').trim().toLowerCase().normalize('NFC');
    let buoiChuan = (buoiRaw === 'sáng' || buoiRaw === 'sang' || buoiRaw === 's') ? 'sáng' : 'chiều';
    let buoiOrder = buoiChuan === 'sáng' ? 1 : 2;
    let tietSo = d._tietSo !== undefined ? d._tietSo : (parseInt(String(d['Tiết'] || '').replace(/\D/g, ''), 10) || 0);

    d._thuChuan = (thuOrder >= 2 && thuOrder <= 7) ? ('Thứ ' + thuOrder) : (thuOrder === 8 ? 'Chủ nhật' : thuStr.trim());
    d._buoiChuan = buoiChuan;
    d._thuOrder = thuOrder;
    d._buoiOrder = buoiOrder;
    d._tietSo = tietSo;
    d._timelineKey = thuOrder * 100 + buoiOrder * 10 + tietSo;
    return d._timelineKey;
};

// [TIẾT KIỂM TRA]: Ô Tiết PPCT ghi "KT" = tiết kiểm tra do GV chủ động đặt cho dòng sổ của lớp đó.
// Tiết KT không chiếm số thứ tự PPCT (các tiết thường sau tự nối số) nhưng vẫn là 1 tiết dạy (tiến độ, thống kê).
window.laTietKiemTraSDB = function(giaTri) {
    return String(giaTri === undefined || giaTri === null ? '' : giaTri).trim().toUpperCase() === 'KT';
};

// Hàm chuẩn hóa tính số tiết PPCT tích lũy các tuần trước (< tuanMucTieu) thuần túy theo THỨ TỰ TIẾT
// Mỗi tiết thực tế trong các tuần từ 1 đến (tuanMucTieu - 1) được cộng +1 theo đúng dòng thời gian,
// tuyệt đối không dùng Math.max(TietPPCT_Thuc) để tránh lỗi lệch dây chuyền cả tuần (VD: 25 thành 28, 97 thành 109)
window.tinhBoDemTietPPCTTheoThuTu = function(lopMucTieu, tuanMucTieu) {
    let boDem = {};
    let maxTuan = parseInt(String(tuanMucTieu || '').replace(/\D/g, ''), 10) || 0;
    let lopUp = String(lopMucTieu || '').trim().toUpperCase();
    if (maxTuan <= 1 || !lopUp) return boDem;

    // [TỐI ƯU CỬA SỔ TUẦN]: Nếu tuần mục tiêu đã có sẵn bảng đếm tích lũy từ server -> dùng ngay O(1)
    if (window.ppctLuyKeTheoTuanSDB && window.ppctLuyKeTheoTuanSDB[maxTuan] && window.ppctLuyKeTheoTuanSDB[maxTuan][lopUp]) {
        return { ...window.ppctLuyKeTheoTuanSDB[maxTuan][lopUp] };
    }

    let tuanBatDauDem = 1;
    if (window.daLocGanDaySDB && window.tuanCuaSoDaTaiSDB && window.tuanCuaSoDaTaiSDB.tu > 1 && maxTuan >= window.tuanCuaSoDaTaiSDB.tu) {
        if (window.ppctLuyKeTruocCuaSoSDB && window.ppctLuyKeTruocCuaSoSDB[lopUp]) {
            boDem = { ...window.ppctLuyKeTruocCuaSoSDB[lopUp] };
        }
        tuanBatDauDem = window.tuanCuaSoDaTaiSDB.tu;
    }

    let dsTietNguon = (typeof chiMucLopSDB !== 'undefined' && chiMucLopSDB && chiMucLopSDB[lopUp])
        ? chiMucLopSDB[lopUp]
        : (typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap) ? duLieuTKBGopDaMap : []);

    let daDemSlot = new Set();
    for (let i = 0; i < dsTietNguon.length; i++) {
        let d = dsTietNguon[i];
        if (!d) continue;
        let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần'] || '').replace(/\D/g, ''), 10) || 0);
        if (t < tuanBatDauDem || t >= maxTuan) continue;
        let maLop = d._lopUpper !== undefined ? d._lopUpper : String(d['Mã Lớp'] || '').trim().toUpperCase();
        if (maLop !== lopUp) continue;
        if (d.DaLuu !== true) continue;

        let mon = String(d['Môn Học'] || '').trim();
        if (!mon || mon === '--' || mon === '---') continue;

        let tlKey = d._timelineKey !== undefined ? d._timelineKey : window.tinhTimelineKeySDB(d);
        let khoaSlot = `${t}_${maLop}_${tlKey}`;
        if (daDemSlot.has(khoaSlot)) continue;
        daDemSlot.add(khoaSlot);
        if (window.laTietKiemTraSDB(d['TietPPCT_Thuc'])) continue; // Tiết KT không chiếm số PPCT

        let monPPCT = mon.replace(/[0-9\(\)]/g, '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
        if (monPPCT) {
            boDem[monPPCT] = (boDem[monPPCT] || 0) + 1;
        }
    }
    return boDem;
};

// Gắn cơ chế bảo vệ trên mảng duLieuTKBGopDaMap để khi DoiChieuTkbSdb.js quét boDemPPCT
// luôn tính thuần túy theo thứ tự tiết (+1 mỗi tiết đã lưu, không lấy Math.max theo số tiết lỗi cũ)
window.ganBaoVeDemThuTuTietChoMangSDB = function(arr) {
    if (!Array.isArray(arr) || arr._daGanBaoVePPCT) return;
    Object.defineProperty(arr, '_daGanBaoVePPCT', { value: true, enumerable: false, configurable: true });
    const forEachGoc = Array.prototype.forEach;
    Object.defineProperty(arr, 'forEach', {
        value: function(callback, thisArg) {
            let fnStr = (typeof callback === 'function') ? callback.toString() : '';
            if (fnStr.indexOf('boDemPPCT') !== -1 && fnStr.indexOf('TietPPCT_Thuc') !== -1) {
                let daDuyetSlot = new Set();
                return forEachGoc.call(this, function(d, idx, array) {
                    if (!d) return;
                    let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần'] || '').replace(/\D/g, ''), 10) || 0);
                    let l = d._lopUpper !== undefined ? d._lopUpper : String(d['Mã Lớp'] || '').trim().toUpperCase();
                    let tlKey = d._timelineKey !== undefined ? d._timelineKey : (window.tinhTimelineKeySDB ? window.tinhTimelineKeySDB(d) : idx);
                    let kSlot = `${t}_${l}_${tlKey}`;
                    if (daDuyetSlot.has(kSlot)) return;
                    daDuyetSlot.add(kSlot);
                    if (window.laTietKiemTraSDB(d['TietPPCT_Thuc'])) return; // Tiết KT không chiếm số PPCT

                    let tietGoc = d['TietPPCT_Thuc'];
                    d['TietPPCT_Thuc'] = '';
                    try {
                        callback.call(thisArg, d, idx, array);
                    } finally {
                        d['TietPPCT_Thuc'] = tietGoc;
                    }
                });
            }
            return forEachGoc.call(this, callback, thisArg);
        },
        enumerable: false,
        configurable: true,
        writable: true
    });
};

// Hàm xây dựng chỉ mục O(1) giúp mở Sổ đầu bài, chuyển Tuần/Lớp và mở danh sách Tuần trong < 1ms
window.xayDungChiMucNhanhSDB = function() {
    if (typeof window.ganBaoVeDemThuTuTietChoMangSDB === 'function') {
        window.ganBaoVeDemThuTuTietChoMangSDB(duLieuTKBGopDaMap);
    }
    chiMucTuanLopSDB = {};
    chiMucLopSDB = {};
    tapTuanChuaLuuTheoLopSDB = {};
    window._mapKhoaTkbGopSDB = new Map();
    let thongKeLuuTuanLop = {};

    for (let i = 0; i < duLieuTKBGopDaMap.length; i++) {
        let d = duLieuTKBGopDaMap[i];
        let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần'] || '').replace(/\D/g, ''), 10) || 0);
        let l = d._lopUpper !== undefined ? d._lopUpper : String(d['Mã Lớp'] || '').trim().toUpperCase();

        d._tuanSo = t;
        d._lopUpper = l;
        window.tinhTimelineKeySDB(d);

        if (!t || !l) continue;
        let thuMap = String(d['Thứ'] || '').trim().toLowerCase();
        let buoiMap = String(d['Buổi'] || '').trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
        let tietMap = String(d['Tiết'] || '').trim();
        window._mapKhoaTkbGopSDB.set(`${t}_${l}_${thuMap}_${buoiMap}_${tietMap}`, i);
        let kTL = `${t}_${l}`;
        if (!chiMucTuanLopSDB[kTL]) chiMucTuanLopSDB[kTL] = [];
        chiMucTuanLopSDB[kTL].push(d);

        if (!chiMucLopSDB[l]) chiMucLopSDB[l] = [];
        chiMucLopSDB[l].push(d);

        let mon = String(d['Môn Học'] || '').trim();
        if (mon !== '') {
            if (!thongKeLuuTuanLop[kTL]) thongKeLuuTuanLop[kTL] = { t: t, l: l, coMon: 0, daLuu: 0 };
            thongKeLuuTuanLop[kTL].coMon++;
            if (d.DaLuu === true) thongKeLuuTuanLop[kTL].daLuu++;
        }
    }

    Object.keys(chiMucTuanLopSDB).forEach(kTL => {
        chiMucTuanLopSDB[kTL].sort((a, b) => a._timelineKey - b._timelineKey);
    });

    Object.values(thongKeLuuTuanLop).forEach(tk => {
        if (tk.coMon > 0 && tk.daLuu === 0) {
            if (!tapTuanChuaLuuTheoLopSDB[tk.l]) tapTuanChuaLuuTheoLopSDB[tk.l] = new Set();
            tapTuanChuaLuuTheoLopSDB[tk.l].add(tk.t);
        }
    });
};

window.layDsTietTheoTuanLopSDB = function(tuanSo, lopUpper) {
    let kTL = `${tuanSo}_${lopUpper}`;
    if (chiMucTuanLopSDB && chiMucTuanLopSDB[kTL]) {
        return chiMucTuanLopSDB[kTL];
    }
    return duLieuTKBGopDaMap.filter(d =>
        (d._tuanSo || parseInt(String(d['Tuần']).replace(/\D/g, ''), 10)) === tuanSo &&
        (d._lopUpper || String(d['Mã Lớp']).trim().toUpperCase()) === lopUpper
    ).sort((a, b) => (a._timelineKey || window.tinhTimelineKeySDB(a)) - (b._timelineKey || window.tinhTimelineKeySDB(b)));
};

window.timTuanTruocChuaLuuSDB = function(tuanMucTieu, lopUpper) {
    if (!tuanMucTieu || tuanMucTieu <= 1 || !lopUpper) return 0;
    // Kiểm tra tuần cũ (< cửa sổ) từ bảng tóm tắt máy chủ
    if (window.daLocGanDaySDB && window.tapTuanChuaLuuTruocCuaSoSDB && Array.isArray(window.tapTuanChuaLuuTruocCuaSoSDB[lopUpper])) {
        let dsCuChuaLuu = window.tapTuanChuaLuuTruocCuaSoSDB[lopUpper];
        for (let k = 0; k < dsCuChuaLuu.length; k++) {
            let wCu = parseInt(dsCuChuaLuu[k], 10) || 0;
            if (wCu >= 1 && wCu < tuanMucTieu) return wCu;
        }
    }
    let tapChuaLuu = tapTuanChuaLuuTheoLopSDB && tapTuanChuaLuuTheoLopSDB[lopUpper];
    if (tapChuaLuu) {
        for (let w = 1; w < tuanMucTieu; w++) {
            if (tapChuaLuu.has(w)) return w;
        }
        return 0;
    }
    for (let w = 1; w < tuanMucTieu; w++) {
        let dsTietTuanW = window.layDsTietTheoTuanLopSDB(w, lopUpper).filter(d => String(d['Môn Học'] || '').trim() !== '');
        if (dsTietTuanW.length > 0 && dsTietTuanW.filter(d => d.DaLuu === true).length === 0) {
            return w;
        }
    }
    return 0;
};

let danhSachTatCaGiaoVienTruong = []; // Lưu danh sách toàn bộ GV toàn trường để tái sử dụng khi Admin đăng nhập mà không cần tải lại
let tuDienEmailSangGiaoVienSDB = {}; // Lưu map Email (cột F DM_GIAOVIEN) -> { maGV (cột A), tenGV (cột B) } để đối chiếu tức thì
let boNhoQuyenTaiKhoanDaXacThuc = {}; // Lưu kết quả đối chiếu quyền theo từng tài khoản đã xác thực để không tải lại
let dangDoiChieuQuyenNgamSDB = false;
let promiseNapDanhMucGVSDB = null;

// Hàm lưu & khôi phục từ điển ánh xạ Email -> Mã GV (DM_GIAOVIEN) vào bộ nhớ đệm trình duyệt
window.luuTuDienGiaoVienVaoCacheSDB = function() {
    try {
        let layKhoa = (k) => (typeof window.layKhoaCachLy === 'function') ? window.layKhoaCachLy(k) : k;
        let kMapGV = layKhoa('SDB_DM_GIAOVIEN_MAP_V2');
        let payload = JSON.stringify({
            MAP_EMAIL_GV: tuDienEmailSangGiaoVienSDB,
            TU_DIEN_HO_TEN_GV: tuDienHoTenGVToanCuc,
            DANH_SACH_GIAO_VIEN: danhSachTatCaGiaoVienTruong
        });
        sessionStorage.setItem(kMapGV, payload);
        localStorage.setItem(kMapGV, payload);
    } catch (e) {}
};

window.khoiPhucTuDienGiaoVienTuCacheSDB = function() {
    try {
        let layKhoa = (k) => (typeof window.layKhoaCachLy === 'function') ? window.layKhoaCachLy(k) : k;
        let kMapGV = layKhoa('SDB_DM_GIAOVIEN_MAP_V2');
        let raw = sessionStorage.getItem(kMapGV) || localStorage.getItem(kMapGV);
        if (raw) {
            let parsed = JSON.parse(raw);
            if (parsed && parsed.MAP_EMAIL_GV && typeof parsed.MAP_EMAIL_GV === 'object') {
                Object.keys(parsed.MAP_EMAIL_GV).forEach(em => {
                    let item = parsed.MAP_EMAIL_GV[em];
                    if (item && item.maGV) {
                        tuDienEmailSangGiaoVienSDB[String(em).trim().toLowerCase()] = item;
                    }
                });
            }
            if (parsed && parsed.TU_DIEN_HO_TEN_GV && typeof parsed.TU_DIEN_HO_TEN_GV === 'object') {
                Object.keys(parsed.TU_DIEN_HO_TEN_GV).forEach(k => {
                    if (parsed.TU_DIEN_HO_TEN_GV[k] && !tuDienHoTenGVToanCuc[k]) {
                        tuDienHoTenGVToanCuc[k] = parsed.TU_DIEN_HO_TEN_GV[k];
                    }
                });
            }
            if (parsed && Array.isArray(parsed.DANH_SACH_GIAO_VIEN) && parsed.DANH_SACH_GIAO_VIEN.length > 0 && danhSachTatCaGiaoVienTruong.length === 0) {
                danhSachTatCaGiaoVienTruong = parsed.DANH_SACH_GIAO_VIEN;
            }
        }
    } catch (e) {}
};

// Hàm nạp bảng DM_GIAOVIEN (Cột A: Mã GV, Cột B: Họ và tên, Cột F: Email) để ánh xạ Email -> Mã GV chính xác 100%
window.dongBoBangDanhMucGiaoVienSDB = function(mangGV) {
    if (!Array.isArray(mangGV) || mangGV.length <= 1) return false;
    let coCapNhat = false;
    let dsTen = [];
    for (let i = 1; i < mangGV.length; i++) {
        let row = mangGV[i];
        if (!Array.isArray(row)) continue;
        let maGV = String(row[0] || '').trim();
        let tenGV = String(row[1] || '').trim() || maGV;
        if (!maGV) continue;

        if (tenGV && dsTen.indexOf(tenGV) === -1) dsTen.push(tenGV);
        let maNorm = window.chuanHoaDinhDanhGiaoVien(maGV);
        let tenNorm = window.chuanHoaDinhDanhGiaoVien(tenGV);
        if (maNorm) tuDienHoTenGVToanCuc[maNorm] = tenGV;
        if (tenNorm) tuDienHoTenGVToanCuc[tenNorm] = tenGV;

        // Ưu tiên cột F (row[5]) là cột Email chuẩn trên sheet DM_GIAOVIEN, đồng thời quét các cột khác nếu có chứa @
        let emailCotF = (row.length > 5 && row[5]) ? String(row[5]).trim().toLowerCase() : '';
        if (emailCotF && emailCotF.includes('@')) {
            tuDienEmailSangGiaoVienSDB[emailCotF] = { maGV: maGV, tenGV: tenGV };
            coCapNhat = true;
        }
        for (let c = 2; c < row.length; c++) {
            let cellStr = String(row[c] || '').trim().toLowerCase();
            if (cellStr && cellStr.includes('@') && !tuDienEmailSangGiaoVienSDB[cellStr]) {
                tuDienEmailSangGiaoVienSDB[cellStr] = { maGV: maGV, tenGV: tenGV };
                coCapNhat = true;
            }
        }
    }
    if (dsTen.length > 0) danhSachTatCaGiaoVienTruong = dsTen;
    if (coCapNhat || dsTen.length > 0) {
        window.luuTuDienGiaoVienVaoCacheSDB();
    }
    return coCapNhat;
};

// Hàm tải nhẹ bảng DM_GIAOVIEN (chỉ tải khi chưa có từ điển ánh xạ Email -> Mã GV)
window.napTuDienDanhMucGiaoVienSDB = async function(buocTaiMoi = false) {
    window.khoiPhucTuDienGiaoVienTuCacheSDB();
    if (!buocTaiMoi && Object.keys(tuDienEmailSangGiaoVienSDB).length > 0) {
        return tuDienEmailSangGiaoVienSDB;
    }
    if (promiseNapDanhMucGVSDB) return promiseNapDanhMucGVSDB;
    if (typeof CAU_HINH_FRONTEND === 'undefined' || !CAU_HINH_FRONTEND.URL_API_MAY_CHU) return tuDienEmailSangGiaoVienSDB;

    promiseNapDanhMucGVSDB = (async () => {
        try {
            const phanHoi = await fetchVoiCoCheThuLai(
                `${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDanhMucGV`,
                {}, 2, 20000
            );
            const mangGV = await phanHoi.json();
            if (Array.isArray(mangGV) && mangGV.length > 1) {
                window.dongBoBangDanhMucGiaoVienSDB(mangGV);
            }
        } catch (e) {
            // Bỏ qua nếu mạng tạm thời gián đoạn
        } finally {
            promiseNapDanhMucGVSDB = null;
        }
        return tuDienEmailSangGiaoVienSDB;
    })();

    return promiseNapDanhMucGVSDB;
};

// Hàm kế thừa dữ liệu đã có sẵn từ trang chính (window.thongSoHocVu & bảng Danh mục GV) sang Sổ đầu bài mà không cần tải lại
window.keThuaDuLieuDaCoTuHeThong = function() {
    window.khoiPhucTuDienGiaoVienTuCacheSDB();

    // Kế thừa trực tiếp từ bảng DOM Quản lý Danh mục Giáo viên (#vungDuLieuDanhMucGV) nếu đã được nạp trên trang
    let tbodyDMGV = document.getElementById('vungDuLieuDanhMucGV');
    if (tbodyDMGV) {
        let rowsGV = tbodyDMGV.querySelectorAll('tr');
        if (rowsGV && rowsGV.length > 1) {
            let coCapNhatTuDom = false;
            rowsGV.forEach(tr => {
                let inputs = tr.querySelectorAll('input');
                if (inputs && inputs.length >= 3) {
                    let maGV = String(inputs[0].value || '').trim();
                    let tenGV = String(inputs[1].value || '').trim() || maGV;
                    let emailGV = String(inputs[2].value || '').trim().toLowerCase();
                    if (maGV) {
                        tuDienHoTenGVToanCuc[window.chuanHoaDinhDanhGiaoVien(maGV)] = tenGV;
                        tuDienHoTenGVToanCuc[window.chuanHoaDinhDanhGiaoVien(tenGV)] = tenGV;
                        if (emailGV && emailGV.includes('@')) {
                            tuDienEmailSangGiaoVienSDB[emailGV] = { maGV: maGV, tenGV: tenGV };
                            coCapNhatTuDom = true;
                        }
                    }
                }
            });
            if (coCapNhatTuDom) window.luuTuDienGiaoVienVaoCacheSDB();
        }
    }

    let nguonHV = (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu)
        ? window.thongSoHocVu
        : ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu) ? thongSoHocVu : null);
    if (!nguonHV) return;

    if (!namHocHeThongSDB && nguonHV.NAM_HOC) {
        namHocHeThongSDB = String(nguonHV.NAM_HOC).trim();
    }

    // 1. Kế thừa GVCN_THEO_LOP & SI_SO_THEO_LOP nếu đã có
    if (nguonHV.GVCN_THEO_LOP && typeof nguonHV.GVCN_THEO_LOP === 'object') {
        Object.keys(nguonHV.GVCN_THEO_LOP).forEach(kLop => {
            let lopUp = String(kLop).trim().toUpperCase();
            if (lopUp && !tuDienGvcnTheoLopToanCuc[lopUp]) {
                tuDienGvcnTheoLopToanCuc[lopUp] = String(nguonHV.GVCN_THEO_LOP[kLop] || '').trim();
            }
        });
    }
    if (nguonHV.SI_SO_THEO_LOP && typeof nguonHV.SI_SO_THEO_LOP === 'object') {
        Object.keys(nguonHV.SI_SO_THEO_LOP).forEach(kLop => {
            let lopUp = String(kLop).trim().toUpperCase();
            let ssVal = parseInt(nguonHV.SI_SO_THEO_LOP[kLop], 10) || 0;
            if (lopUp && ssVal > 0 && !tuDienSiSoTheoLopToanCuc[lopUp]) {
                tuDienSiSoTheoLopToanCuc[lopUp] = ssVal;
            }
        });
    }
    if (typeof window.dongBoSiSoTuDanhMucLopSDB === 'function') {
        window.dongBoSiSoTuDanhMucLopSDB();
    }

    // 2. Kế thừa TU_DIEN_HO_TEN_GV & MAP_EMAIL_GV nếu đã có
    if (nguonHV.TU_DIEN_HO_TEN_GV && typeof nguonHV.TU_DIEN_HO_TEN_GV === 'object') {
        Object.keys(nguonHV.TU_DIEN_HO_TEN_GV).forEach(kMa => {
            let maNorm = window.chuanHoaDinhDanhGiaoVien(kMa);
            let hoTenDayDu = String(nguonHV.TU_DIEN_HO_TEN_GV[kMa] || '').trim();
            if (maNorm && hoTenDayDu) {
                if (!tuDienHoTenGVToanCuc[maNorm]) tuDienHoTenGVToanCuc[maNorm] = hoTenDayDu;
                let tenNorm = window.chuanHoaDinhDanhGiaoVien(hoTenDayDu);
                if (tenNorm && !tuDienHoTenGVToanCuc[tenNorm]) tuDienHoTenGVToanCuc[tenNorm] = hoTenDayDu;
            }
        });
    }
    if (nguonHV.MAP_EMAIL_GV && typeof nguonHV.MAP_EMAIL_GV === 'object') {
        Object.keys(nguonHV.MAP_EMAIL_GV).forEach(em => {
            let item = nguonHV.MAP_EMAIL_GV[em];
            if (item && item.maGV) {
                tuDienEmailSangGiaoVienSDB[String(em).trim().toLowerCase()] = item;
            }
        });
    }

    // 3. Kế thừa KHUNG_CHUONG_TRINH nếu chưa có trong SĐB
    if (Object.keys(dinhMucKhungCT).length === 0 && nguonHV.KHUNG_CHUONG_TRINH && typeof nguonHV.KHUNG_CHUONG_TRINH === 'object' && !Array.isArray(nguonHV.KHUNG_CHUONG_TRINH)) {
        Object.keys(nguonHV.KHUNG_CHUONG_TRINH).forEach(tenKhoi => {
            let mKhoi = String(tenKhoi).match(/\d+/);
            if (mKhoi) {
                let khoi = mKhoi[0];
                if (!dinhMucKhungCT[khoi]) dinhMucKhungCT[khoi] = {};
                let mapMon = nguonHV.KHUNG_CHUONG_TRINH[tenKhoi] || {};
                Object.keys(mapMon).forEach(mon => {
                    let tiet = parseInt(mapMon[mon], 10) || 0;
                    if (tiet > 0) dinhMucKhungCT[khoi][String(mon).trim().toLowerCase()] = tiet;
                });
            }
        });
    }
};

// Hàm tự tính toán phân công theo lớp từ dữ liệu TKB đã có sẵn trong bộ nhớ RAM (không cần tải lại TKB từ Server)
window.tinhPhanCongTuTkbDaCoSDB = function(maDinhDanh) {
    let ketQuaPhanCong = {};
    if (!maDinhDanh || String(maDinhDanh).includes('@')) return ketQuaPhanCong;
    let maDinhDanhLC = window.chuanHoaDinhDanhGiaoVien(maDinhDanh);
    if (!maDinhDanhLC) return ketQuaPhanCong;

    let nguonQuet = Object.keys(mapTkbToanTapToanCuc).length > 0
        ? Object.values(mapTkbToanTapToanCuc)
        : duLieuTKBGopDaMap;

    for (let i = 0; i < nguonQuet.length; i++) {
        let dong = nguonQuet[i];
        let maLop = String(dong['Mã Lớp'] || '').trim().toUpperCase();
        let gv = window.chuanHoaDinhDanhGiaoVien(dong['Mã GV'] || '');
        let mon = String(dong['Môn Học'] || '').trim().toLowerCase().replace(/\s+/g, ' ');
        if (maLop && mon !== '' && gv !== '') {
            let tapHopGv = gv.split(/[,;&]/).map(g => g.trim()).filter(Boolean);
            if (tapHopGv.includes(maDinhDanhLC)) {
                if (!ketQuaPhanCong[maLop]) ketQuaPhanCong[maLop] = [];
                if (ketQuaPhanCong[maLop].indexOf(mon) === -1) {
                    ketQuaPhanCong[maLop].push(mon);
                }
            }
        }
    }
    return ketQuaPhanCong;
};

// Hàm kiểm tra và đối chiếu xác định quyền trực tiếp từ dữ liệu đã có;
// Trả về { daDuThongTinDoiChieu: boolean } để biết có cần tải bổ sung thông tin chưa có hay không
window.anhXaQuyenNhanhKhiDoiTaiKhoan = function(dinhDanhMoi) {
    window.keThuaDuLieuDaCoTuHeThong();
    let tkRaw = String(dinhDanhMoi || '').trim();
    let tkLC = tkRaw.toLowerCase();
    let tkNorm = window.chuanHoaDinhDanhGiaoVien(tkRaw);

    if (!tkRaw) {
        maGvDangNhapHeThong = '';
        coToanQuyenSDB = false;
        quyenKhoaSdbServer = false;
        tuDienQuyenPhanCong = {};
        danhSachGiaoVienToanCuc = [];
        let theChotQuyen = document.getElementById('theChotQuyenSDB');
        if (theChotQuyen) {
            theChotQuyen.setAttribute('data-madinhdanh', '');
            theChotQuyen.setAttribute('data-tendinhdanh', '');
            theChotQuyen.setAttribute('data-quantri', 'false');
            theChotQuyen.setAttribute('data-quyenkhoasdb', 'false');
            theChotQuyen.setAttribute('data-matranquyen', '{}');
        }
        return { daDuThongTinDoiChieu: true };
    }

    // 1. Nếu tài khoản này đã từng được đối chiếu xác thực Mã GV thực sự (không phải email thô) -> Dùng lại ngay (0ms)
    if (boNhoQuyenTaiKhoanDaXacThuc[tkLC] && boNhoQuyenTaiKhoanDaXacThuc[tkLC].maGV && !String(boNhoQuyenTaiKhoanDaXacThuc[tkLC].maGV).includes('@')) {
        let cachedQ = boNhoQuyenTaiKhoanDaXacThuc[tkLC];
        maGvDangNhapHeThong = cachedQ.maGV;
        let tenGvCached = cachedQ.tenGV || window.layHoTenDayDuGiaoVienSDB(maGvDangNhapHeThong) || maGvDangNhapHeThong;
        coToanQuyenSDB = !!cachedQ.toanQuyen;
        quyenKhoaSdbServer = !!(cachedQ.quyenKhoaSdb || cachedQ.toanQuyen);
        // Luôn tính lại theo TKB đang có trên máy (TKB có thể vừa thay đổi); chỉ dùng bản ghi nhớ khi chưa có TKB
        let quyenTheoTkbMoi = window.tinhPhanCongTuTkbDaCoSDB(maGvDangNhapHeThong);
        tuDienQuyenPhanCong = (Object.keys(quyenTheoTkbMoi).length > 0 || duLieuTKBGopDaMap.length > 0)
            ? quyenTheoTkbMoi
            : (cachedQ.quyenTheoLop || {});

        if (tenGvCached && tenGvCached.trim() !== '') {
            danhSachGiaoVienToanCuc = [tenGvCached.trim()];
        } else if (coToanQuyenSDB && danhSachTatCaGiaoVienTruong.length > 0) {
            danhSachGiaoVienToanCuc = danhSachTatCaGiaoVienTruong;
        }

        let theChotQuyen = document.getElementById('theChotQuyenSDB');
        if (theChotQuyen) {
            theChotQuyen.setAttribute('data-madinhdanh', maGvDangNhapHeThong);
            theChotQuyen.setAttribute('data-tendinhdanh', tenGvCached);
            theChotQuyen.setAttribute('data-quantri', coToanQuyenSDB);
            theChotQuyen.setAttribute('data-quyenkhoasdb', quyenKhoaSdbServer);
            theChotQuyen.setAttribute('data-matranquyen', JSON.stringify(tuDienQuyenPhanCong));
        }
        return { daDuThongTinDoiChieu: true };
    }

    // 2. Đối chiếu xác định Mã GV (cột A DM_GIAOVIEN) & Họ tên GV (cột B DM_GIAOVIEN) từ từ điển danh mục
    let maGvXacDinh = '';
    let tenGvXacDinh = '';
    let daTimThayDanhTinh = false;

    if (tuDienEmailSangGiaoVienSDB[tkLC] && tuDienEmailSangGiaoVienSDB[tkLC].maGV) {
        maGvXacDinh = tuDienEmailSangGiaoVienSDB[tkLC].maGV;
        tenGvXacDinh = tuDienEmailSangGiaoVienSDB[tkLC].tenGV || window.layHoTenDayDuGiaoVienSDB(maGvXacDinh) || maGvXacDinh;
        daTimThayDanhTinh = true;
    } else if (!tkRaw.includes('@') && tuDienHoTenGVToanCuc[tkNorm]) {
        maGvXacDinh = tkRaw;
        tenGvXacDinh = tuDienHoTenGVToanCuc[tkNorm];
        daTimThayDanhTinh = true;
    } else if (!tkRaw.includes('@')) {
        let nguonHV = (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu)
            ? window.thongSoHocVu
            : ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu) ? thongSoHocVu : null);
        if (nguonHV && Array.isArray(nguonHV.DANH_SACH_GIAO_VIEN)) {
            let foundMa = nguonHV.DANH_SACH_GIAO_VIEN.find(m => window.chuanHoaDinhDanhGiaoVien(m) === tkNorm);
            if (foundMa) {
                maGvXacDinh = foundMa;
                tenGvXacDinh = window.layHoTenDayDuGiaoVienSDB(foundMa) || foundMa;
                daTimThayDanhTinh = true;
            }
        }
    }

    // 3. Đối chiếu quyền Admin / Khóa SĐB từ cấu hình đã có sẵn trên trang chính (thongSoHocVu, quyenSuaChua, quyenChiTiet)
    let nguonHV = (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu)
        ? window.thongSoHocVu
        : ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu) ? thongSoHocVu : null);

    let laAdminClient = !!(
        (typeof quyenSuaChua !== 'undefined' && quyenSuaChua) ||
        (typeof window.quyenSuaChua !== 'undefined' && window.quyenSuaChua)
    );
    if (!laAdminClient && nguonHV && Array.isArray(nguonHV.DANH_SACH_QUAN_TRI)) {
        laAdminClient = nguonHV.DANH_SACH_QUAN_TRI.some(ad => {
            let adLC = String(ad || '').trim().toLowerCase();
            return adLC !== '' && (adLC === tkLC || (maGvXacDinh !== '' && adLC === maGvXacDinh.toLowerCase()));
        });
    }

    let coNutKhoaClient = !!(
        laAdminClient ||
        (typeof quyenChiTiet !== 'undefined' && quyenChiTiet && Array.isArray(quyenChiTiet.nut) && quyenChiTiet.nut.includes('btnKhoaSoDauBai')) ||
        (typeof window.quyenChiTiet !== 'undefined' && window.quyenChiTiet && Array.isArray(window.quyenChiTiet.nut) && window.quyenChiTiet.nut.includes('btnKhoaSoDauBai'))
    );
    if (!coNutKhoaClient && nguonHV && nguonHV.MA_TRAN_PHAN_QUYEN) {
        let maTranPQ = nguonHV.MA_TRAN_PHAN_QUYEN;
        Object.keys(maTranPQ).forEach(kPQ => {
            let kLC = String(kPQ || '').trim().toLowerCase();
            if (kLC && (kLC === tkLC || (maGvXacDinh !== '' && kLC === maGvXacDinh.toLowerCase()))) {
                let qObj = maTranPQ[kPQ];
                if (qObj && Array.isArray(qObj.nut) && qObj.nut.includes('btnKhoaSoDauBai')) {
                    coNutKhoaClient = true;
                }
            }
        });
    }

    // Tuyệt đối không gán địa chỉ email thô làm Mã GV nếu chưa ánh xạ xong từ DM_GIAOVIEN
    if (!maGvXacDinh) {
        if (!tkRaw.includes('@')) {
            maGvXacDinh = tkRaw;
            tenGvXacDinh = window.layHoTenDayDuGiaoVienSDB(tkRaw) || tkRaw;
        } else if (laAdminClient) {
            maGvXacDinh = 'Ban Giám Hiệu';
            tenGvXacDinh = 'Ban Giám Hiệu';
        } else {
            maGvXacDinh = '';
            tenGvXacDinh = '';
        }
    }

    maGvDangNhapHeThong = maGvXacDinh;
    coToanQuyenSDB = laAdminClient;
    quyenKhoaSdbServer = coNutKhoaClient;
    tuDienQuyenPhanCong = maGvDangNhapHeThong ? window.tinhPhanCongTuTkbDaCoSDB(maGvDangNhapHeThong) : {};

    if (tenGvXacDinh && tenGvXacDinh.trim() !== '' && tenGvXacDinh !== 'Ban Giám Hiệu') {
        danhSachGiaoVienToanCuc = [tenGvXacDinh.trim()];
    } else if (coToanQuyenSDB && danhSachTatCaGiaoVienTruong.length > 0) {
        danhSachGiaoVienToanCuc = danhSachTatCaGiaoVienTruong;
    } else {
        danhSachGiaoVienToanCuc = [];
    }

    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    if (theChotQuyen) {
        theChotQuyen.setAttribute('data-madinhdanh', maGvDangNhapHeThong);
        theChotQuyen.setAttribute('data-tendinhdanh', tenGvXacDinh);
        theChotQuyen.setAttribute('data-quantri', coToanQuyenSDB);
        theChotQuyen.setAttribute('data-quyenkhoasdb', quyenKhoaSdbServer);
        theChotQuyen.setAttribute('data-matranquyen', JSON.stringify(tuDienQuyenPhanCong));
    }

    // Kiểm tra xem thông tin đối chiếu đã có đầy đủ trên Client chưa:
    // Phải xác định được đúng Mã GV thực sự (daTimThayDanhTinh === true) và đã có bảng phân quyền hệ thống -> Không cần tải lại!
    let daCoMaTranQuyenHeThong = !!(
        (nguonHV && nguonHV.MA_TRAN_PHAN_QUYEN && Array.isArray(nguonHV.DANH_SACH_QUAN_TRI)) ||
        (typeof window.quyenChiTiet !== 'undefined') ||
        (typeof quyenChiTiet !== 'undefined')
    );
    let daDuThongTinDoiChieu = daTimThayDanhTinh && daCoMaTranQuyenHeThong && !String(maGvDangNhapHeThong).includes('@');

    if (daDuThongTinDoiChieu) {
        boNhoQuyenTaiKhoanDaXacThuc[tkLC] = {
            maGV: maGvDangNhapHeThong,
            tenGV: tenGvXacDinh,
            toanQuyen: coToanQuyenSDB,
            quyenKhoaSdb: quyenKhoaSdbServer,
            quyenTheoLop: tuDienQuyenPhanCong
        };
    }

    return { daDuThongTinDoiChieu: daDuThongTinDoiChieu };
};

// Hàm chỉ tải bổ sung thông tin đối chiếu tài khoản khi thông tin đó chưa có trong bộ nhớ (không nạp lại TKB/SĐB/PPCT đã có)
async function taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhCanDoiChieu) {
    if (!dinhDanhCanDoiChieu) return;
    let tkRaw = String(dinhDanhCanDoiChieu).trim();
    let tkLC = tkRaw.toLowerCase();
    if (boNhoQuyenTaiKhoanDaXacThuc[tkLC] && boNhoQuyenTaiKhoanDaXacThuc[tkLC].maGV && !String(boNhoQuyenTaiKhoanDaXacThuc[tkLC].maGV).includes('@')) {
        return;
    }

    if (dangDoiChieuQuyenNgamSDB) return;
    dangDoiChieuQuyenNgamSDB = true;

    try {
        // Bước 1: Ưu tiên tải nhẹ bảng DM_GIAOVIEN (chỉ vài chục dòng, ~200ms) để ánh xạ Email (cột F) -> Mã GV (cột A) & Họ tên (cột B)
        if (!tuDienEmailSangGiaoVienSDB[tkLC]) {
            await window.napTuDienDanhMucGiaoVienSDB(true);
        }

        // Sau khi có DM_GIAOVIEN, thử đối chiếu lại ngay trên RAM
        let kqSauDMGV = window.anhXaQuyenNhanhKhiDoiTaiKhoan(tkRaw);
        if (kqSauDMGV && kqSauDMGV.daDuThongTinDoiChieu) {
            let khungSDB = document.getElementById('khungSoDauBai');
            let elTuan = document.getElementById('chonTuanSo');
            let elLop = document.getElementById('chonLopSo');
            if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
                window.capNhatDanhSachLopTheoTuanSDB(elTuan ? elTuan.value : '');
            }
            if (khungSDB && !khungSDB.classList.contains('hidden') && elTuan && elTuan.value && elLop && elLop.value && !coThayDoiChuaLuu_SDB) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
            return;
        }

        // Bước 2: Dự phòng nếu vẫn chưa tìm thấy trong DM_GIAOVIEN hoặc thiếu ma trận quyền -> Hỏi trực tiếp API Sổ đầu bài
        let thongSoURL = `thaoTac=layDuLieuSoDauBai&emailTruyCap=${encodeURIComponent(tkRaw)}&taiToanBo=false&chiLayQuyen=true`;
        const phanHoi = await fetchVoiCoCheThuLai(
            `${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?${thongSoURL}`,
            {}, 2, 30000
        );
        const duLieuQuyen = await phanHoi.json();
        if (duLieuQuyen && duLieuQuyen.trangThai !== 'loi_he_thong') {
            if (duLieuQuyen.MAP_EMAIL_GV && typeof duLieuQuyen.MAP_EMAIL_GV === 'object') {
                Object.keys(duLieuQuyen.MAP_EMAIL_GV).forEach(em => {
                    tuDienEmailSangGiaoVienSDB[String(em).trim().toLowerCase()] = duLieuQuyen.MAP_EMAIL_GV[em];
                });
            }
            if (duLieuQuyen.TU_DIEN_HO_TEN_GV && typeof duLieuQuyen.TU_DIEN_HO_TEN_GV === 'object') {
                Object.keys(duLieuQuyen.TU_DIEN_HO_TEN_GV).forEach(kMa => {
                    let maNorm = window.chuanHoaDinhDanhGiaoVien(kMa);
                    let hoTen = String(duLieuQuyen.TU_DIEN_HO_TEN_GV[kMa] || '').trim();
                    if (maNorm && hoTen) tuDienHoTenGVToanCuc[maNorm] = hoTen;
                });
            }

            let maGV = duLieuQuyen.MA_GIAO_VIEN || (tuDienEmailSangGiaoVienSDB[tkLC] ? tuDienEmailSangGiaoVienSDB[tkLC].maGV : '');
            let tenGV = duLieuQuyen.TEN_GIAO_VIEN || (tuDienEmailSangGiaoVienSDB[tkLC] ? tuDienEmailSangGiaoVienSDB[tkLC].tenGV : '') || window.layHoTenDayDuGiaoVienSDB(maGV) || maGV;
            let toanQuyen = !!duLieuQuyen.TOAN_QUYEN;
            let quyenKhoa = !!(duLieuQuyen.QUYEN_KHOA_SDB || duLieuQuyen.TOAN_QUYEN);
            let quyenLop = (duLieuQuyen.QUYEN_THEO_LOP && Object.keys(duLieuQuyen.QUYEN_THEO_LOP).length > 0)
                ? duLieuQuyen.QUYEN_THEO_LOP
                : (maGV ? window.tinhPhanCongTuTkbDaCoSDB(maGV) : {});

            if (maGV && !String(maGV).includes('@')) {
                tuDienHoTenGVToanCuc[window.chuanHoaDinhDanhGiaoVien(maGV)] = tenGV || maGV;
                tuDienEmailSangGiaoVienSDB[tkLC] = { maGV: maGV, tenGV: tenGV || maGV };
                window.luuTuDienGiaoVienVaoCacheSDB();

                boNhoQuyenTaiKhoanDaXacThuc[tkLC] = {
                    maGV: maGV,
                    tenGV: tenGV || maGV,
                    toanQuyen: toanQuyen,
                    quyenKhoaSdb: quyenKhoa,
                    quyenTheoLop: quyenLop
                };
            } else if (toanQuyen) {
                boNhoQuyenTaiKhoanDaXacThuc[tkLC] = {
                    maGV: maGV || 'Ban Giám Hiệu',
                    tenGV: tenGV || 'Ban Giám Hiệu',
                    toanQuyen: true,
                    quyenKhoaSdb: true,
                    quyenTheoLop: quyenLop
                };
            }
        }
    } catch (e) {
        // Giữ nguyên quyền đã đối chiếu cục bộ nếu mạng gián đoạn
    } finally {
        dangDoiChieuQuyenNgamSDB = false;
        let dinhDanhHienTai = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
            ? String(window.dinhDanhGiaoVienToanCuc).trim()
            : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : '');
        if (dinhDanhHienTai !== '') {
            window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhHienTai);
            let khungSDB = document.getElementById('khungSoDauBai');
            let elTuan = document.getElementById('chonTuanSo');
            let elLop = document.getElementById('chonLopSo');
            if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
                window.capNhatDanhSachLopTheoTuanSDB(elTuan ? elTuan.value : '');
            }
            if (khungSDB && !khungSDB.classList.contains('hidden') && elTuan && elTuan.value && elLop && elLop.value && !coThayDoiChuaLuu_SDB) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
        }
    }
}

window.lamSachBoNhoSoDauBai = function(buocXoaToanBo = false) {
    let dinhDanhHienTai = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
        ? String(window.dinhDanhGiaoVienToanCuc).trim()
        : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : '');

    // [TỐI ƯU ĐĂNG NHẬP TỨC THÌ]: Khi đăng nhập/đăng xuất (buocXoaToanBo = false),
    // những dữ liệu gì đã có sẵn (Sổ đầu bài, Thời khóa biểu, PPCT, Khung CT, Từ điển GV/Lớp) thì GIỮ NGUYÊN không tải lại!
    // Kể cả khi tiến trình tải ngầm đang chạy, nếu đã có dữ liệu trên RAM thì đối chiếu quyền ngay lập tức!
    if (!buocXoaToanBo && duLieuTKBGopDaMap.length > 0) {
        coThayDoiChuaLuu_SDB = false;
        dinhDanhDaNapSDB = dinhDanhHienTai;
        daTaiDuLieuSoDauBai = true;

        let ketQuaDoiChieu = window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhHienTai);

        let khungSDB = document.getElementById('khungSoDauBai');
        let elementTuan = document.getElementById('chonTuanSo');
        let elementLop = document.getElementById('chonLopSo');
        if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
            window.capNhatDanhSachLopTheoTuanSDB(elementTuan ? elementTuan.value : '');
        }
        if (khungSDB && !khungSDB.classList.contains('hidden')) {
            if (elementTuan && elementTuan.value && elementLop && elementLop.value) {
                thucThiKetXuatSoDauBaiLenLuoi();
            } else {
                napDropdownSoDauBai();
            }
        }

        // Chỉ tải bổ sung thông tin đối chiếu nếu tài khoản này chưa có đủ thông tin trong bộ nhớ
        if (dinhDanhHienTai !== '' && (!ketQuaDoiChieu || !ketQuaDoiChieu.daDuThongTinDoiChieu)) {
            taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhHienTai);
        }
        return;
    }

    if (dangTaiDuLieuSoDauBai) {
        if (dinhDanhHienTai !== '') {
            taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhHienTai);
        }
        return;
    }

    // Trường hợp chưa có dữ liệu SĐB trong RAM: chỉ đặt lại biến quyền, giữ nguyên Cache tĩnh & Snapshot đã có để nạp nhanh
    daTaiDuLieuSoDauBai = false;
    dinhDanhDaNapSDB = null;
    tuDienQuyenPhanCong = {};
    coToanQuyenSDB = false;
    quyenKhoaSdbServer = false;
    maGvDangNhapHeThong = '';
    coThayDoiChuaLuu_SDB = false;

    if (buocXoaToanBo === true) {
        duLieuTKBGopDaMap = [];
        tuDienPPCTToanCuc = {}; 
        dinhMucKhungCT = {}; 
        danhSachGiaoVienToanCuc = [];
        danhSachTatCaGiaoVienTruong = [];
        mapTkbToanTapToanCuc = {};
        window.mapTkbToanTap = {};
        tuDienGvcnTheoLopToanCuc = {};
        tuDienSiSoTheoLopToanCuc = {};
        window.duLieuDiemDanhSDB = {};
        tuDienHoTenGVToanCuc = {};
        tuDienEmailSangGiaoVienSDB = {};
        boNhoQuyenTaiKhoanDaXacThuc = {};
        window.duLieuTongHopSDB = {};
        chiMucTuanLopSDB = {};
        chiMucLopSDB = {};
        tapTuanChuaLuuTheoLopSDB = {};
        let emailGoiLen = typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' ? window.dinhDanhGiaoVienToanCuc : '';
        try { 
            let kStatic = window.layKhoaCachLy(`SDB_DATA_STATIC_${emailGoiLen}`);
            let kShared = window.layKhoaCachLy('SDB_DATA_STATIC_SHARED_V2');
            let kSnap = window.layKhoaCachLy('SDB_SNAPSHOT_FAST_V2');
            let kMapGV = window.layKhoaCachLy('SDB_DM_GIAOVIEN_MAP_V2');
            sessionStorage.removeItem(kStatic);
            localStorage.removeItem(kStatic);
            sessionStorage.removeItem(kShared);
            localStorage.removeItem(kShared);
            sessionStorage.removeItem(kSnap);
            localStorage.removeItem(kSnap);
            sessionStorage.removeItem(kMapGV);
            localStorage.removeItem(kMapGV);
        } catch(e) {}
    }

    let khungSDB = document.getElementById('khungSoDauBai');
    if (khungSDB && !khungSDB.classList.contains('hidden')) {
        taiDuLieuSoDauBaiTuMayChu();
    }
};

// Tự động theo dõi trạng thái đăng nhập qua nút Đăng nhập để đối chiếu quyền tức thì (0ms) mà không tải lại dữ liệu đã có
setInterval(() => {
    if (dangTaiDuLieuSoDauBai) return;
    let dinhDanhHienTai = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
        ? String(window.dinhDanhGiaoVienToanCuc).trim()
        : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : '');
    if (daTaiDuLieuSoDauBai && dinhDanhDaNapSDB !== null && dinhDanhHienTai !== dinhDanhDaNapSDB) {
        dinhDanhDaNapSDB = dinhDanhHienTai;
        if (duLieuTKBGopDaMap.length > 0) {
            // Dữ liệu SĐB, TKB, PPCT đã có sẵn -> Đối chiếu quyền trực tiếp trên RAM (0ms), không tải lại dữ liệu đã có!
            let ketQuaDoiChieu = window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhHienTai);
            let khungSDB = document.getElementById('khungSoDauBai');
            let elTuan = document.getElementById('chonTuanSo');
            let elLop = document.getElementById('chonLopSo');
            if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
                window.capNhatDanhSachLopTheoTuanSDB(elTuan ? elTuan.value : '');
            }
            if (khungSDB && !khungSDB.classList.contains('hidden') && elTuan && elTuan.value && elLop && elLop.value && !coThayDoiChuaLuu_SDB) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
            // Chỉ tải bổ sung thông tin đối chiếu nếu tài khoản chưa có đủ thông tin trong bộ nhớ
            if (dinhDanhHienTai !== '' && (!ketQuaDoiChieu || !ketQuaDoiChieu.daDuThongTinDoiChieu)) {
                taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhHienTai);
            }
        } else {
            const vungHienThi = document.getElementById('vungHienThiSoDauBai');
            thucThiTaiDuLieuVaVeLuoi(vungHienThi, false);
        }
    }
}, 250);

// [QUYỀN KÝ THEO TKB MỚI NHẤT]: Tải lại ngầm TKB + Sổ đầu bài khi dữ liệu trên máy đã cũ, để giáo viên vừa được
// phân công trên TKB nhận quyền ký ngay mà không cần đăng nhập lại. Không chạy khi đang gõ dở hoặc đang tải.
const SDB_KHOANG_CACH_LAM_MOI_TOI_THIEU_MS = 60 * 1000;   // Mở tab / quay lại ứng dụng: tải lại nếu cũ hơn 60 giây
const SDB_CHU_KY_LAM_MOI_KHI_DANG_MO_MS = 2 * 60 * 1000;   // Đang mở Sổ đầu bài liên tục: tải lại mỗi khi cũ hơn 2 phút
// [CHỐNG RUNG KHI TẢI NGẦM]: Vẽ lại lưới mà giữ nguyên chiều cao vùng lưới và vị trí cuộn (dọc, ngang) của người dùng
window.veLaiGiuViTriCuonSDB = function(hamVe) {
    let vung = document.getElementById('vungHienThiSoDauBai');
    if (!vung) return hamVe();
    let dsCuon = [];
    for (let el = vung.parentElement; el; el = el.parentElement) {
        if (el.scrollTop || el.scrollLeft) dsCuon.push([el, el.scrollTop, el.scrollLeft]);
    }
    let bangCu = vung.querySelector('.bang-so-dau-bai-container');
    let cuonNgangBang = bangCu ? bangCu.scrollLeft : 0;
    let minHeightCu = vung.style.minHeight;
    vung.style.minHeight = vung.offsetHeight + 'px'; // Không để vùng lưới co lại trong lúc ô chữ đang tính lại chiều cao
    const traViTri = () => {
        dsCuon.forEach(([el, top, left]) => { el.scrollTop = top; el.scrollLeft = left; });
        let bangMoi = vung.querySelector('.bang-so-dau-bai-container');
        if (bangMoi && cuonNgangBang) bangMoi.scrollLeft = cuonNgangBang;
    };
    window._dangVeNgamSDB = true; // Báo cho hàm vẽ lưới biết đây là lần vẽ lại do tải ngầm
    try { hamVe(); } finally {
        window._dangVeNgamSDB = false;
        traViTri();
        // Ô chữ tự giãn chiều cao sau setTimeout + requestAnimationFrame -> trả chiều cao và vị trí cuộn sau đó
        setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(() => {
            vung.style.minHeight = minHeightCu;
            traViTri();
        })), 0);
    }
};
// [CHỐNG CHỚP KHI TẢI NGẦM CÓ DỮ LIỆU MỚI]: Chỉ thay đúng dòng tiết / khối thật sự đổi, giữ nguyên phần còn lại của lưới
// (thay cả lưới làm mất nút gợi ý, chiều cao ô chữ... trong tích tắc -> bảng co lại rồi giãn ra = chớp màn hình).
// Trả về danh sách nút vừa thay, hoặc null nếu cấu trúc khác (số dòng/khung bảng đổi) -> nơi gọi vẽ lại cả lưới như cũ.
window.vaLuoiSDBTheoPhanDoi = function(vung, htmlCu, htmlMoi) {
    if (!vung || typeof htmlCu !== 'string' || !htmlCu || typeof htmlMoi !== 'string') return null;
    const dungKhung = (html) => { let t = document.createElement('template'); t.innerHTML = html; return t.content; };
    const htmlNut = (n) => n.nodeType === 1 ? n.outerHTML : n.textContent;
    const layDong = (goc) => Array.from(goc.querySelectorAll('table > tbody > tr'));
    const khungNgoai = (goc) => { let x = goc.cloneNode(true); layDong(x).forEach(tr => tr.remove()); return x.outerHTML; };
    let dsDangHien = Array.from(vung.childNodes);
    let dsCu = Array.from(dungKhung(htmlCu).childNodes);
    let dsMoi = Array.from(dungKhung(htmlMoi).childNodes);
    if (dsDangHien.length !== dsCu.length || dsCu.length !== dsMoi.length) return null;
    for (let i = 0; i < dsCu.length; i++) {
        if (dsDangHien[i].nodeName !== dsCu[i].nodeName || dsCu[i].nodeName !== dsMoi[i].nodeName) return null;
    }
    let dsThay = [];
    for (let i = 0; i < dsCu.length; i++) {
        let a = dsDangHien[i], c = dsCu[i], m = dsMoi[i];
        if (htmlNut(c) === htmlNut(m)) continue;
        if (c.nodeType !== 1) { a.textContent = m.textContent; continue; }
        if (c.matches('.bang-so-dau-bai-container') && a.matches('.bang-so-dau-bai-container')) {
            let dc = layDong(c), dm = layDong(m), da = layDong(a);
            if (dc.length > 0 && dc.length === dm.length && dm.length === da.length && khungNgoai(c) === khungNgoai(m)) {
                for (let j = 0; j < dc.length; j++) {
                    if (dc[j].outerHTML === dm[j].outerHTML) continue;
                    let trMoi = document.importNode(dm[j], true);
                    da[j].replaceWith(trMoi);
                    dsThay.push(trMoi);
                }
                continue;
            }
        }
        let nutMoi = document.importNode(m, true);
        a.replaceWith(nutMoi);
        dsThay.push(nutMoi);
    }
    return dsThay;
};
window.lamMoiNenSoDauBaiNeuCu = function(soMsToiThieu) {
    let nguong = (typeof soMsToiThieu === 'number') ? soMsToiThieu : SDB_KHOANG_CACH_LAM_MOI_TOI_THIEU_MS;
    if (!daTaiDuLieuSoDauBai || dangTaiDuLieuSoDauBai || coThayDoiChuaLuu_SDB) return false;
    if (duLieuTKBGopDaMap.length === 0) return false;
    if (Date.now() - (window._lanTaiCuoiSDB || 0) < nguong) return false;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return false; // Mất mạng: dùng bản đã lưu lần cuối
    window._lanTaiCuoiSDB = Date.now(); // Chặn gọi dồn dập trong lúc đang tải
    thucThiTaiDuLieuVaVeLuoi(document.getElementById('vungHienThiSoDauBai'), true, true);
    return true;
};
(function() {
    const dangXemSoDauBai = () => {
        if (document.visibilityState && document.visibilityState !== 'visible') return false;
        let khungSDB = document.getElementById('khungSoDauBai');
        return !!(khungSDB && !khungSDB.classList.contains('hidden')); // Chỉ làm mới khi đang mở Sổ đầu bài
    };
    const khiQuayLaiUngDung = () => { if (dangXemSoDauBai()) window.lamMoiNenSoDauBaiNeuCu(); };
    setInterval(() => { if (dangXemSoDauBai()) window.lamMoiNenSoDauBaiNeuCu(SDB_CHU_KY_LAM_MOI_KHI_DANG_MO_MS); }, 30 * 1000);
    document.addEventListener('visibilitychange', khiQuayLaiUngDung);
    window.addEventListener('pageshow', khiQuayLaiUngDung);
    window.addEventListener('online', khiQuayLaiUngDung);
})();

async function taiDuLieuSoDauBaiTuMayChu() {
    let coDangNhapSDB = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
        || (typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '');
    if (coDangNhapSDB && !window.daTaiDuLieuGiaoAn && typeof window.taiDanhSachGiaoAnTuMayChu === 'function') {
        try { await window.taiDanhSachGiaoAnTuMayChu(false, '', false); } catch (eGA) { if (typeof window.hienThongBaoNoiHeThong === 'function') window.hienThongBaoNoiHeThong('Chưa tải được danh sách giáo án: ' + window.moTaLoiMangHeThong(eGA) + ' (mở lại Sổ đầu bài để thử lại).', 'canh_bao'); }
    }
    let dinhDanhHienTai = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
        ? String(window.dinhDanhGiaoVienToanCuc).trim()
        : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : '');

    // Nếu dữ liệu Sổ đầu bài & TKB đã có sẵn trong RAM -> Không bao giờ tải lại toàn bộ!
    // Chỉ đối chiếu quyền nếu tài khoản thay đổi và tải bổ sung thông tin đối chiếu chưa có (nếu thiếu).
    if (duLieuTKBGopDaMap.length > 0) {
        daTaiDuLieuSoDauBai = true;
        if (dinhDanhDaNapSDB !== dinhDanhHienTai) {
            dinhDanhDaNapSDB = dinhDanhHienTai;
            let ketQuaDoiChieu = window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhHienTai);
            if (dinhDanhHienTai !== '' && (!ketQuaDoiChieu || !ketQuaDoiChieu.daDuThongTinDoiChieu)) {
                taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhHienTai);
            }
        }
        let elTuan = document.getElementById('chonTuanSo');
        let elLop = document.getElementById('chonLopSo');
        if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
            window.capNhatDanhSachLopTheoTuanSDB(elTuan ? elTuan.value : '');
        }
        if (elTuan && elTuan.options.length <= 1) {
            napDropdownSoDauBai();
        } else if (elTuan && elTuan.value && elLop && elLop.value && !coThayDoiChuaLuu_SDB) {
            thucThiKetXuatSoDauBaiLenLuoi();
        }
        // [STALE-WHILE-REVALIDATE]: Dữ liệu đã cũ -> âm thầm tải lại cửa sổ 3 tuần gần nhất ở nền để nhận TKB mới (quyền ký theo tiết)
        setTimeout(() => window.lamMoiNenSoDauBaiNeuCu(), 150);
        return;
    }
    
    const vungHienThi = document.getElementById('vungHienThiSoDauBai');
    // Cho phép mọi người mở xem Sổ đầu bài ngay cả khi chưa đăng nhập (chế độ xem công khai);
    // Khi đăng nhập qua nút Đăng nhập, hệ thống tự động nạp và ánh xạ quyền chỉnh sửa.
    thucThiTaiDuLieuVaVeLuoi(vungHienThi, false);
}

// Tự động tải ngầm (Prefetch) dữ liệu Sổ đầu bài ngay sau khi trang chính khởi chạy xong
// giúp khi người dùng bấm vào tab "Sổ đầu bài" sẽ mở ngay tức thì (0ms chờ mạng)
function khoiDongTaiNgamSoDauBai() {
    window.khoiPhucTuDienGiaoVienTuCacheSDB();
    let batDauPrefetch = () => {
        // Nạp trước từ điển ánh xạ Email -> Mã GV (DM_GIAOVIEN) để khi đăng nhập nhận diện Mã GV tức thì (0ms)
        if (Object.keys(tuDienEmailSangGiaoVienSDB).length === 0 && typeof window.napTuDienDanhMucGiaoVienSDB === 'function') {
            window.napTuDienDanhMucGiaoVienSDB(false);
        }
        // [TẢI NGẦM CÓ KIỂM SOÁT]: Sau khi TKB chính ổn định (~1.5s), luôn tải ngầm sẵn cửa sổ 3 tuần gần nhất (kể cả khi chưa đăng nhập)
        let thucHienPrefetchCoKiemSoat = () => {
            setTimeout(() => {
                if (!daTaiDuLieuSoDauBai && !dangTaiDuLieuSoDauBai) {
                    let vungHienThi = document.getElementById('vungHienThiSoDauBai');
                    thucThiTaiDuLieuVaVeLuoi(vungHienThi, true, false);
                }
            }, 1500);
        };
        if (typeof window.requestIdleCallback === 'function') {
            window.requestIdleCallback(thucHienPrefetchCoKiemSoat, { timeout: 5000 });
        } else {
            thucHienPrefetchCoKiemSoat();
        }
    };
    if (document.readyState === 'complete') {
        batDauPrefetch();
    } else {
        window.addEventListener('load', batDauPrefetch, { once: true });
    }
}
khoiDongTaiNgamSoDauBai();
// =========================================================================
// [NÂNG CẤP]: HÀM GẮN CỜ VÀ BIỂU TƯỢNG CÂY BÚT VÀO DÒNG CÓ THAY ĐỔI
// =========================================================================
function danhDauDongThayDoi(tr) {
    if (!tr) return;
    
    // Nếu dòng chưa được đánh dấu thay đổi thì tiến hành đánh dấu
    if (tr.getAttribute('data-thaydoi') !== 'true') {
        tr.setAttribute('data-thaydoi', 'true');
        
        let tdMon = tr.querySelector('td[data-loai="mon"]');
        if (tdMon && !tdMon.querySelector('.icon-sua-chua')) {
            // Chèn SVG cây bút (Màu hổ phách, có hiệu ứng nhấp nháy nhẹ) bên cạnh tên môn
            tdMon.innerHTML += `<svg class="icon-sua-chua w-4 h-4 inline-block ml-1 text-amber-600 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Dòng dữ liệu này đang được chỉnh sửa"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>`;
        }
    }
}

// =========================================================================
// Đánh dấu trạng thái ký của dòng tiết để CSS tô màu (chỉ hiển thị, không ảnh hưởng lưu/ký):
//   data-trangthaiky="da-ky"   : đã có chữ ký GV
//   data-trangthaiky="chua-ky" : đã nhập tên bài hoặc nhận xét nhưng chưa ký
//   (bỏ thuộc tính)            : tiết trống / chưa nhập gì
// =========================================================================
window.danhDauTrangThaiKyDongSDB = function(tr, daKyTen) {
    if (!tr) return;
    let layGiaTriO = (loai) => {
        let td = tr.querySelector(`td[data-loai="${loai}"]`);
        if (!td) return '';
        let theNhap = td.querySelector('input, textarea, select');
        return String(theNhap ? theNhap.value : td.textContent).trim();
    };
    let trangThai = '';
    if (daKyTen) trangThai = 'da-ky';
    else if (layGiaTriO('tenBai') !== '' || layGiaTriO('nhanXet') !== '') trangThai = 'chua-ky';

    if (trangThai) tr.setAttribute('data-trangthaiky', trangThai);
    else tr.removeAttribute('data-trangthaiky');
};

// =========================================================================
// [NÂNG CẤP]: THUẬT TOÁN ĐỔ MÀU ĐEN RÕ NÉT CHO TẤT CẢ CÁC TIẾT ĐÃ KÝ TÊN
// =========================================================================
window.capNhatMauChuDongDaKy = function(tr) {
    if (!tr) return;
    let cellChuKy = tr.querySelector('td[data-loai="chuKy"]');
    if (!cellChuKy) return;

    let inpChuKy = cellChuKy.querySelector('input, textarea');
    let giaTriChuKy = inpChuKy ? String(inpChuKy.value || '').trim() : String(cellChuKy.innerText || '').trim();
    let daKyTen = giaTriChuKy !== '';
    let daKyTruocDo = tr.getAttribute('data-daky') === 'true';
    window.danhDauTrangThaiKyDongSDB(tr, daKyTen);

    // Tối ưu tốc độ kết xuất: Nếu dòng chưa ký và trước đó cũng chưa từng ở trạng thái đã ký thì bỏ qua quét DOM
    if (!daKyTen && !daKyTruocDo) {
        tr.setAttribute('data-daky', 'false');
        return;
    }

    tr.setAttribute('data-daky', daKyTen ? 'true' : 'false');
    let cacCellTiet = tr.querySelectorAll('td[data-loai]');

    if (daKyTen) {
        cacCellTiet.forEach(td => {
            // Ô Tên bài / Nhận xét: không ép màu đen trực tiếp để CSS tô màu "Đã ký" trên màn hình (in/xuất Word vẫn chữ đen)
            let loaiO = td.getAttribute('data-loai') || '';
            let epMauDen = !(loaiO === 'tenBai' || loaiO === 'nhanXet');
            td.classList.remove('text-emerald-700', 'text-blue-700', 'text-slate-700', 'text-slate-800', 'text-slate-900');
            td.classList.add('text-black');
            if (epMauDen) td.style.setProperty('color', '#000000', 'important');

            let cacPhanTuCon = td.querySelectorAll('input, textarea, select, span, button, div');
            cacPhanTuCon.forEach(el => {
                el.classList.remove('bg-slate-100', 'opacity-70', 'opacity-60', 'text-blue-700', 'text-emerald-700', 'text-slate-400', 'text-slate-700', 'text-slate-800', 'text-slate-900');
                el.classList.add('text-black', 'bg-transparent');
                if (epMauDen) {
                    el.style.setProperty('color', '#000000', 'important');
                    el.style.setProperty('-webkit-text-fill-color', '#000000', 'important');
                }
                el.style.setProperty('background-color', 'transparent', 'important');
                el.style.setProperty('opacity', '1', 'important');
            });
        });
    } else {
        cacCellTiet.forEach(td => {
            let loai = td.getAttribute('data-loai') || '';
            td.classList.remove('text-black');
            td.style.removeProperty('color');
            if (loai === 'mon') {
                td.classList.add('text-slate-900');
            } else if (loai === 'tenBai' && td.getAttribute('data-islocked') === 'true') {
                td.classList.add('text-emerald-700');
            }

            let cacPhanTuCon = td.querySelectorAll('input, textarea, select, span, button, div');
            cacPhanTuCon.forEach(el => {
                el.classList.remove('text-black', 'bg-slate-100');
                el.classList.add('bg-transparent');
                el.style.removeProperty('color');
                el.style.removeProperty('-webkit-text-fill-color');
                el.style.setProperty('background-color', 'transparent', 'important');
                el.style.removeProperty('opacity');

                if (el.disabled) {
                    el.classList.add('opacity-70');
                }
                if (loai === 'tiet' || loai === 'chuKy') {
                    el.classList.add('text-blue-700');
                } else {
                    el.classList.add('text-slate-800');
                }
            });
        });
    }
};
// Lắng nghe trạng thái đăng nhập để tự động mở Sổ đầu bài
function kiemTraTrangThaiDangNhapSDB() {
    let soLanKiemTra = 0;
    const vungHienThi = document.getElementById('vungHienThiSoDauBai');
    
    if (vungHienThi) {
         let btnDangNhap = vungHienThi.querySelector('.bg-blue-600');
         if(btnDangNhap) btnDangNhap.innerHTML = `<div class="dong-ho-quay dhq-vua text-white"></div> Đang xác thực...`;
    }

    let vongLap = setInterval(() => {
        if (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') {
            clearInterval(vongLap);
            taiDuLieuSoDauBaiTuMayChu();
        }
        soLanKiemTra++;
        if (soLanKiemTra > 120) {
            clearInterval(vongLap); 
            if (vungHienThi) taiDuLieuSoDauBaiTuMayChu(); 
        }
    }, 200);
}

async function thucThiTaiDuLieuVaVeLuoi(vungHienThi, cheDoTaiNgam = false, epLamMoiNen = false) {
    if (dangTaiDuLieuSoDauBai) return;
    dangTaiDuLieuSoDauBai = true;

    let selTuan = document.getElementById('chonTuanSo');
    let selLop = document.getElementById('chonLopSo');
    let inTuan = document.getElementById('input_chonTuanSo');
    let inLop = document.getElementById('input_chonLopSo');

    let dinhDanhGoiLen = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
        ? String(window.dinhDanhGiaoVienToanCuc).trim()
        : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : '');

    let layKhoaAnToan = (tenKhoa) => (typeof window.layKhoaCachLy === 'function') ? window.layKhoaCachLy(tenKhoa) : tenKhoa;
    let cacheKeyShared = layKhoaAnToan('SDB_DATA_STATIC_SHARED_V2');
    let cacheKeyUser = layKhoaAnToan(`SDB_DATA_STATIC_${dinhDanhGoiLen}`);
    let snapshotKey = layKhoaAnToan('SDB_SNAPSHOT_FAST_V2');

    // 1. KIỂM TRA CACHE TĨNH DÙNG CHUNG TOÀN TRƯỜNG (Tránh tải lại PPCT & Khung CT khi đăng nhập/đăng xuất)
    let cacheParsed = null;
    try {
        let rawStatic = sessionStorage.getItem(cacheKeyShared) || localStorage.getItem(cacheKeyShared) ||
                        sessionStorage.getItem(cacheKeyUser) || localStorage.getItem(cacheKeyUser);
        if (rawStatic) {
            cacheParsed = JSON.parse(rawStatic);
            if (!cacheParsed || !Array.isArray(cacheParsed.PPCT) || cacheParsed.PPCT.length === 0) {
                cacheParsed = null;
            }
        }
    } catch (e) {
        cacheParsed = null;
    }

    // 2. KIỂM TRA SNAPSHOT ĐỘNG (Stale-While-Revalidate: Hiển thị tức thì 0ms từ bộ nhớ đệm nếu có)
    let snapshotParsed = null;
    try {
        let rawSnap = sessionStorage.getItem(snapshotKey) || localStorage.getItem(snapshotKey);
        if (rawSnap) {
            snapshotParsed = JSON.parse(rawSnap);
            if (!snapshotParsed || (!Array.isArray(snapshotParsed.TKB_HIEN_TAI) && !Array.isArray(snapshotParsed.DATA_TKB))) {
                snapshotParsed = null;
            }
        }
    } catch (e) {
        snapshotParsed = null;
    }

    let daHienThiTuCache = false;
    if (duLieuTKBGopDaMap.length > 0 && !epLamMoiNen) {
        // Dữ liệu SĐB, TKB, PPCT đã có sẵn trong RAM -> Không tải lại, chỉ đối chiếu xác định quyền và tải bổ sung thông tin chưa có (nếu thiếu)
        dinhDanhDaNapSDB = dinhDanhGoiLen;
        daTaiDuLieuSoDauBai = true;
        dangTaiDuLieuSoDauBai = false;
        let ketQuaDoiChieu = window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhGoiLen);
        if (selTuan) selTuan.disabled = false;
        if (selLop) selLop.disabled = false;
        if (inTuan) { inTuan.disabled = false; inTuan.classList.remove('cursor-wait'); }
        if (inLop) { inLop.disabled = false; inLop.classList.remove('cursor-wait'); }
        if (selTuan && selTuan.options.length <= 1) {
            napDropdownSoDauBai();
        } else if (selTuan && selTuan.value && selLop && selLop.value && !coThayDoiChuaLuu_SDB) {
            thucThiKetXuatSoDauBaiLenLuoi();
        }
        if (dinhDanhGoiLen !== '' && (!ketQuaDoiChieu || !ketQuaDoiChieu.daDuThongTinDoiChieu)) {
            taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhGoiLen);
        }
        return;
    } else if (duLieuTKBGopDaMap.length > 0 && epLamMoiNen) {
        daHienThiTuCache = true;
    } else if (cacheParsed && snapshotParsed) {
        try {
            let duLieuTamCache = {
                ...snapshotParsed,
                NAM_HOC: snapshotParsed.NAM_HOC || cacheParsed.NAM_HOC || '',
                KHUNG_CHUONG_TRINH: cacheParsed.KHUNG_CHUONG_TRINH || [],
                PPCT: cacheParsed.PPCT || [],
                GVCN_THEO_LOP: cacheParsed.GVCN_THEO_LOP || {},
                SI_SO_THEO_LOP: cacheParsed.SI_SO_THEO_LOP || {},
                DIEM_DANH_SDB: snapshotParsed.DIEM_DANH_SDB || {},
                KY_SO_SDB: snapshotParsed.KY_SO_SDB || {},
                VGCA_UPLOAD_HANDLER_URL: snapshotParsed.VGCA_UPLOAD_HANDLER_URL || '',
                TU_DIEN_HO_TEN_GV: cacheParsed.TU_DIEN_HO_TEN_GV || {},
                MAP_EMAIL_GV: cacheParsed.MAP_EMAIL_GV || tuDienEmailSangGiaoVienSDB || {},
                DANH_SACH_GIAO_VIEN: cacheParsed.DANH_SACH_GIAO_VIEN || []
            };
            if (duLieuTamCache.TRANG_THAI_KHOA) {
                duLieuKhoaSoToanCuc = duLieuTamCache.TRANG_THAI_KHOA;
            }
            dinhDanhDaNapSDB = dinhDanhGoiLen;
            khoiTaoDuLieuSoDauBai(duLieuTamCache);
            let kqQuyenCache = window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhGoiLen);
            if (dinhDanhGoiLen !== '' && (!kqQuyenCache || !kqQuyenCache.daDuThongTinDoiChieu)) {
                taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhGoiLen);
            }
            daTaiDuLieuSoDauBai = true;
            daHienThiTuCache = true;
        } catch (eHydrate) {
            daHienThiTuCache = false;
        }
    }

    // Chỉ khóa ô chọn và hiện vòng xoay chờ nếu CHƯA có dữ liệu hiển thị tức thì và KHÔNG phải đang tải ngầm
    if (!daHienThiTuCache && !cheDoTaiNgam) {
        if (selTuan) { 
            selTuan.disabled = true; 
            if (!inTuan) selTuan.innerHTML = '<option value="" disabled selected>⏳ Đang tải...</option>'; 
        }
        if (selLop) { 
            selLop.disabled = true; 
            if (!inLop) selLop.innerHTML = '<option value="" disabled selected>⏳ Đang tải...</option>'; 
        }
        
        if (inTuan) { inTuan.dataset.oldValue = inTuan.value; inTuan.value = '⏳ Đang tải...'; inTuan.disabled = true; inTuan.classList.add('cursor-wait'); }
        if (inLop) { inLop.dataset.oldValue = inLop.value; inLop.value = '⏳ Đang tải...'; inLop.disabled = true; inLop.classList.add('cursor-wait'); }

        if (vungHienThi) {
            vungHienThi.innerHTML = `<div class="text-center py-12 text-slate-500 font-bold">
                <div class="dong-ho-quay dhq-lon text-blue-600 mx-auto mb-3"></div>
                <p class="text-base text-blue-900 font-extrabold">Đang kết nối kho dữ liệu Sổ Đầu Bài...</p>
                <span class="text-xs text-slate-500 font-normal mt-1 block">Hệ thống đang tối ưu bộ nhớ đệm để tăng tốc. Vui lòng không chuyển trang...</span>
            </div>`;
        }
    }

    try {
        let yeuCauTaiToanBo = cacheParsed ? false : true;
        let thongSoURL = `thaoTac=layDuLieuSoDauBai&emailTruyCap=${encodeURIComponent(dinhDanhGoiLen)}&taiToanBo=${yeuCauTaiToanBo}&chiLayGanDay=true`;
        
        const promiseGiaoAnSongSong = (dinhDanhGoiLen !== '' && !window.daTaiDuLieuGiaoAn && typeof window.taiDanhSachGiaoAnTuMayChu === 'function')
            ? window.taiDanhSachGiaoAnTuMayChu(false, '', false).catch(() => [])
            : Promise.resolve();
        const [phanHoi] = await Promise.all([
            fetchVoiCoCheThuLai(`${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?${thongSoURL}`, {}, 3, 60000),
            promiseGiaoAnSongSong
        ]);
        
        const phanHoiText = await phanHoi.text();
        
        let duLieuMoi;
        try { duLieuMoi = JSON.parse(phanHoiText); } 
        catch (loiParse) { throw new Error("Phản hồi máy chủ gặp sự cố định dạng. Vui lòng thử lại!"); }

        if (duLieuMoi.trangThai === 'loi_he_thong') throw new Error(duLieuMoi.thongBao);

        // [CHỐNG NHÁY KHI TẢI NGẦM]: Máy chủ trả về y hệt lần trước -> giữ nguyên lưới đang hiển thị, không vẽ lại
        let vanTayPhanHoiSDB = thongSoURL + '|' + phanHoiText;
        if (cheDoTaiNgam && daHienThiTuCache && window._vanTayPhanHoiSDB === vanTayPhanHoiSDB) {
            dangTaiDuLieuSoDauBai = false;
            return;
        }
        window._vanTayPhanHoiSDB = vanTayPhanHoiSDB;

        let duLieuSever = {};
        if (yeuCauTaiToanBo) {
            duLieuSever = duLieuMoi;
            let duLieuTinh = {
                NAM_HOC: duLieuMoi.NAM_HOC || '',
                KHUNG_CHUONG_TRINH: duLieuMoi.KHUNG_CHUONG_TRINH,
                PPCT: duLieuMoi.PPCT,
                GVCN_THEO_LOP: duLieuMoi.GVCN_THEO_LOP || {},
                SI_SO_THEO_LOP: duLieuMoi.SI_SO_THEO_LOP || {},
                TU_DIEN_HO_TEN_GV: duLieuMoi.TU_DIEN_HO_TEN_GV || {},
                MAP_EMAIL_GV: duLieuMoi.MAP_EMAIL_GV || tuDienEmailSangGiaoVienSDB || {},
                DANH_SACH_GIAO_VIEN: duLieuMoi.DANH_SACH_GIAO_VIEN || []
            };
            let strTinh = JSON.stringify(duLieuTinh);
            try { sessionStorage.setItem(cacheKeyShared, strTinh); } catch (e) {}
            try { localStorage.setItem(cacheKeyShared, strTinh); } catch (e) {}
            try { sessionStorage.setItem(cacheKeyUser, strTinh); } catch (e) {}
        } else {
            duLieuSever = {
                ...duLieuMoi,
                NAM_HOC: duLieuMoi.NAM_HOC || cacheParsed.NAM_HOC || '',
                KHUNG_CHUONG_TRINH: (duLieuMoi.KHUNG_CHUONG_TRINH && duLieuMoi.KHUNG_CHUONG_TRINH.length > 0) ? duLieuMoi.KHUNG_CHUONG_TRINH : cacheParsed.KHUNG_CHUONG_TRINH,
                PPCT: (duLieuMoi.PPCT && duLieuMoi.PPCT.length > 0) ? duLieuMoi.PPCT : cacheParsed.PPCT,
                GVCN_THEO_LOP: duLieuMoi.GVCN_THEO_LOP || cacheParsed.GVCN_THEO_LOP || {},
                SI_SO_THEO_LOP: duLieuMoi.SI_SO_THEO_LOP || cacheParsed.SI_SO_THEO_LOP || {},
                TU_DIEN_HO_TEN_GV: duLieuMoi.TU_DIEN_HO_TEN_GV || cacheParsed.TU_DIEN_HO_TEN_GV || {},
                MAP_EMAIL_GV: duLieuMoi.MAP_EMAIL_GV || cacheParsed.MAP_EMAIL_GV || tuDienEmailSangGiaoVienSDB || {},
                DANH_SACH_GIAO_VIEN: (duLieuMoi.DANH_SACH_GIAO_VIEN && duLieuMoi.DANH_SACH_GIAO_VIEN.length > 0) ? duLieuMoi.DANH_SACH_GIAO_VIEN : (cacheParsed.DANH_SACH_GIAO_VIEN || [])
            };
        }

        // Lưu Snapshot động vào bộ nhớ đệm để lần mở tiếp theo hiển thị tức thì (0ms)
        try {
            let snapData = {
                NAM_HOC: duLieuSever.NAM_HOC || '',
                SO_DAU_BAI: duLieuSever.SO_DAU_BAI || [],
                DIEM_DANH_SDB: duLieuSever.DIEM_DANH_SDB || {},
                KY_SO_SDB: duLieuSever.KY_SO_SDB || {},
                VGCA_UPLOAD_HANDLER_URL: duLieuSever.VGCA_UPLOAD_HANDLER_URL || '',
                DATA_TKB: duLieuSever.DATA_TKB || [],
                TKB_HIEN_TAI: duLieuSever.TKB_HIEN_TAI || [],
                DS_TUAN_CO_DU_LIEU: duLieuSever.DS_TUAN_CO_DU_LIEU || [],
                TUAN_CUA_SO: duLieuSever.TUAN_CUA_SO || null,
                PPCT_LUY_KE_TRUOC_CUA_SO: duLieuSever.PPCT_LUY_KE_TRUOC_CUA_SO || null,
                TIEN_DO_LUY_KE_TRUOC_CUA_SO: duLieuSever.TIEN_DO_LUY_KE_TRUOC_CUA_SO || null,
                TAP_TUAN_CHUA_LUU_TRUOC_CUA_SO: duLieuSever.TAP_TUAN_CHUA_LUU_TRUOC_CUA_SO || null,
                DA_LOC_GAN_DAY: !!duLieuSever.DA_LOC_GAN_DAY,
                TRANG_THAI_KHOA: duLieuSever.TRANG_THAI_KHOA || {},
                thoiDiemLuu: Date.now()
            };
            let strSnap = JSON.stringify(snapData);
            try { sessionStorage.setItem(snapshotKey, strSnap); } catch (e) {}
            try { localStorage.setItem(snapshotKey, strSnap); } catch (e) {}
        } catch (eSnap) {}

        let dinhDanhMoiNhat = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
            ? String(window.dinhDanhGiaoVienToanCuc).trim()
            : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : dinhDanhGoiLen);
        dinhDanhDaNapSDB = dinhDanhMoiNhat;
        if (duLieuSever.TRANG_THAI_KHOA) { duLieuKhoaSoToanCuc = duLieuSever.TRANG_THAI_KHOA; }

        // Nếu người dùng đang gõ dở trên lưới thì chỉ cập nhật quyền mà không ghi đè mất chữ đang gõ
        if (daHienThiTuCache && coThayDoiChuaLuu_SDB) {
            if (duLieuSever.MA_GIAO_VIEN) {
                maGvDangNhapHeThong = duLieuSever.MA_GIAO_VIEN;
                coToanQuyenSDB = duLieuSever.TOAN_QUYEN || false;
                quyenKhoaSdbServer = !!(duLieuSever.QUYEN_KHOA_SDB || duLieuSever.TOAN_QUYEN);
                tuDienQuyenPhanCong = duLieuSever.QUYEN_THEO_LOP || {};
            } else if (dinhDanhMoiNhat !== '') {
                window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhMoiNhat);
            }
        } else if (cheDoTaiNgam && daHienThiTuCache && trangThaiKhungPPCT.dangMo) {
            window._vanTayPhanHoiSDB = ''; // Đang mở danh sách chọn Tiết PPCT: không vẽ lại lưới (mất lượt chọn), để lần tải ngầm sau cập nhật
        } else if (cheDoTaiNgam && daHienThiTuCache) {
            window.veLaiGiuViTriCuonSDB(() => khoiTaoDuLieuSoDauBai(duLieuSever));
        } else {
            khoiTaoDuLieuSoDauBai(duLieuSever);
        }

        daTaiDuLieuSoDauBai = true;
        dangTaiDuLieuSoDauBai = false;

        // Nếu người dùng vừa đăng nhập trong lúc gói tin tải ngầm trước đó chưa có MA_GIAO_VIEN, đối chiếu ngay Mã GV
        if (dinhDanhMoiNhat !== '' && (!maGvDangNhapHeThong || String(maGvDangNhapHeThong).includes('@'))) {
            let kqDoiChieu = window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhMoiNhat);
            if (!kqDoiChieu || !kqDoiChieu.daDuThongTinDoiChieu) {
                taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhMoiNhat);
            }
        }

        let inTuanReset = document.getElementById('input_chonTuanSo');
        let inLopReset = document.getElementById('input_chonLopSo');
        let selTuanReset = document.getElementById('chonTuanSo');
        let selLopReset = document.getElementById('chonLopSo');

        if (selTuanReset) selTuanReset.disabled = false;
        if (selLopReset) selLopReset.disabled = false;
        if (inTuanReset) { inTuanReset.disabled = false; inTuanReset.classList.remove('cursor-wait'); }
        if (inLopReset) { inLopReset.disabled = false; inLopReset.classList.remove('cursor-wait'); }

    } catch (loi) {
        dangTaiDuLieuSoDauBai = false; 
        console.error("Lỗi Sổ đầu bài:", loi);
        if (!daHienThiTuCache && !cheDoTaiNgam) {
            if (vungHienThi) {
                vungHienThi.innerHTML = `<div class="text-center py-10 text-red-600 font-bold text-lg">⚠️ Cảnh báo lỗi kết nối: <br><span class="text-base font-normal text-slate-700">${loi.message}</span></div>`;
            }
            if (selTuan) selTuan.disabled = false;
            if (selLop) selLop.disabled = false;
            if (inTuan) { inTuan.disabled = false; inTuan.classList.remove('cursor-wait'); inTuan.value = inTuan.dataset.oldValue || ''; }
            if (inLop) { inLop.disabled = false; inLop.classList.remove('cursor-wait'); inLop.value = inLop.dataset.oldValue || ''; }
        }
    }
}

// =========================================================================
// KHỐI 2: VẼ GIAO DIỆN VÀ KHỞI TẠO DỮ LIỆU
// =========================================================================
function tinhNgayTuInputDate(ngayYMD, tenThu) {
    if (!ngayYMD) return '';
    let dateObj = new Date(ngayYMD);
    if (isNaN(dateObj.getTime())) return '';
    const doLech = { "Thứ 2": 0, "Thứ 3": 1, "Thứ 4": 2, "Thứ 5": 3, "Thứ 6": 4, "Thứ 7": 5, "Chủ nhật": 6 };
    dateObj.setDate(dateObj.getDate() + (doLech[tenThu] || 0));
    return `${dateObj.getDate().toString().padStart(2, '0')}/${(dateObj.getMonth() + 1).toString().padStart(2, '0')}/${dateObj.getFullYear()}`;
}

// Hàm tra cứu Họ tên đầy đủ (Cột B sheet DM_GIAOVIEN) từ Mã GV (Cột A sheet DM_GIAOVIEN / Cột C sheet DM_LOP)
window.layHoTenDayDuGiaoVienSDB = function(maHoacTenGV) {
    if (!maHoacTenGV) return '';
    let raw = String(maHoacTenGV).trim();
    if (!raw) return '';
    let khoaChuan = window.chuanHoaDinhDanhGiaoVien(raw);
    if (tuDienHoTenGVToanCuc && tuDienHoTenGVToanCuc[khoaChuan]) {
        return tuDienHoTenGVToanCuc[khoaChuan];
    }
    if (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TU_DIEN_HO_TEN_GV && thongSoHocVu.TU_DIEN_HO_TEN_GV[khoaChuan]) {
        return thongSoHocVu.TU_DIEN_HO_TEN_GV[khoaChuan];
    }
    if (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.TU_DIEN_HO_TEN_GV && window.thongSoHocVu.TU_DIEN_HO_TEN_GV[khoaChuan]) {
        return window.thongSoHocVu.TU_DIEN_HO_TEN_GV[khoaChuan];
    }
    return raw;
};

function khoiTaoDuLieuSoDauBai(duLieuSever) {
    maGvDangNhapHeThong = duLieuSever.MA_GIAO_VIEN || '';
    let tenGvDangNhapHeThong = duLieuSever.TEN_GIAO_VIEN || duLieuSever.MA_GIAO_VIEN || '';
    coToanQuyenSDB = duLieuSever.TOAN_QUYEN || false;
    quyenKhoaSdbServer = !!(duLieuSever.QUYEN_KHOA_SDB || duLieuSever.TOAN_QUYEN);
    tuDienQuyenPhanCong = duLieuSever.QUYEN_THEO_LOP || {};

    // Kế thừa dữ liệu đã có sẵn trên hệ thống (không xóa dữ liệu từ điển đã nạp)
    window.keThuaDuLieuDaCoTuHeThong();
    let nguonGvcn = duLieuSever.GVCN_THEO_LOP || (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.GVCN_THEO_LOP) || (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.GVCN_THEO_LOP) || {};
    Object.keys(nguonGvcn).forEach(kLop => {
        let valGvcn = String(nguonGvcn[kLop] || '').trim();
        if (valGvcn) tuDienGvcnTheoLopToanCuc[String(kLop).trim().toUpperCase()] = valGvcn;
    });

    let nguonSiSo = duLieuSever.SI_SO_THEO_LOP || (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.SI_SO_THEO_LOP) || (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.SI_SO_THEO_LOP) || {};
    Object.keys(nguonSiSo).forEach(kLop => {
        let valSS = parseInt(nguonSiSo[kLop], 10) || 0;
        if (valSS > 0) tuDienSiSoTheoLopToanCuc[String(kLop).trim().toUpperCase()] = valSS;
    });
    if (duLieuSever.DIEM_DANH_SDB && typeof duLieuSever.DIEM_DANH_SDB === 'object') {
        window.duLieuDiemDanhSDB = { ...duLieuSever.DIEM_DANH_SDB };
    }
    if (duLieuSever.KY_SO_SDB && typeof duLieuSever.KY_SO_SDB === 'object') {
        window.duLieuKySoSDB = { ...duLieuSever.KY_SO_SDB };
    } else if (!window.duLieuKySoSDB) {
        window.duLieuKySoSDB = {};
    }
    if (duLieuSever.VGCA_UPLOAD_HANDLER_URL) {
        window.VGCA_UPLOAD_HANDLER_URL = duLieuSever.VGCA_UPLOAD_HANDLER_URL;
    }

    let nguonHoTen = duLieuSever.TU_DIEN_HO_TEN_GV || (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TU_DIEN_HO_TEN_GV) || (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.TU_DIEN_HO_TEN_GV) || {};
    Object.keys(nguonHoTen).forEach(kMa => {
        let maNorm = window.chuanHoaDinhDanhGiaoVien(kMa);
        let hoTenDayDu = String(nguonHoTen[kMa] || '').trim();
        if (maNorm && hoTenDayDu) {
            tuDienHoTenGVToanCuc[maNorm] = hoTenDayDu;
            tuDienHoTenGVToanCuc[window.chuanHoaDinhDanhGiaoVien(hoTenDayDu)] = hoTenDayDu;
        }
    });
    if (duLieuSever.MAP_EMAIL_GV && typeof duLieuSever.MAP_EMAIL_GV === 'object') {
        Object.keys(duLieuSever.MAP_EMAIL_GV).forEach(em => {
            tuDienEmailSangGiaoVienSDB[String(em).trim().toLowerCase()] = duLieuSever.MAP_EMAIL_GV[em];
        });
    }
    if (Array.isArray(duLieuSever.DANH_SACH_GIAO_VIEN) && duLieuSever.DANH_SACH_GIAO_VIEN.length > 0) {
        danhSachTatCaGiaoVienTruong = duLieuSever.DANH_SACH_GIAO_VIEN;
    }
    if (maGvDangNhapHeThong && !String(maGvDangNhapHeThong).includes('@') && tenGvDangNhapHeThong) {
        tuDienHoTenGVToanCuc[window.chuanHoaDinhDanhGiaoVien(maGvDangNhapHeThong)] = tenGvDangNhapHeThong;
        let dinhDanhHT = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
            ? String(window.dinhDanhGiaoVienToanCuc).trim().toLowerCase()
            : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim().toLowerCase() : '');
        if (dinhDanhHT) {
            if (dinhDanhHT.includes('@')) {
                tuDienEmailSangGiaoVienSDB[dinhDanhHT] = { maGV: maGvDangNhapHeThong, tenGV: tenGvDangNhapHeThong };
                window.luuTuDienGiaoVienVaoCacheSDB();
            }
            boNhoQuyenTaiKhoanDaXacThuc[dinhDanhHT] = {
                maGV: maGvDangNhapHeThong,
                tenGV: tenGvDangNhapHeThong,
                toanQuyen: coToanQuyenSDB,
                quyenKhoaSdb: quyenKhoaSdbServer,
                quyenTheoLop: tuDienQuyenPhanCong
            };
        }
    }

    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    if (!theChotQuyen) {
        theChotQuyen = document.createElement('div');
        theChotQuyen.id = 'theChotQuyenSDB';
        theChotQuyen.style.display = 'none';
        
        let vungChinh = document.getElementById('khungSoDauBai');
        if (vungChinh) vungChinh.appendChild(theChotQuyen);
        else document.body.appendChild(theChotQuyen);
    }
    
    theChotQuyen.setAttribute('data-madinhdanh', maGvDangNhapHeThong);
    theChotQuyen.setAttribute('data-tendinhdanh', tenGvDangNhapHeThong);
    theChotQuyen.setAttribute('data-quantri', coToanQuyenSDB);
    theChotQuyen.setAttribute('data-quyenkhoasdb', quyenKhoaSdbServer);
    theChotQuyen.setAttribute('data-matranquyen', JSON.stringify(tuDienQuyenPhanCong));

    let mapDuiLieuHopNhat = {};
    window.duLieuTongHopSDB = {}; // Khởi tạo bộ nhớ cục bộ cho khối nhận xét & chữ ký cuối tuần

    const chuanHoaThu = (thuStr) => {
        if (!thuStr) return '';
        let raw = String(thuStr).trim().toLowerCase();
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    };

    // 1. XỬ LÝ SỔ ĐẦU BÀI (Chỉ đọc cột vật lý)
    namHocHeThongSDB = duLieuSever.NAM_HOC || namHocHeThongSDB || (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC) || (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.NAM_HOC) || '';
    if (duLieuSever.SO_DAU_BAI) {
        let namHocHienTai = namHocHeThongSDB;

        duLieuSever.SO_DAU_BAI.forEach(dong => {
            let maLuuTru = String(dong['A'] || '').trim();
            let tuan = String(dong['B'] || '').replace(/\D/g, '');
            let lop = String(dong['C'] || '').trim().toUpperCase();
            let thuGocUpper = String(dong['D'] || '').trim().toUpperCase();
            let ngay = String(dong['E'] || '').trim();

            if (namHocHienTai) {
                if (maLuuTru.startsWith(namHocHienTai + '_')) {
                    // Thuộc đúng năm học hiện tại -> Chấp nhận nạp
                } else if (/^\d{4}-\d{4}_/.test(maLuuTru)) {
                    return;
                } else if (ngay) {
                    let matchNgay = ngay.match(/(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/);
                    if (matchNgay) {
                        let thang = parseInt(matchNgay[2], 10);
                        let nam = parseInt(matchNgay[3], 10);
                        let nhTuNgay = (thang >= 8) ? `${nam}-${nam+1}` : `${nam-1}-${nam}`;
                        if (nhTuNgay !== namHocHienTai) {
                            return;
                        }
                    }
                }
            }

            // Tách riêng dòng TONGHOP (Nhận xét & Chữ ký của GVCN và BGH) để không trộn vào các tiết học
            if (thuGocUpper === 'TONGHOP' || thuGocUpper === 'TỔNG HỢP') {
                if (tuan && lop) {
                    window.duLieuTongHopSDB[`${tuan}_${lop}`] = {
                        nxGVCN: String(dong['I'] || ''),
                        kyGVCN: String(dong['J'] || ''),
                        nxBGH: String(dong['K'] || ''),
                        kyBGH: String(dong['L'] || ''),
                        maLuuTru: maLuuTru,
                        daLuu: true
                    };
                }
                return;
            }

            let thuChuan = chuanHoaThu(dong['D'] || ''); 
            let buoi = String(dong['F'] || '').trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
            let tiet = String(dong['G'] || '').trim();
            
            let khoa = `${tuan}_${lop}_${thuChuan}_${buoi}_${tiet}`;
            
            mapDuiLieuHopNhat[khoa] = {
                'Tuần': tuan, 'Mã Lớp': lop, 'Thứ': thuChuan, 'Buổi': buoi, 'Tiết': tiet,
                'Môn Học': dong['H'] || '',
                'MonHoc_GocSDB': dong['H'] || '',
                'Mã GV': '', 
                'Ngày': ngay,
                'TietPPCT_Thuc': dong['I'] || '',
                'TenBai_Thuc': dong['J'] || '',
                'NhanXet_Thuc': dong['K'] || '',
                'XepLoai_Thuc': dong['L'] || '',
                'ChuKy_Thuc': dong['M'] || '',
                'ChuyenCan_Thuc': dong['N'] || '',
                'ChiTietChuyenCan': (window.duLieuDiemDanhSDB && window.duLieuDiemDanhSDB[khoa]) ? window.duLieuDiemDanhSDB[khoa] : null,
                'DaLuu': true 
            };
        });
    }

    // Bảo toàn các bản ghi nhận xét tổng hợp vừa lưu tức thì trên Client (tránh độ trễ đồng bộ ngầm)
    if (boNhoTamTongHopVuaLuu) {
        Object.keys(boNhoTamTongHopVuaLuu).forEach(kTH => {
            let itemTam = boNhoTamTongHopVuaLuu[kTH];
            if (itemTam && (Date.now() - (itemTam.thoiDiemLuu || 0) < 30000)) {
                let hienCo = window.duLieuTongHopSDB[kTH] || { nxGVCN: '', kyGVCN: '', nxBGH: '', kyBGH: '', daLuu: true };
                window.duLieuTongHopSDB[kTH] = {
                    nxGVCN: itemTam.nxGVCN !== undefined && itemTam.nxGVCN !== '' ? itemTam.nxGVCN : hienCo.nxGVCN,
                    kyGVCN: itemTam.kyGVCN !== undefined && itemTam.kyGVCN !== '' ? itemTam.kyGVCN : hienCo.kyGVCN,
                    nxBGH: itemTam.nxBGH !== undefined && itemTam.nxBGH !== '' ? itemTam.nxBGH : hienCo.nxBGH,
                    kyBGH: itemTam.kyBGH !== undefined && itemTam.kyBGH !== '' ? itemTam.kyBGH : hienCo.kyBGH,
                    maLuuTru: itemTam.maLuuTru || hienCo.maLuuTru || '',
                    daLuu: true
                };
            }
        });
    }

    let mapTkbToanTap = {};
    // Ưu tiên xác định tuần hiện tại trực tiếp từ dữ liệu TKB_HIEN_TAI của máy chủ trả về
    let tuanHeThong = 0;
    if (duLieuSever.TKB_HIEN_TAI && duLieuSever.TKB_HIEN_TAI.length > 0) {
        duLieuSever.TKB_HIEN_TAI.forEach(dong => {
            let t = parseInt(String(dong['C'] || '').replace(/\D/g, ''), 10) || 0;
            if (t > tuanHeThong) tuanHeThong = t;
        });
    }
    if (tuanHeThong === 0) {
        tuanHeThong = (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TUAN_HIEN_TAI) ? parseInt(thongSoHocVu.TUAN_HIEN_TAI, 10) : 999;
    }

    // 2. XỬ LÝ THỜI KHÓA BIỂU (Nạp đầy đủ DATA_TKB và ưu tiên ghi đè TKB_HIEN_TAI nếu trùng tuần)
    const quyTrinhXuLyTKB = (dong) => {
        let tuanDong = parseInt(String(dong['C'] || '').replace(/\D/g, ''), 10) || 0;
        if (tuanDong <= 0) return;
        let lop = String(dong['G'] || '').trim().toUpperCase();
        let thu = chuanHoaThu(dong['D'] || '');
        let buoi = String(dong['E'] || '').trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
        let tiet = String(dong['F'] || '').trim();
        
        let khoa = `${tuanDong}_${lop}_${thu}_${buoi}_${tiet}`;
        mapTkbToanTap[khoa] = {
            'Tuần': tuanDong, 'Mã Lớp': lop, 'Thứ': thu, 'Buổi': buoi, 'Tiết': tiet,
            'Môn Học': dong['H'] || '',
            'Mã GV': dong['I'] || '',
            'Ngày': dong['K'] || ''
        };
    };

    if (duLieuSever.DATA_TKB) {
        duLieuSever.DATA_TKB.forEach(dong => {
            quyTrinhXuLyTKB(dong);
        });
    }
    
    if (duLieuSever.TKB_HIEN_TAI) {
        duLieuSever.TKB_HIEN_TAI.forEach(dong => {
            quyTrinhXuLyTKB(dong);
        });
    }

    mapTkbToanTapToanCuc = mapTkbToanTap;
    window.mapTkbToanTap = mapTkbToanTap;

    // Xác định các cặp (Tuần_Lớp) đã có dữ liệu Sổ đầu bài lưu trên hệ thống
    let tapHopTuanLopDaLuu = new Set();
    Object.values(mapDuiLieuHopNhat).forEach(d => {
        if (d.DaLuu === true) {
            tapHopTuanLopDaLuu.add(`${d['Tuần']}_${d['Mã Lớp']}`);
        }
    });

    Object.keys(mapTkbToanTap).forEach(khoa => {
        let dongTkb = mapTkbToanTap[khoa];
        let tuanStr = String(dongTkb['Tuần']).replace(/\D/g, '');
        let lopStr = String(dongTkb['Mã Lớp']).trim().toUpperCase();
        let khoaTuanLop = `${tuanStr}_${lopStr}`;

        if (!mapDuiLieuHopNhat[khoa]) {
            // Tự động điền tiết từ TKB nếu tuần đó của lớp đó CHƯA TỪNG LƯU Sổ đầu bài.
            // Tuần đã lưu SĐB (chưa khoá) mà TKB có thêm tiết mới -> cũng tự nhận theo TKB để GV mới ký được ngay.
            let coMonTkbMoi = String(dongTkb['Môn Học'] || '').trim() !== '';
            let laTietTkbMoiCuaTuanDaLuu = tapHopTuanLopDaLuu.has(khoaTuanLop) && coMonTkbMoi && !window.kiemTraTuanDaKhoa(tuanStr);
            if (!tapHopTuanLopDaLuu.has(khoaTuanLop) || laTietTkbMoiCuaTuanDaLuu) {
                mapDuiLieuHopNhat[khoa] = {
                    'Tuần': tuanStr,
                    'Mã Lớp': lopStr,
                    'Thứ': chuanHoaThu(dongTkb['Thứ']),
                    'Buổi': String(dongTkb['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều',
                    'Tiết': String(dongTkb['Tiết']).trim(),
                    'Môn Học': dongTkb['Môn Học'] || '',
                    'MonHoc_GocSDB': '',
                    'Mã GV': dongTkb['Mã GV'] || '',
                    'Ngày': dongTkb['Ngày'] || '',
                    'TietPPCT_Thuc': '', 'TenBai_Thuc': '', 'NhanXet_Thuc': '', 
                    'XepLoai_Thuc': '', 'ChuKy_Thuc': '', 'ChuyenCan_Thuc': '',
                    'ChiTietChuyenCan': (window.duLieuDiemDanhSDB && window.duLieuDiemDanhSDB[khoa]) ? window.duLieuDiemDanhSDB[khoa] : null,
                    'DaLuu': false 
                };
                if (laTietTkbMoiCuaTuanDaLuu) {
                    // Tiết mới có trên TKB của tuần đã lưu sổ -> tự nhận theo TKB (đánh dấu thay đổi để lưu lên máy chủ)
                    mapDuiLieuHopNhat[khoa].TrangThaiThayDoi = true;
                    mapDuiLieuHopNhat[khoa].DaDongBoTKB = true;
                }
            }
        } else {
            let dongSdb = mapDuiLieuHopNhat[khoa];
            let monSdbHienTai = String(dongSdb['Môn Học'] || '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
            let monTkbHienTai = String(dongTkb['Môn Học'] || '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
            if (monSdbHienTai === monTkbHienTai) {
                // Cùng môn: GV dạy lấy theo TKB của đúng tuần đó
                if (!dongSdb['Mã GV'] || dongSdb['Mã GV'].trim() === '') {
                    dongSdb['Mã GV'] = dongTkb['Mã GV'] || '';
                }
            } else if (monTkbHienTai !== '' && String(dongSdb['ChuKy_Thuc'] || '').trim() === '' && !window.kiemTraTuanDaKhoa(dongTkb['Tuần'])) {
                // TKB đổi môn ở tiết đã lưu sổ nhưng CHƯA KÝ (tuần chưa khoá) -> tự nhận môn & GV mới theo TKB
                // (tiết đã ký giữ nguyên làm minh chứng, xử lý bằng chức năng Đối chiếu TKB)
                dongSdb['Môn Học'] = dongTkb['Môn Học'] || '';
                dongSdb['Mã GV'] = dongTkb['Mã GV'] || '';
                dongSdb['TietPPCT_Thuc'] = '';
                dongSdb['TenBai_Thuc'] = '';
                dongSdb['NhanXet_Thuc'] = '';
                dongSdb['XepLoai_Thuc'] = '';
                dongSdb.TrangThaiThayDoi = true;
                dongSdb.DaDongBoTKB = true;
            }
        }
    });

    let tkbGop = Object.values(mapDuiLieuHopNhat);
    const thuTuThu = { "Thứ 2": 2, "Thứ 3": 3, "Thứ 4": 4, "Thứ 5": 5, "Thứ 6": 6, "Thứ 7": 7, "Chủ nhật": 8 };
    const thuTuBuoi = { "sáng": 1, "chiều": 2, "tối": 3 };

    // Tiền tính toán khóa số học 1 lần duy nhất (O(N)) giúp tăng tốc sắp xếp O(N log N) gấp 8 lần
    for (let i = 0; i < tkbGop.length; i++) {
        let item = tkbGop[i];
        item._tuanSo = parseInt(item['Tuần'], 10) || 0;
        item._lopUpper = String(item['Mã Lớp'] || '').trim().toUpperCase();
        item._thuOrder = thuTuThu[item['Thứ']] || 99;
        item._buoiOrder = thuTuBuoi[item['Buổi']] || 99;
        item._tietSo = parseInt(item['Tiết'], 10) || 0;
    }

    tkbGop.sort((a, b) => {
        if (a._tuanSo !== b._tuanSo) return a._tuanSo - b._tuanSo;
        if (a._lopUpper !== b._lopUpper) return a._lopUpper.localeCompare(b._lopUpper);
        if (a._thuOrder !== b._thuOrder) return a._thuOrder - b._thuOrder;
        if (a._buoiOrder !== b._buoiOrder) return a._buoiOrder - b._buoiOrder;
        return a._tietSo - b._tietSo;
    });

    // 3. XỬ LÝ KHUNG CHƯƠNG TRÌNH (Nếu đã có sẵn trong bộ nhớ và gói tin không gửi mới thì giữ nguyên, không xử lý lại)
    if (duLieuSever.KHUNG_CHUONG_TRINH && Array.isArray(duLieuSever.KHUNG_CHUONG_TRINH) && duLieuSever.KHUNG_CHUONG_TRINH.length > 0) {
        dinhMucKhungCT = {};
        let dongTieuDe = duLieuSever.KHUNG_CHUONG_TRINH[0];
        
        for (let i = 1; i < duLieuSever.KHUNG_CHUONG_TRINH.length; i++) {
            let dong = duLieuSever.KHUNG_CHUONG_TRINH[i];
            let mon = String(dong['A'] || '').trim().toLowerCase();
            if (!mon || mon === 'môn học') continue;
            
            Object.keys(dong).forEach(colKey => {
                if (colKey !== 'A' && colKey !== 'B') { 
                    let tenLopKhoi = String(dongTieuDe[colKey] || '').trim();
                    let matchKhoi = tenLopKhoi.match(/\d+/);
                    if (matchKhoi) {
                        let khoi = matchKhoi[0];
                        if (!dinhMucKhungCT[khoi]) dinhMucKhungCT[khoi] = {};
                        let tiet = parseInt(dong[colKey]) || 0;
                        if (tiet > 0) dinhMucKhungCT[khoi][mon] = tiet;
                    }
                }
            });
        }
    }

    // 4. XỬ LÝ PPCT (Nếu đã có sẵn trong tuDienPPCTToanCuc thì giữ nguyên, không xóa và không quét lại)
    if (Object.keys(tuDienPPCTToanCuc).length === 0 && duLieuSever.PPCT && Array.isArray(duLieuSever.PPCT) && duLieuSever.PPCT.length > 0) {
        let boNhoKhoi = ''; let boNhoMon = ''; 
        duLieuSever.PPCT.forEach(dong => {
            let khoiGoc = String(dong['A'] || '').trim();
            if (khoiGoc !== '') boNhoKhoi = khoiGoc; else khoiGoc = boNhoKhoi; 
            let matchKhoi = khoiGoc.match(/\d+/);
            let khoi = matchKhoi ? matchKhoi[0] : khoiGoc; 
            
            let tietPPCT_Goc = String(dong['B'] || '').trim();
            let monGoc = String(dong['C'] || '').trim().toLowerCase();
            if (monGoc !== '') boNhoMon = monGoc; else monGoc = boNhoMon; 
            let monRutGon = monGoc.replace(/[0-9\(\)]/g, '').trim().replace(/\s+/g, ' ');
            let baiDay = dong['D'] || '';
            
            tuDienPPCTToanCuc[`${khoi}_${monGoc}_${tietPPCT_Goc}`] = baiDay;
            if (!tuDienPPCTToanCuc[`${khoi}_${monRutGon}_${tietPPCT_Goc}`]) {
                tuDienPPCTToanCuc[`${khoi}_${monRutGon}_${tietPPCT_Goc}`] = baiDay;
            }
        });
    }

    // 5. Gán danh sách giáo viên ký tên (hỗ trợ cả GV thường và Admin toàn quyền)
    if (tenGvDangNhapHeThong && tenGvDangNhapHeThong.trim() !== '') {
        danhSachGiaoVienToanCuc = [tenGvDangNhapHeThong.trim()];
    } else if (coToanQuyenSDB && Array.isArray(duLieuSever.DANH_SACH_GIAO_VIEN) && duLieuSever.DANH_SACH_GIAO_VIEN.length > 0) {
        danhSachGiaoVienToanCuc = duLieuSever.DANH_SACH_GIAO_VIEN;
    } else {
        danhSachGiaoVienToanCuc = [];
    }

    window.dsTuanCoDuLieuSDB = Array.isArray(duLieuSever.DS_TUAN_CO_DU_LIEU) ? duLieuSever.DS_TUAN_CO_DU_LIEU : [];
    window.tuanCuaSoDaTaiSDB = duLieuSever.TUAN_CUA_SO || null;
    window.ppctLuyKeTruocCuaSoSDB = duLieuSever.PPCT_LUY_KE_TRUOC_CUA_SO || {};
    window.tienDoLuyKeTruocCuaSoSDB = duLieuSever.TIEN_DO_LUY_KE_TRUOC_CUA_SO || {};
    window.tapTuanChuaLuuTruocCuaSoSDB = duLieuSever.TAP_TUAN_CHUA_LUU_TRUOC_CUA_SO || {};
    window.tienDoLuyKeTheoTuanSDB = window.tienDoLuyKeTheoTuanSDB || {};
    window.daLocGanDaySDB = !!duLieuSever.DA_LOC_GAN_DAY;
    window._lanTaiCuoiSDB = Date.now();
    window.ppctLuyKeTheoTuanSDB = window.ppctLuyKeTheoTuanSDB || {};
    window.dsTuanDaNapSDB = new Set();
    if (window.tuanCuaSoDaTaiSDB && window.tuanCuaSoDaTaiSDB.tu && window.tuanCuaSoDaTaiSDB.den) {
        for (let tw = window.tuanCuaSoDaTaiSDB.tu; tw <= window.tuanCuaSoDaTaiSDB.den; tw++) {
            window.dsTuanDaNapSDB.add(tw);
        }
    }
    tkbGop.forEach(item => { if (item._tuanSo) window.dsTuanDaNapSDB.add(item._tuanSo); });

    duLieuTKBGopDaMap = tkbGop; 
    if (typeof window.xayDungChiMucNhanhSDB === 'function') {
        window.xayDungChiMucNhanhSDB();
    }
    // Nếu đang có tài khoản đăng nhập mà dữ liệu truyền vào chưa có MA_GIAO_VIEN (ví dụ nạp từ Snapshot hoặc tải ngầm trước khi đăng nhập)
    // thì tự động đối chiếu sang Mã GV ngay sau khi đã có TKB trong RAM và trước khi vẽ lưới
    let dinhDanhDangNhapHT = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
        ? String(window.dinhDanhGiaoVienToanCuc).trim()
        : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : '');
    if (dinhDanhDangNhapHT !== '' && (!maGvDangNhapHeThong || String(maGvDangNhapHeThong).includes('@'))) {
        let kqAnhXa = window.anhXaQuyenNhanhKhiDoiTaiKhoan(dinhDanhDangNhapHT);
        if (!kqAnhXa || !kqAnhXa.daDuThongTinDoiChieu) {
            taiBoSungThongTinDoiChieuChuaCoSDB(dinhDanhDangNhapHT);
        }
    }
    napDropdownSoDauBai();
}

let khoaDoubleKetXuat = false;

function ketXuatSoDauBaiLenLuoi() {
    if (khoaDoubleKetXuat) return;
    khoaDoubleKetXuat = true;
    setTimeout(() => { khoaDoubleKetXuat = false; }, 50);

    let theSelectTuan = document.getElementById('chonTuanSo');
    let theSelectLop = document.getElementById('chonLopSo');
    let tuanChon = theSelectTuan?.value;
    let lopChon = theSelectLop?.value;

    // 1. Chốt chặn bảo vệ nếu có thay đổi nháp chưa lưu trước khi cho phép đổi Tuần hoặc Lớp
    if (coThayDoiChuaLuu_SDB) {
        let xacNhan = confirm("⚠️ Đồng chí có dữ liệu chưa lưu trên màn hình! Bấm [Hủy] để ở lại lưu, bấm [OK] để chuyển (dữ liệu chưa lưu sẽ mất).");
        if (!xacNhan) {
            if (theSelectTuan && tuanTruocDo_SDB) theSelectTuan.value = tuanTruocDo_SDB;
            if (theSelectLop && lopTruocDo_SDB) theSelectLop.value = lopTruocDo_SDB;
            if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
                window.capNhatDanhSachLopTheoTuanSDB(tuanTruocDo_SDB);
            }
            if (theSelectLop && lopTruocDo_SDB) theSelectLop.value = lopTruocDo_SDB;
            if (typeof dongBoHienThiTuSelect === 'function') {
                dongBoHienThiTuSelect('chonTuanSo');
                dongBoHienThiTuSelect('chonLopSo');
            }
            return;
        } else {
            coThayDoiChuaLuu_SDB = false;
        }
    }

    // 1.5. [LAZY LOAD TUẦN CŨ]: Nếu tuần đang chọn chưa có dữ liệu trong RAM, tự động tải riêng tuần đó từ máy chủ
    let tuanSoLazy = parseInt(String(tuanChon || '').replace(/\D/g, ''), 10) || 0;
    let coDuLieuTuanTrongRam = tuanSoLazy > 0 && duLieuTKBGopDaMap.some(d => d._tuanSo === tuanSoLazy);
    if (tuanSoLazy > 0 && !coDuLieuTuanTrongRam && !(window.dsTuanDaNapSDB && window.dsTuanDaNapSDB.has(tuanSoLazy))) {
        if (typeof window.taiBoSungTuanCuSoDauBai === 'function') {
            window.taiBoSungTuanCuSoDauBai(tuanSoLazy);
            return;
        }
    }

    // 2. [NÂNG CẤP]: Luôn đồng bộ hộp chọn Lớp (#chonLopSo) theo đúng Tuần đang chọn (kể cả tuần cũ từ sh DATA_TKB)
    // để đảm bảo giáo viên chỉ có thể chọn những lớp mình được phân công dạy trong tuần đó
    if (tuanChon && typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
        window.capNhatDanhSachLopTheoTuanSDB(tuanChon);
        lopChon = theSelectLop ? theSelectLop.value : '';
    }

    if (!tuanChon || !lopChon) {
        tuanTruocDo_SDB = tuanChon || '';
        lopTruocDo_SDB = lopChon || '';
        let vungHienThi = document.getElementById('vungHienThiSoDauBai');
        if (vungHienThi && tuanChon && !lopChon) {
            let soLopCoQuyen = theSelectLop ? Array.from(theSelectLop.options).filter(o => !o.disabled && o.value !== '').length : 0;
            if (soLopCoQuyen === 0) {
                vungHienThi.innerHTML = window.taoThongBaoKhongCoLopSDB(tuanChon);
            } else {
                vungHienThi.innerHTML = `<div class="p-4"><p class="text-center py-10 text-slate-500 font-bold">Vui lòng chọn Lớp học được phân công dạy ở Tuần ${String(tuanChon).replace(/\D/g, '')} để xem Sổ đầu bài.</p></div>`;
            }
        }
        return;
    }

    // 3. [QUY TẮC RÀNG BUỘC CHẶN TUẦN]: NẾU CHƯA LƯU TUẦN 1 THÌ KHÔNG CHO CHỌN TUẦN 2 (VÀ CÁC TUẦN TIẾP THEO)
    // (Khi chưa đăng nhập: ai cũng được mở xem tự do các tuần mà không cần kiểm tra quyền)
    let daDangNhapChonTuan = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') || (maGvDangNhapHeThong !== '');
    let tuanSo = parseInt(String(tuanChon).replace(/\D/g, ''), 10) || 0;
    if (daDangNhapChonTuan && tuanSo > 1) {
        let lopNorm = String(lopChon).trim().toUpperCase();
        let wChuaLuu = (typeof window.timTuanTruocChuaLuuSDB === 'function') ? window.timTuanTruocChuaLuuSDB(tuanSo, lopNorm) : 0;
        if (wChuaLuu > 0) {
            alert(`⛔ CHƯA LƯU SỔ ĐẦU BÀI TUẦN TRƯỚC:\n\nSổ đầu bài Tuần ${wChuaLuu} của Lớp ${lopChon} chưa được lưu dữ liệu lên hệ thống!\n\nĐồng chí vui lòng hoàn thành và bấm "Lưu Sổ đầu bài" Tuần ${wChuaLuu} trước khi chuyển sang Tuần ${tuanSo}.`);
            
            // Phục hồi lại tuần wChuaLuu chưa lưu hoặc tuần trước đó
            let optW = Array.from(theSelectTuan.options).find(o => parseInt(String(o.value).replace(/\D/g, ''), 10) === wChuaLuu);
            let giaTriPhucHoi = optW ? optW.value : (tuanTruocDo_SDB || '');
            
            if (giaTriPhucHoi) {
                theSelectTuan.value = giaTriPhucHoi;
                if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
                    window.capNhatDanhSachLopTheoTuanSDB(giaTriPhucHoi);
                }
            }
            if (typeof dongBoHienThiTuSelect === 'function') {
                dongBoHienThiTuSelect('chonTuanSo');
                dongBoHienThiTuSelect('chonLopSo');
            }
            
            // Kết xuất tuần wChuaLuu để người dùng thao tác trực tiếp trên tuần cần lưu
            thucThiKetXuatSoDauBaiLenLuoi();
            tuanTruocDo_SDB = theSelectTuan?.value || '';
            lopTruocDo_SDB = theSelectLop?.value || '';
            coThayDoiChuaLuu_SDB = false;
            return;
        }
    }

    // 4. Kết xuất lưới Sổ đầu bài tuần hợp lệ
    thucThiKetXuatSoDauBaiLenLuoi();

    tuanTruocDo_SDB = theSelectTuan?.value || '';
    lopTruocDo_SDB = theSelectLop?.value || '';
    coThayDoiChuaLuu_SDB = false; 
}

// =========================================================================
// =========================================================================
// [HÀM DÙNG CHUNG]: TRA CỨU TÊN BÀI HỌC CHUẨN TỪ PHÂN PHỐI CHƯƠNG TRÌNH (PPCT)
// =========================================================================
function timTenBaiChuanSDB(khoi, monHoc, tietPPCT) {
    if (!monHoc || !tietPPCT || !tuDienPPCTToanCuc) return '';
    let khoiStr = String(khoi || '').trim();
    let monGoc = String(monHoc).trim().toLowerCase().replace(/\s+/g, ' ');
    let monKhongSoCuoi = monGoc.replace(/\s*\d+$/, '').trim();
    let monRutGon = monGoc.replace(/[0-9\(\)]/g, '').trim().replace(/\s+/g, ' ');
    let tietStr = String(tietPPCT).trim();

    let khoaChinhXac = `${khoiStr}_${monGoc}_${tietStr}`;
    if (tuDienPPCTToanCuc[khoaChinhXac]) return tuDienPPCTToanCuc[khoaChinhXac];

    let khoaPhu = `${khoiStr}_${monRutGon}_${tietStr}`;
    if (tuDienPPCTToanCuc[khoaPhu]) return tuDienPPCTToanCuc[khoaPhu];

    let khoaDuPhong = `${khoiStr}_${monKhongSoCuoi}_${tietStr}`;
    if (tuDienPPCTToanCuc[khoaDuPhong]) return tuDienPPCTToanCuc[khoaDuPhong];

    let keys = Object.keys(tuDienPPCTToanCuc);
    for (let i = 0; i < keys.length; i++) {
        let k = keys[i];
        let parts = k.split('_');
        if (parts.length === 3 && parts[0] === khoiStr && parts[2] === tietStr) {
            if (parts[1] === monGoc || parts[1] === monRutGon || parts[1] === monKhongSoCuoi) {
                return tuDienPPCTToanCuc[k];
            }
        }
    }
    return '';
}
window.timTenBaiChuanSDB = timTenBaiChuanSDB;

// [THUẬT TOÁN ĐỐI CHIẾU]: PHÁT HIỆN SỰ KHÁC NHAU GIỮA SỔ ĐẦU BÀI ĐÃ LƯU VÀ TKB
// =========================================================================
function kiemTraKhacBietTkbVaSoDauBai(tuanChon, lopChon) {
    if (!tuanChon || !lopChon || !mapTkbToanTapToanCuc) return [];
    let tuanSo = parseInt(String(tuanChon).replace(/\D/g, ''), 10);
    let lopChuan = String(lopChon).trim().toUpperCase();

    let tkbTuanNay = duLieuTKBGopDaMap.filter(d => 
        parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) === tuanSo && 
        String(d['Mã Lớp']).trim().toUpperCase() === lopChuan
    );

    let soTietDaLuu = tkbTuanNay.filter(d => d.DaLuu === true).length;
    // Nếu chưa từng lưu sổ tuần này (chưa có sổ đầu bài đã lưu để đối chiếu), trả về rỗng
    if (soTietDaLuu === 0) return [];

    let dsKhacBiet = [];
    const chuanHoaMon = (mon) => String(mon || '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
    const chuanHoaGv = (gv) => String(gv || '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
    const chuanHoaThu = (thuStr) => {
        if (!thuStr) return '';
        let raw = String(thuStr).trim().toLowerCase();
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    };

    let tapHopSlot = new Map();

    // 1. Quét từ SĐB hiện tại
    tkbTuanNay.forEach(d => {
        let thu = chuanHoaThu(d['Thứ']);
        let buoi = String(d['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
        let tiet = String(d['Tiết']).trim();
        let khoa = `${tuanSo}_${lopChuan}_${thu}_${buoi}_${tiet}`;
        tapHopSlot.set(khoa, { thu: thu, buoi: buoi === 'sáng' ? 'Sáng' : 'Chiều', dataBuoi: buoi, tiet: tiet });
    });

    // 2. Quét từ TKB tương ứng của đúng tuần đang chọn
    Object.keys(mapTkbToanTapToanCuc).forEach(khoa => {
        let itemTKB = mapTkbToanTapToanCuc[khoa];
        if (parseInt(String(itemTKB['Tuần']).replace(/\D/g, ''), 10) === tuanSo && 
            String(itemTKB['Mã Lớp']).trim().toUpperCase() === lopChuan) {
            let thu = chuanHoaThu(itemTKB['Thứ']);
            let buoi = String(itemTKB['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
            let tiet = String(itemTKB['Tiết']).trim();
            let k = `${tuanSo}_${lopChuan}_${thu}_${buoi}_${tiet}`;
            if (!tapHopSlot.has(k)) {
                tapHopSlot.set(k, { thu: thu, buoi: buoi === 'sáng' ? 'Sáng' : 'Chiều', dataBuoi: buoi, tiet: tiet });
            }
        }
    });

    const thuTuThu = { "Thứ 2": 2, "Thứ 3": 3, "Thứ 4": 4, "Thứ 5": 5, "Thứ 6": 6, "Thứ 7": 7, "Chủ nhật": 8 };
    const thuTuBuoi = { "sáng": 1, "chiều": 2 };

    let dsSortedSlot = Array.from(tapHopSlot.entries()).sort((a, b) => {
        let sA = a[1], sB = b[1];
        let tA = thuTuThu[sA.thu] || 99, tB = thuTuThu[sB.thu] || 99;
        if (tA !== tB) return tA - tB;
        let bA = thuTuBuoi[sA.dataBuoi] || 99, bB = thuTuBuoi[sB.dataBuoi] || 99;
        if (bA !== bB) return bA - bB;
        return (parseInt(sA.tiet) || 0) - (parseInt(sB.tiet) || 0);
    });

    // 3. Đối sánh CHÍNH XÁC TUYỆT ĐỐI tên môn thay thế giữa Thời khóa biểu và Sổ đầu bài
    dsSortedSlot.forEach(([khoa, slot]) => {
        let sdbItem = tkbTuanNay.find(d => 
            chuanHoaThu(d['Thứ']) === slot.thu && 
            (String(d['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều') === slot.dataBuoi && 
            String(d['Tiết']).trim() === String(slot.tiet)
        );

        let tkbItem = mapTkbToanTapToanCuc[khoa];

        // Chỉ lấy môn của Sổ đầu bài nếu tiết đó đã được lưu trong SĐB hoặc vừa đồng bộ
        let monSDB = '';
        let gvSDB = '';
        if (sdbItem && (sdbItem.DaLuu === true || sdbItem.DaDongBoTKB === true)) {
            monSDB = String(sdbItem['Môn Học'] || '').trim();
            gvSDB = String(sdbItem['Mã GV'] || '').trim();
        }

        let monTKB = String(tkbItem ? (tkbItem['Môn Học'] || '') : '').trim();
        let gvTKB = String(tkbItem ? (tkbItem['Mã GV'] || '') : '').trim();
        let ngayTKB = tkbItem ? (tkbItem['Ngày'] || '') : (sdbItem ? (sdbItem['Ngày'] || '') : '');

        if (chuanHoaMon(monSDB) !== chuanHoaMon(monTKB)) {
            let moTaNgan = '';
            let moTaChiTiet = '';
            if (monSDB && monTKB) {
                moTaNgan = `SĐB [${monSDB}] ➔ TKB [${monTKB}]`;
                moTaChiTiet = `${slot.thu} (${slot.buoi} - Tiết ${slot.tiet}): Sổ đầu bài [${monSDB}] ➔ Thời khóa biểu [${monTKB}]` + (gvTKB ? ` (GV: ${gvTKB})` : '');
            } else if (monSDB && !monTKB) {
                moTaNgan = `SĐB [${monSDB}] ➔ TKB [Trống]`;
                moTaChiTiet = `${slot.thu} (${slot.buoi} - Tiết ${slot.tiet}): Sổ đầu bài [${monSDB}] ➔ Thời khóa biểu [Trống / Nghỉ]`;
            } else if (!monSDB && monTKB) {
                moTaNgan = `SĐB [Trống] ➔ TKB [${monTKB}]`;
                moTaChiTiet = `${slot.thu} (${slot.buoi} - Tiết ${slot.tiet}): Sổ đầu bài [Trống] ➔ Thời khóa biểu [${monTKB}]` + (gvTKB ? ` (GV: ${gvTKB})` : '');
            }

            dsKhacBiet.push({
                khoa: khoa,
                thu: slot.thu,
                buoi: slot.buoi,
                dataBuoi: slot.dataBuoi,
                tiet: slot.tiet,
                monCu: monSDB,
                monMoi: monTKB,
                gvMoi: gvTKB,
                ngay: ngayTKB,
                loaiKhacBiet: 'MON',
                moTaNgan: moTaNgan,
                moTaChiTiet: moTaChiTiet
            });
    /*
        } else if (monTKB !== '' && gvTKB !== '' && gvSDB !== '' && chuanHoaGv(gvSDB) !== chuanHoaGv(gvTKB)) {
            dsKhacBiet.push({
                khoa: khoa,
                thu: slot.thu,
                buoi: slot.buoi,
                dataBuoi: slot.dataBuoi,
                tiet: slot.tiet,
                monCu: monSDB,
                monMoi: monTKB,
                gvMoi: gvTKB,
                ngay: ngayTKB,
                loaiKhacBiet: 'GV',
                moTaNgan: `Môn [${monTKB}]: GV [${gvSDB}] ➔ [${gvTKB}]`,
                moTaChiTiet: `${slot.thu} (${slot.buoi} - Tiết ${slot.tiet}): Môn [${monTKB}] đổi GV [${gvSDB}] ➔ [${gvTKB}]`
            });
        }
    */
// ĐOẠN MỚI THAY THẾ
        } else if (monTKB !== '' && gvTKB !== '') {
            let chuKySDB = sdbItem ? String(sdbItem['ChuKy_Thuc'] || '').trim() : '';
            let chuKyNorm = window.chuanHoaDinhDanhGiaoVien(chuKySDB);

            // Tách danh sách GV phân công trên TKB mới (hỗ trợ cả Mã GV và Họ tên đầy đủ từ DM_GIAOVIEN)
            let dsGvTkbRaw = gvTKB.split(/[,;&]/).map(g => g.trim()).filter(Boolean);
            let tapHopTenVaMaGvMoi = [];
            dsGvTkbRaw.forEach(ma => {
                let maNorm = window.chuanHoaDinhDanhGiaoVien(ma);
                let tenDayDu = window.layHoTenDayDuGiaoVienSDB(ma);
                let tenNorm = window.chuanHoaDinhDanhGiaoVien(tenDayDu);
                if (maNorm) tapHopTenVaMaGvMoi.push(maNorm);
                if (tenNorm && !tapHopTenVaMaGvMoi.includes(tenNorm)) tapHopTenVaMaGvMoi.push(tenNorm);
            });

            // Kiểm tra: (1) Khác Mã GV trong bộ nhớ, HOẶC (2) Tiết đó đã có người cũ ký tên nhưng tên người ký không khớp với GV mới trên TKB
            let khacMaGv = (gvSDB !== '' && chuanHoaGv(gvSDB) !== chuanHoaGv(gvTKB));
            let daKyBoiNguoiCu = (chuKyNorm !== '' && !tapHopTenVaMaGvMoi.some(g => g === chuKyNorm || (g.length > 2 && chuKyNorm.includes(g))));

            if (khacMaGv || daKyBoiNguoiCu) {
                let tenGvCuHienThi = chuKySDB || window.layHoTenDayDuGiaoVienSDB(gvSDB) || gvSDB;
                let tenGvMoiHienThi = dsGvTkbRaw.map(m => window.layHoTenDayDuGiaoVienSDB(m) || m).join(', ');
                dsKhacBiet.push({
                    khoa: khoa,
                    thu: slot.thu,
                    buoi: slot.buoi,
                    dataBuoi: slot.dataBuoi,
                    tiet: slot.tiet,
                    monCu: monSDB,
                    monMoi: monTKB,
                    gvMoi: gvTKB,
                    ngay: ngayTKB,
                    loaiKhacBiet: 'GV',
                    moTaNgan: `Môn [${monTKB}]: GV [${tenGvCuHienThi}] ➔ [${tenGvMoiHienThi}]`,
                    moTaChiTiet: `${slot.thu} (${slot.buoi} - Tiết ${slot.tiet}): Môn [${monTKB}] đổi GV [${tenGvCuHienThi}] ➔ [${tenGvMoiHienThi}]`
                });
            }
        }
            
    });

    return dsKhacBiet;
}
window.kiemTraKhacBietTkbVaSoDauBai = kiemTraKhacBietTkbVaSoDauBai;

// =========================================================================
// [HÀM ĐỒNG BỘ TKB VÀO SĐB]: CẬP NHẬT MÔN, PPCT, TÊN BÀI VÀ PHÂN CÔNG KÝ TÊN
// =========================================================================
function thucThiDongBoTkbVaoSoDauBai() {
    let daDangNhap = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') || (maGvDangNhapHeThong !== '');
    if (!daDangNhap) {
        return alert("⚠️ Vui lòng đăng nhập qua nút Đăng nhập để thực hiện thao tác đồng bộ và chỉnh sửa trên Sổ đầu bài!");
    }
    let tuanChon = document.getElementById('chonTuanSo')?.value;
    let lopChon = document.getElementById('chonLopSo')?.value;
    if (!tuanChon || !lopChon) return;
    
    if (window.kiemTraTuanDaKhoa(tuanChon)) {
        return alert(`⛔ Sổ đầu bài Tuần này đã bị khóa toàn trường. Không thể đồng bộ!`);
    }

    let dsKhacBiet = kiemTraKhacBietTkbVaSoDauBai(tuanChon, lopChon);
    if (!dsKhacBiet || dsKhacBiet.length === 0) {
        return alert("Thời khóa biểu và Sổ đầu bài hiện tại đã hoàn toàn trùng khớp!");
    }

    let chiTietXacNhan = dsKhacBiet.map(k => `- ${k.moTaChiTiet}`).join('\n');
    let hoiXacNhan = `🔄 XÁC NHẬN ĐỒNG BỘ THỜI KHÓA BIỂU VÀO SỔ ĐẦU BÀI:\n\n` +
        `Phát hiện ${dsKhacBiet.length} tiết học có sự thay đổi giữa Thời khóa biểu và Sổ đầu bài:\n\n` +
        chiTietXacNhan + `\n\n` +
        `Hệ thống sẽ:\n` +
        `1. Cập nhật chính xác Môn học thay thế và Giáo viên dạy theo Thời khóa biểu.\n` +
        `2. Tự động tính toán lại và đồng bộ liên hoàn Tiết PPCT chuẩn cho các môn có thay đổi.\n` +
        `3. Tự động gán Tên bài học chuẩn từ Phân phối chương trình tương ứng.\n` +
        `4. Cập nhật phân công để giáo viên phụ trách mới có quyền ký tên.\n\n` +
        `Đồng chí có chắc chắn muốn thực hiện đồng bộ?`;

    if (!confirm(hoiXacNhan)) return;

    let maxTuanChon = parseInt(tuanChon.replace(/\D/g, '')) || 0;
    let matchKhoiChon = lopChon.match(/\d+/);
    let khoiChon = matchKhoiChon ? matchKhoiChon[0] : '';
    let chuanHoaThu = (thuStr) => {
        if (!thuStr) return '';
        let raw = String(thuStr).trim().toLowerCase();
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    };

    // 1. Thu thập các môn bị ảnh hưởng trực tiếp từ sự thay đổi môn học
    let cacMonBiAnhHuong = new Set();
    dsKhacBiet.forEach(k => {
        if (k.monCu) cacMonBiAnhHuong.add(k.monCu.replace(/[0-9\(\)]/g, '').trim().toLowerCase().replace(/\s+/g, ' '));
        if (k.monMoi) cacMonBiAnhHuong.add(k.monMoi.replace(/[0-9\(\)]/g, '').trim().toLowerCase().replace(/\s+/g, ' '));
    });

    // 2. Tính cơ sở Tiết PPCT chuẩn của các môn theo đúng thứ tự tiết tích lũy từ Tuần 1 đến (maxTuanChon - 1)
    let boDemTietPPCT = window.tinhBoDemTietPPCTTheoThuTu(lopChon, maxTuanChon);
    const thuTuThu = { "Thứ 2": 2, "Thứ 3": 3, "Thứ 4": 4, "Thứ 5": 5, "Thứ 6": 6, "Thứ 7": 7, "Chủ nhật": 8 };
    const thuTuBuoi = { "sáng": 1, "chiều": 2 };

    // 3. Cập nhật môn và GV từ TKB vào duLieuTKBGopDaMap
    dsKhacBiet.forEach(k => {
        let khoaTra1 = `${maxTuanChon}_${lopChon.toUpperCase()}_${String(k.thu || '').trim().toLowerCase()}_${k.dataBuoi}_${String(k.tiet).trim()}`;
        let index = (window._mapKhoaTkbGopSDB && window._mapKhoaTkbGopSDB.has(khoaTra1))
            ? window._mapKhoaTkbGopSDB.get(khoaTra1)
            : duLieuTKBGopDaMap.findIndex(d => 
                parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) === maxTuanChon &&
                String(d['Mã Lớp']).trim().toUpperCase() === lopChon.toUpperCase() &&
                chuanHoaThu(d['Thứ']) === k.thu &&
                (String(d['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều') === k.dataBuoi &&
                String(d['Tiết']).trim() === String(k.tiet)
            );
/*
       if (index !== -1) {
            duLieuTKBGopDaMap[index]['Môn Học'] = k.monMoi;
            duLieuTKBGopDaMap[index]['Mã GV'] = k.gvMoi;
            duLieuTKBGopDaMap[index].TrangThaiThayDoi = true;
            duLieuTKBGopDaMap[index].DaDongBoTKB = true;
            // Xóa luôn chữ ký, nhận xét, xếp loại của tiết có thay đổi TKB (kể cả đổi môn hoặc đổi GV)
            duLieuTKBGopDaMap[index]['ChuKy_Thuc'] = '';
            duLieuTKBGopDaMap[index]['NhanXet_Thuc'] = '';
            duLieuTKBGopDaMap[index]['XepLoai_Thuc'] = '';
            if (k.monCu !== k.monMoi) {
                duLieuTKBGopDaMap[index]['TietPPCT_Thuc'] = '';
                duLieuTKBGopDaMap[index]['TenBai_Thuc'] = '';
            }
        }
    */
        if (index !== -1) {
            duLieuTKBGopDaMap[index]['Môn Học'] = k.monMoi;
            duLieuTKBGopDaMap[index]['Mã GV'] = k.gvMoi;
            duLieuTKBGopDaMap[index].TrangThaiThayDoi = true;
            duLieuTKBGopDaMap[index].DaDongBoTKB = true;
            // Xóa sạch chữ ký, nhận xét và xếp loại của người cũ (cả khi đổi môn lẫn khi đổi người dạy cùng môn)
            duLieuTKBGopDaMap[index]['ChuKy_Thuc'] = '';
            duLieuTKBGopDaMap[index]['NhanXet_Thuc'] = '';
            duLieuTKBGopDaMap[index]['XepLoai_Thuc'] = '';
            if (k.monCu !== k.monMoi) {
                duLieuTKBGopDaMap[index]['TietPPCT_Thuc'] = '';
                duLieuTKBGopDaMap[index]['TenBai_Thuc'] = '';
            }
        } else if (k.monMoi) {
            // Tiết mới thêm từ TKB
            duLieuTKBGopDaMap.push({
                'Tuần': String(maxTuanChon),
                'Mã Lớp': lopChon.toUpperCase(),
                'Thứ': k.thu,
                'Buổi': k.dataBuoi,
                'Tiết': String(k.tiet),
                'Môn Học': k.monMoi,
                'MonHoc_GocSDB': '',
                'Mã GV': k.gvMoi,
                'Ngày': k.ngay || '',
                'TietPPCT_Thuc': '',
                'TenBai_Thuc': '',
                'NhanXet_Thuc': '',
                'XepLoai_Thuc': '',
                'ChuKy_Thuc': '',
                'ChuyenCan_Thuc': '',
                'DaLuu': false,
                'TrangThaiThayDoi': true,
                'DaDongBoTKB': true
            });
        }
    });

    // 4. Sắp xếp các tiết của tuần này theo thứ tự thời gian chuẩn xác
    let tkbTuanNay = duLieuTKBGopDaMap.filter(d => 
        parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) === maxTuanChon && 
        String(d['Mã Lớp']).trim().toUpperCase() === lopChon.toUpperCase()
    ).sort((a, b) => {
        let thuA = thuTuThu[chuanHoaThu(a['Thứ'])] || 99, thuB = thuTuThu[chuanHoaThu(b['Thứ'])] || 99;
        if (thuA !== thuB) return thuA - thuB;
        let bA = thuTuBuoi[String(a['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều'] || 99;
        let bB = thuTuBuoi[String(b['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều'] || 99;
        if (bA !== bB) return bA - bB;
        return (parseInt(String(a['Tiết']).replace(/\D/g, ''), 10) || 0) - (parseInt(String(b['Tiết']).replace(/\D/g, ''), 10) || 0);
    });

    // 5. Đồng bộ liên hoàn Tiết PPCT và Tên bài chỉ cho những môn bị ảnh hưởng bởi sự thay đổi TKB
    let demTietMonTrongTuan = {};
    let soTietDongBoLienHoan = 0;

    tkbTuanNay.forEach(dong => {
        let mon = String(dong['Môn Học']).trim();
        if (mon !== '') {
            if (window.laTietKiemTraSDB(dong['TietPPCT_Thuc'])) return; // Tiết KT giữ nguyên, không chiếm số
            let monPPCT = mon.replace(/[0-9\(\)]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
            demTietMonTrongTuan[monPPCT] = (demTietMonTrongTuan[monPPCT] || 0) + 1;
            let tietPPCTChuan = (boDemTietPPCT[monPPCT] || 0) + demTietMonTrongTuan[monPPCT];

            let laMonBiAnhHuong = cacMonBiAnhHuong.has(monPPCT);
            let tietHienTai = dong['TietPPCT_Thuc'] ? parseInt(String(dong['TietPPCT_Thuc']).replace(/\D/g, ''), 10) : null;
            let canCapNhatPPCT = dong.DaDongBoTKB || !dong['TietPPCT_Thuc'] || (laMonBiAnhHuong && tietHienTai !== tietPPCTChuan);

            if (canCapNhatPPCT) {
                let tietCu = dong['TietPPCT_Thuc'];
                dong['TietPPCT_Thuc'] = tietPPCTChuan;
                let baiDay = timTenBaiChuanSDB(khoiChon, mon, tietPPCTChuan);
                dong['TenBai_Thuc'] = baiDay;
                dong.TrangThaiThayDoi = true;
                if (!dong.DaDongBoTKB && String(tietCu) !== String(tietPPCTChuan)) {
                    soTietDongBoLienHoan++;
                }
            } else if (!dong['TenBai_Thuc'] || dong['TenBai_Thuc'].trim() === '') {
                dong['TenBai_Thuc'] = timTenBaiChuanSDB(khoiChon, mon, tietHienTai || tietPPCTChuan);
                dong.TrangThaiThayDoi = true;
            }
        }
    });

    // 6. Cập nhật lại chỉ mục tra cứu nhanh và đánh dấu cờ chưa lưu toàn cục
    if (typeof window.xayDungChiMucNhanhSDB === 'function') {
        window.xayDungChiMucNhanhSDB();
    }
    coThayDoiChuaLuu_SDB = true;

    // 7. Kết xuất lại lưới giao diện
    thucThiKetXuatSoDauBaiLenLuoi();

// 8. Gắn icon cây bút và đánh dấu thay đổi trên tất cả các dòng vừa cập nhật
    let vungHienThi = document.getElementById('vungHienThiSoDauBai');
    if (vungHienThi) {
        let cacDongTR = vungHienThi.querySelectorAll('tbody tr');
        cacDongTR.forEach(tr => {
            let oTiet = tr.querySelector('td[data-loai="tietSDB"]');
            let tietText = oTiet ? oTiet.innerText.trim() : '';
            let buoiAttr = tr.getAttribute('data-buoi') || '';
            let buoiNorm = buoiAttr.toLowerCase() === 'sáng' ? 'sáng' : 'chiều';

            let tdThu = tr.querySelector('td[rowspan]');
            let thuText = '';
            if (tdThu) {
                thuText = chuanHoaThu(tdThu.innerText.split('\n')[0].trim());
            } else {
                let prev = tr.previousElementSibling;
                while (prev) {
                    let pThu = prev.querySelector('td[rowspan]');
                    if (pThu) { thuText = chuanHoaThu(pThu.innerText.split('\n')[0].trim()); break; }
                    prev = prev.previousElementSibling;
                }
            }

            let dongTrongRam = tkbTuanNay.find(d => 
                chuanHoaThu(d['Thứ']) === thuText && 
                (String(d['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều') === buoiNorm && 
                String(d['Tiết']).trim() === tietText
            );

            if (dongTrongRam && (dongTrongRam.TrangThaiThayDoi === true || dongTrongRam.DaDongBoTKB === true)) {
                danhDauDongThayDoi(tr);
            }
        });
    }

    let thongBaoChiTietLienHoan = soTietDongBoLienHoan > 0 ? `\n- Hệ thống đã tự động đồng bộ liên hoàn Tiết PPCT và Tên bài cho ${soTietDongBoLienHoan} tiết khác trong tuần để loại bỏ hoàn toàn trùng bài dạy.` : '';
    alert(`✅ Đã đồng bộ thành công ${dsKhacBiet.length} tiết học từ Thời khóa biểu vào Sổ đầu bài!\n\n` +
          `- Môn học, Giáo viên phân công, Tiết PPCT và Tên bài học đã được cập nhật chuẩn xác.${thongBaoChiTietLienHoan}\n` +
          `- Các dòng thay đổi đã được gắn icon cây bút màu cam.\n` +
          `- Đồng chí vui lòng kiểm tra lại trên lưới và bấm "Lưu Sổ đầu bài" để chốt dữ liệu vĩnh viễn lên máy chủ.`);
}
window.thucThiDongBoTkbVaoSoDauBai = thucThiDongBoTkbVaoSoDauBai;

function thucThiKetXuatSoDauBaiLenLuoi() {
    let theSelectTuan = document.getElementById('chonTuanSo');
    let theSelectLop = document.getElementById('chonLopSo');
    let tuanChon = theSelectTuan?.value;
    let inputNgay = document.getElementById('chonNgaySDB');
    let vungHienThi = document.getElementById('vungHienThiSoDauBai');

    // [CHỐT CHẶN ĐỒNG BỘ HỘP CHỌN LỚP TRƯỚC KHI VẼ LƯỚI]:
    // Đảm bảo bất kỳ hàm nào gọi thucThiKetXuatSoDauBaiLenLuoi() đều tự động lọc lại hộp chọn Lớp theo đúng tuần và tài khoản hiện tại
    let tuanSoLazyTT = parseInt(String(tuanChon || '').replace(/\D/g, ''), 10) || 0;
    let coTuanTrongRamTT = tuanSoLazyTT > 0 && duLieuTKBGopDaMap.some(d => d._tuanSo === tuanSoLazyTT);
    if (tuanSoLazyTT > 0 && !coTuanTrongRamTT && !(window.dsTuanDaNapSDB && window.dsTuanDaNapSDB.has(tuanSoLazyTT))) {
        if (typeof window.taiBoSungTuanCuSoDauBai === 'function') {
            window.taiBoSungTuanCuSoDauBai(tuanSoLazyTT);
            return;
        }
    }
    if (tuanChon && typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
        window.capNhatDanhSachLopTheoTuanSDB(tuanChon);
    }
    let lopChon = theSelectLop?.value;

    if (!tuanChon || !lopChon || !vungHienThi) {
        if (vungHienThi && tuanChon && !lopChon) {
            let soLopCoQuyen = theSelectLop ? Array.from(theSelectLop.options).filter(o => !o.disabled && o.value !== '').length : 0;
            if (soLopCoQuyen === 0) {
                vungHienThi.innerHTML = window.taoThongBaoKhongCoLopSDB(tuanChon);
            } else {
                vungHienThi.innerHTML = `<div class="p-4"><p class="text-center py-10 text-slate-500 font-bold">Vui lòng chọn Lớp học được phân công dạy ở Tuần ${String(tuanChon).replace(/\D/g, '')} để xem Sổ đầu bài.</p></div>`;
            }
        }
        return;
    }
    if (inputNgay) {
        inputNgay.readOnly = true;
        inputNgay.classList.add('bg-slate-100', 'cursor-not-allowed');
    }

    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let madinhdanhGV = maGvDangNhapHeThong || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
    let quyenQuanTri = coToanQuyenSDB || (theChotQuyen ? (theChotQuyen.getAttribute('data-quantri') === 'true' || theChotQuyen.getAttribute('data-quantri') === true) : false);

    let maxTuanChon = parseInt(tuanChon.replace(/\D/g, '')) || 0;
    
    let lopChonUpper = lopChon.toUpperCase();
    let boDemTietPPCT = window.tinhBoDemTietPPCTTheoThuTu(lopChonUpper, maxTuanChon); 
    let demTietTienDo = {}; 
    let tuanBatDauDemTD = 1;
    if (window.tienDoLuyKeTheoTuanSDB && window.tienDoLuyKeTheoTuanSDB[maxTuanChon] && window.tienDoLuyKeTheoTuanSDB[maxTuanChon][lopChonUpper]) {
        demTietTienDo = { ...window.tienDoLuyKeTheoTuanSDB[maxTuanChon][lopChonUpper] };
        tuanBatDauDemTD = maxTuanChon;
    } else if (window.daLocGanDaySDB && window.tuanCuaSoDaTaiSDB && window.tuanCuaSoDaTaiSDB.tu > 1 && maxTuanChon >= window.tuanCuaSoDaTaiSDB.tu) {
        if (window.tienDoLuyKeTruocCuaSoSDB && window.tienDoLuyKeTruocCuaSoSDB[lopChonUpper]) {
            demTietTienDo = { ...window.tienDoLuyKeTruocCuaSoSDB[lopChonUpper] };
        }
        tuanBatDauDemTD = window.tuanCuaSoDaTaiSDB.tu;
    }
    let dsTietCuaLop = (chiMucLopSDB && chiMucLopSDB[lopChonUpper]) ? chiMucLopSDB[lopChonUpper] : duLieuTKBGopDaMap;
    let daDemTienDoSlot = new Set();
    
    dsTietCuaLop.forEach(d => {
        let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần']).replace(/\D/g, '')) || 0);
        let maLop = d._lopUpper !== undefined ? d._lopUpper : String(d['Mã Lớp']).trim().toUpperCase();

        if (maLop === lopChonUpper && t >= tuanBatDauDemTD && t <= maxTuanChon) {
            let mon = String(d['Môn Học']).trim();
            if (mon !== '') {
                let tlKey = d._timelineKey !== undefined ? d._timelineKey : window.tinhTimelineKeySDB(d);
                let khoaSlot = `${t}_${maLop}_${tlKey}`;
                if (daDemTienDoSlot.has(khoaSlot)) return;
                let monGocChuan = mon.toLowerCase().replace(/\s+/g, ' ');

                if (t < maxTuanChon) {
                    if (d.DaLuu === true) {
                        daDemTienDoSlot.add(khoaSlot);
                        demTietTienDo[monGocChuan] = (demTietTienDo[monGocChuan] || 0) + 1;
                    }
                } else if (t === maxTuanChon) {
                    daDemTienDoSlot.add(khoaSlot);
                    demTietTienDo[monGocChuan] = (demTietTienDo[monGocChuan] || 0) + 1;
                }
            }
        }
    });

    let matchKhoiChon = lopChon.match(/\d+/);
    let khoiChon = matchKhoiChon ? matchKhoiChon[0] : '';
    
    // Ưu tiên lấy định mức chính xác của Lớp từ KHUNG_CHUONG_TRINH, nếu chưa có mới lấy theo Khối
    let dinhMucLopHoacKhoi = {};
    let nguonKCT = (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.KHUNG_CHUONG_TRINH)
        ? thongSoHocVu.KHUNG_CHUONG_TRINH
        : ((typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.KHUNG_CHUONG_TRINH) ? window.thongSoHocVu.KHUNG_CHUONG_TRINH : null);

    if (nguonKCT && nguonKCT[lopChon] && typeof nguonKCT[lopChon] === 'object') {
        Object.keys(nguonKCT[lopChon]).forEach(m => {
            let soT = parseInt(nguonKCT[lopChon][m], 10) || 0;
            let mNorm = String(m || '').trim().toLowerCase().replace(/\s+/g, ' ');
            if (mNorm && soT > 0) dinhMucLopHoacKhoi[mNorm] = soT;
        });
    } else {
        dinhMucLopHoacKhoi = { ...(dinhMucKhungCT[khoiChon] || {}) };
    }

    window._nguCanhLechPPCTSDB = { tuan: maxTuanChon, lop: lopChonUpper, demTiet: demTietTienDo, dinhMuc: dinhMucLopHoacKhoi };

    let canhBaoHtml = ''; 

    if (maxTuanChon > 0) {
        const laMonAI_SDB = (m) => {
            if (!m) return false;
            let s = String(m).normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
            return (s === 'ai' || s.startsWith('ai ') || s.endsWith(' ai') || s.includes('trí tuệ nhân tạo') || s.includes('tri tue nhan tao'));
        };
        const laMonTC_SDB = (m) => {
            if (!m) return false;
            let s = String(m).normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
            let sKd = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d");
            return (s.startsWith('tc ') || s.startsWith('tc_') || s.startsWith('tc-') || s.includes('tăng cường') || sKd.includes('tang cuong'));
        };

        let chuanLuyKeMap = {};
        let tatCaMonXet = Array.from(new Set([...Object.keys(dinhMucLopHoacKhoi), ...Object.keys(demTietTienDo)]));
        tatCaMonXet.forEach(mon => {
            chuanLuyKeMap[mon] = (dinhMucLopHoacKhoi[mon] || 0) * maxTuanChon;
        });

        // [BÙ TRỪ LŨY KẾ LINH HOẠT AI <-> TC TOÁN / TC TV]:
        let dsMonAI = tatCaMonXet.filter(m => laMonAI_SDB(m));
        let dsMonTC = tatCaMonXet.filter(m => laMonTC_SDB(m));
        const dinhMucAiNam = window.DINH_MUC_TIET_AI_NAM || 12;

        dsMonAI.forEach(monAI => {
            let thucTeAI = demTietTienDo[monAI] || 0;
            let chuanAI = chuanLuyKeMap[monAI] || 0;
            let lechAI = thucTeAI - chuanAI;

            // Trường hợp 1: Số tiết AI thực tế nhiều hơn chuẩn lũy kế (khi Khung CT để AI = 0) -> Bù vào số tiết giảm của TC Toán / TC TV
            if (lechAI > 0) {
                let canBu = lechAI;
                dsMonTC.forEach(monTC => {
                    if (canBu <= 0) return;
                    let hutTC = (chuanLuyKeMap[monTC] || 0) - (demTietTienDo[monTC] || 0);
                    if (hutTC > 0) {
                        let luongBu = Math.min(canBu, hutTC);
                        chuanLuyKeMap[monTC] -= luongBu;
                        chuanLuyKeMap[monAI] += luongBu;
                        canBu -= luongBu;
                    }
                });
            }
            // Trường hợp 2: Số tiết AI thực tế ít hơn chuẩn lũy kế (khi Khung CT để AI = 1 nhưng có những tuần không dạy AI mà dạy TC Toán / TC TV)
            else if (lechAI < 0) {
                let duKhungAI = Math.abs(lechAI);
                dsMonTC.forEach(monTC => {
                    if (duKhungAI <= 0) return;
                    let tangTC = (demTietTienDo[monTC] || 0) - (chuanLuyKeMap[monTC] || 0);
                    if (tangTC > 0) {
                        let luongBu = Math.min(duKhungAI, tangTC);
                        chuanLuyKeMap[monTC] += luongBu;
                        chuanLuyKeMap[monAI] -= luongBu;
                        duKhungAI -= luongBu;
                    }
                });
                // Phần định mức AI không dạy ở các tuần còn lại không tính là thiếu (vì AI chỉ dạy 12 tiết/năm không cố định tuần)
                if (chuanLuyKeMap[monAI] > thucTeAI) {
                    chuanLuyKeMap[monAI] = thucTeAI;
                }
            }
        });

        tatCaMonXet.forEach(mon => {
            let tietThucTe = demTietTienDo[mon] || 0;
            let tenMonIn = mon.toUpperCase() === 'AI' ? 'AI' : (mon.charAt(0).toUpperCase() + mon.slice(1));

            if (laMonAI_SDB(mon)) {
                delete chuanLuyKeMap[mon]; // Môn AI không so theo tuần
                // Đối với môn AI: Kiểm tra theo trần 12 tiết/năm học
                if (tietThucTe > dinhMucAiNam) {
                    canhBaoHtml += `<span class="bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded border border-red-200 shadow-xs flex items-center gap-1 text-xs whitespace-nowrap"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>${tenMonIn}: Vượt ${tietThucTe - dinhMucAiNam} tiết năm (${tietThucTe}/${dinhMucAiNam} tiết/năm)</span>`;
                }
            }
        });
        window._nguCanhLechPPCTSDB.chuanLuyKe = chuanLuyKeMap;
    }
    window._nguCanhLechPPCTSDB.canhBaoAIHtml = canhBaoHtml;

    const thuTuThuKetXuat = { "Thứ 2": 2, "Thứ 3": 3, "Thứ 4": 4, "Thứ 5": 5, "Thứ 6": 6, "Thứ 7": 7, "Chủ nhật": 8 };
    const thuTuBuoiKetXuat = { "sáng": 1, "chiều": 2 };
    const chuanHoaThuKetXuat = (thuStr) => {
        if (!thuStr) return '';
        let raw = String(thuStr).trim().toLowerCase();
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    };

    let tkbTuanNay = (typeof window.layDsTietTheoTuanLopSDB === 'function')
        ? window.layDsTietTheoTuanLopSDB(maxTuanChon, lopChonUpper)
        : duLieuTKBGopDaMap.filter(d => 
            parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) === maxTuanChon && 
            String(d['Mã Lớp']).trim().toUpperCase() === lopChonUpper
        );

    let soTietDaLuu = 0; let tongSoTietCoMon = 0;
    let dictTKB = {}; let mapNgayChinhXac = {}; 
    let coDayBuThu7 = false; let coDayBuChuNhat = false;
    let demTietMonTrongTuan = {};

    tkbTuanNay.forEach(dong => {
        let thuGoc = chuanHoaThuKetXuat(dong['Thứ']);
        if (thuGoc === 'Thứ 7') coDayBuThu7 = true;
        if (thuGoc === 'Chủ nhật') coDayBuChuNhat = true;
        if (dong['Ngày'] && dong['Ngày'] !== '' && dong['Ngày'] !== '...') mapNgayChinhXac[thuGoc] = dong['Ngày']; 
        let buoiKiemTra = String(dong['Buổi']).trim().toLowerCase() === 'sáng' ? 'Sang' : 'Chieu';
        
        let mon = String(dong['Môn Học']).trim();
        if (mon !== '') {
            tongSoTietCoMon++;
            let monPPCT = mon.replace(/[0-9\(\)]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');

            if (dong['DaLuu'] === true && !dong.DaDongBoTKB) {
                soTietDaLuu++;
            }

            let laTietKT = window.laTietKiemTraSDB(dong['TietPPCT_Thuc']);
            if (!laTietKT) demTietMonTrongTuan[monPPCT] = (demTietMonTrongTuan[monPPCT] || 0) + 1;
            let tietPPCTChuan = (boDemTietPPCT[monPPCT] || 0) + demTietMonTrongTuan[monPPCT];

            if (laTietKT) {
                dong['TietPPCT_Thuc'] = 'KT'; // Tiết kiểm tra: giữ "KT" và tên bài GV đã ghi, không chiếm số PPCT
            } else if (!dong['TietPPCT_Thuc'] || dong.DaDongBoTKB || dong['DaLuu'] !== true) {
                let tenBaiTheoSoCu = timTenBaiChuanSDB(khoiChon, mon, dong['TietPPCT_Thuc']); // Tên đang là tên PPCT của số cũ thì đổi theo số mới; tên GV tự gõ giữ nguyên
                dong['TietPPCT_Thuc'] = tietPPCTChuan;
                if (!dong['TenBai_Thuc'] || dong['TenBai_Thuc'].trim() === '' || dong.DaDongBoTKB || dong['TenBai_Thuc'] === tenBaiTheoSoCu) {
                    dong['TenBai_Thuc'] = timTenBaiChuanSDB(khoiChon, mon, tietPPCTChuan);
                }
            } else {
                if (!dong['TenBai_Thuc'] || dong['TenBai_Thuc'].trim() === '') {
                    dong['TenBai_Thuc'] = timTenBaiChuanSDB(khoiChon, mon, dong['TietPPCT_Thuc']);
                }
            }
        }
        
        dictTKB[`${thuGoc}_${buoiKiemTra}_${dong['Tiết']}`] = dong;
    });

    // =========================================================================
    // [KHỐI MỚI 1]: KIỂM TRA TRẠNG THÁI KHÓA TUẦN & CẬP NHẬT BANNER / NÚT BẤM
    // =========================================================================
    let soBiKhoa = window.kiemTraTuanDaKhoa(tuanChon);
    let thongTinKhoa = duLieuKhoaSoToanCuc[maxTuanChon] || {};

    let btnKhoa = document.getElementById('btnKhoaSoDauBai');
    if (btnKhoa) {
        if (soBiKhoa) {
            btnKhoa.className = "bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 py-2 text-xs shadow transition duration-200 rounded flex items-center gap-1.5";
            btnKhoa.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z"></path></svg><span>Mở khóa Tuần ${maxTuanChon}</span>`;
        } else {
            btnKhoa.className = "bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2 text-xs shadow transition duration-200 rounded flex items-center gap-1.5";
            btnKhoa.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg><span>Khóa Sổ Tuần ${maxTuanChon}</span>`;
        }
    }

    let theTrangThaiHtml = '';
    if (soBiKhoa) {
        let namHocHienThi = thongTinKhoa.namHoc ? ` (NĂM HỌC ${thongTinKhoa.namHoc})` : '';
        theTrangThaiHtml = `
            <div class="sdb-banner-trang-thai mb-1.5 px-2.5 py-1.5 bg-red-50 border-2 border-red-500 shadow-sm flex items-center justify-between rounded animate-pulse-once">
                <div class="flex items-center gap-2">
                    <div class="bg-red-600 text-white rounded-full p-1.5 shadow flex-none">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path></svg>
                    </div>
                    <div>
                        <span class="text-sm font-black text-red-900 tracking-wide uppercase block">SỔ ĐẦU BÀI TUẦN ${maxTuanChon}${namHocHienThi} TOÀN TRƯỜNG ĐÃ ĐƯỢC KHÓA (CHẾ ĐỘ CHỈ XEM)</span>
                        <span class="text-xs text-red-700 font-semibold">Người khóa: <b>${thongTinKhoa.nguoiThucHien || 'Ban Giám Hiệu'}</b> lúc ${thongTinKhoa.thoiGian || 'Gần đây'}. Toàn bộ các lớp đã được niêm phong, không thể chỉnh sửa.</span>
                    </div>
                </div>
                <span class="text-xs font-extrabold bg-red-200 text-red-900 border border-red-400 px-2.5 py-0.5 rounded-full uppercase tracking-wider whitespace-nowrap">Chỉ Xem</span>
            </div>`;
    } else if (tongSoTietCoMon > 0) {
        // [NÂNG CẤP ĐỐI CHIẾU SỰ KHÁC NHAU GIỮA SỔ ĐẦU BÀI ĐÃ LƯU VÀ THỜI KHÓA BIỂU]
        let dsKhacBiet = kiemTraKhacBietTkbVaSoDauBai(tuanChon, lopChon);

        if (soTietDaLuu > 0 && dsKhacBiet && dsKhacBiet.length > 0) {
            let chiTietTooltip = dsKhacBiet.map(k => k.moTaChiTiet).join('\n');
            let dsPillHtml = dsKhacBiet.map(k => `
                <span class="inline-flex items-center gap-1 bg-white text-amber-900 border border-amber-300 px-2 py-0.5 rounded shadow-xs text-xs font-semibold" title="${k.moTaChiTiet}">
                    <span class="font-bold text-blue-900">${k.thu} (${k.buoi} - T${k.tiet}):</span>
                    <span>${k.moTaNgan}</span>
                </span>
            `).join('');

            theTrangThaiHtml = `
                <div class="sdb-banner-trang-thai mb-1.5 px-2.5 py-1.5 bg-amber-50 border-2 border-amber-500 shadow-md rounded flex flex-col gap-1.5 animate-pulse-once">
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5">
                            <div class="bg-amber-500 text-white rounded-full p-1.5 shadow flex-none animate-bounce-once">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                            </div>
                            <div>
                                <span class="text-sm font-black text-amber-900 tracking-wide uppercase block">PHÁT HIỆN ${dsKhacBiet.length} TIẾT THỜI KHÓA BIỂU CÓ THAY ĐỔI SO VỚI SỔ ĐẦU BÀI ĐÃ LƯU</span>
                                <span class="text-xs text-amber-800 font-semibold">Cần đồng bộ để giáo viên được phân công đúng môn và có quyền ký tên, đồng thời cập nhật tiết PPCT và tên bài.</span>
                            </div>
                        </div>
                        <button id="btnDongBoTkbVaoSdb" onclick="thucThiDongBoTkbVaoSoDauBai()" 
                                class="bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2 text-xs shadow-md transition-all rounded-lg flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto cursor-pointer border border-amber-700 hover:scale-102"
                                title="${chiTietTooltip}">
                            <svg class="w-4 h-4 animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                            <span>Đồng bộ Thời khoá biểu (${dsKhacBiet.length} tiết thay đổi)</span>
                        </button>
                    </div>
                    <div class="pt-1.5 border-t border-amber-200 flex flex-wrap items-center gap-1.5">
                        <span class="font-bold text-amber-900 text-xs flex-none">Chi tiết ${dsKhacBiet.length} tiết thay đổi:</span>
                        <div class="flex flex-wrap gap-1.5">${dsPillHtml}</div>
                    </div>
                </div>`;
        } else if (coThayDoiChuaLuu_SDB) {
            theTrangThaiHtml = `<div class="sdb-banner-trang-thai mb-1.5 px-2.5 py-1 bg-amber-50 border border-amber-300 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 rounded animate-pulse-once"><div class="flex items-center gap-2"><div class="bg-amber-500 rounded-full p-1"><svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg></div><span class="text-sm font-extrabold text-amber-800 tracking-wide uppercase">ĐÃ ĐỒNG BỘ THỜI KHÓA BIỂU (CÓ THAY ĐỔI CHƯA LƯU)</span></div><span class="text-xs font-bold text-amber-800 bg-amber-200 px-3 py-1 rounded-full border border-amber-400">⚠️ Vui lòng kiểm tra lại và bấm "Lưu Sổ đầu bài" để cập nhật vĩnh viễn lên máy chủ!</span></div>`;
        } else if (soTietDaLuu > 0) {
            theTrangThaiHtml = `<div class="sdb-banner-trang-thai mb-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 shadow-sm flex items-center justify-between rounded"><div class="flex items-center gap-2"><div class="bg-emerald-500 rounded-full p-1"><svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg></div><span class="text-sm font-extrabold text-emerald-800 tracking-wide uppercase">CÓ DỮ LIỆU ĐÃ ĐƯỢC CHỐT SỔ (ĐÃ TRÙNG KHỚP THỜI KHÓA BIỂU)</span></div></div>`;
        } else {
            theTrangThaiHtml = `<div class="sdb-banner-trang-thai mb-1.5 px-2.5 py-1 bg-amber-50 border border-amber-300 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 rounded animate-pulse-once"><div class="flex items-center gap-2"><div class="bg-amber-500 rounded-full p-1"><svg class="w-3 h-3 text-white animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg></div><span class="text-sm font-extrabold text-amber-800 tracking-wide uppercase">DỮ LIỆU MỚI TỊNH TIẾN (CHƯA LƯU)</span></div><span class="text-xs font-bold text-amber-800 bg-amber-200 px-3 py-1 rounded-full border border-amber-400">⚠️ Yêu cầu: Bấm "Đồng bộ Tên bài", Nhập Đánh giá, Ký tên và bấm "Lưu Sổ đầu bài" để lưu!</span></div>`;
        }
    }

    let tapHopMonDay = new Set();
    let maGvDangNhapLC = window.chuanHoaDinhDanhGiaoVien(madinhdanhGV);
    
    tkbTuanNay.forEach(dong => {
        let gvTkb = window.chuanHoaDinhDanhGiaoVien(dong['Mã GV']);
        let monHoc = String(dong['Môn Học']).trim();
        if (monHoc !== '') {
            let tapHopGvTkb = gvTkb.split(/[,;&]/).map(g => g.trim());
            if (quyenQuanTri || tapHopGvTkb.includes(maGvDangNhapLC)) {
                tapHopMonDay.add(monHoc);
            }
        }
    });

    let chuoiMonDay = tapHopMonDay.size > 0 ? Array.from(tapHopMonDay).join(', ') : '<span class="text-red-500 font-normal">Không có tiết dạy tại lớp này</span>';
    let laAdminHoacBghSDB = !!(
        quyenQuanTri ||
        quyenKhoaSdbServer ||
        (theChotQuyen && theChotQuyen.getAttribute('data-quyenkhoasdb') === 'true') ||
        (typeof window.coQuyenDuyetGiaoAn === 'function' && window.coQuyenDuyetGiaoAn())
    );
    if (maxTuanChon > 0 && window.daTaiDuLieuGiaoAn && window._daLocGiaoAnGanDay && !window.dangTaiDuLieuGiaoAn && window._dsTuanGiaoAnDaNapGA && !window._dsTuanGiaoAnDaNapGA.has(maxTuanChon) && typeof window.taiDanhSachGiaoAnTuMayChu === 'function') {
        window.taiDanhSachGiaoAnTuMayChu(false, maxTuanChon, false);
    }
    let htmlNutGiaoAnCaNhan = '';
    if (madinhdanhGV && !String(madinhdanhGV).includes('@') && typeof window.timGiaoAnTheoGvVaTuan === 'function') {
        let gaCuaToi = window.timGiaoAnTheoGvVaTuan(madinhdanhGV, maxTuanChon);
        if (gaCuaToi) {
            let uiGa = window.layThongTinHienThiTrangThaiGA(gaCuaToi.trangThaiChung);
            let monCanSuaStr = (gaCuaToi.trangThaiChung === 'CAN_SUA' && typeof window.layChuoiMonCanSuaGA === 'function')
                ? window.layChuoiMonCanSuaGA(gaCuaToi, madinhdanhGV, maxTuanChon) : '';
            let nhanHienThiGA = monCanSuaStr
                ? `Giáo án Tuần ${maxTuanChon}: ${uiGa.nhan} — ${monCanSuaStr}`
                : `Giáo án Tuần ${maxTuanChon}: ${uiGa.nhan}`;
            if (gaCuaToi.fileId && typeof window.taiTruocNoiDungGiaoAnGA === 'function') {
                setTimeout(() => window.taiTruocNoiDungGiaoAnGA(gaCuaToi.fileId), 300);
            }
            htmlNutGiaoAnCaNhan = `<button type="button" onclick="moModalXemGiaoAnSDB('${String(gaCuaToi.id).replace(/'/g, "\\'")}', '')" class="hide-on-print px-2.5 py-0.5 rounded border text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer shadow-xs ${uiGa.mauBadge}"><span class="w-2 h-2 rounded-full ${uiGa.mauCham}"></span><span>${nhanHienThiGA}</span></button>`;
        } else if (tapHopMonDay.size > 0) {
            htmlNutGiaoAnCaNhan = `<button type="button" onclick="kichHoatTaiGiaoAn1Cham(${maxTuanChon}, '${String(madinhdanhGV).replace(/'/g, "\\'")}', '')" class="hide-on-print px-2.5 py-0.5 rounded bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-xs">+ Tải giáo án Tuần ${maxTuanChon}</button>`;
        }
    }
    let htmlNutGiaoAnLop = '';
    if (laAdminHoacBghSDB && typeof window.timGiaoAnTheoGvVaTuan === 'function') {
        let tapGaCuaLop = new Map();
        tkbTuanNay.forEach(d => {
            if (!String(d['Môn Học'] || '').trim()) return;
            let gvNguon = String(d['Mã GV'] || d['ChuKy_Thuc'] || '').trim();
            if (!gvNguon) return;
            gvNguon.split(/[,;&]/).map(g => g.trim()).filter(Boolean).forEach(gvItem => {
                let gaItem = window.timGiaoAnTheoGvVaTuan(gvItem, maxTuanChon);
                if (gaItem && !tapGaCuaLop.has(gaItem.id)) {
                    tapGaCuaLop.set(gaItem.id, gaItem);
                }
            });
        });
        if (tapGaCuaLop.size > 0) {
            let dsBtnGa = Array.from(tapGaCuaLop.values()).map(gaItem => {
                let uiGa = window.layThongTinHienThiTrangThaiGA(gaItem.trangThaiChung);
                let tenNgan = gaItem.tenGV || gaItem.maGV;
                let gaIdSafe = String(gaItem.id || '').replace(/'/g, "\\'");
                let fidSafe = String(gaItem.fileId || '').replace(/'/g, "\\'");
                return `<button type="button" onmouseenter="if(typeof taiTruocNoiDungGiaoAnGA==='function') taiTruocNoiDungGiaoAnGA('${fidSafe}')" onclick="moModalXemGiaoAnSDB('${gaIdSafe}', '', false)" class="hide-on-print px-2 py-0.5 rounded border text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-xs ${uiGa.mauBadge}" title="Bấm để xem giáo án của ${tenNgan}"><span class="w-2 h-2 rounded-full ${uiGa.mauCham}"></span><span>${tenNgan}: ${uiGa.nhan}</span></button>`;
            }).join('');
            htmlNutGiaoAnLop = `<div class="hide-on-print flex flex-wrap items-center gap-1.5"><span class="text-xs font-bold text-blue-800">Giáo án lớp ${lopChon}:</span>${dsBtnGa}</div>`;
        }
    }
    let htmlBadgeKySoSDB = (typeof window.taoHtmlBadgeKySoSDB === 'function') ? window.taoHtmlBadgeKySoSDB(maxTuanChon, lopChon) : '';
    let htmlNutGiaoAnTuan = [htmlNutGiaoAnCaNhan, htmlNutGiaoAnLop, htmlBadgeKySoSDB].filter(Boolean).join('');
    let theHienThiQuyen = `<div class="mb-1.5 px-2.5 py-1.5 bg-blue-50 border border-blue-300 shadow-sm text-xs rounded flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 animate-pulse-once"><div class="flex flex-wrap items-center gap-1.5"><span class="font-bold text-blue-800">Giáo viên:</span> <span class="text-blue-700 font-extrabold">${madinhdanhGV || 'Chưa nhận diện'}</span><!--NUT_TIET_CUA_TOI-->${htmlNutGiaoAnTuan}</div><div class="text-left sm:text-right sm:max-w-[60%]"><span class="font-bold text-blue-800">Được phân công dạy:</span> <span class="text-blue-700 font-semibold italic">${chuoiMonDay}</span></div></div>`;

    let danhSachThu = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6"];
    if (coDayBuThu7) danhSachThu.push("Thứ 7");
    if (coDayBuChuNhat) danhSachThu.push("Chủ nhật");

    let mienNgayHienTai = '';
    if (mapNgayChinhXac['Thứ 2']) {
        let p = mapNgayChinhXac['Thứ 2'].split('/');
        if (p.length === 3) mienNgayHienTai = `${p[2]}-${p[1]}-${p[0]}`; 
    } else {
        let keys = Object.keys(mapNgayChinhXac);
        if (keys.length > 0) {
            let thuBatKy = keys[0];
            let p = mapNgayChinhXac[thuBatKy].split('/');
            if (p.length === 3) {
                let d = new Date(parseInt(p[2], 10), parseInt(p[1], 10) - 1, parseInt(p[0], 10));
                let mapThuToDay = {"Thứ 2": 1, "Thứ 3": 2, "Thứ 4": 3, "Thứ 5": 4, "Thứ 6": 5, "Thứ 7": 6, "Chủ nhật": 0};
                let khoangCach = mapThuToDay[thuBatKy] - 1; 
                d.setDate(d.getDate() - khoangCach);
                mienNgayHienTai = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}-${d.getDate().toString().padStart(2, '0')}`;
            }
        }
    }

    if (inputNgay && mienNgayHienTai) {
        inputNgay.value = mienNgayHienTai;
    }

    let ngayDauTieuDe = mienNgayHienTai ? tinhNgayTuInputDate(mienNgayHienTai, "Thứ 2") : '...';
    let ngayCuoiTieuDe = mienNgayHienTai ? tinhNgayTuInputDate(mienNgayHienTai, danhSachThu[danhSachThu.length - 1]) : '...';

    let htmlBang = `
        <div class="mb-4 bang-so-dau-bai-container overflow-x-auto">
            <div class="flex justify-between items-center mb-1">
                <span class="font-bold text-slate-800 uppercase text-base header-lop">LỚP: ${lopChon}</span>
                <span class="text-center italic text-sm text-slate-600 flex-1 header-ngay">(Từ ngày ${ngayDauTieuDe} đến ngày ${ngayCuoiTieuDe})</span>
                <span class="font-bold text-slate-800 uppercase text-base header-tuan">TUẦN ${tuanChon.replace(/\D/g,'')}</span>
            </div>
            <table class="w-full min-w-[950px] border-collapse border border-gray-500 text-sm">
                <thead class="bg-slate-100 text-center font-bold">
                <tr>
                        <th class="border border-gray-500 px-1.5 py-1.5 w-20">THỨ</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 w-10">TIẾT</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 min-w-[96px] w-24">C.CẦN</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 min-w-[140px] w-40">MÔN</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 w-12">TIẾT PPCT</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 min-w-[240px] w-1/2">TÊN BÀI DẠY</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 min-w-[240px] w-1/2">NHẬN XÉT CỦA GV</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 min-w-[85px] w-20">XẾP LOẠI</th>
                        <th class="border border-gray-500 px-1.5 py-1.5 min-w-[200px]">GIÁO VIÊN DẠY</th>
                    </tr>
                </thead>
                <tbody>
    `;

    let demTietCuaToiSDB = 0; // Số tiết của GV đang đăng nhập trong tuần (nút "Tiết của tôi")
    danhSachThu.forEach(thu => {
        let ngayCuaThu = mienNgayHienTai ? tinhNgayTuInputDate(mienNgayHienTai, thu) : '';
        let hienThiThu = ngayCuaThu ? `<span style="display: block;">${thu}</span><span style="display: block; font-size: 11pt; font-weight: normal;">${ngayCuaThu}</span>` : `<span style="display: block;">${thu}</span>`;
        let danhSachBuoi = [{ id: 'Sang', dataBuoi: 'Sáng', dsTiet: [1, 2, 3, 4, 5] }, { id: 'Chieu', dataBuoi: 'Chiều', dsTiet: [1, 2, 3, 4] }];
        let tongDongTrongNgay = 9; let daInCotThu = false;

        danhSachBuoi.forEach(buoiObj => {
            buoiObj.dsTiet.forEach(tiet => {
                let dongDuLieu = dictTKB[`${thu}_${buoiObj.id}_${tiet}`]; 
                let monHoc = dongDuLieu ? dongDuLieu['Môn Học'] : '';
                let tietPPCT = dongDuLieu ? dongDuLieu['TietPPCT_Thuc'] : '';
                let isDaLuu = dongDuLieu ? dongDuLieu['DaLuu'] : false;
                let tenBai = dongDuLieu ? dongDuLieu['TenBai_Thuc'] : '';
                let nhanXet = dongDuLieu ? dongDuLieu['NhanXet_Thuc'] : '';
                let xepLoai = dongDuLieu ? dongDuLieu['XepLoai_Thuc'] : '';
                let chuKy = dongDuLieu ? dongDuLieu['ChuKy_Thuc'] : '';
                let chuyenCan = dongDuLieu ? (dongDuLieu['ChuyenCan_Thuc'] || '') : '';
                let chiTietCC = dongDuLieu ? (dongDuLieu['ChiTietChuyenCan'] || null) : null;
                if (!chiTietCC && window.duLieuDiemDanhSDB) {
                    let buoiNormCC = String(buoiObj.dataBuoi || '').trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
                    chiTietCC = window.duLieuDiemDanhSDB[`${maxTuanChon}_${lopChonUpper}_${thu}_${buoiNormCC}_${tiet}`] || null;
                }
                
                // =========================================================================
                // [KHỐI MỚI 2]: KHÓA CỨNG Ô NẾU TUẦN ĐÃ KHÓA
                // =========================================================================
                let isLocked = soBiKhoa; 

                let gvTkb = dongDuLieu ? window.chuanHoaDinhDanhGiaoVien(dongDuLieu['Mã GV']) : '';
                let quyenNhapThuCong = false;
                
                if (quyenQuanTri) {
                    quyenNhapThuCong = true;
                } else if (monHoc !== '' && maGvDangNhapLC !== '') {
                    let tapHopGvTkb = gvTkb.split(/[,;&]/).map(g => g.trim());
                    if (tapHopGvTkb.includes(maGvDangNhapLC)) {
                        quyenNhapThuCong = true;
                    }
                }
                
                let thuocVeGvHienTai = quyenNhapThuCong && !quyenQuanTri;
                if (thuocVeGvHienTai) demTietCuaToiSDB++;
                let cssTenBai = ""; let theTenBai = "";
                let theNhanXet = ""; let theXepLoai = ""; let theChuKy = ""; let theChuyenCan = ""; 
                let theTietPPCT = ""; 
                
                if (monHoc && monHoc !== "") {
                    let monPPCT = monHoc.replace(/[0-9\(\)]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');

                    let tomTatCC = (typeof window.taoHtmlVaTextChuyenCanSDB === 'function')
                        ? window.taoHtmlVaTextChuyenCanSDB(chiTietCC, chuyenCan, !isLocked && quyenNhapThuCong)
                        : { html: `<span class="font-bold text-slate-800 block text-center">${chuyenCan}</span>`, text: chuyenCan, tooltip: '' };

                    if (isLocked) {
                        cssTenBai = "text-emerald-700 font-bold";
                        theTenBai = `<span class="font-semibold text-slate-800">${tenBai}</span>`;
                        theChuyenCan = tomTatCC.html;
                        theNhanXet = `<span class="font-normal text-slate-800 block">${nhanXet}</span>`;
                        theXepLoai = `<span class="font-bold text-slate-800 block text-center">${xepLoai}</span>`;
                        theChuKy = `<span class="font-bold text-slate-800 uppercase block text-center">${chuKy}</span>`;
                        theTietPPCT = `<span class="font-extrabold text-blue-700 block text-center">${tietPPCT}</span>`; 
                    } else {
                        let trangThaiKhoa = !quyenNhapThuCong ? "disabled" : "";
                        let cssNenKhoa = !quyenNhapThuCong ? "bg-transparent cursor-not-allowed opacity-70" : "bg-transparent";
                        let placeholderText = !quyenNhapThuCong ? "Không có quyền" : "Nhập...";

                        theTenBai = `<textarea rows="1" oninput="this.style.height='auto'; this.style.height=(this.scrollHeight)+'px';" ${trangThaiKhoa} class="w-full text-left outline-none ${cssNenKhoa} font-semibold text-slate-800 placeholder-slate-400 px-1 resize-none overflow-hidden align-middle" placeholder="${placeholderText}">${tenBai}</textarea>`;
                        theChuyenCan = tomTatCC.html;
                        theNhanXet = `<textarea rows="1" oninput="this.style.height='auto'; this.style.height=(this.scrollHeight)+'px';" ${trangThaiKhoa} class="w-full text-left outline-none ${cssNenKhoa} font-normal text-slate-800 placeholder-slate-400 px-1 resize-none overflow-hidden align-middle" placeholder="Nhận xét...">${nhanXet}</textarea>`;
                        
                        let monHocAnToan = monHoc.replace(/'/g, "\\'"); 
                        let onfocusLogic = `moKhungTruotPPCT(event, this, '${khoiChon}', '${monHocAnToan}', this.value || ${parseInt(tietPPCT) || (boDemTietPPCT[monPPCT] || 1)})`;
                        
                        let laKTO = window.laTietKiemTraSDB(tietPPCT);
                        theTietPPCT = `<input type="text" onclick="this.select(); ${onfocusLogic}" ${window.thuocTinhNhapTietPPCTSDB(khoiChon, monHocAnToan)} ${trangThaiKhoa} 
                                        class="w-full text-center outline-none ${cssNenKhoa} font-extrabold ${laKTO ? 'text-amber-700' : 'text-blue-700'} placeholder-blue-300 transition-all cursor-pointer hover:bg-blue-50" 
                                        title="${laKTO ? 'Tiết kiểm tra: không tính số tiết PPCT. Bấm để bỏ hoặc đổi.' : 'Gõ số tiết PPCT rồi Enter, hoặc bấm chọn trong danh sách (có mục tiết kiểm tra KT)'}"
                                        placeholder="..." value="${tietPPCT}">`;
                                              
                        let optTot = (xepLoai === 'Tốt') ? 'selected' : '';
                        let optKha = (xepLoai === 'Khá') ? 'selected' : '';
                        let optTB = (xepLoai === 'TB') ? 'selected' : '';
                        let optYeu = (xepLoai === 'Yếu') ? 'selected' : '';
                        
                        theXepLoai = `<select ${trangThaiKhoa} class="w-full text-center outline-none ${cssNenKhoa} font-bold text-slate-800 cursor-pointer appearance-none"><option value="" ${!xepLoai ? 'selected' : ''}>-Chọn-</option><option value="Tốt" ${optTot}>Tốt</option><option value="Khá" ${optKha}>Khá</option><option value="TB" ${optTB}>TB</option><option value="Yếu" ${optYeu}>Yếu</option></select>`;
                        
                        let onfocusChuKy = `moKhungTruotChuKy(event, this)`;
                        theChuKy = `<div class="relative flex items-center justify-center w-full h-full">
                                        <input type="text" autocomplete="off" ${trangThaiKhoa} data-thuocve="${thuocVeGvHienTai}" 
                                            class="w-full text-center outline-none transition-colors duration-300 rounded ${cssNenKhoa} font-semibold text-blue-700 placeholder-blue-300 cursor-pointer hover:bg-blue-50 focus:bg-blue-50 pr-5" 
                                            placeholder="${!quyenNhapThuCong ? 'Không có quyền' : 'Ghi rõ họ tên...'}" value="${chuKy}" 
                                            onclick="${onfocusChuKy}" 
                                            oninput="locDanhSachChuKy(this)">
                                        ${!quyenNhapThuCong ? '' : `<svg class="w-4 h-4 absolute right-1 text-blue-400 pointer-events-none opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>`}
                                    </div>`;
                    }
                }

                let isCuoiBuoi = (tiet === buoiObj.dsTiet[buoiObj.dsTiet.length - 1]);
                let kieuVienNgang = isCuoiBuoi ? "solid" : "dashed";
                let doDayVienNgang = isCuoiBuoi ? "2px" : "1px";
                let styleVien = `border-left: 1px solid #6b7280 !important; border-right: 1px solid #6b7280 !important; border-bottom: ${doDayVienNgang} ${kieuVienNgang} #6b7280 !important; border-top: none !important;`;
                
                let isThayDoiRow = dongDuLieu ? (dongDuLieu.TrangThaiThayDoi === true || dongDuLieu.DaDongBoTKB === true) : false;
                let strThayDoi = isThayDoiRow ? "true" : "false";
                let iconSuaChua = isThayDoiRow ? `<svg class="icon-sua-chua w-4 h-4 inline-block ml-1 text-amber-600 animate-pulse pointer-events-none drop-shadow-md" fill="none" stroke="currentColor" viewBox="0 0 24 24" title="Dòng dữ liệu này đang được chỉnh sửa hoặc vừa đồng bộ TKB"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"></path></svg>` : '';

                htmlBang += `<tr class="hover:bg-slate-50 transition-colors duration-150 group" data-buoi="${buoiObj.dataBuoi}" data-daluu="${isDaLuu}" data-thaydoi="${strThayDoi}"${thuocVeGvHienTai ? ' data-cuatoi="true"' : ''}>`;
                
                if (!daInCotThu) {
                    htmlBang += `<td class="text-center font-bold uppercase leading-tight bg-white group-hover:bg-slate-50" style="border: 1px solid #6b7280 !important; border-bottom: 2px solid #6b7280 !important;" rowspan="${tongDongTrongNgay}">${hienThiThu}</td>`;
                    daInCotThu = true;
                }

                let maGvCuaTiet = dongDuLieu ? (dongDuLieu['Mã GV'] || dongDuLieu['ChuKy_Thuc'] || '') : '';
                let htmlNutGiaoAnO = (monHoc && typeof window.taoHtmlNutGiaoAnChoO === 'function')
                    ? window.taoHtmlNutGiaoAnChoO(maxTuanChon, monHoc, maGvCuaTiet, quyenNhapThuCong && !quyenQuanTri && !soBiKhoa)
                    : '';
                let khoiNutGA = htmlNutGiaoAnO ? `<div class="hide-on-print leading-none">${htmlNutGiaoAnO}</div>` : '';
                let monSafeAttr = String(monHoc || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                let gvSafeAttr = String(maGvCuaTiet || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                let lopSafeAttr = String(lopChon || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                let coGaTuanNay = !!(monHoc && typeof window.timGiaoAnTheoGvVaTuan === 'function' && maGvCuaTiet && window.timGiaoAnTheoGvVaTuan(String(maGvCuaTiet).split(/[,;&]/)[0].trim(), maxTuanChon));
                let attrClickMon = monHoc ? `onclick="if(typeof window.moGiaoAnTuOMonHocSDB==='function') window.moGiaoAnTuOMonHocSDB(this, ${maxTuanChon}, '${monSafeAttr}', '${gvSafeAttr}', '${lopSafeAttr}')"` : '';
                let cssClickMon = coGaTuanNay ? 'cursor-pointer hover:bg-blue-50/70 transition-colors' : '';
                let titleClickMon = coGaTuanNay ? `title="Bấm vào ô môn học để mở giáo án và tự động cuộn tới bài dạy"` : '';

                htmlBang += `
                    <td class="text-center p-1 bg-white group-hover:bg-slate-50" style="${styleVien}" title="Buổi ${buoiObj.dataBuoi}" data-loai="tietSDB">${tiet}</td>
                    <td class="text-center p-1 bg-white group-hover:bg-slate-50 align-middle" style="${styleVien}" data-loai="chuyenCan" data-chitiet-cc="${encodeURIComponent(JSON.stringify(chiTietCC || null))}" title="${(typeof tomTatCC !== 'undefined' && tomTatCC.tooltip) ? tomTatCC.tooltip.replace(/"/g, '&quot;') : ''}">${theChuyenCan}</td>
                    <td class="p-1 font-bold text-center text-slate-900 bg-white group-hover:bg-slate-50 ${cssClickMon}" style="${styleVien}" data-loai="mon" ${attrClickMon} ${titleClickMon}>${monHoc}${iconSuaChua}${khoiNutGA}</td>
                    
                    <td class="p-1 bg-white group-hover:bg-slate-50 align-middle" style="${styleVien}" data-loai="tiet">${theTietPPCT}</td>
                    <td class="p-1 ${cssTenBai} bg-white group-hover:bg-slate-50 align-middle" style="white-space: normal; word-wrap: break-word; ${styleVien}" data-loai="tenBai" data-islocked="${isLocked}" data-coquyensua="${quyenNhapThuCong}">${theTenBai}</td>
                    <td class="p-1 bg-white group-hover:bg-slate-50 align-middle" style="white-space: normal; word-wrap: break-word; ${styleVien}" data-loai="nhanXet">${theNhanXet}</td>
                    <td class="p-1 bg-white group-hover:bg-slate-50 align-middle text-center" style="${styleVien}" data-loai="xepLoai">${theXepLoai}</td>
                    <td class="p-1 bg-white group-hover:bg-slate-50 align-middle text-center" style="${styleVien}" data-loai="chuKy">${theChuKy}</td>
                </tr>`;
            });
        });
    });

    htmlBang += `</tbody></table></div>`;

    // =========================================================================
    // [KHỐI MỚI]: TỔNG HỢP TỰ ĐỘNG & CHỮ KÝ GVCN (SH DM_LOP -> CỘT B DM_GV) / BGH (QUYỀN KHÓA SỔ)
    // =========================================================================
    let demTot = 0, demKha = 0, demTB = 0, demYeu = 0, tongSoTietThucHien = 0;
    let khongThucHienSang = 0, khongThucHienChieu = 0;
    tkbTuanNay.forEach(d => {
        if (String(d['Môn Học'] || '').trim() !== '') {
            tongSoTietThucHien++;
            let tenBai = String(d['TenBai_Thuc'] || '').trim();
            let xl = String(d['XepLoai_Thuc'] || '').trim();
            let chuKy = String(d['ChuKy_Thuc'] || '').trim();
            if (xl === 'Tốt') demTot++;
            else if (xl === 'Khá') demKha++;
            else if (xl === 'TB') demTB++;
            else if (xl === 'Yếu') demYeu++;

            // Số tiết không thực hiện: tiết thiếu tên bài HOẶC thiếu xếp loại HOẶC thiếu ký tên (tương ứng Sáng / Chiều)
            if (tenBai === '' || xl === '' || xl === '-Chọn-' || chuKy === '') {
                let buoiNorm = String(d['Buổi'] || '').trim().toLowerCase();
                if (buoiNorm === 'sáng') khongThucHienSang++;
                else khongThucHienChieu++;
            }
        }
    });
    let tongGioXepLoai = demTot + demKha + demTB + demYeu;
    let tongTietKhongThucHien = khongThucHienSang + khongThucHienChieu;

    let khoaTongHop = `${maxTuanChon}_${lopChon.toUpperCase()}`;
    let tongHopData = (window.duLieuTongHopSDB && window.duLieuTongHopSDB[khoaTongHop])
        ? window.duLieuTongHopSDB[khoaTongHop]
        : { nxGVCN: '', kyGVCN: '', nxBGH: '', kyBGH: '', daLuu: false };

    // 1. Tra cứu GVCN của lớp từ DM_LOP (Cột C) và quy đổi sang Họ tên đầy đủ ở Cột B sheet DM_GIAOVIEN
    let maGvcnCuaLop = tuDienGvcnTheoLopToanCuc[lopChon.toUpperCase()] ||
                       ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu.GVCN_THEO_LOP && thongSoHocVu.GVCN_THEO_LOP[lopChon]) ? thongSoHocVu.GVCN_THEO_LOP[lopChon] : '') ||
                       ((typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.GVCN_THEO_LOP && window.thongSoHocVu.GVCN_THEO_LOP[lopChon]) ? window.thongSoHocVu.GVCN_THEO_LOP[lopChon] : '');
    let tenDayDuGvcnCuaLop = window.layHoTenDayDuGiaoVienSDB(maGvcnCuaLop);
    let tenDayDuNguoiDangNhap = window.layHoTenDayDuGiaoVienSDB(theChotQuyen?.getAttribute('data-tendinhdanh') || madinhdanhGV);

    let maGvDangNhapLC_Ky = window.chuanHoaDinhDanhGiaoVien(madinhdanhGV);
    let tenGvDangNhapLC_Ky = window.chuanHoaDinhDanhGiaoVien(tenDayDuNguoiDangNhap);
    let isGVCN = quyenQuanTri;
    if (!isGVCN && maGvcnCuaLop !== '' && (maGvDangNhapLC_Ky !== '' || tenGvDangNhapLC_Ky !== '')) {
        let tapHopGvcn = window.chuanHoaDinhDanhGiaoVien(maGvcnCuaLop).split(/[,;&]/).map(g => g.trim()).filter(Boolean);
        let hoTenGvcnNorm = window.chuanHoaDinhDanhGiaoVien(tenDayDuGvcnCuaLop);
        if (hoTenGvcnNorm) tapHopGvcn.push(hoTenGvcnNorm);
        isGVCN = tapHopGvcn.includes(maGvDangNhapLC_Ky) ||
                 tapHopGvcn.includes(tenGvDangNhapLC_Ky) ||
                 tapHopGvcn.some(g => (maGvDangNhapLC_Ky.includes(g) || tenGvDangNhapLC_Ky.includes(g)) && g.length > 2);
    }

    // Tên đầy đủ để gán khi ấn icon bút ở cột GVCN: ưu tiên Họ tên đầy đủ của GVCN lớp đó từ cột B DM_GIAOVIEN
    let tenKyGvcnTuDong = (tenDayDuGvcnCuaLop || tenDayDuNguoiDangNhap || '').replace(/'/g, "\\'");

    // 2. Kiểm tra quyền BGH: là người được phân quyền Khóa Sổ đầu bài (btnKhoaSoDauBai) trong ma trận phân quyền hoặc Quản trị viên
    let isBGH = quyenQuanTri ||
                quyenKhoaSdbServer ||
                (theChotQuyen && theChotQuyen.getAttribute('data-quyenkhoasdb') === 'true') ||
                (typeof quyenSuaChua !== 'undefined' && quyenSuaChua) ||
                (typeof window.quyenSuaChua !== 'undefined' && window.quyenSuaChua) ||
                (typeof quyenChiTiet !== 'undefined' && quyenChiTiet.nut && quyenChiTiet.nut.includes('btnKhoaSoDauBai')) ||
                (typeof window.quyenChiTiet !== 'undefined' && window.quyenChiTiet.nut && window.quyenChiTiet.nut.includes('btnKhoaSoDauBai')) ||
                (typeof layQuyenCongKhaiHienTai === 'function' && layQuyenCongKhaiHienTai().nut && layQuyenCongKhaiHienTai().nut.includes('btnKhoaSoDauBai')) ||
                (typeof window.layQuyenCongKhaiHienTai === 'function' && window.layQuyenCongKhaiHienTai().nut && window.layQuyenCongKhaiHienTai().nut.includes('btnKhoaSoDauBai'));

    let tenKyBghTuDong = (tenDayDuNguoiDangNhap || '').replace(/'/g, "\\'");

    let htmlChuKy = `
    <div id="khuVucChuKySDB" class="mt-4 text-[16px] text-black w-full" style="font-family: 'Times New Roman', Times, serif; page-break-inside: avoid;">
        <table class="w-full border-none" style="width: 100%; border: none; border-collapse: collapse; margin-bottom: 15px;">
            <tr>
                <td style="width: 50%; vertical-align: top; border: none; padding-right: 15px; text-align: left;">
                    <div class="font-bold mb-1">Ý kiến nhận xét của giáo viên chủ nhiệm lớp:</div>
                    <textarea id="txtNxGVCN" class="w-full bg-transparent outline-none resize-none overflow-hidden mb-1 ${!isGVCN || soBiKhoa ? 'pointer-events-none' : ''}" placeholder="${!isGVCN ? '' : 'Nhập nhận xét...'}" oninput="this.style.height='auto'; this.style.height=this.scrollHeight+'px'; coThayDoiChuaLuu_SDB=true;" ${!isGVCN || soBiKhoa ? 'readonly' : ''} style="font-family: 'Times New Roman', Times, serif; font-size: 16px;">${tongHopData.nxGVCN}</textarea>
                    
                    <div class="font-bold whitespace-nowrap mt-1 flex items-center gap-1.5">
                        ${!soBiKhoa && isGVCN ? `<button type="button" onclick="kichHoatGhiNhanXet('GVCN', '${tenKyGvcnTuDong}')" class="p-0.5 hover:bg-slate-200 rounded transition-colors cursor-pointer hide-on-print inline-flex items-center flex-none" title="Ghi nhận xét và ký tên tự động (GVCN: ${tenDayDuGvcnCuaLop || tenDayDuNguoiDangNhap})"><img src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' width='22' height='22'><rect x='2' y='2' width='12' height='13' fill='%23e2f0fe' stroke='%235b8bcf' stroke-width='1'/><line x1='4' y1='4' x2='12' y2='4' stroke='%234db34d' stroke-width='1.5'/><line x1='4' y1='7' x2='8' y2='7' stroke='%23ffffff' stroke-width='1.5'/><line x1='4' y1='10' x2='7' y2='10' stroke='%23ffffff' stroke-width='1.5'/><path d='M14 5 L15 6 L8 13 L6 13 L6 11 Z' fill='%23ffce44' stroke='%23d49e1e' stroke-width='0.5'/><polygon points='14,5 15,6 13,8 12,7' fill='%23ffb429'/><path d='M6 13 L4 14 L6 11 Z' fill='%23e0c7a3'/><circle cx='4.5' cy='13.5' r='0.5' fill='%23333'/></svg>" alt="Ký"></button>` : ''}
                        <span>Người ký:</span>
                        <input type="text" id="txtKyGVCN" class="bg-transparent outline-none flex-1 min-w-0 ${!isGVCN || soBiKhoa ? 'pointer-events-none' : ''}" value="${tongHopData.kyGVCN}" oninput="coThayDoiChuaLuu_SDB=true;" ${!isGVCN || soBiKhoa ? 'readonly' : ''} style="font-family: 'Times New Roman', Times, serif; font-weight: bold; font-size: 16px;">
                    </div>
                </td>
                <td style="width: 50%; vertical-align: top; border: none; padding-left: 15px; text-align: left;">
                    <div class="font-bold mb-1">Ý kiến nhận xét của BGH:</div>
                    <textarea id="txtNxBGH" class="w-full bg-transparent outline-none resize-none overflow-hidden mb-1 ${!isBGH || soBiKhoa ? 'pointer-events-none' : ''}" placeholder="${!isBGH ? '' : 'Nhập nhận xét...'}" oninput="this.style.height='auto'; this.style.height=this.scrollHeight+'px'; coThayDoiChuaLuu_SDB=true;" ${!isBGH || soBiKhoa ? 'readonly' : ''} style="font-family: 'Times New Roman', Times, serif; font-size: 16px;">${tongHopData.nxBGH}</textarea>
                    
                    <div class="font-bold whitespace-nowrap mt-1 flex items-center gap-1.5">
                        ${!soBiKhoa && isBGH ? `<button type="button" onclick="kichHoatGhiNhanXet('BGH', '${tenKyBghTuDong}')" class="p-0.5 hover:bg-slate-200 rounded transition-colors cursor-pointer hide-on-print inline-flex items-center flex-none" title="Ghi nhận xét và ký tên tự động (BGH: ${tenDayDuNguoiDangNhap})"><img src="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' width='22' height='22'><rect x='2' y='2' width='12' height='13' fill='%23e2f0fe' stroke='%235b8bcf' stroke-width='1'/><line x1='4' y1='4' x2='12' y2='4' stroke='%234db34d' stroke-width='1.5'/><line x1='4' y1='7' x2='8' y2='7' stroke='%23ffffff' stroke-width='1.5'/><line x1='4' y1='10' x2='7' y2='10' stroke='%23ffffff' stroke-width='1.5'/><path d='M14 5 L15 6 L8 13 L6 13 L6 11 Z' fill='%23ffce44' stroke='%23d49e1e' stroke-width='0.5'/><polygon points='14,5 15,6 13,8 12,7' fill='%23ffb429'/><path d='M6 13 L4 14 L6 11 Z' fill='%23e0c7a3'/><circle cx='4.5' cy='13.5' r='0.5' fill='%23333'/></svg>" alt="Ký"></button>` : ''}
                        <span>Người ký:</span>
                        <input type="text" id="txtKyBGH" class="bg-transparent outline-none flex-1 min-w-0 ${!isBGH || soBiKhoa ? 'pointer-events-none' : ''}" value="${tongHopData.kyBGH}" oninput="coThayDoiChuaLuu_SDB=true;" ${!isBGH || soBiKhoa ? 'readonly' : ''} style="font-family: 'Times New Roman', Times, serif; font-weight: bold; font-size: 16px;">
                    </div>
                </td>
            </tr>
        </table>

        <div class="font-bold mt-2 text-[16px]" style="line-height: 1.6;" id="khuVucThongKeSDB">
            <div>- Tổng số tiết học trong tuần: <span class="font-normal italic">${tongSoTietThucHien} .</span></div>
            <div>- Tổng số tiết không thực hiện: <span class="font-normal italic">${tongTietKhongThucHien} . (Sáng: ${khongThucHienSang}, Chiều: ${khongThucHienChieu})</span></div>
            <div>- Tổng số giờ xếp loại: <span class="font-normal italic">${tongGioXepLoai}/${tongSoTietThucHien} [${demTot} Tốt; ${demKha} Khá ; ${demTB} Đạt/TB; ${demYeu} Yếu]</span></div>
        </div>
    </div>`;

    if (vungHienThi) {
        vungHienThi.style.padding = '8px';
        vungHienThi.style.marginTop = '0px';
        let khungTabSdb = vungHienThi.parentElement;
        if (khungTabSdb && khungTabSdb !== document.body && khungTabSdb !== document.documentElement) {
            khungTabSdb.style.padding = '10px 12px';
            let tieuDeSdb = khungTabSdb.querySelector('h1, h2, h3');
            if (tieuDeSdb && String(tieuDeSdb.textContent || '').toUpperCase().includes('SỔ ĐẦU BÀI')) {
                tieuDeSdb.style.marginTop = '0px';
                tieuDeSdb.style.marginBottom = '6px';
                tieuDeSdb.style.lineHeight = '1.2';
            }
        }
    }
    let btnLuuThuHep = document.getElementById('btnLuuSoDauBai');
    let thanhCongCuSdb = btnLuuThuHep ? btnLuuThuHep.closest('.border, .rounded-lg, .rounded-xl, .bg-white, .bg-slate-50') : null;
    if (thanhCongCuSdb && thanhCongCuSdb !== document.body && thanhCongCuSdb !== document.documentElement) {
        thanhCongCuSdb.style.padding = '8px 10px';
        thanhCongCuSdb.style.marginBottom = '8px';
        thanhCongCuSdb.style.rowGap = '6px';
        thanhCongCuSdb.style.gap = '6px';
        Array.from(thanhCongCuSdb.children).forEach(child => {
            child.style.marginTop = '0px';
            child.style.marginBottom = '0px';
            child.style.paddingTop = '0px';
            child.style.paddingBottom = '0px';
            child.style.rowGap = '6px';
        });
        thanhCongCuSdb.querySelectorAll('select, input, button').forEach(el => {
            el.style.paddingTop = '4px';
            el.style.paddingBottom = '4px';
        });
    }
    // [TIẾT CỦA TÔI]: Nút cuộn nhanh tới tiết của GV đang đăng nhập (ưu tiên tiết chưa ký)
    theHienThiQuyen = theHienThiQuyen.replace('<!--NUT_TIET_CUA_TOI-->', demTietCuaToiSDB > 0
        ? `<button type="button" onclick="window.denTietCuaToiSDB(this)" class="nut-tiet-cua-toi-sdb hide-on-print px-2.5 py-0.5 rounded border text-xs font-extrabold inline-flex items-center gap-1 cursor-pointer shadow-xs" title="Bấm để cuộn tới tiết của bạn (ưu tiên tiết chưa ký); bấm tiếp để sang tiết sau">📍 <span data-nhan>Tiết của tôi (${demTietCuaToiSDB})</span></button>`
        : '');
    // [CHỐNG CHỚP KHI TẢI NGẦM]: Lưới mới giống hệt lưới đang hiện (dữ liệu đổi ở lớp/tuần khác) -> giữ nguyên, không vẽ lại
    let htmlLuoiMoiSDB = theTrangThaiHtml + '<div id="canhBaoTienDoSDB"></div><div id="canhBaoLechPPCTSDB" class="hide-on-print"></div>' + theHienThiQuyen + htmlBang + htmlChuKy;
    let giuLuoiCuSDB = !!window._dangVeNgamSDB && !coThayDoiChuaLuu_SDB && vungHienThi._htmlLuoiDaVeSDB === htmlLuoiMoiSDB
        && !!vungHienThi.querySelector('.bang-so-dau-bai-container');
    // Tải ngầm có dữ liệu mới: chỉ thay dòng/khối thật sự đổi (lưới cũ còn trên màn hình, không gõ dở)
    let dsNutThayNgamSDB = null;
    if (!giuLuoiCuSDB && window._dangVeNgamSDB && !coThayDoiChuaLuu_SDB && vungHienThi.querySelector('.bang-so-dau-bai-container')) {
        try { dsNutThayNgamSDB = window.vaLuoiSDBTheoPhanDoi(vungHienThi, vungHienThi._htmlLuoiDaVeSDB, htmlLuoiMoiSDB); } catch (eVa) { dsNutThayNgamSDB = null; }
    }
    if (dsNutThayNgamSDB) {
        vungHienThi._htmlLuoiDaVeSDB = htmlLuoiMoiSDB;
        let dsDongThay = [];
        dsNutThayNgamSDB.forEach(n => {
            if (n.matches('tr')) dsDongThay.push(n);
            else n.querySelectorAll('table tbody tr').forEach(tr => dsDongThay.push(tr));
        });
        dsDongThay.forEach(tr => {
            if (typeof window.capNhatMauChuDongDaKy === 'function') window.capNhatMauChuDongDaKy(tr);
        });
        // Đặt ngay chiều cao ô chữ và nút gợi ý nhận xét của phần vừa thay, trước khi trình duyệt vẽ
        let dsOChuNgam = [];
        dsNutThayNgamSDB.forEach(n => n.querySelectorAll('textarea').forEach(ta => dsOChuNgam.push(ta)));
        dsOChuNgam.forEach(ta => { ta.style.height = 'auto'; });
        dsOChuNgam.forEach(ta => { ta.style.height = ta.scrollHeight + 'px'; });
        if (window.goiYNhanXetSDB && typeof window.goiYNhanXetSDB.capNhatNut === 'function') {
            dsDongThay.forEach(tr => { try { window.goiYNhanXetSDB.capNhatNut(tr); } catch (eNut) {} });
        }
    } else if (!giuLuoiCuSDB) {
        vungHienThi.innerHTML = htmlLuoiMoiSDB;
        vungHienThi._htmlLuoiDaVeSDB = htmlLuoiMoiSDB;
        vungHienThi.querySelectorAll('.bang-so-dau-bai-container table tbody tr').forEach(tr => {
            if (typeof window.capNhatMauChuDongDaKy === 'function') window.capNhatMauChuDongDaKy(tr);
        });
        // Tải ngầm có dữ liệu mới: đặt ngay chiều cao ô chữ trước khi trình duyệt vẽ, tránh bảng co lại rồi giãn ra (chớp)
        if (window._dangVeNgamSDB) {
            let dsOChuNgam = vungHienThi.querySelectorAll('textarea');
            dsOChuNgam.forEach(ta => { ta.style.height = 'auto'; });
            dsOChuNgam.forEach(ta => { ta.style.height = ta.scrollHeight + 'px'; });
            // Gắn ngay nút gợi ý nhận xét (không chờ 150ms) để dòng không co lại rồi giãn ra
            if (window.goiYNhanXetSDB && typeof window.goiYNhanXetSDB.capNhatNut === 'function') {
                vungHienThi.querySelectorAll('.bang-so-dau-bai-container table tbody tr').forEach(tr => { try { window.goiYNhanXetSDB.capNhatNut(tr); } catch (eNut) {} });
            }
        }
    }
    
    window.capNhatCanhBaoTienDoSDB();
    window.capNhatCanhBaoLechPPCTSDB();

    // =========================================================================
    // [KHỐI MỚI 3]: KHÓA NÚT LƯU VÀ ĐỒNG BỘ NẾU TUẦN ĐÃ KHÓA
    // =========================================================================
    let btnLuu = document.getElementById('btnLuuSoDauBai');
    let btnDongBo = document.getElementById('btnDongBoTenBai');
    if (btnLuu) {
        btnLuu.disabled = soBiKhoa;
        if (soBiKhoa) {
            btnLuu.classList.add('opacity-40', 'cursor-not-allowed');
            btnLuu.title = "Sổ đầu bài tuần này đã bị khóa chuyên môn toàn trường, không thể lưu";
        } else {
            btnLuu.classList.remove('opacity-40', 'cursor-not-allowed');
            btnLuu.title = "Chốt dữ liệu Sổ đầu bài này lưu vĩnh viễn vào CSDL";
        }
    }
    if (btnDongBo) {
        btnDongBo.disabled = soBiKhoa;
        if (soBiKhoa) {
            btnDongBo.classList.add('opacity-40', 'cursor-not-allowed');
            btnDongBo.title = "Sổ đầu bài tuần này đã bị khóa chuyên môn toàn trường, không thể đồng bộ";
        } else {
            btnDongBo.classList.remove('opacity-40', 'cursor-not-allowed');
            btnDongBo.title = "Kéo Tên bài học từ PPCT dựa trên Tiết trên màn hình";
        }
    }

    setTimeout(() => {
        let cacOVanBan = (giuLuoiCuSDB || dsNutThayNgamSDB) ? [] : vungHienThi.querySelectorAll('textarea');
        // Tối ưu hóa: Loại bỏ Layout Thrashing bằng cách tách pha style reset và đọc scrollHeight
        cacOVanBan.forEach(ta => {
            ta.style.height = 'auto';
        });
        requestAnimationFrame(() => {
            cacOVanBan.forEach(ta => {
                ta.style.height = (ta.scrollHeight) + 'px';
            });
        });

        // Tối ưu hiệu năng: Sử dụng Ủy quyền sự kiện (Event Delegation) duy nhất trên vungHienThi thay vì gắn 600 listener rời rạc
        if (!vungHienThi.getAttribute('data-sdb-delegated')) {
            vungHienThi.setAttribute('data-sdb-delegated', 'true');
            const xuLySuKienTrenLuoi = (e) => {
                let target = e.target;
                if (!target || !target.matches('textarea, input, select')) return;
                let tChon = document.getElementById('chonTuanSo')?.value;
                if (window.kiemTraTuanDaKhoa(tChon)) return;
                coThayDoiChuaLuu_SDB = true;
                if (target.id !== 'txtNxGVCN' && target.id !== 'txtKyGVCN' && target.id !== 'txtNxBGH' && target.id !== 'txtKyBGH') {
                    let dongTr = target.closest('tr');
                    danhDauDongThayDoi(dongTr);
                    if (typeof window.capNhatMauChuDongDaKy === 'function') window.capNhatMauChuDongDaKy(dongTr);
                    if (typeof capNhatThongKeSDBTrenLuoi === 'function') {
                        capNhatThongKeSDBTrenLuoi();
                    }
                }
            };
            vungHienThi.addEventListener('input', xuLySuKienTrenLuoi);
            vungHienThi.addEventListener('change', xuLySuKienTrenLuoi);
        }
    }, 50);
}

// =========================================================================
// [LAN SỐ TIẾT PPCT SANG TUẦN SAU]: Lưu tuần N có đổi số Tiết PPCT của môn nào thì các tiết môn đó
// ở những tuần sau ĐÃ LƯU SỔ được đánh số nối tiếp (kèm tên bài theo PPCT), kể cả tiết đã ký; chữ ký, nhận xét giữ nguyên.
// Không đụng: tiết KT (không chiếm số), tiết GV khác và tiết ở tuần đã khóa (vẫn chiếm số, giữ nguyên giá trị).
// =========================================================================

// Số PPCT của tiết cuối cùng thuộc một môn trên lưới (tiết không có quyền sửa chỉ tính là chiếm 1 số)
function laySoPPCTCuoiLuoiSDB(monChuan) {
    let dem = 0;
    document.querySelectorAll('#vungHienThiSoDauBai .bang-so-dau-bai-container table tbody tr').forEach(tr => {
        if (chuanMonPPCTSDB(window.layMonCuaDongSDB(tr)) !== monChuan) return;
        let giaTri = docTietPPCTCuaDongSDB(tr);
        if (window.laTietKiemTraSDB(giaTri)) return;
        let inp = tr.querySelector('td[data-loai="tiet"] input');
        dem = (dem > 0 && (!inp || inp.disabled)) ? dem + 1 : (parseInt(giaTri, 10) || dem + 1);
    });
    return dem;
}

// Từ gói dữ liệu mới tải của các tuần sau, lập danh sách dòng cần ghi lại số tiết/tên bài
function lapDanhSachLanPPCTSDB(goiMoi, lop, tuanSo, soCuoiTheoMon, quyenQuanTri, maGvLC) {
    let khoi = (lop.match(/\d+/) || [''])[0];
    let khoaSlot = (tuan, thu, buoi, tiet) => `${parseInt(String(tuan).replace(/\D/g, ''), 10) || 0}_${lop}_${String(thu || '').trim().toLowerCase()}_${String(buoi || '').trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều'}_${String(tiet || '').trim()}`;
    let laLopNay = (ma) => String(ma || '').trim().toUpperCase() === lop;

    let tkb = {};
    [goiMoi.DATA_TKB, goiMoi.TKB_HIEN_TAI].forEach(ds => (ds || []).forEach(d => {
        if (laLopNay(d['G'])) tkb[khoaSlot(d['C'], d['D'], d['E'], d['F'])] = d;
    }));
    let banDoTiet = {}; // Sheet có thể có dòng trùng ô tiết: lấy dòng cuối như khi nạp sổ
    (goiMoi.SO_DAU_BAI || []).forEach(d => {
        if (laLopNay(d['C']) && /^(thứ|chủ)/i.test(String(d['D'] || '').trim()) && String(d['G'] || '').trim() !== '') banDoTiet[khoaSlot(d['B'], d['D'], d['F'], d['G'])] = d;
    });
    const thuTu = { 'thứ 2': 2, 'thứ 3': 3, 'thứ 4': 4, 'thứ 5': 5, 'thứ 6': 6, 'thứ 7': 7, 'chủ nhật': 8 };
    let dsTiet = Object.keys(banDoTiet).map(khoa => {
        let p = khoa.split('_');
        return { khoa: khoa, d: banDoTiet[khoa], tuan: +p[0], thuTu: +p[0] * 1000 + (thuTu[p[2]] || 9) * 100 + (p[3] === 'sáng' ? 0 : 50) + (parseInt(p[4], 10) || 0) };
    }).filter(x => x.tuan > tuanSo).sort((a, b) => a.thuTu - b.thuTu);
    let tuanDaLuu = new Set(dsTiet.map(x => x.tuan));

    let dem = { ...soCuoiTheoMon };
    let ketQua = [];
    for (let x of dsTiet) {
        let lienMach = true; // Tuần ở giữa chưa lưu sổ thì chưa đủ căn cứ nối số cho tuần sau nó
        for (let t = tuanSo + 1; t < x.tuan; t++) if (!tuanDaLuu.has(t)) lienMach = false;
        if (!lienMach) break;

        let mon = String(x.d['H'] || '').trim();
        let monChuan = chuanMonPPCTSDB(mon);
        if (!(monChuan in dem) || window.laTietKiemTraSDB(x.d['I'])) continue;
        dem[monChuan]++;

        let gvTkb = tkb[x.khoa] && chuanMonPPCTSDB(tkb[x.khoa]['H']) === monChuan ? window.chuanHoaDinhDanhGiaoVien(tkb[x.khoa]['I']) : '';
        let duocSua = quyenQuanTri || (maGvLC !== '' && gvTkb.split(/[,;&]/).map(g => g.trim()).includes(maGvLC));
        if (!duocSua || window.kiemTraTuanDaKhoa(x.tuan) || String(x.d['I'] || '').trim() === String(dem[monChuan])) continue;

        ketQua.push({
            khoa: x.khoa, soCu: String(x.d['I'] || '').trim(),
            dong: {
                maLuuTru: x.d['A'] || '', tuan: x.tuan, maLop: lop,
                thu: x.d['D'], ngay: x.d['E'] || '', buoi: x.d['F'], tiet: x.d['G'], mon: mon,
                tietPPCT: String(dem[monChuan]),
                tenBai: timTenBaiChuanSDB(khoi, mon, dem[monChuan]).replace(/\r?\n/g, ' ').trim() || x.d['J'] || '',
                nhanXet: x.d['K'] || '', xepLoai: x.d['L'] || '', chuKy: x.d['M'] || '', chuyenCan: x.d['N'] || '',
                chiTietChuyenCan: null
            }
        });
    }
    return ketQua;
}

async function lanSoPPCTSangTuanSauSDB(soCuoiTheoMon, lopChon, tuanSo, namHoc, emailTruyCap, quyenQuanTri, maGvLC) {
    let lop = String(lopChon).trim().toUpperCase();
    let tuanCuoi = duLieuTKBGopDaMap.reduce((m, d) => (d.DaLuu === true && String(d['Mã Lớp']).trim().toUpperCase() === lop) ? Math.max(m, parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) || 0) : m, 0);
    if (tuanCuoi <= tuanSo) return;

    try {
        // Tải lại dữ liệu mới nhất trước khi ghi để không đè nhận xét, chữ ký GV khác vừa lưu
        let url = `${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDuLieuSoDauBai&emailTruyCap=${encodeURIComponent(emailTruyCap)}&taiToanBo=false&tuanTu=${tuanSo + 1}&tuanDen=${tuanCuoi}`;
        let goiMoi = await (await fetchVoiCoCheThuLai(url, {}, 2, 45000)).json();
        if (!goiMoi || !Array.isArray(goiMoi.SO_DAU_BAI)) throw new Error((goiMoi && goiMoi.thongBao) || 'không tải được dữ liệu các tuần sau');
        if (goiMoi.TRANG_THAI_KHOA) duLieuKhoaSoToanCuc = goiMoi.TRANG_THAI_KHOA;

        let ds = lapDanhSachLanPPCTSDB(goiMoi, lop, tuanSo, soCuoiTheoMon, quyenQuanTri, maGvLC);
        if (ds.length === 0) return;
        ds.forEach(x => { x.dong.namHoc = namHoc; x.dong.chiTietChuyenCan = (goiMoi.DIEM_DANH_SDB || {})[`${x.dong.tuan}_${lop}_${String(x.dong.thu).trim()}_${x.khoa.split('_')[3]}_${String(x.dong.tiet).trim()}`] || null; });

        let moTa = ds.slice(0, 12).map(x => `- Tuần ${x.dong.tuan}, ${x.dong.thu} (${x.dong.buoi}) tiết ${x.dong.tiet}, ${x.dong.mon}: ${x.soCu || 'trống'} → ${x.dong.tietPPCT}. ${x.dong.tenBai}`).join('\n');
        if (!confirm(`✅ Đã lưu Tuần ${tuanSo}.\n\nSố Tiết PPCT vừa sửa làm ${ds.length} tiết cùng môn ở các tuần sau của lớp ${lop} phải đổi theo:\n\n${moTa}${ds.length > 12 ? `\n... và ${ds.length - 12} tiết khác.` : ''}\n\nChữ ký và nhận xét giữ nguyên. Bấm [OK] để cập nhật luôn các tuần sau, [Hủy] để giữ như cũ.`)) return;

        let phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, { method: 'POST', body: JSON.stringify({
            thaoTac: 'luuSoDauBaiDongBo', tuan: String(ds[0].dong.tuan), namHoc: namHoc, lop: lopChon, duLieu: ds.map(x => x.dong), emailTruyCap: emailTruyCap
        }) });
        let ketQua = await phanHoi.json();
        if (ketQua.trangThai !== 'thanh_cong') throw new Error(ketQua.thongBao);

        ds.forEach(x => {
            let d = duLieuTKBGopDaMap[window._mapKhoaTkbGopSDB ? window._mapKhoaTkbGopSDB.get(x.khoa) : -1];
            if (!d) return;
            d['TietPPCT_Thuc'] = x.dong.tietPPCT;
            d['TenBai_Thuc'] = x.dong.tenBai;
            delete d._tietPpctChuanKhoa;
            delete d._tenBaiChuanKhoa;
        });
        window.hienThongBaoNoiHeThong(`Đã cập nhật số Tiết PPCT và tên bài cho ${ds.length} tiết ở các tuần sau.`);
    } catch (loi) {
        alert(`Tuần ${tuanSo} đã lưu, nhưng CHƯA cập nhật được số Tiết PPCT ở các tuần sau: ${loi.message}`);
    }
}

async function luuSoDauBaiSangMayChu() {
    let daDangNhap = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') || (maGvDangNhapHeThong !== '');
    if (!daDangNhap) {
        return alert("⚠️ Vui lòng đăng nhập qua nút Đăng nhập để thực hiện thao tác chỉnh sửa và lưu Sổ đầu bài!");
    }
    let tuanChon = document.getElementById('chonTuanSo')?.value;
    let lopChon = document.getElementById('chonLopSo')?.value;
    if (!tuanChon || !lopChon) return alert("Vui lòng chọn Tuần và Lớp trước khi lưu!");
    if (window.kiemTraTuanDaKhoa(tuanChon)) {
        return alert(`⛔ TỪ CHỐI THAO TÁC:\n\nSổ đầu bài TUẦN ${tuanChon.replace(/\D/g, '')} của toàn trường ĐÃ BỊ KHÓA bởi Quản lý chuyên môn.\n\nĐồng chí không thể sửa đổi hoặc lưu đè dữ liệu!`);
    }

    let tuanSo = parseInt(tuanChon.replace(/\D/g, ''));
    let tuanHeThong = (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.TUAN_HIEN_TAI) ? parseInt(window.thongSoHocVu.TUAN_HIEN_TAI) : 999;
    
    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let madinhdanhGV = maGvDangNhapHeThong || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
    let quyenQuanTri = coToanQuyenSDB || (theChotQuyen ? (theChotQuyen.getAttribute('data-quantri') === 'true' || theChotQuyen.getAttribute('data-quantri') === true) : false);
    let maGvDangNhapLC = window.chuanHoaDinhDanhGiaoVien(madinhdanhGV);

    // =========================================================================
    // [ĐIỀU KIỆN QUYỀN GHI MÁY CHỦ]: Người ấn nút phải là người có tiết được phân công giảng dạy ở lớp đó
    // (Cho dù tiết người đó không có thay đổi nhưng vẫn có quyền ấn lưu những thay đổi của tiết khác, người khác)
    // =========================================================================
    let coQuyenLuuLopNay = quyenQuanTri;
    if (!coQuyenLuuLopNay && madinhdanhGV) {
        let lopUp = String(lopChon).trim().toUpperCase();
        
        // 1. Kiểm tra trong ma trận phân công chuyên môn theo lớp (tuDienQuyenPhanCong)
        if (typeof tuDienQuyenPhanCong !== 'undefined' && tuDienQuyenPhanCong) {
            let dsMon = tuDienQuyenPhanCong[lopUp] || tuDienQuyenPhanCong[lopChon];
            if (Array.isArray(dsMon) && dsMon.length > 0) {
                coQuyenLuuLopNay = true;
            }
        }
        
        // 2. Kiểm tra trực tiếp trên các tiết TKB của lớp đó trong tuần này
        if (!coQuyenLuuLopNay && Array.isArray(duLieuTKBGopDaMap)) {
            let tapNguoiDung = [maGvDangNhapLC];
            let tenDayDuUser = window.layHoTenDayDuGiaoVienSDB(theChotQuyen?.getAttribute('data-tendinhdanh') || madinhdanhGV);
            if (tenDayDuUser) tapNguoiDung.push(window.chuanHoaDinhDanhGiaoVien(tenDayDuUser));

            let tkbTuanNay = duLieuTKBGopDaMap.filter(d => 
                parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) === tuanSo && 
                String(d['Mã Lớp']).trim().toUpperCase() === lopUp
            );

            coQuyenLuuLopNay = tkbTuanNay.some(dong => {
                let monHoc = String(dong['Môn Học'] || '').trim();
                if (monHoc === '') return false;
                let gvTkb = String(dong['Mã GV'] || '').trim();
                if (gvTkb === '') return false;
                
                let gvTkbNorm = window.chuanHoaDinhDanhGiaoVien(gvTkb);
                let tenDayDuTkb = window.layHoTenDayDuGiaoVienSDB(gvTkb);
                let tenDayDuTkbNorm = window.chuanHoaDinhDanhGiaoVien(tenDayDuTkb);
                let dsGvTkbSplit = gvTkb.split(/[,;&]/).map(g => window.chuanHoaDinhDanhGiaoVien(g)).filter(Boolean);
                
                let tapHopGv = [gvTkbNorm, tenDayDuTkbNorm, ...dsGvTkbSplit].filter(Boolean);
                return tapHopGv.some(g => tapNguoiDung.includes(g) || tapNguoiDung.some(u => (u.includes(g) || g.includes(u)) && g.length > 2));
            });
        }

        // 3. Kiểm tra trường hợp là Giáo viên chủ nhiệm của lớp đó
        if (!coQuyenLuuLopNay) {
            let maGvcnLop = (typeof tuDienGvcnTheoLopToanCuc !== 'undefined' && tuDienGvcnTheoLopToanCuc[lopUp]) ? tuDienGvcnTheoLopToanCuc[lopUp] :
                           ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu.GVCN_THEO_LOP && thongSoHocVu.GVCN_THEO_LOP[lopChon]) ? thongSoHocVu.GVCN_THEO_LOP[lopChon] : '');
            if (maGvcnLop) {
                let gvcnNorm = window.chuanHoaDinhDanhGiaoVien(maGvcnLop);
                let tenDayDuGvcn = window.layHoTenDayDuGiaoVienSDB(maGvcnLop);
                let tenDayDuGvcnNorm = window.chuanHoaDinhDanhGiaoVien(tenDayDuGvcn);
                if (maGvDangNhapLC === gvcnNorm || (tenDayDuGvcnNorm && maGvDangNhapLC === tenDayDuGvcnNorm)) {
                    coQuyenLuuLopNay = true;
                }
            }
        }
    }

    if (!coQuyenLuuLopNay) {
        return alert(`⛔ TỪ CHỐI TRUY CẬP:\n\nĐồng chí không có tiết được phân công giảng dạy tại Lớp ${lopChon} nên không có quyền thực hiện Lưu sổ đầu bài của lớp này!`);
    }

    let duLieuQuetDuoc = [];
    let danhSachThongBao = []; 
    let soDongCoThayDoi = 0; 
    let monDoiSoPPCT = new Set(); // Môn có Tiết PPCT vừa đổi số -> lan sang các tuần sau khi lưu xong
    let monDoiKTPPCT = new Set(); // Môn vừa đặt/bỏ tiết KT: giữ quy tắc chỉ đánh số lại trong tuần
    let canThiTietThieuTenBai = false; 
    let loiPhanQuyen = false;

    // BƯỚC 1: QUÉT UI (DOM) VÀ ĐÓNG GÓI CHỈ NHỮNG DÒNG CÓ THAY ĐỔI
    let cacBang = document.querySelectorAll('#vungHienThiSoDauBai .bang-so-dau-bai-container');
    cacBang.forEach(khungBang => {
        let thuHienTai = ''; let ngayHienTai = '';
        let cacDong = khungBang.querySelectorAll('table tbody tr');
        
        cacDong.forEach(dong => {
            let cellThu = dong.querySelector('td[rowspan]');
            if (cellThu) {
                let textThuNgay = cellThu.innerText.split('\n');
                let thuGoc = textThuNgay[0].trim().toLowerCase();
                thuHienTai = thuGoc.charAt(0).toUpperCase() + thuGoc.slice(1);
                ngayHienTai = textThuNgay.length > 1 ? textThuNgay[1].trim() : '';
            }

            let cellMon = dong.querySelector('td[data-loai="mon"]');
            let mon = '';
            if (cellMon) {
                for (let node of cellMon.childNodes) {
                    if (node.nodeType === 3) mon += node.textContent;
                }
                mon = mon.trim();
            }

            let isDaLuu = dong.getAttribute('data-daluu') === 'true';
            let isThayDoi = dong.getAttribute('data-thaydoi') === 'true';

            if (mon !== '' || (isDaLuu && isThayDoi)) {

                let getVal = (cell) => {
                    if (!cell) return '';
                    let theNhap = cell.querySelector('input, select, textarea');
                    let rawVal = theNhap ? theNhap.value : cell.innerText;
                    return rawVal.replace(/\n/g, ' ').trim(); 
                };

                let tiet = getVal(dong.querySelector('td[data-loai="tietSDB"]'));
                let tdChuyenCan = dong.querySelector('td[data-loai="chuyenCan"]');
                let chuyenCan = '';
                let chiTietChuyenCan = null;
                if (tdChuyenCan) {
                    let inpCC = tdChuyenCan.querySelector('input[data-cc-value]');
                    chuyenCan = inpCC ? String(inpCC.value || '').trim() : getVal(tdChuyenCan);
                    let rawCT = tdChuyenCan.getAttribute('data-chitiet-cc');
                    if (rawCT) {
                        try { chiTietChuyenCan = JSON.parse(decodeURIComponent(rawCT)); } catch (eCC) { chiTietChuyenCan = null; }
                    }
                }
                let tietPPCT = getVal(dong.querySelector('td[data-loai="tiet"]'));
                let tenBai = getVal(dong.querySelector('td[data-loai="tenBai"]'));
                let nhanXetGV = getVal(dong.querySelector('td[data-loai="nhanXet"]'));
                let xepLoaiGV = getVal(dong.querySelector('td[data-loai="xepLoai"]'));
                let chuKyGV = getVal(dong.querySelector('td[data-loai="chuKy"]'));
                let buoi = dong.getAttribute('data-buoi') || 'Sáng';

                let chuanHoaThu = String(thuHienTai).trim().toLowerCase();
                let chuanHoaBuoi = String(buoi).trim().toLowerCase();
                let chuanHoaLop = String(lopChon).trim().toUpperCase();

                let khoaTra2 = `${tuanSo}_${chuanHoaLop}_${chuanHoaThu}_${chuanHoaBuoi}_${String(tiet).trim()}`;
                let indexTrongRam = (window._mapKhoaTkbGopSDB && window._mapKhoaTkbGopSDB.has(khoaTra2))
                    ? window._mapKhoaTkbGopSDB.get(khoaTra2)
                    : duLieuTKBGopDaMap.findIndex(d => 
                        parseInt(String(d['Tuần']).replace(/\D/g, '')) === tuanSo && 
                        String(d['Mã Lớp']).trim().toUpperCase() === chuanHoaLop && 
                        String(d['Thứ']).trim().toLowerCase() === chuanHoaThu && 
                        String(d['Buổi']).trim().toLowerCase() === chuanHoaBuoi && 
                        String(d['Tiết']).trim() === String(tiet).trim()
                    );

                // Kiểm tra quyền chữ ký (đồng bộ chuẩn hóa dấu tiếng Việt)
    /*    Vô hiệu hoá đoạn mã này      
                if (chuKyGV !== '' && (isThayDoi || !isDaLuu)) {
                    if (!quyenQuanTri && indexTrongRam !== -1) {
                        let gvTkb = window.chuanHoaDinhDanhGiaoVien(duLieuTKBGopDaMap[indexTrongRam]['Mã GV']);
                        let tapHopGvTkb = gvTkb.split(/[,;&]/).map(g => g.trim());
                        let coQuyen = tapHopGvTkb.includes(maGvDangNhapLC);
                        if (!coQuyen) {
                            loiPhanQuyen = true;
                            dong.classList.add('bg-red-100'); 
                        }
                    }
                }
        

                // Điền tên bài tự động nếu thiếu
                if (chuKyGV !== '' && tuanSo < tuanHeThong && tenBai === '') {
                    canThiTietThieuTenBai = true;
                    let matchKhoi = lopChon.match(/\d+/);
                    let khoi = matchKhoi ? matchKhoi[0] : '';
                    let baiDayChuan = timTenBaiChuanSDB(khoi, mon, tietPPCT);
                    
                    if (baiDayChuan !== '') {
                        let theTextarea = dong.querySelector('td[data-loai="tenBai"] textarea');
                        if (theTextarea) {
                            theTextarea.value = baiDayChuan;
                            theTextarea.style.height = 'auto';
                            theTextarea.style.height = (theTextarea.scrollHeight) + 'px';
                        }
                        tenBai = baiDayChuan.replace(/\n/g, ' ').trim(); 
                        isThayDoi = true;
                        if (typeof danhDauDongThayDoi === 'function') danhDauDongThayDoi(dong);
                    }
                }
      Kết thúc vô hiệu hoá
      */ 
                // Điền tên bài tự động nếu thiếu (và lưu luôn không chặn)
                if (chuKyGV !== '' && tenBai === '') {
                    let matchKhoi = lopChon.match(/\d+/);
                    let khoi = matchKhoi ? matchKhoi[0] : '';
                    let baiDayChuan = window.laTietKiemTraSDB(tietPPCT) ? 'Kiểm tra' : timTenBaiChuanSDB(khoi, mon, tietPPCT);
                    
                    if (baiDayChuan !== '') {
                        let theTextarea = dong.querySelector('td[data-loai="tenBai"] textarea');
                        if (theTextarea) {
                            theTextarea.value = baiDayChuan;
                            theTextarea.style.height = 'auto';
                            theTextarea.style.height = (theTextarea.scrollHeight) + 'px';
                        }
                        tenBai = baiDayChuan.replace(/\n/g, ' ').trim(); 
                        isThayDoi = true;
                        if (typeof danhDauDongThayDoi === 'function') danhDauDongThayDoi(dong);
                    }
                }

                if (isThayDoi || !isDaLuu) {
                    soDongCoThayDoi++;
                    danhSachThongBao.push(`- ${thuHienTai} (${buoi}), Tiết ${tiet}: ${mon}`);
                    
                    let namHocHienTai = namHocHeThongSDB || ((typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.NAM_HOC) ? window.thongSoHocVu.NAM_HOC : (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC ? thongSoHocVu.NAM_HOC : ''));
                    let chuCaiDauThu = chuanHoaThu.charAt(0).toUpperCase() + chuanHoaThu.slice(1);
                    let chuCaiDauBuoi = chuanHoaBuoi.charAt(0).toUpperCase() + chuanHoaBuoi.slice(1);
                    let maLuuTruDinhDanh = `${namHocHienTai ? namHocHienTai + '_' : ''}${tuanSo}_${chuanHoaLop}_${chuCaiDauThu}_${chuCaiDauBuoi}_${tiet}`;
                    
                    duLieuQuetDuoc.push({
                        maLuuTru: maLuuTruDinhDanh, 
                        namHoc: namHocHienTai,
                        tuan: tuanSo, 
                        maLop: chuanHoaLop,
                        thu: chuCaiDauThu, 
                        ngay: ngayHienTai, 
                        buoi: chuCaiDauBuoi, 
                        tiet: tiet,
                        mon: mon, 
                        tietPPCT: tietPPCT, 
                        tenBai: tenBai, 
                        nhanXet: nhanXetGV, 
                        xepLoai: xepLoaiGV, 
                        chuKy: chuKyGV,
                        chuyenCan: chuyenCan,
                        chiTietChuyenCan: chiTietChuyenCan
                    });

                    if (!window.duLieuDiemDanhSDB) window.duLieuDiemDanhSDB = {};
                    let khoaDD = `${tuanSo}_${chuanHoaLop}_${chuCaiDauThu}_${chuanHoaBuoi === 'sáng' ? 'sáng' : 'chiều'}_${tiet}`;
                    if (chiTietChuyenCan && typeof chiTietChuyenCan === 'object') {
                        window.duLieuDiemDanhSDB[khoaDD] = chiTietChuyenCan;
                    } else {
                        delete window.duLieuDiemDanhSDB[khoaDD];
                    }

                    if (indexTrongRam !== -1 && isDaLuu) {
                        let dongCu = duLieuTKBGopDaMap[indexTrongRam];
                        let soCu = String(dongCu['TietPPCT_Thuc'] || '').trim();
                        if (window.laTietKiemTraSDB(soCu) !== window.laTietKiemTraSDB(tietPPCT)) monDoiKTPPCT.add(chuanMonPPCTSDB(mon));
                        else if (soCu !== tietPPCT || dongCu.DaDongBoTKB) monDoiSoPPCT.add(chuanMonPPCTSDB(mon));
                    }
                    if (indexTrongRam !== -1) {
                        duLieuTKBGopDaMap[indexTrongRam]['Mã Lưu Trữ'] = maLuuTruDinhDanh; 
                        duLieuTKBGopDaMap[indexTrongRam]['Ngày'] = ngayHienTai;
                        duLieuTKBGopDaMap[indexTrongRam]['ChuyenCan_Thuc'] = chuyenCan;
                        duLieuTKBGopDaMap[indexTrongRam]['ChiTietChuyenCan'] = chiTietChuyenCan;
                        duLieuTKBGopDaMap[indexTrongRam]['TietPPCT_Thuc'] = tietPPCT;
                        duLieuTKBGopDaMap[indexTrongRam]['TenBai_Thuc'] = tenBai;
                        // Giá trị GV vừa lưu (kể cả "KT") là chuẩn: bỏ mốc tạm của Đối chiếu TKB để lưới không trả về số cũ
                        delete duLieuTKBGopDaMap[indexTrongRam]._tietPpctChuanKhoa;
                        delete duLieuTKBGopDaMap[indexTrongRam]._tenBaiChuanKhoa;
                        duLieuTKBGopDaMap[indexTrongRam]['NhanXet_Thuc'] = nhanXetGV;
                        duLieuTKBGopDaMap[indexTrongRam]['XepLoai_Thuc'] = xepLoaiGV;
                        duLieuTKBGopDaMap[indexTrongRam]['ChuKy_Thuc'] = chuKyGV;
                        duLieuTKBGopDaMap[indexTrongRam]['TrangThaiThayDoi'] = true;
                    }
                }
            }
        });
    });

    // ----------------------------------------------------
    // BƯỚC 2: KIỂM TRA & ĐÓNG GÓI KHỐI NHẬN XÉT - CHỮ KÝ TỔNG HỢP CUỐI TUẦN (CHƯA CÓ GHI MỚI, ĐÃ CÓ GHI ĐÈ)
    // ----------------------------------------------------
    let txtNxGVCN = document.getElementById('txtNxGVCN');
    let txtKyGVCN = document.getElementById('txtKyGVCN');
    let txtNxBGH = document.getElementById('txtNxBGH');
    let txtKyBGH = document.getElementById('txtKyBGH');
    let duLieuTongHopMoi = null;
    let khoaTongHopLuu = `${tuanSo}_${String(lopChon).trim().toUpperCase()}`;

    if (txtNxGVCN || txtKyGVCN || txtNxBGH || txtKyBGH) {
        let valNxGVCN = txtNxGVCN ? txtNxGVCN.value.trim() : '';
        let valKyGVCN = txtKyGVCN ? txtKyGVCN.value.trim() : '';
        let valNxBGH = txtNxBGH ? txtNxBGH.value.trim() : '';
        let valKyBGH = txtKyBGH ? txtKyBGH.value.trim() : '';

        let currentTongHop = (window.duLieuTongHopSDB && window.duLieuTongHopSDB[khoaTongHopLuu])
            ? window.duLieuTongHopSDB[khoaTongHopLuu]
            : null;

        let daCoBanGhiTongHop = !!(currentTongHop && currentTongHop.daLuu);
        let coNoiDungTongHop = (valNxGVCN !== '' || valKyGVCN !== '' || valNxBGH !== '' || valKyBGH !== '');
        let coThayDoiTongHop = false;

        if (!daCoBanGhiTongHop) {
            // Chưa có bản ghi lưu trước đó: nếu có nhập nội dung nhận xét hoặc ký tên thì ghi mới
            if (coNoiDungTongHop) coThayDoiTongHop = true;
        } else {
            // Đã có bản ghi lưu trước đó: nếu bất kỳ trường nào thay đổi thì ghi đè
            if (valNxGVCN !== String(currentTongHop.nxGVCN || '').trim() ||
                valKyGVCN !== String(currentTongHop.kyGVCN || '').trim() ||
                valNxBGH !== String(currentTongHop.nxBGH || '').trim() ||
                valKyBGH !== String(currentTongHop.kyBGH || '').trim()) {
                coThayDoiTongHop = true;
            }
        }

        if (coThayDoiTongHop) {
            let namHocHienTai = namHocHeThongSDB || ((typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.NAM_HOC) ? window.thongSoHocVu.NAM_HOC : (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC ? thongSoHocVu.NAM_HOC : ''));
            let maLopUpper = String(lopChon).trim().toUpperCase();
            let maLuuTruTH = `${namHocHienTai ? namHocHienTai + '_' : ''}${tuanSo}_${maLopUpper}_TONGHOP`;

            duLieuQuetDuoc.push({
                maLuuTru: maLuuTruTH,
                namHoc: namHocHienTai,
                tuan: tuanSo,
                maLop: maLopUpper,
                thu: 'TONGHOP',
                ngay: '',
                buoi: 'TONGHOP',
                tiet: 'TONGHOP',
                mon: 'Tổng hợp đánh giá tuần',
                tietPPCT: valNxGVCN,
                tenBai: valKyGVCN,
                nhanXet: valNxBGH,
                xepLoai: valKyBGH,
                chuKy: '',
                chuyenCan: ''
            });

            duLieuTongHopMoi = {
                nxGVCN: valNxGVCN,
                kyGVCN: valKyGVCN,
                nxBGH: valNxBGH,
                kyBGH: valKyBGH,
                maLuuTru: maLuuTruTH,
                daLuu: true
            };

            soDongCoThayDoi++;
            danhSachThongBao.push(`- Nhận xét & Chữ ký tổng hợp tuần (${daCoBanGhiTongHop ? 'Ghi đè cập nhật' : 'Ghi mới'})`);
        }
    }

   // if (loiPhanQuyen) return alert("Cảnh báo nghiệp vụ: Phát hiện Chữ ký tại Tiết học không thuộc quyền phân công. Vui lòng kiểm tra lại!");
  //  if (canThiTietThieuTenBai) return alert("Phát hiện sổ tuần bị bỏ trống Tên bài. Hệ thống đã điền tự động. Vui lòng kiểm tra lại trên lưới và bấm Lưu lần nữa để xác nhận!");
    if (soDongCoThayDoi === 0) return alert("Sổ đầu bài chưa có thay đổi nào để lưu.");

    let thongBaoGiaoDien = `Hệ thống ghi nhận ${soDongCoThayDoi} mục có sự thay đổi/cập nhật dữ liệu:\n\n` + 
                          danhSachThongBao.slice(0, 15).join('\n') + 
                          (danhSachThongBao.length > 15 ? `\n... và ${danhSachThongBao.length - 15} thay đổi khác.` : "") + 
                          `\n\nĐồng chí có chắc chắn muốn chốt ghi đè dữ liệu này lên Server?`;
                          
    if (!confirm(thongBaoGiaoDien)) return;

    let soCuoiTheoMon = {};
    monDoiSoPPCT.forEach(m => {
        let soCuoi = monDoiKTPPCT.has(m) ? 0 : laySoPPCTCuoiLuoiSDB(m);
        if (soCuoi > 0) soCuoiTheoMon[m] = soCuoi;
    });

    const btn = document.getElementById('btnLuuSoDauBai');
    let textGoc = btn.innerHTML;
    btn.innerHTML = `<div class="dong-ho-quay dhq-nho text-white"></div><span class="ml-1">Đang lưu...</span>`;
    btn.disabled = true;

    try {
        let namHocLuu = namHocHeThongSDB || ((typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.NAM_HOC) ? window.thongSoHocVu.NAM_HOC : (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC ? thongSoHocVu.NAM_HOC : ''));
        const payload = { 
            thaoTac: 'luuSoDauBaiDongBo', 
            tuan: tuanChon.replace(/\D/g, ''), 
            namHoc: namHocLuu,
            lop: lopChon, 
            duLieu: duLieuQuetDuoc,
            emailTruyCap: (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') ? window.dinhDanhGiaoVienToanCuc : madinhdanhGV
        };
        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, { method: 'POST', body: JSON.stringify(payload) });
        const ketQua = await phanHoi.json();

        if (ketQua.trangThai === 'thanh_cong') {
            coThayDoiChuaLuu_SDB = false; 

            // Cập nhật chính xác bộ nhớ cục bộ của khối nhận xét (chưa có thì ghi mới, đã có thì ghi đè)
            if (duLieuTongHopMoi) {
                if (!window.duLieuTongHopSDB) window.duLieuTongHopSDB = {};
                window.duLieuTongHopSDB[khoaTongHopLuu] = duLieuTongHopMoi;
            }
            
            duLieuTKBGopDaMap.forEach(d => { 
                let t = parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) || 0;
                let maLop = String(d['Mã Lớp']).trim().toUpperCase();
                if (t === tuanSo && maLop === lopChon.toUpperCase()) {
                    d.DaLuu = true;
                    delete d.TrangThaiThayDoi;
                    delete d.DaDongBoTKB;
                } else if (d.TrangThaiThayDoi || d.DaDongBoTKB) { 
                    d.DaLuu = true; 
                    delete d.TrangThaiThayDoi; 
                    delete d.DaDongBoTKB;
                } 
            });
            
            try {
                let layKhoaAnToan = (tenKhoa) => (typeof window.layKhoaCachLy === 'function') ? window.layKhoaCachLy(tenKhoa) : tenKhoa;
                let snapshotKey = layKhoaAnToan('SDB_SNAPSHOT_FAST_V2');
                let rawSnap = sessionStorage.getItem(snapshotKey) || localStorage.getItem(snapshotKey);
                if (rawSnap) {
                    let snapObj = JSON.parse(rawSnap);
                    if (snapObj && typeof snapObj === 'object') {
                        snapObj.DIEM_DANH_SDB = window.duLieuDiemDanhSDB || {};
                        let strNewSnap = JSON.stringify(snapObj);
                        try { sessionStorage.setItem(snapshotKey, strNewSnap); } catch (e) {}
                        try { localStorage.setItem(snapshotKey, strNewSnap); } catch (e) {}
                    }
                }
            } catch (eSnapUpdate) {}

            if (typeof window.xayDungChiMucNhanhSDB === 'function') {
                window.xayDungChiMucNhanhSDB();
            }
            if (typeof capNhatSoDauBaiNgamLenLuoi === 'function') {
                capNhatSoDauBaiNgamLenLuoi(tuanChon, lopChon);
            }
            if (Object.keys(soCuoiTheoMon).length > 0) {
                await lanSoPPCTSangTuanSauSDB(soCuoiTheoMon, lopChon, tuanSo, namHocLuu, payload.emailTruyCap, quyenQuanTri, maGvDangNhapLC);
            }
        } else throw new Error(ketQua.thongBao);
    } catch (loi) { 
        alert("Lưu thất bại: " + loi.message); 
    } finally { 
        btn.innerHTML = textGoc; btn.disabled = false; 
    }
}

function dongBoTenBaiHoc() {
    let daDangNhap = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') || (maGvDangNhapHeThong !== '');
    if (!daDangNhap) {
        return alert("⚠️ Vui lòng đăng nhập qua nút Đăng nhập để thực hiện thao tác đồng bộ tên bài trên Sổ đầu bài!");
    }
    let tuanChon = document.getElementById('chonTuanSo')?.value;
    if (window.kiemTraTuanDaKhoa(tuanChon)) {
        return alert(`⛔ Sổ đầu bài Tuần này đã bị khóa toàn trường. Không thể đồng bộ tên bài!`);
    }
    const btn = document.getElementById('btnDongBoTenBai');
    let textGoc = btn ? btn.innerHTML : '';
    if (btn) {
        btn.innerHTML = `<div class="dong-ho-quay dhq-nho text-white"></div><span class="ml-1">Đang xử lý...</span>`;
        btn.disabled = true;
    }

    setTimeout(() => {
        let lopChon = document.getElementById('chonLopSo')?.value;
        if (!lopChon) {
            if (btn) { btn.innerHTML = textGoc; btn.disabled = false; }
            return;
        }
        
        let matchKhoi = lopChon.match(/\d+/);
        let khoi = matchKhoi ? matchKhoi[0] : '';
        let cacDong = document.querySelectorAll('#vungHienThiSoDauBai tbody tr');
        
        const timTenBaiChuan = (monHoc, tietPPCT) => {
            let monGoc = monHoc.trim().toLowerCase().replace(/\s+/g, ' ');
            let monKhongSoCuoi = monGoc.replace(/\s*\d+$/, '').trim();
            let keys = Object.keys(tuDienPPCTToanCuc);

            let khoaChinhXac = `${khoi}_${monGoc}_${tietPPCT}`;
            if (tuDienPPCTToanCuc[khoaChinhXac]) return tuDienPPCTToanCuc[khoaChinhXac];
            
            for (let i = 0; i < keys.length; i++) {
                let k = keys[i];
                let parts = k.split('_');
                if (parts.length === 3 && parts[0] === khoi && parts[2] === String(tietPPCT)) {
                    if (parts[1] === monGoc) return tuDienPPCTToanCuc[k];
                }
            }

            if (monGoc !== monKhongSoCuoi) { 
                let khoaDuPhong = `${khoi}_${monKhongSoCuoi}_${tietPPCT}`;
                if (tuDienPPCTToanCuc[khoaDuPhong]) return tuDienPPCTToanCuc[khoaDuPhong];
                
                for (let i = 0; i < keys.length; i++) {
                    let k = keys[i];
                    let parts = k.split('_');
                    if (parts.length === 3 && parts[0] === khoi && parts[2] === String(tietPPCT)) {
                        if (parts[1] === monKhongSoCuoi) return tuDienPPCTToanCuc[k];
                    }
                }
            }
            return '';
        };
        
        cacDong.forEach(dong => {
            let oMon = dong.querySelector('td[data-loai="mon"]');
            let oTiet = dong.querySelector('td[data-loai="tiet"]');
            let oTenBai = dong.querySelector('td[data-loai="tenBai"]');
            
            if (oMon && oTiet && oTenBai) {
                let mon = '';
                for (let node of oMon.childNodes) {
                    if (node.nodeType === 3) mon += node.textContent;
                }
                mon = mon.trim();
                
                let theNhapTiet = oTiet.querySelector('input, select, textarea');
                let tiet = theNhapTiet ? theNhapTiet.value.trim() : oTiet.innerText.trim();
                
                if (mon !== '' && tiet !== '') {
                    let baiDayChuan = timTenBaiChuan(mon, tiet);

                    if (baiDayChuan !== '') {
                        let isLocked = oTenBai.getAttribute('data-islocked') === 'true';
                        let theTextarea = oTenBai.querySelector('textarea');
                        
                        if (isLocked) {
                            if (oTenBai.innerText.trim() === '') {
                                oTenBai.innerText = baiDayChuan;
                                oTenBai.classList.add('text-emerald-700', 'font-bold');
                            }
                        } else {
                            if (theTextarea && theTextarea.value.trim() === '' && !theTextarea.disabled) {
                                theTextarea.value = baiDayChuan;
                                document.activeElement.blur(); 
                                theTextarea.style.height = 'auto';
                                theTextarea.style.height = (theTextarea.scrollHeight) + 'px';
                                coThayDoiChuaLuu_SDB = true; 
                                // [NÂNG CẤP]: Gọi cây bút hiển thị trên dòng
                                danhDauDongThayDoi(dong);
                            }
                        }
                    }
                }
            } 
        }); 
        
        if (typeof capNhatThongKeSDBTrenLuoi === 'function') {
            capNhatThongKeSDBTrenLuoi();
        }
        if (btn) { 
            btn.innerHTML = textGoc; 
            btn.disabled = false; 
        }
    }, 150); 
}

function chonMucPPCT(soTiet, tenBai, event) {
    if (event) event.stopPropagation(); 
    let daThayDoi = false;
    let trHienTai = trangThaiKhungPPCT.inputTiet ? trangThaiKhungPPCT.inputTiet.closest('tr') : null;
    if (trangThaiKhungPPCT.inputTiet && window.laTietKiemTraSDB(trangThaiKhungPPCT.inputTiet.value) && window.dongDaKyTenSDB(trHienTai)) {
        alert(window.THONG_BAO_KT_DA_KY_SDB);
        dongKhungTruotPPCT();
        return;
    }
    if (trangThaiKhungPPCT.inputTiet) {
        trangThaiKhungPPCT.inputTiet.value = soTiet;
        trangThaiKhungPPCT.inputTiet.dataset.tietCu = soTiet;
        window.toMauOTietPPCTSDB(trangThaiKhungPPCT.inputTiet);
        coThayDoiChuaLuu_SDB = true; 
        daThayDoi = true;
    }
    if (trangThaiKhungPPCT.inputTenBai && tenBai !== 'Chưa có dữ liệu bài dạy') {
        trangThaiKhungPPCT.inputTenBai.value = tenBai;
        trangThaiKhungPPCT.inputTenBai.style.height = 'auto';
        trangThaiKhungPPCT.inputTenBai.style.height = (trangThaiKhungPPCT.inputTenBai.scrollHeight) + 'px';
        coThayDoiChuaLuu_SDB = true; 
        daThayDoi = true;
    }
    
    // [NÂNG CẤP]: Gắn cờ và biểu tượng khi chọn từ menu thả
    if (daThayDoi && trHienTai) {
        danhDauDongThayDoi(trHienTai);

        // [NÂNG CẤP]: Tự động tịnh tiến số tiết PPCT và tên bài dạy cho các tiết liền sau cùng môn trong tuần
        // (bỏ qua tiết KT; tiết đã ký vẫn được tịnh tiến)
        let tietBatDauTinhTien = parseInt(soTiet, 10);
        if (!isNaN(tietBatDauTinhTien)) {
            window.danhLaiSoPPCTSauDongSDB(trHienTai, tietBatDauTinhTien, trangThaiKhungPPCT.mon, trangThaiKhungPPCT.khoi);
        }

        if (typeof capNhatThongKeSDBTrenLuoi === 'function') {
            capNhatThongKeSDBTrenLuoi();
        }
    }
    
    dongKhungTruotPPCT(); 
}

// =========================================================================
// [TIẾT KIỂM TRA - KT]: CÁC HÀM DÙNG CHUNG TRÊN LƯỚI SỔ ĐẦU BÀI
// =========================================================================
window.THONG_BAO_KT_DA_KY_SDB = '⛔ Tiết này đã ký tên nên giữ nguyên Tiết PPCT.\n' +
    'Muốn đặt (hoặc bỏ) tiết kiểm tra, hãy xoá chữ ký ở ô "Giáo viên dạy" của tiết này trước, rồi thao tác lại.';

const chuanMonPPCTSDB = (mon) => String(mon || '').replace(/[0-9\(\)]/g, '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');

window.layMonCuaDongSDB = function(tr) {
    let td = tr ? tr.querySelector('td[data-loai="mon"]') : null;
    if (!td) return '';
    let mon = '';
    for (let node of td.childNodes) {
        if (node.nodeType === 3) mon += node.textContent;
    }
    return mon.trim();
};

window.dongDaKyTenSDB = function(tr) {
    let td = tr ? tr.querySelector('td[data-loai="chuKy"]') : null;
    if (!td) return false;
    let inp = td.querySelector('input, textarea');
    return String(inp ? inp.value : td.innerText).trim() !== '';
};

window.toMauOTietPPCTSDB = function(inp) {
    if (!inp || !inp.classList) return;
    let laKT = window.laTietKiemTraSDB(inp.value);
    inp.classList.toggle('text-amber-700', laKT);
    inp.classList.toggle('text-blue-700', !laKT);
};

const docTietPPCTCuaDongSDB = (tr) => {
    let td = tr ? tr.querySelector('td[data-loai="tiet"]') : null;
    if (!td) return '';
    let inp = td.querySelector('input');
    return String(inp ? inp.value : td.innerText).trim();
};

// Số Tiết PPCT của tiết thường cùng môn liền trước dòng tr (bỏ qua tiết KT); đầu tuần thì lấy lũy kế các tuần trước
window.laySoPPCTTruocDongSDB = function(tr) {
    if (!tr) return 0;
    let monChuan = chuanMonPPCTSDB(window.layMonCuaDongSDB(tr));
    let tbody = tr.closest('tbody');
    let dsDong = tbody ? Array.from(tbody.querySelectorAll('tr')) : [];
    let soDongChuaCoSo = 0;
    for (let i = dsDong.indexOf(tr) - 1; i >= 0; i--) {
        if (chuanMonPPCTSDB(window.layMonCuaDongSDB(dsDong[i])) !== monChuan) continue;
        let giaTri = docTietPPCTCuaDongSDB(dsDong[i]);
        if (window.laTietKiemTraSDB(giaTri)) continue;
        let so = parseInt(giaTri, 10);
        if (!isNaN(so)) return so + soDongChuaCoSo;
        soDongChuaCoSo++;
    }
    let tuanChon = document.getElementById('chonTuanSo')?.value || '';
    let lopChon = String(document.getElementById('chonLopSo')?.value || '').toUpperCase();
    let boDem = window.tinhBoDemTietPPCTTheoThuTu(lopChon, tuanChon);
    return (boDem[monChuan] || 0) + soDongChuaCoSo;
};

// Gom các tiết trên lưới theo môn (Toán 1, Toán 2, Toán 3 là một môn), đúng thứ tự trong tuần
const gomTietTheoMonTrenLuoiSDB = () => {
    let theoMon = {};
    let thu = '';
    document.querySelectorAll('#vungHienThiSoDauBai .bang-so-dau-bai-container table tbody tr').forEach(tr => {
        let oThu = tr.querySelector('td[rowspan] span');
        if (oThu && /^(Thứ|Chủ)/.test(oThu.textContent.trim())) thu = oThu.textContent.trim();
        let tenMon = window.layMonCuaDongSDB(tr);
        let mon = chuanMonPPCTSDB(tenMon);
        if (!mon) return;
        if (!theoMon[mon]) theoMon[mon] = { ten: tenMon.replace(/[0-9\(\)]/g, '').trim(), dsTiet: [] };
        theoMon[mon].dsTiet.push({ thu: thu, giaTri: docTietPPCTCuaDongSDB(tr) });
    });
    return theoMon;
};

const congTheoMonPPCTSDB = (bang) => {
    let tong = {};
    Object.keys(bang || {}).forEach(m => { let k = chuanMonPPCTSDB(m); tong[k] = (tong[k] || 0) + (parseInt(bang[m], 10) || 0); });
    return tong;
};

const dangGoDoTietPPCTSDB = () => {
    let o = document.activeElement;
    return !!(o && o.closest('td[data-loai="tiet"]') && o.dataset.tietCu !== undefined && o.value !== o.dataset.tietCu);
};

// [CẢNH BÁO TIẾN ĐỘ]: So Tiết PPCT cuối tuần của từng môn trên lưới với tổng tiết theo Khung CT đến hết tuần.
// - Tiết KT không có số nên được phép thấp hơn Khung tối đa bằng số tiết KT đã có.
// - Môn không có số trên lưới tuần này (nghỉ tiết hoặc chỉ có tiết KT) thì lấy số tiết đã ghi sổ.
// - Khối 1, 2: Tiếng Anh thiếu/thừa được bù trừ với TC TV rồi TC Toán (thiếu GV Tiếng Anh thì dạy tăng cường thay).
window.capNhatCanhBaoTienDoSDB = function() {
    let khung = document.getElementById('canhBaoTienDoSDB');
    let nguCanh = window._nguCanhLechPPCTSDB;
    if (!khung || !nguCanh || dangGoDoTietPPCTSDB()) return;

    let theoMon = gomTietTheoMonTrenLuoiSDB();
    let demTiet = congTheoMonPPCTSDB(nguCanh.demTiet);
    let dinhMuc = congTheoMonPPCTSDB(nguCanh.dinhMuc);
    let chuan = congTheoMonPPCTSDB(nguCanh.chuanLuyKe);
    let boDem = window.tinhBoDemTietPPCTTheoThuTu(nguCanh.lop, nguCanh.tuan);

    let lech = {}; // Độ lệch so với Khung, từ "it" (không tính KT) đến "nhieu" (tính cả KT)
    Object.keys(dinhMuc).forEach(mon => {
        if (chuan[mon] === undefined) return;
        let dsTiet = theoMon[mon] ? theoMon[mon].dsTiet : [];
        let soCuoi = null, soTrong = 0, soKTTuanNay = 0;
        dsTiet.forEach(t => {
            if (window.laTietKiemTraSDB(t.giaTri)) { soKTTuanNay++; return; }
            let so = parseInt(t.giaTri, 10);
            if (isNaN(so)) { soTrong++; return; }
            soCuoi = so;
            soTrong = 0;
        });
        let dem = demTiet[mon] || 0; // Gồm cả tiết KT
        if (soCuoi === null) {
            lech[mon] = { it: dem - chuan[mon], nhieu: dem - chuan[mon] };
            return;
        }
        let soKT = Math.max(0, dem - dsTiet.length - (boDem[mon] || 0)) + soKTTuanNay;
        let it = soCuoi + soTrong - chuan[mon];
        lech[mon] = { it: it, nhieu: it + soKT };
    });

    if (/^[12](?!\d)/.test(nguCanh.lop) && lech['tiếng anh']) {
        ['tc tv', 'tc toán'].forEach(monTC => {
            let ta = lech['tiếng anh'], tc = lech[monTC];
            if (!tc) return;
            [[ta, tc], [tc, ta]].forEach(([thieu, thua]) => {
                if (thieu.nhieu >= 0 || thua.nhieu <= 0) return;
                let bu = Math.min(Math.max(-thieu.nhieu, thua.it), -thieu.it, thua.nhieu);
                thieu.it += bu; thieu.nhieu += bu;
                thua.it -= bu; thua.nhieu -= bu;
            });
        });
    }

    let htmlMon = nguCanh.canhBaoAIHtml || '';
    Object.keys(lech).forEach(mon => {
        let tenMonIn = (theoMon[mon] ? theoMon[mon].ten : mon.charAt(0).toUpperCase() + mon.slice(1)).replace(/&/g, '&amp;').replace(/</g, '&lt;');
        let maxTuanChon = nguCanh.tuan;
        let doLech = lech[mon].nhieu < 0 ? lech[mon].nhieu : Math.max(0, lech[mon].it);
        if (doLech < 0) {
            htmlMon += `<span class="bg-red-100 text-red-700 font-bold px-2 py-0.5 rounded border border-red-200 shadow-xs flex items-center gap-1 text-xs whitespace-nowrap"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M19 14l-7 7m0 0l-7-7m7 7V3"></path></svg>${tenMonIn}: Thiếu ${Math.abs(doLech)} (tính đến hết tuần ${maxTuanChon})</span>`;
        } else if (doLech > 0) {
            htmlMon += `<span class="bg-orange-100 text-orange-700 font-bold px-2 py-0.5 rounded border border-orange-200 shadow-xs flex items-center gap-1 text-xs whitespace-nowrap"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 10l7-7m0 0l7 7m-7-7v18"></path></svg>${tenMonIn}: Thừa ${doLech} (tính đến hết tuần ${maxTuanChon})</span>`;
        }
    });
    let htmlMoi = htmlMon ? `<div class="mb-1.5 px-2.5 py-1 bg-white border-l-4 border-red-500 shadow-sm text-xs flex flex-col md:flex-row md:items-center gap-2 w-full"><div class="flex items-center gap-2 flex-none"><div class="p-1 bg-red-100 rounded-full"><svg class="w-4 h-4 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg></div><span class="font-extrabold text-red-700 uppercase tracking-wide text-xs">Cảnh báo Tiến độ:</span></div><div class="flex flex-wrap gap-2 flex-1">${htmlMon}</div></div>` : '';
    if (khung._htmlDaVe !== htmlMoi) {
        khung.innerHTML = htmlMoi;
        khung._htmlDaVe = htmlMoi;
    }
};

// [CẢNH BÁO LỆCH SỐ PPCT]: So Tiết PPCT đang ghi trên lưới với số theo thứ tự các tiết đã dạy. Chỉ báo, không sửa số.
// Không báo khi độ lệch đúng bằng số tiết KT đã có (KT được tính 1 số) hoặc số PPCT đã khớp Khung CT × số tuần.
window.capNhatCanhBaoLechPPCTSDB = function() {
    let khung = document.getElementById('canhBaoLechPPCTSDB');
    let nguCanh = window._nguCanhLechPPCTSDB;
    if (!khung || !nguCanh) return;
    if (dangGoDoTietPPCTSDB()) return; // Đang gõ dở số tiết -> chờ chốt

    let theoMon = gomTietTheoMonTrenLuoiSDB();
    let demTiet = congTheoMonPPCTSDB(nguCanh.demTiet); // Số tiết đã có đến hết tuần này, gồm cả tiết KT
    let dinhMuc = congTheoMonPPCTSDB(nguCanh.dinhMuc);
    let boDem = window.tinhBoDemTietPPCTTheoThuTu(nguCanh.lop, nguCanh.tuan);
    const maHoa = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

    let htmlMon = '';
    Object.keys(theoMon).forEach(mon => {
        let { ten, dsTiet } = theoMon[mon];
        let soThuTu = boDem[mon] || 0;
        let soKT = Math.max(0, (demTiet[mon] || 0) - dsTiet.length - soThuTu); // Tiết KT của các tuần trước
        let lechKhung = dinhMuc[mon] > 0 ? dinhMuc[mon] * nguCanh.tuan - (demTiet[mon] || 0) : 0;
        let dsLech = [];
        dsTiet.forEach(t => {
            if (window.laTietKiemTraSDB(t.giaTri)) { soKT++; return; }
            soThuTu++;
            let so = parseInt(t.giaTri, 10);
            if (isNaN(so) || [0, soKT, lechKhung].includes(so - soThuTu)) return;
            dsLech.push(`ghi ${so}, theo thứ tự là ${soThuTu} (${t.thu})`);
        });
        if (dsLech.length === 0) return;
        htmlMon += `<span title="${maHoa(dsLech.join('\n'))}" class="bg-amber-100 text-amber-800 font-bold px-2 py-0.5 rounded border border-amber-300 shadow-xs text-xs">${maHoa(ten)}: ${dsLech[0]}${dsLech.length > 1 ? ` và ${dsLech.length - 1} tiết khác` : ''}</span>`;
    });
    let htmlMoi = htmlMon ? `<div class="mb-1.5 px-2.5 py-1 bg-white border-l-4 border-amber-500 shadow-sm text-xs flex flex-col md:flex-row md:items-center gap-2 w-full"><span class="font-extrabold text-amber-800 uppercase tracking-wide text-xs flex-none">Lệch số tiết PPCT:</span><div class="flex flex-wrap gap-2 flex-1">${htmlMon}</div></div>` : '';
    if (khung._htmlDaVe !== htmlMoi) {
        khung.innerHTML = htmlMoi;
        khung._htmlDaVe = htmlMoi;
    }
};

// Đánh số lại Tiết PPCT (và tên bài theo PPCT) cho các tiết cùng môn phía sau dòng mốc trong tuần đang mở.
// soMoc = số PPCT của tiết thường gần nhất tính tới dòng mốc. Tiết KT không chiếm số;
// - Chọn số tay (mặc định): tịnh tiến/lùi liên tục mọi tiết sau mà người dùng sửa được, kể cả tiết đã ký; bỏ qua tiết của GV khác.
// - gomTietGvKhac = true (đặt/bỏ KT): tiết chưa ký của GV khác dạy cùng môn cũng được lùi số;
//   tiết đã ký giữ nguyên số, các tiết sau nối tiếp từ số đó.
window.danhLaiSoPPCTSauDongSDB = function(trMoc, soMoc, monGoc, khoi, gomTietGvKhac) {
    if (!trMoc) return 0;
    let monChuan = chuanMonPPCTSDB(monGoc || window.layMonCuaDongSDB(trMoc));
    let tbody = trMoc.closest('tbody');
    if (!tbody || !monChuan) return 0;
    if (!khoi) {
        let mKhoi = String(document.getElementById('chonLopSo')?.value || '').match(/\d+/);
        khoi = mKhoi ? mKhoi[0] : '';
    }
    let dsDong = Array.from(tbody.querySelectorAll('tr'));
    let dem = parseInt(soMoc, 10) || 0;
    let soDongDaDoi = 0;
    for (let i = dsDong.indexOf(trMoc) + 1; i > 0 && i < dsDong.length; i++) {
        let trSau = dsDong[i];
        let monSau = window.layMonCuaDongSDB(trSau);
        if (!monSau || chuanMonPPCTSDB(monSau) !== monChuan) continue;
        let inpTietSau = trSau.querySelector('td[data-loai="tiet"] input');
        let giaTriSau = docTietPPCTCuaDongSDB(trSau);
        if (window.laTietKiemTraSDB(giaTriSau)) continue;
        if (!gomTietGvKhac && (!inpTietSau || inpTietSau.disabled)) continue;
        if (gomTietGvKhac && (!inpTietSau || window.dongDaKyTenSDB(trSau))) {
            dem = parseInt(giaTriSau, 10) || (dem + 1); // Giữ nguyên số đã có và nối tiếp từ đó (tránh trùng số)
            continue;
        }
        dem++;

        let daDoiDongSau = false;
        if (String(inpTietSau.value).trim() !== String(dem)) {
            inpTietSau.value = dem;
            window.toMauOTietPPCTSDB(inpTietSau);
            daDoiDongSau = true;
        }
        let taTenBaiSau = trSau.querySelector('td[data-loai="tenBai"] textarea');
        if (taTenBaiSau && (!taTenBaiSau.disabled || gomTietGvKhac)) {
            let baiDayMoi = timTenBaiChuanSDB(khoi, monSau, dem);
            if (baiDayMoi !== '' && taTenBaiSau.value !== baiDayMoi) {
                taTenBaiSau.value = baiDayMoi;
                taTenBaiSau.style.height = 'auto';
                taTenBaiSau.style.height = (taTenBaiSau.scrollHeight) + 'px';
                daDoiDongSau = true;
            }
        }
        if (daDoiDongSau) {
            coThayDoiChuaLuu_SDB = true;
            danhDauDongThayDoi(trSau);
            if (typeof window.capNhatMauChuDongDaKy === 'function') window.capNhatMauChuDongDaKy(trSau);
            soDongDaDoi++;
        }
    }
    return soDongDaDoi;
};

// [GÕ SỐ TIẾT PPCT]: Gõ số vào ô Tiết -> danh sách nhảy tới bài đó; Enter hoặc rời ô -> chốt như khi chọn trong danh sách
window.thuocTinhNhapTietPPCTSDB = function(khoi, monAnToan) {
    return `inputmode="numeric" maxlength="3" autocomplete="off" onfocus="this.dataset.tietCu = this.value; this.select();" ` +
        `oninput="goSoTietPPCTSDB(this, '${khoi}', '${monAnToan}')" onchange="chotSoTietPPCTSDB(this, '${khoi}', '${monAnToan}')" ` +
        `onkeydown="if (event.key === 'Enter') { event.preventDefault(); this.blur(); }"`;
};

function ganOTietDangNhapSDB(inp, khoi, mon) {
    let tr = inp.closest('tr');
    trangThaiKhungPPCT.inputTiet = inp;
    trangThaiKhungPPCT.khoi = String(khoi || '').trim();
    trangThaiKhungPPCT.mon = String(mon || '').trim();
    trangThaiKhungPPCT.inputTenBai = tr ? tr.querySelector('td[data-loai="tenBai"] textarea') : null;
}

function goSoTietPPCTSDB(inp, khoi, mon) {
    if (window.laTietKiemTraSDB(inp.dataset.tietCu) && window.dongDaKyTenSDB(inp.closest('tr'))) {
        inp.value = inp.dataset.tietCu;
        alert(window.THONG_BAO_KT_DA_KY_SDB);
        return;
    }
    let so = /^\d+$/.test(inp.value.trim()) ? parseInt(inp.value, 10) : 0;
    if (so < 1) return;
    ganOTietDangNhapSDB(inp, khoi, mon);
    veGiaoDienKhungTruot(inp, khoi, mon, so, so, so + 10);
}

function chotSoTietPPCTSDB(inp, khoi, mon) {
    let giaTriCu = String(inp.dataset.tietCu || '').trim();
    let giaTriMoi = inp.value.trim().toUpperCase();
    inp.value = giaTriCu; // Trả lại giá trị cũ để các hàm chọn bên dưới tự kiểm tra tiết KT/đã ký
    ganOTietDangNhapSDB(inp, khoi, mon);
    if (giaTriMoi === giaTriCu.toUpperCase()) {
        dongKhungTruotPPCT();
    } else if (window.laTietKiemTraSDB(giaTriMoi)) {
        chonTietKiemTraSDB();
    } else if (/^\d+$/.test(giaTriMoi) && parseInt(giaTriMoi, 10) > 0) {
        let so = parseInt(giaTriMoi, 10);
        let tenBai = timTenBaiChuanSDB(trangThaiKhungPPCT.khoi, trangThaiKhungPPCT.mon, so);
        // Môn có PPCT mà không có tiết này -> nhiều khả năng gõ nhầm; môn không có PPCT (Thư viện, TC...) thì nhận số tự do
        if (!tenBai && timTenBaiChuanSDB(trangThaiKhungPPCT.khoi, trangThaiKhungPPCT.mon, 1)) {
            dongKhungTruotPPCT();
            window.hienThongBaoNoiHeThong(`Tiết ${so} không có trong PPCT môn ${mon}. Đã giữ lại số cũ.`, 'loi');
        } else {
            chonMucPPCT(so, tenBai || 'Chưa có dữ liệu bài dạy');
        }
    } else {
        dongKhungTruotPPCT();
        window.hienThongBaoNoiHeThong('Tiết PPCT phải là số từ 1 trở lên (hoặc KT). Đã giữ lại số cũ.', 'loi');
    }
}

// Bấm mục "Đặt là tiết kiểm tra" / "Bỏ tiết kiểm tra" trong khung chọn Tiết PPCT
function chonTietKiemTraSDB(event) {
    if (event) event.stopPropagation();
    let inp = trangThaiKhungPPCT.inputTiet;
    let tr = inp ? inp.closest('tr') : null;
    if (!inp || !tr || inp.disabled) { dongKhungTruotPPCT(); return; }
    if (window.dongDaKyTenSDB(tr)) {
        alert(window.THONG_BAO_KT_DA_KY_SDB);
        dongKhungTruotPPCT();
        return;
    }

    let khoi = trangThaiKhungPPCT.khoi || '';
    let mon = trangThaiKhungPPCT.mon || window.layMonCuaDongSDB(tr);
    let taTenBai = trangThaiKhungPPCT.inputTenBai;
    let tenBaiCu = taTenBai ? String(taTenBai.value || '').trim() : '';
    let soMoc;

    if (!window.laTietKiemTraSDB(inp.value)) {
        // Đặt tiết KT: gợi ý tên bài "Kiểm tra" (GV sửa lại được), không ghi đè tên bài GV tự gõ
        let baiTheoSoCu = inp.value ? timTenBaiChuanSDB(khoi, mon, inp.value) : '';
        inp.value = 'KT';
        if (taTenBai && !taTenBai.disabled && (tenBaiCu === '' || tenBaiCu === baiTheoSoCu)) taTenBai.value = 'Kiểm tra';
        soMoc = window.laySoPPCTTruocDongSDB(tr);
    } else {
        // Bỏ tiết KT: trả về số kế tiếp sau tiết thường liền trước
        soMoc = window.laySoPPCTTruocDongSDB(tr) + 1;
        inp.value = soMoc;
        let baiPPCT = timTenBaiChuanSDB(khoi, mon, soMoc);
        if (taTenBai && !taTenBai.disabled && baiPPCT !== '' && (tenBaiCu === '' || /^kiểm tra/i.test(tenBaiCu))) taTenBai.value = baiPPCT;
    }
    inp.dataset.tietCu = inp.value;
    window.toMauOTietPPCTSDB(inp);
    if (taTenBai) {
        taTenBai.style.height = 'auto';
        taTenBai.style.height = (taTenBai.scrollHeight) + 'px';
    }
    coThayDoiChuaLuu_SDB = true;
    danhDauDongThayDoi(tr);
    if (typeof window.capNhatMauChuDongDaKy === 'function') window.capNhatMauChuDongDaKy(tr);
    window.danhLaiSoPPCTSauDongSDB(tr, soMoc, mon, khoi, true);
    if (typeof capNhatThongKeSDBTrenLuoi === 'function') capNhatThongKeSDBTrenLuoi();
    dongKhungTruotPPCT();
}

function chonMucChuKy(tenGv, event) {
    if (event) {
        event.preventDefault(); 
        event.stopPropagation();
    }
    if (trangThaiKhungChuKy.inputChuKy) {
        trangThaiKhungChuKy.inputChuKy.value = tenGv;
        coThayDoiChuaLuu_SDB = true; 
        
        // [NÂNG CẤP]: Gắn cờ và biểu tượng khi chọn chữ ký
        danhDauDongThayDoi(trangThaiKhungChuKy.inputChuKy.closest('tr'));
        
        let ev = new Event('input', { bubbles: true});
        trangThaiKhungChuKy.inputChuKy.dispatchEvent(ev);
        
        // Hủy mờ sau khi chọn xong và cập nhật màu đen rõ nét cho dòng đã ký
        trangThaiKhungChuKy.inputChuKy.classList.remove('text-slate-400', 'opacity-60');
        if (typeof window.capNhatMauChuDongDaKy === 'function') {
            window.capNhatMauChuDongDaKy(trangThaiKhungChuKy.inputChuKy.closest('tr'));
        }
    }
    dongKhungTruotChuKy();
}

function xuatWordSoDauBai() {
    let vungHienThi = document.getElementById('vungHienThiSoDauBai');
    if (!vungHienThi || vungHienThi.innerText.includes('Vui lòng chọn')) return alert("Không có dữ liệu để xuất!");

    let tuanChon = document.getElementById('chonTuanSo').value;
    let lopChon = document.getElementById('chonLopSo').value;

    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let madinhdanhGV = maGvDangNhapHeThong || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
    let quyenQuanTri = coToanQuyenSDB || (theChotQuyen ? (theChotQuyen.getAttribute('data-quantri') === 'true' || theChotQuyen.getAttribute('data-quantri') === true) : false);
    
    let coQuyenTaiXuong = quyenQuanTri;
    if (!coQuyenTaiXuong && madinhdanhGV) {
        let maGvDangNhapLC = window.chuanHoaDinhDanhGiaoVien(madinhdanhGV);
        let tkbTuanNay = duLieuTKBGopDaMap.filter(d => String(d['Tuần']).trim() === tuanChon && String(d['Mã Lớp']).trim().toUpperCase() === lopChon.toUpperCase());
        
        coQuyenTaiXuong = tkbTuanNay.some(dong => {
            let monHoc = String(dong['Môn Học']).trim();
            if (monHoc === '') return false;
            let gvTkb = window.chuanHoaDinhDanhGiaoVien(dong['Mã GV']);
            let tapHopGvTkb = gvTkb.split(/[,;&]/).map(g => g.trim());
            return tapHopGvTkb.includes(maGvDangNhapLC);
        });
    }

    if (!coQuyenTaiXuong) {
        return alert("Từ chối truy cập: Đồng chí không có tiết dạy tại lớp này nên không được cấp quyền xuất Sổ đầu bài!");
    }

    // Xuất .docx vừa khổ A4: 1 trang dọc hoặc 2 trang ngang, không ngắt giữa ngày (XuatSoDauBaiVuaTrang.js)
    if (!window.XuatSoDauBaiVuaTrang) return alert("Chưa tải được mô-đun xuất Word. Vui lòng tải lại trang.");
    window.XuatSoDauBaiVuaTrang.xuatWord(`SoDauBai_Lop${lopChon}_Tuan${tuanChon.replace(/\D/g,'')}.docx`)
        .catch(loi => { console.error(loi); alert("Có lỗi khi tạo tệp Word: " + (loi && loi.message ? loi.message : loi)); });
}

async function xuatExcelSoDauBai() {
    let vungHienThi = document.getElementById('vungHienThiSoDauBai');
    if (!vungHienThi || vungHienThi.innerText.includes('Vui lòng chọn')) return alert("Không có dữ liệu để xuất!");

    let tuanChon = document.getElementById('chonTuanSo').value;
    let lopChon = document.getElementById('chonLopSo').value;

    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let madinhdanhGV = maGvDangNhapHeThong || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
    let quyenQuanTri = coToanQuyenSDB || (theChotQuyen ? (theChotQuyen.getAttribute('data-quantri') === 'true' || theChotQuyen.getAttribute('data-quantri') === true) : false);
    
    let coQuyenTaiXuong = quyenQuanTri;
    if (!coQuyenTaiXuong && madinhdanhGV) {
        let maGvDangNhapLC = window.chuanHoaDinhDanhGiaoVien(madinhdanhGV);
        let tkbTuanNay = duLieuTKBGopDaMap.filter(d => String(d['Tuần']).trim() === tuanChon && String(d['Mã Lớp']).trim().toUpperCase() === lopChon.toUpperCase());
        
        coQuyenTaiXuong = tkbTuanNay.some(dong => {
            let monHoc = String(dong['Môn Học']).trim();
            if (monHoc === '') return false;
            let gvTkb = window.chuanHoaDinhDanhGiaoVien(dong['Mã GV']);
            let tapHopGvTkb = gvTkb.split(/[,;&]/).map(g => g.trim());
            return tapHopGvTkb.includes(maGvDangNhapLC);
        });
    }

    if (!coQuyenTaiXuong) {
        return alert("Từ chối truy cập: Đồng chí không có tiết dạy tại lớp này nên không được cấp quyền xuất Sổ đầu bài!");
    }

    try {
        if (!window.XuatSoDauBaiVuaTrang) return alert("Chưa tải được mô-đun xuất Excel. Vui lòng tải lại trang.");
        const huongIn = await window.XuatSoDauBaiVuaTrang.hoiHuongIn();
        if (!huongIn) return;
        await window.XuatSoDauBaiVuaTrang.napExcelJS();

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('SO_DAU_BAI');

        // Sheet chính vừa khổ A4: 1 trang dọc hoặc 2 trang ngang, ngắt trang giữa các ngày (XuatSoDauBaiVuaTrang.js)
        const duLieuXuat = window.XuatSoDauBaiVuaTrang.thuThapDuLieu();
        if (!duLieuXuat) return alert("Không có dữ liệu để xuất!");
        const boCucExcel = window.XuatSoDauBaiVuaTrang.lapBoCuc(duLieuXuat, 'excel', huongIn);
        window.XuatSoDauBaiVuaTrang.dungSheetSoDauBai(worksheet, duLieuXuat, boCucExcel);

        // NÂNG CẤP: Tạo thêm Sheet 2 (CHI_TIET_CHUYEN_CAN) đồng bộ danh sách học sinh vắng cho công tác kiểm soát
        let dsChiTietExcel = [];
        let thuEx = '', ngayEx = '';
        document.querySelectorAll('#vungHienThiSoDauBai .bang-so-dau-bai-container table tbody tr').forEach(tr => {
            let cellThu = tr.querySelector('td[rowspan]');
            if (cellThu) {
                let pThu = cellThu.innerText.split('\n');
                thuEx = (pThu[0] || '').trim();
                ngayEx = pThu.length > 1 ? pThu[1].trim() : '';
            }
            let tdCC = tr.querySelector('td[data-loai="chuyenCan"]');
            let rawCT = tdCC ? tdCC.getAttribute('data-chitiet-cc') : null;
            let ct = null;
            if (rawCT) { try { ct = JSON.parse(decodeURIComponent(rawCT)); } catch(e) {} }
            if (ct && ct.tongSiSo > 0) {
                let buoiEx = tr.getAttribute('data-buoi') || '';
                let tietEx = tr.querySelector('td[data-loai="tietSDB"]')?.innerText.trim() || '';
                let monEx = '';
                let tdM = tr.querySelector('td[data-loai="mon"]');
                if (tdM) { for (let nd of tdM.childNodes) { if (nd.nodeType === 3) monEx += nd.textContent; } }
                let tdCK = tr.querySelector('td[data-loai="chuKy"]');
                let inpCK = tdCK ? tdCK.querySelector('input, textarea') : null;
                let gvEx = inpCK ? inpCK.value.trim() : (tdCK ? tdCK.innerText.trim() : '');
                dsChiTietExcel.push([
                    thuEx, ngayEx, buoiEx, tietEx, monEx.trim(),
                    ct.tongSiSo, ct.coMat, ct.vangCoPhep || 0, ct.vangKhongPhep || 0,
                    Array.isArray(ct.dsVangCoPhep) ? ct.dsVangCoPhep.join(', ') : '',
                    Array.isArray(ct.dsVangKhongPhep) ? ct.dsVangKhongPhep.join(', ') : '',
                    gvEx
                ]);
            }
        });

        if (dsChiTietExcel.length > 0) {
            const wsDD = workbook.addWorksheet('CHI_TIET_CHUYEN_CAN');
            let rTitle = wsDD.addRow([`CHI TIẾT SĨ SỐ & HỌC SINH VẮNG - LỚP ${lopChon} - TUẦN ${tuanChon.replace(/\D/g,'')}`]);
            rTitle.font = { name: 'Times New Roman', size: 14, bold: true };
            wsDD.mergeCells('A1:L1');
            rTitle.alignment = { horizontal: 'center', vertical: 'middle' };

            let rHead = wsDD.addRow([
                'Thứ', 'Ngày', 'Buổi', 'Tiết', 'Môn Học', 'Tổng Sĩ Số',
                'Có Mặt', 'Vắng Có Phép', 'Vắng Không Phép',
                'Tên HS Vắng (Có Phép)', 'Tên HS Vắng (Không Phép)', 'Giáo Viên Dạy'
            ]);
            rHead.font = { name: 'Times New Roman', size: 12, bold: true };
            rHead.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
            rHead.eachCell(c => {
                c.border = { top: {style:'thin'}, left: {style:'thin'}, bottom: {style:'thin'}, right: {style:'thin'} };
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
            });

            dsChiTietExcel.forEach(arrRow => {
                let r = wsDD.addRow(arrRow);
                r.font = { name: 'Times New Roman', size: 12 };
                r.eachCell({ includeEmpty: true }, (c, colIdx) => {
                    c.border = { top: {style:'thin'}, left: {style:'thin'}, bottom: {style:'thin'}, right: {style:'thin'} };
                    c.alignment = { vertical: 'middle', horizontal: [1,2,3,4,6,7,8,9].includes(colIdx) ? 'center' : 'left', wrapText: true };
                    if (colIdx === 2) c.numFmt = '@';
                });
            });

            [10, 13, 10, 7, 18, 12, 10, 14, 16, 28, 28, 20].forEach((w, idx) => {
                wsDD.getColumn(idx + 1).width = w;
            });
        }

        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `SoDauBai_Lop${lopChon}_Tuan${tuanChon.replace(/\D/g,'')}.xlsx`;
        link.click();

    } catch (loi) {
        console.error(loi);
        alert("Có lỗi khi tạo tệp Excel!");
    }
}

// =========================================================================
// [NÂNG CẤP]: THUẬT TOÁN LỌC DANH SÁCH LỚP THEO TUẦN HỌC & PHÂN CÔNG TKB
// - Khi giáo viên được phân công TKB dạy những lớp nào thì hộp chọn Lớp chỉ hiển thị những lớp đó.
// - Những lớp không được phân quyền dạy thì ẩn hoàn toàn khỏi hộp chọn.
// - Khi chuyển sang tuần cũ (lịch sử từ sh DATA_TKB), tự động lọc tương ứng theo phân công của tuần đó.
// =========================================================================
window.layDanhSachLopDuocDayTheoTuanSDB = function(tuanChon) {
    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let madinhdanhGV = maGvDangNhapHeThong || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
    let emailDangNhapLC = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc)
        ? String(window.dinhDanhGiaoVienToanCuc).trim().toLowerCase()
        : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc) ? String(window.emailGiaoVienToanCuc).trim().toLowerCase() : '');
    let nguonHV = (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu)
        ? window.thongSoHocVu
        : ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu) ? thongSoHocVu : null);

    // Kiểm tra quyền Quản trị viên (Admin) & Ban Giám Hiệu (những người được cấp quyền Khóa Sổ đầu bài)
    let laAdminTheoDanhSach = false;
    if (emailDangNhapLC) {
        if (emailDangNhapLC === 'tulieuhopthanh@gmail.com') laAdminTheoDanhSach = true;
        else if (nguonHV && Array.isArray(nguonHV.DANH_SACH_QUAN_TRI)) {
            laAdminTheoDanhSach = nguonHV.DANH_SACH_QUAN_TRI.some(ad => {
                let adLC = String(ad || '').trim().toLowerCase();
                return adLC !== '' && (adLC === emailDangNhapLC || (madinhdanhGV && adLC === String(madinhdanhGV).trim().toLowerCase()));
            });
        }
    }

    let quyenQuanTri = Boolean(
        coToanQuyenSDB ||
        laAdminTheoDanhSach ||
        (theChotQuyen && (theChotQuyen.getAttribute('data-quantri') === 'true' || theChotQuyen.getAttribute('data-quantri') === true)) ||
        (typeof quyenSuaChua !== 'undefined' && quyenSuaChua === true) ||
        (typeof window.quyenSuaChua !== 'undefined' && window.quyenSuaChua === true)
    );

    let quyenBGH = Boolean(
        quyenQuanTri ||
        quyenKhoaSdbServer ||
        (theChotQuyen && theChotQuyen.getAttribute('data-quyenkhoasdb') === 'true') ||
        (typeof quyenChiTiet !== 'undefined' && quyenChiTiet && Array.isArray(quyenChiTiet.nut) && quyenChiTiet.nut.includes('btnKhoaSoDauBai')) ||
        (typeof window.quyenChiTiet !== 'undefined' && window.quyenChiTiet && Array.isArray(window.quyenChiTiet.nut) && window.quyenChiTiet.nut.includes('btnKhoaSoDauBai'))
    );

    // Nhưng nếu trên giao diện đã định danh rõ ràng một Mã Giáo viên cụ thể (VD: "Lâm A1") mà người đó KHÔNG nằm trong DANH_SACH_QUAN_TRI (hoặc coToanQuyenSDB === false),
    // hoặc ngay cả khi tài khoản có quyền nhưng đang đóng vai trò Giáo viên có Mã GV trên TKB mà bạn muốn lọc đúng theo Mã GV (trừ khi thực sự là Admin hệ thống):
    let daDangNhap = (emailDangNhapLC !== '') || (madinhdanhGV !== '');
    let tuanSo = tuanChon ? (parseInt(String(tuanChon).replace(/\D/g, ''), 10) || 0) : 0;

    const sapXepTenLop = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true, sensitivity: 'base' });
    const nguonTkbHopNhat = [
        ...(Array.isArray(duLieuTKBGopDaMap) ? duLieuTKBGopDaMap : []),
        ...(mapTkbToanTapToanCuc && typeof mapTkbToanTapToanCuc === 'object' ? Object.values(mapTkbToanTapToanCuc) : [])
    ];

    // 1. Nếu chưa đăng nhập, hoặc thuộc nhóm Admin / BGH (có quyền Khóa sổ): hiển thị đầy đủ các lớp không lọc
    if (!daDangNhap || quyenBGH) {
        let tapHopTatCaLop = new Set();
        nguonTkbHopNhat.forEach(dong => {
            let t = dong._tuanSo !== undefined ? dong._tuanSo : (parseInt(String(dong['Tuần'] || '').replace(/\D/g, ''), 10) || 0);
            let lop = String(dong['Mã Lớp'] || '').trim().toUpperCase();
            if (lop && (!tuanSo || t === tuanSo)) tapHopTatCaLop.add(lop);
        });
        if (nguonHV && Array.isArray(nguonHV.DANH_SACH_LOP)) {
            nguonHV.DANH_SACH_LOP.forEach(l => {
                let lop = String(l || '').trim().toUpperCase();
                if (lop) tapHopTatCaLop.add(lop);
            });
        }
        return Array.from(tapHopTatCaLop).sort(sapXepTenLop);
    }

    if (!madinhdanhGV || String(madinhdanhGV).includes('@')) return [];
    let maGvDangNhapLC = window.chuanHoaDinhDanhGiaoVien(madinhdanhGV);
    if (!maGvDangNhapLC) return [];

    // 2. Giáo viên thường: lọc đúng các lớp được phân công dạy trong tuần đang chọn (từ TKB_HIEN_TAI & DATA_TKB)
    let tapHopLopDuocDay = new Set();
    nguonTkbHopNhat.forEach(dong => {
        let t = dong._tuanSo !== undefined ? dong._tuanSo : (parseInt(String(dong['Tuần'] || '').replace(/\D/g, ''), 10) || 0);
        if (tuanSo > 0 && t !== tuanSo) return;
        let lop = String(dong['Mã Lớp'] || '').trim().toUpperCase();
        let mon = String(dong['Môn Học'] || '').trim();
        let gv = window.chuanHoaDinhDanhGiaoVien(dong['Mã GV']);
        if (!lop || !mon || mon === '--' || mon === '---' || !gv) return;

        let tapHopGvTkb = gv.split(/[,;&]/).map(g => g.trim()).filter(Boolean);
        if (tapHopGvTkb.includes(maGvDangNhapLC)) {
            tapHopLopDuocDay.add(lop);
        }
    });

    return Array.from(tapHopLopDuocDay).sort(sapXepTenLop);
};

// Thông báo khi không có lớp nào để chọn: phân biệt "chưa nhận diện được Mã GV" với "tuần này không có tiết"
window.taoThongBaoKhongCoLopSDB = function(tuanChon) {
    let tuanSo = String(tuanChon || '').replace(/\D/g, '');
    let theChot = document.getElementById('theChotQuyenSDB');
    let maGv = String(maGvDangNhapHeThong || (theChot ? theChot.getAttribute('data-madinhdanh') || '' : '')).trim();
    let emailDn = String((typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc) ? window.dinhDanhGiaoVienToanCuc : (window.emailGiaoVienToanCuc || '')).trim();
    if (!maGv || maGv.includes('@')) {
        let tk = emailDn ? ` <b>${emailDn.replace(/[<>&"]/g, '')}</b>` : '';
        return `<div class="p-6 text-center"><p class="py-8 text-red-600 font-bold text-base">⚠️ Chưa nhận diện được Mã giáo viên của tài khoản${tk}.<br><span class="text-sm font-semibold text-slate-600">Email đăng nhập chưa trùng "Hộp thư điện tử" trong Danh mục giáo viên. Vui lòng báo quản trị viên kiểm tra lại email của đồng chí. Sau khi quản trị sửa xong, đồng chí đăng xuất rồi đăng nhập lại (hoặc nhấn Ctrl+F5).</span></p></div>`;
    }
    return `<div class="p-6 text-center"><p class="py-8 text-orange-600 font-bold text-base">⚠️ Đồng chí (Mã GV: ${maGv.replace(/[<>&"]/g, '')}) không có tiết phân công giảng dạy ở Tuần ${tuanSo} (theo dữ liệu Thời khóa biểu).</p></div>`;
};

// Người dùng tự chọn lớp -> không còn là lớp tự động chọn (không bị ghi đè bởi lớp ưu tiên)
document.addEventListener('change', function(e) {
    if (e && e.target && e.target.id === 'chonLopSo') window._lopTuDongChonSDB = '';
});

// Hàm cập nhật lại hộp chọn Lớp (#chonLopSo) mỗi khi chọn Tuần hoặc đổi tài khoản đăng nhập
window.capNhatDanhSachLopTheoTuanSDB = function(tuanChon) {
    let elementTuan = document.getElementById('chonTuanSo');
    let elementLop = document.getElementById('chonLopSo');
    if (!elementLop) return [];

    let tuanDangXet = (tuanChon !== undefined && tuanChon !== null) ? tuanChon : (elementTuan ? elementTuan.value : '');
    let giaTriLopCu = elementLop.value ? String(elementLop.value).trim().toUpperCase() : '';

    let mangLop = window.layDanhSachLopDuocDayTheoTuanSDB(tuanDangXet);

    let chonLopHtml = `<option value="" disabled selected>-- Chọn Lớp --</option>` +
        mangLop.map(l => `<option value="${l}">Lớp ${l}</option>`).join('');

    elementLop.disabled = false;
    elementLop.innerHTML = chonLopHtml;

    // Nếu lớp đang chọn trước đó vẫn nằm trong danh sách lớp được dạy ở tuần mới thì giữ nguyên;
    // Nếu không có quyền dạy lớp cũ ở tuần này, tự động chọn lớp đầu tiên được phân công (hoặc để trống nếu không có lớp nào)
    // [ƯU TIÊN LỚP ĐƯỢC PHÂN CÔNG DẠY]: Tài khoản BGH/Admin xem được nhiều lớp nhưng nếu có tiết dạy ở lớp nào trong tuần
    // thì khi mở Sổ đầu bài ưu tiên hiển thị lớp đó (lớp do người dùng tự chọn thì luôn được giữ nguyên).
    let lopToiDayUuTien = '';
    let maToiUuTien = '';
    try {
        let maToi = window.chuanHoaDinhDanhGiaoVien(maGvDangNhapHeThong || '');
        maToiUuTien = maToi;
        if (maToi && !String(maGvDangNhapHeThong).includes('@') && mangLop.length > 0) {
            let tuanSoUT = parseInt(String(tuanDangXet || '').replace(/\D/g, '') || '0', 10) || 0;
            let nguonUT = [...(Array.isArray(duLieuTKBGopDaMap) ? duLieuTKBGopDaMap : []),
                ...(mapTkbToanTapToanCuc && typeof mapTkbToanTapToanCuc === 'object' ? Object.values(mapTkbToanTapToanCuc) : [])];
            const hom = new Date();
            const homNay = String(hom.getDate()).padStart(2, '0') + '/' + String(hom.getMonth() + 1).padStart(2, '0') + '/' + hom.getFullYear();
            const chuanNgay = (n) => {
                let m = String(n || '').match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
                return m ? (m[1].padStart(2, '0') + '/' + m[2].padStart(2, '0') + '/' + m[3]) : '';
            };
            // Các tiết của tôi trong tuần (loại trùng theo thứ-buổi-tiết-lớp)
            let tietCuaToi = [], daThay = new Set();
            nguonUT.forEach(dong => {
                let t = dong._tuanSo !== undefined ? dong._tuanSo : (parseInt(String(dong['Tuần'] || '').replace(/\D/g, ''), 10) || 0);
                if (tuanSoUT > 0 && t !== tuanSoUT) return;
                let mon = String(dong['Môn Học'] || '').trim();
                if (!mon || mon === '--' || mon === '---') return;
                let dsGv = window.chuanHoaDinhDanhGiaoVien(dong['Mã GV'] || '').split(/[,;&]/).map(g => g.trim()).filter(Boolean);
                if (!dsGv.includes(maToi)) return;
                let lop = String(dong['Mã Lớp'] || '').trim().toUpperCase();
                if (!lop || !mangLop.includes(lop)) return;
                let thu = String(dong['Thứ'] || '').trim().toLowerCase();
                let buoi = String(dong['Buổi'] || '').trim().toLowerCase() === 'sáng' ? 0 : 1;
                let tiet = parseInt(String(dong['Tiết'] || '').replace(/\D/g, ''), 10) || 0;
                let khoaT = thu + '|' + buoi + '|' + tiet + '|' + lop;
                if (daThay.has(khoaT)) return;
                daThay.add(khoaT);
                tietCuaToi.push({ lop: lop, thu: thu, buoi: buoi, tiet: tiet, ngay: chuanNgay(dong['Ngày']),
                    thuOrder: window.tinhTimelineKeySDB ? window.tinhTimelineKeySDB({ 'Thứ': dong['Thứ'] }) : 0 });
            });
            const daKyTiet = (x) => {
                let d = (Array.isArray(duLieuTKBGopDaMap) ? duLieuTKBGopDaMap : []).find(r2 =>
                    (r2._tuanSo !== undefined ? r2._tuanSo : (parseInt(String(r2['Tuần'] || '').replace(/\D/g, ''), 10) || 0)) === tuanSoUT &&
                    String(r2['Mã Lớp'] || '').trim().toUpperCase() === x.lop &&
                    String(r2['Thứ'] || '').trim().toLowerCase() === x.thu &&
                    ((String(r2['Buổi'] || '').trim().toLowerCase() === 'sáng') ? 0 : 1) === x.buoi &&
                    (parseInt(String(r2['Tiết'] || '').replace(/\D/g, ''), 10) || 0) === x.tiet);
                return !!(d && String(d['ChuKy_Thuc'] || '').trim() !== '');
            };
            const sapXepTiet = (a2, b2) => (a2.thuOrder - b2.thuOrder) || (a2.buoi - b2.buoi) || (a2.tiet - b2.tiet);
            // 1. Có tiết dạy trong ngày hôm nay: lớp có tiết đầu tiên; lớp đã ký xong thì chuyển sang lớp kế tiếp trong ngày
            let tietHomNay = tietCuaToi.filter(x => x.ngay === homNay).sort(sapXepTiet);
            if (tietHomNay.length > 0) {
                let thuTuLop = [];
                tietHomNay.forEach(x => { if (!thuTuLop.includes(x.lop)) thuTuLop.push(x.lop); });
                let lopChuaKy = thuTuLop.find(l => tietHomNay.filter(x => x.lop === l).some(x => !daKyTiet(x)));
                lopToiDayUuTien = lopChuaKy || thuTuLop[0];
            } else if (tietCuaToi.length > 0) {
                // 2. Hôm nay không có tiết (hoặc đang xem tuần khác): lớp có tiết sớm nhất trong tuần
                lopToiDayUuTien = tietCuaToi.slice().sort(sapXepTiet)[0].lop;
            }
        }
    } catch (eUuTien) {}
    // Lớp đang chọn là lớp do hệ thống tự chọn từ trước khi biết tài khoản (hoặc của tài khoản khác) -> cho phép chọn lại theo phân công
    let lopCuLaTuDong = !!giaTriLopCu && window._lopTuDongChonSDB === giaTriLopCu && window._lopTuDongTheoMaSDB !== maToiUuTien;
    if (giaTriLopCu && mangLop.includes(giaTriLopCu) && !(lopCuLaTuDong && lopToiDayUuTien && lopToiDayUuTien !== giaTriLopCu)) {
        elementLop.value = giaTriLopCu;
    } else if (mangLop.length > 0 && tuanDangXet) {
        elementLop.value = lopToiDayUuTien || mangLop[0];
        window._lopTuDongChonSDB = elementLop.value;
        window._lopTuDongTheoMaSDB = maToiUuTien;
    } else {
        elementLop.value = '';
    }

    let inLop = document.getElementById('input_chonLopSo');
    if (inLop) {
        inLop.disabled = false;
        inLop.classList.remove('cursor-wait');
    }

    if (typeof window.dongBoHienThiTuSelect === 'function') {
        window.dongBoHienThiTuSelect('chonLopSo');
    }

    // [CHỐNG LƯỚI CŨ TỒN ĐỌNG]: Nếu trên màn hình đang còn lưới của một lớp mà tài khoản hiện tại không còn quyền (vd: vừa đăng nhập,
    // email chưa nhận diện / không có tiết dạy) thì xoá lưới đó, hiện thông báo thay vì để người dùng nhìn thấy lưới không đúng quyền.
    try {
        let vungLuoiCu = document.getElementById('vungHienThiSoDauBai');
        let coLuoiTrenManHinh = !!(vungLuoiCu && vungLuoiCu.querySelector('.bang-so-dau-bai-container'));
        if (coLuoiTrenManHinh && (!elementLop.value || (giaTriLopCu && elementLop.value !== giaTriLopCu))) {
            if (!elementLop.value) {
                vungLuoiCu.innerHTML = (mangLop.length === 0)
                    ? window.taoThongBaoKhongCoLopSDB(tuanDangXet)
                    : `<div class="p-4"><p class="text-center py-10 text-slate-500 font-bold">Vui lòng chọn Lớp học được phân công dạy ở Tuần ${String(tuanDangXet).replace(/\D/g, '')} để xem Sổ đầu bài.</p></div>`;
            } else if (!window._dangVeLaiLuoiTheoQuyenSDB && typeof thucThiKetXuatSoDauBaiLenLuoi === 'function') {
                window._dangVeLaiLuoiTheoQuyenSDB = true;
                try { thucThiKetXuatSoDauBaiLenLuoi(); } finally { window._dangVeLaiLuoiTheoQuyenSDB = false; }
            }
        }
    } catch (eLuoiCu) {}

    return mangLop;
};

function napDropdownSoDauBai() {
    let tapHopTuan = new Set();
    if (Array.isArray(window.dsTuanCoDuLieuSDB)) {
        window.dsTuanCoDuLieuSDB.forEach(t => { if (t) tapHopTuan.add(String(t)); });
    }
    duLieuTKBGopDaMap.forEach(dong => {
        if (dong['Tuần']) tapHopTuan.add(String(dong['Tuần']).trim());
    });

    // Thuật toán sắp xếp tuần giảm dần (từ tuần lớn nhất đến tuần nhỏ nhất)
    let mangTuan = Array.from(tapHopTuan).sort((a, b) => parseInt(b.replace(/\D/g,'')) - parseInt(a.replace(/\D/g,'')));
    let chonTuanHtml = `<option value="" disabled selected>-- Chọn Tuần --</option>` + mangTuan.map(t => `<option value="${t}">Tuần ${t.replace(/\D/g,'')}</option>`).join('');

    let elementTuan = document.getElementById('chonTuanSo');
    let elementLop = document.getElementById('chonLopSo');
    
    // BẢO VỆ GIÁ TRỊ: Lưu lại giá trị đang chọn trước khi làm mới danh sách HTML
    let giaTriTuanCu = elementTuan ? elementTuan.value : null;

    if (elementTuan) {
        elementTuan.disabled = false;
        elementTuan.innerHTML = chonTuanHtml;
        if (giaTriTuanCu && mangTuan.includes(giaTriTuanCu)) {
            elementTuan.value = giaTriTuanCu;
        } else if (mangTuan.length > 0) {
            elementTuan.value = mangTuan[0];
        }
    }

    // Lọc danh sách lớp theo đúng phân công TKB của tuần đang chọn (hoặc toàn bộ các tuần nếu chưa chọn tuần)
    let tuanHienTai = elementTuan ? elementTuan.value : '';
    window.capNhatDanhSachLopTheoTuanSDB(tuanHienTai);

    let inTuan = document.getElementById('input_chonTuanSo');
    let inLop = document.getElementById('input_chonLopSo');
    if (inTuan) { inTuan.disabled = false; inTuan.classList.remove('cursor-wait'); }
    if (inLop) { inLop.disabled = false; inLop.classList.remove('cursor-wait'); }

    nangCapSelectThanhInput('chonTuanSo', 'Chọn Tuần...');
    nangCapSelectThanhInput('chonLopSo', 'Chọn Lớp...');

    // ĐỒNG BỘ GIAO DIỆN: Ép thẻ Input hiển thị lại đúng chữ dựa trên value vừa phục hồi
    if (typeof dongBoHienThiTuSelect === 'function') {
        dongBoHienThiTuSelect('chonTuanSo');
        dongBoHienThiTuSelect('chonLopSo');
    }

    let vungHienThi = document.getElementById('vungHienThiSoDauBai');
    if (vungHienThi && (!elementTuan || !elementTuan.value || !elementLop || !elementLop.value)) {
        vungHienThi.innerHTML = `<div class="p-4"><p class="text-center py-10 text-slate-500 font-bold">Vui lòng chọn Tuần và Lớp để xem Sổ đầu bài.</p></div>`;
    } else if (elementTuan && elementTuan.value && elementLop && elementLop.value) {
        tuanTruocDo_SDB = elementTuan.value;
        lopTruocDo_SDB = elementLop.value;
        thucThiKetXuatSoDauBaiLenLuoi();
    }
}

// =========================================================================
// [NÂNG CẤP]: KHỐI THUẬT TOÁN ĐỒNG BỘ GIAO DIỆN SELECT VÀ INPUT (UI ĐÃ TINH CHỈNH)
// =========================================================================
window.nangCapSelectThanhInput = function(selectId, placeholderText) {
    let selectEl = document.getElementById(selectId);
    if (!selectEl) return;

    // Ngăn chặn việc nhãn (label) bị xuống dòng bằng cách ép phần tử cha không bẻ dòng
    let theCha = selectEl.parentElement;
    if (theCha) theCha.style.whiteSpace = 'nowrap';

    let wrapperId = 'wrapper_' + selectId;
    let wrapper = document.getElementById(wrapperId);
    let inputEl, listEl;

    if (!wrapper) {
        // Tạo vỏ bọc bao quanh - Đã thu hẹp kích thước cố định w-32 (khoảng 128px) để nhường chỗ cho text Tên tuần
        wrapper = document.createElement('div');
        wrapper.id = wrapperId;
        wrapper.className = 'relative inline-block w-32 align-middle ml-1';
        
        selectEl.parentNode.insertBefore(wrapper, selectEl);
        wrapper.appendChild(selectEl);
        selectEl.style.display = 'none'; // Giấu select hệ thống

        // Khởi tạo khung nhập liệu
        inputEl = document.createElement('input');
        inputEl.type = 'text';
        inputEl.id = 'input_' + selectId;
        inputEl.className = 'w-full px-2 py-1.5 pr-7 text-xs border border-slate-400 rounded shadow-sm outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition-colors bg-white font-bold text-slate-800 placeholder-slate-400 cursor-pointer text-center';
        inputEl.placeholder = placeholderText;
        inputEl.autocomplete = 'off';

        // Gắn biểu tượng mũi tên nhận diện bằng mã SVG trực tiếp (Khắc phục lỗi hiển thị ảnh icon)
        let iconEl = document.createElement('div');
        iconEl.className = 'absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500';
        iconEl.innerHTML = `<svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>`;

        // Khởi tạo danh sách kết quả lọc
        listEl = document.createElement('ul');
        listEl.id = 'list_' + selectId;
        listEl.className = 'absolute z-[999] w-[150px] mt-1 max-h-56 overflow-y-auto overscroll-contain bg-white border border-blue-400 rounded shadow-xl hidden divide-y divide-slate-100 left-0 text-left';

        wrapper.appendChild(inputEl);
        wrapper.appendChild(iconEl);
        wrapper.appendChild(listEl);

        // Lắng nghe thao tác
        inputEl.addEventListener('focus', () => {
            // Nếu là hộp chọn Lớp (#chonLopSo), luôn đồng bộ lại danh sách lớp theo đúng Tuần đang chọn và quyền của Giáo viên hiện tại trước khi xổ danh sách
            if (selectId === 'chonLopSo' && typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
                let tHienTai = document.getElementById('chonTuanSo')?.value || '';
                window.capNhatDanhSachLopTheoTuanSDB(tHienTai);
            }
            // Khi bấm vào thì trả lại màu đen để gõ tìm kiếm
            inputEl.classList.remove('text-blue-900', 'font-extrabold');
            inputEl.classList.add('text-slate-800', 'font-bold');
            inputEl.value = ''; 
            renderDanhSach(selectEl, listEl, inputEl, '');
            listEl.classList.remove('hidden');
        });

        inputEl.addEventListener('input', (e) => {
            renderDanhSach(selectEl, listEl, inputEl, e.target.value);
        });

        document.addEventListener('click', (e) => {
            if (!wrapper.contains(e.target)) {
                listEl.classList.add('hidden');
                dongBoHienThiTuSelect(selectId);
            }
        });
        
        selectEl.addEventListener('change', () => {
            dongBoHienThiTuSelect(selectId);
        });
    } else {
        inputEl = document.getElementById('input_' + selectId);
        listEl = document.getElementById('list_' + selectId);
    }

    dongBoHienThiTuSelect(selectId);
};

window.renderDanhSach = function(selectEl, listEl, inputEl, searchTerm) {
    listEl.innerHTML = '';
    let term = searchTerm.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    let hasMatch = false;

    let lopChon = selectEl.id === 'chonTuanSo' ? document.getElementById('chonLopSo')?.value : null;
    let lopNorm = lopChon ? String(lopChon).trim().toUpperCase() : '';

    Array.from(selectEl.options).forEach((opt, index) => {
        if (index === 0 && opt.disabled) return; 
        
        let text = opt.text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        if (text.includes(term) || searchTerm === '') {
            hasMatch = true;
            let li = document.createElement('li');
            li.className = 'px-3 py-2 cursor-pointer transition-colors text-sm font-bold flex justify-between items-center';

            let wOpt = selectEl.id === 'chonTuanSo' ? (parseInt(String(opt.value).replace(/\D/g, ''), 10) || 0) : 0;
            let daDangNhapLoc = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') || (maGvDangNhapHeThong !== '');
            let tuanChuaLuuTruoc = 0;
            if (daDangNhapLoc && wOpt > 1 && lopNorm) {
                tuanChuaLuuTruoc = (typeof window.timTuanTruocChuaLuuSDB === 'function') ? window.timTuanTruocChuaLuuSDB(wOpt, lopNorm) : 0;
            }
            
            // Dòng đang được chọn trong danh sách thả xuống
            if (tuanChuaLuuTruoc > 0) {
                li.classList.add('text-slate-400', 'bg-slate-50', 'hover:bg-amber-50');
                li.innerHTML = `<span>${opt.text}</span><span class="text-[10px] text-amber-700 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded font-normal flex items-center gap-0.5">🔒 Chưa lưu T${tuanChuaLuuTruoc}</span>`;
            } else if (opt.value === selectEl.value) {
                li.classList.add('bg-blue-50', 'text-blue-600', 'italic'); 
                li.innerHTML = `<span>${opt.text}</span><svg class="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>`;
            } else {
                li.classList.add('text-slate-700', 'hover:bg-blue-100');
                li.innerText = opt.text;
            }

            li.addEventListener('mousedown', (e) => {
                e.preventDefault();
                selectEl.value = opt.value;
                listEl.classList.add('hidden');
                
                // [NÂNG CẤP]: Tự động nhả con trỏ chuột ra khỏi ô nhập liệu sau khi chọn
                inputEl.blur();
                
                // Đồng bộ thay đổi
                if (typeof selectEl.onchange === 'function') selectEl.onchange();
                selectEl.dispatchEvent(new Event('change', { bubbles: true }));
            });
            listEl.appendChild(li);
        }
    });

    if (!hasMatch) {
        let li = document.createElement('li');
        li.className = 'px-3 py-2 text-sm text-red-500 italic text-center font-medium';
        li.innerText = 'Không tìm thấy...';
        listEl.appendChild(li);
    }
};
window.dongBoHienThiTuSelect = function(selectId) {
    let selectEl = document.getElementById(selectId);
    let inputEl = document.getElementById('input_' + selectId);
    if (!selectEl || !inputEl) return;

    // [NÂNG CẤP UX]: Ngăn chặn việc tự động xóa chữ nếu ô chọn đang bị khóa chờ mạng
    if (selectEl.disabled) return;

    if (selectEl.value) {
        let opt = Array.from(selectEl.options).find(o => o.value === selectEl.value);
        if(opt) {
            inputEl.value = opt.text;
            inputEl.classList.remove('text-slate-800', 'text-slate-500', 'opacity-80', 'font-bold');
            inputEl.classList.add('text-blue-900', 'font-extrabold'); 
        }
    } else {
        inputEl.value = '';
        inputEl.classList.remove('text-blue-900', 'font-extrabold', 'text-slate-500', 'opacity-80', 'italic');
        inputEl.classList.add('text-slate-800', 'font-bold');
    }
};

// =========================================================================
// THUẬT TOÁN CỬA SỔ TRƯỢT HIỂN THỊ TIẾT PPCT
// =========================================================================
let trangThaiKhungPPCT = { dangMo: false, inputTiet: null, inputTenBai: null, khoi: "", mon: "" };

function moKhungTruotPPCT(event, theInputTiet, khoi, mon, tietHienTai) {
    if (event) event.stopPropagation(); 
    dongKhungTruotPPCT(); 
    trangThaiKhungPPCT.inputTiet = theInputTiet;
    trangThaiKhungPPCT.khoi = String(khoi || '').trim();
    trangThaiKhungPPCT.mon = String(mon || '').trim();
    let tr = theInputTiet.closest('tr');
    trangThaiKhungPPCT.inputTenBai = tr ? tr.querySelector('td[data-loai="tenBai"] textarea') : null;
    
    let intTiet = parseInt(tietHienTai) || ((tr && window.laTietKiemTraSDB(tietHienTai)) ? window.laySoPPCTTruocDongSDB(tr) + 1 : 1) || 1;
    let tietBatDau = Math.max(1, intTiet - 10);
    let tietKetThuc = intTiet + 10;
    veGiaoDienKhungTruot(theInputTiet, khoi, mon, intTiet, tietBatDau, tietKetThuc);
}

function veGiaoDienKhungTruot(theInputTiet, khoi, mon, tietTrungTam, tietBatDau, tietKetThuc) {
    let monGocChuan = mon.toLowerCase().replace(/\s+/g, ' ');
    let monPPCT = mon.replace(/[0-9\(\)]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
    
    let htmlDanhSach = `<ul class="max-h-64 overflow-y-auto bg-white border border-blue-300 shadow-lg rounded text-sm w-80 text-left relative z-50">`;
    let laKTHienTai = window.laTietKiemTraSDB(theInputTiet.value);
    htmlDanhSach += `<li class="p-2 cursor-pointer border-b border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold" 
                         onclick="chonTietKiemTraSDB(event)">
                         ${laKTHienTai ? '↺ Bỏ tiết kiểm tra, trả về tiết PPCT' : 'KT – Đặt là tiết kiểm tra'}
                     </li>`;
    
    if (tietBatDau > 1) {
        let tietMoi = Math.max(1, tietBatDau - 10);
        htmlDanhSach += `<li class="p-2 text-center text-blue-600 font-bold bg-blue-50 cursor-pointer hover:bg-blue-100" 
                             onclick="veGiaoDienKhungTruot(trangThaiKhungPPCT.inputTiet, '${khoi}', '${mon}', ${tietTrungTam}, ${tietMoi}, ${tietBatDau - 1}); event.stopPropagation();">
                             ↑ Tải các tiết trước...
                         </li>`;
    }

    for (let i = tietBatDau; i <= tietKetThuc; i++) {
        let baiDay = tuDienPPCTToanCuc[`${khoi}_${monGocChuan}_${i}`] || tuDienPPCTToanCuc[`${khoi}_${monPPCT}_${i}`] || 'Chưa có dữ liệu bài dạy';
        let baiDayAnToan = baiDay.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        
        let cssDangChon = (i === tietTrungTam) ? "bg-blue-100 border-l-4 border-blue-600 font-bold" : "hover:bg-slate-100 border-l-4 border-transparent";
        htmlDanhSach += `<li class="p-2 cursor-pointer border-b border-slate-100 ${cssDangChon}" 
                             onclick="chonMucPPCT(${i}, '${baiDayAnToan}', event)">
                             <span class="text-blue-700 font-extrabold">Tiết ${i}:</span> <span class="text-slate-700">${baiDay}</span>
                         </li>`;
    }

    htmlDanhSach += `<li class="p-2 text-center text-blue-600 font-bold bg-blue-50 cursor-pointer hover:bg-blue-100" 
                         onclick="veGiaoDienKhungTruot(trangThaiKhungPPCT.inputTiet, '${khoi}', '${mon}', ${tietTrungTam}, ${tietKetThuc + 1}, ${tietKetThuc + 11}); event.stopPropagation();">
                         ↓ Tải các tiết sau...
                     </li></ul>`;

    dongKhungTruotPPCT(); // Bấm "Tải các tiết trước/sau": gỡ khung cũ, tránh chồng 2 khung làm chọn xong vẫn còn danh sách
    let divKhung = document.createElement('div');
    divKhung.id = 'khungHienThiPPCT_Dong';
    divKhung.className = 'absolute mt-1 z-50';
    divKhung.innerHTML = htmlDanhSach;

    let tdContainer = theInputTiet.parentNode;
    if (window.getComputedStyle(tdContainer).position === 'static') {
        tdContainer.style.position = 'relative';
    }
    
    divKhung.addEventListener('mousedown', function(e) { e.stopPropagation(); e.preventDefault(); }); // Giữ con trỏ ở ô Tiết để không mất cú bấm chọn
    tdContainer.appendChild(divKhung);
    let mucDangChon = divKhung.querySelector('li.bg-blue-100'); // Cuộn sẵn tới tiết hiện tại để thấy ngay, khỏi phải tìm
    if (mucDangChon) mucDangChon.parentNode.scrollTop = mucDangChon.offsetTop - 40;
    trangThaiKhungPPCT.dangMo = true;
}


function dongKhungTruotPPCT() {
    let khungOld = document.getElementById('khungHienThiPPCT_Dong');
    if (khungOld) khungOld.remove();
    trangThaiKhungPPCT.dangMo = false;
}

document.addEventListener('mousedown', function(event) {
    if (trangThaiKhungPPCT.dangMo) {
        let khungDong = document.getElementById('khungHienThiPPCT_Dong');
        let oTietDangKichHoat = trangThaiKhungPPCT.inputTiet;
        if (khungDong && event.target !== oTietDangKichHoat && !khungDong.contains(event.target)) {
            dongKhungTruotPPCT();
        }
    }
});

// =========================================================================
// KHỐI MỚI: THUẬT TOÁN CỬA SỔ TRƯỢT DANH SÁCH GIÁO VIÊN (COMBO BOX KÝ TÊN)
// =========================================================================
let trangThaiKhungChuKy = { dangMo: false, inputChuKy: null, dangHover: false };

function moKhungTruotChuKy(event, theInputChuKy) {
    if (event) event.stopPropagation();
    
    // Nếu click lại vào chính ô đang mở thì bỏ qua
    if (trangThaiKhungChuKy.dangMo && trangThaiKhungChuKy.inputChuKy === theInputChuKy) return;
    
    if (typeof dongKhungTruotPPCT === 'function') dongKhungTruotPPCT(); 
    dongKhungTruotChuKy(); 
    
    trangThaiKhungChuKy.inputChuKy = theInputChuKy;
    trangThaiKhungChuKy.dangHover = false; 

    // Mờ chữ khi mở khung chọn (nhưng sẽ đậm lại khi gõ)
    theInputChuKy.classList.remove('text-blue-700');
    theInputChuKy.classList.add('text-slate-400', 'opacity-60');

    if (theInputChuKy.disabled || !danhSachGiaoVienToanCuc || danhSachGiaoVienToanCuc.length === 0) return;

    let divKhung = document.createElement('div');
    divKhung.id = 'khungHienThiChuKy_Dong';
    divKhung.className = 'fixed z-[9999] mt-1'; 
    
    // Khởi tạo HTML toàn bộ danh sách (Truyền rỗng = Không lọc)
    divKhung.innerHTML = taoHtmlDanhSachChuKy('');

    // Bắt sự kiện chuột ra/vào để chống lỗi văng khung khi lăn bi
    divKhung.addEventListener('mouseenter', () => { trangThaiKhungChuKy.dangHover = true; });
    divKhung.addEventListener('mouseleave', () => { trangThaiKhungChuKy.dangHover = false; });

    document.body.appendChild(divKhung);
    
    let rect = theInputChuKy.getBoundingClientRect();
    divKhung.style.top = (rect.bottom + 2) + 'px';
    divKhung.style.left = (rect.right - 192) + 'px'; 
    
    trangThaiKhungChuKy.dangMo = true;
}

// [THUẬT TOÁN MỚI]: Lọc và xây dựng HTML dựa theo từ khóa
function taoHtmlDanhSachChuKy(tuKhoa) {
    let tk = String(tuKhoa).trim().toLowerCase();
    let danhSachLoc = danhSachGiaoVienToanCuc;
    
    // Lọc thông minh: Không phân biệt dấu tiếng Việt
    if (tk !== '') {
        let locKhongDau = tk.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
        danhSachLoc = danhSachGiaoVienToanCuc.filter(gv => {
            let gvKhongDau = gv.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
            return gv.toLowerCase().includes(tk) || gvKhongDau.includes(locKhongDau);
        });
    }

    let htmlDanhSach = `<ul class="max-h-56 overflow-y-auto overscroll-contain bg-white border border-blue-400 shadow-2xl rounded text-sm w-48 text-left divide-y divide-slate-100">`;
    htmlDanhSach += `<li class="p-2.5 cursor-pointer hover:bg-red-50 text-red-600 transition-colors italic text-center font-semibold" onmousedown="chonMucChuKy('', event)">-- Xóa chữ ký --</li>`;

    if (danhSachLoc.length === 0) {
        htmlDanhSach += `<li class="p-2.5 text-slate-500 italic text-center bg-slate-50">Không tìm thấy giáo viên...</li>`;
    } else {
        danhSachLoc.forEach(gv => {
            let gvAnToan = gv.replace(/'/g, "\\'").replace(/"/g, '&quot;');
            htmlDanhSach += `<li class="p-2.5 cursor-pointer hover:bg-blue-50 transition-colors" onmousedown="chonMucChuKy('${gvAnToan}', event)">
                                 <span class="text-blue-800 font-bold block">${gv}</span>
                             </li>`;
        });
    }
    htmlDanhSach += `</ul>`;
    return htmlDanhSach;
}

// [THUẬT TOÁN MỚI]: Kích hoạt khi người dùng gõ phím trực tiếp
function locDanhSachChuKy(theInput) {
    coThayDoiChuaLuu_SDB = true;
    
    // Khi tự gõ phím thì chữ phải rõ ràng, cập nhật màu đen rõ nét nếu có chữ ký
    theInput.classList.remove('text-slate-400', 'opacity-60');
    if (typeof window.capNhatMauChuDongDaKy === 'function') {
        window.capNhatMauChuDongDaKy(theInput.closest('tr'));
    } else {
        theInput.classList.add('text-blue-700');
    }

    // Nếu người dùng bắt đầu gõ mà khung chưa mở -> Mở khung
    if (!trangThaiKhungChuKy.dangMo || trangThaiKhungChuKy.inputChuKy !== theInput) {
        moKhungTruotChuKy(null, theInput);
    }
    
    // Tiêm từ khóa đang gõ vào hàm lọc và cập nhật ngay lập tức giao diện khung thả xuống
    let khungDong = document.getElementById('khungHienThiChuKy_Dong');
    if (khungDong) {
        khungDong.innerHTML = taoHtmlDanhSachChuKy(theInput.value);
        khungDong.addEventListener('mouseenter', () => { trangThaiKhungChuKy.dangHover = true; });
        khungDong.addEventListener('mouseleave', () => { trangThaiKhungChuKy.dangHover = false; });
    }
}

function dongKhungTruotChuKy() {
    let khungOld = document.getElementById('khungHienThiChuKy_Dong');
    if (khungOld) khungOld.remove();
    if (trangThaiKhungChuKy.inputChuKy) {
        trangThaiKhungChuKy.inputChuKy.classList.remove('text-slate-400', 'opacity-60');
        if (typeof window.capNhatMauChuDongDaKy === 'function') {
            window.capNhatMauChuDongDaKy(trangThaiKhungChuKy.inputChuKy.closest('tr'));
        } else {
            trangThaiKhungChuKy.inputChuKy.classList.add('text-blue-700');
        }
    }
    trangThaiKhungChuKy.dangMo = false;
    trangThaiKhungChuKy.dangHover = false;
}

document.addEventListener('mousedown', function(event) {
    if (trangThaiKhungChuKy.dangMo) {
        let khungDong = document.getElementById('khungHienThiChuKy_Dong');
        if (khungDong && event.target !== trangThaiKhungChuKy.inputChuKy && !khungDong.contains(event.target)) {
            dongKhungTruotChuKy();
        }
    }
});

document.addEventListener('scroll', function(event) {
    if (trangThaiKhungChuKy.dangMo) {
        // Tối ưu: Lăn bi chuột trong danh sách sẽ không làm văng khung
        if (trangThaiKhungChuKy.dangHover) return;
        
        let khungDong = document.getElementById('khungHienThiChuKy_Dong');
        if (khungDong && (event.target === khungDong || khungDong.contains(event.target))) {
            return;
        }
        dongKhungTruotChuKy();
    }
}, true);
// =========================================================================
// HÀM MỚI: CẬP NHẬT DỮ LIỆU NGẦM LÊN LƯỚI MÀ KHÔNG VẼ LẠI UI (CHỐNG GIẬT)
// =========================================================================
window.capNhatSoDauBaiNgamLenLuoi = function(tuanChon, lopChon) {
    let vungHienThi = document.getElementById('vungHienThiSoDauBai');
    if (!vungHienThi || !tuanChon || !lopChon) return;

    let maxTuanChon = parseInt(tuanChon.replace(/\D/g, '')) || 0;
    let matchKhoiChon = lopChon.match(/\d+/);
    let khoiChon = matchKhoiChon ? matchKhoiChon[0] : '';
    
    // 1. Quét tiến độ PPCT các tuần trước theo đúng thứ tự tiết
    let boDemTietPPCT = window.tinhBoDemTietPPCTTheoThuTu(lopChon, maxTuanChon);

    const thuTuThuNgam = { "Thứ 2": 2, "Thứ 3": 3, "Thứ 4": 4, "Thứ 5": 5, "Thứ 6": 6, "Thứ 7": 7, "Chủ nhật": 8 };
    const thuTuBuoiNgam = { "sáng": 1, "chiều": 2 };
    const chuanHoaThuNgam = (thuStr) => {
        if (!thuStr) return '';
        let raw = String(thuStr).trim().toLowerCase();
        return raw.charAt(0).toUpperCase() + raw.slice(1);
    };

    // 2. Sắp xếp các tiết theo thứ tự thời gian chuẩn xác
    let tkbTuanNay = duLieuTKBGopDaMap.filter(d => 
        parseInt(String(d['Tuần']).replace(/\D/g, ''), 10) === maxTuanChon && 
        String(d['Mã Lớp']).trim().toUpperCase() === lopChon.toUpperCase()
    ).sort((a, b) => {
        let thuA = thuTuThuNgam[chuanHoaThuNgam(a['Thứ'])] || 99, thuB = thuTuThuNgam[chuanHoaThuNgam(b['Thứ'])] || 99;
        if (thuA !== thuB) return thuA - thuB;
        let bA = thuTuBuoiNgam[String(a['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều'] || 99;
        let bB = thuTuBuoiNgam[String(b['Buổi']).trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều'] || 99;
        if (bA !== bB) return bA - bB;
        return (parseInt(String(a['Tiết']).replace(/\D/g, ''), 10) || 0) - (parseInt(String(b['Tiết']).replace(/\D/g, ''), 10) || 0);
    });

    let dictTKBMoi = {};
    let demTietMonTrongTuan = {};
    tkbTuanNay.forEach(dong => {
        let thuGoc = chuanHoaThuNgam(dong['Thứ']).toLowerCase();
        let buoiKiemTra = String(dong['Buổi']).trim().toLowerCase() === 'sáng' ? 'Sang' : 'Chieu';
        
        let mon = String(dong['Môn Học']).trim();
        if (mon !== '') {
            let monPPCT = mon.replace(/[0-9\(\)]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
            let laTietKT = window.laTietKiemTraSDB(dong['TietPPCT_Thuc']);
            if (!laTietKT) demTietMonTrongTuan[monPPCT] = (demTietMonTrongTuan[monPPCT] || 0) + 1;
            let tietPPCTChuan = (boDemTietPPCT[monPPCT] || 0) + demTietMonTrongTuan[monPPCT];

            if (laTietKT) {
                dong['TietPPCT_Thuc'] = 'KT'; // Tiết kiểm tra: giữ "KT" và tên bài GV đã ghi, không chiếm số PPCT
            } else if (!dong['TietPPCT_Thuc'] || dong.DaDongBoTKB || dong['DaLuu'] !== true) {
                let tenBaiTheoSoCu = timTenBaiChuanSDB(khoiChon, mon, dong['TietPPCT_Thuc']); // Tên đang là tên PPCT của số cũ thì đổi theo số mới; tên GV tự gõ giữ nguyên
                dong['TietPPCT_Thuc'] = tietPPCTChuan;
                if (!dong['TenBai_Thuc'] || dong['TenBai_Thuc'].trim() === '' || dong.DaDongBoTKB || dong['TenBai_Thuc'] === tenBaiTheoSoCu) {
                    dong['TenBai_Thuc'] = timTenBaiChuanSDB(khoiChon, mon, tietPPCTChuan);
                }
            } else {
                if (!dong['TenBai_Thuc'] || dong['TenBai_Thuc'].trim() === '') {
                    dong['TenBai_Thuc'] = timTenBaiChuanSDB(khoiChon, mon, dong['TietPPCT_Thuc']);
                }
            }
        }
        dictTKBMoi[`${thuGoc}_${buoiKiemTra}_${dong['Tiết']}`] = dong;
    });

    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let madinhdanhGV = maGvDangNhapHeThong || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
    let quyenQuanTri = coToanQuyenSDB || (theChotQuyen ? (theChotQuyen.getAttribute('data-quantri') === 'true' || theChotQuyen.getAttribute('data-quantri') === true) : false);
    let maGvDangNhapLC = window.chuanHoaDinhDanhGiaoVien(madinhdanhGV);

    // 3. Cập nhật DOM cục bộ
    let cacBang = document.querySelectorAll('#vungHienThiSoDauBai .bang-so-dau-bai-container');
    
    cacBang.forEach(khungBang => {
        let thuHienTai = '';
        let cacDong = khungBang.querySelectorAll('table tbody tr');
        
        cacDong.forEach(dong => {
            let cellThu = dong.querySelector('td[rowspan]');
            if (cellThu) {
                let textThuNgay = cellThu.innerText.split('\n');
                thuHienTai = textThuNgay[0].trim().toLowerCase();
            }

            let buoiThuocDong = dong.getAttribute('data-buoi') || 'Sáng';
            let buoiKiemTra = buoiThuocDong.toLowerCase() === 'sáng' ? 'Sang' : 'Chieu';
            
            let oTiet = dong.querySelector('td[data-loai="tietSDB"]');
            let tiet = oTiet ? oTiet.innerText.trim() : '';

            if (thuHienTai !== '' && tiet !== '') {
                let dongDuLieuMoi = dictTKBMoi[`${thuHienTai}_${buoiKiemTra}_${tiet}`];
                
                if (dongDuLieuMoi) {
                    let monHocMoi = dongDuLieuMoi['Môn Học'] || '';
                    let isDaLuuMoi = dongDuLieuMoi['DaLuu'] || false;
                    
                    let tenBaiMoi = String(dongDuLieuMoi['TenBai_Thuc'] || '');
                    let nhanXetMoi = String(dongDuLieuMoi['NhanXet_Thuc'] || '');
                    let xepLoaiMoi = String(dongDuLieuMoi['XepLoai_Thuc'] || '');
                    let chuKyMoi = String(dongDuLieuMoi['ChuKy_Thuc'] || '');
                    let chuyenCanMoi = String(dongDuLieuMoi['ChuyenCan_Thuc'] || '');
                    let chiTietCCMoi = dongDuLieuMoi['ChiTietChuyenCan'] || null;
                    let tietPPCTMoi = String(dongDuLieuMoi['TietPPCT_Thuc'] || '');
                    // [TÙY CHỈNH]: Tạm thời tắt tính năng khóa cứng khi đã ký.
                    // let isLockedMoi = isDaLuuMoi && chuKyMoi.trim() !== '';
                    let isLockedMoi = window.kiemTraTuanDaKhoa(tuanChon);

                    let gvTkb = window.chuanHoaDinhDanhGiaoVien(dongDuLieuMoi['Mã GV']);
                    let quyenNhapThuCong = false;
                    if (quyenQuanTri) {
                        quyenNhapThuCong = true;
                    } else if (monHocMoi !== '' && maGvDangNhapLC !== '') {
                        let tapHopGvTkb = gvTkb.split(/[,;&]/).map(g => g.trim());
                        if (tapHopGvTkb.includes(maGvDangNhapLC)) {
                            quyenNhapThuCong = true;
                        }
                    }

                    let tdMon = dong.querySelector('td[data-loai="mon"]');
                    if (tdMon) {
                        let monHienTai = '';
                        for (let nd of tdMon.childNodes) { if (nd.nodeType === 3) monHienTai += nd.textContent; }
                        if (monHienTai.trim() !== monHocMoi) {
                            let nutGA = (monHocMoi && typeof window.taoHtmlNutGiaoAnChoO === 'function')
                                ? window.taoHtmlNutGiaoAnChoO(tuanChon, monHocMoi, dongDuLieuMoi['Mã GV'] || dongDuLieuMoi['ChuKy_Thuc'] || '', quyenNhapThuCong && !quyenQuanTri && !isLockedMoi)
                                : '';
                            tdMon.innerHTML = monHocMoi + (nutGA ? `<div class="hide-on-print leading-none">${nutGA}</div>` : '');
                        }
                        if (monHocMoi) {
                            let tNumNgam = parseInt(String(tuanChon || '').replace(/\D/g, ''), 10) || 0;
                            let gvNgam = String(dongDuLieuMoi['Mã GV'] || dongDuLieuMoi['ChuKy_Thuc'] || '');
                            let coGaNgam = !!(typeof window.timGiaoAnTheoGvVaTuan === 'function' && gvNgam && window.timGiaoAnTheoGvVaTuan(gvNgam.split(/[,;&]/)[0].trim(), tNumNgam));
                            tdMon.onclick = function() {
                                if (typeof window.moGiaoAnTuOMonHocSDB === 'function') {
                                    window.moGiaoAnTuOMonHocSDB(this, tNumNgam, monHocMoi, gvNgam, lopChon);
                                }
                            };
                            if (coGaNgam) {
                                tdMon.classList.add('cursor-pointer', 'hover:bg-blue-50/70', 'transition-colors');
                                tdMon.title = 'Bấm vào ô môn học để mở giáo án và tự động cuộn tới bài dạy';
                            } else {
                                tdMon.classList.remove('cursor-pointer', 'hover:bg-blue-50/70');
                                tdMon.removeAttribute('title');
                            }
                        }
                    }

                    let tdTenBai = dong.querySelector('td[data-loai="tenBai"]');
                    if (tdTenBai) tdTenBai.setAttribute('data-islocked', isLockedMoi);
                    dong.setAttribute('data-daluu', isDaLuuMoi);

                    const capNhatO = (loai, giaTriMoi) => {
                        let td = dong.querySelector(`td[data-loai="${loai}"]`);
                        if (!td) return;
                        
                        if (isLockedMoi) {
                            let theSpan = td.querySelector('span');
                            let canDoi = !theSpan || theSpan.innerText.trim() !== giaTriMoi;
                            
                            if (loai === 'tenBai') {
                                canDoi = !td.querySelector('span') && td.innerText.trim() !== giaTriMoi;
                                if (td.querySelector('textarea')) canDoi = true; 
                            }

                            if (canDoi) {
                                if (loai === 'tenBai') {
                                    td.innerHTML = giaTriMoi; 
                                    td.className = "border border-gray-500 p-1 text-emerald-700 font-bold bg-white group-hover:bg-slate-50 align-middle";
                                } else if (loai === 'chuyenCan') {
                                    let tomTatNgam = (typeof window.taoHtmlVaTextChuyenCanSDB === 'function')
                                        ? window.taoHtmlVaTextChuyenCanSDB(chiTietCCMoi, giaTriMoi, false)
                                        : { html: `<span class="font-bold text-slate-800 block text-center">${giaTriMoi}</span>`, tooltip: '' };
                                    td.innerHTML = tomTatNgam.html;
                                    td.setAttribute('data-chitiet-cc', encodeURIComponent(JSON.stringify(chiTietCCMoi || null)));
                                    td.setAttribute('title', tomTatNgam.tooltip || '');
                                } else if (loai === 'nhanXet') {
                                    td.innerHTML = `<span class="font-normal text-slate-800 block">${giaTriMoi}</span>`;
                                } else if (loai === 'xepLoai') {
                                    td.innerHTML = `<span class="font-bold text-slate-800 block text-center">${giaTriMoi}</span>`;
                                } else if (loai === 'chuKy') {
                                    td.innerHTML = `<span class="font-bold text-slate-800 uppercase block text-center">${giaTriMoi}</span>`;
                                } else if (loai === 'tiet') {
                                    td.innerHTML = `<span class="font-extrabold text-blue-700 block text-center">${giaTriMoi}</span>`;
                                }
                            }
                        } else {
                            let tagNhap = td.querySelector('input, select, textarea');
                            let trangThaiKhoa = !quyenNhapThuCong ? "disabled" : "";
                            let cssNenKhoa = !quyenNhapThuCong ? "bg-transparent cursor-not-allowed opacity-70" : "bg-transparent";

                            if (!tagNhap) {
                                if (loai === 'tenBai') {
                                    let placeholderText = !quyenNhapThuCong ? "Không có quyền" : "Nhập...";
                                    td.innerHTML = `<textarea rows="1" oninput="this.style.height='auto'; this.style.height=(this.scrollHeight)+'px';" ${trangThaiKhoa} class="w-full text-left outline-none ${cssNenKhoa} font-semibold text-slate-800 placeholder-slate-400 px-1 resize-none overflow-hidden align-middle" placeholder="${placeholderText}">${giaTriMoi}</textarea>`;
                                    td.className = "border border-gray-500 p-1 bg-white group-hover:bg-slate-50 align-middle";
                                } else if (loai === 'chuyenCan') {
                                    let tomTatNgamU = (typeof window.taoHtmlVaTextChuyenCanSDB === 'function')
                                        ? window.taoHtmlVaTextChuyenCanSDB(chiTietCCMoi, giaTriMoi, quyenNhapThuCong)
                                        : { html: `<input type="text" ${trangThaiKhoa} class="w-full text-center outline-none ${cssNenKhoa} font-semibold text-slate-800 placeholder-slate-400" placeholder="..." value="${giaTriMoi}">`, tooltip: '' };
                                    td.innerHTML = tomTatNgamU.html;
                                    td.setAttribute('data-chitiet-cc', encodeURIComponent(JSON.stringify(chiTietCCMoi || null)));
                                    td.setAttribute('title', tomTatNgamU.tooltip || '');
                                } else if (loai === 'nhanXet') {
                                    td.innerHTML = `<textarea rows="1" oninput="this.style.height='auto'; this.style.height=(this.scrollHeight)+'px';" ${trangThaiKhoa} class="w-full text-left outline-none ${cssNenKhoa} font-normal text-slate-800 placeholder-slate-400 px-1 resize-none overflow-hidden align-middle" placeholder="Nhận xét...">${giaTriMoi}</textarea>`;
                                } else if (loai === 'xepLoai') {
                                    let optTot = (giaTriMoi === 'Tốt') ? 'selected' : '';
                                    let optKha = (giaTriMoi === 'Khá') ? 'selected' : '';
                                    let optTB = (giaTriMoi === 'TB') ? 'selected' : '';
                                    let optYeu = (giaTriMoi === 'Yếu') ? 'selected' : '';
                                    td.innerHTML = `<select ${trangThaiKhoa} class="w-full text-center outline-none ${cssNenKhoa} font-bold text-slate-800 cursor-pointer appearance-none"><option value="" ${!giaTriMoi ? 'selected' : ''}>-Chọn-</option><option value="Tốt" ${optTot}>Tốt</option><option value="Khá" ${optKha}>Khá</option><option value="TB" ${optTB}>TB</option><option value="Yếu" ${optYeu}>Yếu</option></select>`;
                                } else if (loai === 'chuKy') {
                                    let thuocVeGvHienTai = quyenNhapThuCong && !quyenQuanTri;
                                    td.innerHTML = `<div class="relative flex items-center justify-center w-full h-full"><input type="text" autocomplete="off" ${trangThaiKhoa} data-thuocve="${thuocVeGvHienTai}" class="w-full text-center outline-none transition-colors duration-300 rounded ${cssNenKhoa} font-semibold text-blue-700 placeholder-blue-300 cursor-pointer hover:bg-blue-50 focus:bg-blue-50 pr-5" placeholder="${!quyenNhapThuCong ? 'Không có quyền' : 'Ghi rõ họ tên...'}" value="${giaTriMoi}" onclick="moKhungTruotChuKy(event, this)" oninput="locDanhSachChuKy(this)">${!quyenNhapThuCong ? '' : `<svg class="w-4 h-4 absolute right-1 text-blue-400 pointer-events-none opacity-70" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7"></path></svg>`}</div>`;
                                } else if (loai === 'tiet') {
                                    let monHocAnToan = monHocMoi.replace(/'/g, "\\'"); 
                                    let onfocusLogic = `moKhungTruotPPCT(event, this, '${khoiChon}', '${monHocAnToan}', this.value || 1)`;
                                    td.innerHTML = `<input type="text" onclick="this.select(); ${onfocusLogic}" ${window.thuocTinhNhapTietPPCTSDB(khoiChon, monHocAnToan)} ${trangThaiKhoa} class="w-full text-center outline-none ${cssNenKhoa} font-extrabold text-blue-700 placeholder-blue-300 transition-all cursor-pointer hover:bg-blue-50" placeholder="..." value="${giaTriMoi}">`;
                                    window.toMauOTietPPCTSDB(td.querySelector('input'));
                                }
                                
                                let tagMoi = td.querySelector('input, select, textarea');
                                if(tagMoi) {
                                    tagMoi.addEventListener('input', (e) => { coThayDoiChuaLuu_SDB = true; danhDauDongThayDoi(e.target.closest('tr')); if (typeof capNhatThongKeSDBTrenLuoi === 'function') capNhatThongKeSDBTrenLuoi(); });
                                    tagMoi.addEventListener('change', (e) => { coThayDoiChuaLuu_SDB = true; danhDauDongThayDoi(e.target.closest('tr')); if (typeof capNhatThongKeSDBTrenLuoi === 'function') capNhatThongKeSDBTrenLuoi(); });
                                    if (tagMoi.tagName === 'TEXTAREA') {
                                        tagMoi.style.height = 'auto';
                                        tagMoi.style.height = (tagMoi.scrollHeight) + 'px';
                                    }
                                }
                            } else {
                                if (tagNhap.value !== giaTriMoi) {
                                    tagNhap.value = giaTriMoi;
                                    if (tagNhap.tagName === 'TEXTAREA') {
                                        tagNhap.style.height = 'auto';
                                        tagNhap.style.height = (tagNhap.scrollHeight) + 'px';
                                    }
                                }
                                
                                if (quyenNhapThuCong) {
                                    tagNhap.removeAttribute('disabled');
                                    tagNhap.classList.remove('bg-slate-100', 'cursor-not-allowed', 'opacity-70');
                                    tagNhap.classList.add('bg-transparent');
                                } else {
                                    tagNhap.setAttribute('disabled', 'disabled');
                                    tagNhap.classList.remove('bg-slate-100');
                                    tagNhap.classList.add('bg-transparent', 'cursor-not-allowed', 'opacity-70');
                                }
                            }
                        }
                    };

                    let tdCCNgam = dong.querySelector('td[data-loai="chuyenCan"]');
                    if (tdCCNgam && typeof window.taoHtmlVaTextChuyenCanSDB === 'function') {
                        let tomTatCapNhat = window.taoHtmlVaTextChuyenCanSDB(chiTietCCMoi, chuyenCanMoi, !isLockedMoi && quyenNhapThuCong);
                        tdCCNgam.innerHTML = tomTatCapNhat.html;
                        tdCCNgam.setAttribute('data-chitiet-cc', encodeURIComponent(JSON.stringify(chiTietCCMoi || null)));
                        tdCCNgam.setAttribute('title', tomTatCapNhat.tooltip || '');
                    } else {
                        capNhatO('chuyenCan', chuyenCanMoi);
                    }
                    capNhatO('tiet', tietPPCTMoi);
                    capNhatO('tenBai', tenBaiMoi);
                    capNhatO('nhanXet', nhanXetMoi);
                    capNhatO('xepLoai', xepLoaiMoi);
                    capNhatO('chuKy', chuKyMoi);
                    
                    dong.setAttribute('data-thaydoi', 'false');
                    let iconSua = dong.querySelector('.icon-sua-chua');
                    if(iconSua) iconSua.remove();
                    if (typeof window.capNhatMauChuDongDaKy === 'function') {
                        window.capNhatMauChuDongDaKy(dong);
                    }
                }
            }
        });
    });

    // 4. Thanh trạng thái tổng quát
    let soTietDaLuu = tkbTuanNay.filter(d => d.DaLuu === true).length;
    let tongSoTietCoMon = tkbTuanNay.filter(d => String(d['Môn Học']).trim() !== '').length;

    if (tongSoTietCoMon > 0) {
        let containerDiv = vungHienThi.querySelector('.sdb-banner-trang-thai, div.mb-4.p-2, div.mb-4.p-3');
        if (containerDiv) {
            let dsKhacBiet = kiemTraKhacBietTkbVaSoDauBai(tuanChon, lopChon);
            if (soTietDaLuu > 0 && dsKhacBiet && dsKhacBiet.length > 0) {
                let chiTietTooltip = dsKhacBiet.map(k => k.moTaChiTiet).join('\n');
                let dsPillHtml = dsKhacBiet.map(k => `
                    <span class="inline-flex items-center gap-1 bg-white text-amber-900 border border-amber-300 px-2 py-0.5 rounded shadow-xs text-xs font-semibold" title="${k.moTaChiTiet}">
                        <span class="font-bold text-blue-900">${k.thu} (${k.buoi} - T${k.tiet}):</span>
                        <span>${k.moTaNgan}</span>
                    </span>
                `).join('');

                containerDiv.className = "sdb-banner-trang-thai mb-1.5 px-2.5 py-1.5 bg-amber-50 border-2 border-amber-500 shadow-md rounded flex flex-col gap-1.5 animate-pulse-once";
                containerDiv.innerHTML = `
                    <div class="flex flex-col md:flex-row md:items-center justify-between gap-2">
                        <div class="flex items-center gap-2.5">
                            <div class="bg-amber-500 text-white rounded-full p-1.5 shadow flex-none animate-bounce-once">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
                            </div>
                            <div>
                                <span class="text-sm font-black text-amber-900 tracking-wide uppercase block">PHÁT HIỆN ${dsKhacBiet.length} TIẾT THỜI KHÓA BIỂU CÓ THAY ĐỔI SO VỚI SỔ ĐẦU BÀI ĐÃ LƯU</span>
                                <span class="text-xs text-amber-800 font-semibold">Cần đồng bộ để giáo viên được phân công đúng môn và có quyền ký tên, đồng thời cập nhật tiết PPCT và tên bài.</span>
                            </div>
                        </div>
                        <button id="btnDongBoTkbVaoSdb" onclick="thucThiDongBoTkbVaoSoDauBai()" 
                                class="bg-amber-600 hover:bg-amber-700 text-white font-extrabold px-4 py-2 text-xs shadow-md transition-all rounded-lg flex items-center gap-1.5 whitespace-nowrap self-start md:self-auto cursor-pointer border border-amber-700 hover:scale-102"
                                title="${chiTietTooltip}">
                            <svg class="w-4 h-4 animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                            <span>Đồng bộ Thời khoá biểu (${dsKhacBiet.length} tiết thay đổi)</span>
                        </button>
                    </div>
                    <div class="pt-1.5 border-t border-amber-200 flex flex-wrap items-center gap-1.5">
                        <span class="font-bold text-amber-900 text-xs flex-none">Chi tiết ${dsKhacBiet.length} tiết thay đổi:</span>
                        <div class="flex flex-wrap gap-1.5">${dsPillHtml}</div>
                    </div>`;
            } else if (soTietDaLuu > 0) {
                containerDiv.className = "sdb-banner-trang-thai mb-1.5 px-2.5 py-1 bg-emerald-50 border border-emerald-200 shadow-sm flex items-center justify-between rounded";
                containerDiv.innerHTML = `<div class="flex items-center gap-2"><div class="bg-emerald-500 rounded-full p-1"><svg class="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M5 13l4 4L19 7"></path></svg></div><span class="text-sm font-extrabold text-emerald-800 tracking-wide uppercase">CÓ DỮ LIỆU ĐÃ ĐƯỢC CHỐT SỔ (ĐÃ TRÙNG KHỚP THỜI KHÓA BIỂU)</span></div><span class="text-xs font-semibold text-emerald-700 italic hidden sm:block"></span></div>`;
            } else {
                containerDiv.className = "sdb-banner-trang-thai mb-1.5 px-2.5 py-1 bg-amber-50 border border-amber-300 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 rounded animate-pulse-once";
                containerDiv.innerHTML = `<div class="flex items-center gap-2"><div class="bg-amber-500 rounded-full p-1"><svg class="w-3 h-3 text-white animate-spin-slow" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="3" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg></div><span class="text-sm font-extrabold text-amber-800 tracking-wide uppercase">DỮ LIỆU MỚI TỊNH TIẾN (CHƯA LƯU)</span></div><span class="text-xs font-bold text-amber-800 bg-amber-200 px-3 py-1 rounded-full border border-amber-400">⚠️ Yêu cầu: Bấm "Đồng bộ Tên bài", Nhập Đánh giá, Ký tên và bấm "Lưu Sổ đầu bài" để lưu!</span></div>`;
            }
        }
    }

    // 5. Đồng bộ ngầm khối Nhận xét & Chữ ký tổng hợp cuối trang và thống kê tuần
    let khoaTongHopNgam = `${maxTuanChon}_${lopChon.toUpperCase()}`;
    if (window.duLieuTongHopSDB && window.duLieuTongHopSDB[khoaTongHopNgam]) {
        let th = window.duLieuTongHopSDB[khoaTongHopNgam];
        let elNxGVCN = document.getElementById('txtNxGVCN');
        let elKyGVCN = document.getElementById('txtKyGVCN');
        let elNxBGH = document.getElementById('txtNxBGH');
        let elKyBGH = document.getElementById('txtKyBGH');
        if (elNxGVCN && elNxGVCN.value !== th.nxGVCN) {
            elNxGVCN.value = th.nxGVCN || '';
            elNxGVCN.style.height = 'auto';
            elNxGVCN.style.height = elNxGVCN.scrollHeight + 'px';
        }
        if (elKyGVCN && elKyGVCN.value !== th.kyGVCN) elKyGVCN.value = th.kyGVCN || '';
        if (elNxBGH && elNxBGH.value !== th.nxBGH) {
            elNxBGH.value = th.nxBGH || '';
            elNxBGH.style.height = 'auto';
            elNxBGH.style.height = elNxBGH.scrollHeight + 'px';
        }
        if (elKyBGH && elKyBGH.value !== th.kyBGH) elKyBGH.value = th.kyBGH || '';
    }
    if (typeof capNhatThongKeSDBTrenLuoi === 'function') {
        capNhatThongKeSDBTrenLuoi();
    }
};
// =========================================================================
// THAO TÁC KHÓA / MỞ KHÓA SỔ ĐẦU BÀI THEO TUẦN (TOÀN TRƯỜNG)
// =========================================================================
async function thaoTacKhoaMoSoDauBai() {
    let theSelectTuan = document.getElementById('chonTuanSo');
    let tuanChon = theSelectTuan ? theSelectTuan.value : '';

    if (!tuanChon) {
        return alert("Vui lòng chọn Tuần học trước khi thực hiện thao tác Khóa/Mở sổ!");
    }

    // =========================================================================
    // [CHẶN TỨC THÌ 0ms]: Kiểm tra quyền trực tiếp tại Client, chặn ngay nếu không có quyền
    // Tuyệt đối không bật icon xoay spinner, không hỏi confirm, không gửi yêu cầu lên máy chủ
    // =========================================================================
    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let quyenQuanTriSDB = coToanQuyenSDB || (theChotQuyen && typeof theChotQuyen.getAttribute === 'function' ? (theChotQuyen.getAttribute('data-quantri') === 'true' || theChotQuyen.getAttribute('data-quantri') === true) : false);

    let coQuyenKhoaSo = quyenQuanTriSDB ||
                        quyenKhoaSdbServer ||
                        (theChotQuyen && theChotQuyen.getAttribute('data-quyenkhoasdb') === 'true') ||
                        (typeof quyenSuaChua !== 'undefined' && quyenSuaChua) ||
                        (typeof window.quyenSuaChua !== 'undefined' && window.quyenSuaChua) ||
                        (typeof quyenChiTiet !== 'undefined' && quyenChiTiet.nut && quyenChiTiet.nut.includes('btnKhoaSoDauBai')) ||
                        (typeof window.quyenChiTiet !== 'undefined' && window.quyenChiTiet.nut && window.quyenChiTiet.nut.includes('btnKhoaSoDauBai')) ||
                        (typeof layQuyenCongKhaiHienTai === 'function' && layQuyenCongKhaiHienTai().nut && layQuyenCongKhaiHienTai().nut.includes('btnKhoaSoDauBai')) ||
                        (typeof window.layQuyenCongKhaiHienTai === 'function' && window.layQuyenCongKhaiHienTai().nut && window.layQuyenCongKhaiHienTai().nut.includes('btnKhoaSoDauBai'));

    if (!coQuyenKhoaSo) {
        alert("⛔ TỪ CHỐI TRUY CẬP:\nTài khoản của đồng chí chưa được cấp quyền Khóa / Mở khóa Sổ đầu bài trong Ma trận phân quyền!");
        return;
    }

    let emailNguoiDung = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') 
        ? window.dinhDanhGiaoVienToanCuc 
        : (typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '' 
            ? window.emailGiaoVienToanCuc 
            : (typeof maGvDangNhapHeThong !== 'undefined' ? maGvDangNhapHeThong : ''));

    if (!emailNguoiDung) {
        alert("⚠️ Vui lòng đăng nhập tài khoản trước khi thực hiện thao tác Khóa / Mở khóa Sổ đầu bài!");
        return;
    }

    let tuanSo = parseInt(String(tuanChon).replace(/\D/g, ''), 10);
    let daBiKhoa = window.kiemTraTuanDaKhoa(tuanChon);
    let hanhDongMoi = !daBiKhoa; // true: Khóa, false: Mở

    let namHocHienTai = namHocHeThongSDB || ((typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.NAM_HOC) ? window.thongSoHocVu.NAM_HOC : (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC ? thongSoHocVu.NAM_HOC : ''));
    let chuoiNamHoc = namHocHienTai ? ` (Năm học ${namHocHienTai})` : '';

    let thongBao = hanhDongMoi 
        ? `🔒 XÁC NHẬN KHÓA SỔ ĐẦU BÀI TOÀN TRƯỜNG:\n\nĐồng chí có chắc chắn muốn KHÓA Sổ đầu bài TUẦN ${tuanSo}${chuoiNamHoc} của TẤT CẢ CÁC LỚP TRONG TOÀN TRƯỜNG?\n\n- Sau khi khóa, giáo viên toàn trường chỉ có quyền XEM, không thể sửa đổi hay lưu đè dữ liệu ở bất kỳ lớp nào.\n- Dữ liệu tuần này được niêm phong để BGH kiểm tra, đánh giá chuyên môn.`
        : `🔓 XÁC NHẬN MỞ KHÓA SỔ TOÀN TRƯỜNG:\n\nĐồng chí có chắc chắn muốn MỞ KHÓA Sổ đầu bài TUẦN ${tuanSo}${chuoiNamHoc} cho toàn trường?\n\n- Toàn bộ các lớp trong Tuần ${tuanSo} sẽ được mở lại để giáo viên tiếp tục cập nhật, bổ sung bài dạy.`;

    if (!confirm(thongBao)) return;

    let btn = document.getElementById('btnKhoaSoDauBai');
    let textGoc = btn ? btn.innerHTML : '';
    if (btn) {
        btn.innerHTML = `<div class="dong-ho-quay dhq-nho text-white"></div> Đang xử lý...`;
        btn.disabled = true;
    }

    try {
        let payload = {
            thaoTac: 'khoaMoSoDauBai',
            tuan: tuanSo,
            namHoc: namHocHienTai,
            khoa: hanhDongMoi,
            emailTruyCap: emailNguoiDung
        };

        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify(payload)
        }, 2, 15000); // Giới hạn tối đa 2 lần thử, timeout 15s chống treo đợi lâu

        const ketQua = await phanHoi.json();

        if (ketQua.trangThai === 'thanh_cong') {
            alert("✅ " + ketQua.thongBao);
            
            // Cập nhật ngay RAM
            duLieuKhoaSoToanCuc[tuanSo] = {
                daKhoa: hanhDongMoi,
                tuan: tuanSo,
                namHoc: namHocHienTai,
                maTuan: ketQua.maTuan || ((namHocHienTai ? namHocHienTai + '_' : '') + 'Tuần ' + tuanSo),
                nguoiThucHien: emailNguoiDung,
                thoiGian: 'Vừa xong'
            };

            // Vẽ lại giao diện ngay tức thì
            thucThiKetXuatSoDauBaiLenLuoi();
        } else {
            alert("⛔ Thao tác thất bại: " + (ketQua.thongBao || "Lỗi không xác định từ máy chủ."));
        }
    } catch (loi) {
        alert("⚠️ " + window.moTaLoiMangHeThong(loi));
    } finally {
        if (btn) {
            btn.innerHTML = textGoc;
            btn.disabled = false;
        }
    }
}

// =========================================================================
// HÀM CẬP NHẬT TỰ ĐỘNG THỐNG KÊ CUỐI TRANG SỔ ĐẦU BÀI TRÊN LƯỚI
// =========================================================================
window.capNhatThongKeSDBTrenLuoi = function() {
    window.capNhatCanhBaoTienDoSDB();
    window.capNhatCanhBaoLechPPCTSDB();
    let vungThongKe = document.getElementById('khuVucThongKeSDB');
    if (!vungThongKe) return;

    let cacDong = document.querySelectorAll('#vungHienThiSoDauBai .bang-so-dau-bai-container table tbody tr');
    let tongSoTietThucHien = 0;
    let demTot = 0, demKha = 0, demTB = 0, demYeu = 0;
    let khongThucHienSang = 0, khongThucHienChieu = 0;

    cacDong.forEach(dong => {
        let cellMon = dong.querySelector('td[data-loai="mon"]');
        let mon = '';
        if (cellMon) {
            for (let node of cellMon.childNodes) {
                if (node.nodeType === 3) mon += node.textContent;
            }
            mon = mon.trim();
        }
        if (mon !== '') {
            tongSoTietThucHien++;

            let cellTenBai = dong.querySelector('td[data-loai="tenBai"]');
            let tenBai = '';
            if (cellTenBai) {
                let inpTenBai = cellTenBai.querySelector('textarea, input');
                tenBai = inpTenBai ? inpTenBai.value.trim() : cellTenBai.innerText.trim();
            }

            let cellXL = dong.querySelector('td[data-loai="xepLoai"]');
            let xl = '';
            if (cellXL) {
                let sel = cellXL.querySelector('select, input');
                xl = sel ? sel.value.trim() : cellXL.innerText.trim();
            }

            let cellChuKy = dong.querySelector('td[data-loai="chuKy"]');
            let chuKy = '';
            if (cellChuKy) {
                let inpChuKy = cellChuKy.querySelector('input, textarea');
                chuKy = inpChuKy ? inpChuKy.value.trim() : cellChuKy.innerText.trim();
            }

            if (xl === 'Tốt') demTot++;
            else if (xl === 'Khá') demKha++;
            else if (xl === 'TB') demTB++;
            else if (xl === 'Yếu') demYeu++;

            // Số tiết không thực hiện: tiết thiếu tên bài HOẶC thiếu xếp loại HOẶC thiếu ký tên (tương ứng Sáng / Chiều)
            if (tenBai === '' || xl === '' || xl === '-Chọn-' || chuKy === '') {
                let buoiNorm = String(dong.getAttribute('data-buoi') || '').trim().toLowerCase();
                if (buoiNorm === 'sáng') khongThucHienSang++;
                else khongThucHienChieu++;
            }
        }
    });

    let tongGioXepLoai = demTot + demKha + demTB + demYeu;
    let tongTietKhongThucHien = khongThucHienSang + khongThucHienChieu;
    vungThongKe.innerHTML = `
        <div>- Tổng số tiết học trong tuần: <span class="font-normal italic">${tongSoTietThucHien} .</span></div>
        <div>- Tổng số tiết không thực hiện: <span class="font-normal italic">${tongTietKhongThucHien} . (Sáng: ${khongThucHienSang}, Chiều: ${khongThucHienChieu})</span></div>
        <div>- Tổng số giờ xếp loại: <span class="font-normal italic">${tongGioXepLoai}/${tongSoTietThucHien} [${demTot} Tốt; ${demKha} Khá ; ${demTB} Đạt/TB; ${demYeu} Yếu]</span></div>
    `;
};

// =========================================================================
// HỘP THOẠI CẬP NHẬT Ý KIẾN & KÝ TÊN CỦA GVCN / BGH (HỖ TRỢ ÁP DỤNG HÀNG LOẠT CHO BGH)
// - GVCN: Mở hộp thoại "Thêm - Sửa ý kiến giáo viên chủ nhiệm", lưu và ký tên đầy đủ (Cột B sheet DM_GIAOVIEN).
// - BGH: Mở hộp thoại "Cập nhật ý kiến của BGH" (đã loại bỏ ô Phân hiệu/Điểm trường):
//   + Tích "Áp dụng chung cho các lớp còn lại": gán cho tất cả các lớp của tuần đó nhưng chưa ký.
//   + Chọn "Khối học": áp dụng cho tất cả các lớp thuộc khối đó trong tuần đó nhưng chưa ký.
//   + Chọn "Lớp": chọn lớp nào thì bổ sung thêm lớp đó (chỉ áp dụng cho những lớp chưa ký, đã ký rồi thì bỏ qua).
//   + Lưu trực tiếp lên máy chủ và đồng bộ bộ nhớ cục bộ để khi mở lại bất kỳ lớp nào đều có đầy đủ giá trị.
// =========================================================================
let tapHopLopBoSungModalBGH = new Set();

function layDanhSachTatCaLopTheoTuanSDB(tuanSo) {
    let tapLop = new Set();
    let selLop = document.getElementById('chonLopSo');
    if (selLop && selLop.options) {
        Array.from(selLop.options).forEach(opt => {
            let v = String(opt.value || '').trim().toUpperCase();
            if (v && !opt.disabled) tapLop.add(v);
        });
    }
    if (Array.isArray(duLieuTKBGopDaMap)) {
        duLieuTKBGopDaMap.forEach(d => {
            let t = parseInt(String(d['Tuần'] || '').replace(/\D/g, ''), 10) || 0;
            let l = String(d['Mã Lớp'] || '').trim().toUpperCase();
            if (l && (!tuanSo || t === tuanSo)) tapLop.add(l);
        });
    }
    if (tuDienGvcnTheoLopToanCuc) {
        Object.keys(tuDienGvcnTheoLopToanCuc).forEach(l => {
            let v = String(l || '').trim().toUpperCase();
            if (v) tapLop.add(v);
        });
    }
    return Array.from(tapLop).sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
}

function kiemTraLopDaKyBghTheoTuan(tuanSo, maLop, lopHienTai) {
    let lopUp = String(maLop || '').trim().toUpperCase();
    let khoa = `${tuanSo}_${lopUp}`;
    let rec = window.duLieuTongHopSDB && window.duLieuTongHopSDB[khoa];
    if (rec && String(rec.kyBGH || '').trim() !== '') return true;
    if (lopUp === String(lopHienTai || '').trim().toUpperCase()) {
        let elKy = document.getElementById('txtKyBGH');
        if (elKy && elKy.value.trim() !== '') return true;
    }
    return false;
}

window.dongModalCapNhatYKienSDB = function() {
    let modal = document.getElementById('modalCapNhatYKienSDB');
    if (modal) modal.remove();
    tapHopLopBoSungModalBGH.clear();
};

window.xoaLopBoSungModalBGH = function(maLop) {
    let lopUp = String(maLop || '').trim().toUpperCase();
    tapHopLopBoSungModalBGH.delete(lopUp);
    let selLop = document.getElementById('selLopApDungBGH');
    if (selLop && selLop.value.toUpperCase() === lopUp) {
        selLop.value = '';
    }
    window.capNhatTrangThaiPhamViModalBGH();
};

window.xuLyThayDoiCheckboxTatCaBGH = function() {
    let chk = document.getElementById('chkApDungTatCaBGH');
    let selKhoi = document.getElementById('selKhoiApDungBGH');
    let selLop = document.getElementById('selLopApDungBGH');
    // Khi bật hoặc tắt "Áp dụng chung cho các lớp còn lại", đặt lại Khối = --- và Lớp = --- để chuyển về Toàn trường (khi bật) hoặc Lớp hiện tại (khi tắt)
    if (selKhoi) selKhoi.value = '';
    if (selLop) selLop.value = '';
    tapHopLopBoSungModalBGH.clear();
    window.capNhatTrangThaiPhamViModalBGH();
};

window.xuLyThayDoiKhoiModalBGH = function() {
    window.capNhatTrangThaiPhamViModalBGH();
};

window.xuLyChonThemLopModalBGH = function(selectEl) {
    if (!selectEl) return;
    let lopVal = String(selectEl.value || '').trim().toUpperCase();
    if (lopVal) {
        tapHopLopBoSungModalBGH.add(lopVal);
    }
    window.capNhatTrangThaiPhamViModalBGH();
};

window.tinhToanPhamViLopApDungBGH = function(tuanSo, lopHienTai) {
    let mangLopTatCa = layDanhSachTatCaLopTheoTuanSDB(tuanSo);
    let chkTatCa = document.getElementById('chkApDungTatCaBGH');
    let selKhoi = document.getElementById('selKhoiApDungBGH');
    let selLop = document.getElementById('selLopApDungBGH');

    let isTatCa = !!(chkTatCa && chkTatCa.checked);
    let khoiChon = selKhoi ? String(selKhoi.value || '').trim() : '';
    let lopDangChonDropdown = selLop ? String(selLop.value || '').trim().toUpperCase() : '';

    let dsBoSung = new Set(tapHopLopBoSungModalBGH);
    if (lopDangChonDropdown) dsBoSung.add(lopDangChonDropdown);

    let tapLopUngVien = new Set();
    let cheDoHangLoat = false;

    if (khoiChon !== '') {
        // Khi chọn Khối học: áp dụng cho tất cả các lớp thuộc khối đó trong tuần + các lớp chọn bổ sung ở ô Lớp
        cheDoHangLoat = true;
        mangLopTatCa.forEach(lop => {
            let m = lop.match(/^\d+/) || lop.match(/\d+/);
            let k = m ? m[0] : '';
            if (k === khoiChon) tapLopUngVien.add(lop);
        });
        dsBoSung.forEach(l => tapLopUngVien.add(l));
    } else if (dsBoSung.size > 0) {
        // Khi không chọn Khối mà chọn Lớp: áp dụng cho lớp hiện tại + bổ sung thêm các lớp đã chọn
        cheDoHangLoat = true;
        if (lopHienTai) tapLopUngVien.add(String(lopHienTai).trim().toUpperCase());
        dsBoSung.forEach(l => tapLopUngVien.add(l));
    } else if (isTatCa) {
        // Khi tích "Áp dụng chung cho các lớp còn lại" (Khối = ---, Lớp = ---): áp dụng cho tất cả các lớp trong tuần
        cheDoHangLoat = true;
        mangLopTatCa.forEach(lop => tapLopUngVien.add(lop));
    } else {
        // Mặc định: chỉ lớp hiện tại đang mở
        if (lopHienTai) tapLopUngVien.add(String(lopHienTai).trim().toUpperCase());
    }

    let dsUngVien = Array.from(tapLopUngVien);
    let dsChuaKy = [];
    let dsDaKyBoQua = [];

    dsUngVien.forEach(lop => {
        if (kiemTraLopDaKyBghTheoTuan(tuanSo, lop, lopHienTai)) {
            dsDaKyBoQua.push(lop);
        } else {
            dsChuaKy.push(lop);
        }
    });

    return {
        cheDoHangLoat: cheDoHangLoat,
        dsUngVien: dsUngVien,
        dsChuaKy: dsChuaKy,
        dsDaKyBoQua: dsDaKyBoQua,
        dsBoSung: Array.from(dsBoSung)
    };
};

window.capNhatTrangThaiPhamViModalBGH = function() {
    let modal = document.getElementById('modalCapNhatYKienSDB');
    if (!modal) return;
    let tuanSo = parseInt(modal.getAttribute('data-tuan') || '0', 10);
    let lopHienTai = modal.getAttribute('data-lop') || '';

    let vungTag = document.getElementById('vungTheLopBoSungBGH');
    let vungTomTat = document.getElementById('vungTomTatPhamViBGH');
    let kq = window.tinhToanPhamViLopApDungBGH(tuanSo, lopHienTai);

    if (vungTag) {
        if (kq.dsBoSung.length > 0) {
            let htmlTags = kq.dsBoSung.map(l => {
                let daKy = kiemTraLopDaKyBghTheoTuan(tuanSo, l, lopHienTai);
                return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-bold border ${daKy ? 'bg-slate-100 text-slate-500 border-slate-300 line-through' : 'bg-blue-100 text-blue-900 border-blue-300'}">
                    <span>Lớp ${l}${daKy ? ' (Đã ký - bỏ qua)' : ''}</span>
                    <button type="button" onclick="xoaLopBoSungModalBGH('${l}')" class="text-red-600 hover:text-red-800 font-extrabold ml-0.5 leading-none" title="Bỏ lớp này">&times;</button>
                </span>`;
            }).join('');
            vungTag.innerHTML = `<div class="flex flex-wrap items-center gap-1.5 mt-2 pt-2 border-t border-[#b8cfee]">
                <span class="text-xs font-bold text-[#15428b]">Lớp bổ sung đã chọn:</span>
                ${htmlTags}
            </div>`;
            vungTag.classList.remove('hidden');
        } else {
            vungTag.innerHTML = '';
            vungTag.classList.add('hidden');
        }
    }

    if (vungTomTat) {
        if (!kq.cheDoHangLoat) {
            let daKyHT = kiemTraLopDaKyBghTheoTuan(tuanSo, lopHienTai, lopHienTai);
            vungTomTat.innerHTML = `<span class="text-xs text-slate-700">📌 Phạm vi: <b>Lớp ${lopHienTai}</b> (Tuần ${tuanSo})${daKyHT ? ' — <i>Lớp này đã có chữ ký BGH (bấm Lưu nếu muốn cập nhật lại ý kiến của lớp này)</i>' : ' — <span class="text-emerald-700 font-semibold">Chưa ký (sẽ gán chữ ký)</span>'}.</span>`;
        } else {
            let chuoiChuaKy = kq.dsChuaKy.length > 0 ? kq.dsChuaKy.join(', ') : 'Không có';
            let chuoiDaKy = kq.dsDaKyBoQua.length > 0 ? ` (Bỏ qua ${kq.dsDaKyBoQua.length} lớp đã ký: ${kq.dsDaKyBoQua.join(', ')})` : '';
            vungTomTat.innerHTML = `<span class="text-xs text-[#15428b]">📌 Sẽ gán nhận xét & chữ ký cho <b>${kq.dsChuaKy.length} lớp chưa ký</b> của Tuần ${tuanSo}: <b>${chuoiChuaKy}</b><span class="text-slate-600">${chuoiDaKy}</span>.</span>`;
        }
    }
};

window.luuYKienNhanXetTuModal = async function() {
    let modal = document.getElementById('modalCapNhatYKienSDB');
    if (!modal) return;

    let loai = modal.getAttribute('data-loai') || 'GVCN';
    let tenDayDu = modal.getAttribute('data-tendaydu') || '';
    let tuanSo = parseInt(modal.getAttribute('data-tuan') || '0', 10);
    let lopHienTai = String(modal.getAttribute('data-lop') || '').trim().toUpperCase();

    let txtModal = document.getElementById('modalTxtYKienSDB');
    let valNxMoi = txtModal ? txtModal.value.trim() : '';

    if (!tuanSo || !lopHienTai) {
        alert("Không xác định được Tuần hoặc Lớp hiện tại!");
        return;
    }
    if (window.kiemTraTuanDaKhoa(tuanSo)) {
        alert(`⛔ Sổ đầu bài Tuần ${tuanSo} đã bị khóa toàn trường. Không thể chỉnh sửa!`);
        return;
    }

    let namHocHienTai = namHocHeThongSDB ||
        ((typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu.NAM_HOC) ? window.thongSoHocVu.NAM_HOC : '') ||
        ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC) ? thongSoHocVu.NAM_HOC : '');

    let theChotQuyen = document.getElementById('theChotQuyenSDB');
    let madinhdanhGV = maGvDangNhapHeThong || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
    let emailNguoiLuu = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
        ? window.dinhDanhGiaoVienToanCuc
        : madinhdanhGV;

    let dsLopMucTieu = [];
    if (loai === 'GVCN') {
        dsLopMucTieu = [lopHienTai];
    } else {
        let phamVi = window.tinhToanPhamViLopApDungBGH(tuanSo, lopHienTai);
        if (!phamVi.cheDoHangLoat) {
            // Chế độ chỉ thao tác trên 1 lớp đang mở: nếu chưa ký thì gán mới, nếu đã ký thì cho phép cập nhật ý kiến của lớp đang mở
            dsLopMucTieu = [lopHienTai];
        } else {
            // Chế độ áp dụng hàng loạt (Tất cả / Khối / Lớp bổ sung): chỉ áp dụng cho những lớp chưa ký, đã ký rồi thì bỏ qua
            dsLopMucTieu = phamVi.dsChuaKy;
            if (dsLopMucTieu.length === 0) {
                alert(`ℹ️ Tất cả các lớp trong phạm vi đã chọn của Tuần ${tuanSo} đều đã có chữ ký BGH từ trước (Hệ thống tự động bỏ qua các lớp đã ký).`);
                return;
            }
        }
    }

    let duLieuGuiServer = [];
    let mapCapNhatRam = {};

    dsLopMucTieu.forEach(maLop => {
        let lopUp = String(maLop).trim().toUpperCase();
        let khoaTH = `${tuanSo}_${lopUp}`;
        let hienCo = (window.duLieuTongHopSDB && window.duLieuTongHopSDB[khoaTH])
            ? window.duLieuTongHopSDB[khoaTH]
            : { nxGVCN: '', kyGVCN: '', nxBGH: '', kyBGH: '', daLuu: false };

        let nxGVCN_Luu = String(hienCo.nxGVCN || '').trim();
        let kyGVCN_Luu = String(hienCo.kyGVCN || '').trim();
        let nxBGH_Luu = String(hienCo.nxBGH || '').trim();
        let kyBGH_Luu = String(hienCo.kyBGH || '').trim();

        // Nếu là lớp đang hiển thị trên lưới, lấy giá trị hiện tại trên ô nhập của phần còn lại (nếu có) để không làm mất chữ
        if (lopUp === lopHienTai) {
            let domNxGVCN = document.getElementById('txtNxGVCN');
            let domKyGVCN = document.getElementById('txtKyGVCN');
            let domNxBGH = document.getElementById('txtNxBGH');
            let domKyBGH = document.getElementById('txtKyBGH');
            if (loai === 'BGH') {
                if (domNxGVCN && domNxGVCN.value.trim() !== '') nxGVCN_Luu = domNxGVCN.value.trim();
                if (domKyGVCN && domKyGVCN.value.trim() !== '') kyGVCN_Luu = domKyGVCN.value.trim();
            } else {
                if (domNxBGH && domNxBGH.value.trim() !== '') nxBGH_Luu = domNxBGH.value.trim();
                if (domKyBGH && domKyBGH.value.trim() !== '') kyBGH_Luu = domKyBGH.value.trim();
            }
        }

        if (loai === 'GVCN') {
            nxGVCN_Luu = valNxMoi;
            if (tenDayDu) kyGVCN_Luu = tenDayDu;
        } else {
            nxBGH_Luu = valNxMoi;
            if (tenDayDu) kyBGH_Luu = tenDayDu;
        }

        let maLuuTruTH = `${namHocHienTai ? namHocHienTai + '_' : ''}${tuanSo}_${lopUp}_TONGHOP`;

        duLieuGuiServer.push({
            maLuuTru: maLuuTruTH,
            namHoc: namHocHienTai,
            tuan: tuanSo,
            maLop: lopUp,
            thu: 'TONGHOP',
            ngay: '',
            buoi: 'TONGHOP',
            tiet: 'TONGHOP',
            mon: 'Tổng hợp đánh giá tuần',
            tietPPCT: nxGVCN_Luu,
            tenBai: kyGVCN_Luu,
            nhanXet: nxBGH_Luu,
            xepLoai: kyBGH_Luu,
            chuKy: '',
            chuyenCan: ''
        });

        mapCapNhatRam[khoaTH] = {
            nxGVCN: nxGVCN_Luu,
            kyGVCN: kyGVCN_Luu,
            nxBGH: nxBGH_Luu,
            kyBGH: kyBGH_Luu,
            maLuuTru: maLuuTruTH,
            daLuu: true,
            thoiDiemLuu: Date.now()
        };
    });

    let btnLuuModal = document.getElementById('btnLuuModalYKienSDB');
    let btnDongModal = document.getElementById('btnDongModalYKienSDB');
    let textGoc = btnLuuModal ? btnLuuModal.innerHTML : 'Lưu';
    if (btnLuuModal) {
        btnLuuModal.disabled = true;
        btnLuuModal.innerHTML = `⏳ Đang lưu...`;
    }
    if (btnDongModal) btnDongModal.disabled = true;

    dangTaiDuLieuSoDauBai = true;

    try {
        const payload = {
            thaoTac: 'luuSoDauBaiDongBo',
            tuan: String(tuanSo),
            namHoc: namHocHienTai,
            lop: lopHienTai,
            duLieu: duLieuGuiServer,
            emailTruyCap: emailNguoiLuu
        };

        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify(payload)
        });
        const ketQua = await phanHoi.json();

        if (ketQua && ketQua.trangThai === 'thanh_cong') {
            if (!window.duLieuTongHopSDB) window.duLieuTongHopSDB = {};
            Object.keys(mapCapNhatRam).forEach(kTH => {
                window.duLieuTongHopSDB[kTH] = mapCapNhatRam[kTH];
                boNhoTamTongHopVuaLuu[kTH] = mapCapNhatRam[kTH];
            });

            // Nếu lớp đang mở nằm trong danh sách được cập nhật thì hiển thị ngay lên giao diện hiện tại
            let khoaHienTai = `${tuanSo}_${lopHienTai}`;
            if (mapCapNhatRam[khoaHienTai]) {
                let daCapNhat = mapCapNhatRam[khoaHienTai];
                if (loai === 'GVCN') {
                    let elNx = document.getElementById('txtNxGVCN');
                    let elKy = document.getElementById('txtKyGVCN');
                    if (elNx) {
                        elNx.value = daCapNhat.nxGVCN;
                        elNx.style.height = 'auto';
                        elNx.style.height = elNx.scrollHeight + 'px';
                    }
                    if (elKy) elKy.value = daCapNhat.kyGVCN;
                } else {
                    let elNx = document.getElementById('txtNxBGH');
                    let elKy = document.getElementById('txtKyBGH');
                    if (elNx) {
                        elNx.value = daCapNhat.nxBGH;
                        elNx.style.height = 'auto';
                        elNx.style.height = elNx.scrollHeight + 'px';
                    }
                    if (elKy) elKy.value = daCapNhat.kyBGH;
                }
            }

            // Nếu trên lưới không có dòng tiết học nào đang sửa dở thì tắt cờ chưa lưu để chuyển lớp không bị hỏi
            let coDongTietDangSua = document.querySelector('#vungHienThiSoDauBai .bang-so-dau-bai-container tbody tr[data-thaydoi="true"]');
            if (!coDongTietDangSua) {
                coThayDoiChuaLuu_SDB = false;
            }

            window.dongModalCapNhatYKienSDB();

            if (loai === 'BGH' && dsLopMucTieu.length > 1) {
                alert(`✅ Đã lưu ý kiến và chữ ký BGH thành công cho ${dsLopMucTieu.length} lớp (Tuần ${tuanSo}):\n${dsLopMucTieu.join(', ')}`);
            }
        } else {
            throw new Error((ketQua && ketQua.thongBao) ? ketQua.thongBao : 'Phản hồi máy chủ không thành công.');
        }
    } catch (loi) {
        alert('⚠️ Lưu ý kiến nhận xét lên máy chủ thất bại: ' + loi.message);
        if (btnLuuModal) {
            btnLuuModal.disabled = false;
            btnLuuModal.innerHTML = textGoc;
        }
        if (btnDongModal) btnDongModal.disabled = false;
    } finally {
        dangTaiDuLieuSoDauBai = false;
    }
};

window.kichHoatGhiNhanXet = function(loai, tenNguoiDung) {
    let daDangNhap = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '') || (maGvDangNhapHeThong !== '');
    if (!daDangNhap) {
        return alert("⚠️ Vui lòng đăng nhập qua nút Đăng nhập để thực hiện thao tác ghi nhận xét và ký tên!");
    }

    let tuanChon = document.getElementById('chonTuanSo')?.value || '';
    let lopChon = document.getElementById('chonLopSo')?.value || '';
    if (!tuanChon || !lopChon) {
        return alert("Vui lòng chọn Tuần và Lớp trước khi thực hiện!");
    }
    if (window.kiemTraTuanDaKhoa(tuanChon)) {
        return alert(`⛔ Sổ đầu bài Tuần này đã bị khóa toàn trường. Không thể chỉnh sửa!`);
    }

    let tuanSo = parseInt(String(tuanChon).replace(/\D/g, ''), 10) || 0;
    let lopHienTai = String(lopChon).trim().toUpperCase();
    let tenDayDu = window.layHoTenDayDuGiaoVienSDB(tenNguoiDung);

    let txtNx = document.getElementById(`txtNx${loai}`);
    let cauMau = loai === 'GVCN'
        ? "Học sinh tích cực học. Tỷ lệ chuyên cần tương đối đảm bảo"
        : "Thực hiện đúng kế hoạch";
    let giaTriHienTai = (txtNx && txtNx.value.trim() !== '') ? txtNx.value.trim() : cauMau;

    window.dongModalCapNhatYKienSDB();
    tapHopLopBoSungModalBGH.clear();

    let tieuDeModal = loai === 'GVCN'
        ? 'Thêm - Sửa ý kiến giáo viên chủ nhiệm'
        : 'Cập nhật ý kiến của BGH';
    let nhanYKien = loai === 'GVCN' ? 'Ý kiến GVCN:' : 'Ý kiến BGH:';

    let htmlKhoiMoRongBGH = '';
    if (loai === 'BGH') {
        let mangLopTatCa = layDanhSachTatCaLopTheoTuanSDB(tuanSo);
        let tapKhoi = new Set();
        mangLopTatCa.forEach(lop => {
            let m = lop.match(/^\d+/) || lop.match(/\d+/);
            if (m) tapKhoi.add(m[0]);
        });
        let mangKhoi = Array.from(tapKhoi).sort((a, b) => parseInt(a, 10) - parseInt(b, 10));

        let optionsKhoi = `<option value="">---</option>` + mangKhoi.map(k => `<option value="${k}">Khối ${k}</option>`).join('');
        let optionsLop = `<option value="">---</option>` + mangLopTatCa.map(l => {
            let daKy = kiemTraLopDaKyBghTheoTuan(tuanSo, l, lopHienTai);
            return `<option value="${l}">${l}${daKy ? ' (Đã ký)' : ''}</option>`;
        }).join('');

        htmlKhoiMoRongBGH = `
            <div class="mt-4 flex items-center gap-2">
                <input type="checkbox" id="chkApDungTatCaBGH" onchange="xuLyThayDoiCheckboxTatCaBGH()" class="w-4 h-4 cursor-pointer accent-blue-700">
                <label for="chkApDungTatCaBGH" class="text-[13.5px] text-slate-900 cursor-pointer select-none font-medium">Áp dụng chung cho các lớp còn lại</label>
            </div>
            <div class="mt-3.5 flex flex-wrap items-center gap-6">
                <div class="flex items-center gap-2">
                    <label for="selKhoiApDungBGH" class="text-[13.5px] text-slate-800 whitespace-nowrap">Khối học:</label>
                    <select id="selKhoiApDungBGH" onchange="xuLyThayDoiKhoiModalBGH()" class="bg-white border border-[#9cb2ce] rounded-sm px-2.5 py-1 text-[13.5px] text-slate-900 outline-none focus:border-blue-600 min-w-[130px] cursor-pointer shadow-inner">
                        ${optionsKhoi}
                    </select>
                </div>
                <div class="flex items-center gap-2">
                    <label for="selLopApDungBGH" class="text-[13.5px] text-slate-800 whitespace-nowrap">Lớp:</label>
                    <select id="selLopApDungBGH" onchange="xuLyChonThemLopModalBGH(this)" class="bg-white border border-[#9cb2ce] rounded-sm px-2.5 py-1 text-[13.5px] text-slate-900 outline-none focus:border-blue-600 min-w-[130px] cursor-pointer shadow-inner">
                        ${optionsLop}
                    </select>
                </div>
            </div>
            <div id="vungTheLopBoSungBGH" class="hidden"></div>
            <div id="vungTomTatPhamViBGH" class="mt-2.5 pt-2 border-t border-[#c4d8f2]"></div>
        `;
    }

    let modalDiv = document.createElement('div');
    modalDiv.id = 'modalCapNhatYKienSDB';
    modalDiv.setAttribute('data-loai', loai);
    modalDiv.setAttribute('data-tendaydu', tenDayDu);
    modalDiv.setAttribute('data-tuan', String(tuanSo));
    modalDiv.setAttribute('data-lop', lopHienTai);
    modalDiv.className = 'fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 backdrop-blur-[1px] p-3';
    modalDiv.style.fontFamily = 'Tahoma, Arial, sans-serif';

    modalDiv.innerHTML = `
        <div class="w-full max-w-[660px] rounded-[6px] border border-[#8ba7cf] bg-[#cedff5] shadow-2xl overflow-hidden select-none" onclick="event.stopPropagation()">
            <!-- Thanh tiêu đề hộp thoại -->
            <div class="flex items-center justify-between px-3 py-1.5 border-b border-[#99bbe8]" style="background: linear-gradient(180deg, #e4effc 0%, #bdd3f2 100%);">
                <div class="flex items-center gap-2">
                    <svg class="w-4 h-4 text-[#15428b] flex-none" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="1" y="2" width="14" height="12" rx="1" fill="#ffffff" stroke="#3b6ea5" stroke-width="1.2"/>
                        <rect x="1" y="2" width="14" height="3.2" fill="#4b83c3"/>
                        <line x1="3.5" y1="7.5" x2="6" y2="7.5" stroke="#4b83c3" stroke-width="1.2"/>
                        <line x1="7.5" y1="7.5" x2="12.5" y2="7.5" stroke="#9ab4d6" stroke-width="1.2"/>
                        <line x1="3.5" y1="10.5" x2="6" y2="10.5" stroke="#4b83c3" stroke-width="1.2"/>
                        <line x1="7.5" y1="10.5" x2="12.5" y2="10.5" stroke="#9ab4d6" stroke-width="1.2"/>
                    </svg>
                    <span class="font-bold text-[13.5px] text-[#15428b] tracking-tight">${tieuDeModal}</span>
                </div>
                <button type="button" onclick="dongModalCapNhatYKienSDB()" class="w-5 h-5 flex items-center justify-center rounded-[2px] border border-[#8ba7cf] text-[#3b5a82] hover:bg-red-500 hover:text-white hover:border-red-600 transition-colors font-bold text-xs leading-none cursor-pointer" style="background: linear-gradient(180deg, #ffffff 0%, #d4e3f7 100%);" title="Đóng">&times;</button>
            </div>

            <!-- Khung nội dung chính -->
            <div class="p-2.5">
                <div class="rounded-[5px] border border-[#99bbe8] bg-[#dfe9f6] p-4">
                    <div class="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-3">
                        <label for="modalTxtYKienSDB" class="text-[13.5px] text-slate-900 sm:w-[95px] flex-none pt-1">${nhanYKien}</label>
                        <textarea id="modalTxtYKienSDB" rows="3" class="flex-1 w-full bg-white border border-[#b5b8c8] focus:border-blue-600 rounded-[2px] p-2 text-[14px] text-slate-900 outline-none resize-y min-h-[78px] shadow-inner"></textarea>
                    </div>
                    ${htmlKhoiMoRongBGH}
                </div>
            </div>

            <!-- Thanh nút bấm dưới cùng -->
            <div class="px-3 pb-2.5 pt-0.5 flex items-center justify-end gap-2">
                <button type="button" id="btnLuuModalYKienSDB" onclick="luuYKienNhanXetTuModal()" class="min-w-[78px] px-4 py-1 text-[13px] text-slate-900 border border-[#8a9ba8] rounded-[3px] hover:border-[#4b83c3] active:translate-y-[0.5px] cursor-pointer shadow-xs font-medium" style="background: linear-gradient(180deg, #ffffff 0%, #e1e6eb 100%);">
                    Lưu
                </button>
                <button type="button" id="btnLuuVaKySoModalYKienSDB" onclick="luuVaKySoYKienTuModal()" class="min-w-[110px] px-3.5 py-1 text-[13px] text-white border border-blue-700 rounded-[3px] bg-blue-600 hover:bg-blue-700 active:translate-y-[0.5px] cursor-pointer shadow-xs font-semibold">
                    ✍️ Lưu &amp; Ký số
                </button>
                <button type="button" id="btnDongModalYKienSDB" onclick="dongModalCapNhatYKienSDB()" class="min-w-[78px] px-4 py-1 text-[13px] text-slate-900 border border-[#8a9ba8] rounded-[3px] hover:border-[#4b83c3] active:translate-y-[0.5px] cursor-pointer shadow-xs font-medium" style="background: linear-gradient(180deg, #ffffff 0%, #e1e6eb 100%);">
                    Đóng
                </button>
            </div>
        </div>
    `;

    document.body.appendChild(modalDiv);

    let ta = document.getElementById('modalTxtYKienSDB');
    if (ta) {
        ta.value = giaTriHienTai;
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
    }

    if (loai === 'BGH') {
        window.capNhatTrangThaiPhamViModalBGH();
    }
};


// =========================================================================
// [NÂNG CẤP]: HỆ THỐNG ĐIỂM DANH SĨ SỐ & HỌC SINH VẮNG (P / KP) TRÊN Ô C.CẦN
// =========================================================================
window.dongBoSiSoTuDanhMucLopSDB = function() {
    let tbodyDMLop = document.getElementById('vungDuLieuDanhMucLop');
    if (tbodyDMLop) {
        tbodyDMLop.querySelectorAll('tr').forEach(tr => {
            let inputs = tr.querySelectorAll('input');
            if (inputs && inputs.length >= 4) {
                let maLop = String(inputs[0].value || '').trim().toUpperCase();
                let siSo = parseInt(String(inputs[3].value || '').replace(/\D/g, ''), 10) || 0;
                if (maLop && siSo > 0) {
                    tuDienSiSoTheoLopToanCuc[maLop] = siSo;
                }
            }
        });
    }
    if (typeof duLieuDanhMucLop !== 'undefined' && Array.isArray(duLieuDanhMucLop)) {
        duLieuDanhMucLop.forEach(lop => {
            let maLop = String(lop.maLop || '').trim().toUpperCase();
            let siSo = parseInt(String(lop.siSo || '').replace(/\D/g, ''), 10) || 0;
            if (maLop && siSo > 0) {
                tuDienSiSoTheoLopToanCuc[maLop] = siSo;
            }
        });
    }
};

window.laySiSoChuanCuaLopSDB = function(lopChon) {
    if (!lopChon) return 0;
    let lopUp = String(lopChon).trim().toUpperCase();
    window.dongBoSiSoTuDanhMucLopSDB();
    if (tuDienSiSoTheoLopToanCuc[lopUp]) return tuDienSiSoTheoLopToanCuc[lopUp];
    let nguonHV = (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu)
        ? window.thongSoHocVu
        : ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu) ? thongSoHocVu : null);
    if (nguonHV && nguonHV.SI_SO_THEO_LOP && nguonHV.SI_SO_THEO_LOP[lopUp]) {
        return parseInt(nguonHV.SI_SO_THEO_LOP[lopUp], 10) || 0;
    }
    return 0;
};

window.taoHtmlVaTextChuyenCanSDB = function(chiTiet, chuoiGoc, coQuyenSua) {
    let textHienThi = String(chuoiGoc || '').trim();
    let tooltipParts = [];
    let htmlNoiDung = '';

    if (chiTiet && (parseInt(chiTiet.tongSiSo, 10) || 0) > 0) {
        let tong = parseInt(chiTiet.tongSiSo, 10) || 0;
        let dsP = Array.isArray(chiTiet.dsVangCoPhep) ? chiTiet.dsVangCoPhep.filter(Boolean) : [];
        let dsKP = Array.isArray(chiTiet.dsVangKhongPhep) ? chiTiet.dsVangKhongPhep.filter(Boolean) : [];
        let p = dsP.length > 0 ? dsP.length : (parseInt(chiTiet.vangCoPhep, 10) || 0);
        let kp = dsKP.length > 0 ? dsKP.length : (parseInt(chiTiet.vangKhongPhep, 10) || 0);
        let coMat = Math.max(0, tong - p - kp);

        textHienThi = (p === 0 && kp === 0) ? `${coMat}/${tong}` : `${coMat}/${tong} (P:${p}, KP:${kp})`;

        if (p > 0) tooltipParts.push(`Có phép (${p}): ${dsP.length > 0 ? dsP.join(', ') : 'Chưa ghi tên'}`);
        if (kp > 0) tooltipParts.push(`Không phép (${kp}): ${dsKP.length > 0 ? dsKP.join(', ') : 'Chưa ghi tên'}`);
        if (p === 0 && kp === 0) tooltipParts.push(`Đi học đủ: ${coMat}/${tong}`);

        let dong2Html = (p > 0 || kp > 0)
            ? `<span class="block text-[10.5px] leading-tight font-semibold text-rose-700">P:${p}, KP:${kp}</span>`
            : '';
        htmlNoiDung = `<div class="leading-tight py-0.5">
            <span class="block font-bold text-slate-800">${coMat}/${tong}</span>
            ${dong2Html}
        </div>`;
    } else if (textHienThi !== '') {
        htmlNoiDung = `<span class="font-bold text-slate-800 block text-center">${textHienThi}</span>`;
        tooltipParts.push(textHienThi);
    } else {
        htmlNoiDung = `<span class="text-slate-400 font-semibold">${coQuyenSua ? '...' : ''}</span>`;
    }

    let safeVal = textHienThi.replace(/"/g, '&quot;');
    let hiddenInp = `<input type="hidden" data-cc-value="true" value="${safeVal}">`;

    if (coQuyenSua) {
        return {
            html: `${hiddenInp}<button type="button" onclick="moModalChuyenCanSDB(this)" class="w-full min-h-[28px] px-1 rounded hover:bg-blue-50 transition-colors cursor-pointer text-center outline-none">${htmlNoiDung}</button>`,
            text: textHienThi,
            tooltip: tooltipParts.join(' | ')
        };
    } else {
        return {
            html: `${hiddenInp}<div class="w-full text-center ${textHienThi ? '' : 'opacity-70'}">${htmlNoiDung}</div>`,
            text: textHienThi,
            tooltip: tooltipParts.join(' | ')
        };
    }
};

let trangThaiModalChuyenCan = { tdCell: null, tr: null, dsVang: [] };

window.dongModalChuyenCanSDB = function() {
    let m = document.getElementById('modalChuyenCanSDB');
    if (m) m.remove();
    trangThaiModalChuyenCan = { tdCell: null, tr: null, dsVang: [] };
};

window.layGoiYHocSinhLopSDB = function(lopChon) {
    let tapTen = new Set();
    let lopUp = String(lopChon || '').trim().toUpperCase();
    if (!lopUp) return [];
    if (Array.isArray(duLieuTKBGopDaMap)) {
        duLieuTKBGopDaMap.forEach(d => {
            if (String(d['Mã Lớp'] || '').trim().toUpperCase() === lopUp && d.ChiTietChuyenCan) {
                let ct = d.ChiTietChuyenCan;
                if (Array.isArray(ct.dsVangCoPhep)) ct.dsVangCoPhep.forEach(t => { if (t) tapTen.add(String(t).trim()); });
                if (Array.isArray(ct.dsVangKhongPhep)) ct.dsVangKhongPhep.forEach(t => { if (t) tapTen.add(String(t).trim()); });
            }
        });
    }
    if (window.duLieuDiemDanhSDB) {
        Object.keys(window.duLieuDiemDanhSDB).forEach(k => {
            if (k.indexOf('_' + lopUp + '_') !== -1 && window.duLieuDiemDanhSDB[k]) {
                let ct = window.duLieuDiemDanhSDB[k];
                if (Array.isArray(ct.dsVangCoPhep)) ct.dsVangCoPhep.forEach(t => { if (t) tapTen.add(String(t).trim()); });
                if (Array.isArray(ct.dsVangKhongPhep)) ct.dsVangKhongPhep.forEach(t => { if (t) tapTen.add(String(t).trim()); });
            }
        });
    }
    return Array.from(tapTen).sort((a, b) => a.localeCompare(b, 'vi'));
};

window.capNhatHienThiModalChuyenCan = function() {
    let tongEl = document.getElementById('ccTongSiSo');
    let soPEl = document.getElementById('ccSoVangP');
    let soKPEl = document.getElementById('ccSoVangKP');
    let coMatEl = document.getElementById('ccSoCoMat');
    let listEl = document.getElementById('ccDanhSachVang');

    let dsP = trangThaiModalChuyenCan.dsVang.filter(x => x.loai === 'P');
    let dsKP = trangThaiModalChuyenCan.dsVang.filter(x => x.loai === 'KP');

    if (soPEl && trangThaiModalChuyenCan.dsVang.length > 0) soPEl.value = dsP.length;
    if (soKPEl && trangThaiModalChuyenCan.dsVang.length > 0) soKPEl.value = dsKP.length;

    let tong = parseInt(tongEl ? tongEl.value : '0', 10) || 0;
    let p = parseInt(soPEl ? soPEl.value : '0', 10) || 0;
    let kp = parseInt(soKPEl ? soKPEl.value : '0', 10) || 0;
    let coMat = Math.max(0, tong - p - kp);
    if (coMatEl) coMatEl.innerText = `${coMat}/${tong}`;

    if (listEl) {
        if (trangThaiModalChuyenCan.dsVang.length === 0) {
            listEl.innerHTML = `<div class="text-xs text-slate-500 italic py-2 text-center">Chưa có học sinh vắng nào được thêm.</div>`;
        } else {
            listEl.innerHTML = trangThaiModalChuyenCan.dsVang.map((item, idx) => {
                let isP = item.loai === 'P';
                return `<div class="flex items-center justify-between gap-2 bg-white border border-slate-200 rounded px-2.5 py-1.5 text-xs">
                    <span class="font-bold text-slate-800">${idx + 1}. ${item.ten}</span>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="doiLoaiVangModalCC(${idx})" class="px-2 py-0.5 rounded font-bold cursor-pointer ${isP ? 'bg-amber-100 text-amber-800 border border-amber-300' : 'bg-red-100 text-red-700 border border-red-300'}" title="Bấm để đổi giữa Có phép / Không phép">${isP ? 'Có phép (P)' : 'Không phép (KP)'}</button>
                        <button type="button" onclick="xoaHocSinhVangModalCC(${idx})" class="text-red-600 hover:bg-red-50 px-1.5 py-0.5 rounded font-bold cursor-pointer" title="Xóa">&times;</button>
                    </div>
                </div>`;
            }).join('');
        }
    }
};

window.themHocSinhVangModalCC = function(loai) {
    let inpTen = document.getElementById('ccNhapTenHS');
    if (!inpTen) return;
    let rawTen = String(inpTen.value || '').trim();
    if (!rawTen) {
        inpTen.focus();
        return;
    }
    let cacTen = rawTen.split(/[,\n;]/).map(s => s.trim()).filter(Boolean);
    cacTen.forEach(ten => {
        trangThaiModalChuyenCan.dsVang.push({ ten: ten, loai: loai === 'KP' ? 'KP' : 'P' });
    });
    inpTen.value = '';
    inpTen.focus();
    window.capNhatHienThiModalChuyenCan();
};

window.doiLoaiVangModalCC = function(idx) {
    if (!trangThaiModalChuyenCan.dsVang[idx]) return;
    trangThaiModalChuyenCan.dsVang[idx].loai = trangThaiModalChuyenCan.dsVang[idx].loai === 'P' ? 'KP' : 'P';
    window.capNhatHienThiModalChuyenCan();
};

window.xoaHocSinhVangModalCC = function(idx) {
    trangThaiModalChuyenCan.dsVang.splice(idx, 1);
    if (trangThaiModalChuyenCan.dsVang.length === 0) {
        let soPEl = document.getElementById('ccSoVangP');
        let soKPEl = document.getElementById('ccSoVangKP');
        if (soPEl) soPEl.value = 0;
        if (soKPEl) soKPEl.value = 0;
    }
    window.capNhatHienThiModalChuyenCan();
};

window.chepSiSoTietTruocModalCC = function() {
    let trHienTai = trangThaiModalChuyenCan.tr;
    if (!trHienTai) return;
    let prev = trHienTai.previousElementSibling;
    let ctTimThay = null;
    while (prev) {
        let tdPrev = prev.querySelector('td[data-loai="chuyenCan"]');
        if (tdPrev) {
            let rawCT = tdPrev.getAttribute('data-chitiet-cc');
            if (rawCT) {
                try {
                    let parsed = JSON.parse(decodeURIComponent(rawCT));
                    if (parsed && (parseInt(parsed.tongSiSo, 10) || 0) > 0) {
                        ctTimThay = parsed;
                        break;
                    }
                } catch (e) {}
            }
        }
        prev = prev.previousElementSibling;
    }
    if (!ctTimThay) {
        alert("Chưa có tiết trước đó trong tuần này có dữ liệu sĩ số để sao chép!");
        return;
    }
    let tongEl = document.getElementById('ccTongSiSo');
    let soPEl = document.getElementById('ccSoVangP');
    let soKPEl = document.getElementById('ccSoVangKP');
    if (tongEl) tongEl.value = ctTimThay.tongSiSo || 0;
    trangThaiModalChuyenCan.dsVang = [];
    if (Array.isArray(ctTimThay.dsVangCoPhep)) {
        ctTimThay.dsVangCoPhep.forEach(t => trangThaiModalChuyenCan.dsVang.push({ ten: t, loai: 'P' }));
    }
    if (Array.isArray(ctTimThay.dsVangKhongPhep)) {
        ctTimThay.dsVangKhongPhep.forEach(t => trangThaiModalChuyenCan.dsVang.push({ ten: t, loai: 'KP' }));
    }
    if (soPEl) soPEl.value = ctTimThay.vangCoPhep || 0;
    if (soKPEl) soKPEl.value = ctTimThay.vangKhongPhep || 0;
    window.capNhatHienThiModalChuyenCan();
};

window.apDungModalChuyenCanSDB = function(xoaTrang = false) {
    let td = trangThaiModalChuyenCan.tdCell;
    let tr = trangThaiModalChuyenCan.tr;
    if (!td || !tr) {
        window.dongModalChuyenCanSDB();
        return;
    }

    let chiTietMoi = null;
    if (!xoaTrang) {
        let tong = parseInt(document.getElementById('ccTongSiSo')?.value || '0', 10) || 0;
        let dsP = trangThaiModalChuyenCan.dsVang.filter(x => x.loai === 'P').map(x => x.ten);
        let dsKP = trangThaiModalChuyenCan.dsVang.filter(x => x.loai === 'KP').map(x => x.ten);
        let p = dsP.length > 0 ? dsP.length : (parseInt(document.getElementById('ccSoVangP')?.value || '0', 10) || 0);
        let kp = dsKP.length > 0 ? dsKP.length : (parseInt(document.getElementById('ccSoVangKP')?.value || '0', 10) || 0);

        if (tong <= 0 && (p > 0 || kp > 0)) {
            alert("⚠️ Vui lòng nhập Tổng số học sinh của lớp!");
            document.getElementById('ccTongSiSo')?.focus();
            return;
        }
        if (p + kp > tong && tong > 0) {
            alert("⚠️ Tổng số học sinh vắng không được lớn hơn Tổng sĩ số của lớp!");
            return;
        }
        if (tong > 0) {
            chiTietMoi = {
                tongSiSo: tong,
                coMat: Math.max(0, tong - p - kp),
                vangCoPhep: p,
                vangKhongPhep: kp,
                dsVangCoPhep: dsP,
                dsVangKhongPhep: dsKP
            };
        }
    }

    let tomTat = window.taoHtmlVaTextChuyenCanSDB(chiTietMoi, '', true);
    td.innerHTML = tomTat.html;
    td.setAttribute('data-chitiet-cc', encodeURIComponent(JSON.stringify(chiTietMoi)));
    td.setAttribute('title', tomTat.tooltip || '');

    coThayDoiChuaLuu_SDB = true;
    danhDauDongThayDoi(tr);
    if (typeof window.capNhatMauChuDongDaKy === 'function') {
        window.capNhatMauChuDongDaKy(tr);
    }
    window.dongModalChuyenCanSDB();
};

window.moModalChuyenCanSDB = function(btnEl) {
    let tuanChon = document.getElementById('chonTuanSo')?.value || '';
    let lopChon = document.getElementById('chonLopSo')?.value || '';
    if (!tuanChon || !lopChon) return;
    if (window.kiemTraTuanDaKhoa(tuanChon)) return;

    let td = btnEl.closest('td[data-loai="chuyenCan"]');
    let tr = btnEl.closest('tr');
    if (!td || !tr) return;

    window.dongModalChuyenCanSDB();
    trangThaiModalChuyenCan.tdCell = td;
    trangThaiModalChuyenCan.tr = tr;

    let chiTietCu = null;
    let rawCT = td.getAttribute('data-chitiet-cc');
    if (rawCT) {
        try { chiTietCu = JSON.parse(decodeURIComponent(rawCT)); } catch (e) { chiTietCu = null; }
    }

    let siSoMacDinh = window.laySiSoChuanCuaLopSDB(lopChon);
    let tongInit = (chiTietCu && chiTietCu.tongSiSo > 0) ? chiTietCu.tongSiSo : (siSoMacDinh > 0 ? siSoMacDinh : '');
    let pInit = chiTietCu ? (chiTietCu.vangCoPhep || 0) : 0;
    let kpInit = chiTietCu ? (chiTietCu.vangKhongPhep || 0) : 0;

    trangThaiModalChuyenCan.dsVang = [];
    if (chiTietCu) {
        if (Array.isArray(chiTietCu.dsVangCoPhep)) {
            chiTietCu.dsVangCoPhep.forEach(t => trangThaiModalChuyenCan.dsVang.push({ ten: t, loai: 'P' }));
        }
        if (Array.isArray(chiTietCu.dsVangKhongPhep)) {
            chiTietCu.dsVangKhongPhep.forEach(t => trangThaiModalChuyenCan.dsVang.push({ ten: t, loai: 'KP' }));
        }
    }

    let tietTxt = tr.querySelector('td[data-loai="tietSDB"]')?.innerText.trim() || '';
    let buoiTxt = tr.getAttribute('data-buoi') || '';
    let dsGoiY = window.layGoiYHocSinhLopSDB(lopChon);
    let datalistHtml = `<datalist id="datalistGoiYHsVangSDB">${dsGoiY.map(t => `<option value="${t.replace(/"/g, '&quot;')}">`).join('')}</datalist>`;

    let modalDiv = document.createElement('div');
    modalDiv.id = 'modalChuyenCanSDB';
    modalDiv.className = 'fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 backdrop-blur-[1px] p-3';
    modalDiv.onclick = () => window.dongModalChuyenCanSDB();

    modalDiv.innerHTML = `
        <div class="w-full max-w-[520px] rounded-lg border border-blue-300 bg-white shadow-2xl overflow-hidden" onclick="event.stopPropagation()">
            <div class="flex items-center justify-between px-4 py-2.5 bg-blue-900 text-white">
                <span class="font-bold text-sm">Điểm danh chuyên cần — Lớp ${lopChon} (${buoiTxt} - Tiết ${tietTxt})</span>
                <button type="button" onclick="dongModalChuyenCanSDB()" class="text-white/80 hover:text-white font-bold text-lg leading-none cursor-pointer">&times;</button>
            </div>
            <div class="p-4 space-y-3 text-sm">
                <div class="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded p-2.5">
                    <div class="flex items-center gap-2">
                        <label for="ccTongSiSo" class="font-bold text-slate-700">Tổng sĩ số:</label>
                        <input type="number" id="ccTongSiSo" min="0" value="${tongInit}" oninput="capNhatHienThiModalChuyenCan()" class="w-20 px-2 py-1 border border-blue-300 rounded text-center font-extrabold text-blue-900 outline-none focus:ring-1 focus:ring-blue-500">
                    </div>
                    <div class="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                        Có mặt: <span id="ccSoCoMat" class="text-sm font-extrabold">0/0</span>
                    </div>
                    <button type="button" onclick="chepSiSoTietTruocModalCC()" class="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 px-2.5 py-1 rounded cursor-pointer" title="Sao chép sĩ số từ tiết liền trước">📋 Chép tiết trước</button>
                </div>

                <div class="grid grid-cols-2 gap-3">
                    <div class="flex items-center justify-between bg-amber-50 border border-amber-200 rounded px-3 py-1.5">
                        <label for="ccSoVangP" class="text-xs font-bold text-amber-900">Vắng có phép (P):</label>
                        <input type="number" id="ccSoVangP" min="0" value="${pInit}" readonly tabindex="-1" title="Tự động đếm theo danh sách học sinh vắng bên dưới" class="w-16 px-1.5 py-0.5 border border-amber-300 bg-amber-100/60 rounded text-center font-bold text-amber-900 outline-none cursor-not-allowed select-none">
                    </div>
                    <div class="flex items-center justify-between bg-rose-50 border border-rose-200 rounded px-3 py-1.5">
                        <label for="ccSoVangKP" class="text-xs font-bold text-rose-900">Vắng không phép (KP):</label>
                        <input type="number" id="ccSoVangKP" min="0" value="${kpInit}" readonly tabindex="-1" title="Tự động đếm theo danh sách học sinh vắng bên dưới" class="w-16 px-1.5 py-0.5 border border-rose-300 bg-rose-100/60 rounded text-center font-bold text-rose-800 outline-none cursor-not-allowed select-none">
                    </div>
                </div>

                <div class="space-y-2">
                    <label class="block text-xs font-bold text-slate-700">Tên học sinh vắng (nhập tên rồi bấm nút P hoặc KP):</label>
                    <div class="flex gap-1.5">
                        <input type="text" id="ccNhapTenHS" list="datalistGoiYHsVangSDB" placeholder="Nhập họ tên HS (ngăn cách nhiều em bằng dấu phẩy)..." onkeydown="if(event.key==='Enter'){event.preventDefault(); themHocSinhVangModalCC('P');}" class="flex-1 px-2.5 py-1.5 border border-slate-300 rounded text-xs outline-none focus:border-blue-500">
                        ${datalistHtml}
                        <button type="button" onclick="themHocSinhVangModalCC('P')" class="px-2.5 py-1.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded cursor-pointer whitespace-nowrap">+ Có phép</button>
                        <button type="button" onclick="themHocSinhVangModalCC('KP')" class="px-2.5 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded cursor-pointer whitespace-nowrap">+ Không phép</button>
                    </div>
                    <div id="ccDanhSachVang" class="max-h-40 overflow-y-auto bg-slate-50 border border-slate-200 rounded p-2 space-y-1"></div>
                </div>
            </div>
            <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                <button type="button" onclick="apDungModalChuyenCanSDB(true)" class="px-3 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 border border-red-200 rounded cursor-pointer">Xóa trống ô</button>
                <div class="flex gap-2">
                    <button type="button" onclick="dongModalChuyenCanSDB()" class="px-3 py-1.5 text-xs font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded cursor-pointer">Hủy</button>
                    <button type="button" onclick="apDungModalChuyenCanSDB(false)" class="px-4 py-1.5 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded shadow cursor-pointer">Áp dụng</button>
                </div>
            </div>
        </div>
    `;

    document.body.appendChild(modalDiv);
    window.capNhatHienThiModalChuyenCan();
    setTimeout(() => {
        let focusEl = tongInit ? document.getElementById('ccNhapTenHS') : document.getElementById('ccTongSiSo');
        if (focusEl) focusEl.focus();
    }, 30);
};


// =========================================================================
// [TỐI ƯU LAZY LOAD]: TẢI BỔ SUNG DỮ LIỆU 1 TUẦN CŨ KHI NGƯỜI DÙNG CHỌN TỚI
// =========================================================================
window._dangTaiTuanCuSDB = window._dangTaiTuanCuSDB || {};
window.taiBoSungTuanCuSoDauBai = async function(tuanSo) {
    let tNum = parseInt(String(tuanSo || '').replace(/\D/g, ''), 10) || 0;
    if (!tNum || (window.dsTuanDaNapSDB && window.dsTuanDaNapSDB.has(tNum))) return;
    if (window._dangTaiTuanCuSDB[tNum]) return;
    window._dangTaiTuanCuSDB[tNum] = true;

    let vungHienThi = document.getElementById('vungHienThiSoDauBai');
    if (vungHienThi) {
        vungHienThi.innerHTML = `<div class="text-center py-10 text-slate-500 font-bold">
            <div class="dong-ho-quay dhq-lon text-blue-600 mx-auto mb-2.5"></div>
            <p class="text-sm text-blue-900 font-extrabold">Đang tải dữ liệu lưu trữ Tuần ${tNum}...</p>
        </div>`;
    }

    try {
        let dinhDanhGoiLen = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc !== '')
            ? String(window.dinhDanhGiaoVienToanCuc).trim()
            : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc !== '') ? String(window.emailGiaoVienToanCuc).trim() : '');
        let url = `${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDuLieuSoDauBai&emailTruyCap=${encodeURIComponent(dinhDanhGoiLen)}&taiToanBo=false&tuanTu=${tNum}&tuanDen=${tNum}`;
        const phanHoi = await fetchVoiCoCheThuLai(url, {}, 2, 45000);
        const duLieuMoi = await phanHoi.json();
        if (!duLieuMoi || duLieuMoi.trangThai === 'loi_he_thong') {
            throw new Error((duLieuMoi && duLieuMoi.thongBao) || 'Không tải được tuần cũ');
        }

        if (duLieuMoi.DIEM_DANH_SDB && typeof duLieuMoi.DIEM_DANH_SDB === 'object') {
            window.duLieuDiemDanhSDB = { ...(window.duLieuDiemDanhSDB || {}), ...duLieuMoi.DIEM_DANH_SDB };
        }
        if (duLieuMoi.KY_SO_SDB && typeof duLieuMoi.KY_SO_SDB === 'object') {
            window.duLieuKySoSDB = { ...(window.duLieuKySoSDB || {}), ...duLieuMoi.KY_SO_SDB };
        }
        if (duLieuMoi.PPCT_LUY_KE_TRUOC_CUA_SO) {
            window.ppctLuyKeTheoTuanSDB = window.ppctLuyKeTheoTuanSDB || {};
            window.ppctLuyKeTheoTuanSDB[tNum] = duLieuMoi.PPCT_LUY_KE_TRUOC_CUA_SO;
        }
        if (duLieuMoi.TIEN_DO_LUY_KE_TRUOC_CUA_SO) {
            window.tienDoLuyKeTheoTuanSDB = window.tienDoLuyKeTheoTuanSDB || {};
            window.tienDoLuyKeTheoTuanSDB[tNum] = duLieuMoi.TIEN_DO_LUY_KE_TRUOC_CUA_SO;
        }

        const chuanHoaThu = (thuStr) => {
            if (!thuStr) return '';
            let raw = String(thuStr).trim().toLowerCase();
            return raw.charAt(0).toUpperCase() + raw.slice(1);
        };
        let mapTuan = {};
        (duLieuMoi.SO_DAU_BAI || []).forEach(dong => {
            let maLuuTru = String(dong['A'] || '').trim();
            let tuan = String(dong['B'] || '').replace(/\D/g, '');
            if (parseInt(tuan, 10) !== tNum) return;
            let lop = String(dong['C'] || '').trim().toUpperCase();
            let thuGocUpper = String(dong['D'] || '').trim().toUpperCase();
            if (thuGocUpper === 'TONGHOP' || thuGocUpper === 'TỔNG HỢP') {
                if (tuan && lop) {
                    window.duLieuTongHopSDB = window.duLieuTongHopSDB || {};
                    window.duLieuTongHopSDB[`${tuan}_${lop}`] = {
                        nxGVCN: String(dong['I'] || ''), kyGVCN: String(dong['J'] || ''),
                        nxBGH: String(dong['K'] || ''), kyBGH: String(dong['L'] || ''),
                        maLuuTru: maLuuTru, daLuu: true
                    };
                }
                return;
            }
            let thuChuan = chuanHoaThu(dong['D'] || '');
            let buoi = String(dong['F'] || '').trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
            let tiet = String(dong['G'] || '').trim();
            let khoa = `${tuan}_${lop}_${thuChuan}_${buoi}_${tiet}`;
            mapTuan[khoa] = {
                'Tuần': tuan, 'Mã Lớp': lop, 'Thứ': thuChuan, 'Buổi': buoi, 'Tiết': tiet,
                'Môn Học': dong['H'] || '', 'MonHoc_GocSDB': dong['H'] || '',
                'Mã GV': '', 'Ngày': String(dong['E'] || '').trim(),
                'TietPPCT_Thuc': dong['I'] || '', 'TenBai_Thuc': dong['J'] || '',
                'NhanXet_Thuc': dong['K'] || '', 'XepLoai_Thuc': dong['L'] || '',
                'ChuKy_Thuc': dong['M'] || '', 'ChuyenCan_Thuc': dong['N'] || '',
                'ChiTietChuyenCan': (window.duLieuDiemDanhSDB && window.duLieuDiemDanhSDB[khoa]) ? window.duLieuDiemDanhSDB[khoa] : null,
                'DaLuu': true
            };
        });

        let tapDaLuu = new Set();
        Object.values(mapTuan).forEach(d => { if (d.DaLuu) tapDaLuu.add(`${d['Tuần']}_${d['Mã Lớp']}`); });

        const gopTkbNguon = (arr) => {
            (arr || []).forEach(dong => {
                let tuan = String(dong['C'] || '').replace(/\D/g, '');
                if (parseInt(tuan, 10) !== tNum) return;
                let lop = String(dong['G'] || '').trim().toUpperCase();
                let thuChuan = chuanHoaThu(dong['D'] || '');
                let buoi = String(dong['E'] || '').trim().toLowerCase() === 'sáng' ? 'sáng' : 'chiều';
                let tiet = String(dong['F'] || '').trim();
                let khoa = `${tuan}_${lop}_${thuChuan}_${buoi}_${tiet}`;
                let gvRaw = String(dong['I'] || '').trim();
                let monRaw = String(dong['H'] || '').trim();
                if (typeof mapTkbToanTapToanCuc !== 'undefined' && mapTkbToanTapToanCuc) {
                    mapTkbToanTapToanCuc[khoa] = {
                        'Tuần': tuan, 'Mã Lớp': lop, 'Thứ': thuChuan, 'Buổi': buoi, 'Tiết': tiet,
                        'Môn Học': monRaw, 'Mã GV': gvRaw, 'Ngày': String(dong['K'] || '').trim(),
                        '_tuanSo': parseInt(tuan, 10) || 0, '_lopUpper': lop
                    };
                }
                if (!mapTuan[khoa]) {
                    if (!tapDaLuu.has(`${tuan}_${lop}`)) {
                        mapTuan[khoa] = {
                            'Tuần': tuan, 'Mã Lớp': lop, 'Thứ': thuChuan, 'Buổi': buoi, 'Tiết': tiet,
                            'Môn Học': monRaw, 'MonHoc_GocSDB': '', 'Mã GV': gvRaw,
                            'Ngày': String(dong['K'] || '').trim(),
                            'TietPPCT_Thuc': '', 'TenBai_Thuc': '', 'NhanXet_Thuc': '',
                            'XepLoai_Thuc': '', 'ChuKy_Thuc': '', 'ChuyenCan_Thuc': '',
                            'ChiTietChuyenCan': (window.duLieuDiemDanhSDB && window.duLieuDiemDanhSDB[khoa]) ? window.duLieuDiemDanhSDB[khoa] : null,
                            'DaLuu': false
                        };
                    }
                } else if (!mapTuan[khoa]['Mã GV']) {
                    mapTuan[khoa]['Mã GV'] = gvRaw;
                }
            });
        };
        gopTkbNguon(duLieuMoi.DATA_TKB);
        gopTkbNguon(duLieuMoi.TKB_HIEN_TAI);

        const thuTuThu = { "Thứ 2": 2, "Thứ 3": 3, "Thứ 4": 4, "Thứ 5": 5, "Thứ 6": 6, "Thứ 7": 7, "Chủ nhật": 8 };
        const thuTuBuoi = { "sáng": 1, "chiều": 2, "tối": 3 };
        let mangTuanMoi = Object.values(mapTuan).map(item => {
            item._tuanSo = parseInt(item['Tuần'], 10) || 0;
            item._lopUpper = String(item['Mã Lớp'] || '').trim().toUpperCase();
            item._thuOrder = thuTuThu[item['Thứ']] || 99;
            item._buoiOrder = thuTuBuoi[item['Buổi']] || 99;
            item._tietSo = parseInt(item['Tiết'], 10) || 0;
            return item;
        });

        duLieuTKBGopDaMap = duLieuTKBGopDaMap.filter(x => x._tuanSo !== tNum).concat(mangTuanMoi);
        duLieuTKBGopDaMap.sort((a, b) => {
            if (a._tuanSo !== b._tuanSo) return a._tuanSo - b._tuanSo;
            if (a._lopUpper !== b._lopUpper) return a._lopUpper.localeCompare(b._lopUpper);
            if (a._thuOrder !== b._thuOrder) return a._thuOrder - b._thuOrder;
            if (a._buoiOrder !== b._buoiOrder) return a._buoiOrder - b._buoiOrder;
            return a._tietSo - b._tietSo;
        });

        if (typeof window.xayDungChiMucNhanhSDB === 'function') window.xayDungChiMucNhanhSDB();
        window.dsTuanDaNapSDB = window.dsTuanDaNapSDB || new Set();
        window.dsTuanDaNapSDB.add(tNum);

        let selTuan = document.getElementById('chonTuanSo');
        if (selTuan && typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') {
            window.capNhatDanhSachLopTheoTuanSDB(selTuan.value);
        }
        if (typeof dongBoHienThiTuSelect === 'function') {
            dongBoHienThiTuSelect('chonTuanSo');
            dongBoHienThiTuSelect('chonLopSo');
        }
        if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function') thucThiKetXuatSoDauBaiLenLuoi();
    } catch (e) {
        console.error('Lỗi tải bổ sung tuần cũ SĐB:', e);
        if (vungHienThi) {
            vungHienThi.innerHTML = `<div class="p-6 text-center text-red-600 font-bold">⚠️ Không thể tải dữ liệu Tuần ${tNum}: ${e.message}</div>`;
        }
    } finally {
        delete window._dangTaiTuanCuSDB[tNum];
    }
};


// ==============================================================================
// TÍCH HỢP KÝ SỐ PDF NỐI TIẾP (GVCN -> BGH) CHO SỔ ĐẦU BÀI
// ==============================================================================

window.taoHtmlBadgeKySoSDB = function (tuanSo, lopChon) {
    let t = parseInt(String(tuanSo || '').replace(/\D/g, ''), 10) || 0;
    let l = String(lopChon || '').trim().toUpperCase();
    if (!t || !l) return '';
    let rec = (window.duLieuKySoSDB && window.duLieuKySoSDB[t + '_' + l]) || null;
    if (!rec || !rec.linkXem) return '';

    let daKyBGH = Boolean(rec.bghKy);
    let daKyGVCN = Boolean(rec.gvcnKy);
    let nhan = (daKyBGH && daKyGVCN) ? '✅ Đã ký số (GVCN & BGH)' : (daKyBGH ? '🖋️ BGH đã ký số' : (daKyGVCN ? '🖋️ GVCN đã ký số' : '📄 PDF đã ký số'));
    let mau = (daKyBGH && daKyGVCN)
        ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-emerald-100'
        : 'bg-indigo-50 text-indigo-700 border-indigo-300 hover:bg-indigo-100';
    let title = [
        daKyGVCN ? ('GVCN: ' + rec.gvcnKy + ' (' + rec.ptGvcn + ' - ' + rec.tgGvcn + ')') : '',
        daKyBGH ? ('BGH: ' + rec.bghKy + ' (' + rec.ptBgh + ' - ' + rec.tgBgh + ')') : ''
    ].filter(Boolean).join(' | ');

    return `<a href="${rec.linkXem}" target="_blank" rel="noopener" class="hide-on-print px-2 py-0.5 rounded border text-xs font-bold inline-flex items-center gap-1 shadow-xs ${mau}" title="${title.replace(/"/g, '&quot;')}">${nhan}</a>`;
};

window.taoDocDefPdfSoDauBai_ = function (tuanSo, lopHienTai) {
    // Bố cục PDF mặc định: vừa 1 trang A4 dọc hoặc 2 trang A4 ngang, có chỗ ký sống (XuatSoDauBaiVuaTrang.js)
    if (window.XuatSoDauBaiVuaTrang && typeof window.XuatSoDauBaiVuaTrang.taoDocDefPdfTuDom === 'function') {
        try {
            // Trả về Promise; nơi gọi dùng await
            return window.XuatSoDauBaiVuaTrang.taoDocDefPdfTuDom(null,
                window.KySoTichHop ? (dd => window.KySoTichHop.taoPdfBase64TuPdfMake(dd)) : null);
        } catch (loiPdf) { console.error('Lỗi dựng PDF vừa trang, dùng bố cục cũ:', loiPdf); }
    }
    let khungGoc = document.querySelector('#vungHienThiSoDauBai .bang-so-dau-bai-container');
    let ngayHeader = (khungGoc?.querySelector('.header-ngay')?.innerText || '').trim();
    let namHoc = (typeof namHocHienTai !== 'undefined' && namHocHienTai)
        ? namHocHienTai
        : (document.getElementById('menuHienThiNamHoc')?.innerText || '').trim();

    let headers = ['THỨ', 'TIẾT', 'C.CẦN', 'MÔN', 'TIẾT PPCT', 'TÊN BÀI DẠY', 'NHẬN XÉT CỦA GV', 'XẾP LOẠI', 'GIÁO VIÊN DẠY'];
    let dayGroups = [];
    let currentGroup = null;

    if (khungGoc) {
        let ths = khungGoc.querySelectorAll('table thead th');
        if (ths.length >= 9) {
            headers = Array.from(ths).slice(0, 9).map(th => (th.innerText || '').trim());
        }

        let rows = khungGoc.querySelectorAll('table tbody tr');
        rows.forEach(tr => {
            let cells = Array.from(tr.children).filter(el => el.tagName === 'TD');
            if (cells.length === 0) return;

            let docGiaTriO = (td) => {
                if (!td) return '';
                let cloneTd = td.cloneNode(true);
                let inputsGoc = td.querySelectorAll('input, textarea, select');
                let inputsClone = cloneTd.querySelectorAll('input, textarea, select');
                inputsGoc.forEach((inp, idx) => {
                    let c = inputsClone[idx];
                    if (!c) return;
                    let val = '';
                    if (inp.tagName === 'SELECT') {
                        val = inp.options && inp.selectedIndex >= 0 ? inp.options[inp.selectedIndex].text : (inp.value || '');
                    } else {
                        val = inp.value || '';
                    }
                    let t = val.trim();
                    if (t === '...' || t === '-Chọn-' || t === '--Chọn--') val = '';
                    c.replaceWith(document.createTextNode(val));
                });
                cloneTd.querySelectorAll('.hide-on-print, button').forEach(el => el.remove());
                let rawCT = td.getAttribute('data-chitiet-cc');
                if (rawCT) {
                    try {
                        let ct = JSON.parse(decodeURIComponent(rawCT));
                        if (ct && ct.tongSiSo > 0) {
                            let p = ct.vangCoPhep || 0, kp = ct.vangKhongPhep || 0;
                            return `${ct.coMat}/${ct.tongSiSo}` + ((p > 0 || kp > 0) ? `\n(P:${p}, KP:${kp})` : '');
                        }
                    } catch (e) {}
                }
                let txt = (cloneTd.innerText || cloneTd.textContent || '').replace(/\u00a0/g, ' ').trim();
                if (txt === '...' || txt === '-Chọn-' || txt === '--Chọn--') return '';
                return txt;
            };

            let hasThu = cells[0].hasAttribute('rowspan') || cells.length >= 9;
            if (hasThu) {
                let rawThu = docGiaTriO(cells[0]).replace(/^(Thứ\s*\d+|Chủ\s*nhật)\s*(\d{2}\/\d{2}\/\d{4})/i, '$1\n$2');
                currentGroup = { thuText: rawThu, rows: [] };
                dayGroups.push(currentGroup);
                let rest = cells.slice(1, 9).map(docGiaTriO);
                while (rest.length < 8) rest.push('');
                currentGroup.rows.push(rest);
            } else if (currentGroup) {
                let rest = cells.slice(0, 8).map(docGiaTriO);
                while (rest.length < 8) rest.push('');
                currentGroup.rows.push(rest);
            }
        });
    }

    const colWidths = [52, 22, 34, 54, 28, '*', 115, 38, 76];
    const buildHeaderRow = () => headers.map(h => ({
        text: h,
        bold: true,
        fontSize: 8.5,
        alignment: 'center',
        fillColor: '#f1f5f9',
        color: '#0f172a',
        margin: [2, 3, 2, 3]
    }));

    const buildTableForGroups = (groups, isPageBreakBefore) => {
        const body = [buildHeaderRow()];
        groups.forEach(g => {
            const rs = Math.max(1, g.rows.length);
            g.rows.forEach((r8, rIdx) => {
                const rowCells = [];
                if (rIdx === 0) {
                    rowCells.push({
                        text: g.thuText,
                        rowSpan: rs,
                        bold: true,
                        fontSize: 8,
                        alignment: 'center',
                        margin: [1, 2, 1, 2]
                    });
                } else {
                    rowCells.push({});
                }
                r8.forEach((val, cIdx) => {
                    const alignCenter = (cIdx === 0 || cIdx === 1 || cIdx === 3 || cIdx === 6);
                    rowCells.push({
                        text: val,
                        fontSize: 7.5,
                        alignment: alignCenter ? 'center' : 'left',
                        margin: [1.5, 0.7, 1.5, 0.7]
                    });
                });
                body.push(rowCells);
            });
        });

        return {
            ...(isPageBreakBefore ? { pageBreak: 'before' } : {}),
            table: {
                headerRows: 1,
                dontBreakRows: true,
                widths: colWidths,
                body: body
            },
            layout: {
                hLineWidth: () => 0.6,
                vLineWidth: () => 0.6,
                hLineColor: () => '#64748b',
                vLineColor: () => '#64748b',
                paddingLeft: () => 1.5,
                paddingRight: () => 1.5,
                paddingTop: () => 0.5,
                paddingBottom: () => 0.5
            }
        };
    };

    // Dùng 1 bảng thống nhất (headerRows: 1, dontBreakRows: true) để không bao giờ sinh trang trắng dư thừa

    let nxGvcn = document.getElementById('txtNxGVCN')?.value || '';
    let kyGvcn = document.getElementById('txtKyGVCN')?.value || '';
    let nxBgh = document.getElementById('txtNxBGH')?.value || '';
    let kyBgh = document.getElementById('txtKyBGH')?.value || '';

    const content = [
        { text: 'SỔ ĐẦU BÀI ĐIỆN TỬ', fontSize: 13, bold: true, alignment: 'center', margin: [0, 0, 0, 2] },
        {
            text: `${namHoc ? `Năm học: ${namHoc}   |   ` : ''}Tuần: ${tuanSo}   |   Lớp: ${lopHienTai}`,
            fontSize: 10,
            alignment: 'center',
            margin: [0, 0, 0, 4]
        },
        {
            columns: [
                { text: `LỚP: ${lopHienTai}`, bold: true, fontSize: 10, width: 'auto' },
                { text: ngayHeader, italics: true, fontSize: 9.5, alignment: 'center', width: '*', color: '#475569' },
                { text: `TUẦN ${tuanSo}`, bold: true, fontSize: 10, alignment: 'right', width: 'auto' }
            ],
            margin: [0, 0, 0, 4]
        }
    ];

    if (dayGroups.length > 0) {
        content.push(buildTableForGroups(dayGroups, false));
    }

    content.push({
        unbreakable: true,
        margin: [0, 12, 0, 0],
        columns: [
            {
                width: '50%',
                stack: [
                    { text: 'Nhận xét của GVCN:', bold: true, fontSize: 9.5 },
                    { text: nxGvcn || ' ', fontSize: 9.5, margin: [0, 3, 12, 10] },
                    { text: 'Giáo viên chủ nhiệm', bold: true, italics: true, fontSize: 9.5, alignment: 'center' },
                    { text: kyGvcn || ' ', bold: true, fontSize: 9.5, alignment: 'center', margin: [0, 52, 0, 0] }
                ]
            },
            {
                width: '50%',
                stack: [
                    { text: 'Nhận xét của BGH:', bold: true, fontSize: 9.5 },
                    { text: nxBgh || ' ', fontSize: 9.5, margin: [0, 3, 0, 10] },
                    { text: 'Ban Giám hiệu', bold: true, italics: true, fontSize: 9.5, alignment: 'center' },
                    { text: kyBgh || ' ', bold: true, fontSize: 9.5, alignment: 'center', margin: [0, 52, 0, 0] }
                ]
            }
        ]
    });

    return {
        pageSize: 'A4',
        pageOrientation: 'landscape',
        pageMargins: [18, 12, 18, 12],
        defaultStyle: { font: 'Roboto', fontSize: 9, color: '#0f172a' },
        content: content
    };
};

window.taoDocDefPdfSoDauBaiChoLop_ = function (tuanSo, lopMucTieu, lopDangMo) {
    let lTarget = String(lopMucTieu || '').trim().toUpperCase();
    let lCur = String(lopDangMo || '').trim().toUpperCase();
    if (!lTarget || lTarget === lCur) {
        return window.taoDocDefPdfSoDauBai_(tuanSo, lTarget || lCur);
    }
    let selLop = document.getElementById('chonLopSo');
    if (!selLop) return window.taoDocDefPdfSoDauBai_(tuanSo, lTarget);
    let giaTriCu = selLop.value;
    try {
        let optMatch = Array.from(selLop.options).find(o => String(o.value || '').trim().toUpperCase() === lTarget);
        if (optMatch) selLop.value = optMatch.value;
        if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function') thucThiKetXuatSoDauBaiLenLuoi();
        return window.taoDocDefPdfSoDauBai_(tuanSo, lTarget);
    } finally {
        selLop.value = giaTriCu;
        if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function') thucThiKetXuatSoDauBaiLenLuoi();
    }
};

window.luuVaKySoYKienTuModal = async function () {
    let modal = document.getElementById('modalCapNhatYKienSDB');
    if (!modal) return;
    let loai = modal.getAttribute('data-loai') || 'GVCN';
    let tenDayDu = modal.getAttribute('data-tendaydu') || '';
    let tuanSo = parseInt(modal.getAttribute('data-tuan') || '0', 10) || 0;
    let lopHienTai = String(modal.getAttribute('data-lop') || '').trim().toUpperCase();

    let dsLopMucTieu = [lopHienTai];
    if (loai === 'BGH' && typeof window.tinhToanPhamViLopApDungBGH === 'function') {
        let kqPhamVi = window.tinhToanPhamViLopApDungBGH(tuanSo, lopHienTai);
        if (kqPhamVi && Array.isArray(kqPhamVi.dsChuaKy) && kqPhamVi.dsChuaKy.length > 0) {
            dsLopMucTieu = kqPhamVi.dsChuaKy;
        } else if (kqPhamVi && Array.isArray(kqPhamVi.dsUngVien) && kqPhamVi.dsUngVien.length > 0) {
            dsLopMucTieu = kqPhamVi.dsUngVien;
        }
    }

    if (typeof window.luuYKienNhanXetTuModal !== 'function') {
        return alert('Không tìm thấy hàm lưu ý kiến nhận xét.');
    }

    await window.luuYKienNhanXetTuModal();
    if (document.getElementById('modalCapNhatYKienSDB')) return;

    if (!window.KySoTichHop || typeof window.KySoTichHop.moModalKySo !== 'function') {
        return alert('Đã lưu ý kiến, nhưng chưa tải được module KySoTichHop.js.');
    }

    // Hỏi hướng in PDF một lần (mặc định In ngang) nếu có lớp chưa có bản PDF trên Drive cần tạo mới
    if (window.XuatSoDauBaiVuaTrang && typeof window.XuatSoDauBaiVuaTrang.hoiHuongIn === 'function') {
        let canTaoPdfMoi = dsLopMucTieu.some(l => {
            let br = window.duLieuKySoSDB && window.duLieuKySoSDB[tuanSo + '_' + String(l || '').trim().toUpperCase()];
            return !(br && br.fileId);
        });
        if (canTaoPdfMoi && !(await window.XuatSoDauBaiVuaTrang.hoiHuongIn())) return;
    }

    const danhSachTaiLieu = dsLopMucTieu.map(lopItem => {
        let lopNorm = String(lopItem || '').trim().toUpperCase();
        let khoa = tuanSo + '_' + lopNorm;
        let banGhiCu = (window.duLieuKySoSDB && window.duLieuKySoSDB[khoa]) || null;
        let fileIdCu = (banGhiCu && banGhiCu.fileId) ? banGhiCu.fileId : '';
        let tenFilePdf = `SDB_Tuan${tuanSo}_${lopNorm}.pdf`;

        return {
            id: khoa,
            tenFile: tenFilePdf,
            nhanHienThi: tenFilePdf + (banGhiCu ? ((banGhiCu.gvcnKy && banGhiCu.bghKy) ? ' (GVCN & BGH đã ký)' : (banGhiCu.gvcnKy ? ' (GVCN đã ký)' : (banGhiCu.bghKy ? ' (BGH đã ký)' : ''))) : ''),
            fileIdCu: fileIdCu,
            tuan: tuanSo,
            lop: lopNorm,
            vaiTro: loai,
            taiPdfTruocKhiKy: async function () {
                let b64 = '';
                if (fileIdCu) {
                    const resCu = await fetchVoiCoCheThuLai(
                        `${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layPdfKySoSDB&fileId=${encodeURIComponent(fileIdCu)}`
                    );
                    const jsonCu = await resCu.json();
                    if (jsonCu && jsonCu.trangThai === 'thanh_cong' && jsonCu.pdfBase64) {
                        b64 = jsonCu.pdfBase64;
                    }
                }
                if (!b64) {
                    let docDef = await window.taoDocDefPdfSoDauBaiChoLop_(tuanSo, lopNorm, lopHienTai);
                    b64 = await window.KySoTichHop.taoPdfBase64TuPdfMake(docDef);
                }
                return { pdfBase64: b64 };
            }
        };
    });

    let soLopDaKy = 0;

    window.KySoTichHop.moModalKySo(danhSachTaiLieu, {
        apiUrl: CAU_HINH_FRONTEND.URL_API_MAY_CHU,
        vgcaUploadHandlerUrl: (typeof CAU_HINH_FRONTEND !== 'undefined' && CAU_HINH_FRONTEND.VGCA_UPLOAD_HANDLER_URL) || window.VGCA_UPLOAD_HANDLER_URL || '',
        onSigned: async function (ketQuaKy) {
            const tl = ketQuaKy.taiLieu || {};
            const lopKy = tl.lop || lopHienTai;
            const khoaKy = tuanSo + '_' + lopKy;
            const resLuu = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
                method: 'POST',
                body: JSON.stringify({
                    thaoTac: 'luuKetQuaKySoSDB',
                    namHoc: (typeof namHocHienTai !== 'undefined' && namHocHienTai) ? namHocHienTai : '',
                    tuan: tuanSo,
                    lop: lopKy,
                    vaiTro: loai,
                    nguoiKy: tenDayDu || (typeof maGvDangNhapHeThong !== 'undefined' ? maGvDangNhapHeThong : ''),
                    phuongThuc: ketQuaKy.phuongThuc || 'VGCA_USB',
                    fileIdCu: tl.fileIdCu || '',
                    pdfBase64: ketQuaKy.pdfBase64
                })
            });
            const jsonLuu = await resLuu.json();
            if (jsonLuu && jsonLuu.trangThai === 'thanh_cong' && jsonLuu.banGhi) {
                if (!window.duLieuKySoSDB) window.duLieuKySoSDB = {};
                window.duLieuKySoSDB[khoaKy] = jsonLuu.banGhi;
                soLopDaKy++;
            } else {
                throw new Error((jsonLuu && jsonLuu.thongBao) || `Lưu PDF đã ký lớp ${lopKy} thất bại.`);
            }
        },
        onAllFinished: async function () {
            if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function') {
                thucThiKetXuatSoDauBaiLenLuoi();
            } else if (typeof ketXuatSoDauBaiLenLuoi === 'function') {
                ketXuatSoDauBaiLenLuoi();
            }
            if (soLopDaKy > 0) {
                alert(`✅ Đã ký số thành công (${loai}) cho ${soLopDaKy} lớp (Tuần ${tuanSo})!`);
            }
        }
    });
};

// =========================================================================
// [TIẾT CỦA TÔI]: Cuộn lần lượt tới các tiết của GV đang đăng nhập (dòng tr[data-cuatoi])
// Có tiết chưa ký thì chỉ đi qua các tiết chưa ký; ký hết thì đi qua tất cả.
// =========================================================================
window.denTietCuaToiSDB = function(nut) {
    let vung = document.getElementById('vungHienThiSoDauBai');
    if (!vung) return;
    let tatCa = Array.from(vung.querySelectorAll('.bang-so-dau-bai-container tbody tr[data-cuatoi="true"]'));
    let nhan = nut ? nut.querySelector('[data-nhan]') : null;
    if (tatCa.length === 0) {
        if (nhan) nhan.textContent = 'Không có tiết của bạn';
        return;
    }
    let chuaKy = tatCa.filter(tr => tr.getAttribute('data-daky') !== 'true');
    let ds = chuaKy.length > 0 ? chuaKy : tatCa;
    let viTri = (window._viTriTietCuaToiSDB || 0) % ds.length;
    window._viTriTietCuaToiSDB = viTri + 1;

    let tr = ds[viTri];
    tr.scrollIntoView({ behavior: 'smooth', block: 'center' });
    vung.querySelectorAll('tr.sdb-nhay-tiet-cua-toi').forEach(d => d.classList.remove('sdb-nhay-tiet-cua-toi'));
    tr.classList.add('sdb-nhay-tiet-cua-toi');
    setTimeout(() => tr.classList.remove('sdb-nhay-tiet-cua-toi'), 1800);
    if (nhan) nhan.textContent = chuaKy.length > 0
        ? `Chưa ký ${viTri + 1}/${ds.length}`
        : `Đã ký hết · ${viTri + 1}/${ds.length}`;
};
