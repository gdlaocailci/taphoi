// =========================================================================
// LƯU TRỮ & XEM LẠI DỮ LIỆU NĂM HỌC CŨ
// - Quản trị: nút "Lưu trữ năm học cũ" chuyển dữ liệu năm đã kết thúc sang tệp lưu trữ
//   riêng để tệp chính luôn gọn, hệ thống không chậm dần theo năm tháng.
// - Mọi người: ô "Xem năm học" ở menu trái để mở lại dữ liệu năm cũ (chỉ xem).
// Khi đang xem năm cũ, mọi lời gọi máy chủ tự gửi kèm namHocXem; máy chủ đọc từ tệp lưu trữ
// và từ chối mọi thao tác ghi. Bộ nhớ đệm trên trình duyệt cũng tách riêng theo năm.
// Tệp này phải nạp ngay sau KetNoi.js.
// =========================================================================
(function () {
    'use strict';
    const MA = (typeof CAU_HINH_FRONTEND !== 'undefined' && CAU_HINH_FRONTEND.MA_DU_AN) ? CAU_HINH_FRONTEND.MA_DU_AN : 'MAC_DINH';
    const KHOA_XEM = 'HT_NAM_HOC_XEM_' + MA;
    const URL_API = () => (typeof CAU_HINH_FRONTEND !== 'undefined' && CAU_HINH_FRONTEND.URL_API_MAY_CHU) ? CAU_HINH_FRONTEND.URL_API_MAY_CHU : '';

    window.layNamHocXem = function () {
        try { return sessionStorage.getItem(KHOA_XEM) || ''; } catch (e) { return ''; }
    };
    window.datNamHocXem = function (nh) {
        try {
            if (nh) sessionStorage.setItem(KHOA_XEM, nh);
            else sessionStorage.removeItem(KHOA_XEM);
        } catch (e) {}
        location.reload();
    };

    // Gửi kèm năm học đang xem cho mọi lời gọi máy chủ
    const fetchTruoc = window.fetch.bind(window);
    window.fetch = function (input, init) {
        try {
            const nh = window.layNamHocXem();
            const url = typeof input === 'string' ? input : '';
            if (nh && url && URL_API() && url.indexOf(URL_API()) === 0) {
                const method = String((init && init.method) || 'GET').toUpperCase();
                if (method === 'GET') {
                    if (!/[?&]thaoTac=layDanhSachNamHocLuuTru(&|$)/.test(url) && !/[?&]namHocXem=/.test(url)) {
                        input = url + (url.indexOf('?') !== -1 ? '&' : '?') + 'namHocXem=' + encodeURIComponent(nh);
                    }
                } else if (method === 'POST' && init && typeof init.body === 'string') {
                    try {
                        const b = JSON.parse(init.body);
                        if (b && typeof b === 'object' && !Array.isArray(b) && b.thaoTac !== 'dangNhapPhien' && b.thaoTac !== 'dangXuatPhien' && !b.namHocXem) {
                            b.namHocXem = nh;
                            init = Object.assign({}, init, { body: JSON.stringify(b) });
                        }
                    } catch (eBody) {}
                }
            }
        } catch (e) {}
        return fetchTruoc(input, init);
    };

    let _thongTinLuuTru = { namHocHienTai: '', dsNamHocLuuTru: [] };

    function namHocLienTruoc(nh) {
        const m = String(nh || '').match(/^(\d{4})-(\d{4})$/);
        return m ? (parseInt(m[1], 10) - 1) + '-' + (parseInt(m[2], 10) - 1) : '';
    }

    function laQuanTriHienTai() {
        try { return (typeof quyenSuaChua !== 'undefined') && !!quyenSuaChua; } catch (e) { return false; }
    }

    function veBangDangXem() {
        const nh = window.layNamHocXem();
        if (!nh || document.getElementById('bangXemLuuTruNamHoc')) return;
        const header = document.querySelector('header');
        if (!header || !header.parentNode) return;
        const div = document.createElement('div');
        div.id = 'bangXemLuuTruNamHoc';
        div.className = 'mb-2 px-3 py-2 rounded border border-amber-400 bg-amber-50 text-amber-900 text-xs md:text-sm font-bold flex flex-wrap items-center justify-between gap-2';
        div.innerHTML = '<span>📦 Đang xem dữ liệu lưu trữ <u>năm học ' + nh + '</u> — chỉ xem, không chỉnh sửa được.</span>' +
            '<button type="button" class="px-3 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white font-extrabold cursor-pointer">↩ Về năm học hiện tại</button>';
        div.querySelector('button').onclick = () => window.datNamHocXem('');
        header.parentNode.insertBefore(div, header);
    }

    function veOChonNamHoc() {
        const nhan = document.getElementById('menuHienThiNamHoc');
        if (!nhan) return;
        let khung = document.getElementById('khungChonNamHocXem');
        if (!khung) {
            khung = document.createElement('div');
            khung.id = 'khungChonNamHocXem';
            khung.className = 'flex flex-col items-center gap-1 mt-1';
            const cha = nhan.closest('.flex-col') || nhan.parentNode;
            cha.appendChild(khung);
        }
        const nhXem = window.layNamHocXem();
        const ds = _thongTinLuuTru.dsNamHocLuuTru || [];
        const nhHT = _thongTinLuuTru.namHocHienTai || '';
        let html = '';
        if (ds.length || nhXem) {
            let opts = '<option value="">' + (nhHT ? nhHT + ' (hiện tại)' : 'Năm học hiện tại') + '</option>';
            const dsDu = ds.slice();
            if (nhXem && dsDu.indexOf(nhXem) === -1) dsDu.unshift(nhXem);
            dsDu.forEach(n => { opts += '<option value="' + n + '"' + (n === nhXem ? ' selected' : '') + '>' + n + ' (lưu trữ)</option>'; });
            html += '<label class="flex items-center gap-1 text-[12px] font-semibold text-slate-600">Xem năm học:' +
                '<select id="chonNamHocXem" class="border border-slate-300 rounded px-1 py-0.5 text-[12px] font-bold text-blue-800 bg-white cursor-pointer outline-none">' + opts + '</select></label>';
        }
        html += '<button type="button" id="btnLuuTruNamHoc" class="hidden text-[11px] font-bold text-amber-800 hover:text-amber-900 underline cursor-pointer">📦 Lưu trữ năm học cũ…</button>';
        khung.innerHTML = html;
        const sel = document.getElementById('chonNamHocXem');
        if (sel) sel.onchange = () => window.datNamHocXem(sel.value);
        const btn = document.getElementById('btnLuuTruNamHoc');
        if (btn) btn.onclick = moHopLuuTru;
        capNhatNutQuanTri();
    }

    function capNhatNutQuanTri() {
        const btn = document.getElementById('btnLuuTruNamHoc');
        if (!btn) return;
        const hien = laQuanTriHienTai() && !window.layNamHocXem();
        btn.classList.toggle('hidden', !hien);
    }

    async function napDanhSachLuuTru() {
        const url = URL_API();
        if (!url) return;
        try {
            const res = await fetch(url + (url.indexOf('?') !== -1 ? '&' : '?') + 'thaoTac=layDanhSachNamHocLuuTru&t=' + Date.now());
            const j = await res.json();
            if (j && j.trangThai === 'thanh_cong') _thongTinLuuTru = j;
        } catch (e) {}
        veOChonNamHoc();
        // Năm đang xem không còn tồn tại trong kho lưu trữ -> trả về năm hiện tại
        const nhXem = window.layNamHocXem();
        if (nhXem && _thongTinLuuTru.dsNamHocLuuTru && _thongTinLuuTru.namHocHienTai && _thongTinLuuTru.dsNamHocLuuTru.indexOf(nhXem) === -1) {
            alert('Không tìm thấy dữ liệu lưu trữ của năm học ' + nhXem + '. Hệ thống chuyển về năm học hiện tại.');
            window.datNamHocXem('');
        }
    }

    function hienManChoLuuTru(hien, thongBao) {
        let m = document.getElementById('manChoLuuTruNamHoc');
        if (!hien) { if (m) m.remove(); return; }
        if (!m) {
            m = document.createElement('div');
            m.id = 'manChoLuuTruNamHoc';
            m.className = 'fixed inset-0 z-[10050] bg-black/50 flex items-center justify-center p-4';
            document.body.appendChild(m);
        }
        m.innerHTML = '<div class="bg-white rounded-lg shadow-xl p-5 max-w-sm text-center text-sm text-slate-800 font-semibold">' +
            '<div class="w-8 h-8 mx-auto mb-3 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>' + thongBao + '</div>';
    }

    async function moHopLuuTru() {
        if (!laQuanTriHienTai()) return alert('Chỉ Quản trị mới được lưu trữ năm học.');
        const nhHT = _thongTinLuuTru.namHocHienTai || ((typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC) ? String(thongSoHocVu.NAM_HOC) : '');
        const goiY = namHocLienTruoc(nhHT);
        const nh = (prompt('Năm học hiện tại: ' + (nhHT || '(chưa rõ)') + '\n\nNhập năm học ĐÃ KẾT THÚC cần lưu trữ (dạng 2025-2026):', goiY) || '').trim();
        if (!nh) return;
        if (!/^\d{4}-\d{4}$/.test(nh)) return alert('Năm học không hợp lệ. Nhập theo dạng 2025-2026.');
        if (nh === nhHT) return alert('Năm học ' + nh + ' đang là năm học hiện tại.\nHãy đổi NAM_HOC trong Cài đặt sang năm học mới trước, rồi mới lưu trữ năm học cũ.');
        const dongY = confirm('LƯU TRỮ NĂM HỌC ' + nh + '\n\n' +
            '1. Hệ thống tạo một tệp Google Sheets lưu trữ riêng cho năm học ' + nh + ' (cùng thư mục với tệp dữ liệu chính).\n' +
            '2. Kiểm tra tệp lưu trữ đủ dữ liệu, rồi mới xoá dữ liệu năm ' + nh + ' khỏi tệp chính (TKB các tuần, sổ đầu bài, điểm danh, giáo án, ký số).\n' +
            '3. Sau đó mọi người xem lại năm ' + nh + ' ở ô "Xem năm học" trên menu trái (chỉ xem).\n\n' +
            'Có thể mất vài phút. Không đóng trang trong lúc chạy.\n\nTiếp tục?');
        if (!dongY) return;
        hienManChoLuuTru(true, 'Đang lưu trữ năm học ' + nh + '…<br><span class="font-normal text-xs text-slate-500">Có thể mất vài phút, vui lòng không đóng trang.</span>');
        try {
            const res = await fetch(URL_API(), { method: 'POST', body: JSON.stringify({ thaoTac: 'luuTruNamHoc', namHoc: nh }) });
            const j = await res.json();
            hienManChoLuuTru(false);
            if (j && j.trangThai === 'thanh_cong') {
                const x = j.daXoa || {};
                const tong = Object.keys(x).reduce((s, k) => s + (x[k] || 0), 0);
                alert('✅ ' + (j.thongBao || 'Đã lưu trữ.') +
                    (tong ? '\n\nĐã chuyển khỏi tệp chính: ' + tong.toLocaleString('vi-VN') + ' dòng' +
                        '\n- TKB các tuần: ' + (x.DATA_TKB || 0).toLocaleString('vi-VN') +
                        '\n- Sổ đầu bài: ' + (x.SoDauBai || 0).toLocaleString('vi-VN') +
                        '\n- Điểm danh: ' + (x.DIEM_DANH_SDB || 0).toLocaleString('vi-VN') +
                        '\n- Giáo án: ' + (x.GIAO_AN || 0).toLocaleString('vi-VN') +
                        '\n- Ký số: ' + (x.KY_SO_SDB || 0).toLocaleString('vi-VN') : '') +
                    (j.urlLuuTru ? '\n\nTệp lưu trữ: ' + j.urlLuuTru : ''));
                await napDanhSachLuuTru();
            } else {
                alert('⚠️ Chưa lưu trữ được:\n' + ((j && j.thongBao) || 'Lỗi không xác định.'));
            }
        } catch (e) {
            hienManChoLuuTru(false);
            alert('⚠️ Mất kết nối khi lưu trữ. Nếu máy chủ đã chạy xong một phần, bấm lưu trữ lại: hệ thống sẽ làm tiếp phần còn dở, không tạo trùng.\n\n' + e);
        }
    }

    function khoiDong() {
        veBangDangXem();
        napDanhSachLuuTru();
        setInterval(() => { capNhatNutQuanTri(); veBangDangXem(); }, 2000);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', khoiDong);
    else khoiDong();
})();
