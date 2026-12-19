// =========================================================================
// TÍNH TIẾT PPCT CHO TUẦN TƯƠNG LAI (Phân phối Chương trình)
// - Môn và vị trí slot: lấy từ TKB cố định đúng chẵn/lẻ của tuần đó.
// - Số thứ tự tiết: nối tiếp từ tiết cuối đã có trong Sổ đầu bài của tuần hiện tại,
//   đếm theo khung cố định của từng tuần trung gian. Không bao giờ trùng tiết.
// - Tên bài: tra theo (khối, môn, tiết) bằng đúng từ điển PPCT của Sổ đầu bài.
// =========================================================================

window.canhBaoTietTuongLaiPPCT = window.canhBaoTietTuongLaiPPCT || [];

(function () {
    function chuanMonPPCT(mon) {
        return String(mon || '').replace(/[0-9\(\)]/g, '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
    }

    function laKiemTra(gia) {
        if (typeof window.laTietKiemTraSDB === 'function') return window.laTietKiemTraSDB(gia);
        return String(gia || '').trim().toUpperCase() === 'KT';
    }

    function soThu(thu) {
        const s = String(thu || '');
        const m = s.match(/[2-7]/);
        if (m) return parseInt(m[0], 10);
        const low = s.toLowerCase();
        if (low.indexOf('nhật') !== -1 || low.indexOf('nhat') !== -1 || low === 'cn') return 8;
        return 9;
    }

    function soBuoi(buoi) {
        return /chi/i.test(String(buoi || '')) ? 2 : 1;
    }

    // Sắp xếp theo thời gian trong tuần: thứ -> buổi -> tiết
    function soSanhSlot(a, b) {
        return (soThu(a.thu) - soThu(b.thu)) ||
               (soBuoi(a.buoi) - soBuoi(b.buoi)) ||
               ((parseInt(a.tiet, 10) || 0) - (parseInt(b.tiet, 10) || 0));
    }

    function khoaSlot(s) {
        return `${String(s.thu).trim()}|${String(s.buoi).trim()}|${String(s.tiet).trim()}`;
    }

    function tuanHienTai() {
        const hv = (typeof window.thongSoHocVu !== 'undefined' && window.thongSoHocVu) ? window.thongSoHocVu : null;
        if (hv && hv.TUAN_HIEN_TAI) return parseInt(hv.TUAN_HIEN_TAI, 10) || 1;
        return (typeof window.tuanDangXem !== 'undefined') ? (parseInt(window.tuanDangXem, 10) || 1) : 1;
    }

    // Khung TKB cố định của lớp cho tuần t (đúng chẵn/lẻ; thiếu thì dùng khung còn lại)
    function layKhungCoDinh(lopUpper, t) {
        const cache = window.khoTkbCoDinhLopPPCT || {};
        const khoaDung = (typeof window.khoaCoDinhLopPPCT === 'function') ? window.khoaCoDinhLopPPCT(lopUpper, t) : `${lopUpper}|LE`;
        const khoaKhac = khoaDung.endsWith('|CHAN') ? `${lopUpper}|LE` : `${lopUpper}|CHAN`;
        if (Array.isArray(cache[khoaDung]) && cache[khoaDung].length > 0) return cache[khoaDung];
        if (Array.isArray(cache[khoaKhac]) && cache[khoaKhac].length > 0) {
            window.canhBaoTietTuongLaiPPCT.push(`Tuần ${t} lớp ${lopUpper}: thiếu khung ${khoaDung}, dùng khung còn lại.`);
            return cache[khoaKhac];
        }
        window.canhBaoTietTuongLaiPPCT.push(`Tuần ${t} lớp ${lopUpper}: chưa có TKB cố định.`);
        return [];
    }

    // Tiết cuối cùng đã có của từng môn trong tuần mốc, lấy theo thứ tự thời gian (không dùng Math.max)
    function layTietCuoiTheoMon(lopUpper, tuanMoc) {
        const cuoi = {};
        if (typeof window.layDsTietTheoTuanLopSDB !== 'function') return cuoi;
        const ds = (window.layDsTietTheoTuanLopSDB(tuanMoc, lopUpper) || []).slice().sort((a, b) =>
            (window.tinhTimelineKeySDB ? window.tinhTimelineKeySDB(a) - window.tinhTimelineKeySDB(b) : 0)
        );
        ds.forEach(d => {
            const mon = chuanMonPPCT(d['Môn Học']);
            const tiet = String(d['TietPPCT_Thuc'] || '').trim();
            if (!mon || !tiet || laKiemTra(tiet)) return;
            const so = parseInt(tiet, 10);
            if (!so) return;
            cuoi[mon] = so;
        });
        return cuoi;
    }

    // Hàm chính: nhận khung cố định đã sao chép của tuần tuanSo, trả về khung có tietPpc và tên bài
    window.tinhTietTuongLaiPPCT = function (lop, tuanSo, dsKhung) {
        const lopUpper = String(lop || '').trim().toUpperCase();
        const tuanHT = tuanHienTai();
        if (!Array.isArray(dsKhung) || !lopUpper || tuanSo <= tuanHT) return dsKhung;

        // Mốc dùng đúng công thức đếm của Sổ đầu bài (tiết đã lưu tính đến hết tuần hiện tại),
        // để số tiết tuần tương lai khớp với Sổ đầu bài. Thiếu hàm đếm thì dùng tiết cuối.
        let cuoi = (typeof window.tinhBoDemTietPPCTTheoThuTu === 'function')
            ? { ...window.tinhBoDemTietPPCTTheoThuTu(lopUpper, tuanHT + 1) }
            : {};
        if (Object.keys(cuoi).length === 0) cuoi = layTietCuoiTheoMon(lopUpper, tuanHT);
        if (Object.keys(cuoi).length === 0) {
            window.canhBaoTietTuongLaiPPCT.push(`Lớp ${lopUpper}: Sổ đầu bài tuần ${tuanHT} chưa có tiết PPCT, không tính được tuần ${tuanSo}.`);
            return dsKhung.map(s => ({ ...s, tietPpc: '' }));
        }

        const dem = { ...cuoi };
        const tietTheoSlot = {};

        for (let t = tuanHT + 1; t <= tuanSo; t++) {
            const khung = (t === tuanSo) ? dsKhung : layKhungCoDinh(lopUpper, t);
            const dsSap = khung.slice().sort(soSanhSlot);
            dsSap.forEach(s => {
                const mon = chuanMonPPCT(s.monHoc);
                if (!mon) return;
                if (dem[mon] === undefined) {
                    window.canhBaoTietTuongLaiPPCT.push(`Lớp ${lopUpper}: môn "${s.monHoc}" chưa có tiết trong Sổ đầu bài tuần ${tuanHT}, bắt đầu từ tiết 1.`);
                    dem[mon] = 0;
                }
                dem[mon] += 1;
                if (t === tuanSo) tietTheoSlot[khoaSlot(s)] = String(dem[mon]);
            });
        }

        return dsKhung.map(s => {
            const tiet = tietTheoSlot[khoaSlot(s)] || '';
            const monHoc = String(s.monHoc || '').trim();
            let tenBai = '';
            if (tiet && typeof window.timTenBaiChuanSDB === 'function') {
                const khoiSo = (lopUpper.match(/\d+/) || [''])[0];
                tenBai = window.timTenBaiChuanSDB(khoiSo, monHoc, tiet) || '';
            }
            return { ...s, tietPpc: tiet, tenBai: tenBai };
        });
    };
})();
