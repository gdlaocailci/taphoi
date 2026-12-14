// =============================================================================
// XUẤT SỔ ĐẦU BÀI RA WORD (.docx) VÀ EXCEL (.xlsx) VỪA KHỔ A4
// - Mỗi tuần: đúng 1 trang A4 dọc hoặc 2 trang A4 ngang, theo hướng người dùng chọn trong hộp thoại.
// - Không bao giờ ngắt trang giữa một ngày: trang ngang chỉ ngắt ở ranh giới giữa các ngày,
//   mỗi trang lặp lại dòng tiêu đề (Lớp, ngày, Tuần) và dòng tên cột.
// - Tự chọn cỡ chữ lớn nhất (13pt trở xuống) vẫn lọt trang, chia đều phần dư cho các hàng để bảng kín trang.
// - Ngày in: mặc định Thứ 2 → Thứ 7; tuần có dữ liệu Chủ nhật thì in thêm Chủ nhật.
// - Chỉ in các tiết có môn/nội dung; ngày không có tiết nào in 1 dòng trống.
// Phụ thuộc: JSZip (Word) và ExcelJS (Excel) nạp lười từ CDN; dữ liệu đọc từ bảng SĐB đang hiển thị.
// =============================================================================
(function () {
    'use strict';

    const PHONG = 'Times New Roman';
    const PHONG_DO = `"Times New Roman", "Liberation Serif", Tinos, serif`;
    // Mỗi thư viện có 2 nguồn CDN: nguồn đầu lỗi/bị chặn thì tự thử nguồn sau
    const URL_JSZIP = ['https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js',
        'https://cdn.jsdelivr.net/npm/jszip@3.10.1/dist/jszip.min.js'];
    const URL_EXCELJS = ['https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.3.0/exceljs.min.js',
        'https://cdn.jsdelivr.net/npm/exceljs@4.3.0/dist/exceljs.min.js'];

    // Khổ A4 (pt) và lề: trên/dưới/phải 10 mm, trái 22 mm (chừa gáy đóng sổ)
    const KHO_GIAY = {
        doc: { rong: 595.3, cao: 841.9 },
        ngang: { rong: 841.9, cao: 595.3 }
    };
    const LE = { tren: 28.35, duoi: 28.35, trai: 62, phai: 28.35 }; // lề trái ≈ 2,2 cm để đóng sổ
    const TIEU_DE_COT = ['THỨ', 'TIẾT', 'C.CẦN', 'MÔN', 'TIẾT PPCT', 'TÊN BÀI DẠY', 'NHẬN XÉT CỦA GV', 'XẾP LOẠI', 'GIÁO VIÊN DẠY'];
    const DS_THU = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];
    // Khoảng trống để ký sống (pt, ≈ 2 cm) giữa phần nhận xét và dòng "Người ký" của GVCN và BGH
    const KY_CAO = 56;
    const KHUNG_TIET = [
        { buoi: 'Sáng', tiet: [1, 2, 3, 4, 5] },
        { buoi: 'Chiều', tiet: [1, 2, 3, 4] }
    ];

    // Thông số đo cho từng loại tệp (Word dùng giãn dòng "chính xác", Excel dòng chữ cao hơn)
    const HO_SO = {
        word: { heSoRong: 1.04, heSoDong: 1.2, demDoc: 1.5, demNgang: 2.5, vien: 1, duPhong: 0.93, coMax: 13, coMinDoc: 10, coMinNgang: 7 },
        excel: { heSoDong: 1.2, demDoc: 2, demNgang: 3, vien: 0.5, duPhong: 0.96, coMax: 13, coMinDoc: 10, coMinNgang: 7 },
        // PDF dựng bằng pdfMake (phông Roboto, rộng hơn Times ~13%, dòng cao ~1,17)
        pdf: { heSoDong: 1.17, demDoc: 1.5, demNgang: 2.5, vien: 1, duPhong: 0.95, coMax: 12, coMinDoc: 9, coMinNgang: 7, heSoRong: 1.2 }
    };

    // ---------------------------------------------------------------- tiện ích
    function napThuVien(dsUrl, tenBien) {
        if (window[tenBien]) return Promise.resolve();
        const cacNguon = [].concat(dsUrl);
        const napMot = (url) => new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = url;
            s.onload = () => (window[tenBien] ? resolve() : reject(new Error('Không nạp được ' + tenBien)));
            s.onerror = () => { s.remove(); reject(new Error('Không tải được thư viện ' + tenBien + ' (kiểm tra kết nối mạng).')); };
            document.head.appendChild(s);
        });
        return cacNguon.reduce((truoc, url) => truoc.catch(() => napMot(url)), Promise.reject());
    }

    function taiTep(blob, tenTep) {
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = tenTep;
        document.body.appendChild(link);
        link.click();
        setTimeout(() => { URL.revokeObjectURL(link.href); link.remove(); }, 1500);
    }

    function lamSach(v) {
        let t = String(v == null ? '' : v).replace(/ /g, ' ').replace(/\r/g, '').trim();
        if (t === '...' || t === '-Chọn-' || t === '--Chọn--' || t === '--') return '';
        return t;
    }

    // ---------------------------------------------------------------- đo chữ
    let _ctx = null;
    const _boNhoDo = new Map();
    let _heSoRong = 1; // 1 = Times New Roman; PDF (Roboto) rộng hơn nên được nhân hệ số
    function doRong(chu, co, dam) {
        const khoa = `${_heSoRong}|${dam ? 1 : 0}|${co}|${chu}`;
        if (_boNhoDo.has(khoa)) return _boNhoDo.get(khoa);
        if (!_ctx) _ctx = document.createElement('canvas').getContext('2d');
        _ctx.font = `${dam ? 'bold ' : ''}${co}pt ${PHONG_DO}`;
        // canvas đo theo px CSS (96dpi); 1pt = 4/3 px → quy về pt
        const rong = _ctx.measureText(chu).width * 0.75 * _heSoRong;
        if (_boNhoDo.size > 50000) _boNhoDo.clear();
        _boNhoDo.set(khoa, rong);
        return rong;
    }

    // Đếm số dòng khi ngắt chữ tham lam theo khoảng trắng trong bề rộng cho trước
    function demDong(chu, rong, co, dam) {
        const t = String(chu || '');
        if (!t) return 1;
        const khoangTrang = doRong(' ', co, dam);
        let tong = 0;
        t.split('\n').forEach(doan => {
            const tu = doan.split(/\s+/).filter(Boolean);
            if (tu.length === 0) { tong += 1; return; }
            let dong = 1, dangDung = 0;
            tu.forEach(w => {
                let rw = doRong(w, co, dam);
                if (rw > rong) { // từ dài hơn ô: ngắt theo ký tự
                    if (dangDung > 0) { dong++; dangDung = 0; }
                    const soDong = Math.ceil(rw / rong);
                    dong += soDong - 1;
                    dangDung = rw - (soDong - 1) * rong;
                    return;
                }
                if (dangDung === 0) dangDung = rw;
                else if (dangDung + khoangTrang + rw <= rong) dangDung += khoangTrang + rw;
                else { dong++; dangDung = rw; }
            });
            tong += dong;
        });
        return tong;
    }

    function tuDaiNhat(chu, co, dam) {
        return String(chu || '').split(/\s+/).reduce((m, w) => Math.max(m, w ? doRong(w, co, dam) : 0), 0);
    }
    function dongDaiNhat(chu, co, dam) {
        return String(chu || '').split('\n').reduce((m, d) => Math.max(m, doRong(d.trim(), co, dam)), 0);
    }

    // ---------------------------------------------------------------- đọc dữ liệu
    function docGiaTriO(td) {
        if (!td) return '';
        if (td.getAttribute('data-loai') === 'chuyenCan') {
            const raw = td.getAttribute('data-chitiet-cc');
            if (raw) {
                try {
                    const ct = JSON.parse(decodeURIComponent(raw));
                    if (ct && ct.tongSiSo > 0) {
                        const p = ct.vangCoPhep || 0, kp = ct.vangKhongPhep || 0;
                        return `${ct.coMat}/${ct.tongSiSo}` + ((p > 0 || kp > 0) ? `\n(P:${p}, KP:${kp})` : '');
                    }
                } catch (e) { /* dữ liệu chuyên cần hỏng: dùng chữ hiển thị */ }
            }
            const inp = td.querySelector('input[data-cc-value]');
            return lamSach(inp ? inp.value : td.innerText);
        }
        if (td.getAttribute('data-loai') === 'mon') {
            let mon = '';
            td.childNodes.forEach(nd => { if (nd.nodeType === 3) mon += nd.textContent; });
            return lamSach(mon);
        }
        const o = td.querySelector('input, textarea, select');
        if (o) return lamSach(o.value);
        const ban = td.cloneNode(true);
        ban.querySelectorAll('.hide-on-print, button, svg').forEach(el => el.remove());
        return lamSach(ban.textContent);
    }

    function themNgay(ddmmyyyy, soNgay) {
        const p = String(ddmmyyyy || '').split('/');
        if (p.length !== 3) return '';
        const d = new Date(+p[2], +p[1] - 1, +p[0] + soNgay);
        if (isNaN(d.getTime())) return '';
        return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
    }

    function thuThapDuLieu() {
        const khung = document.querySelector('#vungHienThiSoDauBai .bang-so-dau-bai-container');
        if (!khung) return null;
        const lop = lamSach(khung.querySelector('.header-lop')?.textContent) || '';
        const tuan = lamSach(khung.querySelector('.header-tuan')?.textContent) || '';

        const mapNgay = {};
        let ngayHienTai = null;
        khung.querySelectorAll('table tbody tr').forEach(tr => {
            const oThu = tr.querySelector('td[rowspan]');
            if (oThu) {
                const spans = oThu.querySelectorAll('span');
                const thuTxt = lamSach(spans[0] ? spans[0].textContent : oThu.textContent.split('\n')[0]);
                const thuChuan = DS_THU.find(t => t.toLowerCase() === thuTxt.toLowerCase()) || thuTxt;
                ngayHienTai = { thu: thuChuan, ngay: lamSach(spans[1] ? spans[1].textContent : ''), dong: [] };
                mapNgay[thuChuan] = ngayHienTai;
            }
            if (!ngayHienTai) return;
            const lay = loai => docGiaTriO(tr.querySelector(`td[data-loai="${loai}"]`));
            const dong = {
                buoi: tr.getAttribute('data-buoi') || '',
                o: [lay('tietSDB'), lay('chuyenCan'), lay('mon'), lay('tiet'), lay('tenBai'), lay('nhanXet'), lay('xepLoai'), lay('chuKy')]
            };
            ngayHienTai.dong.push(dong);
        });

        // Ngày in: Thứ 2 → Thứ 7 (mặc định), thêm Chủ nhật nếu tuần có dữ liệu Chủ nhật
        const ngayThu2 = mapNgay['Thứ 2'] ? mapNgay['Thứ 2'].ngay : '';
        const coDuLieuCN = mapNgay['Chủ nhật'] && mapNgay['Chủ nhật'].dong.some(d => d.o.slice(2).some(Boolean));
        const dsThuIn = DS_THU.slice(0, coDuLieuCN ? 7 : 6);
        const dsNgay = dsThuIn.map((thu, i) => {
            if (mapNgay[thu]) {
                if (!mapNgay[thu].ngay && ngayThu2) mapNgay[thu].ngay = themNgay(ngayThu2, i);
                return mapNgay[thu];
            }
            const dong = [];
            KHUNG_TIET.forEach(b => b.tiet.forEach(t => dong.push({ buoi: b.buoi, o: [String(t), '', '', '', '', '', '', ''] })));
            return { thu, ngay: ngayThu2 ? themNgay(ngayThu2, i) : '', dong };
        });

        // Bỏ các tiết trống (không có môn, không có nội dung) để bản in gọn và chữ đủ lớn; ngày trống giữ 1 dòng
        dsNgay.forEach(n => {
            const coNoiDung = n.dong.filter(d => d.o.slice(1).some(Boolean));
            n.dong = coNoiDung.length ? coNoiDung : [{ buoi: '', o: ['', '', '', '', '', '', '', ''] }];
        });

        let khoangNgay = lamSach(khung.querySelector('.header-ngay')?.textContent);
        const ngayCuoi = dsNgay[dsNgay.length - 1].ngay;
        if (ngayThu2 && ngayCuoi) khoangNgay = `(Từ ngày ${ngayThu2} đến ngày ${ngayCuoi})`;

        const giaTri = id => lamSach(document.getElementById(id)?.value);
        const thongKe = [];
        document.querySelectorAll('#khuVucThongKeSDB > div').forEach(div => {
            const t = lamSach(div.textContent.replace(/\s+/g, ' '));
            if (t) thongKe.push(t);
        });

        return {
            lop, tuan, khoangNgay, dsNgay, dsVang: [], thongKe, // không in chi tiết học sinh vắng cuối trang;
            nxGVCN: giaTri('txtNxGVCN'), kyGVCN: giaTri('txtKyGVCN'),
            nxBGH: giaTri('txtNxBGH'), kyBGH: giaTri('txtKyBGH')
        };
    }

    // ---------------------------------------------------------------- bố cục trang
    // Bề rộng cột: các cột hẹp vừa đủ chữ (Môn, GV có trần × heSoTran), phần còn lại chia cho Tên bài / Nhận xét theo tyLeNX
    function tinhBeRongCot(dl, rongDung, co, hs, tyLeNX, heSoTran) {
        const dem = 2 * hs.demNgang + 1;
        const tatCaDong = dl.dsNgay.flatMap(n => n.dong);
        const cot = new Array(9).fill(0);
        // [chỉ số ô trong dòng, giới hạn trần theo em]
        const cotHep = { 1: [0, 0], 2: [1, 0], 3: [2, 10], 4: [3, 0], 7: [6, 0], 8: [7, 10.5] };
        cot[0] = Math.max(doRong('THỨ', co, true), ...dl.dsNgay.map(n => Math.max(doRong(n.thu, co, true), doRong(n.ngay, co - 1, false)))) + dem;
        Object.keys(cotHep).forEach(k => {
            const [iO, tran] = cotHep[k];
            let toiThieu = tuDaiNhat(TIEU_DE_COT[k], co, true);
            let mongMuon = 0;
            const dam = iO === 2; // cột Môn in đậm
            tatCaDong.forEach(d => {
                toiThieu = Math.max(toiThieu, tuDaiNhat(d.o[iO], co, dam));
                mongMuon = Math.max(mongMuon, dongDaiNhat(d.o[iO], co, dam));
            });
            mongMuon = tran ? Math.min(mongMuon, tran * co * heSoTran) : mongMuon;
            cot[k] = Math.max(toiThieu, mongMuon) + dem;
        });
        const conLai = rongDung - cot.reduce((a, b) => a + b, 0);
        const toiThieuRest = Math.max(tuDaiNhat(TIEU_DE_COT[5], co, true), tuDaiNhat(TIEU_DE_COT[6], co, true)) + dem;
        cot[6] = Math.max(toiThieuRest, conLai * tyLeNX);
        cot[5] = Math.max(toiThieuRest, conLai - cot[6]);
        return cot;
    }

    // laTieuDe = true: dòng tên cột (in đậm cả dòng); ngược lại là dòng tiết (8 ô, chỉ ô Môn in đậm)
    function chieuCaoDong(oChu, cot, co, hs, laTieuDe) {
        const dongCao = co * hs.heSoDong;
        let maxDong = 1;
        oChu.forEach((chu, i) => {
            const rongChu = cot[i] - 2 * hs.demNgang - 1;
            maxDong = Math.max(maxDong, demDong(chu, rongChu, co, laTieuDe || i === 2));
        });
        return maxDong * dongCao + 2 * hs.demDoc + hs.vien;
    }

    // Chiều cao phần tiêu đề trang (dòng Lớp/ngày/Tuần) + dòng tên cột
    function caoDauTrang(cot, co, hs, loai) {
        const tieuDe = loai === 'excel' ? (co + 1) * hs.heSoDong + 4 : (co + 1) * hs.heSoDong + 4;
        return { tieuDe, cotTieuDe: chieuCaoDong(TIEU_DE_COT, cot, co, hs, true) };
    }

    function caoChanTrang(dl, cot, rongDung, co, hs) {
        const dongCao = co * hs.heSoDong;
        const rongTrai = cot.slice(0, 6).reduce((a, b) => a + b, 0) - 8;
        const rongPhai = cot.slice(6).reduce((a, b) => a + b, 0) - 8;
        const caoKhoi = (nx, ky, rong) => (1 + (nx ? demDong(nx, rong, co, false) : 1) + demDong('Người ký: ' + ky, rong, co, true)) * dongCao + KY_CAO;
        let cao = 6 + Math.max(caoKhoi(dl.nxGVCN, dl.kyGVCN, rongTrai), caoKhoi(dl.nxBGH, dl.kyBGH, rongPhai)) + 4;
        dl.thongKe.forEach(t => { cao += demDong(t, rongDung - 4, co, false) * dongCao; });
        if (dl.dsVang.length) {
            cao += dongCao + 3;
            dl.dsVang.forEach(t => { cao += demDong(t, rongDung - 4, co, false) * dongCao; });
        }
        return cao;
    }

    function tinhTrang(dl, huong, co, hs, loai, soTrang) {
        const kho = KHO_GIAY[huong];
        const rongDung = (kho.rong - LE.trai - LE.phai) * (loai === 'excel' ? 0.95 : (loai === 'pdf' ? 0.985 : 0.995));
        const caoDung = (kho.cao - LE.tren - LE.duoi) * hs.duPhong;
        // Thử các cách chia cột (độ rộng Môn/GV, tỉ lệ Tên bài/Nhận xét), chọn cách cho tổng chiều cao các hàng nhỏ nhất
        let cot = null, caoNgay = null, tongMin = Infinity;
        for (const heSoTran of [1, 0.75, 0.5, 0]) for (let tl = 0.3; tl <= 0.701; tl += 0.05) {
            const cotThu = tinhBeRongCot(dl, rongDung, co, hs, tl, heSoTran);
            const caoThu = dl.dsNgay.map(n => n.dong.map(d => chieuCaoDong(d.o, cotThu.slice(1), co, hs, false)));
            const tong = caoThu.flat().reduce((a, b) => a + b, 0) + chieuCaoDong(TIEU_DE_COT, cotThu, co, hs, true) - Math.abs(tl - 0.55) * 0.01;
            if (tong < tongMin) { tongMin = tong; cot = cotThu; caoNgay = caoThu; }
        }
        // Ô THỨ (2 dòng: thứ + ngày) phải vừa trong tổng chiều cao các hàng của ngày đó
        const caoOThu = 2 * co * hs.heSoDong + 2 * hs.demDoc + hs.vien;
        caoNgay.forEach(a => {
            const thieu = caoOThu - a.reduce((x, y) => x + y, 0);
            if (thieu > 0) a.forEach((h, i) => { a[i] = h + thieu / a.length; });
        });
        const dau = caoDauTrang(cot, co, hs, loai);
        const tongNgay = caoNgay.map(a => a.reduce((x, y) => x + y, 0));
        const chan = caoChanTrang(dl, cot, rongDung, co, hs);
        const coDinh = dau.tieuDe + dau.cotTieuDe;

        let cacTrang;
        if (soTrang === 1) {
            cacTrang = [{ tu: 0, den: dl.dsNgay.length, cao: coDinh + tongNgay.reduce((a, b) => a + b, 0) + chan, coChan: true }];
        } else {
            // Chọn điểm ngắt giữa hai ngày sao cho trang cao hơn là thấp nhất (cân đối 2 trang)
            let tot = null;
            for (let k = 1; k < dl.dsNgay.length; k++) {
                const c1 = coDinh + tongNgay.slice(0, k).reduce((a, b) => a + b, 0);
                const c2 = coDinh + tongNgay.slice(k).reduce((a, b) => a + b, 0) + chan;
                const diem = Math.max(c1, c2) + Math.abs(k - dl.dsNgay.length / 2) * 0.01;
                if (!tot || diem < tot.diem) tot = { k, c1, c2, diem };
            }
            cacTrang = [
                { tu: 0, den: tot.k, cao: tot.c1, coChan: false },
                { tu: tot.k, den: dl.dsNgay.length, cao: tot.c2, coChan: true }
            ];
        }
        const vua = cacTrang.every(t => t.cao <= caoDung);

        // Chia đều khoảng trống còn lại cho các hàng tiết để bảng kín trang
        const caoHang = caoNgay.map(a => a.slice());
        if (vua) {
            cacTrang.forEach(t => {
                const soHang = caoNgay.slice(t.tu, t.den).reduce((s, a) => s + a.length, 0);
                if (!soHang) return;
                const them = Math.max(0, caoDung - t.cao) / soHang;
                for (let i = t.tu; i < t.den; i++) caoHang[i] = caoHang[i].map(h => h + them);
            });
        }
        return { huong, co, cot, rongDung, caoDung, dau, caoHang, cacTrang, vua, hs, loai };
    }

    // huongChon: 'doc' = 1 trang dọc; 'ngang' = 2 trang ngang; bỏ trống = tự chọn (dọc nếu vừa, không thì ngang).
    // Cỡ chữ luôn là lớn nhất còn vừa trang; phần dư được chia đều cho các hàng để khung kẻ kín trang.
    function lapBoCuc(dl, loai, huongChon, coTran) {
        const hs = Object.assign({}, HO_SO[loai]);
        if (coTran) hs.coMax = Math.min(hs.coMax, coTran);
        _heSoRong = hs.heSoRong || 1;
        try { return lapBoCucNoiBo(dl, loai, huongChon, hs); } finally { _heSoRong = 1; }
    }
    function lapBoCucNoiBo(dl, loai, huongChon, hs) {
        const thu = (huong, soTrang, coMin) => {
            for (let co = hs.coMax; co >= coMin; co -= 0.5) {
                const bc = tinhTrang(dl, huong, co, hs, loai, soTrang);
                if (bc.vua) return bc;
            }
            return null;
        };
        if (huongChon === 'doc') {
            return thu('doc', 1, 6) || (console.warn('Sổ đầu bài: tuần quá dày, không vừa 1 trang dọc.'), tinhTrang(dl, 'doc', 6, hs, loai, 1));
        }
        if (huongChon === 'ngang') {
            return thu('ngang', 2, 6) || (console.warn('Sổ đầu bài: tuần quá dày, không vừa 2 trang ngang.'), tinhTrang(dl, 'ngang', 6, hs, loai, 2));
        }
        const bc = thu('doc', 1, hs.coMinDoc) || thu('ngang', 2, hs.coMinNgang);
        if (bc) return bc;
        console.warn('Sổ đầu bài: nội dung tuần quá dày, không vừa 2 trang ngang ở cỡ chữ nhỏ nhất; trang sẽ tự ngắt theo ngày.');
        return tinhTrang(dl, 'ngang', hs.coMinNgang, hs, loai, 2);
    }

    // Hộp chọn hướng in; trả về 'doc' | 'ngang' | null (hủy). Nhớ lựa chọn lần trước.
    function hoiHuongIn() {
        return new Promise(resolve => {
            let truoc = 'ngang';
            try { truoc = localStorage.getItem('SDB_HUONG_IN') === 'doc' ? 'doc' : 'ngang'; } catch (e) { /* bỏ qua */ }
            const nen = document.createElement('div');
            nen.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:12px;font-family:' + PHONG_DO + ';';
            const nut = (huong, tieuDe, moTa, bieuTuong) => `<button type="button" data-huong="${huong}" style="flex:1;min-width:130px;border:2px solid ${huong === truoc ? '#1d4ed8' : '#cbd5e1'};background:${huong === truoc ? '#eff6ff' : '#fff'};border-radius:10px;padding:12px 8px;cursor:pointer;color:#0f172a;">${bieuTuong}<div style="font-weight:bold;font-size:16px;margin-top:6px;">${tieuDe}</div><div style="font-size:13px;color:#475569;margin-top:2px;">${moTa}</div></button>`;
            const hinh = (r, c) => `<div style="margin:0 auto;width:${r}px;height:${c}px;border:2px solid #334155;background:#f8fafc;"></div>`;
            nen.innerHTML = `<div style="background:#fff;border-radius:12px;padding:18px;max-width:380px;width:100%;box-shadow:0 10px 30px rgba(0,0,0,.3);">
                <div style="font-weight:bold;font-size:18px;margin-bottom:4px;">Chọn hướng in Sổ đầu bài</div>
                <div style="font-size:13px;color:#475569;margin-bottom:12px;">Khổ A4, chữ tự co giãn cho khung kẻ kín trang.</div>
                <div style="display:flex;gap:10px;">
                    ${nut('doc', 'In dọc', '1 trang', hinh(28, 40))}
                    ${nut('ngang', 'In ngang', '2 trang', hinh(40, 28))}
                </div>
                <div style="text-align:right;margin-top:12px;"><button type="button" data-huy="1" style="border:1px solid #cbd5e1;border-radius:8px;padding:6px 14px;background:#fff;cursor:pointer;">Hủy</button></div>
            </div>`;
            const dong = kq => { nen.remove(); resolve(kq); };
            nen.addEventListener('click', e => {
                const h = e.target.closest('[data-huong]');
                if (h) {
                    const huong = h.getAttribute('data-huong');
                    try { localStorage.setItem('SDB_HUONG_IN', huong); } catch (er) { /* bỏ qua */ }
                    return dong(huong);
                }
                if (e.target === nen || e.target.closest('[data-huy]')) dong(null);
            });
            document.body.appendChild(nen);
        });
    }

    // ================================================================= WORD (.docx)
    const tw = pt => Math.round(pt * 20);
    const xmlEsc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    function wRun(chu, co, opt) {
        opt = opt || {};
        const rPr = `<w:rPr><w:rFonts w:ascii="${PHONG}" w:hAnsi="${PHONG}" w:cs="${PHONG}" w:eastAsia="${PHONG}"/>${opt.dam ? '<w:b/><w:bCs/>' : ''}${opt.nghieng ? '<w:i/><w:iCs/>' : ''}<w:color w:val="000000"/><w:sz w:val="${Math.round(co * 2)}"/><w:szCs w:val="${Math.round(co * 2)}"/></w:rPr>`;
        return String(chu == null ? '' : chu).split('\n').map((d, i) =>
            `<w:r>${rPr}${i > 0 ? '<w:br/>' : ''}<w:t xml:space="preserve">${xmlEsc(d)}</w:t></w:r>`).join('');
    }

    function wPara(noiDung, co, opt) {
        opt = opt || {};
        const pPr = `<w:pPr>${opt.ngatTrang ? '<w:pageBreakBefore/>' : ''}${opt.giuVoiSau ? '<w:keepNext/>' : ''}${opt.tabs || ''}` +
            `<w:spacing w:before="${tw(opt.truoc || 0)}" w:after="${tw(opt.sau || 0)}" w:line="${tw(co * (opt.heSo || 1.2))}" w:lineRule="exact"/>` +
            `${opt.canh ? `<w:jc w:val="${opt.canh}"/>` : ''}</w:pPr>`;
        return `<w:p>${pPr}${noiDung}</w:p>`;
    }

    function wVien(tren, duoi) {
        const v = (ten, kieu) => kieu ? `<w:${ten} w:val="${kieu.val}" w:sz="${kieu.sz}" w:space="0" w:color="000000"/>` : '';
        const lien = { val: 'single', sz: 6 };
        return `<w:tcBorders>${v('top', tren)}${v('left', lien)}${v('bottom', duoi)}${v('right', lien)}</w:tcBorders>`;
    }

    function wDauTrang(dl, bc, ngatTrang) {
        const co = bc.co;
        const tabs = `<w:tabs><w:tab w:val="center" w:pos="${tw(bc.rongDung / 2)}"/><w:tab w:val="right" w:pos="${tw(bc.rongDung)}"/></w:tabs>`;
        const nd = wRun(dl.lop, co + 1, { dam: true }) + '<w:r><w:tab/></w:r>' + wRun(dl.khoangNgay, co, { nghieng: true }) +
            '<w:r><w:tab/></w:r>' + wRun(dl.tuan, co + 1, { dam: true });
        return wPara(nd, co + 1, { ngatTrang, giuVoiSau: true, tabs, sau: 4 });
    }

    function wBang(dl, bc, tu, den) {
        const { co, cot, hs } = bc;
        const grid = cot.map(w => `<w:gridCol w:w="${tw(w)}"/>`).join('');
        // Nét kẻ giống bản Excel: thường 0,75pt, ranh giới ngày 1,5pt, giữa các tiết cùng buổi nét đứt ngắn
        const lien = { val: 'single', sz: 6 }, dam = { val: 'single', sz: 12 }, dut = { val: 'dashSmallGap', sz: 6 }, khong = { val: 'nil', sz: 0 };
        const o = (rong, noiDung, tcPrThem, vien) =>
            `<w:tc><w:tcPr><w:tcW w:w="${tw(rong)}" w:type="dxa"/>${tcPrThem || ''}${vien || ''}<w:vAlign w:val="center"/></w:tcPr>${noiDung}</w:tc>`;

        let xml = `<w:tbl><w:tblPr><w:tblW w:w="${tw(cot.reduce((a, b) => a + b, 0))}" w:type="dxa"/><w:jc w:val="center"/>` +
            `<w:tblBorders><w:top w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:left w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:bottom w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:right w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:insideH w:val="single" w:sz="6" w:space="0" w:color="000000"/><w:insideV w:val="single" w:sz="6" w:space="0" w:color="000000"/></w:tblBorders>` +
            `<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="${tw(hs.demDoc)}" w:type="dxa"/><w:left w:w="${tw(hs.demNgang)}" w:type="dxa"/><w:bottom w:w="${tw(hs.demDoc)}" w:type="dxa"/><w:right w:w="${tw(hs.demNgang)}" w:type="dxa"/></w:tblCellMar>` +
            `<w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>${grid}</w:tblGrid>`;

        // Dòng tên cột (lặp lại nếu Word buộc phải sang trang)
        xml += `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(bc.dau.cotTieuDe)}" w:hRule="exact"/><w:tblHeader/></w:trPr>` +
            TIEU_DE_COT.map((t, i) => o(cot[i], wPara(wRun(t, co, { dam: true }), co, { canh: 'center', giuVoiSau: true }), '<w:shd w:val="clear" w:color="auto" w:fill="F2F2F2"/>', wVien(lien, lien))).join('') + '</w:tr>';

        for (let iN = tu; iN < den; iN++) {
            const ngay = dl.dsNgay[iN];
            ngay.dong.forEach((d, iD) => {
                const cuoiNgay = iD === ngay.dong.length - 1;
                const dauBuoi = iD === 0 || ngay.dong[iD - 1].buoi !== d.buoi;
                const cuoiBuoi = cuoiNgay || ngay.dong[iD + 1].buoi !== d.buoi;
                const vTren = iD === 0 ? dam : (dauBuoi ? lien : dut);
                const vDuoi = cuoiNgay ? dam : (cuoiBuoi ? lien : dut);
                const giu = false; // Word dễ đẩy cả ngày sang trang sau nếu dùng keepNext; bố cục đã chừa dư để không tràn
                xml += `<w:tr><w:trPr><w:cantSplit/><w:trHeight w:val="${tw(bc.caoHang[iN][iD])}" w:hRule="exact"/></w:trPr>`;
                // Cột THỨ gộp dọc cả ngày
                if (iD === 0) {
                    const ndThu = wRun(ngay.thu, co, { dam: true }) + (ngay.ngay ? wRun('\n' + ngay.ngay, co - 1) : '');
                    xml += o(cot[0], wPara(ndThu, co, { canh: 'center', giuVoiSau: giu }), '<w:vMerge w:val="restart"/>', wVien(dam, cuoiNgay ? dam : khong));
                } else {
                    xml += o(cot[0], wPara('', co, { giuVoiSau: giu }), '<w:vMerge/>', wVien(khong, cuoiNgay ? dam : khong));
                }
                d.o.forEach((chu, i) => {
                    const giua = [0, 1, 2, 3, 6, 7].includes(i);
                    xml += o(cot[i + 1], wPara(wRun(chu, co, { dam: i === 2 }), co, { canh: giua ? 'center' : 'left', giuVoiSau: giu }), '', wVien(vTren, vDuoi));
                });
                xml += '</w:tr>';
            });
        }
        return xml + '</w:tbl>';
    }

    function wChanTrang(dl, bc) {
        const { co, cot } = bc;
        const rongTrai = cot.slice(0, 6).reduce((a, b) => a + b, 0);
        const rongPhai = cot.slice(6).reduce((a, b) => a + b, 0);
        const khoi = (tieuDe, nx, ky) =>
            wPara(wRun(tieuDe, co, { dam: true }), co, { giuVoiSau: true }) +
            wPara(wRun(nx || '', co), co, { giuVoiSau: true }) +
            wPara('', KY_CAO, { heSo: 1, giuVoiSau: true }) + // chỗ ký sống
            wPara(wRun('Người ký: ', co, { dam: true }) + wRun(ky || '', co, { dam: true }), co);
        const khongVien = '<w:tcBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/></w:tcBorders>';
        let xml = wPara('', 6, { heSo: 1 }) +
            `<w:tbl><w:tblPr><w:tblW w:w="${tw(rongTrai + rongPhai)}" w:type="dxa"/><w:jc w:val="center"/><w:tblLayout w:type="fixed"/>` +
            `<w:tblCellMar><w:left w:w="0" w:type="dxa"/><w:right w:w="120" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr>` +
            `<w:tblGrid><w:gridCol w:w="${tw(rongTrai)}"/><w:gridCol w:w="${tw(rongPhai)}"/></w:tblGrid>` +
            `<w:tr><w:trPr><w:cantSplit/></w:trPr>` +
            `<w:tc><w:tcPr><w:tcW w:w="${tw(rongTrai)}" w:type="dxa"/>${khongVien}</w:tcPr>${khoi('Ý kiến nhận xét của giáo viên chủ nhiệm lớp:', dl.nxGVCN, dl.kyGVCN)}</w:tc>` +
            `<w:tc><w:tcPr><w:tcW w:w="${tw(rongPhai)}" w:type="dxa"/>${khongVien}</w:tcPr>${khoi('Ý kiến nhận xét của BGH:', dl.nxBGH, dl.kyBGH)}</w:tc>` +
            `</w:tr></w:tbl>`;
        xml += wPara('', 4, { heSo: 1 });
        dl.thongKe.forEach(t => {
            const p = t.indexOf(':');
            const nd = p > 0 ? wRun(t.slice(0, p + 1), co, { dam: true }) + wRun(t.slice(p + 1), co, { nghieng: true }) : wRun(t, co, { dam: true });
            xml += wPara(nd, co);
        });
        if (dl.dsVang.length) {
            xml += wPara(wRun('Chi tiết học sinh vắng trong tuần:', co, { dam: true }), co, { truoc: 3, giuVoiSau: true });
            dl.dsVang.forEach(t => { xml += wPara(wRun(t, co), co); });
        }
        return xml;
    }

    // dsCap: [{ dl, bc }] — mỗi phần tử là 1 tuần; tuần sau luôn bắt đầu ở trang mới. Mọi tuần cùng hướng in.
    function taoDocumentXml(dsCap) {
        const bc = dsCap[0].bc;
        const kho = KHO_GIAY[bc.huong];
        let than = '';
        dsCap.forEach((cap, iTuan) => {
            cap.bc.cacTrang.forEach((t, i) => {
                than += wDauTrang(cap.dl, cap.bc, iTuan > 0 || i > 0);
                than += wBang(cap.dl, cap.bc, t.tu, t.den);
                if (t.coChan) than += wChanTrang(cap.dl, cap.bc);
            });
        });
        const sect = `<w:sectPr><w:pgSz w:w="${tw(kho.rong)}" w:h="${tw(kho.cao)}"${bc.huong === 'ngang' ? ' w:orient="landscape"' : ''}/>` +
            `<w:pgMar w:top="${tw(LE.tren)}" w:right="${tw(LE.phai)}" w:bottom="${tw(LE.duoi)}" w:left="${tw(LE.trai)}" w:header="283" w:footer="283" w:gutter="0"/></w:sectPr>`;
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
            `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>${than}${sect}</w:body></w:document>`;
    }

    function taoStylesXml(co) {
        return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
            `<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults>` +
            `<w:rPrDefault><w:rPr><w:rFonts w:ascii="${PHONG}" w:hAnsi="${PHONG}" w:cs="${PHONG}" w:eastAsia="${PHONG}"/><w:sz w:val="${Math.round(co * 2)}"/><w:szCs w:val="${Math.round(co * 2)}"/><w:lang w:val="vi-VN"/></w:rPr></w:rPrDefault>` +
            `<w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults>` +
            `<w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style>` +
            `<w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style>` +
            `</w:styles>`;
    }

    async function taoDocx(dl, bc) {
        return taoDocxNhieuTuan([{ dl, bc }]);
    }

    async function taoDocxNhieuTuan(dsCap) {
        const bc = dsCap[0].bc;
        await napThuVien(URL_JSZIP, 'JSZip');
        const zip = new window.JSZip();
        zip.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/></Types>`);
        zip.file('_rels/.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`);
        zip.file('word/_rels/document.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/></Relationships>`);
        zip.file('word/settings.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:zoom w:percent="100"/><w:defaultTabStop w:val="720"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>`);
        zip.file('word/styles.xml', taoStylesXml(bc.co));
        zip.file('word/document.xml', taoDocumentXml(dsCap));
        return zip.generateAsync({ type: 'blob', compression: 'DEFLATE', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    }

    // ================================================================= EXCEL (.xlsx)
    // Bề rộng cột Excel tính theo ký tự phông mặc định Calibri 11 (7px/ký tự + 5px lề)
    const ptSangDoRongExcel = pt => Math.max(1, (pt / 0.75 - 5) / 7);

    function dungSheetSoDauBai(worksheet, dl, bc) {
        const { co, cot } = bc;
        const phong = (them) => Object.assign({ name: PHONG, size: co, color: { argb: 'FF000000' } }, them || {});
        const lien = { style: 'thin', color: { argb: 'FF000000' } };
        const dam = { style: 'medium', color: { argb: 'FF000000' } };
        const dut = { style: 'dashed', color: { argb: 'FF000000' } };
        cot.forEach((w, i) => { worksheet.getColumn(i + 1).width = ptSangDoRongExcel(w); });

        let r = 1;
        const ghiDauTrang = () => {
            const row = worksheet.getRow(r);
            row.height = bc.dau.tieuDe;
            worksheet.mergeCells(r, 1, r, 3);
            worksheet.mergeCells(r, 4, r, 7);
            worksheet.mergeCells(r, 8, r, 9);
            row.getCell(1).value = dl.lop;
            row.getCell(1).font = phong({ size: co + 1, bold: true });
            row.getCell(1).alignment = { horizontal: 'left', vertical: 'middle' };
            row.getCell(4).value = dl.khoangNgay;
            row.getCell(4).font = phong({ italic: true });
            row.getCell(4).alignment = { horizontal: 'center', vertical: 'middle' };
            row.getCell(8).value = dl.tuan;
            row.getCell(8).font = phong({ size: co + 1, bold: true });
            row.getCell(8).alignment = { horizontal: 'right', vertical: 'middle' };
            r++;
            const rowTd = worksheet.getRow(r);
            rowTd.height = bc.dau.cotTieuDe;
            TIEU_DE_COT.forEach((t, i) => {
                const c = rowTd.getCell(i + 1);
                c.value = t;
                c.font = phong({ bold: true });
                c.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                c.border = { top: lien, left: lien, bottom: lien, right: lien };
                c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF2F2F2' } };
            });
            r++;
        };

        bc.cacTrang.forEach((trang, iTrang) => {
            if (iTrang > 0) worksheet.getRow(r - 1).addPageBreak();
            ghiDauTrang();
            for (let iN = trang.tu; iN < trang.den; iN++) {
                const ngay = dl.dsNgay[iN];
                const rDau = r;
                ngay.dong.forEach((d, iD) => {
                    const row = worksheet.getRow(r);
                    row.height = Math.min(409, bc.caoHang[iN][iD]);
                    const cuoiNgay = iD === ngay.dong.length - 1;
                    const dauBuoi = iD === 0 || ngay.dong[iD - 1].buoi !== d.buoi;
                    const cuoiBuoi = cuoiNgay || ngay.dong[iD + 1].buoi !== d.buoi;
                    const vTren = iD === 0 ? dam : (dauBuoi ? lien : dut);
                    const vDuoi = cuoiNgay ? dam : (cuoiBuoi ? lien : dut);
                    d.o.forEach((chu, i) => {
                        const c = row.getCell(i + 2);
                        c.value = /^[=+\-@]/.test(chu) ? "'" + chu : chu; // chống Excel hiểu nhầm là công thức
                        c.numFmt = '@';
                        c.font = phong({ bold: i === 2 });
                        c.alignment = { horizontal: [0, 1, 2, 3, 6, 7].includes(i) ? 'center' : 'left', vertical: 'middle', wrapText: true };
                        c.border = { top: vTren, left: lien, bottom: vDuoi, right: lien };
                    });
                    r++;
                });
                worksheet.mergeCells(rDau, 1, r - 1, 1);
                const cThu = worksheet.getCell(rDau, 1);
                cThu.value = { richText: [{ text: ngay.thu, font: phong({ bold: true }) }].concat(ngay.ngay ? [{ text: '\n' + ngay.ngay, font: phong({ size: co - 1 }) }] : []) };
                cThu.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
                cThu.border = { top: dam, left: lien, bottom: dam, right: lien };
            }
            if (!trang.coChan) return;

            // Phần nhận xét, ký và thống kê
            const dongCao = co * bc.hs.heSoDong;
            const rongTrai = cot.slice(0, 6).reduce((a, b) => a + b, 0) - 8;
            const rongPhai = cot.slice(6).reduce((a, b) => a + b, 0) - 8;
            worksheet.getRow(r).height = 6; r++;
            const ghiCap = (traiTxt, phaiTxt, opt) => {
                const row = worksheet.getRow(r);
                worksheet.mergeCells(r, 1, r, 6);
                worksheet.mergeCells(r, 7, r, 9);
                row.getCell(1).value = traiTxt;
                row.getCell(7).value = phaiTxt;
                [1, 7].forEach(k => {
                    row.getCell(k).font = phong({ bold: !!opt.dam });
                    row.getCell(k).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                });
                const soDong = Math.max(demDong(traiTxt, rongTrai, co, opt.dam), demDong(phaiTxt, rongPhai, co, opt.dam));
                row.height = soDong * dongCao + 2;
                r++;
            };
            ghiCap('Ý kiến nhận xét của giáo viên chủ nhiệm lớp:', 'Ý kiến nhận xét của BGH:', { dam: true });
            ghiCap(dl.nxGVCN, dl.nxBGH, {});
            worksheet.getRow(r).height = KY_CAO; r++; // chỗ ký sống
            ghiCap('Người ký: ' + dl.kyGVCN, 'Người ký: ' + dl.kyBGH, { dam: true });
            worksheet.getRow(r).height = 4; r++;
            const ghiDongRong = (giaTri, chuDo, dam) => {
                const row = worksheet.getRow(r);
                worksheet.mergeCells(r, 1, r, 9);
                row.getCell(1).value = giaTri;
                row.getCell(1).font = phong({ bold: !!dam });
                row.getCell(1).alignment = { vertical: 'top', horizontal: 'left', wrapText: true };
                row.height = demDong(chuDo, bc.rongDung - 4, co, false) * dongCao + 1;
                r++;
            };
            dl.thongKe.forEach(t => {
                const p = t.indexOf(':');
                const gt = p > 0 ? { richText: [{ text: t.slice(0, p + 1), font: phong({ bold: true }) }, { text: t.slice(p + 1), font: phong({ italic: true }) }] } : t;
                ghiDongRong(gt, t, p <= 0);
            });
            if (dl.dsVang.length) {
                ghiDongRong('Chi tiết học sinh vắng trong tuần:', 'Chi tiết học sinh vắng trong tuần:', true);
                dl.dsVang.forEach(t => ghiDongRong(t, t, false));
            }
        });

        const inch = pt => +(pt / 72).toFixed(3);
        worksheet.pageSetup = Object.assign({
            paperSize: 9,
            orientation: bc.huong === 'ngang' ? 'landscape' : 'portrait',
            horizontalCentered: false, // giữ đúng lề trái để đóng sổ
            margins: { left: inch(LE.trai), right: inch(LE.phai), top: inch(LE.tren), bottom: inch(LE.duoi), header: 0, footer: 0 },
            printArea: `A1:I${r - 1}`
        }, bc.huong === 'doc'
            ? { fitToPage: true, fitToWidth: 1, fitToHeight: 1 }   // 1 trang dọc (chốt an toàn)
            // 2 trang ngang, ngắt thủ công giữa hai ngày; tuần quá dày thì thu nhỏ tỉ lệ in cho vừa 2 trang
            : { fitToPage: false, scale: bc.vua ? 100 : Math.max(10, Math.floor(100 * bc.caoDung / Math.max(...bc.cacTrang.map(t => t.cao)))) });
        worksheet.views = [{ showGridLines: false }];
    }

    // ================================================================= PDF (pdfMake) cho ký số
    let dd_tongTrang = 0;
    function taoDocDefPdf(dl, bc) {
        const { co, cot, hs } = bc;
        const den = '#000000';
        const kho = KHO_GIAY[bc.huong];
        const cell = (text, opt, cao, soDongChu) => Object.assign({
            text, fontSize: co, color: den,
            margin: [hs.demNgang, hs.demDoc + Math.max(0, (cao - 2 * hs.demDoc - hs.vien - soDongChu * co * hs.heSoDong) / 2), hs.demNgang, hs.demDoc]
        }, opt);
        const dongChu = (chu, i, laTieuDe) => demDong(chu, cot[i] - 2 * hs.demNgang - 1, co, laTieuDe);

        const taoBang = (tu, den2, layThanhPhanDau) => {
            const body = [];
            const kieuDong = []; // 'tieuDe' | 'dauNgay' | 'dauBuoi' | 'giua'
            const caoDong = [];
            body.push(TIEU_DE_COT.map((t, i) => cell(t, { bold: true, alignment: 'center', fillColor: '#f2f2f2' }, bc.dau.cotTieuDe, dongChu(t, i, true))));
            kieuDong.push('tieuDe'); caoDong.push(bc.dau.cotTieuDe);
            for (let iN = tu; iN < den2; iN++) {
                const ngay = dl.dsNgay[iN];
                const tongCao = bc.caoHang[iN].reduce((a, b) => a + b, 0);
                ngay.dong.forEach((d, iD) => {
                    const cao = bc.caoHang[iN][iD];
                    const hang = [];
                    if (iD === 0) {
                        const text = [{ text: ngay.thu, bold: true }].concat(ngay.ngay ? [{ text: '\n' + ngay.ngay, fontSize: co - 1 }] : []);
                        hang.push(cell(text, { alignment: 'center', rowSpan: ngay.dong.length }, 0, 2)); // trừ chút để ô gộp không đẩy cao hàng
                    } else hang.push({});
                    d.o.forEach((chu, i) => {
                        const giua = [0, 1, 2, 3, 6, 7].includes(i);
                        hang.push(cell(chu, { alignment: giua ? 'center' : 'left', bold: i === 2 }, cao, dongChu(chu, i + 1, i === 2)));
                    });
                    body.push(hang);
                    const dauBuoi = iD > 0 && ngay.dong[iD - 1].buoi !== d.buoi;
                    kieuDong.push(iD === 0 ? 'dauNgay' : (dauBuoi ? 'dauBuoi' : 'giua'));
                    caoDong.push(cao);
                });
            }
            return {
                table: { headerRows: 1, dontBreakRows: true, widths: cot, body, heights: r => Math.max(0, caoDong[r] - 2 * hs.demDoc - hs.vien) },
                layout: {
                    hLineWidth: i => (i === 0 || i === body.length || kieuDong[i] === 'dauNgay') ? 1 : 0.5,
                    vLineWidth: () => 0.5,
                    hLineColor: () => den, vLineColor: () => den,
                    hLineStyle: i => (i > 0 && i < body.length && kieuDong[i] === 'giua') ? { dash: { length: 3, space: 2 } } : null,
                    paddingLeft: () => 0, paddingRight: () => 0, paddingTop: () => 0, paddingBottom: () => 0
                }
            };
        };
        const dauTrang = (ngatTrang) => ({
            ...(ngatTrang ? { pageBreak: 'before' } : {}),
            columns: [
                { text: dl.lop, bold: true, fontSize: co + 1, width: 'auto' },
                { text: dl.khoangNgay, italics: true, fontSize: co, alignment: 'center', width: '*' },
                { text: dl.tuan, bold: true, fontSize: co + 1, alignment: 'right', width: 'auto' }
            ],
            margin: [0, 0, 0, 4]
        });
        const rongTrai = cot.slice(0, 6).reduce((a, b) => a + b, 0);
        const rongPhai = cot.slice(6).reduce((a, b) => a + b, 0);
        const khoiKy = (tieuDe, nx, ky) => ({
            stack: [
                { text: tieuDe, bold: true, fontSize: co },
                { text: nx || ' ', fontSize: co },
                { text: ' ', fontSize: KY_CAO / hs.heSoDong, lineHeight: 1 }, // chỗ ký sống
                { text: 'Người ký: ' + (ky || ''), bold: true, fontSize: co }
            ]
        });
        const chanTrang = () => ({
            unbreakable: true, margin: [0, 6, 0, 0],
            stack: [
                { columns: [{ width: rongTrai, ...khoiKy('Ý kiến nhận xét của giáo viên chủ nhiệm lớp:', dl.nxGVCN, dl.kyGVCN) },
                            { width: rongPhai, ...khoiKy('Ý kiến nhận xét của BGH:', dl.nxBGH, dl.kyBGH) }] },
                { margin: [0, 4, 0, 0], stack: dl.thongKe.map(t => {
                    const p = t.indexOf(':');
                    return p > 0 ? { text: [{ text: t.slice(0, p + 1), bold: true }, { text: t.slice(p + 1), italics: true }], fontSize: co }
                                 : { text: t, bold: true, fontSize: co };
                }) }
            ]
        });
        const content = [];
        bc.cacTrang.forEach((t, i) => {
            content.push(dauTrang(i > 0));
            content.push(taoBang(t.tu, t.den));
            if (t.coChan) content.push(chanTrang());
        });
        return {
            pageSize: 'A4',
            pageOrientation: bc.huong === 'ngang' ? 'landscape' : 'portrait',
            pageMargins: [LE.trai, LE.tren, LE.phai, LE.duoi],
            defaultStyle: { font: 'Roboto', fontSize: co, color: den, lineHeight: 1 },
            // footer chỉ để biết tổng số trang pdfMake dàn ra thực tế (không in gì)
            footer: (trangHienTai, tongTrang) => { dd_tongTrang = tongTrang; return null; },
            content
        };
    }

    // ================================================================= API công khai
    window.XuatSoDauBaiVuaTrang = {
        thuThapDuLieu,
        lapBoCuc,
        taoDocx,
        taoDocxNhieuTuan,
        taiTep,
        dungSheetSoDauBai,
        hoiHuongIn,
        taoDocDefPdf,
        huongDaChon() {
            try { return localStorage.getItem('SDB_HUONG_IN') === 'doc' ? 'doc' : 'ngang'; } catch (e) { return 'ngang'; }
        },
        // Dựng docDefinition pdfMake từ bảng đang hiển thị, theo hướng đã chọn (mặc định: ngang, 2 trang)
        // Trả về Promise<docDefinition>. Dữ liệu đọc đồng bộ từ DOM ngay khi gọi; sau đó dựng thử bằng pdfMake,
        // nếu số trang thực tế vượt dự kiến (do phông Roboto) thì giảm cỡ chữ 0,5pt rồi dựng lại cho đến khi vừa.
        taoDocDefPdfTuDom(huong, demTrangThu) {
            const dl = thuThapDuLieu();
            if (!dl) return Promise.resolve(null);
            const h = huong || this.huongDaChon();
            return (async () => {
                let bc = lapBoCuc(dl, 'pdf', h);
                let dd = taoDocDefPdf(dl, bc);
                if (typeof demTrangThu !== 'function') return dd;
                for (let lan = 0; lan < 14; lan++) {
                    dd_tongTrang = 0;
                    await demTrangThu(dd);
                    if (window.__SDB_DEBUG) console.log('PDF thử', bc.huong, bc.co, 'kỳ vọng', bc.cacTrang.length, 'thực', dd_tongTrang);
                    if (dd_tongTrang === 0 || dd_tongTrang <= bc.cacTrang.length || bc.co <= 6) break;
                    bc = lapBoCuc(dl, 'pdf', h, bc.co - 0.5);
                    dd = taoDocDefPdf(dl, bc);
                }
                return dd;
            })();
        },
        async xuatWord(tenTep) {
            const dl = thuThapDuLieu();
            if (!dl) throw new Error('Không có dữ liệu Sổ đầu bài để xuất.');
            const huong = await hoiHuongIn();
            if (!huong) return null;
            const bc = lapBoCuc(dl, 'word', huong);
            const blob = await taoDocx(dl, bc);
            taiTep(blob, tenTep);
            return bc;
        },
        async napExcelJS() { await napThuVien(URL_EXCELJS, 'ExcelJS'); }
    };
})();
