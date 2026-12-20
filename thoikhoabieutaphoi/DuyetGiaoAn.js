window.duLieuGiaoAnToanCuc = window.duLieuGiaoAnToanCuc || [];
window.daTaiDuLieuGiaoAn = window.daTaiDuLieuGiaoAn || false;
window.dangTaiDuLieuGiaoAn = false;

let _nguCanhTaiLenGA = null; // Lưu tạm { tuan, maGV, tenGV, fileIdCu } khi bấm chọn file
let _dangMoModalCheDoDuyet = false;

window.dinhDangThoiGianGA = function(val) {
    if (!val) return '';
    let s = String(val).trim();
    if (!s) return '';
    if (/^\d{2}\/\d{2}\/\d{4}/.test(s)) return s;
    let d = new Date(s);
    if (!isNaN(d.getTime())) {
        let dd = String(d.getDate()).padStart(2, '0');
        let mm = String(d.getMonth() + 1).padStart(2, '0');
        let yyyy = d.getFullYear();
        let hh = String(d.getHours()).padStart(2, '0');
        let min = String(d.getMinutes()).padStart(2, '0');
        return `${dd}/${mm}/${yyyy} ${hh}:${min}`;
    }
    return s;
};

// 1. Khởi tạo DOM Menu & Khung Duyệt Giáo Án (tự động chèn nếu HTML chưa có)
window.khoiTaoDOMDuyetGiaoAn = function() {
    const nav = document.querySelector('nav');
    const vungChinh = document.getElementById('vungHienThiChinh');

    if (nav && !document.getElementById('menuDuyetGiaoAn')) {
        const menuHtml = `
            <a id="menuDuyetGiaoAn" onclick="moTabDuyetGiaoAn()" style="display: none;" class="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-transparent hover:bg-white/10 transition-all duration-150 cursor-pointer group">
                <svg class="w-5 h-5 flex-none opacity-70 group-hover:opacity-100 transition-opacity text-white" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <path d="M9 15l2 2 4-4"></path>
                </svg>
                <span class="font-bold text-white/80 group-hover:text-white transition-colors text-[14px] whitespace-nowrap">10. Duyệt Giáo án</span>
            </a>`;
        nav.insertAdjacentHTML('beforeend', menuHtml);
    }

    if (vungChinh && !document.getElementById('khungDuyetGiaoAn')) {
        const khungHtml = `
            <div id="khungDuyetGiaoAn" class="hidden p-3 md:p-4 w-full max-w-full min-w-0 h-full flex-col font-sans overflow-hidden">
                <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 mb-3 flex-none">
                    <div>
                        <h2 class="text-xl font-extrabold text-blue-900 uppercase">KIỂM TRA &amp; PHÊ DUYỆT GIÁO ÁN</h2>
                        <p class="text-xs text-slate-500 font-semibold mt-0.5">Duyệt giáo án tập trung theo tuần và tích xác nhận chi tiết từng môn giảng dạy</p>
                    </div>
                    <div class="flex flex-wrap items-center gap-2">
                        <button onclick="taiDanhSachGiaoAnTuMayChu(true)" class="bg-blue-600 hover:bg-blue-700 text-white font-bold px-3.5 py-1.5 text-xs shadow transition duration-200 rounded flex items-center gap-1.5 cursor-pointer">
                            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
                            <span>Làm mới</span>
                        </button>
                    </div>
                </div>

                <!-- Thanh chuyển thẻ (Tab) -->
                <div class="flex flex-wrap items-center gap-2 mb-3 flex-none border-b border-slate-300 pb-2">
                    <button type="button" id="tabBtnDaNopGA" onclick="chuyenTheDuyetGiaoAnGA('DA_NOP')" class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-blue-700 text-white shadow-sm">
                        📋 Danh sách đã nộp &amp; Duyệt
                    </button>
                    <button type="button" id="tabBtnChuaNopGA" onclick="chuyenTheDuyetGiaoAnGA('CHUA_NOP')" class="px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-slate-100 hover:bg-rose-50 text-slate-700 border border-slate-300 inline-flex items-center gap-1.5">
                        <span>⚠️ Danh sách chưa nộp giáo án</span>
                        <span id="demChuaNopGiaoAnBadge" class="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-extrabold leading-none hidden">0</span>
                    </button>
                </div>

                <div id="vungTheDaNopGA" class="flex-1 min-h-0 flex flex-col">
                <!-- Thanh bộ lọc -->
                <div class="bg-white border border-gray-300 shadow-sm p-3 mb-3 rounded flex flex-wrap items-center gap-3 flex-none">
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-slate-700">Tuần:</span>
                        <select id="locTuanDuyetGA" onchange="window._trangDuyetGA=1;ketXuatBangDuyetGiaoAn()" class="border border-blue-300 rounded px-2.5 py-1.5 text-xs font-bold text-blue-900 bg-blue-50 outline-none cursor-pointer">
                            <option value="">Tất cả tuần</option>
                        </select>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-slate-700">Khối:</span>
                        <select id="locKhoiDuyetGA" onchange="window._trangDuyetGA=1;ketXuatBangDuyetGiaoAn()" class="border border-blue-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white outline-none cursor-pointer">
                            <option value="">Tất cả khối</option>
                        </select>
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-slate-700">Lớp:</span>
                        <input type="text" id="locLopDuyetGA" oninput="henGioLocDuyetGA()" placeholder="VD: 6*, *A..." title="Hỗ trợ ký tự đại diện * (VD: 6*, *A, 6A1 hoặc 6*,7A)" class="w-28 md:w-32 border border-blue-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white outline-none focus:border-blue-500">
                    </div>
                    <div class="flex items-center gap-2">
                        <span class="text-xs font-bold text-slate-700">Trạng thái:</span>
                        <select id="locTrangThaiDuyetGA" onchange="window._trangDuyetGA=1;ketXuatBangDuyetGiaoAn()" class="border border-blue-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white outline-none cursor-pointer">
                            <option value="CAN_XU_LY">Cần xử lý (Chờ duyệt &amp; Đã sửa)</option>
                            <option value="">Tất cả trạng thái</option>
                            <option value="DA_SUA">Đã sửa - Chờ duyệt lại</option>
                            <option value="CHO_DUYET">Chờ duyệt</option>
                            <option value="DUYET_MOT_PHAN">Duyệt một phần</option>
                            <option value="CAN_SUA">Có môn cần sửa</option>
                            <option value="DA_DUYET">Đã duyệt đủ</option>
                        </select>
                    </div>
                    <div class="flex-1 min-w-[200px]">
                        <input type="text" id="timKiemDuyetGA" oninput="henGioLocDuyetGA()" placeholder="Tìm tên giáo viên (cách nhau dấu ,) hoặc môn học..." title="Có thể nhập nhiều tên giáo viên hoặc môn học ngăn cách bởi dấu phẩy (,)" class="w-full border border-slate-300 rounded px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500">
                    </div>
                    <div id="thongKeNhanhDuyetGA" class="text-xs font-bold text-slate-600"></div>
                </div>

                <!-- Bảng danh sách giáo án -->
                <div class="flex-1 min-w-0 w-full overflow-auto border border-gray-400 shadow-sm bg-white relative">
                    <table class="bang-excel w-full text-center">
                        <thead class="sticky top-0 z-20 bg-slate-200 text-slate-900 shadow-sm text-xs md:text-sm">
                            <tr>
                                <th class="py-2 px-1.5 w-10">STT</th>
                                <th class="py-2 px-1.5 w-20">ID GV</th>
                                <th class="py-2 px-2 w-36">Tên Giáo viên</th>
                                <th class="py-2 px-1.5 w-16">Tuần</th>
                                <th class="py-2 px-2">Môn phân công &amp; Trạng thái từng môn</th>
                                <th class="py-2 px-2 w-44">Tên giáo án</th>
                                <th class="py-2 px-1.5 w-28">Trạng thái chung</th>
                                <th class="py-2 px-1.5 w-28">Thao tác</th>
                            </tr>
                        </thead>
                        <tbody id="vungDuLieuDuyetGiaoAn">
                            <tr><td colspan="8" class="text-center py-10 text-slate-500 font-bold">Đang chuẩn bị dữ liệu giáo án...</td></tr>
                        </tbody>
                    </table>
                </div>
                </div>

                <!-- Thẻ Danh sách chưa nộp giáo án -->
                <div id="vungTheChuaNopGA" class="hidden flex-1 min-h-0 flex-col">
                    <div class="bg-white border border-rose-200 shadow-sm p-3 mb-3 rounded flex flex-wrap items-center gap-3 flex-none">
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-bold text-slate-700">Tuần kiểm tra:</span>
                            <select id="locTuanChuaNopGA" onchange="window._trangChuaNopGA=1;ketXuatBangChuaNopGiaoAn()" class="border border-rose-300 rounded px-2.5 py-1.5 text-xs font-bold text-rose-900 bg-rose-50 outline-none cursor-pointer"></select>
                        </div>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-bold text-slate-700">Khối:</span>
                            <select id="locKhoiChuaNopGA" onchange="window._trangChuaNopGA=1;ketXuatBangChuaNopGiaoAn()" class="border border-slate-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white outline-none cursor-pointer">
                                <option value="">Tất cả khối</option>
                            </select>
                        </div>
                        <div class="flex items-center gap-2">
                            <span class="text-xs font-bold text-slate-700">Lớp:</span>
                            <input type="text" id="locLopChuaNopGA" oninput="henGioLocChuaNopGA()" placeholder="VD: 6*, *A..." title="Hỗ trợ ký tự đại diện * (VD: 6*, *A, 6A1 hoặc 6*,7A)" class="w-28 md:w-32 border border-slate-300 rounded px-2.5 py-1.5 text-xs font-bold text-slate-800 bg-white outline-none focus:border-rose-500">
                        </div>
                        <div class="flex-1 min-w-[200px]">
                            <input type="text" id="timKiemChuaNopGA" oninput="henGioLocChuaNopGA()" placeholder="Tìm tên giáo viên (cách nhau dấu ,) hoặc môn học..." class="w-full border border-slate-300 rounded px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-rose-500">
                        </div>
                        <div id="thongKeNhanhChuaNopGA" class="text-xs font-bold text-rose-700"></div>
                        <button type="button" id="btnCopyNhacZaloGA" onclick="saoChepDanhSachChuaNopZaloGA()" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded shadow cursor-pointer inline-flex items-center gap-1.5 transition whitespace-nowrap" title="Sao chép danh sách chưa nộp để dán vào nhóm Zalo">📋 Sao chép nhắc Zalo</button>
                    </div>

                    <div class="flex-1 min-w-0 w-full overflow-auto border border-gray-400 shadow-sm bg-white relative">
                        <table class="bang-excel w-full text-center">
                            <thead class="sticky top-0 z-20 bg-rose-50 text-rose-950 shadow-sm text-xs md:text-sm">
                                <tr>
                                    <th class="py-2 px-1.5 w-10">STT</th>
                                    <th class="py-2 px-1.5 w-24">ID GV</th>
                                    <th class="py-2 px-2 w-44">Tên Giáo viên</th>
                                    <th class="py-2 px-1.5 w-16">Tuần</th>
                                    <th class="py-2 px-2">Môn &amp; Lớp được phân công (TKB)</th>
                                    <th class="py-2 px-1.5 w-20">Số tiết</th>
                                    <th class="py-2 px-1.5 w-28">Trạng thái</th>
                                </tr>
                            </thead>
                            <tbody id="vungDuLieuChuaNopGiaoAn">
                                <tr><td colspan="7" class="text-center py-10 text-slate-500 font-bold">Đang tổng hợp danh sách giáo viên chưa nộp...</td></tr>
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>`;
        vungChinh.insertAdjacentHTML('beforeend', khungHtml);
    }

    if (!document.getElementById('inputFileGiaoAn1Cham')) {
        const inp = document.createElement('input');
        inp.type = 'file';
        inp.id = 'inputFileGiaoAn1Cham';
        inp.accept = '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx';
        inp.className = 'hidden';
        inp.addEventListener('change', xuLyChonFileGiaoAn1Cham);
        document.body.appendChild(inp);
    }
};

// 2. Các hàm kiểm tra quyền & định danh dùng chung
window.layThongTinNguoiDangNhapGA = function() {
    let theChot = document.getElementById('theChotQuyenSDB');
    let maGV = (typeof maGvDangNhapHeThong !== 'undefined' && maGvDangNhapHeThong) ? maGvDangNhapHeThong : (theChot ? (theChot.getAttribute('data-madinhdanh') || '') : '');
    let tenGV = (theChot && theChot.getAttribute('data-tendinhdanh')) ? theChot.getAttribute('data-tendinhdanh') : '';
    if (!tenGV && maGV && typeof window.layHoTenDayDuGiaoVienSDB === 'function') {
        tenGV = window.layHoTenDayDuGiaoVienSDB(maGV);
    }
    let email = (typeof window.dinhDanhGiaoVienToanCuc !== 'undefined' && window.dinhDanhGiaoVienToanCuc)
        ? String(window.dinhDanhGiaoVienToanCuc).trim()
        : ((typeof window.emailGiaoVienToanCuc !== 'undefined' && window.emailGiaoVienToanCuc) ? String(window.emailGiaoVienToanCuc).trim() : '');
    if (!maGV && email && typeof tuDienEmailSangGiaoVienSDB !== 'undefined' && tuDienEmailSangGiaoVienSDB) {
        let hit = tuDienEmailSangGiaoVienSDB[email.toLowerCase()];
        if (hit && hit.maGV) {
            maGV = hit.maGV;
            if (!tenGV && hit.tenGV) tenGV = hit.tenGV;
        }
    }
    return { maGV: String(maGV || '').trim(), tenGV: String(tenGV || maGV || '').trim(), email: email };
};

window.coQuyenDuyetGiaoAn = function() {
    let coAdmin = (typeof quyenSuaChua !== 'undefined' && quyenSuaChua) || (typeof window.quyenSuaChua !== 'undefined' && window.quyenSuaChua) || (typeof coToanQuyenSDB !== 'undefined' && coToanQuyenSDB);
    if (coAdmin) return true;
    let qCK = (typeof window.layQuyenCongKhaiHienTai === 'function') ? window.layQuyenCongKhaiHienTai() : { menu: [], nut: [] };
    let menuCap = (typeof quyenChiTiet !== 'undefined' && quyenChiTiet && Array.isArray(quyenChiTiet.menu)) ? quyenChiTiet.menu : [];
    let menuCK = Array.isArray(qCK.menu) ? qCK.menu : [];
    return menuCap.includes('menuDuyetGiaoAn') || menuCK.includes('menuDuyetGiaoAn');
};

window.layNamHocHienTaiGA = function() {
    if (typeof namHocHeThongSDB !== 'undefined' && namHocHeThongSDB) return String(namHocHeThongSDB).trim();
    if (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.NAM_HOC) return String(thongSoHocVu.NAM_HOC).trim();
    return '';
};

// 3. Trích xuất danh sách môn dạy theo phân công TKB của 1 giáo viên trong 1 tuần
window.khopDinhDanhGvChinhXacGA = function(gvChuoi, maHoacTenMucTieu) {
    const chuan = (s) => {
        let str = String(s || '').trim();
        if (!str) return '';
        return (typeof window.chuanHoaDinhDanhGiaoVien === 'function')
            ? window.chuanHoaDinhDanhGiaoVien(str).replace(/\s+/g, ' ')
            : str.normalize('NFC').toLowerCase().replace(/\s+/g, ' ');
    };
    let maNorm = chuan(maHoacTenMucTieu);
    if (!maNorm || !gvChuoi) return false;

    let tapGv = String(gvChuoi).split(/[,;&]/).map(g => chuan(g)).filter(Boolean);
    if (tapGv.includes(maNorm)) return true;

    // Chỉ đối chiếu sang Họ tên đầy đủ khi chuỗi đầu vào là họ tên (không phải mã ID khác)
    if (typeof window.layHoTenDayDuGiaoVienSDB === 'function') {
        let tenMucTieu = chuan(window.layHoTenDayDuGiaoVienSDB(maHoacTenMucTieu));
        if (tenMucTieu && tenMucTieu !== maNorm && tapGv.includes(tenMucTieu)) return true;
        return tapGv.some(g => {
            let tenG = chuan(window.layHoTenDayDuGiaoVienSDB(g));
            // Nếu g đã có mã riêng (tenG !== g), không được phép khớp nhầm sang maNorm khác mã nếu cả hai đều là mã ID
            return tenG && tenG === maNorm;
        });
    }
    return false;
};

window._cachePhanCongTuanGvGA = window._cachePhanCongTuanGvGA || { sig: '', map: {} };
window.layDanhSachMonPhanCongCuaGvTheoTuan = function(maGV, tuanSo) {
    let tTarget = parseInt(String(tuanSo || '').replace(/\D/g, ''), 10) || 0;
    let maNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(maGV) : String(maGV || '').trim().toLowerCase();
    if (!maNorm || !tTarget) return [];

    let sigHienTai = `${typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap) ? duLieuTKBGopDaMap.length : 0}_${typeof mapTkbToanTapToanCuc !== 'undefined' && mapTkbToanTapToanCuc ? Object.keys(mapTkbToanTapToanCuc).length : 0}_${typeof tuanDangXem !== 'undefined' ? tuanDangXem : ''}_${(window.duLieuGiaoAnToanCuc || []).length}`;
    if (window._cachePhanCongTuanGvGA.sig !== sigHienTai) {
        window._cachePhanCongTuanGvGA = { sig: sigHienTai, map: {} };
    }
    let cacheKeyPC = `${tTarget}_${maNorm}`;
    if (window._cachePhanCongTuanGvGA.map[cacheKeyPC]) {
        return window._cachePhanCongTuanGvGA.map[cacheKeyPC];
    }

    let tuanHT = (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TUAN_HIEN_TAI)
        ? (parseInt(String(thongSoHocVu.TUAN_HIEN_TAI).replace(/\D/g, ''), 10) || 0)
        : 0;
    let tuanUI = (typeof tuanDangXem !== 'undefined' && tuanDangXem)
        ? (parseInt(String(tuanDangXem).replace(/\D/g, ''), 10) || 0)
        : 0;

    // Chọn đúng 1 nguồn TKB chuẩn cho tuần tTarget (tránh lấy SĐB cũ hoặc TKB_CoDinh)
    let nguon = [];
    let oMonTrenUI = (tuanUI === tTarget) ? document.querySelectorAll('#vungHienThiDuLieu input[id^="mon_"]') : [];
    if (oMonTrenUI && oMonTrenUI.length > 0) {
        let setLopUI = new Set();
        oMonTrenUI.forEach(oMon => {
            let parts = oMon.id.split('_');
            if (parts.length < 5) return;
            let thu = parts[1], buoi = parts[2], tiet = parts[3], lop = parts.slice(4).join('_');
            setLopUI.add(lop.toUpperCase());
            let oGv = document.getElementById(`gv_${thu}_${buoi}_${tiet}_${lop}`);
            let mon = String(oMon.value || '').trim();
            let gv = oGv ? String(oGv.value || '').trim() : '';
            if (mon && mon !== '--' && mon !== '---' && gv && gv !== '--' && gv !== '---') {
                nguon.push({ 'Tuần': tTarget, 'Mã Lớp': lop, 'Môn Học': mon, 'Mã GV': gv });
            }
        });
        if (typeof duLieuTkbHienTai !== 'undefined' && Array.isArray(duLieuTkbHienTai)) {
            duLieuTkbHienTai.forEach(d => {
                if (!d) return;
                let lop = String(d.maLop || d['Mã Lớp'] || '').trim().toUpperCase();
                if (lop && !setLopUI.has(lop)) nguon.push(d);
            });
        }
    } else if (tuanHT > 0 && tTarget === tuanHT && typeof thongSoHocVu !== 'undefined' && Array.isArray(thongSoHocVu.TKB_TUAN) && thongSoHocVu.TKB_TUAN.length > 0) {
        nguon = thongSoHocVu.TKB_TUAN;
    } else if (typeof mapTkbToanTapToanCuc !== 'undefined' && mapTkbToanTapToanCuc && Object.keys(mapTkbToanTapToanCuc).length > 0) {
        nguon = Object.values(mapTkbToanTapToanCuc);
    } else if (typeof window.mapTkbToanTap !== 'undefined' && window.mapTkbToanTap && Object.keys(window.mapTkbToanTap).length > 0) {
        nguon = Object.values(window.mapTkbToanTap);
    } else if (typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap) && duLieuTKBGopDaMap.length > 0) {
        nguon = duLieuTKBGopDaMap;
    }

    let mapMonLop = {};
    nguon.forEach(d => {
        if (!d) return;
        let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần'] || d.tuan || tTarget).replace(/\D/g, ''), 10) || 0);
        if (t !== tTarget) return;
        let mon = String(d['Môn Học'] || d.monHoc || d.mon || '').trim();
        let lop = String(d['Mã Lớp'] || d.maLop || '').trim().toUpperCase();
        let gvStr = String(d['Mã GV'] || d.maGv || '').trim();
        if (!mon || mon === '--' || mon === '---' || !gvStr || gvStr === '--' || gvStr === '---') return;

        if (window.khopDinhDanhGvChinhXacGA(gvStr, maGV)) {
            if (!mapMonLop[mon]) mapMonLop[mon] = new Set();
            if (lop) mapMonLop[mon].add(lop);
        }
    });

    // Dự phòng cuối: lấy từ chiTietMon đã lưu trong bản ghi Giáo án nếu chưa có dữ liệu TKB tuần đó trên RAM
    if (Object.keys(mapMonLop).length === 0 && Array.isArray(window.duLieuGiaoAnToanCuc)) {
        let ga = window.duLieuGiaoAnToanCuc.find(item => {
            let tGa = parseInt(String(item.tuan || '').replace(/\D/g, ''), 10) || 0;
            if (tGa !== tTarget) return false;
            return window.khopDinhDanhGvChinhXacGA(item.maGV, maGV);
        });
        if (ga && ga.chiTietMon) {
            Object.keys(ga.chiTietMon).forEach(m => {
                if (String(m).startsWith('_')) return;
                if (m && m.trim()) mapMonLop[m.trim()] = new Set();
            });
        }
    }

    let kqPC = Object.keys(mapMonLop).sort((a, b) => a.localeCompare(b, 'vi')).map(mon => ({
        mon: mon,
        lopList: Array.from(mapMonLop[mon]).sort()
    }));
    window._cachePhanCongTuanGvGA.map[cacheKeyPC] = kqPC;
    return kqPC;
};

window.layChuoiLopDayCuaGvTheoTuanGA = function(maGV, tuanSo) {
    let dsMon = window.layDanhSachMonPhanCongCuaGvTheoTuan(maGV, tuanSo);
    let tapLop = new Set();
    dsMon.forEach(item => {
        (item.lopList || []).forEach(l => {
            let lopStr = String(l || "").trim();
            if (lopStr) tapLop.add(lopStr);
        });
    });
    let arrLop = Array.from(tapLop).sort((a, b) => a.localeCompare(b, "vi", { numeric: true }));
    if (arrLop.length === 0) return "";
    if (arrLop.length <= 3) return arrLop.join("-");
    return arrLop.slice(0, 3).join("-") + "...";
};

// 4. Tìm giáo án của 1 giáo viên trong 1 tuần
window.timGiaoAnTheoGvVaTuan = function(maGV, tuanSo) {
    let infoAuthGA = window.layThongTinNguoiDangNhapGA ? window.layThongTinNguoiDangNhapGA() : null;
    if (!infoAuthGA || (!infoAuthGA.maGV && !infoAuthGA.email)) return null;
    let tTarget = parseInt(String(tuanSo || '').replace(/\D/g, ''), 10) || 0;
    let maNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(maGV) : String(maGV || '').trim().toLowerCase();
    if (!maNorm || !tTarget || !Array.isArray(window.duLieuGiaoAnToanCuc)) return null;

    return window.duLieuGiaoAnToanCuc.find(ga => {
        let tGa = parseInt(String(ga.tuan || '').replace(/\D/g, ''), 10) || 0;
        if (tGa !== tTarget) return false;
        let gaMaNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(ga.maGV) : String(ga.maGV || '').trim().toLowerCase();
        let gaTenNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(ga.tenGV) : String(ga.tenGV || '').trim().toLowerCase();
        return window.khopDinhDanhGvChinhXacGA(ga.maGV, maGV) || (gaTenNorm !== '' && window.khopDinhDanhGvChinhXacGA(ga.tenGV, maGV));
    }) || null;
};

// Lấy trạng thái của 1 môn cụ thể từ bản ghi giáo án
window.layTrangThaiMonTrongGiaoAn = function(giaoAn, tenMon) {
    if (!giaoAn) return { trangThai: 'CHUA_NOP', nhanXet: '' };
    let chiTiet = giaoAn.chiTietMon || {};
    let monNorm = String(tenMon || '').trim().toLowerCase().normalize('NFC');
    for (let k in chiTiet) {
        if (String(k).trim().toLowerCase().normalize('NFC') === monNorm) {
            return {
                trangThai: chiTiet[k].trangThai || 'CHO_DUYET',
                nhanXet: chiTiet[k].nhanXet || ''
            };
        }
    }
    return {
        trangThai: (giaoAn.trangThaiChung === 'DA_DUYET' || giaoAn.trangThaiChung === 'CAN_SUA' || giaoAn.trangThaiChung === 'DA_SUA')
            ? giaoAn.trangThaiChung : 'CHO_DUYET',
        nhanXet: giaoAn.nhanXetChung || ''
    };
};

// Trả về chuỗi "Môn (Lớp)" cho các môn có trạng thái CAN_SUA
window.layChuoiMonCanSuaGA = function(ga, maGV, tuanSo) {
    if (!ga || !ga.chiTietMon) return "";
    let dsPC = window.layDanhSachMonPhanCongCuaGvTheoTuan(maGV || ga.maGV, tuanSo || ga.tuan);
    let mapLop = {};
    dsPC.forEach(item => {
        mapLop[String(item.mon || "").trim().toLowerCase().normalize("NFC")] = item.lopList || [];
    });
    let ketQua = [];
    for (let mon in ga.chiTietMon) {
        if (String(mon).startsWith('_')) continue;
        let ct = ga.chiTietMon[mon];
        if (ct && ct.trangThai === "CAN_SUA") {
            let key = String(mon).trim().toLowerCase().normalize("NFC");
            let lops = mapLop[key] || [];
            ketQua.push(lops.length > 0 ? `${mon} (${lops.join(", ")})` : mon);
        }
    }
    return ketQua.join(", ");
};

// Helper render thông tin hiển thị của từng mã trạng thái
window.layThongTinHienThiTrangThaiGA = function(maTrangThai) {
    switch (maTrangThai) {
        case 'DA_DUYET':
            return { nhan: 'Đã duyệt', mauCham: 'bg-emerald-500', mauBadge: 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100', nhapNhay: false };
        case 'CAN_SUA':
            return { nhan: 'Cần sửa', mauCham: 'bg-rose-600', mauBadge: 'bg-rose-50 text-rose-800 border-rose-300 hover:bg-rose-100', nhapNhay: true };
        case 'DA_SUA':
            return { nhan: 'Đã sửa', mauCham: 'bg-blue-600', mauBadge: 'bg-blue-50 text-blue-800 border-blue-400 hover:bg-blue-100', nhapNhay: true };
        case 'DUYET_MOT_PHAN':
            return { nhan: 'Duyệt 1 phần', mauCham: 'bg-teal-500', mauBadge: 'bg-teal-50 text-teal-800 border-teal-300 hover:bg-teal-100', nhapNhay: false };
        default:
            return { nhan: 'Chờ duyệt', mauCham: 'bg-amber-400', mauBadge: 'bg-amber-50 text-amber-800 border-amber-300 hover:bg-amber-100', nhapNhay: false };
    }
};

// Tạo HTML nút 1 chạm cho ô MÔN trong SoDauBai.js
window.taoHtmlNutGiaoAnChoO = function(tuanSo, monHoc, maGvTiet, coQuyenTai) {
    if (!monHoc || String(monHoc).trim() === '') return '';
    let gvStr = String(maGvTiet || '').trim();
    if (!gvStr) return '';
    let gvDau = gvStr.split(/[,;&]/)[0].trim();
    let ga = window.timGiaoAnTheoGvVaTuan(gvDau, tuanSo);

    if (ga) {
        let infoMon = window.layTrangThaiMonTrongGiaoAn(ga, monHoc);
        let ui = window.layThongTinHienThiTrangThaiGA(infoMon.trangThai);
        let tooltip = `${ga.tenFile} — ${ui.nhan}` + (infoMon.nhanXet ? `\nGóp ý: ${infoMon.nhanXet}` : '');
        let gaIdSafe = String(ga.id || '').replace(/'/g, "\\'");
        let monSafe = String(monHoc || '').replace(/'/g, "\\'");
        return `<button type="button" onmouseenter="taiTruocNoiDungGiaoAnGA('${String(ga.fileId || '').replace(/'/g, "\\'")}')" onclick="event.stopPropagation(); moGiaoAnTuOSoDauBaiBtn(this, '${gaIdSafe}', '${monSafe}')" title="${tooltip.replace(/"/g, '&quot;')}" class="nut-giao-an-sdb hide-on-print mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[11px] font-bold transition cursor-pointer ${ui.mauBadge} ${ui.nhapNhay ? 'animate-pulse' : ''}">
            <span class="w-2 h-2 rounded-full ${ui.mauCham} flex-none"></span>
            <span>${ui.nhan}</span>
        </button>`;
    } else if (coQuyenTai) {
        let tNum = parseInt(String(tuanSo || '').replace(/\D/g, ''), 10) || 0;
        let gvSafe = gvDau.replace(/'/g, "\\'");
        return `<button type="button" onclick="event.stopPropagation(); kichHoatTaiGiaoAn1Cham(${tNum}, '${gvSafe}', '')" title="Bấm chọn file để tải giáo án Tuần ${tNum} (chỉ tải 1 lần cho tất cả môn)" class="nut-giao-an-sdb hide-on-print mt-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-dashed border-blue-400 bg-blue-50/70 hover:bg-blue-100 text-blue-700 text-[11px] font-bold transition cursor-pointer">
            <span>+ Tải GA</span>
        </button>`;
    }
    return '';
};

// 5. Tải danh sách giáo án từ Backend (hỗ trợ tải cửa sổ tuần gần đây & tải bù tuần cũ theo nhu cầu)
window._dsTuanCoGiaoAnGA = window._dsTuanCoGiaoAnGA || [];
window._dsTuanGiaoAnDaNapGA = window._dsTuanGiaoAnDaNapGA || new Set();
window._daLocGiaoAnGanDay = !!window._daLocGiaoAnGanDay;
window.taiDanhSachGiaoAnTuMayChu = async function(buocTaiMoi = false, tuanLoc = '', chiLayGanDay = false) {
    let infoAuthTaiGA = window.layThongTinNguoiDangNhapGA ? window.layThongTinNguoiDangNhapGA() : null;
    if (!infoAuthTaiGA || (!infoAuthTaiGA.maGV && !infoAuthTaiGA.email)) {
        window.duLieuGiaoAnToanCuc = [];
        window.daTaiDuLieuGiaoAn = false;
        return [];
    }
    let tuanLocStr = (tuanLoc !== undefined && tuanLoc !== null) ? String(tuanLoc).trim() : '';
    let tuanLocSo = tuanLocStr ? (parseInt(tuanLocStr.replace(/\D/g, ''), 10) || 0) : 0;

    if (window.dangTaiDuLieuGiaoAn && window._promiseTaiGiaoAnGA) return window._promiseTaiGiaoAnGA;
    const quaHanTTL_GA = (Date.now() - (window._lanTaiCuoiGA || 0)) > 4 * 60 * 1000;
    if (!buocTaiMoi && window.daTaiDuLieuGiaoAn && !quaHanTTL_GA && (window.duLieuGiaoAnToanCuc && window.duLieuGiaoAnToanCuc.length > 0)) {
        if (!window._daLocGiaoAnGanDay) return window.duLieuGiaoAnToanCuc;
        if (tuanLocSo > 0 && window._dsTuanGiaoAnDaNapGA.has(tuanLocSo)) return window.duLieuGiaoAnToanCuc;
        if (chiLayGanDay && tuanLocSo === 0) return window.duLieuGiaoAnToanCuc;
    }
    if (typeof CAU_HINH_FRONTEND === 'undefined' || !CAU_HINH_FRONTEND.URL_API_MAY_CHU) return [];

    if (buocTaiMoi) {
        window.boNhoNoiDungGiaoAn = {};
        window._dsTuanGiaoAnDaNapGA = new Set();
        if (typeof window.xoaCacheNoiDungGA_IDB === 'function') window.xoaCacheNoiDungGA_IDB(null);
    }
    window.dangTaiDuLieuGiaoAn = true;
    window._promiseTaiGiaoAnGA = (async () => {
    try {
        let namHoc = window.layNamHocHienTaiGA();
        let url = `${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDanhSachGiaoAn&namHoc=${encodeURIComponent(namHoc)}`;
        if (tuanLocSo > 0) {
            url += `&tuan=${encodeURIComponent(String(tuanLocSo))}`;
        } else if (chiLayGanDay && !buocTaiMoi) {
            url += `&chiLayGanDay=true`;
        }
        const phanHoi = await fetchVoiCoCheThuLai(url, {}, 2, 25000);
        const kq = await phanHoi.json();
        if (kq && kq.trangThai === 'thanh_cong' && Array.isArray(kq.danhSach)) {
            if (Array.isArray(kq.dsTuanCoGiaoAn)) {
                window._dsTuanCoGiaoAnGA = kq.dsTuanCoGiaoAn;
            }
            if (tuanLocSo > 0) {
                let giuLai = (window.duLieuGiaoAnToanCuc || []).filter(g => (parseInt(g.tuan, 10) || 0) !== tuanLocSo);
                window.duLieuGiaoAnToanCuc = giuLai.concat(kq.danhSach);
                window._dsTuanGiaoAnDaNapGA.add(tuanLocSo);
            } else {
                window.duLieuGiaoAnToanCuc = kq.danhSach;
                window._daLocGiaoAnGanDay = !!kq.daLocGanDay;
                window._dsTuanGiaoAnDaNapGA = new Set();
                kq.danhSach.forEach(g => {
                    let t = parseInt(g.tuan, 10) || 0;
                    if (t > 0) window._dsTuanGiaoAnDaNapGA.add(t);
                });
                if (!kq.daLocGanDay && Array.isArray(window._dsTuanCoGiaoAnGA)) {
                    window._dsTuanCoGiaoAnGA.forEach(t => window._dsTuanGiaoAnDaNapGA.add(t));
                }
            }
            window.daTaiDuLieuGiaoAn = true;
            window._lanTaiCuoiGA = Date.now();
        }
    } catch (e) {
        console.warn("Không thể tải danh sách giáo án:", e);
    } finally {
        window.dangTaiDuLieuGiaoAn = false;
        let khungDuyet = document.getElementById('khungDuyetGiaoAn');
        if (khungDuyet && !khungDuyet.classList.contains('hidden')) {
            window.napBoLocTuanDuyetGA();
            window.napBoLocKhoiDuyetGA();
            window.ketXuatBangDuyetGiaoAn();
            window.ketXuatBangChuaNopGiaoAn();
        }
        window._promiseTaiGiaoAnGA = null;
        let khungSDB = document.getElementById('khungSoDauBai');
        if (khungSDB && !khungSDB.classList.contains('hidden')) {
            let dangGoTrongSDB = !!(document.activeElement && khungSDB.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/i.test(document.activeElement.tagName));
            if (!dangGoTrongSDB && typeof thucThiKetXuatSoDauBaiLenLuoi === 'function') {
                // Danh sách giáo án tải xong ngầm: chỉ thay phần lưới thật sự đổi, không vẽ lại cả lưới (chống chớp)
                if (typeof window.veLaiGiuViTriCuonSDB === 'function') window.veLaiGiuViTriCuonSDB(() => thucThiKetXuatSoDauBaiLenLuoi());
                else thucThiKetXuatSoDauBaiLenLuoi();
            }
        }
        if (typeof window.kiemTraVaHienCanhBaoGiaoAnCaNhanGA === 'function') {
            window.kiemTraVaHienCanhBaoGiaoAnCaNhanGA();
        }
    }
    return window.duLieuGiaoAnToanCuc;
    })();
    return window._promiseTaiGiaoAnGA;
};

// 6. Tải lên / Thay file giáo án 1 CHẠM
window.kichHoatTaiGiaoAn1Cham = async function(tuanSo, maGV, fileIdCu = '') {
    let infoUser = window.layThongTinNguoiDangNhapGA();
    if (!infoUser.email && !infoUser.maGV) {
        return alert("⚠️ Vui lòng đăng nhập tài khoản trước khi tải giáo án lên!");
    }
    let maDung = maGV || infoUser.maGV;
    let tenDayDu = (typeof window.layHoTenDayDuGiaoVienSDB === 'function') ? window.layHoTenDayDuGiaoVienSDB(maDung) : (infoUser.tenGV || maDung);
    if (!tenDayDu || tenDayDu.includes('@')) tenDayDu = infoUser.tenGV || maDung;

    _nguCanhTaiLenGA = {
        tuan: parseInt(String(tuanSo).replace(/\D/g, ''), 10) || 1,
        maGV: maDung,
        tenGV: tenDayDu,
        fileIdCu: fileIdCu || ''
    };

    if (!_nguCanhTaiLenGA.fileIdCu) {
        if (!window.daTaiDuLieuGiaoAn && typeof window.taiDanhSachGiaoAnTuMayChu === 'function') {
            await window.taiDanhSachGiaoAnTuMayChu(false, '', false);
        }
        const timDsCu = () => {
            let maNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(maDung) : String(maDung).toLowerCase();
            let ds = [];
            let tapFileId = new Set();
            [...(window.duLieuGiaoAnToanCuc || [])]
                .sort((a, b) => (parseInt(b.tuan, 10) || 0) - (parseInt(a.tuan, 10) || 0))
                .forEach(g => {
                    let gaNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(g.maGV) : String(g.maGV || '').toLowerCase();
                    if (gaNorm === maNorm && g.fileId && !tapFileId.has(g.fileId)) {
                        tapFileId.add(g.fileId);
                        ds.push(g);
                    }
                });
            return ds;
        };
        let dsCu = timDsCu();
        // Nếu 3 tuần gần nhất chưa thấy giáo án cũ của GV này và mới tải cửa sổ gần đây -> tải bù toàn bộ danh sách để lấy giáo án tuần cũ dùng tiếp
        if (dsCu.length === 0 && window._daLocGiaoAnGanDay && typeof window.taiDanhSachGiaoAnTuMayChu === 'function') {
            await window.taiDanhSachGiaoAnTuMayChu(false, '', false);
            dsCu = timDsCu();
        }
        if (dsCu.length > 0) {
            window.moModalChonNguonGiaoAnGA(_nguCanhTaiLenGA, dsCu);
            return;
        }
    }

    window.moHopChonFileGiaoAnTuMayGA();
};

window.moHopChonFileGiaoAnTuMayGA = function() {
    let inp = document.getElementById('inputFileGiaoAn1Cham');
    if (!inp) {
        window.khoiTaoDOMDuyetGiaoAn();
        inp = document.getElementById('inputFileGiaoAn1Cham');
    }
    if (inp) {
        inp.value = '';
        inp.click();
    }
};

window.moModalChonNguonGiaoAnGA = function(ctx, dsGiaoAnCu) {
    let cu = document.getElementById('modalChonNguonGiaoAnGA');
    if (cu) cu.remove();

    let listHtml = dsGiaoAnCu.map(g => `
        <div class="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 transition">
            <div class="min-w-0">
                <div class="text-xs font-extrabold text-blue-900 truncate" title="${String(g.tenFile || '').replace(/"/g, '&quot;')}">${g.tenFile}</div>
                <div class="text-[11px] text-slate-500 font-semibold">Đã tải ở Tuần ${g.tuan}</div>
            </div>
            <button type="button" onclick="dungLaiGiaoAnChoTuanGA('${String(g.fileId).replace(/'/g, "\\'")}', '${String(g.tenFile || '').replace(/'/g, "\\'")}', [${ctx.tuan}], '${String(ctx.maGV).replace(/'/g, "\\'")}', '${String(ctx.tenGV).replace(/'/g, "\\'")}')" class="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded shadow cursor-pointer flex-none">Dùng lại</button>
        </div>
    `).join('');

    let modal = document.createElement('div');
    modal.id = 'modalChonNguonGiaoAnGA';
    modal.className = 'fixed inset-0 z-[10040] bg-black/50 flex items-center justify-center p-3 font-sans';
    modal.onclick = () => modal.remove();
    modal.innerHTML = `
        <div class="bg-white w-full max-w-md rounded-xl shadow-2xl border border-slate-300 overflow-hidden" onclick="event.stopPropagation()">
            <div class="bg-blue-900 text-white px-4 py-2.5 flex items-center justify-between">
                <span class="font-extrabold text-sm">Tải giáo án Tuần ${ctx.tuan}</span>
                <button type="button" onclick="document.getElementById('modalChonNguonGiaoAnGA')?.remove()" class="text-white/80 hover:text-white text-xl font-bold leading-none cursor-pointer">&times;</button>
            </div>
            <div class="p-4 space-y-3">
                <button type="button" onclick="document.getElementById('modalChonNguonGiaoAnGA')?.remove(); moHopChonFileGiaoAnTuMayGA()" class="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-lg shadow cursor-pointer flex items-center justify-center gap-2">
                    <span>📤 Tải file mới từ máy tính</span>
                </button>
                <div class="border-t border-slate-200 pt-3">
                    <div class="text-xs font-extrabold text-slate-700 uppercase mb-2">Hoặc dùng lại giáo án đã tải (không tạo file rác):</div>
                    <div class="max-h-60 overflow-y-auto space-y-2">${listHtml}</div>
                </div>
            </div>
        </div>`;
    document.body.appendChild(modal);
};

async function xuLyChonFileGiaoAn1Cham(event) {
    const file = event.target.files && event.target.files[0];
    if (!file || !_nguCanhTaiLenGA) return;

    const maxBytes = 10 * 1024 * 1024;
    if (file.size > maxBytes) {
        alert(`⚠️ Tệp "${file.name}" có dung lượng ${(file.size / 1024 / 1024).toFixed(1)} MB vượt quá giới hạn 10 MB.\nVui lòng xuất sang PDF hoặc nén nhẹ lại trước khi tải lên.`);
        event.target.value = '';
        return;
    }

    const ctx = { ..._nguCanhTaiLenGA };
    _nguCanhTaiLenGA = null;

    let ext = '';
    let idxDot = file.name.lastIndexOf('.');
    if (idxDot !== -1) ext = file.name.substring(idxDot).toLowerCase();
    let chuoiLop = window.layChuoiLopDayCuaGvTheoTuanGA(ctx.maGV, ctx.tuan);
    let tenFileChuan = chuoiLop
        ? `${ctx.tenGV}_${chuoiLop}_Tuần ${ctx.tuan}${ext}`
        : `${ctx.tenGV}_Tuần ${ctx.tuan}${ext}`;

    let thongBaoTai = document.getElementById('thongBaoTaiGiaoAnDangChay');
    if (!thongBaoTai) {
        thongBaoTai = document.createElement('div');
        thongBaoTai.id = 'thongBaoTaiGiaoAnDangChay';
        thongBaoTai.className = 'fixed bottom-5 left-1/2 -translate-x-1/2 bg-blue-900 text-white px-5 py-3 rounded-xl shadow-2xl z-[10050] flex items-center gap-3 font-bold text-sm';
        document.body.appendChild(thongBaoTai);
    }
    thongBaoTai.innerHTML = `<div class="dong-ho-quay dhq-nho text-white"></div><span>Đang tải "${tenFileChuan}" lên hệ thống...</span>`;
    thongBaoTai.classList.remove('hidden');

    try {
        const base64Data = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                let res = String(reader.result || '');
                let commaIdx = res.indexOf(',');
                resolve(commaIdx !== -1 ? res.substring(commaIdx + 1) : res);
            };
            reader.onerror = () => reject(new Error('Không thể đọc tệp từ máy.'));
            reader.readAsDataURL(file);
        });

        let namHoc = window.layNamHocHienTaiGA();
        let dsMon = window.layDanhSachMonPhanCongCuaGvTheoTuan(ctx.maGV, ctx.tuan).map(x => x.mon);
        let laSua = !!ctx.fileIdCu;

        const payload = {
            thaoTac: laSua ? 'suaGiaoAn' : 'taiLenGiaoAn',
            namHoc: namHoc,
            tuan: ctx.tuan,
            maGV: ctx.maGV,
            tenGV: ctx.tenGV,
            tenFile: tenFileChuan,
            mimeType: (function() {
                if (file.type && file.type !== 'application/octet-stream') return file.type;
                if (ext === '.doc') return 'application/msword';
                if (ext === '.docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
                if (ext === '.pdf') return 'application/pdf';
                if (ext === '.xls') return 'application/vnd.ms-excel';
                if (ext === '.xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
                if (ext === '.ppt') return 'application/vnd.ms-powerpoint';
                if (ext === '.pptx') return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
                return 'application/octet-stream';
            })(),
            duLieuBase64: base64Data,
            fileIdCu: ctx.fileIdCu,
            dsMonPhanCong: dsMon,
            emailTruyCap: window.layThongTinNguoiDangNhapGA().email || ctx.maGV
        };

        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify(payload)
        }, 2, 60000);
        const kq = await phanHoi.json();

        if (kq && kq.trangThai === 'thanh_cong' && kq.giaoAn) {
            if (ctx.fileIdCu && window.boNhoNoiDungGiaoAn) {
                delete window.boNhoNoiDungGiaoAn[ctx.fileIdCu];
                if (typeof window.xoaCacheNoiDungGA_IDB === 'function') window.xoaCacheNoiDungGA_IDB(ctx.fileIdCu);
            }
            let idx = window.duLieuGiaoAnToanCuc.findIndex(g => g.id === kq.giaoAn.id);
            if (idx !== -1) window.duLieuGiaoAnToanCuc[idx] = kq.giaoAn;
            else window.duLieuGiaoAnToanCuc.push(kq.giaoAn);

            if (document.getElementById('modalXemDuyetGiaoAn')) {
                let ttCu = _trangThaiTimKiemGA ? _trangThaiTimKiemGA.thongTinBai : null;
                let monCu = ttCu ? ttCu.mon : '';
                window.moModalXemGiaoAnSDB(kq.giaoAn.id, monCu, _dangMoModalCheDoDuyet, ttCu);
            }
            if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function' && !document.getElementById('khungSoDauBai')?.classList.contains('hidden')) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
            if (!document.getElementById('khungDuyetGiaoAn')?.classList.contains('hidden')) {
                window.ketXuatBangDuyetGiaoAn();
            }
        } else {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'Tải lên thất bại.');
        }
    } catch (err) {
        alert('⚠️ Lỗi tải giáo án: ' + err.message);
    } finally {
        thongBaoTai.classList.add('hidden');
        event.target.value = '';
    }
}

// 7. Mở Tab Duyệt Giáo Án
window.moTabDuyetGiaoAn = function() {
    window.khoiTaoDOMDuyetGiaoAn();
    if (typeof kichHoatTab === 'function') {
        kichHoatTab('menuDuyetGiaoAn', 'khungDuyetGiaoAn', false);
    }
    const chuaCoTkb = (typeof duLieuTKBGopDaMap === 'undefined' || !Array.isArray(duLieuTKBGopDaMap) || duLieuTKBGopDaMap.length === 0);
    if (chuaCoTkb && typeof taiDuLieuSoDauBaiTuMayChu === 'function') {
        Promise.resolve(taiDuLieuSoDauBaiTuMayChu()).then(() => {
            let khungDuyet = document.getElementById('khungDuyetGiaoAn');
            if (khungDuyet && !khungDuyet.classList.contains('hidden')) {
                window.napBoLocTuanDuyetGA();
                window.napBoLocKhoiDuyetGA();
                window.ketXuatBangDuyetGiaoAn();
                window.ketXuatBangChuaNopGiaoAn();
            }
        }).catch(() => {});
    }
    window.taiDanhSachGiaoAnTuMayChu(false).then(() => {
        window.napBoLocTuanDuyetGA();
        window.napBoLocKhoiDuyetGA();
        window.ketXuatBangDuyetGiaoAn();
        window.ketXuatBangChuaNopGiaoAn();
    });
};

window.napBoLocTuanDuyetGA = function() {
    let sel = document.getElementById('locTuanDuyetGA');
    if (!sel) return;
    let valCu = sel.value;
    let tapTuan = new Set();
    (window._dsTuanCoGiaoAnGA || []).forEach(t => {
        if (t) tapTuan.add(parseInt(t, 10));
    });
    (window.duLieuGiaoAnToanCuc || []).forEach(g => {
        if (g.tuan) tapTuan.add(parseInt(g.tuan, 10));
    });
    if (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TUAN_HIEN_TAI) {
        tapTuan.add(parseInt(thongSoHocVu.TUAN_HIEN_TAI, 10));
    }
    let arrTuan = Array.from(tapTuan).filter(Boolean).sort((a, b) => b - a);
    sel.innerHTML = `<option value="">Tất cả tuần</option>` + arrTuan.map(t => `<option value="${t}">Tuần ${t}</option>`).join('');
    if (valCu && arrTuan.includes(parseInt(valCu, 10))) sel.value = valCu;

    let selChua = document.getElementById('locTuanChuaNopGA');
    if (selChua) {
        let valChuaCu = selChua.value;
        let tapTuanChua = new Set(arrTuan);
        let nguonTkb = [];
        if (typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap)) nguonTkb = nguonTkb.concat(duLieuTKBGopDaMap);
        if (typeof duLieuTkbHienTai !== 'undefined' && Array.isArray(duLieuTkbHienTai)) nguonTkb = nguonTkb.concat(duLieuTkbHienTai);
        if (typeof thongSoHocVu !== 'undefined' && Array.isArray(thongSoHocVu.TKB_TUAN)) nguonTkb = nguonTkb.concat(thongSoHocVu.TKB_TUAN);
        nguonTkb.forEach(d => {
            if (!d) return;
            let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần'] || d.tuan || '').replace(/\D/g, ''), 10) || 0);
            if (t) tapTuanChua.add(t);
        });
        let arrChua = Array.from(tapTuanChua).filter(Boolean).sort((a, b) => b - a);
        selChua.innerHTML = arrChua.map(t => `<option value="${t}">Tuần ${t}</option>`).join('');
        let tuanMacDinh = (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TUAN_HIEN_TAI) ? parseInt(thongSoHocVu.TUAN_HIEN_TAI, 10) : (arrChua[0] || '');
        if (valChuaCu && arrChua.includes(parseInt(valChuaCu, 10))) selChua.value = valChuaCu;
        else if (tuanMacDinh && arrChua.includes(tuanMacDinh)) selChua.value = String(tuanMacDinh);
        else if (arrChua.length > 0) selChua.value = String(arrChua[0]);
    }
};

window.layKhoiTuMaLopGA = function(maLop) {
    let s = String(maLop || '').trim().replace(/^lớp\s*/i, '');
    let m = s.match(/^(\d{1,2})/);
    return m ? String(parseInt(m[1], 10)) : '';
};

window.taoBoLocLopWildcardGA = function(chuoiLoc) {
    let parts = String(chuoiLoc || '').split(/[,;]/).map(s => s.trim()).filter(Boolean);
    return parts.map(p => {
        let escaped = p.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*');
        return new RegExp('^' + escaped + '$', 'i');
    });
};

window.napBoLocKhoiDuyetGA = function() {
    let sel = document.getElementById('locKhoiDuyetGA');
    if (!sel) return;
    let valCu = sel.value;
    let tapKhoi = new Set();

    (window.duLieuGiaoAnToanCuc || []).forEach(g => {
        let dsMon = window.layDanhSachMonPhanCongCuaGvTheoTuan(g.maGV, g.tuan);
        dsMon.forEach(m => {
            (m.lopList || []).forEach(l => {
                let k = window.layKhoiTuMaLopGA(l);
                if (k) tapKhoi.add(k);
            });
        });
    });

    if (tapKhoi.size === 0) {
        let nguonTkb = [];
        if (typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap)) nguonTkb = nguonTkb.concat(duLieuTKBGopDaMap);
        if (typeof duLieuTkbHienTai !== 'undefined' && Array.isArray(duLieuTkbHienTai)) nguonTkb = nguonTkb.concat(duLieuTkbHienTai);
        if (typeof thongSoHocVu !== 'undefined' && Array.isArray(thongSoHocVu.TKB_TUAN)) nguonTkb = nguonTkb.concat(thongSoHocVu.TKB_TUAN);
        nguonTkb.forEach(d => {
            if (!d) return;
            let k = window.layKhoiTuMaLopGA(d['Mã Lớp'] || d.maLop || '');
            if (k) tapKhoi.add(k);
        });
    }

    let arrKhoi = Array.from(tapKhoi).sort((a, b) => Number(a) - Number(b));
    sel.innerHTML = `<option value="">Tất cả khối</option>` + arrKhoi.map(k => `<option value="${k}">Khối ${k}</option>`).join('');
    if (valCu && arrKhoi.includes(String(valCu))) sel.value = valCu;

    let selChuaKhoi = document.getElementById('locKhoiChuaNopGA');
    if (selChuaKhoi) {
        let valKCu = selChuaKhoi.value;
        selChuaKhoi.innerHTML = `<option value="">Tất cả khối</option>` + arrKhoi.map(k => `<option value="${k}">Khối ${k}</option>`).join('');
        if (valKCu && arrKhoi.includes(String(valKCu))) selChuaKhoi.value = valKCu;
    }
};

window.chuyenTheDuyetGiaoAnGA = function(tenThe) {
    let vDa = document.getElementById('vungTheDaNopGA');
    let vChua = document.getElementById('vungTheChuaNopGA');
    let bDa = document.getElementById('tabBtnDaNopGA');
    let bChua = document.getElementById('tabBtnChuaNopGA');
    if (!vDa || !vChua) return;

    if (tenThe === 'CHUA_NOP') {
        vDa.classList.add('hidden');
        vChua.classList.remove('hidden');
        vChua.classList.add('flex');
        if (bDa) bDa.className = 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-slate-100 hover:bg-blue-50 text-slate-700 border border-slate-300';
        if (bChua) bChua.className = 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-rose-700 text-white shadow-sm inline-flex items-center gap-1.5';
        window.napBoLocTuanDuyetGA();
        window.napBoLocKhoiDuyetGA();
        window.ketXuatBangChuaNopGiaoAn();
    } else {
        vChua.classList.add('hidden');
        vChua.classList.remove('flex');
        vDa.classList.remove('hidden');
        if (bDa) bDa.className = 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-blue-700 text-white shadow-sm';
        if (bChua) bChua.className = 'px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer bg-slate-100 hover:bg-rose-50 text-slate-700 border border-slate-300 inline-flex items-center gap-1.5';
        window.ketXuatBangDuyetGiaoAn();
    }
};

window.layDanhSachGvPhanCongTheoTuanGA = function(tuanSo) {
    let tTarget = parseInt(String(tuanSo || '').replace(/\D/g, ''), 10) || 0;
    if (!tTarget) return [];

    let nguon = [];
    if (typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap) && duLieuTKBGopDaMap.length > 0) {
        nguon = duLieuTKBGopDaMap;
    } else if (typeof mapTkbToanTapToanCuc !== 'undefined' && mapTkbToanTapToanCuc && Object.keys(mapTkbToanTapToanCuc).length > 0) {
        nguon = Object.values(mapTkbToanTapToanCuc);
    } else if (typeof window.mapTkbToanTap !== 'undefined' && window.mapTkbToanTap && Object.keys(window.mapTkbToanTap).length > 0) {
        nguon = Object.values(window.mapTkbToanTap);
    }
    if (nguon.length === 0) {
        if (typeof duLieuTkbHienTai !== 'undefined' && Array.isArray(duLieuTkbHienTai)) nguon = nguon.concat(duLieuTkbHienTai);
        if (typeof thongSoHocVu !== 'undefined' && Array.isArray(thongSoHocVu.TKB_TUAN)) nguon = nguon.concat(thongSoHocVu.TKB_TUAN);
        if (typeof window.boNhoTkbTheoTuan === 'object' && window.boNhoTkbTheoTuan) {
            Object.values(window.boNhoTkbTheoTuan).forEach(arr => {
                if (Array.isArray(arr)) nguon = nguon.concat(arr);
            });
        }
    }

    let mapGv = {};
    nguon.forEach(d => {
        if (!d) return;
        let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần'] || d.tuan || '').replace(/\D/g, ''), 10) || 0);
        if (t !== tTarget) return;
        let mon = String(d['Môn Học'] || d.monHoc || d.mon || '').trim();
        let lop = String(d['Mã Lớp'] || d.maLop || '').trim().toUpperCase();
        let gvStr = String(d['Mã GV'] || d.maGv || '').trim();
        if (!mon || mon === '--' || mon === '---' || !gvStr) return;

        let tapGv = gvStr.split(/[,;&]/).map(g => g.trim()).filter(Boolean);
        tapGv.forEach(maGoc => {
            let maNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(maGoc) : maGoc.toLowerCase();
            if (!maNorm || maNorm === '--' || maNorm === '---') return;
            if (!mapGv[maNorm]) {
                let tenDayDu = (typeof window.layHoTenDayDuGiaoVienSDB === 'function') ? window.layHoTenDayDuGiaoVienSDB(maGoc) : maGoc;
                mapGv[maNorm] = {
                    maGV: maGoc,
                    tenGV: (tenDayDu && !tenDayDu.includes('@')) ? tenDayDu : maGoc,
                    monMap: {},
                    tongTiet: 0
                };
            }
            if (!mapGv[maNorm].monMap[mon]) mapGv[maNorm].monMap[mon] = new Set();
            if (lop) mapGv[maNorm].monMap[mon].add(lop);
            mapGv[maNorm].tongTiet += 1;
        });
    });

    return Object.values(mapGv).map(item => ({
        maGV: item.maGV,
        tenGV: item.tenGV,
        tongTiet: item.tongTiet,
        dsMon: Object.keys(item.monMap).sort((a, b) => a.localeCompare(b, 'vi')).map(m => ({
            mon: m,
            lopList: Array.from(item.monMap[m]).sort()
        }))
    })).sort((a, b) => a.tenGV.localeCompare(b.tenGV, 'vi'));
};

window.ketXuatBangChuaNopGiaoAn = function() {
    let tbody = document.getElementById('vungDuLieuChuaNopGiaoAn');
    let badgeEl = document.getElementById('demChuaNopGiaoAnBadge');
    let tuanChon = document.getElementById('locTuanChuaNopGA')?.value || '';
    if (!tuanChon && typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TUAN_HIEN_TAI) {
        tuanChon = String(thongSoHocVu.TUAN_HIEN_TAI);
    }

    let dsGvTuan = tuanChon ? window.layDanhSachGvPhanCongTheoTuanGA(tuanChon) : [];
    let dsChuaNop = dsGvTuan.filter(gv => !window.timGiaoAnTheoGvVaTuan(gv.maGV, tuanChon));

    if (badgeEl) {
        if (dsChuaNop.length > 0) {
            badgeEl.innerText = String(dsChuaNop.length);
            badgeEl.classList.remove('hidden');
        } else {
            badgeEl.classList.add('hidden');
        }
    }

    if (!tbody) return;

    let khoiLoc = document.getElementById('locKhoiChuaNopGA')?.value || '';
    let lopLoc = (document.getElementById('locLopChuaNopGA')?.value || '').trim();
    let regexLopList = window.taoBoLocLopWildcardGA(lopLoc);
    let tuKhoa = (document.getElementById('timKiemChuaNopGA')?.value || '').trim().toLowerCase().normalize('NFC');
    let dsTuKhoa = tuKhoa ? tuKhoa.split(',').map(s => s.trim()).filter(Boolean) : [];

    let dsLoc = dsChuaNop.filter(gv => {
        if (khoiLoc || regexLopList.length > 0) {
            let tapLop = [];
            gv.dsMon.forEach(m => (m.lopList || []).forEach(l => { if (l && !tapLop.includes(l)) tapLop.push(l); }));
            if (khoiLoc && !tapLop.some(l => window.layKhoiTuMaLopGA(l) === String(khoiLoc))) return false;
            if (regexLopList.length > 0 && !tapLop.some(l => regexLopList.some(rx => rx.test(String(l).trim())))) return false;
        }
        if (dsTuKhoa.length > 0) {
            let monTxt = gv.dsMon.map(m => m.mon).join(' ');
            let chuoiTim = `${gv.tenGV} ${gv.maGV} ${monTxt}`.toLowerCase().normalize('NFC');
            if (!dsTuKhoa.some(tk => chuoiTim.includes(tk))) return false;
        }
        return true;
    });

    window._dsChuaNopHienTaiGA = { tuan: tuanChon, ds: dsLoc };

    let thongKeEl = document.getElementById('thongKeNhanhChuaNopGA');
    if (thongKeEl) {
        thongKeEl.innerHTML = `Chưa nộp Tuần ${tuanChon || '?'}: <span class="text-rose-800 font-extrabold">${dsLoc.length}</span> / ${dsGvTuan.length} giáo viên`;
    }

    if (dsGvTuan.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-10 text-slate-500 font-bold">Chưa có dữ liệu Thời khóa biểu cho Tuần ${tuanChon || '?'} để đối chiếu.</td></tr>`;
        return;
    }

    if (dsLoc.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center py-10 text-emerald-700 font-bold">🎉 Tất cả giáo viên khớp bộ lọc đều đã nộp giáo án Tuần ${tuanChon}!</td></tr>`;
        return;
    }

    const SO_DONG_TRANG_CN = 50;
    let tongTrangCN = Math.max(1, Math.ceil(dsLoc.length / SO_DONG_TRANG_CN));
    let trangCN = Math.min(Math.max(1, window._trangChuaNopGA || 1), tongTrangCN);
    window._trangChuaNopGA = trangCN;
    let batDauCN = (trangCN - 1) * SO_DONG_TRANG_CN;
    let dsTrangCN = dsLoc.slice(batDauCN, batDauCN + SO_DONG_TRANG_CN);

    let htmlCN = dsTrangCN.map((gv, idx) => {
        let pills = gv.dsMon.map(m => `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-slate-300 bg-slate-50 text-slate-800 text-xs font-bold">${m.mon}${m.lopList.length > 0 ? ` <span class="font-normal text-slate-500">(${m.lopList.join(', ')})</span>` : ''}</span>`).join('');
        return `<tr class="hover:bg-rose-50/40 border-b border-gray-300">
            <td class="p-2 font-bold text-slate-700">${batDauCN + idx + 1}</td>
            <td class="p-2 font-bold text-slate-700">${gv.maGV}</td>
            <td class="p-2 text-left font-bold text-blue-900">${gv.tenGV}</td>
            <td class="p-2 font-extrabold text-slate-800">Tuần ${tuanChon}</td>
            <td class="p-2 text-left"><div class="flex flex-wrap gap-1.5">${pills}</div></td>
            <td class="p-2 font-bold text-slate-700">${gv.tongTiet}</td>
            <td class="p-1.5 whitespace-nowrap"><span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-rose-300 bg-rose-50 text-rose-800 text-xs font-extrabold"><span class="w-2 h-2 rounded-full bg-rose-600"></span>Chưa nộp</span></td>
        </tr>`;
    }).join('');
    if (tongTrangCN > 1) {
        htmlCN += `<tr><td colspan="7" class="p-2.5 bg-slate-50 text-center">
            <div class="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                <button type="button" onclick="window._trangChuaNopGA=${Math.max(1, trangCN - 1)};ketXuatBangChuaNopGiaoAn()" ${trangCN <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer">◀ Trước</button>
                <span>Trang ${trangCN} / ${tongTrangCN} (${dsLoc.length} giáo viên)</span>
                <button type="button" onclick="window._trangChuaNopGA=${Math.min(tongTrangCN, trangCN + 1)};ketXuatBangChuaNopGiaoAn()" ${trangCN >= tongTrangCN ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer">Sau ▶</button>
            </div>
        </td></tr>`;
    }
    tbody.innerHTML = htmlCN;
};

window._timerLocDuyetGA = null;
window.henGioLocDuyetGA = function() {
    window._trangDuyetGA = 1;
    clearTimeout(window._timerLocDuyetGA);
    window._timerLocDuyetGA = setTimeout(() => window.ketXuatBangDuyetGiaoAn(), 250);
};
window._timerLocChuaNopGA = null;
window.henGioLocChuaNopGA = function() {
    window._trangChuaNopGA = 1;
    clearTimeout(window._timerLocChuaNopGA);
    window._timerLocChuaNopGA = setTimeout(() => window.ketXuatBangChuaNopGiaoAn(), 250);
};

window.ketXuatBangDuyetGiaoAn = function() {
    let tbody = document.getElementById('vungDuLieuDuyetGiaoAn');
    if (!tbody) return;

    let tuanLoc = document.getElementById('locTuanDuyetGA')?.value || '';
    // [LAZY LOAD TUẦN CŨ / TẤT CẢ TUẦN]: Nếu đang ở chế độ chỉ nạp tuần gần đây mà người dùng chọn tuần cũ hoặc "Tất cả tuần"
    if (window.daTaiDuLieuGiaoAn && window._daLocGiaoAnGanDay && !window.dangTaiDuLieuGiaoAn) {
        let tLocSo = tuanLoc ? (parseInt(tuanLoc, 10) || 0) : 0;
        let canTaiThem = (tuanLoc === '') || (tLocSo > 0 && window._dsTuanGiaoAnDaNapGA && !window._dsTuanGiaoAnDaNapGA.has(tLocSo));
        if (canTaiThem) {
            tbody.innerHTML = `<tr><td colspan="8" class="text-center py-8 text-blue-700 font-bold">⏳ Đang tải dữ liệu giáo án ${tLocSo > 0 ? 'Tuần ' + tLocSo : 'tất cả các tuần'}...</td></tr>`;
            window.taiDanhSachGiaoAnTuMayChu(false, tuanLoc, false);
            return;
        }
    }
    let khoiLoc = document.getElementById('locKhoiDuyetGA')?.value || '';
    let lopLoc = (document.getElementById('locLopDuyetGA')?.value || '').trim();
    let regexLopList = window.taoBoLocLopWildcardGA(lopLoc);
    let trangThaiLoc = document.getElementById('locTrangThaiDuyetGA')?.value || '';
    let tuKhoa = (document.getElementById('timKiemDuyetGA')?.value || '').trim().toLowerCase().normalize('NFC');
    let dsTuKhoa = tuKhoa ? tuKhoa.split(',').map(s => s.trim()).filter(Boolean) : [];

    let ds = [...(window.duLieuGiaoAnToanCuc || [])];
    const thuTuUuTien = { 'DA_SUA': 1, 'CHO_DUYET': 2, 'CAN_SUA': 3, 'DUYET_MOT_PHAN': 4, 'DA_DUYET': 5 };
    ds.sort((a, b) => {
        let uA = thuTuUuTien[a.trangThaiChung] || 9;
        let uB = thuTuUuTien[b.trangThaiChung] || 9;
        if (uA !== uB) return uA - uB;
        return (parseInt(b.tuan, 10) || 0) - (parseInt(a.tuan, 10) || 0);
    });

    let dsLoc = ds.filter(g => {
        if (tuanLoc && String(g.tuan) !== String(tuanLoc)) return false;
        if (trangThaiLoc === 'CAN_XU_LY') {
            if (g.trangThaiChung !== 'CHO_DUYET' && g.trangThaiChung !== 'DA_SUA' && g.trangThaiChung !== 'DUYET_MOT_PHAN') return false;
        } else if (trangThaiLoc && g.trangThaiChung !== trangThaiLoc) {
            return false;
        }
        let dsMonPC = (khoiLoc || regexLopList.length > 0 || dsTuKhoa.length > 0)
            ? window.layDanhSachMonPhanCongCuaGvTheoTuan(g.maGV, g.tuan)
            : null;
        if (khoiLoc || regexLopList.length > 0) {
            let tapLop = [];
            (dsMonPC || []).forEach(m => {
                (m.lopList || []).forEach(l => {
                    if (l && !tapLop.includes(l)) tapLop.push(l);
                });
            });
            if (khoiLoc && !tapLop.some(l => window.layKhoiTuMaLopGA(l) === String(khoiLoc))) return false;
            if (regexLopList.length > 0 && !tapLop.some(l => regexLopList.some(rx => rx.test(String(l).trim())))) return false;
        }
        if (dsTuKhoa.length > 0) {
            let monPC = (dsMonPC || []).map(m => m.mon).join(' ');
            let chuoiTim = `${g.tenGV} ${g.maGV} ${g.tenFile} ${monPC}`.toLowerCase().normalize('NFC');
            if (!dsTuKhoa.some(tk => chuoiTim.includes(tk))) return false;
        }
        return true;
    });

    let thongKeEl = document.getElementById('thongKeNhanhDuyetGA');
    if (thongKeEl) {
        let choDuyet = ds.filter(g => g.trangThaiChung === 'CHO_DUYET' || g.trangThaiChung === 'DA_SUA').length;
        thongKeEl.innerHTML = `Hiển thị: <span class="text-blue-800">${dsLoc.length}</span> | Chờ xử lý: <span class="text-rose-700">${choDuyet}</span>`;
    }

    if (dsLoc.length === 0) {
        tbody.innerHTML = `<tr><td colspan="8" class="text-center py-10 text-slate-500 font-bold">Không có giáo án nào khớp điều kiện lọc.</td></tr>`;
        return;
    }

    const SO_DONG_TRANG_GA = 50;
    let tongTrangGA = Math.max(1, Math.ceil(dsLoc.length / SO_DONG_TRANG_GA));
    let trangGA = Math.min(Math.max(1, window._trangDuyetGA || 1), tongTrangGA);
    window._trangDuyetGA = trangGA;
    let batDauGA = (trangGA - 1) * SO_DONG_TRANG_GA;
    let dsTrangGA = dsLoc.slice(batDauGA, batDauGA + SO_DONG_TRANG_GA);

    let html = '';
    dsTrangGA.forEach((g, idx) => {
        let dsMon = window.layDanhSachMonPhanCongCuaGvTheoTuan(g.maGV, g.tuan);
        let pillsMon = dsMon.length > 0 ? dsMon.map(m => {
            let stMon = window.layTrangThaiMonTrongGiaoAn(g, m.mon);
            let uiM = window.layThongTinHienThiTrangThaiGA(stMon.trangThai);
            let iconM = stMon.trangThai === 'DA_DUYET' ? '✓' : (stMon.trangThai === 'CAN_SUA' ? '✕' : (stMon.trangThai === 'DA_SUA' ? '↻' : '○'));
            return `<span class="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-xs font-bold ${uiM.mauBadge}" title="${stMon.nhanXet ? 'Góp ý: ' + stMon.nhanXet : uiM.nhan}">
                <span>${iconM}</span><span>${m.mon}</span>
            </span>`;
        }).join('') : `<span class="text-xs italic text-slate-400">Chưa có tiết TKB tuần ${g.tuan}</span>`;

        let uiChung = window.layThongTinHienThiTrangThaiGA(g.trangThaiChung);
        let idSafe = String(g.id || '').replace(/'/g, "\\'");

        html += `<tr class="hover:bg-slate-50 border-b border-gray-300">
            <td class="p-2 font-bold text-slate-700">${batDauGA + idx + 1}</td>
            <td class="p-2 font-bold text-slate-700">${g.maGV || ''}</td>
            <td class="p-2 text-left font-bold text-blue-900">${g.tenGV || g.maGV}</td>
            <td class="p-2 font-extrabold text-slate-800">Tuần ${g.tuan}</td>
            <td class="p-2 text-left"><div class="flex flex-wrap gap-1.5">${pillsMon}</div></td>
            <td class="p-2 text-left text-xs font-semibold text-slate-700 max-w-[190px] align-middle" style="white-space: normal !important;"><div class="whitespace-normal leading-snug" style="white-space: normal !important; overflow-wrap: anywhere; word-break: break-word;">${g.tenFile}</div></td>
            <td class="p-1.5 whitespace-nowrap"><span class="inline-flex items-center gap-1 px-2 py-1 rounded-full border text-xs font-extrabold ${uiChung.mauBadge} ${uiChung.nhapNhay ? 'animate-pulse' : ''}"><span class="w-2 h-2 rounded-full ${uiChung.mauCham}"></span>${uiChung.nhan}</span></td>
            <td class="p-1.5 whitespace-nowrap">
                <button type="button" onmouseenter="taiTruocNoiDungGiaoAnGA('${String(g.fileId || '').replace(/'/g, "\\'")}')" onclick="moModalXemGiaoAnSDB('${idSafe}', '', true)" class="px-2.5 py-1.5 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded shadow cursor-pointer transition whitespace-nowrap">Xem &amp; Duyệt</button>
            </td>
        </tr>`;
    });
    if (tongTrangGA > 1) {
        html += `<tr><td colspan="8" class="p-2.5 bg-slate-50 text-center">
            <div class="inline-flex items-center gap-2 text-xs font-bold text-slate-700">
                <button type="button" onclick="window._trangDuyetGA=${Math.max(1, trangGA - 1)};ketXuatBangDuyetGiaoAn()" ${trangGA <= 1 ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer">◀ Trước</button>
                <span>Trang ${trangGA} / ${tongTrangGA} (${dsLoc.length} giáo án)</span>
                <button type="button" onclick="window._trangDuyetGA=${Math.min(tongTrangGA, trangGA + 1)};ketXuatBangDuyetGiaoAn()" ${trangGA >= tongTrangGA ? 'disabled' : ''} class="px-2.5 py-1 rounded border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-40 cursor-pointer">Sau ▶</button>
            </div>
        </td></tr>`;
    }
    tbody.innerHTML = html;
};

// 8. Modal Xem, Sửa, Xóa & Phê duyệt từng môn
window.taiXuongGiaoAnKhongMoTab = function(fileId) {
    if (!fileId) return;
    let url = `https://drive.google.com/uc?export=download&confirm=t&id=${encodeURIComponent(fileId)}`;
    let khungTai = document.getElementById('khungTaiXuongAnGA');
    if (!khungTai) {
        khungTai = document.createElement('iframe');
        khungTai.id = 'khungTaiXuongAnGA';
        khungTai.style.display = 'none';
        document.body.appendChild(khungTai);
    }
    khungTai.src = url;
};

// Lớp CSS 2 chế độ của cửa sổ xem giáo án; mặc định mở TOÀN MÀN HÌNH (cả máy tính lẫn điện thoại)
const LOP_MODAL_GA = {
    phuToan: 'fixed inset-0 z-[10020] bg-black/80 flex items-center justify-center p-0 font-sans',
    hopToan: 'bg-white w-screen max-w-none h-[100dvh] rounded-none shadow-2xl border-0 flex flex-col overflow-hidden',
    phuThuGon: 'fixed inset-0 z-[10020] bg-black/60 backdrop-blur-[1px] flex items-center justify-center p-2 md:p-3 font-sans',
    hopThuGon: 'bg-white w-full max-w-[96vw] h-[94dvh] max-h-[94dvh] rounded-xl shadow-2xl border border-slate-300 flex flex-col overflow-hidden'
};

window.chuyenDoiToanManHinhModalGA = function() {
    let modal = document.getElementById('modalXemDuyetGiaoAn');
    let box = document.getElementById('khungNoiDungModalGA');
    let btn = document.getElementById('btnToanManHinhGA');
    if (!modal || !box) return;
    box.style.transform = '';
    let dangFull = box.getAttribute('data-fullscreen') === 'true';
    if (dangFull) {
        box.setAttribute('data-fullscreen', 'false');
        modal.className = LOP_MODAL_GA.phuThuGon;
        box.className = LOP_MODAL_GA.hopThuGon;
        if (btn) btn.innerHTML = '⛶ Toàn màn hình';
    } else {
        box.setAttribute('data-fullscreen', 'true');
        modal.className = LOP_MODAL_GA.phuToan;
        box.className = LOP_MODAL_GA.hopToan;
        if (btn) btn.innerHTML = '🗗 Thu gọn';
    }
};

window.boNhoNoiDungGiaoAn = window.boNhoNoiDungGiaoAn || {};
let _trangThaiTimKiemGA = { ketQua: [], viTriHienTai: -1, cheDoHienTai: 'drive', thongTinBai: null, fileId: '', tuKhoaCu: '' };

window.layThongTinBaiTuDongSDB = function(el) {
    let tr = el ? el.closest('tr') : null;
    if (!tr) return { tenBai: '', tietPPCT: '', lop: '' };
    let tdTenBai = tr.querySelector('td[data-loai="tenBai"]');
    let tenBai = '';
    if (tdTenBai) {
        let inpTB = tdTenBai.querySelector('textarea, input');
        tenBai = inpTB ? String(inpTB.value || '').trim() : String(tdTenBai.innerText || '').trim();
    }
    let tdTiet = tr.querySelector('td[data-loai="tiet"]');
    let tietPPCT = '';
    if (tdTiet) {
        let inpT = tdTiet.querySelector('input, textarea');
        tietPPCT = inpT ? String(inpT.value || '').trim() : String(tdTiet.innerText || '').trim();
    }
    let lop = document.getElementById('chonLopSo')?.value || '';
    return { tenBai: tenBai, tietPPCT: tietPPCT, lop: lop };
};

window.moGiaoAnTuOSoDauBaiBtn = function(btnEl, giaoAnId, monHoc) {
    let info = window.layThongTinBaiTuDongSDB(btnEl);
    window.moModalXemGiaoAnSDB(giaoAnId, monHoc, false, info);
};

window.moGiaoAnTuOMonHocSDB = function(tdEl, tuanSo, monHoc, maGvTiet, lopChon) {
    if (!monHoc || String(monHoc).trim() === '') return;
    let gvStr = String(maGvTiet || '').trim();
    let gvDau = gvStr ? gvStr.split(/[,;&]/)[0].trim() : '';
    let ga = (gvDau && typeof window.timGiaoAnTheoGvVaTuan === 'function')
        ? window.timGiaoAnTheoGvVaTuan(gvDau, tuanSo)
        : null;
    if (ga) {
        let info = window.layThongTinBaiTuDongSDB(tdEl);
        if (!info.lop && lopChon) info.lop = lopChon;
        window.moModalXemGiaoAnSDB(ga.id, monHoc, false, info);
    }
};

window.datTyLeXemGiaoAnGA = function(tyLe) {
    let s = parseFloat(tyLe) || 1;
    let iframe = document.getElementById('iframeXemGiaoAnGA');
    if (iframe) {
        if (s >= 1) {
            iframe.style.transform = '';
            iframe.style.transformOrigin = '';
            iframe.style.width = '100%';
            iframe.style.height = '100%';
        } else {
            let pct = (100 / s).toFixed(4) + '%';
            iframe.style.transform = `scale(${s})`;
            iframe.style.transformOrigin = '0 0';
            iframe.style.width = pct;
            iframe.style.height = pct;
        }
    }
    let noiDungWrap = document.getElementById('noiDungBaiHocZoomGA');
    if (noiDungWrap) {
        noiDungWrap.style.zoom = String(s);
    }
};

window.chuyenDoiAnHienCotDuyetGA = function() {
    let cotDuyet = document.getElementById('cotThongTinDuyetGA');
    let btn = document.getElementById('btnAnHienCotDuyetGA');
    if (!cotDuyet) return;
    let dangAn = cotDuyet.classList.contains('hidden');
    if (dangAn) {
        cotDuyet.classList.remove('hidden');
        cotDuyet.classList.add('flex');
        if (btn) btn.innerHTML = '⇥ Ẩn bảng duyệt';
    } else {
        cotDuyet.classList.add('hidden');
        cotDuyet.classList.remove('flex');
        if (btn) btn.innerHTML = '⇤ Hiện bảng duyệt';
    }
};

let _cleanupDragModalGA = null;

window.dongModalXemGiaoAnSDB = function() {
    if (typeof _cleanupDragModalGA === 'function') {
        _cleanupDragModalGA();
        _cleanupDragModalGA = null;
    }
    window._tepGiaoAnMauAIGA = null;
    window._duLieuDongPdfGA = null;
    let m = document.getElementById('modalXemDuyetGiaoAn');
    if (m) m.remove();
};

window.moModalXemGiaoAnSDB = function(giaoAnId, monFocus, choPhepDuyet = false, thongTinBai = null) {
    let ga = (window.duLieuGiaoAnToanCuc || []).find(x => x.id === giaoAnId);
    if (!ga) return alert('Không tìm thấy dữ liệu giáo án!');

    window.dongModalXemGiaoAnSDB();

    let infoUser = window.layThongTinNguoiDangNhapGA();
    let maUserNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(infoUser.maGV) : infoUser.maGV.toLowerCase();
    let maGaNorm = (typeof window.chuanHoaDinhDanhGiaoVien === 'function') ? window.chuanHoaDinhDanhGiaoVien(ga.maGV) : String(ga.maGV || '').toLowerCase();
    let laNguoiTai = !!(maUserNorm && maGaNorm && maUserNorm === maGaNorm);
    window._giaoAnDangMoIdGA = giaoAnId;
    _dangMoModalCheDoDuyet = (choPhepDuyet === true);
    let coQuyenDuyet = _dangMoModalCheDoDuyet && window.coQuyenDuyetGiaoAn();

    let dsMon = window.layDanhSachMonPhanCongCuaGvTheoTuan(ga.maGV, ga.tuan);
    let urlPreview = `https://drive.google.com/file/d/${ga.fileId}/preview`;
    let urlMoTab = `https://drive.google.com/file/d/${ga.fileId}/view`;
    let uiChung = window.layThongTinHienThiTrangThaiGA(ga.trangThaiChung);

    let htmlDanhSachMon = '';
    if (dsMon.length === 0) {
        htmlDanhSachMon = `<div class="text-xs italic text-slate-500 p-2 bg-slate-50 rounded border">Chưa tìm thấy môn phân công trên TKB Tuần ${ga.tuan}.</div>`;
    } else {
        htmlDanhSachMon = dsMon.map((item, idx) => {
            let st = window.layTrangThaiMonTrongGiaoAn(ga, item.mon);
            let isFocus = monFocus && item.mon.toLowerCase() === monFocus.toLowerCase();
            let uiM = window.layThongTinHienThiTrangThaiGA(st.trangThai);
            let monAttr = item.mon.replace(/"/g, '&quot;');

            if (coQuyenDuyet) {
                return `<div class="p-1.5 rounded border ${isFocus ? 'border-blue-500 bg-blue-50/50' : 'border-slate-200 bg-white'} space-y-1" data-ga-mon-row="${monAttr}">
                    <div class="flex items-center justify-between gap-1.5">
                        <span class="font-extrabold text-[11px] leading-tight text-slate-900">${item.mon} <span class="font-normal text-slate-500">(${item.lopList.join(', ')})</span></span>
                    </div>
                    <div class="flex flex-wrap gap-1 text-[10.5px] font-bold">
                        <label class="inline-flex items-center gap-1 px-1.5 py-0 rounded border border-emerald-300 bg-emerald-50 text-emerald-800 cursor-pointer">
                            <input type="radio" name="ttMonGA_${idx}" value="DA_DUYET" ${st.trangThai === 'DA_DUYET' ? 'checked' : ''} class="accent-emerald-600"> Đã duyệt
                        </label>
                        <label class="inline-flex items-center gap-1 px-1.5 py-0 rounded border border-amber-300 bg-amber-50 text-amber-800 cursor-pointer">
                            <input type="radio" name="ttMonGA_${idx}" value="CHO_DUYET" ${(st.trangThai === 'CHO_DUYET' || st.trangThai === 'DA_SUA') ? 'checked' : ''} class="accent-amber-600"> Chưa duyệt
                        </label>
                        <label class="inline-flex items-center gap-1 px-1.5 py-0 rounded border border-rose-300 bg-rose-50 text-rose-800 cursor-pointer">
                            <input type="radio" name="ttMonGA_${idx}" value="CAN_SUA" ${st.trangThai === 'CAN_SUA' ? 'checked' : ''} class="accent-rose-600"> Cần sửa
                        </label>
                    </div>
                    <textarea rows="1" class="inp-nx-mon-ga w-full px-1.5 py-1 text-[11px] border border-slate-300 rounded outline-none focus:border-blue-500 resize-none overflow-hidden leading-snug break-words" oninput="this.style.height='auto';this.style.height=this.scrollHeight+'px'" placeholder="Góp ý riêng cho môn ${item.mon} (nếu cần)...">${String(st.nhanXet || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')}</textarea>
                </div>`;
            } else {
                return `<div class="p-2 rounded border ${isFocus ? 'border-blue-500 bg-blue-50/60' : 'border-slate-200 bg-white'} flex flex-col gap-1">
                    <div class="flex items-center justify-between">
                        <span class="font-bold text-xs text-slate-800">${item.mon} <span class="font-normal text-slate-500">(${item.lopList.join(', ')})</span></span>
                        <span class="px-2 py-0.5 rounded-full border text-[11px] font-bold ${uiM.mauBadge}">${uiM.nhan}</span>
                    </div>
                    ${st.nhanXet ? `<div class="text-[11px] text-rose-700 bg-rose-50 px-2 py-1 rounded border border-rose-200 whitespace-pre-wrap break-words"><b>Góp ý:</b> ${st.nhanXet}</div>` : ''}
                </div>`;
            }
        }).join('');
    }

    let htmlNutNhanhBGH = coQuyenDuyet && dsMon.length > 0 ? `
        <div class="flex gap-1.5 mb-1">
            <button type="button" onclick="chonNhanhTrangThaiTatCaMonGA('DA_DUYET')" class="flex-1 py-1 px-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded cursor-pointer">✓ Tích duyệt tất cả</button>
            <button type="button" onclick="chonNhanhTrangThaiTatCaMonGA('CHO_DUYET')" class="flex-1 py-1 px-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-[11px] font-bold rounded cursor-pointer">○ Chưa duyệt hết</button>
        </div>` : '';

    let htmlKhungAiDuyet = coQuyenDuyet ? `
        <div class="mt-2 pt-2 border-t border-slate-200 space-y-1.5">
            <div class="flex items-center justify-between gap-2">
                <span class="text-xs font-extrabold text-indigo-900 uppercase">✨ Câu lệnh bổ sung</span>
            </div>
            <textarea id="inpYeuCauThemAIGA" rows="2" class="w-full p-2 text-xs border border-indigo-200 rounded outline-none focus:border-indigo-500 resize-y bg-white" placeholder="Yêu cầu kiểm tra khác (nếu có, để trống sẽ đối sánh mặc định + đánh giá sư phạm)..."></textarea>
            <div class="flex items-center gap-1.5">
                <input type="file" id="inpFileGiaoAnMauAIGA" accept=".pdf,.doc,.docx,.txt,.png,.jpg,.jpeg" class="hidden" onchange="chonFileGiaoAnMauAIGA(event)">
                <button type="button" onclick="document.getElementById('inpFileGiaoAnMauAIGA')?.click()" class="px-2.5 py-1.5 bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-800 border border-slate-300 rounded text-[11px] font-bold cursor-pointer transition whitespace-nowrap" title="Đính kèm giáo án mẫu để AI đối chiếu (tùy chọn)">📎 Giáo án mẫu</button>
                <div id="vungTenGiaoAnMauAIGA" class="hidden flex-1 min-w-0 items-center justify-between gap-1 bg-indigo-50 border border-indigo-200 rounded px-2 py-1 text-[11px] text-indigo-900">
                    <span id="tenFileGiaoAnMauAIGA" class="truncate font-semibold"></span>
                    <button type="button" onclick="xoaFileGiaoAnMauAIGA()" class="text-rose-600 hover:text-rose-800 font-extrabold cursor-pointer flex-none" title="Bỏ giáo án mẫu">&times;</button>
                </div>
            </div>
            <div id="vungKetQuaAiDuyetGA" class="hidden space-y-2 text-xs"></div>
        </div>` : '';

    let htmlKhuVucDuyet = coQuyenDuyet ? `
        <div class="mt-2 pt-2 border-t border-slate-200 space-y-1.5">
            <label class="block text-xs font-extrabold text-blue-900 uppercase">Nhận xét chung:</label>
            <textarea id="txtNhanXetChungGA" rows="4" class="w-full p-2 text-xs leading-relaxed border border-slate-300 rounded outline-none focus:border-blue-500 resize-y" placeholder="Nhập nhận xét tổng quát (nếu có)...">${ga.nhanXetChung || ''}</textarea>
        </div>` : (ga.nhanXetChung ? `<div class="mt-3 p-2.5 bg-amber-50 border border-amber-200 rounded text-xs text-slate-800 whitespace-pre-wrap leading-relaxed"><b>Nhận xét chung:</b><br>${ga.nhanXetChung}</div>` : '');


    // Thanh nút cố định dưới cột duyệt: không trôi theo thanh cuộn dọc
    let htmlThanhNutCoDinhDuyet = coQuyenDuyet ? `
        <div id="thanhNutCoDinhDuyetGA" class="flex-none border-t border-slate-300 bg-slate-50 p-2 space-y-1.5 shadow-[0_-2px_6px_rgba(0,0,0,0.06)]">
            <div class="flex gap-1.5">
                <select id="chonNhaCungCapAIGA" onchange="luuNhaCungCapAIGA(this.value)" title="Chọn AI dùng để duyệt giáo án (Claude cần khóa CLAUDE_API_KEY trên máy chủ)" class="flex-none border border-indigo-300 rounded px-1.5 text-xs font-bold text-indigo-900 bg-white outline-none cursor-pointer">
                    
                    <option value="gemini" ${window.layNhaCungCapAIGA() === 'gemini' ? 'selected' : ''}>Gemini</option>
                    <option value="claude" ${window.layNhaCungCapAIGA() === 'claude' ? 'selected' : ''}>Claude</option>
                </select>
                <button type="button" id="btnChayAiDuyetGA" onclick="chayAiDuyetGiaoAnGA('${ga.id.replace(/'/g, "\\'")}')" class="flex-1 min-w-0 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded shadow cursor-pointer transition flex items-center justify-center gap-1.5">
                    <span>✨ AI duyệt giáo án</span>
                </button>
            </div>
            <button type="button" id="btnLuuPheDuyetGA" onclick="luuPheDuyetGiaoAn('${ga.id.replace(/'/g, "\\'")}')" class="w-full py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-extrabold rounded shadow cursor-pointer transition">Lưu Phê Duyệt</button>
        </div>` : '';

    let dangCanSua = (ga.trangThaiChung === 'CAN_SUA') || Object.values(ga.chiTietMon || {}).some(ct => ct && ct.trangThai === 'CAN_SUA');
    let coTheSuaOnline = /\.(docx?|xlsx?|pptx?)$/i.test(String(ga.tenFile || '').trim());
    let nutSuaOnline = coTheSuaOnline ? `<button type="button" id="btnSuaOnlineGA" onclick="moSuaOnlineGiaoAnGA('${String(ga.fileId || '').replace(/'/g, "\\'")}', '${String(ga.tenFile || '').replace(/'/g, "\\'")}')" class="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded shadow cursor-pointer transition" title="Mở trình soạn thảo trực tuyến để sửa nhanh, sau đó quay lại bấm Đã điều chỉnh">✏️ Sửa online</button>` : '';
    let nutDaDieuChinh = dangCanSua ? `<button type="button" id="btnBaoDaSuaGA" onclick="baoDaDieuChinhGiaoAn('${ga.id.replace(/'/g, "\\'")}', '${String(monFocus || '').replace(/'/g, "\\'")}')" class="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded shadow cursor-pointer transition" title="Bấm sau khi đã sửa trực tiếp file trên Drive">✓ Đã điều chỉnh</button>` : '';
    let htmlNutNguoiTai = laNguoiTai ? `
        <div class="mt-3 pt-3 border-t border-slate-200 flex flex-wrap gap-2">
            ${nutSuaOnline}
            ${nutDaDieuChinh}
            <button type="button" onclick="kichHoatTaiGiaoAn1Cham(${ga.tuan}, '${String(ga.maGV).replace(/'/g, "\\'")}', '${String(ga.fileId).replace(/'/g, "\\'")}')" class="flex-1 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-extrabold rounded shadow cursor-pointer transition">Thay file</button>
            <button type="button" onclick="xoaGiaoAn1Cham('${ga.id.replace(/'/g, "\\'")}')" class="py-2 px-3 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded shadow cursor-pointer transition">Xóa</button>
        </div>` : '';

    let modal = document.createElement('div');
    modal.id = 'modalXemDuyetGiaoAn';
    modal.setAttribute('data-file-id', ga.fileId || '');
    modal.className = LOP_MODAL_GA.phuToan;
    modal.onclick = () => window.dongModalXemGiaoAnSDB();

    modal.innerHTML = `
        <div id="khungNoiDungModalGA" data-fullscreen="true" class="${LOP_MODAL_GA.hopToan}" onclick="event.stopPropagation()">
            <div id="tieuDeKeoModalGA" title="Giữ chuột trái để kéo di chuyển cửa sổ" class="bg-blue-900 text-white px-3 md:px-4 py-2 flex flex-wrap lg:flex-nowrap items-center gap-x-2 gap-y-1.5 flex-none cursor-move select-none" style="padding-top: max(0.5rem, env(safe-area-inset-top));">
                <div class="order-1 flex-1 flex items-center gap-2 min-w-0">
                    <span class="font-extrabold text-sm truncate">${ga.tenFile}</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold border ${uiChung.mauBadge} flex-none">${uiChung.nhan}</span>
                </div>
                <button type="button" onclick="dongModalXemGiaoAnSDB()" title="Đóng" aria-label="Đóng" class="order-2 lg:order-3 flex-none w-9 h-9 inline-flex items-center justify-center rounded-full bg-white/15 hover:bg-white/30 text-white text-2xl font-bold leading-none cursor-pointer">&times;</button>
                <div class="order-3 lg:order-2 w-full lg:w-auto min-w-0 flex items-center gap-1.5 md:gap-2 flex-nowrap overflow-x-auto lg:overflow-visible lg:justify-end [scrollbar-width:none] [&>*]:flex-none [&>*]:whitespace-nowrap">
                    <div class="inline-flex rounded overflow-hidden border border-white/25 bg-white/10">
                        <button type="button" id="btnCheDoXemBaiGA" onclick="chuyenCheDoXemGiaoAnGA('bai_hoc')" class="px-2.5 py-1 text-xs font-bold transition cursor-pointer bg-white text-blue-900" title="Hiển thị nội dung và tự động cuộn tới đúng bài học">📄 Xem đúng bài</button>
                        <button type="button" id="btnCheDoXemDriveGA" onclick="chuyenCheDoXemGiaoAnGA('drive')" class="px-2.5 py-1 text-xs font-bold transition cursor-pointer text-white hover:bg-white/15" title="Chuyển sang trình xem Google Drive">☁️ Xem trên Drive</button>
                    </div>
                    <select id="chonTyLeXemGA" onchange="datTyLeXemGiaoAnGA(this.value)" title="Thu nhỏ khung xem khi tài liệu hoặc trang ngang bị che mép phải" class="px-2 py-1 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded transition cursor-pointer outline-none">
                        <option value="1" class="text-slate-900">100%</option>
                        <option value="0.85" class="text-slate-900">85%</option>
                        <option value="0.75" class="text-slate-900">75%</option>
                        <option value="0.65" class="text-slate-900">65%</option>
                    </select>
                    <button type="button" id="btnAnHienCotDuyetGA" onclick="chuyenDoiAnHienCotDuyetGA()" class="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded transition cursor-pointer hidden lg:inline-flex items-center">⇥ Ẩn bảng duyệt</button>
                    <button type="button" id="btnToanManHinhGA" onclick="chuyenDoiToanManHinhModalGA()" class="hidden md:inline-block px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded transition cursor-pointer">🗗 Thu gọn</button>
                    <button type="button" onclick="taiXuongGiaoAnKhongMoTab('${String(ga.fileId || '').replace(/'/g, "\\'")}')" class="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded transition inline-flex items-center gap-1 cursor-pointer">⬇ Tải xuống</button>
                    ${(laNguoiTai || coQuyenDuyet) ? `<a href="${urlMoTab}" target="_blank" rel="noopener" class="px-2.5 py-1 bg-white/15 hover:bg-white/25 text-white text-xs font-bold rounded transition">Mở tab mới</a>` : ''}
                </div>
            </div>
            <div class="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
                <div class="flex-none h-[72dvh] lg:flex-1 lg:h-full min-w-0 bg-slate-100 border-b lg:border-b-0 lg:border-r border-slate-300 relative overflow-hidden">
                    <div id="vungXemDriveGA" class="w-full h-full relative">
                        ${(!laNguoiTai && !coQuyenDuyet) ? `<div class="absolute top-2.5 right-4 w-11 h-11 z-20 rounded-md select-none cursor-not-allowed" style="background-color: transparent;" title="Đã khóa mở cửa sổ ngoài ở chế độ chỉ xem"></div>` : ''}
                        <iframe id="iframeXemGiaoAnGA" src="${urlPreview}" class="w-full h-full border-0" allow="autoplay"></iframe>
                    </div>
                    <div id="vungXemBaiHocGA" class="hidden w-full h-full flex flex-col bg-slate-200/80">
                        <div id="thanhDinhViBaiGA" class="bg-white border-b border-slate-300 px-3 py-2 flex flex-wrap items-center justify-between gap-2 flex-none shadow-xs">
                            <div id="nhanDinhViBaiGA" class="text-xs font-bold text-slate-700 flex items-center gap-1.5 flex-wrap"></div>
                            <div class="flex items-center gap-1.5 flex-none flex-wrap">
                                <div id="cumDieuHuongKetQuaGA" class="hidden items-center gap-1 bg-amber-50 border border-amber-300 rounded px-1.5 py-0.5 text-[11px] font-bold text-amber-900">
                                    <button type="button" onclick="nhayDenKetQuaTimKiemGA(-1)" class="px-1 hover:bg-amber-200 rounded cursor-pointer" title="Kết quả trước">↑</button>
                                    <span id="chiSoKetQuaGA">1/1</span>
                                    <button type="button" onclick="nhayDenKetQuaTimKiemGA(1)" class="px-1 hover:bg-amber-200 rounded cursor-pointer" title="Kết quả tiếp theo">↓</button>
                                </div>
                                <input type="text" id="inpTimTrongGiaoAnGA" placeholder="Tìm tên bài trong giáo án..." onkeydown="if(event.key==='Enter'){event.preventDefault(); timKiemThuCongTrongGiaoAnGA(true);}" class="border border-slate-300 rounded px-2 py-1 text-xs outline-none focus:border-blue-500 w-40 md:w-52">
                                <button type="button" onclick="timKiemThuCongTrongGiaoAnGA(false)" class="px-2.5 py-1 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded cursor-pointer">Tìm</button>
                                <button type="button" id="btnTimTiepGA" onclick="timTiepTrongGiaoAnGA()" class="hidden px-2.5 py-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded cursor-pointer shadow-xs" title="Chuyển tới vị trí phù hợp tiếp theo">Tìm tiếp ↓</button>
                            </div>
                        </div>
                        <div id="canhBaoSuaLoiPdfAoGA" class="hidden bg-amber-50 border-b border-amber-300 px-3 py-1.5 text-[11px] text-amber-950 flex items-center justify-between gap-2 flex-wrap flex-none"></div>
                        <div id="khungCuonNoiDungGA" class="flex-1 overflow-y-auto p-3 md:p-5 scroll-smooth">
                            <div id="noiDungBaiHocZoomGA" class="mx-auto max-w-[850px]"></div>
                        </div>
                    </div>
                </div>
                <div id="cotThongTinDuyetGA" class="w-full lg:w-[320px] xl:w-[350px] flex-none lg:h-full overflow-hidden pb-12 lg:pb-0 bg-slate-50 flex flex-col">
                    <div id="vungCuonCotDuyetGA" class="flex-1 min-h-0 overflow-y-auto p-2 flex flex-col justify-between">
                    <div>
                        <div class="bg-white p-1.5 rounded border border-slate-200 text-[11px] space-y-0.5 mb-1.5">
                            <div><span class="font-bold text-slate-600">Giáo viên:</span> <span class="font-extrabold text-blue-900">${ga.tenGV || ga.maGV}</span></div>
                            <div><span class="font-bold text-slate-600">Tuần học:</span> <span class="font-bold">Tuần ${ga.tuan}</span></div>
                            <div><span class="font-bold text-slate-600">Cập nhật:</span> <span>${window.dinhDangThoiGianGA(ga.ngaySua || ga.ngayTai || '')}</span></div>
                            ${ga.nguoiDuyet ? `<div><span class="font-bold text-slate-600">Người duyệt:</span> <span>${ga.nguoiDuyet} (${window.dinhDangThoiGianGA(ga.ngayDuyet || '')})</span></div>` : ''}
                        </div>
                        <div class="text-xs font-extrabold text-slate-800 uppercase mb-1">Danh sách môn theo phân công:</div>
                        ${htmlNutNhanhBGH}
                        <div class="space-y-1">${htmlDanhSachMon}</div>
                        ${htmlKhungAiDuyet}
                        ${htmlKhuVucDuyet}
                    </div>
                    ${htmlNutNguoiTai}
                    </div>
                    ${htmlThanhNutCoDinhDuyet}
                </div>
            </div>
        </div>`;
    document.body.appendChild(modal);
    modal.querySelectorAll('textarea.inp-nx-mon-ga').forEach(el => {
        el.style.height = 'auto';
        el.style.height = el.scrollHeight + 'px';
    });

    _trangThaiTimKiemGA = {
        ketQua: [],
        viTriHienTai: -1,
        cheDoHienTai: (monFocus || (thongTinBai && thongTinBai.tenBai)) ? 'bai_hoc' : 'drive',
        thongTinBai: {
            mon: monFocus || '',
            tenBai: (thongTinBai && thongTinBai.tenBai) ? String(thongTinBai.tenBai).trim() : '',
            tietPPCT: (thongTinBai && thongTinBai.tietPPCT) ? String(thongTinBai.tietPPCT).trim() : '',
            lop: (thongTinBai && thongTinBai.lop) ? String(thongTinBai.lop).trim() : ''
        },
        fileId: ga.fileId || ''
    };
    window.chuyenCheDoXemGiaoAnGA(_trangThaiTimKiemGA.cheDoHienTai);
    if (typeof window.hienThiTheoDoiLoiCuTheoFileGA === 'function') {
        window.hienThiTheoDoiLoiCuTheoFileGA(ga.fileId || '');
    }

    // Kích hoạt kéo di chuyển Modal bằng thanh tiêu đề
    const boxGA = document.getElementById('khungNoiDungModalGA');
    const headerGA = document.getElementById('tieuDeKeoModalGA');
    const iframeGA = modal.querySelector('iframe');
    if (boxGA && headerGA) {
        let dangKeo = false, startX = 0, startY = 0, offsetX = 0, offsetY = 0;

        headerGA.addEventListener('mousedown', (e) => {
            if (e.button !== 0 || e.target.closest('button, a')) return;
            if (boxGA.getAttribute('data-fullscreen') === 'true') return;
            dangKeo = true;
            const match = boxGA.style.transform.match(/translate\(([-\d.]+)px,\s*([-\d.]+)px\)/);
            offsetX = match ? parseFloat(match[1]) : 0;
            offsetY = match ? parseFloat(match[2]) : 0;
            startX = e.clientX - offsetX;
            startY = e.clientY - offsetY;
            if (iframeGA) iframeGA.style.pointerEvents = 'none';
        });

        const onMouseMove = (e) => {
            if (!dangKeo) return;
            offsetX = e.clientX - startX;
            offsetY = e.clientY - startY;
            boxGA.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
        };

        const onMouseUp = () => {
            if (!dangKeo) return;
            dangKeo = false;
            if (iframeGA) iframeGA.style.pointerEvents = '';
        };

        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
        _cleanupDragModalGA = () => {
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };
    }
};

window.chonNhanhTrangThaiTatCaMonGA = function(trangThai) {
    document.querySelectorAll('#modalXemDuyetGiaoAn [data-ga-mon-row]').forEach(row => {
        let radio = row.querySelector(`input[type="radio"][value="${trangThai}"]`);
        if (radio) radio.checked = true;
    });
};

window.luuPheDuyetGiaoAn = async function(giaoAnId) {
    if (typeof window.coQuyenDuyetGiaoAn !== 'function' || !window.coQuyenDuyetGiaoAn()) {
        alert('Bạn không có quyền phê duyệt giáo án!');
        return;
    }
    let chiTietMon = {};
    document.querySelectorAll('#modalXemDuyetGiaoAn [data-ga-mon-row]').forEach(row => {
        let mon = row.getAttribute('data-ga-mon-row');
        let checked = row.querySelector('input[type="radio"]:checked');
        let nxInp = row.querySelector('.inp-nx-mon-ga');
        if (mon) {
            chiTietMon[mon] = {
                trangThai: checked ? checked.value : 'CHO_DUYET',
                nhanXet: nxInp ? nxInp.value.trim() : ''
            };
        }
    });

    let gaHienTai = (window.duLieuGiaoAnToanCuc || []).find(g => g.id === giaoAnId);
    let coCanSua = Object.values(chiTietMon).some(ct => ct && ct.trangThai === 'CAN_SUA');
    if ((!window._neoLoiVuaTaoTheoIdGA || !window._neoLoiVuaTaoTheoIdGA[giaoAnId]) && gaHienTai && window._ketQuaAiHienTaiGA && window._giaoAnDangDuyetIdGA === giaoAnId && typeof window.luuNeoLichSuLoiGA === 'function') {
        window.luuNeoLichSuLoiGA(gaHienTai, window._ketQuaAiHienTaiGA, window.trichXuatTextGiaoAnChoAIGA(gaHienTai.fileId));
    }
    let daTaoNeoTrongPhien = !!(window._neoLoiVuaTaoTheoIdGA && Array.isArray(window._neoLoiVuaTaoTheoIdGA[giaoAnId]));
    let neoTrongPhien = daTaoNeoTrongPhien ? window._neoLoiVuaTaoTheoIdGA[giaoAnId] : null;
    if ((coCanSua || (neoTrongPhien && neoTrongPhien.length > 0)) && gaHienTai) {
        let neoLoi = daTaoNeoTrongPhien ? neoTrongPhien : null;
        if (!daTaoNeoTrongPhien) {
            try {
                let raw = localStorage.getItem('AI_DUYET_GA_ANCHORS_V1');
                let map = raw ? JSON.parse(raw) : {};
                let rec = map[window.taoKhoaLichSuLoiGA(gaHienTai)];
                if (rec && Array.isArray(rec.dsLoi) && rec.dsLoi.length > 0) neoLoi = rec.dsLoi;
            } catch (e) {}
            if (!neoLoi && gaHienTai.chiTietMon && Array.isArray(gaHienTai.chiTietMon._neoLoiAI)) {
                neoLoi = gaHienTai.chiTietMon._neoLoiAI;
            }
        }
        if (neoLoi && neoLoi.length > 0) {
            chiTietMon._neoLoiAI = neoLoi.slice(0, 12);
        }
    }
    let nhanXetChung = document.getElementById('txtNhanXetChungGA')?.value.trim() || '';
    let infoUser = window.layThongTinNguoiDangNhapGA();
    let btn = document.getElementById('btnLuuPheDuyetGA');
    let txtGoc = btn ? btn.innerHTML : 'Lưu Phê Duyệt';
    if (btn) { btn.disabled = true; btn.innerHTML = 'Đang lưu...'; }

    try {
        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'duyetGiaoAn',
                id: giaoAnId,
                chiTietMon: chiTietMon,
                nhanXetChung: nhanXetChung,
                nguoiDuyet: infoUser.tenGV || infoUser.email || 'Ban Giám Hiệu',
                emailTruyCap: infoUser.email || infoUser.maGV
            })
        }, 2, 30000);
        const kq = await phanHoi.json();

        if (kq && kq.trangThai === 'thanh_cong' && kq.giaoAn) {
            let idx = window.duLieuGiaoAnToanCuc.findIndex(g => g.id === kq.giaoAn.id);
            if (idx !== -1) window.duLieuGiaoAnToanCuc[idx] = kq.giaoAn;
            window.dongModalXemGiaoAnSDB();
            if (!document.getElementById('khungDuyetGiaoAn')?.classList.contains('hidden')) {
                window.ketXuatBangDuyetGiaoAn();
            }
            if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function' && !document.getElementById('khungSoDauBai')?.classList.contains('hidden')) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
        } else {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'Lỗi lưu phê duyệt.');
        }
    } catch (err) {
        alert('⚠️ Lỗi phê duyệt: ' + err.message);
        if (btn) { btn.disabled = false; btn.innerHTML = txtGoc; }
    }
};

window.moSuaOnlineGiaoAnGA = async function(fileId, tenFile) {
    if (!fileId) return;
    let infoUser = window.layThongTinNguoiDangNhapGA();
    let low = String(tenFile || '').toLowerCase();
    let urlSua = `https://docs.google.com/document/d/${encodeURIComponent(fileId)}/edit?rm=minimal`;
    if (/\.xlsx?$/.test(low)) {
        urlSua = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(fileId)}/edit?rm=minimal`;
    } else if (/\.pptx?$/.test(low)) {
        urlSua = `https://docs.google.com/presentation/d/${encodeURIComponent(fileId)}/edit?rm=minimal`;
    }

    let w = Math.max(820, Math.round((window.screen.availWidth || 1280) * 0.9));
    let h = Math.max(600, Math.round((window.screen.availHeight || 800) * 0.88));
    let left = Math.round(((window.screen.availWidth || 1280) - w) / 2);
    let top = Math.round(((window.screen.availHeight || 800) - h) / 2);
    let opts = `width=${w},height=${h},left=${left},top=${top},menubar=no,toolbar=no,location=yes,status=no,resizable=yes,scrollbars=yes`;
    let tabMoi = window.open('about:blank', 'suaGiaoAnOnlineGA', opts);
    let btn = document.getElementById('btnSuaOnlineGA');
    let txtGoc = btn ? btn.innerHTML : '✏️ Sửa online';
    if (btn) { btn.disabled = true; btn.innerHTML = 'Đang mở...'; }

    try {
        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'capQuyenSuaOnlineGiaoAn',
                fileId: fileId,
                emailTruyCap: infoUser.email || infoUser.maGV
            })
        }, 1, 20000);
        const kq = await phanHoi.json();
        if (!kq || kq.trangThai !== 'thanh_cong') {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'Không thể mở quyền chỉnh sửa trên Drive.');
        }
        if (tabMoi) tabMoi.location.href = urlSua;
        else window.open(urlSua, '_blank', 'noopener');
    } catch (e) {
        if (tabMoi) tabMoi.close();
        alert('⚠️ ' + e.message);
    } finally {
        if (btn) { btn.disabled = false; btn.innerHTML = txtGoc; }
    }
};

window.kichHoatDungChoTuanKhacGA = function(fileIdGoc, tenFileGoc, tuanGoc, maGV, tenGV) {
    let goiY = String((parseInt(tuanGoc, 10) || 1) + 1);
    let nhap = prompt(`Nhập số tuần muốn dùng chung giáo án "${tenFileGoc}"\n(VD: 14, 15 hoặc 14-16, tối đa tuần 52):`, goiY);
    if (!nhap) return;
    let tuanGocSo = parseInt(tuanGoc, 10) || 0;
    let dsTuan = [];
    let loiNhap = false;
    nhap.split(/[,;./\s]+/).map(s => s.trim()).filter(Boolean).forEach(part => {
        let mRange = part.match(/^(\d+)\s*[-–]\s*(\d+)$/);
        if (mRange) {
            let a = parseInt(mRange[1], 10);
            let b = parseInt(mRange[2], 10);
            if (a >= 1 && b <= 52 && a <= b && (b - a) <= 20) {
                for (let k = a; k <= b; k++) {
                    if (k !== tuanGocSo) dsTuan.push(k);
                }
            } else {
                loiNhap = true;
            }
        } else {
            let n = parseInt(part.replace(/\D/g, ''), 10);
            if (n >= 1 && n <= 52) {
                if (n !== tuanGocSo) dsTuan.push(n);
            } else if (!isNaN(n)) {
                loiNhap = true;
            }
        }
    });
    dsTuan = Array.from(new Set(dsTuan)).sort((a, b) => a - b);
    if (loiNhap || dsTuan.length === 0) {
        return alert('⚠️ Số tuần không hợp lệ (chỉ chấp nhận từ 1 đến 52, cách nhau dấu phẩy hoặc gạch nối như 14, 15 hoặc 14-16).');
    }
    window.dungLaiGiaoAnChoTuanGA(fileIdGoc, tenFileGoc, dsTuan, maGV, tenGV);
};

window.dungLaiGiaoAnChoTuanGA = async function(fileIdGoc, tenFileGoc, dsTuanDich, maGV, tenGV) {
    let modalChon = document.getElementById('modalChonNguonGiaoAnGA');
    if (modalChon) modalChon.remove();
    _nguCanhTaiLenGA = null;

    let thongBao = document.getElementById('thongBaoTaiGiaoAnDangChay');
    if (!thongBao) {
        thongBao = document.createElement('div');
        thongBao.id = 'thongBaoTaiGiaoAnDangChay';
        thongBao.className = 'fixed bottom-5 left-1/2 -translate-x-1/2 bg-blue-900 text-white px-5 py-3 rounded-xl shadow-2xl z-[10050] flex items-center gap-3 font-bold text-sm';
        document.body.appendChild(thongBao);
    }
    thongBao.innerHTML = `<div class="dong-ho-quay dhq-nho text-white"></div><span>Đang gắn giáo án cho Tuần ${dsTuanDich.join(', ')}...</span>`;
    thongBao.classList.remove('hidden');

    try {
        let dsMonTheoTuan = {};
        dsTuanDich.forEach(t => {
            dsMonTheoTuan[String(t)] = window.layDanhSachMonPhanCongCuaGvTheoTuan(maGV, t).map(x => x.mon);
        });
        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'dungLaiGiaoAnChoTuanKhac',
                namHoc: window.layNamHocHienTaiGA(),
                maGV: maGV,
                tenGV: tenGV,
                fileIdGoc: fileIdGoc,
                tenFileGoc: tenFileGoc,
                dsTuanDich: dsTuanDich,
                dsMonTheoTuan: dsMonTheoTuan,
                emailTruyCap: window.layThongTinNguoiDangNhapGA().email || maGV
            })
        }, 2, 30000);
        const kq = await phanHoi.json();

        if (kq && kq.trangThai === 'thanh_cong' && Array.isArray(kq.danhSachMoi)) {
            kq.danhSachMoi.forEach(gaMoi => {
                let idx = window.duLieuGiaoAnToanCuc.findIndex(g => g.id === gaMoi.id);
                if (idx !== -1) window.duLieuGiaoAnToanCuc[idx] = gaMoi;
                else window.duLieuGiaoAnToanCuc.push(gaMoi);
            });
            if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function' && !document.getElementById('khungSoDauBai')?.classList.contains('hidden')) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
            if (!document.getElementById('khungDuyetGiaoAn')?.classList.contains('hidden')) {
                window.napBoLocTuanDuyetGA();
                window.ketXuatBangDuyetGiaoAn();
            }
        } else {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'Không thể gắn giáo án cho tuần khác.');
        }
    } catch (err) {
        alert('⚠️ Lỗi dùng lại giáo án: ' + err.message);
    } finally {
        thongBao.classList.add('hidden');
    }
};

window.baoDaDieuChinhGiaoAn = async function(giaoAnId, monFocus = '') {
    let infoUser = window.layThongTinNguoiDangNhapGA();
    let btn = document.getElementById('btnBaoDaSuaGA');
    let txtGoc = btn ? btn.innerHTML : '✓ Đã điều chỉnh';
    if (btn) { btn.disabled = true; btn.innerHTML = 'Đang gửi...'; }

    try {
        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'baoDaSuaGiaoAn',
                id: giaoAnId,
                emailTruyCap: infoUser.email || infoUser.maGV
            })
        }, 2, 30000);
        const kq = await phanHoi.json();
        if (kq && kq.trangThai === 'thanh_cong' && kq.giaoAn) {
            let fId = kq.giaoAn.fileId;
            if (fId) {
                if (window.boNhoNoiDungGiaoAn) delete window.boNhoNoiDungGiaoAn[fId];
                if (window._boNhoPhanTichPdfGA) delete window._boNhoPhanTichPdfGA[fId];
                if (typeof window.xoaCacheNoiDungGA_IDB === 'function') window.xoaCacheNoiDungGA_IDB(fId);
            }
            let idx = window.duLieuGiaoAnToanCuc.findIndex(g => g.id === kq.giaoAn.id);
            if (idx !== -1) window.duLieuGiaoAnToanCuc[idx] = kq.giaoAn;
            if (document.getElementById('modalXemDuyetGiaoAn')) {
                let ttCu = _trangThaiTimKiemGA ? _trangThaiTimKiemGA.thongTinBai : null;
                window.moModalXemGiaoAnSDB(kq.giaoAn.id, monFocus, _dangMoModalCheDoDuyet, ttCu);
            }
            if (!document.getElementById('khungDuyetGiaoAn')?.classList.contains('hidden')) {
                window.ketXuatBangDuyetGiaoAn();
            }
            if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function' && !document.getElementById('khungSoDauBai')?.classList.contains('hidden')) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
        } else {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'Không thể cập nhật trạng thái.');
        }
    } catch (err) {
        alert('⚠️ Lỗi báo đã điều chỉnh: ' + err.message);
        if (btn) { btn.disabled = false; btn.innerHTML = txtGoc; }
    }
};

window.xoaGiaoAn1Cham = async function(giaoAnId) {
    if (!confirm('Bạn có chắc chắn muốn XÓA giáo án này? Tệp trên Google Drive cũng sẽ được chuyển vào thùng rác.')) return;
    let infoUser = window.layThongTinNguoiDangNhapGA();
    try {
        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'xoaGiaoAn',
                id: giaoAnId,
                emailTruyCap: infoUser.email || infoUser.maGV
            })
        }, 2, 30000);
        const kq = await phanHoi.json();
        if (kq && kq.trangThai === 'thanh_cong') {
            let gaXoa = (window.duLieuGiaoAnToanCuc || []).find(g => g.id === giaoAnId);
            if (gaXoa && gaXoa.fileId && window.boNhoNoiDungGiaoAn) {
                delete window.boNhoNoiDungGiaoAn[gaXoa.fileId];
                if (typeof window.xoaCacheNoiDungGA_IDB === 'function') window.xoaCacheNoiDungGA_IDB(gaXoa.fileId);
            }
            window.duLieuGiaoAnToanCuc = (window.duLieuGiaoAnToanCuc || []).filter(g => g.id !== giaoAnId);
            window.dongModalXemGiaoAnSDB();
            if (!document.getElementById('khungDuyetGiaoAn')?.classList.contains('hidden')) {
                window.ketXuatBangDuyetGiaoAn();
            }
            if (typeof thucThiKetXuatSoDauBaiLenLuoi === 'function' && !document.getElementById('khungSoDauBai')?.classList.contains('hidden')) {
                thucThiKetXuatSoDauBaiLenLuoi();
            }
        } else {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'Không thể xóa giáo án.');
        }
    } catch (err) {
        alert('⚠️ Lỗi xóa giáo án: ' + err.message);
    }
};


// =========================================================================
// 9. TRÌNH XEM ĐÚNG BÀI HỌC & TỰ ĐỘNG ĐỊNH VỊ BÀI DẠY TRONG GIÁO ÁN
// =========================================================================
window.chuanHoaChuoiTimBaiGA = function(str) {
    if (!str) return '';
    return String(str)
        .normalize('NFC')
        .toLowerCase()
        .replace(/[“”"'`’]/g, '')
        .replace(/[:;.,!?()\[\]\-–—\/]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
};

window.boDauTiengVietGA = function(str) {
    return String(str || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
};

window.tachTenBaiCotLoiGA = function(tenBai) {
    let s = window.chuanHoaChuoiTimBaiGA(tenBai);
    s = s.replace(/^bài\s*\d+[a-z]?\s*/i, '')
         .replace(/^tiết\s*\d+\s*/i, '')
         .replace(/^chủ\s*đề\s*\d+\s*/i, '')
         .replace(/tiết\s*\d+$/i, '')
         .replace(/t\d+$/i, '')
         .trim();
    return s;
};

window.chuyenCheDoXemGiaoAnGA = function(cheDo) {
    let vungDrive = document.getElementById('vungXemDriveGA');
    let vungBai = document.getElementById('vungXemBaiHocGA');
    let btnBai = document.getElementById('btnCheDoXemBaiGA');
    let btnDrive = document.getElementById('btnCheDoXemDriveGA');
    if (!vungDrive || !vungBai) return;

    _trangThaiTimKiemGA.cheDoHienTai = cheDo;

    if (cheDo === 'bai_hoc') {
        vungDrive.classList.add('hidden');
        vungBai.classList.remove('hidden');
        if (btnBai) btnBai.className = 'px-2.5 py-1 text-xs font-bold transition cursor-pointer bg-white text-blue-900';
        if (btnDrive) btnDrive.className = 'px-2.5 py-1 text-xs font-bold transition cursor-pointer text-white hover:bg-white/15';
        // Nếu người dùng vừa ở chế độ Xem/Sửa trên Drive rồi chuyển về PDF ảo -> xóa cache của fileId này để tải bản mới nhất vừa sửa
        if (_trangThaiTimKiemGA.daVaoCheDoDrive && _trangThaiTimKiemGA.fileId) {
            _trangThaiTimKiemGA.daVaoCheDoDrive = false;
            let fIdRefresh = _trangThaiTimKiemGA.fileId;
            if (window.boNhoNoiDungGiaoAn) delete window.boNhoNoiDungGiaoAn[fIdRefresh];
            if (window._boNhoPhanTichPdfGA) delete window._boNhoPhanTichPdfGA[fIdRefresh];
            if (typeof window.xoaCacheNoiDungGA_IDB === 'function') window.xoaCacheNoiDungGA_IDB(fIdRefresh);
            let noiDungWrap = document.getElementById('noiDungBaiHocZoomGA');
            if (noiDungWrap) {
                noiDungWrap.removeAttribute('data-loaded-file');
                noiDungWrap.removeAttribute('data-loai');
            }
        }
        window.taiVaHienThiNoiDungBaiHocGA(_trangThaiTimKiemGA.fileId, _trangThaiTimKiemGA.thongTinBai);
    } else {
        _trangThaiTimKiemGA.daVaoCheDoDrive = true;
        vungBai.classList.add('hidden');
        vungDrive.classList.remove('hidden');
        if (btnDrive) btnDrive.className = 'px-2.5 py-1 text-xs font-bold transition cursor-pointer bg-white text-blue-900';
        if (btnBai) btnBai.className = 'px-2.5 py-1 text-xs font-bold transition cursor-pointer text-white hover:bg-white/15';
    }
    let selZoom = document.getElementById('chonTyLeXemGA');
    if (selZoom) window.datTyLeXemGiaoAnGA(selZoom.value);
};

window._dangTaiNoiDungGAPromises = window._dangTaiNoiDungGAPromises || {};

window.moDbNoiDungGA = function() {
    return new Promise((resolve) => {
        if (typeof indexedDB === 'undefined') return resolve(null);
        try {
            const req = indexedDB.open('GiaoAnCacheDB_v1', 1);
            req.onupgradeneeded = (e) => {
                const db = e.target.result;
                if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
    });
};

window.docCacheNoiDungGA_IDB = async function(fileId) {
    const db = await window.moDbNoiDungGA();
    if (!db) return null;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction('files', 'readonly');
            const req = tx.objectStore('files').get(String(fileId));
            req.onsuccess = () => resolve(req.result || null);
            req.onerror = () => resolve(null);
        } catch (e) { resolve(null); }
    });
};

window.luuCacheNoiDungGA_IDB = async function(fileId, data) {
    const db = await window.moDbNoiDungGA();
    if (!db) return;
    try {
        const tx = db.transaction('files', 'readwrite');
        const store = tx.objectStore('files');
        store.put({ ...data, _cachedAt: Date.now() }, String(fileId));

        // Giữ tối đa 10 giáo án gần nhất để tránh đầy bộ nhớ khi sang nhiều tuần mới
        const keysReq = store.getAllKeys();
        keysReq.onsuccess = () => {
            const keys = keysReq.result || [];
            if (keys.length <= 10) return;
            const allReq = store.getAll();
            allReq.onsuccess = () => {
                const items = (allReq.result || []).map((val, idx) => ({
                    key: keys[idx],
                    ts: (val && val._cachedAt) ? val._cachedAt : 0
                })).sort((a, b) => b.ts - a.ts);
                items.slice(10).forEach(old => {
                    try { store.delete(old.key); } catch (eDel) {}
                });
            };
        };
    } catch (e) {}
};

window.xoaCacheNoiDungGA_IDB = async function(fileId) {
    const db = await window.moDbNoiDungGA();
    if (!db) return;
    try {
        const tx = db.transaction('files', 'readwrite');
        if (fileId) tx.objectStore('files').delete(String(fileId));
        else tx.objectStore('files').clear();
    } catch (e) {}
};

window.napThuVienPdfJsGA = function() {
    if (typeof pdfjsLib !== 'undefined') return Promise.resolve();
    if (window._promisePdfJsLibGA) return window._promisePdfJsLibGA;
    window._promisePdfJsLibGA = new Promise((resolve, reject) => {
        const sc = document.createElement('script');
        sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
        sc.onload = () => {
            if (typeof pdfjsLib !== 'undefined') {
                pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            }
            resolve();
        };
        sc.onerror = reject;
        document.head.appendChild(sc);
    });
    return window._promisePdfJsLibGA;
};

window.luuVaoBoNhoNoiDungGA = function(fileId, data) {
    if (!fileId || !data) return;
    window.boNhoNoiDungGiaoAn = window.boNhoNoiDungGiaoAn || {};
    delete window.boNhoNoiDungGiaoAn[fileId];
    let keys = Object.keys(window.boNhoNoiDungGiaoAn);
    while (keys.length >= 3) {
        let oldestKey = keys.shift();
        delete window.boNhoNoiDungGiaoAn[oldestKey];
    }
    window.boNhoNoiDungGiaoAn[fileId] = data;
};

window.taiTruocNoiDungGiaoAnGA = function(fileId) {
    if (!fileId || typeof CAU_HINH_FRONTEND === 'undefined' || !CAU_HINH_FRONTEND.URL_API_MAY_CHU) return Promise.resolve(null);
    if (window.boNhoNoiDungGiaoAn[fileId]) return Promise.resolve(window.boNhoNoiDungGiaoAn[fileId]);
    if (window._dangTaiNoiDungGAPromises[fileId]) return window._dangTaiNoiDungGAPromises[fileId];

    window._dangTaiNoiDungGAPromises[fileId] = (async () => {
        try {
            let cached = await window.docCacheNoiDungGA_IDB(fileId);
            if (cached && cached.trangThai === 'thanh_cong') {
                window.luuVaoBoNhoNoiDungGA(fileId, cached);
                if (cached.loai === 'pdf_base64') window.napThuVienPdfJsGA();
                return cached;
            }
            let url = `${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layNoiDungGiaoAnChiTiet&fileId=${encodeURIComponent(fileId)}`;
            const phanHoi = await fetchVoiCoCheThuLai(url, {}, 2, 45000);
            const data = await phanHoi.json();
            if (data && data.trangThai === 'thanh_cong') {
                window.luuVaoBoNhoNoiDungGA(fileId, data);
                window.luuCacheNoiDungGA_IDB(fileId, data);
                if (data.loai === 'pdf_base64') window.napThuVienPdfJsGA();
            }
            return data;
        } catch (e) {
            return { trangThai: 'loi', thongBao: e.message };
        } finally {
            delete window._dangTaiNoiDungGAPromises[fileId];
        }
    })();

    return window._dangTaiNoiDungGAPromises[fileId];
};

window.taiVaHienThiNoiDungBaiHocGA = async function(fileId, thongTinBai) {
    let noiDungWrap = document.getElementById('noiDungBaiHocZoomGA');
    let nhanEl = document.getElementById('nhanDinhViBaiGA');
    if (!noiDungWrap) return;

    let monTxt = thongTinBai && thongTinBai.mon ? thongTinBai.mon : '';
    let baiTxt = thongTinBai && thongTinBai.tenBai ? thongTinBai.tenBai : '';
    let tietTxt = thongTinBai && thongTinBai.tietPPCT ? thongTinBai.tietPPCT : '';

    if (nhanEl) {
        let moTa = [];
        if (monTxt) moTa.push(`<span class="px-2 py-0.5 rounded bg-blue-100 text-blue-900">Môn: ${monTxt}</span>`);
        if (tietTxt) moTa.push(`<span class="px-2 py-0.5 rounded bg-slate-100 text-slate-800">PPCT: ${tietTxt}</span>`);
        if (baiTxt) moTa.push(`<span class="text-slate-900 truncate max-w-[320px]" title="${baiTxt.replace(/"/g, '&quot;')}">${baiTxt}</span>`);
        nhanEl.innerHTML = moTa.length > 0 ? moTa.join(' ') : '<span>Xem nội dung giáo án</span>';
    }

    let inpTim = document.getElementById('inpTimTrongGiaoAnGA');
    if (inpTim && !inpTim.value && (baiTxt || monTxt)) {
        inpTim.value = baiTxt || monTxt;
    }

    if (!fileId) {
        window.chuyenCheDoXemGiaoAnGA('drive');
        return;
    }

    if (noiDungWrap.getAttribute('data-loaded-file') === fileId) {
        if (noiDungWrap.getAttribute('data-loai') === 'pdf') {
            window.dinhViTrangPdfDaTaiGA(monTxt, baiTxt, tietTxt);
        } else {
            window.dinhViVaCuonDenBaiGA(monTxt, baiTxt, tietTxt);
        }
        if (typeof window.hienThiTheoDoiLoiCuTheoFileGA === 'function') window.hienThiTheoDoiLoiCuTheoFileGA(fileId);
        return;
    }

    let data = window.boNhoNoiDungGiaoAn[fileId];
    if (!data) {
        noiDungWrap.innerHTML = `<div class="bg-white rounded-lg shadow p-10 text-center text-slate-600 font-bold">
            <div class="dong-ho-quay dhq-lon text-blue-700 mx-auto mb-3"></div>
            <p class="text-sm text-blue-900">Đang trích xuất nội dung giáo án và định vị đúng bài dạy...</p>
            <p class="text-xs text-slate-400 font-normal mt-1">Lần mở tiếp theo cùng giáo án tuần sẽ hiển thị tức thì.</p>
        </div>`;
        data = await window.taiTruocNoiDungGiaoAnGA(fileId);
    }

    // Kiểm tra modal còn mở không
    if (!document.getElementById('modalXemDuyetGiaoAn')) return;

    if (!data || data.trangThai !== 'thanh_cong') {
        if (data && data.loai === 'drive_preview') {
            window.chuyenCheDoXemGiaoAnGA('drive');
            return;
        }
        noiDungWrap.innerHTML = `<div class="bg-white rounded-lg shadow p-6 text-center space-y-3">
            <p class="text-sm font-bold text-amber-800">⚠️ ${(data && data.thongBao) ? data.thongBao : 'Không thể trích xuất trực tiếp định dạng tệp này.'}</p>
            <button type="button" onclick="chuyenCheDoXemGiaoAnGA('drive')" class="px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-xs font-bold rounded shadow cursor-pointer">Mở trình xem Google Drive</button>
        </div>`;
        return;
    }

    if (data.loai === 'html') {
        noiDungWrap.setAttribute('data-loaded-file', fileId);
        noiDungWrap.setAttribute('data-loai', 'html');
        noiDungWrap.innerHTML = `
            <style>
                .ga-paper { background: #fff; padding: 28px 34px; border-radius: 6px; box-shadow: 0 2px 10px rgba(0,0,0,0.08); font-family: "Times New Roman", Georgia, serif; font-size: 15px; line-height: 1.55; color: #1e293b; }
                .ga-paper .ga-h2 { font-size: 18px; font-weight: 800; color: #1e3a8a; margin: 14px 0 6px; text-transform: uppercase; }
                .ga-paper .ga-h3 { font-size: 16.5px; font-weight: 700; color: #1e40af; margin: 12px 0 5px; }
                .ga-paper .ga-h4 { font-size: 15.5px; font-weight: 700; color: #0f172a; margin: 10px 0 4px; }
                .ga-paper .ga-p { margin: 4px 0; }
                .ga-paper .ga-p-empty { margin: 2px 0; line-height: 0.7; }
                .ga-paper .ga-table-wrap { width: 100%; overflow-x: auto; margin: 10px 0; }
                .ga-paper .ga-doc-table { width: 100%; border-collapse: collapse; font-size: 14px; }
                .ga-paper .ga-doc-table th, .ga-paper .ga-doc-table td { border: 1px solid #94a3b8; padding: 6px 8px; vertical-align: top; text-align: left; }
                .ga-paper .ga-doc-table th { background: #f1f5f9; font-weight: 700; }
                .ga-match-active { background-color: #fef08a !important; outline: 2px solid #eab308; border-radius: 4px; padding: 2px 4px; scroll-margin-top: 18px; }
                .ga-match-other { background-color: #fef9c3 !important; border-left: 3px solid #f59e0b; padding-left: 4px; scroll-margin-top: 18px; }
            </style>
            <div id="gaHtmlDocumentBody" class="ga-paper">${data.noiDungHtml || '<p class="italic text-slate-500">Tệp giáo án trống.</p>'}</div>`;
        window.dinhViVaCuonDenBaiGA(monTxt, baiTxt, tietTxt);
    } else if (data.loai === 'pdf_base64') {
        noiDungWrap.setAttribute('data-loaded-file', fileId);
        noiDungWrap.setAttribute('data-loai', 'pdf');
        await window.hienThiVaDinhViPdfGA(noiDungWrap, data.base64, monTxt, baiTxt, tietTxt);
    }
    if (typeof window.hienThiTheoDoiLoiCuTheoFileGA === 'function') {
        window.hienThiTheoDoiLoiCuTheoFileGA(fileId);
    }
};

window.laDongTieuDeBaiDayGA = function(el, rawText) {
    if (!el || !rawText) return false;
    let raw = String(rawText).trim();
    if (raw.length < 2 || raw.length > 180) return false;

    let low = raw.normalize('NFC').toLowerCase();
    // Loại trừ các dòng nội dung thân bài (hoạt động, lời thoại GV/HS, gạch đầu dòng...)
    if (/^(hoạt động|khởi động|khám phá|luyện tập|thực hành|vận dụng|củng cố|dặn dò|mục tiêu|yêu cầu cần đạt|đồ dùng|chuẩn bị|gv\s*:|hs\s*:|giáo viên\s*:|học sinh\s*:|[-+*•]\s)/i.test(low)) {
        if (!/^(bài|tên bài|chủ đề)\b/i.test(low)) return false;
    }

    let tag = el.tagName;
    if (tag === 'H2' || tag === 'H3' || tag === 'H4') return true;

    // Dòng có tiền tố đầu bài chuẩn (Bài X:, Tên bài:, Chủ đề:, Tiết X:, Môn:)
    if (/^(bài\s*\d*|tên bài|bài học|chủ đề|tiết\s*\d+|môn(\s+học)?\s*:)/i.test(low)) return true;

    // Dòng viết HOA toàn bộ (thường là tên bài hoặc tên môn trong giáo án)
    let lettersOnly = raw.replace(/[^\p{L}]/gu, '');
    if (lettersOnly.length >= 4 && raw === raw.toUpperCase() && raw !== raw.toLowerCase()) return true;

    // Thẻ <p> hoặc <th>/<td> in đậm phần lớn nội dung (tên đầu bài in đậm)
    let boldEls = el.querySelectorAll('strong, b');
    if (boldEls.length > 0) {
        let boldLen = 0;
        boldEls.forEach(b => { boldLen += (b.innerText || b.textContent || '').trim().length; });
        if (boldLen >= raw.length * 0.55) return true;
    }

    if (tag === 'TH') return true;
    return false;
};

window.dinhViVaCuonDenBaiGA = function(monTxt, baiTxt, tietTxt, chiTimTieuDe = true) {
    let bodyEl = document.getElementById('gaHtmlDocumentBody');
    if (!bodyEl) return;

    bodyEl.querySelectorAll('.ga-match-active, .ga-match-other').forEach(el => {
        el.classList.remove('ga-match-active', 'ga-match-other');
    });

    let blocks = Array.from(bodyEl.querySelectorAll('h2, h3, h4, p, td, th'));
    if (blocks.length === 0) return;

    let monChuan = window.chuanHoaChuoiTimBaiGA(monTxt);
    let monKhongDau = window.boDauTiengVietGA(monChuan);
    let monRutGon = monChuan.replace(/[0-9()]/g, '').trim();
    let baiChuan = window.chuanHoaChuoiTimBaiGA(baiTxt);
    let baiCotLoi = window.tachTenBaiCotLoiGA(baiTxt);
    let baiCotLoiKD = window.boDauTiengVietGA(baiCotLoi);
    let tuBai = baiCotLoi.split(' ').filter(w => w.length >= 2);
    let tietSo = String(tietTxt || '').replace(/\D/g, '');
    let mTietBai = String(baiTxt || '').match(/(?:\(\s*(?:tiết|t)\s*(\d+)(?:\s*[,\-&]\s*\d+)*\s*\)|(?:tiết|t)\s*(\d+)\s*$)/i);
    let tietTrongTenBai = mTietBai ? (mTietBai[1] || mTietBai[2] || '') : '';

    let normBlocks = blocks.map(el => {
        let raw = (el.innerText || el.textContent || '').trim();
        let chuan = window.chuanHoaChuoiTimBaiGA(raw);
        let laTieuDe = window.laDongTieuDeBaiDayGA(el, raw);
        return { el: el, raw: raw, chuan: chuan, kd: window.boDauTiengVietGA(chuan), laTieuDe: laTieuDe };
    });

    const chamDiem = (batBuocTieuDe) => {
        let ds = [];
        for (let i = 0; i < normBlocks.length; i++) {
            let b = normBlocks[i];
            if (!b.chuan || b.chuan.length < 2) continue;
            if (batBuocTieuDe && !b.laTieuDe) continue;

            // Ghép thêm 1-2 dòng tiêu đề kế tiếp phòng trường hợp tên bài bị xuống dòng (VD: TIẾT 56: BÀI 24: ... / CỦA PHÉP CỘNG (TIẾT 1))
            let gopChuan = b.chuan;
            let gopKD = b.kd;
            if (i + 1 < normBlocks.length && normBlocks[i + 1].laTieuDe && normBlocks[i + 1].raw.length <= 160) {
                gopChuan += ' ' + normBlocks[i + 1].chuan;
                gopKD += ' ' + normBlocks[i + 1].kd;
                if (i + 2 < normBlocks.length && normBlocks[i + 2].laTieuDe && normBlocks[i + 2].raw.length <= 120) {
                    gopChuan += ' ' + normBlocks[i + 2].chuan;
                    gopKD += ' ' + normBlocks[i + 2].kd;
                }
            }

            let diem = 0;
            if (baiChuan && b.chuan.includes(baiChuan)) {
                diem += 140;
            } else if (baiChuan && gopChuan.includes(baiChuan)) {
                diem += 130;
            } else if (baiCotLoi && baiCotLoi.length >= 5 && b.chuan.includes(baiCotLoi)) {
                diem += 100;
            } else if (baiCotLoi && baiCotLoi.length >= 5 && gopChuan.includes(baiCotLoi)) {
                diem += 95;
            } else if (baiCotLoiKD && baiCotLoiKD.length >= 5 && gopKD.includes(baiCotLoiKD)) {
                diem += 85;
            } else if (tuBai.length >= 2) {
                let soTuKhop = tuBai.filter(w => gopChuan.includes(w)).length;
                let tyLe = soTuKhop / tuBai.length;
                if (tyLe >= 0.75) diem += Math.round(tyLe * 70);
            }

            // Nếu khớp trực tiếp Tiết PPCT (VD: "Tiết 56: Bài 24: ...") ở ngay dòng đầu bài
            let khopTietPPCT = !!(tietSo && new RegExp('\\btiet\\s*' + tietSo + '\\b').test(b.kd));
            if (khopTietPPCT) {
                diem += (diem > 0 ? 90 : 75);
            }

            // Kiểm tra ngữ cảnh Môn học tại chính block hoặc 15 block liền trước
            let khopMonGan = false;
            if (monChuan) {
                let startCtx = Math.max(0, i - 15);
                for (let j = i; j >= startCtx; j--) {
                    let ctx = normBlocks[j];
                    if (ctx.chuan.includes(monChuan) || (monRutGon && ctx.chuan.includes(monRutGon)) || (monKhongDau && ctx.kd.includes(monKhongDau))) {
                        khopMonGan = true;
                        break;
                    }
                }
            }

            if (diem > 0 && khopMonGan) diem += 55;
            if (diem === 0 && !baiCotLoi && monChuan && (b.chuan.includes(monChuan) || (monRutGon && b.chuan.includes(monRutGon)))) {
                diem += 45;
            }

            if (diem > 0) {
                let tag = b.el.tagName;
                if (b.laTieuDe) diem += 30;
                if (tag === 'H2' || tag === 'H3' || tag === 'H4') diem += 25;
                if (b.el.querySelector('strong, b')) diem += 15;
                if (/^(tiet\s*\d+|bai\s*\d+)/i.test(b.kd)) diem += 20;

                // Phân biệt chính xác Tiết 1 / Tiết 2 / T1 / T2 / Tiết 1,2 (hoặc Tiết PPCT) trong vùng đầu bài
                let vungDau = normBlocks.slice(Math.max(0, i - 2), Math.min(normBlocks.length, i + 3)).map(x => x.kd).join(' ');
                if (tietTrongTenBai) {
                    let reTietBai = new RegExp('\\b(?:tiet|t)\\s*' + tietTrongTenBai + '\\b');
                    let reTietGop = new RegExp('\\b(?:tiet|t)\\s*\\d+(?:\\s+\\d+)*\\s+' + tietTrongTenBai + '\\b');
                    if (reTietBai.test(gopKD) || reTietGop.test(gopKD) || reTietBai.test(vungDau) || reTietGop.test(vungDau)) {
                        diem += 75;
                    } else if (/\b(?:tiet|t)\s*\d+\b/.test(gopKD) && !khopTietPPCT) {
                        diem -= 60;
                    }
                }
                if (tietSo) {
                    let rePPCT = new RegExp('\\b(?:tiet|ppct)\\s*' + tietSo + '\\b');
                    if (!khopTietPPCT && rePPCT.test(vungDau)) {
                        diem += 55;
                    } else if (!khopTietPPCT && /\btiet\s*\d{2,3}\b/.test(b.kd)) {
                        diem -= 45;
                    }
                }
                let ctxNhayH = window._nguCanhNhayViTriGA;
                if (ctxNhayH && ctxNhayH.tiet) {
                    let reTietNhayH = new RegExp('\\b(?:tiet|ppct)\\s*(?:\\d+\\s*[+\\-&,]\\s*)*' + ctxNhayH.tiet + '\\b');
                    for (let kTH = i; kTH >= Math.max(0, i - 65); kTH--) {
                        if (/^(?:tiet|ppct)\s*\d+/i.test(normBlocks[kTH].kd)) {
                            if (reTietNhayH.test(normBlocks[kTH].kd)) diem += 140;
                            else diem -= 100;
                            break;
                        }
                    }
                }
                ds.push({ el: b.el, diem: diem, idx: i });
            }
        }
        return ds;
    };

    let ungVien = chamDiem(chiTimTieuDe);
    if (chiTimTieuDe && ungVien.length === 0) {
        // Dự phòng nhẹ nếu giáo án không in đậm/heading nhưng vẫn giới hạn chỉ xét dòng ngắn
        ungVien = chamDiem(false).filter(u => (u.el.innerText || '').trim().length <= 160);
    }

    // Sắp xếp ưu tiên điểm cao nhất (đúng môn + đúng tên đầu bài + đúng tiết) lên đầu để vị trí 1/N là chính xác nhất
    ungVien.sort((a, b) => b.diem - a.diem || a.idx - b.idx);
    let diemMax = ungVien.length > 0 ? ungVien[0].diem : 0;
    let ketQuaChon = ungVien.filter(u => u.diem >= Math.max(40, diemMax * 0.5)).slice(0, 20);
    let tapElChon = new Set(ketQuaChon.map(u => u.el));
    ketQuaChon = ketQuaChon.filter(u => {
        for (let other of tapElChon) {
            if (other !== u.el && u.el.contains(other)) return false;
        }
        return true;
    });

    _trangThaiTimKiemGA.ketQua = ketQuaChon.map(u => u.el);
    _trangThaiTimKiemGA.tuKhoaCu = baiTxt || monTxt || '';
    window.capNhatDieuHuongKetQuaGA();
    if (_trangThaiTimKiemGA.ketQua.length > 0) {
        window.nhayDenViTriCuTheGA(0);
    }
};

window.capNhatDieuHuongKetQuaGA = function() {
    let cum = document.getElementById('cumDieuHuongKetQuaGA');
    let chiSo = document.getElementById('chiSoKetQuaGA');
    let btnTimTiep = document.getElementById('btnTimTiepGA');
    let ds = _trangThaiTimKiemGA.ketQua || [];
    if (!cum || !chiSo) return;

    if (ds.length > 0) {
        cum.classList.remove('hidden');
        cum.classList.add('inline-flex');
        ds.forEach((el, i) => {
            if (el && el.classList) el.classList.add(i === 0 ? 'ga-match-active' : 'ga-match-other');
        });
        chiSo.innerText = `1/${ds.length}`;
        if (btnTimTiep) {
            if (ds.length > 1) btnTimTiep.classList.remove('hidden');
            else btnTimTiep.classList.add('hidden');
        }
    } else {
        cum.classList.add('hidden');
        cum.classList.remove('inline-flex');
        if (btnTimTiep) btnTimTiep.classList.add('hidden');
    }
};

window.nhayDenViTriCuTheGA = function(idx) {
    let ds = _trangThaiTimKiemGA.ketQua || [];
    if (ds.length === 0) return;
    let targetIdx = ((idx % ds.length) + ds.length) % ds.length;
    _trangThaiTimKiemGA.viTriHienTai = targetIdx;

    ds.forEach((el, i) => {
        if (!el || !el.classList) return;
        if (el.classList.contains('ga-pdf-highlight')) {
            el.style.backgroundColor = (i === targetIdx) ? 'rgba(250, 204, 21, 0.48)' : 'rgba(254, 240, 138, 0.35)';
            el.style.border = (i === targetIdx) ? '2px solid #eab308' : '1px dashed #f59e0b';
        } else {
            el.classList.remove('ga-match-active', 'ga-match-other');
            el.classList.add(i === targetIdx ? 'ga-match-active' : 'ga-match-other');
        }
    });

    let chiSo = document.getElementById('chiSoKetQuaGA');
    if (chiSo) chiSo.innerText = `${targetIdx + 1}/${ds.length}`;

    let targetEl = ds[targetIdx];
    if (targetEl) {
        window.cuonDenPhanTuTrongKhungGA(targetEl, true);
    }
};

window.cuonDenPhanTuTrongKhungGA = function(targetEl, smooth = true) {
    let khung = document.getElementById('khungCuonNoiDungGA');
    if (!khung || !targetEl) return;
    requestAnimationFrame(() => {
        let khungRect = khung.getBoundingClientRect();
        let elRect = targetEl.getBoundingClientRect();
        let offsetTrongKhung = (elRect.top - khungRect.top) + khung.scrollTop;
        let topDich = Math.max(0, offsetTrongKhung - Math.min(80, khung.clientHeight * 0.18));
        khung.scrollTo({ top: topDich, behavior: smooth ? 'smooth' : 'auto' });
    });
};

window.nhayDenKetQuaTimKiemGA = function(buoc) {
    let ds = _trangThaiTimKiemGA.ketQua || [];
    if (ds.length === 0) return;
    window.nhayDenViTriCuTheGA((_trangThaiTimKiemGA.viTriHienTai || 0) + buoc);
};

window.timKiemThuCongTrongGiaoAnGA = function(nhayTiepNeuTrung = false) {
    let tuKhoa = document.getElementById('inpTimTrongGiaoAnGA')?.value.trim() || '';
    if (!tuKhoa) return;
    let noiDungWrap = document.getElementById('noiDungBaiHocZoomGA');
    if (!noiDungWrap) return;

    if (nhayTiepNeuTrung && _trangThaiTimKiemGA.tuKhoaCu === tuKhoa && (_trangThaiTimKiemGA.ketQua || []).length > 1) {
        window.nhayDenKetQuaTimKiemGA(1);
        return;
    }

    _trangThaiTimKiemGA.tuKhoaCu = tuKhoa;

    if (noiDungWrap.getAttribute('data-loai') === 'pdf') {
        window.dinhViTrangPdfDaTaiGA('', tuKhoa, '', false);
        return;
    }

    window.dinhViVaCuonDenBaiGA('', tuKhoa, '', false);
};

window.timTiepTrongGiaoAnGA = function() {
    let tuKhoa = document.getElementById('inpTimTrongGiaoAnGA')?.value.trim() || '';
    let ds = _trangThaiTimKiemGA.ketQua || [];
    if (ds.length > 1 && (!tuKhoa || _trangThaiTimKiemGA.tuKhoaCu === tuKhoa)) {
        window.nhayDenKetQuaTimKiemGA(1);
    } else {
        window.timKiemThuCongTrongGiaoAnGA(true);
    }
};

window.trichXuatDongVanBanPdfGA = function(textContent, pageViewport) {
    let items = (textContent && textContent.items) ? textContent.items : [];
    if (items.length === 0) return [];

    // Chuyển từng item sang tọa độ viewport (top-down) và gom theo từng dòng ngang
    let mapped = [];
    for (let i = 0; i < items.length; i++) {
        let it = items[i];
        let str = String(it.str || '');
        if (!str) continue;
        let tx = pdfjsLib.Util.transform(pageViewport.transform, it.transform);
        let fontH = Math.hypot(tx[2], tx[3]) || Math.hypot(tx[0], tx[1]) || 12;
        let x = tx[4];
        let yBaseline = tx[5];
        let yTop = yBaseline - fontH;
        let w = (it.width || 0) * pageViewport.scale;
        mapped.push({ str: str, x: x, yTop: yTop, yBase: yBaseline, w: w, h: fontH });
    }

    // Sắp xếp từ trên xuống dưới, trái sang phải
    mapped.sort((a, b) => {
        if (Math.abs(a.yBase - b.yBase) > 5) return a.yBase - b.yBase;
        return a.x - b.x;
    });

    let lines = [];
    let curLine = null;
    let nguongTachCot = Math.max(8, pageViewport.width * 0.014);
    for (let it of mapped) {
        let gapNgang = curLine ? (it.x - curLine.xMax) : 0;
        let quaCotMoi = curLine && gapNgang > Math.max(nguongTachCot, curLine.h * 1.1);
        if (!curLine || Math.abs(it.yBase - curLine.yBase) > Math.max(5, curLine.h * 0.45) || quaCotMoi) {
            curLine = { yBase: it.yBase, yTop: it.yTop, h: it.h, xMin: it.x, xMax: it.x + it.w, text: it.str, items: [it] };
            lines.push(curLine);
        } else {
            let gap = it.x - curLine.xMax;
            let needSpace = gap > Math.max(1.5, curLine.h * 0.18) && !curLine.text.endsWith(' ') && !it.str.startsWith(' ');
            curLine.text += (needSpace ? ' ' : '') + it.str;
            curLine.xMin = Math.min(curLine.xMin, it.x);
            curLine.xMax = Math.max(curLine.xMax, it.x + it.w);
            curLine.yTop = Math.min(curLine.yTop, it.yTop);
            curLine.h = Math.max(curLine.h, it.h);
            curLine.items.push(it);
        }
    }

    return lines.map(ln => ({
        raw: ln.text.trim(),
        chuan: window.chuanHoaChuoiTimBaiGA(ln.text),
        kd: window.boDauTiengVietGA(window.chuanHoaChuoiTimBaiGA(ln.text)),
        topPct: Math.max(0, (ln.yTop / pageViewport.height) * 100),
        heightPct: Math.max(1.2, ((ln.h * 1.35) / pageViewport.height) * 100),
        leftPct: Math.max(0, ((ln.xMin - 4) / pageViewport.width) * 100),
        widthPct: Math.min(100, (((ln.xMax - ln.xMin) + 8) / pageViewport.width) * 100)
    })).filter(ln => ln.chuan.length > 0);
};

window.tinhDiemCacDongPdfGA = function(allPageLines, monTxt, baiTxt, tietTxt, chiTimTieuDe = true) {
    let monChuan = window.chuanHoaChuoiTimBaiGA(monTxt);
    let monKD = window.boDauTiengVietGA(monChuan);
    let monRutGon = monChuan.replace(/[0-9()]/g, '').trim();
    let baiChuan = window.chuanHoaChuoiTimBaiGA(baiTxt);
    let baiCotLoi = window.tachTenBaiCotLoiGA(baiTxt);
    let baiCotLoiKD = window.boDauTiengVietGA(baiCotLoi);
    let tuBai = baiCotLoi.split(' ').filter(w => w.length >= 2);
    let tietSo = String(tietTxt || '').replace(/\D/g, '');
    let mTietBai = String(baiTxt || '').match(/(?:\(\s*(?:tiết|t)\s*(\d+)(?:\s*[,\-&]\s*\d+)*\s*\)|(?:tiết|t)\s*(\d+)\s*$)/i);
    let tietTrongTenBai = mTietBai ? (mTietBai[1] || mTietBai[2] || '') : '';

    // Phẳng hóa toàn bộ các dòng kèm số trang để kiểm tra ngữ cảnh môn học xuyên trang
    let flat = [];
    allPageLines.forEach(pg => {
        pg.lines.forEach(ln => {
            let low = ln.raw.normalize('NFC').toLowerCase();
            let laThanBai = /^(hoạt động|khởi động|khám phá|luyện tập|thực hành|vận dụng|củng cố|dặn dò|mục tiêu|yêu cầu cần đạt|đồ dùng|chuẩn bị|gv\s*:|hs\s*:|giáo viên\s*:|học sinh\s*:|[-+*•]\s)/i.test(low) && !/^(bài|tên bài|chủ đề)\b/i.test(low);
            let laTieuDe = !laThanBai && ln.raw.length <= 180 && (
                /^(bài\s*\d*|tên bài|bài học|chủ đề|tiết\s*\d+|môn(\s+học)?\s*:)/i.test(low) ||
                (ln.raw.replace(/[^\p{L}]/gu, '').length >= 4 && ln.raw === ln.raw.toUpperCase() && ln.raw !== ln.raw.toLowerCase())
            );
            flat.push({ ...ln, pageNum: pg.pageNum, laTieuDe: laTieuDe });
        });
    });

    const cham = (batBuocTieuDe) => {
        let ds = [];
        for (let i = 0; i < flat.length; i++) {
            let b = flat[i];
            if (!b.chuan || b.chuan.length < 2) continue;
            if (batBuocTieuDe && !b.laTieuDe) continue;

            // Ghép thêm 1-2 dòng ngắn kế tiếp phòng tên bài xuống dòng trong PDF
            let gopChuan = b.chuan;
            let gopKD = b.kd;
            let gopSoDong = 1;
            if (i + 1 < flat.length && flat[i + 1].pageNum === b.pageNum && flat[i + 1].raw.length <= 140) {
                gopChuan += ' ' + flat[i + 1].chuan;
                gopKD += ' ' + flat[i + 1].kd;
                gopSoDong = 2;
                if (i + 2 < flat.length && flat[i + 2].pageNum === b.pageNum && flat[i + 2].raw.length <= 110) {
                    gopChuan += ' ' + flat[i + 2].chuan;
                    gopKD += ' ' + flat[i + 2].kd;
                }
            }

            let diem = 0;
            if (baiChuan && b.chuan.includes(baiChuan)) diem += 140;
            else if (baiChuan && gopChuan.includes(baiChuan)) diem += 130;
            else if (baiCotLoi && baiCotLoi.length >= 5 && b.chuan.includes(baiCotLoi)) diem += 100;
            else if (baiCotLoi && baiCotLoi.length >= 5 && gopChuan.includes(baiCotLoi)) diem += 95;
            else if (baiCotLoiKD && baiCotLoiKD.length >= 5 && gopKD.includes(baiCotLoiKD)) diem += 85;
            else if (tuBai.length >= 2) {
                let soTuKhop = tuBai.filter(w => gopChuan.includes(w)).length;
                let tyLe = soTuKhop / tuBai.length;
                if (tyLe >= 0.75) diem += Math.round(tyLe * 70);
            }

            let khopTietPPCT = !!(tietSo && new RegExp('\\b(?:tiet|ppct)\\s*' + tietSo + '\\b').test(b.kd));
            if (khopTietPPCT) diem += (diem > 0 ? 120 : 85);

            let khopMonGan = false;
            if (monChuan) {
                let startCtx = Math.max(0, i - 10);
                for (let j = i; j >= startCtx; j--) {
                    let ctx = flat[j];
                    if (ctx.chuan.includes(monChuan) || (monRutGon && ctx.chuan.includes(monRutGon)) || (monKD && ctx.kd.includes(monKD))) {
                        khopMonGan = true;
                        break;
                    }
                }
            }
            if (diem > 0 && khopMonGan) diem += 55;
            if (diem === 0 && !baiCotLoi && monChuan && (b.chuan.includes(monChuan) || (monRutGon && b.chuan.includes(monRutGon)))) {
                diem += 45;
            }

            if (diem > 0) {
                if (b.laTieuDe) diem += 30;
                if (/^(tiet\s*\d+|bai\s*\d+)/i.test(b.kd)) diem += 25;

                let vungDau = flat.slice(Math.max(0, i - 2), Math.min(flat.length, i + 3)).map(x => x.kd).join(' ');
                if (tietTrongTenBai) {
                    let reTietBai = new RegExp('\\b(?:tiet|t)\\s*' + tietTrongTenBai + '\\b');
                    let reTietGop = new RegExp('\\b(?:tiet|t)\\s*\\d+(?:\\s+\\d+)*\\s+' + tietTrongTenBai + '\\b');
                    if (reTietBai.test(gopKD) || reTietGop.test(gopKD) || reTietBai.test(vungDau) || reTietGop.test(vungDau)) {
                        diem += 80;
                    } else if (/\b(?:tiet|t)\s*\d+\b/.test(gopKD) && !khopTietPPCT) {
                        diem -= 65;
                    }
                }
                if (tietSo && !khopTietPPCT) {
                    let rePPCT = new RegExp('\\b(?:tiet|ppct)\\s*' + tietSo + '\\b');
                    if (rePPCT.test(vungDau)) diem += 55;
                    else if (/\btiet\s*\d{2,3}\b/.test(b.kd)) diem -= 50;
                }
                let ctxNhay = window._nguCanhNhayViTriGA;
                if (ctxNhay) {
                    if (ctxNhay.trang > 0) {
                        if (b.pageNum === ctxNhay.trang) diem += 150;
                        else diem -= 60;
                    }
                    if (ctxNhay.tiet) {
                        let reTietNhay = new RegExp('\\b(?:tiet|ppct)\\s*(?:\\d+\\s*[+\\-&,]\\s*)*' + ctxNhay.tiet + '\\b');
                        for (let kT = i; kT >= Math.max(0, i - 65); kT--) {
                            if (/^(?:tiet|ppct)\s*\d+/i.test(flat[kT].kd)) {
                                if (reTietNhay.test(flat[kT].kd)) diem += 140;
                                else diem -= 100;
                                break;
                            }
                        }
                    }
                }

                // Tính vùng bôi vàng (nếu tên bài xuống dòng thì gộp chiều cao tới dòng thứ 2)
                let boxTop = b.topPct;
                let boxBottom = b.topPct + b.heightPct;
                let boxLeft = b.leftPct;
                let boxRight = b.leftPct + b.widthPct;
                if (gopSoDong >= 2 && i + 1 < flat.length && flat[i + 1].pageNum === b.pageNum && !baiChuan.includes(b.chuan) && b.chuan.length < (baiCotLoi.length + 12)) {
                    let nextLn = flat[i + 1];
                    boxBottom = Math.max(boxBottom, nextLn.topPct + nextLn.heightPct);
                    boxLeft = Math.min(boxLeft, nextLn.leftPct);
                    boxRight = Math.max(boxRight, nextLn.leftPct + nextLn.widthPct);
                }

                ds.push({
                    pageNum: b.pageNum,
                    diem: diem,
                    idx: i,
                    topPct: boxTop,
                    heightPct: Math.max(1.5, boxBottom - boxTop),
                    leftPct: boxLeft,
                    widthPct: Math.min(100 - boxLeft, boxRight - boxLeft)
                });
            }
        }
        return ds;
    };

    let ungVien = cham(chiTimTieuDe);
    if (chiTimTieuDe && ungVien.length === 0) {
        ungVien = cham(false);
    }

    ungVien.sort((a, b) => b.diem - a.diem || a.idx - b.idx);
    let diemMax = ungVien.length > 0 ? ungVien[0].diem : 0;
    let ketQua = ungVien.filter(u => u.diem >= Math.max(45, diemMax * 0.55)).slice(0, 20);
    return ketQua;
};

window.dinhViTrangPdfDaTaiGA = function(monTxt, baiTxt, tietTxt, chiTimTieuDe = true) {
    let container = document.getElementById('pdfPagesContainerGA');
    if (!container || !window._duLieuDongPdfGA) return;

    // Xóa các lớp bôi vàng và badge cũ
    container.querySelectorAll('.ga-pdf-highlight').forEach(el => el.remove());
    container.querySelectorAll('.pdf-match-badge').forEach(el => el.remove());

    let matches = window.tinhDiemCacDongPdfGA(window._duLieuDongPdfGA, monTxt, baiTxt, tietTxt, chiTimTieuDe);
    let ketQuaEls = [];

    matches.forEach((m, idx) => {
        let pageDiv = container.querySelector(`[data-pdf-page="${m.pageNum}"]`);
        if (!pageDiv) return;
        let canvasWrap = pageDiv.querySelector('.pdf-canvas-wrap');
        if (!canvasWrap) return;

        let hl = document.createElement('div');
        hl.className = 'ga-pdf-highlight absolute pointer-events-none rounded transition-all';
        hl.style.top = m.topPct.toFixed(2) + '%';
        hl.style.left = m.leftPct.toFixed(2) + '%';
        hl.style.width = m.widthPct.toFixed(2) + '%';
        hl.style.height = m.heightPct.toFixed(2) + '%';
        hl.style.backgroundColor = idx === 0 ? 'rgba(250, 204, 21, 0.45)' : 'rgba(254, 240, 138, 0.38)';
        hl.style.border = idx === 0 ? '2px solid #eab308' : '1px dashed #f59e0b';
        hl.style.scrollMarginTop = '24px';
        canvasWrap.appendChild(hl);

        let headerRow = pageDiv.querySelector('.pdf-page-header');
        if (headerRow && !headerRow.querySelector('.pdf-match-badge')) {
            let span = document.createElement('span');
            span.className = 'pdf-match-badge text-amber-800 bg-amber-100 border border-amber-300 px-2 rounded';
            span.innerText = idx === 0 ? '🎯 Đúng bài cần xem' : '🎯 Khớp bài dạy';
            headerRow.appendChild(span);
        }

        ketQuaEls.push(hl);
    });

    _trangThaiTimKiemGA.ketQua = ketQuaEls;
    _trangThaiTimKiemGA.tuKhoaCu = baiTxt || monTxt || '';
    window.capNhatDieuHuongKetQuaGA();
    if (ketQuaEls.length > 0) {
        window.nhayDenViTriCuTheGA(0);
    }
};

window._boNhoPhanTichPdfGA = window._boNhoPhanTichPdfGA || {};

window.hienThiVaDinhViPdfGA = async function(noiDungWrap, base64Str, monTxt, baiTxt, tietTxt) {
    try {
        await window.napThuVienPdfJsGA();

        let fileId = noiDungWrap.getAttribute('data-loaded-file') || '';
        let cachedParsed = fileId ? window._boNhoPhanTichPdfGA[fileId] : null;
        let pdf = cachedParsed ? cachedParsed.pdf : null;
        let pageDataList = cachedParsed ? cachedParsed.pageDataList : null;

        if (!pdf) {
            const binStr = atob(base64Str);
            const len = binStr.length;
            const bytes = new Uint8Array(len);
            for (let i = 0; i < len; i++) bytes[i] = binStr.charCodeAt(i);
            pdf = await pdfjsLib.getDocument({ data: bytes }).promise;
        }

        const numPages = pdf.numPages;
        if (!pageDataList) {
            // Trích xuất văn bản song song theo lô (10 trang/lượt) giúp tăng tốc gấp 6-8 lần
            pageDataList = new Array(numPages);
            const batchSize = 10;
            for (let start = 1; start <= numPages; start += batchSize) {
                let tasks = [];
                let end = Math.min(numPages, start + batchSize - 1);
                for (let p = start; p <= end; p++) {
                    tasks.push((async (pageNum) => {
                        const page = await pdf.getPage(pageNum);
                        const textContent = await page.getTextContent();
                        const viewport = page.getViewport({ scale: 1.4 });
                        const lines = window.trichXuatDongVanBanPdfGA(textContent, viewport);
                        const pageText = lines.map(l => l.chuan).join(' ');
                        pageDataList[pageNum - 1] = { p: pageNum, page: page, viewport: viewport, lines: lines, pageText: pageText };
                    })(p));
                }
                await Promise.all(tasks);
            }
            if (fileId) window._boNhoPhanTichPdfGA[fileId] = { pdf: pdf, pageDataList: pageDataList };
        }

        if (!document.getElementById('modalXemDuyetGiaoAn')) return;

        noiDungWrap.innerHTML = `<div id="pdfPagesContainerGA" class="space-y-4"></div>`;
        let container = document.getElementById('pdfPagesContainerGA');
        window._duLieuDongPdfGA = [];

        let pageObjects = [];
        for (let item of pageDataList) {
            window._duLieuDongPdfGA.push({ pageNum: item.p, lines: item.lines });
            let pageDiv = document.createElement('div');
            pageDiv.className = 'bg-white rounded shadow-md p-2 relative';
            pageDiv.setAttribute('data-pdf-page', String(item.p));
            pageDiv.setAttribute('data-pdf-page-text', item.pageText);
            pageDiv.setAttribute('data-rendered', 'false');
            pageDiv.innerHTML = `<div class="pdf-page-header text-[11px] font-bold text-slate-500 mb-1 flex justify-between px-1"><span>Trang ${item.p} / ${numPages}</span></div><div class="pdf-canvas-wrap relative w-full"><canvas class="w-full h-auto block mx-auto"></canvas></div>`;
            const preCanvas = pageDiv.querySelector('canvas');
            if (preCanvas) {
                preCanvas.width = item.viewport.width;
                preCanvas.height = item.viewport.height;
            }
            container.appendChild(pageDiv);
            pageObjects.push({ ...item, pageDiv: pageDiv, rendering: false });
        }

        // Bước 2: Định vị đúng dòng đầu bài, bôi vàng và cuộn ngay tới vị trí đó
        window.dinhViTrangPdfDaTaiGA(monTxt, baiTxt, tietTxt, true);

        const renderMotTrang = async (item) => {
            if (!item || item.rendering || item.pageDiv.getAttribute('data-rendered') === 'true') return;
            if (!document.getElementById('pdfPagesContainerGA')) return;
            item.rendering = true;
            try {
                const canvas = item.pageDiv.querySelector('canvas');
                if (canvas) {
                    const ctx = canvas.getContext('2d');
                    await item.page.render({ canvasContext: ctx, viewport: item.viewport }).promise;
                    item.pageDiv.setAttribute('data-rendered', 'true');
                }
            } finally {
                item.rendering = false;
            }
        };

        // Bước 3: Chỉ vẽ ngay trang đích và 2 trang lân cận để hiển thị tức thì (< 150ms)
        let firstHl = (_trangThaiTimKiemGA.ketQua && _trangThaiTimKiemGA.ketQua[0]) ? _trangThaiTimKiemGA.ketQua[0] : null;
        let targetPageDiv = firstHl ? firstHl.closest('[data-pdf-page]') : null;
        let targetP = targetPageDiv ? parseInt(targetPageDiv.getAttribute('data-pdf-page') || '1', 10) : 1;

        let uuTien = [targetP, targetP - 1, targetP + 1].filter(p => p >= 1 && p <= numPages);
        await Promise.all(uuTien.map(p => renderMotTrang(pageObjects[p - 1])));
        if (firstHl) window.cuonDenPhanTuTrongKhungGA(firstHl, false);

        // Bước 4: Dùng IntersectionObserver để chỉ vẽ các trang khác khi người dùng cuộn tới
        let khungCuon = document.getElementById('khungCuonNoiDungGA');
        if (typeof IntersectionObserver !== 'undefined' && khungCuon) {
            const obs = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        let pNum = parseInt(entry.target.getAttribute('data-pdf-page') || '0', 10);
                        if (pNum >= 1 && pNum <= numPages) {
                            renderMotTrang(pageObjects[pNum - 1]);
                            obs.unobserve(entry.target);
                        }
                    }
                });
            }, { root: khungCuon, rootMargin: '700px 0px' });

            pageObjects.forEach(item => {
                if (item.pageDiv.getAttribute('data-rendered') !== 'true') {
                    obs.observe(item.pageDiv);
                }
            });
        }
    } catch (errPdf) {
        console.warn('Lỗi render PDF, chuyển về Drive:', errPdf);
        window.chuyenCheDoXemGiaoAnGA('drive');
    }
};

// =========================================================================
// 10. CẢNH BÁO GIÁO VIÊN CHƯA NỘP / CẦN SỬA & SAO CHÉP NHẮC ZALO
// =========================================================================
window.saoChepDanhSachChuaNopZaloGA = async function() {
    let data = window._dsChuaNopHienTaiGA || { tuan: '', ds: [] };
    if (!data.ds || data.ds.length === 0) {
        return alert('Hiện không có giáo viên nào trong danh sách chưa nộp để sao chép.');
    }
    let dong = data.ds.map((gv, i) => {
        let monStr = gv.dsMon.map(m => m.lopList && m.lopList.length > 0 ? `${m.mon} (${m.lopList.join(', ')})` : m.mon).join(', ');
        return `${i + 1}. ${gv.tenGV}${monStr ? ' — ' + monStr : ''}`;
    });
    let noiDung = `📢 NHẮC NỘP GIÁO ÁN TUẦN ${data.tuan}\nHiện còn ${data.ds.length} đ/c chưa nộp giáo án trên hệ thống:\n${dong.join('\n')}\nKính đề nghị các đ/c hoàn thiện và tải lên sớm. Trân trọng!`;

    let thanhCong = false;
    try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(noiDung);
            thanhCong = true;
        }
    } catch (e) {}

    if (!thanhCong) {
        try {
            let ta = document.createElement('textarea');
            ta.value = noiDung;
            ta.style.position = 'fixed';
            ta.style.opacity = '0';
            document.body.appendChild(ta);
            ta.select();
            thanhCong = document.execCommand('copy');
            ta.remove();
        } catch (e2) {}
    }

    let btn = document.getElementById('btnCopyNhacZaloGA');
    if (thanhCong && btn) {
        let txtCu = btn.innerHTML;
        btn.innerHTML = '✓ Đã sao chép!';
        btn.classList.remove('bg-emerald-600', 'hover:bg-emerald-700');
        btn.classList.add('bg-blue-700');
        setTimeout(() => {
            btn.innerHTML = txtCu;
            btn.classList.remove('bg-blue-700');
            btn.classList.add('bg-emerald-600', 'hover:bg-emerald-700');
        }, 2500);
    } else if (!thanhCong) {
        prompt('Trình duyệt không cho tự sao chép, bạn hãy copy đoạn bên dưới:', noiDung);
    }
};

window.dongCanhBaoGiaoAnCaNhanGA = function(tuanHT, maGV) {
    let box = document.getElementById('canhBaoGiaoAnCaNhanGA');
    if (box) box.remove();
    try {
        sessionStorage.setItem(`daAnCanhBaoGA_${tuanHT}_${maGV}`, '1');
    } catch (e) {}
};

window.kiemTraVaHienCanhBaoGiaoAnCaNhanGA = function() {
    let boxCu = document.getElementById('canhBaoGiaoAnCaNhanGA');
    if (!window.daTaiDuLieuGiaoAn) return;
    let infoUser = window.layThongTinNguoiDangNhapGA ? window.layThongTinNguoiDangNhapGA() : { maGV: '' };
    if (!infoUser || !infoUser.maGV) {
        if (boxCu) boxCu.remove();
        return;
    }

    let tuanHT = (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TUAN_HIEN_TAI) ? parseInt(thongSoHocVu.TUAN_HIEN_TAI, 10) : 0;
    if (!tuanHT) return;

    try {
        if (sessionStorage.getItem(`daAnCanhBaoGA_${tuanHT}_${infoUser.maGV}`) === '1') return;
    } catch (e) {}

    let dsMon = window.layDanhSachMonPhanCongCuaGvTheoTuan(infoUser.maGV, tuanHT);
    if (!dsMon || dsMon.length === 0) {
        if (boxCu) boxCu.remove();
        return;
    }

    let ga = window.timGiaoAnTheoGvVaTuan(infoUser.maGV, tuanHT);
    let dangCanSua = ga && ga.trangThaiChung !== 'DA_DUYET' && ((ga.trangThaiChung === 'CAN_SUA') || Object.entries(ga.chiTietMon || {}).some(([k, ct]) => !String(k).startsWith('_') && ct && ct.trangThai === 'CAN_SUA'));

    if (ga && !dangCanSua) {
        if (boxCu) boxCu.remove();
        return;
    }

    if (boxCu) boxCu.remove();
    let maSafe = String(infoUser.maGV).replace(/'/g, "\\'");
    let box = document.createElement('div');
    box.id = 'canhBaoGiaoAnCaNhanGA';
    box.className = 'fixed bottom-5 right-5 z-[9980] max-w-sm w-[calc(100vw-2.5rem)] rounded-xl shadow-2xl border-2 p-3.5 font-sans transition-all ' + (dangCanSua ? 'bg-amber-50 border-amber-400 text-amber-950' : 'bg-rose-50 border-rose-400 text-rose-950');

    if (!ga) {
        let monTxt = dsMon.map(m => m.mon).join(', ');
        box.innerHTML = `
            <div class="flex items-start justify-between gap-2">
                <div class="font-extrabold text-sm text-rose-800">⚠️ Chưa nộp giáo án Tuần ${tuanHT}</div>
                <button type="button" onclick="dongCanhBaoGiaoAnCaNhanGA(${tuanHT}, '${maSafe}')" class="text-rose-500 hover:text-rose-800 text-lg font-bold leading-none cursor-pointer" title="Ẩn nhắc nhở">&times;</button>
            </div>
            <p class="text-xs text-slate-700 mt-1 leading-relaxed">Bạn có lịch dạy Tuần ${tuanHT} (<b>${monTxt}</b>) nhưng chưa tải giáo án lên hệ thống.</p>
            <div class="mt-2.5 flex justify-end gap-2">
                <button type="button" onclick="dongCanhBaoGiaoAnCaNhanGA(${tuanHT}, '${maSafe}')" class="px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-rose-100 rounded cursor-pointer">Để sau</button>
                <button type="button" onclick="kichHoatTaiGiaoAn1Cham(${tuanHT}, '${maSafe}', '')" class="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold rounded shadow cursor-pointer">+ Nộp giáo án ngay</button>
            </div>`;
    } else {
        let monCanSua = window.layChuoiMonCanSuaGA(ga, infoUser.maGV, tuanHT);
        let gaIdSafe = String(ga.id || '').replace(/'/g, "\\'");
        box.innerHTML = `
            <div class="flex items-start justify-between gap-2">
                <div class="font-extrabold text-sm text-amber-900">✏️ Giáo án Tuần ${tuanHT} cần sửa</div>
                <button type="button" onclick="dongCanhBaoGiaoAnCaNhanGA(${tuanHT}, '${maSafe}')" class="text-amber-600 hover:text-amber-900 text-lg font-bold leading-none cursor-pointer" title="Ẩn nhắc nhở">&times;</button>
            </div>
            <p class="text-xs text-slate-700 mt-1 leading-relaxed">Yêu cầu chỉnh sửa${monCanSua ? `: <b>${monCanSua}</b>` : '.'}</p>
            <div class="mt-2.5 flex justify-end gap-2">
                <button type="button" onclick="dongCanhBaoGiaoAnCaNhanGA(${tuanHT}, '${maSafe}')" class="px-2.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-amber-100 rounded cursor-pointer">Để sau</button>
                <button type="button" onclick="moModalXemGiaoAnSDB('${gaIdSafe}', '', false)" class="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold rounded shadow cursor-pointer">Xem &amp; Sửa ngay</button>
            </div>`;
    }
    document.body.appendChild(box);
};

// Tự động theo dõi khi giáo viên đăng nhập / đăng xuất hoặc dữ liệu TKB/GA vừa nạp xong để hiện/ẩn cảnh báo ngay
window._maGvCanhBaoCuGA = null;
window._sigCanhBaoCuGA = '';
setInterval(() => {
    let info = window.layThongTinNguoiDangNhapGA ? window.layThongTinNguoiDangNhapGA() : { maGV: '', email: '' };
    let maHT = String(info.maGV || info.email || '').trim();
    let tuanHV = (typeof thongSoHocVu !== 'undefined' && thongSoHocVu && thongSoHocVu.TUAN_HIEN_TAI) ? thongSoHocVu.TUAN_HIEN_TAI : 0;
    let lenTkb = (typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap)) ? duLieuTKBGopDaMap.length : 0;
    let sigHT = `${maHT}|${info.maGV || ''}|${window.daTaiDuLieuGiaoAn ? 1 : 0}|${tuanHV}|${lenTkb}`;

    if (maHT !== window._maGvCanhBaoCuGA) {
        window._maGvCanhBaoCuGA = maHT;
        if (!maHT) {
            window.duLieuGiaoAnToanCuc = [];
            window.daTaiDuLieuGiaoAn = false;
            window.boNhoNoiDungGiaoAn = {};
            let boxCu = document.getElementById('canhBaoGiaoAnCaNhanGA');
            if (boxCu) boxCu.remove();
            let khungSDB = document.getElementById('khungSoDauBai');
            if (khungSDB && !khungSDB.classList.contains('hidden') && typeof thucThiKetXuatSoDauBaiLenLuoi === 'function') {
                let dangGo = !!(document.activeElement && khungSDB.contains(document.activeElement) && /^(INPUT|TEXTAREA|SELECT)$/i.test(document.activeElement.tagName));
                if (!dangGo) thucThiKetXuatSoDauBaiLenLuoi();
            }
        } else if (!window.daTaiDuLieuGiaoAn && typeof window.taiDanhSachGiaoAnTuMayChu === 'function') {
            window.taiDanhSachGiaoAnTuMayChu(false, '', false);
        }
    }

    if (sigHT !== window._sigCanhBaoCuGA) {
        window._sigCanhBaoCuGA = sigHT;
        if (maHT && window.daTaiDuLieuGiaoAn && typeof window.kiemTraVaHienCanhBaoGiaoAnCaNhanGA === 'function') {
            window.kiemTraVaHienCanhBaoGiaoAnCaNhanGA();
        }
    }
}, 1500);

// Tự động khởi tạo DOM & chỉ nạp ngầm danh sách giáo án khi ĐÃ ĐĂNG NHẬP
window._khoiDongAnToanDuyetGA = function() {
    window.khoiTaoDOMDuyetGiaoAn();
    setTimeout(() => {
        let info = window.layThongTinNguoiDangNhapGA ? window.layThongTinNguoiDangNhapGA() : null;
        if (info && (info.maGV || info.email)) {
            window.taiDanhSachGiaoAnTuMayChu(false, '', false);
        }
    }, 500);
    setTimeout(() => {
        if (window.daTaiDuLieuGiaoAn && typeof window.kiemTraVaHienCanhBaoGiaoAnCaNhanGA === 'function') {
            window.kiemTraVaHienCanhBaoGiaoAnCaNhanGA();
        }
    }, 6500);
};
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', window._khoiDongAnToanDuyetGA);
} else {
    window._khoiDongAnToanDuyetGA();
}


// =========================================================================
// 11. TÍNH NĂNG AI DUYỆT GIÁO ÁN (CHUẨN HÓA TKB -> SĐB/PPCT, KHÔNG ĐỂ OAN GV)
// =========================================================================
window._cacheKetQuaAiDuyetGA = window._cacheKetQuaAiDuyetGA || {};
window._tepGiaoAnMauAIGA = null;

window.chonFileGiaoAnMauAIGA = async function(event) {
    let file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
        alert('⚠️ Tệp giáo án mẫu vượt quá 8MB. Vui lòng chọn tệp nhẹ hơn.');
        event.target.value = '';
        return;
    }
    try {
        let tenLower = file.name.toLowerCase();
        if (tenLower.endsWith('.txt') || tenLower.endsWith('.csv')) {
            let txt = await file.text();
            window._tepGiaoAnMauAIGA = { tenFile: file.name, noiDungText: txt.slice(0, 60000) };
        } else {
            let base64 = await new Promise((resolve, reject) => {
                let reader = new FileReader();
                reader.onload = () => {
                    let res = String(reader.result || '');
                    let idx = res.indexOf(',');
                    resolve(idx !== -1 ? res.substring(idx + 1) : res);
                };
                reader.onerror = () => reject(new Error('Không đọc được tệp giáo án mẫu.'));
                reader.readAsDataURL(file);
            });
            window._tepGiaoAnMauAIGA = { tenFile: file.name, mimeType: file.type || 'application/octet-stream', base64: base64 };
        }
        let vung = document.getElementById('vungTenGiaoAnMauAIGA');
        let tenEl = document.getElementById('tenFileGiaoAnMauAIGA');
        if (tenEl) tenEl.textContent = file.name;
        if (vung) { vung.classList.remove('hidden'); vung.classList.add('flex'); }
    } catch (e) {
        alert('⚠️ ' + (e.message || 'Lỗi đọc giáo án mẫu.'));
        event.target.value = '';
    }
};

window.xoaFileGiaoAnMauAIGA = function() {
    window._tepGiaoAnMauAIGA = null;
    let inp = document.getElementById('inpFileGiaoAnMauAIGA');
    if (inp) inp.value = '';
    let vung = document.getElementById('vungTenGiaoAnMauAIGA');
    if (vung) { vung.classList.add('hidden'); vung.classList.remove('flex'); }
};

// Chuẩn hóa tên môn giống máy chủ (chuanHoaTenMonPpctChoAI_) để "TV" == "Tiếng Việt", "Địa lý" == "Địa lí"...
window.chuanMonSoKhopGA = function(ten) {
    let s = String(ten || '').replace(/[0-9\(\)]/g, '').trim().toLowerCase().normalize('NFC');
    s = s.replace(/\s*&\s*/g, ' và ').replace(/\s*[-–]\s*/g, ' và ').replace(/\s+/g, ' ').trim();
    s = s.replace(/địa lý/g, 'địa lí').replace(/mỹ thuật/g, 'mĩ thuật');
    const vietTat = { 'tv': 'tiếng việt', 'toan': 'toán', 'ta': 'tiếng anh', 'tnxh': 'tự nhiên và xã hội', 'ls và đl': 'lịch sử và địa lí', 'lsđl': 'lịch sử và địa lí', 'ls đl': 'lịch sử và địa lí', 'lịch sử địa lí': 'lịch sử và địa lí', 'hđtn': 'hoạt động trải nghiệm', 'gdtc': 'giáo dục thể chất', 'đđ': 'đạo đức', 'ân': 'âm nhạc', 'mt': 'mĩ thuật', 'cn': 'công nghệ', 'kh': 'khoa học', 'tin': 'tin học' };
    // Môn tăng cường là môn riêng (TC Toán ≠ Toán)
    let mTc = s.match(/^(?:tc|tăng cường)\s+(.+)$/);
    if (mTc) return 'tăng cường ' + (vietTat[mTc[1]] || mTc[1]);
    return vietTat[s] || s;
};

window.taoBangChuanDuyetGiaoAnGA = function(ga) {
    let tuanGa = parseInt(String(ga.tuan || '').replace(/\D/g, ''), 10) || 0;
    let tuanHT = (typeof thongSoHocVu !== 'undefined' && thongSoHocVu.TUAN_HIEN_TAI)
        ? (parseInt(String(thongSoHocVu.TUAN_HIEN_TAI).replace(/\D/g, ''), 10) || 0)
        : 0;
    let tuanUI = (typeof tuanDangXem !== 'undefined' && tuanDangXem)
        ? (parseInt(String(tuanDangXem).replace(/\D/g, ''), 10) || 0)
        : 0;
    let tuanSo = tuanGa || tuanUI || tuanHT;

    const tinhKeyThoiGian = (thuVal, buoiVal, tietVal) => {
        let obj = { 'Thứ': thuVal || '', 'Buổi': buoiVal || '', 'Tiết': tietVal || '' };
        if (typeof window.tinhTimelineKeySDB === 'function') {
            return window.tinhTimelineKeySDB(obj);
        }
        return `${thuVal}_${buoiVal}_${tietVal}`;
    };

    // 1. NGUỒN GỐC SỐ TIẾT PHÂN CÔNG: Chọn DUY NHẤT 1 nguồn Thời khóa biểu chuẩn xác nhất cho tuần đang xét (không trộn lẫn nguồn cũ/mới)
    let nguonChuan = [];
    let oMonTrenUI = (tuanUI === tuanSo) ? document.querySelectorAll('#vungHienThiDuLieu input[id^="mon_"]') : [];

    if (oMonTrenUI && oMonTrenUI.length > 0) {
        // Ưu tiên 1: Đọc trực tiếp từ lưới UI Thời khóa biểu đang hiển thị đúng tuần đó
        let setLopUI = new Set();
        oMonTrenUI.forEach(oMon => {
            let parts = oMon.id.split('_');
            if (parts.length < 5) return;
            let thu = parts[1], buoi = parts[2], tiet = parts[3], lop = parts.slice(4).join('_');
            setLopUI.add(lop.toUpperCase());
            let oGv = document.getElementById(`gv_${thu}_${buoi}_${tiet}_${lop}`);
            let mon = String(oMon.value || '').trim();
            let gv = oGv ? String(oGv.value || '').trim() : '';
            if (mon && mon !== '--' && mon !== '---' && gv && gv !== '--' && gv !== '---') {
                nguonChuan.push({ 'Tuần': tuanSo, 'Mã Lớp': lop, 'Môn Học': mon, 'Mã GV': gv, 'Thứ': thu, 'Buổi': buoi, 'Tiết': tiet });
            }
        });
        // Bổ sung các lớp bị ẩn trên UI do phân quyền (nếu có) từ duLieuTkbHienTai của đúng tuần đó
        if (typeof duLieuTkbHienTai !== 'undefined' && Array.isArray(duLieuTkbHienTai)) {
            duLieuTkbHienTai.forEach(d => {
                if (!d) return;
                let lop = String(d.maLop || d['Mã Lớp'] || '').trim().toUpperCase();
                if (lop && !setLopUI.has(lop)) nguonChuan.push(d);
            });
        }
    } else if (tuanHT > 0 && tuanSo === tuanHT && typeof thongSoHocVu !== 'undefined' && Array.isArray(thongSoHocVu.TKB_TUAN) && thongSoHocVu.TKB_TUAN.length > 0) {
        // Ưu tiên 2: Dữ liệu TKB_HIEN_TAI mới nhất từ cấu hình máy chủ cho tuần hiện tại
        nguonChuan = thongSoHocVu.TKB_TUAN;
    } else if (typeof window.sangLocTkbTuanDaCo === 'function') {
        // Ưu tiên 3: Nguồn tuần quá khứ (DATA_TKB) hoặc tuần hiện tại đã lưu trong cache chuẩn
        let loaiNguon = (tuanHT > 0 && tuanSo < tuanHT) ? 'DATA_TKB' : 'TKB_HIEN_TAI';
        let kqSan = window.sangLocTkbTuanDaCo(tuanSo, loaiNguon);
        if (kqSan && Array.isArray(kqSan.ds) && kqSan.ds.length > 0) {
            nguonChuan = kqSan.ds;
        }
    }

    if (!Array.isArray(nguonChuan)) nguonChuan = [];
    if (nguonChuan.length === 0 && typeof mapTkbToanTapToanCuc !== 'undefined' && mapTkbToanTapToanCuc) {
        nguonChuan = Object.values(mapTkbToanTapToanCuc);
    }

    let dsTietTkbGv = [];
    let tapSlot = new Set();
    let monTkbTheoSlot = {};   // môn TKB tuần ở từng slot (mọi GV) để biết slot SĐB có bị TKB ghi môn khác không

    nguonChuan.forEach(d => {
        if (!d) return;
        let t = d._tuanSo !== undefined ? d._tuanSo : (parseInt(String(d['Tuần'] || d.tuan || tuanSo).replace(/\D/g, ''), 10) || 0);
        if (t !== tuanSo) return;

        let mon = String(d['Môn Học'] || d.monHoc || d.mon || '').trim();
        let lop = String(d['Mã Lớp'] || d.maLop || '').trim().toUpperCase();
        let gvStr = String(d['Mã GV'] || d.maGv || '').trim();
        if (!mon || mon === '--' || mon === '---' || !gvStr || gvStr === '--' || gvStr === '---' || !lop) return;

        {
            let tlAll = tinhKeyThoiGian(d['Thứ'] || d.thu || '', d['Buổi'] || d.buoi || '', d['Tiết'] || d.tiet || '');
            let kAll = `${lop}_${tlAll}`;
            (monTkbTheoSlot[kAll] = monTkbTheoSlot[kAll] || []).push(mon);
        }
        if (!window.khopDinhDanhGvChinhXacGA(gvStr, ga.maGV)) return;

        let thuVal = d['Thứ'] || d.thu || '';
        let buoiVal = d['Buổi'] || d.buoi || '';
        let tietVal = d['Tiết'] || d.tiet || '';
        let tlKey = tinhKeyThoiGian(thuVal, buoiVal, tietVal);
        let khoaSlot = `${lop}_${tlKey}`;
        if (tapSlot.has(khoaSlot)) return;
        tapSlot.add(khoaSlot);

        dsTietTkbGv.push({
            lop: lop,
            mon: mon,
            thu: thuVal,
            buoi: buoiVal,
            tiet: tietVal,
            tlKey: tlKey
        });
    });

    dsTietTkbGv.sort((a, b) => a.lop.localeCompare(b.lop, 'vi') || (Number(a.tlKey) - Number(b.tlKey)));

    // 2. Lập bản đồ Sổ đầu bài (SĐB) của tuần này để tra Tiết PPCT / Tên bài thực tế nếu đã ghi
    let mapSdbTheoSlot = {};
    if (typeof duLieuTKBGopDaMap !== 'undefined' && Array.isArray(duLieuTKBGopDaMap)) {
        duLieuTKBGopDaMap.forEach(s => {
            if (!s) return;
            let tS = s._tuanSo !== undefined ? s._tuanSo : (parseInt(String(s['Tuần'] || '').replace(/\D/g, ''), 10) || 0);
            if (tS !== tuanSo) return;
            let lopS = String(s['Mã Lớp'] || '').trim().toUpperCase();
            let tlS = s._timelineKey !== undefined ? s._timelineKey : (typeof window.tinhTimelineKeySDB === 'function' ? window.tinhTimelineKeySDB(s) : '');
            if (lopS && tlS !== '') {
                mapSdbTheoSlot[`${lopS}_${tlS}`] = s;
            }
        });
    }

    // 2b. Sổ đầu bài là chuẩn: tiết SĐB ghi môn của GV (cùng lớp, môn GV dạy trong tuần) mà TKB tuần ghi môn khác/GV khác
    //     -> vẫn tính là tiết phải soạn (VD SĐB: TC Toán, TKB tuần: AI do GV chuyên biệt) để phát hiện giáo án soạn sai môn
    {
        const chuanMonBS = window.chuanMonSoKhopGA || (m => String(m || '').trim().toLowerCase());
        let monTheoLopGv = {};
        dsTietTkbGv.forEach(it => { monTheoLopGv[`${it.lop}|${chuanMonBS(it.mon)}`] = it.mon; });
        let ungVienSdb = {};
        Object.keys(mapSdbTheoSlot).forEach(k => {
            if (tapSlot.has(k)) return;
            let s = mapSdbTheoSlot[k];
            let lopS = String(s['Mã Lớp'] || '').trim().toUpperCase();
            let monS = String(s['Môn Học'] || '').trim();
            if (!lopS || !monS || monS === '--' || monS === '---') return;
            let monGv = monTheoLopGv[`${lopS}|${chuanMonBS(monS)}`];
            if (!monGv) return;
            // TKB tuần ở slot này ghi CÙNG môn (do GV khác dạy, VD 2 GV cùng dạy Tiếng Việt) -> không phải tiết của GV này
            let dsMonTkb = monTkbTheoSlot[k] || [];
            const chuanDayDu = (m) => String(m || '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');
            if (dsMonTkb.some(m => chuanMonBS(m) === chuanMonBS(monS) || chuanDayDu(m) === chuanDayDu(monS))) return;
            let buoiS = String(s['Buổi'] || '').trim().toLowerCase().normalize('NFC');
            let tlS = k.slice(lopS.length + 1);
            let kMon = `${lopS}|${chuanMonBS(monS)}`;
            (ungVienSdb[kMon] = ungVienSdb[kMon] || []).push({ k: k,
                item: { lop: lopS, mon: monGv, thu: s['Thứ'] || '',
                    buoi: (buoiS === 'sáng' || buoiS === 'sang' || buoiS === 's') ? 'Sáng' : 'Chiều',
                    tiet: String(s['Tiết'] || '').trim(), tlKey: tlS, tuSdb: true } });
        });
        // Đổi tiết trong tuần (SĐB ghi môn ở slot khác, slot TKB cũ SĐB ghi môn khác) -> số tiết không đổi, không cộng thêm.
        // Chỉ bổ sung phần SĐB nhiều hơn: số slot SĐB mới - số slot TKB của GV mà SĐB đã ghi môn khác.
        Object.keys(ungVienSdb).forEach(kMon => {
            let lopM = kMon.split('|')[0];
            let nDi = dsTietTkbGv.filter(it => !it.tuSdb && it.lop === lopM && `${it.lop}|${chuanMonBS(it.mon)}` === kMon && (() => {
                let sCu = mapSdbTheoSlot[`${it.lop}_${it.tlKey}`];
                return sCu && String(sCu['Môn Học'] || '').trim() && chuanMonBS(sCu['Môn Học']) !== chuanMonBS(it.mon);
            })()).length;
            ungVienSdb[kMon].slice(0, Math.max(0, ungVienSdb[kMon].length - nDi)).forEach(u => {
                tapSlot.add(u.k);
                dsTietTkbGv.push(u.item);
            });
        });
        dsTietTkbGv.sort((a, b) => a.lop.localeCompare(b.lop, 'vi') || (Number(a.tlKey) - Number(b.tlKey)));
    }

    let boDemTheoLop = {};
    let demTrongTuan = {};
    let tongHopMon = {};
    let danhSachTietChuan = [];
    const chuanMonSoKhopGA = window.chuanMonSoKhopGA;
    const soTietDauGA = (v) => { let m = String(v || '').match(/\d+/); return m ? String(Number(m[0])) : ''; };

    dsTietTkbGv.forEach(item => {
        let lop = item.lop;
        let khoiMatch = lop.match(/\d+/);
        let khoi = khoiMatch ? khoiMatch[0] : '';
        let monPPCT = item.mon.replace(/[0-9\(\)]/g, '').trim().toLowerCase().normalize('NFC').replace(/\s+/g, ' ');

        if (!boDemTheoLop[lop]) {
            boDemTheoLop[lop] = (typeof window.tinhBoDemTietPPCTTheoThuTu === 'function')
                ? window.tinhBoDemTietPPCTTheoThuTu(lop, tuanSo)
                : {};
            demTrongTuan[lop] = {};
        }

        // Ưu tiên đối chiếu SĐB (cùng slot & cùng môn) -> nếu chưa có mới tính tự động từ PPCT
        let sdbItem = mapSdbTheoSlot[`${lop}_${item.tlKey}`];
        let monSdbNorm = sdbItem ? chuanMonSoKhopGA(sdbItem['Môn Học']) : '';
        let khopMonSdb = !!sdbItem && (monSdbNorm === chuanMonSoKhopGA(item.mon));
        let laTietKT = khopMonSdb && typeof window.laTietKiemTraSDB === 'function' && window.laTietKiemTraSDB(sdbItem['TietPPCT_Thuc']);
        if (!laTietKT) demTrongTuan[lop][monPPCT] = (demTrongTuan[lop][monPPCT] || 0) + 1; // Tiết KT không chiếm số PPCT

        let tietSdb = laTietKT ? 'KT' : ((khopMonSdb && sdbItem['TietPPCT_Thuc']) ? soTietDauGA(sdbItem['TietPPCT_Thuc']) : '');
        let tietTuDongPpct = String((boDemTheoLop[lop][monPPCT] || 0) + demTrongTuan[lop][monPPCT]);
        let tietPpctChuan = tietSdb || tietTuDongPpct;

        let tenBaiSdb = (khopMonSdb && sdbItem['TenBai_Thuc']) ? String(sdbItem['TenBai_Thuc']).trim() : '';
        let tenBaiPpct = (typeof window.timTenBaiChuanSDB === 'function') ? window.timTenBaiChuanSDB(khoi, item.mon, tietPpctChuan) : '';
        let tichHopPpct = (typeof window.timDieuChinhChuanSDB === 'function') ? window.timDieuChinhChuanSDB(khoi, item.mon, tietPpctChuan) : '';

        let keyMonLop = `${item.mon}__${lop}`;
        if (!tongHopMon[keyMonLop]) tongHopMon[keyMonLop] = { mon: item.mon, lop: lop, khoi: khoi, soTiet: 0 };
        tongHopMon[keyMonLop].soTiet += 1;

        danhSachTietChuan.push({
            mon: item.mon,
            lop: lop,
            khoi: khoi,
            thu: item.thu,
            buoi: item.buoi,
            tietTkb: item.tiet,
            tietPPCT: tietPpctChuan,
            tenBaiChuan: tenBaiSdb || tenBaiPpct,
            tenBaiPPCT: tenBaiPpct,
            tenBaiSDB: tenBaiSdb,
            nguonBai: tenBaiSdb ? 'Sổ đầu bài' : 'PPCT',
            tichHopPPCT: tichHopPpct,
            tuSdb: !!item.tuSdb
        });
    });

    return {
        giaoVien: ga.tenGV || ga.maGV,
        tuan: tuanSo,
        tongTietPhanCong: danhSachTietChuan.length,
        phanCongTheoMon: Object.values(tongHopMon),
        danhSachTietChuan: danhSachTietChuan
    };
};

window.trichXuatMucLucGiaoAnGA = function(textGiaoAn) {
    if (!textGiaoAn) return [];
    let lines = String(textGiaoAn).split(/\r?\n/);
    let mucLuc = [];
    for (let i = 0; i < lines.length; i++) {
        let s = lines[i].trim();
        if (s.length < 3 || s.length > 160) continue;
        if (/^(tiết|bài|chủ\s*đề|môn|tuần|lớp)\b/i.test(s) || /\(\s*\d+\s*tiết\s*\)/i.test(s)) {
            mucLuc.push(s);
            if (mucLuc.length >= 120) break;
        }
    }
    return mucLuc;
};

window.trichXuatTextGiaoAnChoAIGA = function(fileId) {
    let bodyHtml = document.getElementById('gaHtmlDocumentBody');
    let noiDungWrap = document.getElementById('noiDungBaiHocZoomGA');
    if (noiDungWrap && noiDungWrap.getAttribute('data-loaded-file') === fileId) {
        if (bodyHtml) {
            return (bodyHtml.innerText || '').replace(/\n{3,}/g, '\n\n').trim();
        }
        if (Array.isArray(window._duLieuDongPdfGA) && window._duLieuDongPdfGA.length > 0) {
            const ghepDongTheoCotTrangGA = (pgLines) => {
                let valid = pgLines.filter(ln => ln && ln.raw);
                if (valid.length === 0) return '';

                // Tự động phát hiện trang có bảng 2 cột hay không dựa trên các cặp đoạn nằm cùng hàng ngang
                let mids = [];
                for (let i = 0; i < valid.length - 1; i++) {
                    let a = valid[i];
                    let b = valid[i + 1];
                    if (Math.abs((a.topPct || 0) - (b.topPct || 0)) <= 1.6) {
                        let aLeft = Number(a.leftPct || 0);
                        let aRight = aLeft + Number(a.widthPct || 0);
                        let bLeft = Number(b.leftPct || 0);
                        let bRight = bLeft + Number(b.widthPct || 0);
                        let trai = aLeft <= bLeft ? { l: aLeft, r: aRight } : { l: bLeft, r: bRight };
                        let phai = aLeft <= bLeft ? { l: bLeft, r: bRight } : { l: aLeft, r: aRight };
                        if (phai.l > trai.r - 1 && phai.l >= 25 && trai.r <= 75) {
                            mids.push((trai.r + phai.l) / 2);
                        }
                    }
                }

                // Nếu trang KHÔNG có bảng 2 cột -> trả về văn bản tuần tự bình thường (không gắn nhãn cột)
                if (mids.length === 0) {
                    return valid.map(ln => ln.raw).join('\n');
                }

                mids.sort((x, y) => x - y);
                let xSplitPct = mids[Math.floor(mids.length / 2)];

                let out = [];
                let cotTrai = [];
                let cotPhai = [];
                const xaBang = () => {
                    if (cotTrai.length > 0 || cotPhai.length > 0) {
                        if (cotTrai.length > 0) { out.push('[Cột trái]'); out.push(...cotTrai); }
                        if (cotPhai.length > 0) { out.push('[Cột phải]'); out.push(...cotPhai); }
                        cotTrai = [];
                        cotPhai = [];
                    }
                };
                valid.forEach(ln => {
                    let left = Number(ln.leftPct || 0);
                    let right = left + Number(ln.widthPct || 0);
                    if (left < xSplitPct - 4 && right > xSplitPct + 4) {
                        xaBang();
                        out.push(ln.raw);
                    } else if (right <= xSplitPct + 2.5) {
                        cotTrai.push(ln.raw);
                    } else if (left >= xSplitPct - 2.5) {
                        cotPhai.push(ln.raw);
                    } else {
                        xaBang();
                        out.push(ln.raw);
                    }
                });
                xaBang();
                return out.join('\n');
            };
            return window._duLieuDongPdfGA
                .filter(pg => pg && Array.isArray(pg.lines))
                .map(pg => `[Trang ${pg.pageNum || ''}]\n` + ghepDongTheoCotTrangGA(pg.lines))
                .join('\n\n').trim();
        }
    }
    let cached = (fileId && window.boNhoNoiDungGiaoAn) ? window.boNhoNoiDungGiaoAn[fileId] : null;
    if (cached && cached.trangThai === 'thanh_cong' && cached.loai === 'html' && cached.noiDungHtml) {
        let divTam = document.createElement('div');
        divTam.innerHTML = cached.noiDungHtml;
        return (divTam.innerText || divTam.textContent || '').replace(/\n{3,}/g, '\n\n').trim();
    }
    return '';
};

window.docCacheAiDuyetLocalGA = function(cacheKey) {
    if (window._cacheKetQuaAiDuyetGA && window._cacheKetQuaAiDuyetGA[cacheKey]) {
        return window._cacheKetQuaAiDuyetGA[cacheKey];
    }
    try {
        let raw = localStorage.getItem('AI_DUYET_GA_CACHE_V20');
        if (!raw) return null;
        let map = JSON.parse(raw);
        if (map && map[cacheKey]) {
            window._cacheKetQuaAiDuyetGA[cacheKey] = map[cacheKey];
            return map[cacheKey];
        }
    } catch (e) {}
    return null;
};

window.luuCacheAiDuyetLocalGA = function(cacheKey, data) {
    window._cacheKetQuaAiDuyetGA[cacheKey] = data;
    try {
        let raw = localStorage.getItem('AI_DUYET_GA_CACHE_V20');
        let map = raw ? JSON.parse(raw) : {};
        if (!map || typeof map !== 'object') map = {};
        map[cacheKey] = data;
        let keys = Object.keys(map);
        if (keys.length > 25) {
            keys.slice(0, keys.length - 25).forEach(k => delete map[k]);
        }
        localStorage.setItem('AI_DUYET_GA_CACHE_V20', JSON.stringify(map));
    } catch (e) {}
};

// Hậu kiểm bằng thuật toán JS: loại bỏ lỗi AI bịa ("thiếu chữ X" khi X đã có sẵn trong văn bản)
// và tự động chuyển lỗi sai số liệu/đáp số từ mục Lỗi nhỏ lên Lỗi kiến thức
window.hauKiemKetQuaAiGA = function(kq, noiDungGiaoAn) {
    if (!kq || typeof kq !== 'object') return kq;
    let textChuan = String(noiDungGiaoAn || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ');
    let sp = kq.danh_gia_su_pham || {};
    let dsLoiKT = Array.isArray(sp.loi_kien_thuc) ? sp.loi_kien_thuc.filter(Boolean) : [];
    // AI trả loi_nho_nhac_nho bên trong danh_gia_su_pham (theo cấu trúc JSON yêu cầu); gộp cả bản cũ ở cấp ngoài
    let dsLoiNho = []
        .concat(Array.isArray(sp.loi_nho_nhac_nho) ? sp.loi_nho_nhac_nho : [])
        .concat(Array.isArray(kq.loi_nho_nhac_nho) ? kq.loi_nho_nhac_nho : [])
        .filter(Boolean);

    const laAoGiacThieuChu = (item) => {
        if (!textChuan || !item || typeof item !== 'object') return false;
        let nd = String(item.noi_dung || '').normalize('NFC').toLowerCase();
        let tk = String(item.tu_khoa_tim || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
        let mThieu = nd.match(/thiếu\s+(?:chữ|từ|đơn vị)\s+['"“]([^'"”]+)['"”]/i);
        if (mThieu && tk) {
            let chuBaoThieu = mThieu[1].trim().toLowerCase();
            let pos = textChuan.indexOf(tk);
            if (pos !== -1) {
                let doanQuanh = textChuan.slice(Math.max(0, pos - 120), Math.min(textChuan.length, pos + tk.length + 120));
                if (doanQuanh.includes(chuBaoThieu)) {
                    return true; // Chữ này thực tế ĐÃ CÓ ngay tại đoạn đó -> AI ảo giác -> loại bỏ
                }
            }
        }
        if (/thiếu\s+dấu\s+chấm/i.test(nd) && tk) {
            let tkClean = tk.replace(/[.!?]+$/, '').trim();
            let pos = textChuan.indexOf(tkClean);
            if (pos !== -1) {
                let doanSau = textChuan.slice(pos, Math.min(textChuan.length, pos + tkClean.length + 80));
                if (/\.(?:\s|$)/.test(doanSau.slice(0, tkClean.length + 25))) {
                    return true; // Thực tế cuối câu/dòng tại tu_khoa_tim ĐÃ CÓ dấu chấm -> AI ảo giác -> loại bỏ
                }
            }
        }
        return false;
    };

    const laLoiSoLieuToanHoc = (item) => {
        let nd = (item && typeof item === 'object') ? String(item.noi_dung || '') : String(item || '');
        let low = nd.normalize('NFC').toLowerCase();
        return /(đáp số|phép tính|kết quả|sai số|chữ số 0|tính sai)/.test(low) && /\d[\d\s.,]*\d/.test(low);
    };

    let dsLoiNhoSach = [];
    dsLoiNho.forEach(item => {
        if (laAoGiacThieuChu(item)) return;
        if (laLoiSoLieuToanHoc(item)) {
            dsLoiKT.push(item);
            sp.dat = false;
            return;
        }
        dsLoiNhoSach.push(item);
    });

    const chuanHoaSoVN = (n) => Number(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const suaSuyDienNguocToanHoc = (item) => {
        if (!item || typeof item !== 'object') return item;
        let nd = String(item.noi_dung || '');
        let nguon = (String(item.trich_nguyen_van || '') + ' ' + nd).replace(/[.,](?=\d{3}\b)/g, '');
        let mEq = nguon.match(/(\d[\d\s]*(?:\s*\+\s*\d[\d\s]*)+)\s*=\s*(\d[\d\s]*)/);
        if (!mEq) return item;

        let soHang = mEq[1].split('+').map(s => parseInt(s.replace(/\s+/g, ''), 10)).filter(n => !isNaN(n));
        let kqPhepTinh = parseInt(mEq[2].replace(/\s+/g, ''), 10);
        if (soHang.length < 2 || isNaN(kqPhepTinh)) return item;

        let tongThucTe = soHang.reduce((a, b) => a + b, 0);
        if (tongThucTe === kqPhepTinh && /(ghi thừa|thừa\s*\d+\s*chữ số 0|kết quả đúng phải là|đồng quỹ lớp)/i.test(nd)) {
            let tk = String(item.tu_khoa_tim || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
            let dapSoGoc = '';
            if (textChuan && tk) {
                let pos = textChuan.indexOf(tk);
                if (pos !== -1) {
                    let doanQuanh = textChuan.slice(Math.max(0, pos - 200), Math.min(textChuan.length, pos + tk.length + 200));
                    let mDs = doanQuanh.match(/đáp số\s*:\s*([\d\s.,]+(?:đồng)?)/i);
                    if (mDs) dapSoGoc = mDs[1].trim();
                }
            }
            let kqChuanStr = chuanHoaSoVN(tongThucTe);
            item.noi_dung = `Phép tính ${mEq[1].trim()} = ${kqChuanStr} là ĐÚNG. Tuy nhiên dòng Đáp số trong giáo án` +
                (dapSoGoc ? ` ("${dapSoGoc}")` : '') +
                ` không khớp với kết quả phép tính (cần sửa Đáp số thành ${kqChuanStr}).`;
            if (sp.chinh_xac_kien_thuc && /(ghi nhầm thừa|thừa\s*\d+\s*chữ số 0)/i.test(sp.chinh_xac_kien_thuc)) {
                sp.chinh_xac_kien_thuc = `Phát hiện lỗi sai đáp số trong bài Toán: Phép tính cho kết quả ${kqChuanStr}, nhưng dòng Đáp số ghi thiếu/lệch giá trị so với kết quả phép tính.`;
            }
        }
        return item;
    };

    const laAoGiacDapSoDaDung = (item) => {
        if (!textChuan || !item || typeof item !== 'object') return false;
        let nd = String(item.noi_dung || '');
        let nguon = nd.replace(/[.,](?=\d{3}\b)/g, '');
        let mEq = nguon.match(/(\d[\d\s]*(?:\s*\+\s*\d[\d\s]*)+)\s*=\s*(\d[\d\s]*)/);
        if (!mEq) return false;
        let soHang = mEq[1].split('+').map(s => parseInt(s.replace(/\s+/g, ''), 10)).filter(n => !isNaN(n));
        let kqPhepTinh = parseInt(mEq[2].replace(/\s+/g, ''), 10);
        if (soHang.length < 2 || isNaN(kqPhepTinh)) return false;
        let tongThucTe = soHang.reduce((a, b) => a + b, 0);
        if (tongThucTe !== kqPhepTinh) return false;

        let tk = String(item.tu_khoa_tim || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
        let pos = tk ? textChuan.indexOf(tk) : -1;
        if (pos === -1) {
            let soDau = String(soHang[0]);
            pos = textChuan.replace(/\s+/g, '').indexOf(soDau);
            if (pos === -1) return false;
        }
        let doanQuanh = textChuan.slice(Math.max(0, pos - 250), Math.min(textChuan.length, pos + 350));
        let mDs = doanQuanh.match(/đáp\s*số\s*:?\s*([\d\s.,]+)/i);
        if (mDs) {
            let soDapSoThucTe = parseInt(mDs[1].replace(/[^\d]/g, ''), 10);
            if (!isNaN(soDapSoThucTe) && soDapSoThucTe === tongThucTe) {
                return true; // Đáp số trong giáo án thực tế ĐÃ ĐÚNG bằng tổng -> AI báo nhầm -> loại bỏ
            }
        }
        return false;
    };

    // [HẬU KIỂM CỨNG MỤC TIÊU & ĐỒ DÙNG]: Tự động phát hiện lỗi copy-paste vần/âm từ bài khác (VD: Bài ach, êch, ich nhưng Yêu cầu cần đạt / Đồ dùng ghi anh, ênh, inh)
    try {
        let vanBanGoc = String(noiDungGiaoAn || '').normalize('NFC');
        let dsDoanTiet = vanBanGoc.split(/(?=TIẾT\s+\d+\s*[-–:]\s*BÀI\s+\d+)/i);
        dsDoanTiet.forEach(doan => {
            let mTieuDe = doan.match(/^(TIẾT\s+(\d+)\s*[-–:]\s*BÀI\s+\d+\s*:\s*([^\n\r(]+))/i);
            if (!mTieuDe) return;
            let soTiet = mTieuDe[2];
            let phanVanRaw = mTieuDe[3].trim().toLowerCase();
            if (!phanVanRaw.includes(',')) return;
            let dsVanTieuDe = phanVanRaw.split(',').map(s => s.trim()).filter(s => s.length >= 1 && s.length <= 6 && !/\s/.test(s));
            if (dsVanTieuDe.length < 2) return;

            let idxHoatDong = doan.search(/(?:^|\n)\s*(?:(?:III|3)[.\s]+(?:CÁC\s+)?HOẠT\s+ĐỘNG|1\.\s*Hoạt\s+động\s+(?:mở\s+đầu|khởi\s+động)|Hoạt\s+động\s+của\s+giáo\s+viên)/i);
            let doanDau = idxHoatDong !== -1 ? doan.slice(0, idxHoatDong) : doan.slice(0, 1100);
            let dsCumVanTim = doanDau.match(/(?:vần|âm|chữ mẫu)\s+([a-zàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]+(?:\s*,\s*[a-zàáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]+)+)/gi) || [];
            let daBaoVan = new Set();
            dsCumVanTim.forEach(cum => {
                let cumLower = cum.toLowerCase();
                let dsVanTrongCum = cumLower.replace(/^(?:vần|âm|chữ mẫu)\s+/i, '').split(',').map(s => s.trim()).filter(s => s.length >= 1 && s.length <= 6 && !/\s/.test(s));
                if (dsVanTrongCum.length < 2) return;
                let coKhopTieuDe = dsVanTrongCum.some(v => dsVanTieuDe.includes(v));
                if (!coKhopTieuDe) {
                    let keyBao = `${soTiet}_${dsVanTrongCum.join(',')}`;
                    if (daBaoVan.has(keyBao)) return;
                    daBaoVan.add(keyBao);
                    let dongChua = doanDau.split(/\r?\n/).find(l => l.toLowerCase().includes(cumLower)) || cum;
                    let tuKhoa = dongChua.replace(/^[-+*•\s]+/, '').trim().split(/\s+/).slice(0, 7).join(' ');
                    let daCoTrongAi = dsLoiKT.some(it => String(it.noi_dung || '').toLowerCase().includes(dsVanTrongCum[0]));
                    if (!daCoTrongAi) {
                        dsLoiKT.push({
                            vi_tri: `Tiếng Việt - Tiết ${soTiet}`,
                            noi_dung: `Lỗi copy-paste nhầm mục tiêu/đồ dùng từ bài khác: Tiêu đề bài dạy "${dsVanTieuDe.join(', ')}" nhưng nội dung bên dưới lại ghi "${cum.trim()}".`,
                            tu_khoa_tim: tuKhoa
                        });
                        sp.dat = false;
                        sp.chinh_xac_kien_thuc = `Phát hiện lỗi sai nội dung mục tiêu/đồ dùng ở Tiếng Việt (Tiết ${soTiet}): ghi nhầm "${dsVanTrongCum.join(', ')}" thay vì "${dsVanTieuDe.join(', ')}".`;
                        kq.goi_y_nhan_xet_theo_mon = kq.goi_y_nhan_xet_theo_mon || {};
                        if (!kq.goi_y_nhan_xet_theo_mon['Tiếng Việt']) {
                            kq.goi_y_nhan_xet_theo_mon['Tiếng Việt'] = `Rà soát lại Tiết ${soTiet}: sửa mục tiêu và đồ dùng từ "${dsVanTrongCum.join(', ')}" thành "${dsVanTieuDe.join(', ')}" cho khớp với tên bài.`;
                        }
                    }
                }
            });
        });
    } catch (eCheckVan) {}

    dsLoiKT = dsLoiKT
        .filter(item => !laAoGiacThieuChu(item))
        .map(suaSuyDienNguocToanHoc)
        .filter(item => !laAoGiacDapSoDaDung(item));
    if (dsLoiKT.length > 0) {
        sp.dat = false;
    } else if (sp.dat === false && /(đáp số|phép tính|thiếu.*chữ số 0)/i.test(String(sp.chinh_xac_kien_thuc || ''))) {
        sp.dat = true;
        sp.chinh_xac_kien_thuc = 'Các phép tính, đáp số và nội dung kiến thức trong giáo án chuẩn xác.';
    }

    sp.loi_kien_thuc = dsLoiKT;
    sp.loi_nho_nhac_nho = dsLoiNhoSach;
    kq.danh_gia_su_pham = sp;
    kq.loi_nho_nhac_nho = []; // đã gộp vào danh_gia_su_pham.loi_nho_nhac_nho, tránh hiển thị trùng / chưa lọc
    return kq;
};

// Chọn AI duyệt giáo án: 'claude' (mặc định) hoặc 'gemini' (cách cũ). Lưu theo máy để lần sau giữ nguyên lựa chọn.
window.layNhaCungCapAIGA = function() {
    let v = '';
    try { v = String(localStorage.getItem('GA_NHA_CUNG_CAP_AI') || ''); } catch (e) {}
    return (v === 'gemini') ? 'gemini' : 'claude';
};
window.luuNhaCungCapAIGA = function(v) {
    try { localStorage.setItem('GA_NHA_CUNG_CAP_AI', v === 'gemini' ? 'gemini' : 'claude'); } catch (e) {}
};

window.chuyenVaChayAiDuyetGA = async function(giaoAnId, epChayLai = false) {
    let ga = (window.duLieuGiaoAnToanCuc || []).find(x => x.id === giaoAnId);
    if (!ga) return;
    let vungKQ = document.getElementById('vungKetQuaAiDuyetGA');
    if (vungKQ) {
        vungKQ.classList.remove('hidden');
        vungKQ.innerHTML = `<div class="p-2.5 bg-indigo-50 border border-indigo-200 rounded text-indigo-800 font-semibold text-xs">Đang chuyển sang chế độ Xem đúng bài để trích xuất nội dung...</div>`;
    }
    if (typeof window.chuyenCheDoXemGiaoAnGA === 'function') {
        window.chuyenCheDoXemGiaoAnGA('bai_hoc');
    }
    for (let t = 0; t < 60; t++) {
        await new Promise(r => setTimeout(r, 250));
        if (window.trichXuatTextGiaoAnChoAIGA(ga.fileId)) break;
    }
    await window.chayAiDuyetGiaoAnGA(giaoAnId, epChayLai, true);
};

window.chayAiDuyetGiaoAnGA = async function(giaoAnId, epChayLai = false, boQuaCanhBao = false) {
    let ga = (window.duLieuGiaoAnToanCuc || []).find(x => x.id === giaoAnId);
    if (!ga) return;

    let yeuCauThem = document.getElementById('inpYeuCauThemAIGA')?.value.trim() || '';
    let tenMauKey = (window._tepGiaoAnMauAIGA && window._tepGiaoAnMauAIGA.tenFile) ? window._tepGiaoAnMauAIGA.tenFile : '';
    let vanTayBangChuan = '';
    try {
        let bcTam = window.taoBangChuanDuyetGiaoAnGA(ga);
        let chuoi = JSON.stringify((bcTam && bcTam.danhSachTietChuan || []).map(t => [t.mon, t.lop, t.thu, t.buoi, t.tietTkb, t.tietPPCT, t.tenBaiChuan, t.tichHopPPCT]));
        let h = 0;
        for (let i = 0; i < chuoi.length; i++) { h = ((h << 5) - h + chuoi.charCodeAt(i)) | 0; }
        vanTayBangChuan = (h >>> 0).toString(36);
    } catch (eVt) {}
    let nhaCungCapAI = window.layNhaCungCapAIGA();
    let cacheKey = `${ga.id}_${ga.ngaySua || ga.ngayTai || ''}_${yeuCauThem}_${tenMauKey}_${vanTayBangChuan}${nhaCungCapAI === 'claude' ? '_claude' : ''}`;
    let vungKQ = document.getElementById('vungKetQuaAiDuyetGA');
    let btn = document.getElementById('btnChayAiDuyetGA');

    window._giaoAnDangDuyetIdGA = giaoAnId;

    if (!boQuaCanhBao && typeof _trangThaiTimKiemGA === 'object' && _trangThaiTimKiemGA.cheDoHienTai !== 'bai_hoc') {
        if (btn) {
            btn.disabled = true;
            btn.innerHTML = `<div class="dong-ho-quay dhq-nho text-white"></div><span>Đang chuyển sang PDF...</span>`;
        }
        await window.chuyenVaChayAiDuyetGA(giaoAnId, epChayLai);
        return;
    }
    const txtGoc = '<span>✨ AI duyệt giáo án</span>';
    let cachedKq = !epChayLai ? window.docCacheAiDuyetLocalGA(cacheKey) : null;
    if (cachedKq) {
        let kqCached = (cachedKq && cachedKq.ketQua) ? cachedKq.ketQua : cachedKq;
        let bcCached = (cachedKq && cachedKq.bangChuan) ? cachedKq.bangChuan : window.taoBangChuanDuyetGiaoAnGA(ga);
        if (typeof window.luuNeoLichSuLoiGA === 'function') {
            window.luuNeoLichSuLoiGA(ga, kqCached, window.trichXuatTextGiaoAnChoAIGA(ga.fileId));
        }
        window.hienThiKetQuaAiDuyetGA(kqCached, bcCached);
        if (btn) { btn.disabled = false; btn.innerHTML = txtGoc; }
        return;
    }
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<div class="dong-ho-quay dhq-nho text-white"></div><span>Đang kiểm tra...</span>`;
    }
    if (vungKQ) {
        vungKQ.classList.remove('hidden');
        vungKQ.innerHTML = `<div class="p-2.5 bg-indigo-50 border border-indigo-200 rounded text-indigo-800 font-semibold">Đang lấy số tiết TKB, đối chiếu Sổ đầu bài &amp; PPCT...</div>`;
    }

    let buocDangChay = 'Khởi tạo bảng chuẩn';
    try {
        if ((typeof duLieuTKBGopDaMap === 'undefined' || !Array.isArray(duLieuTKBGopDaMap) || duLieuTKBGopDaMap.length === 0) && typeof taiDuLieuSoDauBaiTuMayChu === 'function') {
            await taiDuLieuSoDauBaiTuMayChu();
        }
        let bangChuan = window.taoBangChuanDuyetGiaoAnGA(ga);
        buocDangChay = 'Trích xuất nội dung giáo án';
        let noiDungGiaoAn = window.trichXuatTextGiaoAnChoAIGA(ga.fileId);
        if (noiDungGiaoAn) {
            bangChuan.mucLucTimThayTrongGiaoAn = window.trichXuatMucLucGiaoAnGA(noiDungGiaoAn);
        }

        buocDangChay = 'Kết nối máy chủ AI';
        const phanHoi = await fetchVoiCoCheThuLai(CAU_HINH_FRONTEND.URL_API_MAY_CHU, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'aiDuyetGiaoAn',
                fileIdGiaoAn: ga.fileId,
                noiDungGiaoAn: noiDungGiaoAn,
                bangChuan: bangChuan,
                yeuCauThem: yeuCauThem,
                tepGiaoAnMau: window._tepGiaoAnMauAIGA || null,
                nhaCungCapAI: nhaCungCapAI
            })
        }, 1, 200000);   // máy chủ tự dừng sau ~130 giây (gói Gemini miễn phí hay quá tải) nên luôn trả lời trước mốc này

        const kq = await phanHoi.json();
        if (kq && kq.trangThai === 'thanh_cong' && kq.ketQua) {
            buocDangChay = 'Hiển thị kết quả AI';
            let bangChuanChuanXac = kq.bangChuan || bangChuan;
            let ketQuaDaLoc = window.hauKiemKetQuaAiGA(kq.ketQua, noiDungGiaoAn);
            if (typeof window.luuNeoLichSuLoiGA === 'function') {
                window.luuNeoLichSuLoiGA(ga, ketQuaDaLoc, noiDungGiaoAn);
            }
            window.luuCacheAiDuyetLocalGA(cacheKey, { ketQua: ketQuaDaLoc, bangChuan: bangChuanChuanXac });
            window.hienThiKetQuaAiDuyetGA(ketQuaDaLoc, bangChuanChuanXac);
        } else {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'AI không trả về kết quả hợp lệ.');
        }
    } catch (err) {
        console.error('[AI Duyet GA Error at ' + buocDangChay + ']:', err);
        if (vungKQ) {
            let chiTietStack = (err && err.stack) ? String(err.stack).split('\n').slice(0, 3).join(' | ') : '';
            vungKQ.classList.remove('hidden');
            let nutDuyetLaiGemini = (nhaCungCapAI === 'claude') ? `<button type="button" onclick="luuNhaCungCapAIGA('gemini'); let s = document.getElementById('chonNhaCungCapAIGA'); if (s) s.value = 'gemini'; chayAiDuyetGiaoAnGA('${String(giaoAnId).replace(/'/g, "\\'").replace(/"/g, '&quot;')}', true)" class="mt-1.5 w-full py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold rounded cursor-pointer">↻ Duyệt lại bằng Gemini</button>` : '';
            vungKQ.innerHTML = `<div class="p-2 bg-rose-50 border border-rose-300 rounded text-rose-700 font-bold">⚠️ [${buocDangChay}] ${err && err.message ? err.message : err}${chiTietStack ? `<div class="mt-1 text-[10px] font-normal text-rose-600 break-all">${chiTietStack}</div>` : ''}${nutDuyetLaiGemini}</div>`;
        }
    } finally {
        if (btn) {
            btn.disabled = false;
            btn.innerHTML = txtGoc;
        }
    }
};

window.timTuKhoaThucTeChoMucGA = function(mon, tietPpct, tuKhoaAi, moTaThem, bangChuan) {
    let tk = String(tuKhoaAi || '').trim();
    if (tk && tk.length >= 6 && !/^(hđtn|ls&đl|tnxh|gdtc|mĩ thuật|âm nhạc|tin học|tiếng anh|đạo đức|toán|tiếng việt)\d*$/i.test(tk)) {
        return tk;
    }
    let norm = s => String(s || '').trim().toLowerCase().normalize('NFC');
    let tietNum = String(tietPpct || '').replace(/\D/g, '');
    if (bangChuan && Array.isArray(bangChuan.danhSachTietChuan)) {
        let match = bangChuan.danhSachTietChuan.find(t =>
            t && (norm(t.mon) === norm(mon) || norm(t.mon).includes(norm(mon))) &&
            (!tietNum || String(t.tietPPCT || '').replace(/\D/g, '') === tietNum)
        ) || bangChuan.danhSachTietChuan.find(t => t && norm(t.mon) === norm(mon));
        if (match && match.tenBaiChuan) {
            return window.tachTenBaiCotLoiGA ? (window.tachTenBaiCotLoiGA(match.tenBaiChuan) || match.tenBaiChuan) : match.tenBaiChuan;
        }
    }
    let mQuote = String(moTaThem || '').match(/["“']([^"”']{6,80})["”']/);
    if (mQuote && mQuote[1]) return mQuote[1].trim();
    if (tietNum) return `Tiết ${tietNum}`;
    return String(mon || '').replace(/\d+$/, '').trim();
};

window.taoNutGhimViTriTuVanBanGA = function(vanBan, viTriOpt, tuKhoaOpt, bangChuan, mauCls = 'bg-rose-200 hover:bg-rose-300 text-rose-950', monOpt = '', tietOpt = '') {
    let textAll = `${viTriOpt || ''} ${vanBan || ''}`.trim();
    let tk = String(tuKhoaOpt || '').trim();
    let mon = String(monOpt || '').trim();
    let tiet = String(tietOpt || '').replace(/\D/g, '');

    // Nhãn tiết chuẩn kiểu mới: "Thứ 2 - Chiều - Tiết 2 - TC Toán (Tiết PPCT 23)"
    let mNhanTiet = textAll.match(/Tiết\s*\d+(?:\s*\+\s*\d+)?\s*[-–]\s*([^()\-–]+?)\s*\(\s*Tiết\s*PPCT\s*(\d{1,3})\s*\)/i);
    if (mNhanTiet) {
        if (!mon || /^thứ\s/i.test(mon)) mon = mNhanTiet[1].trim();
        if (!tiet) tiet = mNhanTiet[2];
    }
    if (!mon && viTriOpt) {
        let mMon = String(viTriOpt).split(/[-–:(]/)[0].trim();
        if (mMon && mMon.length <= 40 && !/^thứ\s/i.test(mMon)) mon = mMon;
    }
    if (!mon && textAll) {
        let mMonTxt = textAll.match(/\b(Tiếng Việt|Toán|Khoa học|Lịch sử và Địa lí|LS&ĐL|Tự nhiên và Xã hội|TNXH|Hoạt động trải nghiệm|HĐTN\d*|Đạo đức|Công nghệ|Tin học|Tiếng Anh|Âm nhạc|Mĩ thuật|Mỹ thuật|GDTC)\b/i);
        if (mMonTxt) mon = mMonTxt[1];
    }
    if (!tiet && textAll) {
        let mTiet = textAll.match(/Tiết\s*PPCT\s*(\d{1,3})\b/i) || textAll.match(/(?:Tiết\s*(?:PPCT)?|PPCT|\bT)\s*(\d{1,3})\b/i);
        if (mTiet) tiet = mTiet[1];
    }
    let trang = '';
    if (textAll) {
        let mTrang = textAll.match(/(?:Trang|Tr\.?)\s*(\d{1,3})\b/i);
        if (mTrang) trang = mTrang[1];
    }
    if (!tk) {
        let mQuote = textAll.match(/["“']([^"”']{5,80})["”']/);
        if (mQuote && mQuote[1]) tk = mQuote[1].trim();
        else if (mon || tiet) {
            tk = window.timTuKhoaThucTeChoMucGA(mon, tiet, '', textAll, bangChuan);
        }
    }
    if (!tk && !mon && !tiet && !trang) return '';
    let tkEsc = String(tk || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
    let monEsc = String(mon || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
    return ` <button type="button" onclick="nhayToiViTriAiChiRaGA('${tkEsc}', '${monEsc}', '${tiet}', '${trang}')" class="ml-1 px-1.5 py-0.5 ${mauCls} rounded text-[10px] font-bold cursor-pointer inline-flex items-center" title="Cuộn thẳng tới vị trí này trong giáo án để kiểm chứng">📍 Tới vị trí</button>`;
};

window.hienThiKetQuaAiDuyetGA = function(kq, bangChuan) {
    window._bangChuanAiHienTaiGA = bangChuan || null;
    let vungKQ = document.getElementById('vungKetQuaAiDuyetGA');
    if (!vungKQ || !kq) return;
    if (Array.isArray(kq) && kq.length > 0) kq = kq[0];
    window._ketQuaAiHienTaiGA = kq;

    const renderThe = (tieuDe, dat, tomTat, chiTietHtml) => {
        let cls = dat ? 'bg-emerald-50 border-emerald-300 text-emerald-900' : 'bg-rose-50 border-rose-300 text-rose-900';
        let icon = dat ? '✔' : '⚠';
        return `<div class="p-2 rounded border ${cls}">
            <div class="font-extrabold">${icon} ${tieuDe}</div>
            <div class="mt-0.5 text-[11px]">${tomTat || ''}</div>
            ${chiTietHtml || ''}
        </div>`;
    };

    let chuaCoPhanCongTKB = !!(bangChuan && Number(bangChuan.tongTietPhanCong || 0) <= 0);

    let dt = kq.du_tiet || {};
    let dtDat = chuaCoPhanCongTKB ? false : !!dt.dat;
    let dtTomTat = chuaCoPhanCongTKB
        ? `Không có tiết phân công trên TKB Tuần ${bangChuan.tuan || '?'} (0 tiết) để đối chiếu.`
        : (dt.tom_tat || '');
    let dtChiTiet = (!chuaCoPhanCongTKB && Array.isArray(dt.chi_tiet_mon) && dt.chi_tiet_mon.some(m => m && !m.dat))
        ? `<ul class="mt-1 list-disc pl-4 text-[11px] space-y-0.5">${dt.chi_tiet_mon.filter(m => m && !m.dat).map(m => {
            let btnDt = window.taoNutGhimViTriTuVanBanGA(m.ghi_chu || '', m.mon || '', m.tu_khoa_tim || '', bangChuan, 'bg-rose-200 hover:bg-rose-300 text-rose-950', m.mon || '', '');
            return `<li><b>${m.mon} (${m.lop})</b>: Soạn ${m.tiet_giao_an}/${m.tiet_tkb} tiết — ${m.ghi_chu}${btnDt}</li>`;
        }).join('')}</ul>`
        : '';

    let tb = kq.ten_bai_ppct || {};
    let tbDat = chuaCoPhanCongTKB ? false : !!tb.dat;
    let tbTomTat = chuaCoPhanCongTKB
        ? `Chưa có phân công môn/bài trên TKB Tuần ${bangChuan.tuan || '?'} để đối chiếu SĐB / PPCT.`
        : (tb.tom_tat || '');
    let dsLechBaiShow = (!chuaCoPhanCongTKB && Array.isArray(tb.danh_sach_lech)) ? tb.danh_sach_lech.filter(Boolean) : [];
    let tbChiTiet = dsLechBaiShow.length > 0
        ? `<ul class="mt-1 space-y-1 text-[11px]">${dsLechBaiShow.map((x, idx) => {
            let tkRawTb = x.tu_khoa_tim || x.ten_bai_giao_an || x.ten_bai_ppct || x.mon || '';
            let btn = window.taoNutGhimViTriTuVanBanGA(x.ket_luan || '', `${x.mon || ''} (T${x.tiet_ppct || ''})`, tkRawTb, bangChuan, 'bg-rose-200 hover:bg-rose-300 text-rose-950', x.mon || '', x.tiet_ppct || '');
            return `<li class="flex items-start gap-1.5"><input type="checkbox" checked data-loai-loi="lech_bai" data-idx="${idx}" onchange="capNhatTrangThaiChonLoiAiGA(this)" class="chk-chon-loi-ai-ga mt-0.5 accent-emerald-600 cursor-pointer flex-none" title="Chọn ghi lỗi này vào nhận xét; bỏ tích nếu AI duyệt nhầm"><div class="flex-1 min-w-0"><span class="noi-dung-loi-ai-txt"><b>${x.mon} (T${x.tiet_ppct})</b>: Chuẩn "<i>${x.ten_bai_ppct}</i>" ≠ GA "<i>${x.ten_bai_giao_an}</i>"${x.ket_luan ? ` — <span class="text-rose-800">${x.ket_luan}</span>` : ''}</span>${btn}</div></li>`;
        }).join('')}</ul>`
        : '';

    let th = kq.noi_dung_tich_hop || {};
    let dsTichHopChuan = (bangChuan && Array.isArray(bangChuan.danhSachTietChuan))
        ? bangChuan.danhSachTietChuan.filter(t => t && String(t.tichHopPPCT || '').trim() !== '')
        : [];
    let khongCoTichHopTuan = !!(bangChuan && Array.isArray(bangChuan.danhSachTietChuan) && bangChuan.danhSachTietChuan.length > 0 && dsTichHopChuan.length === 0 && (!Array.isArray(th.chi_tiet) || th.chi_tiet.length === 0));

    let thDat = chuaCoPhanCongTKB ? false : (khongCoTichHopTuan ? true : !!th.dat);
    let thTomTat = chuaCoPhanCongTKB
        ? `Chưa có môn phân công trên TKB Tuần ${bangChuan.tuan || '?'} để kiểm tra tích hợp.`
        : (khongCoTichHopTuan
            ? ('Trong tuần không có môn nào tích hợp' +
               `<div class="mt-0.5 text-[10px] text-slate-500">Đã tra ${bangChuan.danhSachTietChuan.length} tiết (${kq._phienBanAi || 'máy chủ bản cũ'}): ${bangChuan.danhSachTietChuan.map(x => `${x.mon}(T${x.tietPPCT})`).join(', ')}</div>`)
            : (th.tom_tat || (dsTichHopChuan.length > 0 ? `Có tích hợp ở môn: ${Array.from(new Set(dsTichHopChuan.map(x => x.mon))).join(', ')}` : '')));
    let thChiTiet = '';
    if (!khongCoTichHopTuan) {
        if (Array.isArray(th.chi_tiet) && th.chi_tiet.length > 0) {
            let idxLoiTH = 0;
            thChiTiet = `<ul class="mt-1 space-y-1 text-[11px]">${th.chi_tiet.filter(Boolean).map(x => {
                let tkRaw = window.timTuKhoaThucTeChoMucGA(x.mon, x.tiet_ppct, x.tu_khoa_tim, (x.yeu_cau_ppct || '') + ' ' + (x.thuc_te_giao_an || ''), bangChuan);
                let tk = String(tkRaw || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                let monArg = String(x.mon || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                let tietArg = String(x.tiet_ppct || '').replace(/\D/g, '');
                let btnCls = x.dat ? 'bg-emerald-200 hover:bg-emerald-300 text-emerald-950' : 'bg-rose-200 hover:bg-rose-300 text-rose-950';
                let btn = tk ? ` <button type="button" onclick="nhayToiViTriAiChiRaGA('${tk}', '${monArg}', '${tietArg}')" class="ml-1 px-1.5 py-0.5 ${btnCls} rounded text-[10px] font-bold cursor-pointer inline-flex items-center" title="Cuộn thẳng tới vị trí tiết này trong giáo án để kiểm chứng">📍 Tới vị trí</button>` : '';
                let chiTiet2Tang = ` <span class="text-[10px] font-bold">(${x.da_co_muc_tieu === false ? '<span class="text-rose-700">Thiếu Mục tiêu</span>' : '<span class="text-emerald-700">Mục tiêu ✓</span>'} · ${x.da_co_hoat_dong === false ? '<span class="text-rose-700">Thiếu Hoạt động</span>' : '<span class="text-emerald-700">Hoạt động ✓</span>'})</span>`;
                let noiDungHtml = `<b>${x.mon} (T${x.tiet_ppct})</b> — PPCT: "<i>${x.yeu_cau_ppct}</i>" → ${x.dat ? '<span class="text-emerald-700 font-bold">Đã thể hiện</span>' : '<span class="text-rose-700 font-bold">Chưa khớp</span>'}${chiTiet2Tang}${x.thuc_te_giao_an ? ` — ${x.thuc_te_giao_an}` : ''}`;
                if (!x.dat) {
                    let curIdx = idxLoiTH++;
                    return `<li class="flex items-start gap-1.5"><input type="checkbox" checked data-loai-loi="tich_hop" data-idx="${curIdx}" onchange="capNhatTrangThaiChonLoiAiGA(this)" class="chk-chon-loi-ai-ga mt-0.5 accent-emerald-600 cursor-pointer flex-none" title="Chọn ghi lỗi này vào nhận xét; bỏ tích nếu AI duyệt nhầm"><div class="flex-1 min-w-0"><span class="noi-dung-loi-ai-txt">${noiDungHtml}</span>${btn}</div></li>`;
                }
                return `<li class="pl-4 list-disc list-inside">${noiDungHtml}${btn}</li>`;
            }).join('')}</ul>`;
            // Bổ sung các tiết tích hợp có trong PPCT nhưng AI không trả chi tiết -> vẫn hiện đủ kèm nút Tới vị trí
            const soTietTH = (v) => { let m = String(v || '').match(/\d+/); return m ? String(Number(m[0])) : ''; };
            const daCoTH = th.chi_tiet.filter(Boolean).map(x => ({ mon: window.chuanMonSoKhopGA(x.mon), tiet: soTietTH(x.tiet_ppct) }));
            let dsThieuTH = dsTichHopChuan.filter(x => {
                let m = window.chuanMonSoKhopGA(x.mon), t = soTietTH(x.tietPPCT);
                return !daCoTH.some(d => d.mon === m && (!d.tiet || !t || d.tiet === t));
            });
            if (dsThieuTH.length > 0) {
                thChiTiet += `<ul class="mt-1 space-y-1 text-[11px]">${dsThieuTH.map(x => {
                    let tkRaw = window.timTuKhoaThucTeChoMucGA(x.mon, x.tietPPCT, x.tenBaiChuan || x.tenBaiPPCT || '', x.tichHopPPCT || '', bangChuan);
                    let tk = String(tkRaw || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                    let monArg = String(x.mon || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                    let tietArg = String(x.tietPPCT || '').replace(/\D/g, '');
                    let btn = tk ? ` <button type="button" onclick="nhayToiViTriAiChiRaGA('${tk}', '${monArg}', '${tietArg}')" class="ml-1 px-1.5 py-0.5 bg-amber-200 hover:bg-amber-300 text-amber-950 rounded text-[10px] font-bold cursor-pointer inline-flex items-center" title="Cuộn thẳng tới vị trí tiết này trong giáo án để kiểm chứng">📍 Tới vị trí</button>` : '';
                    return `<li class="pl-4 list-disc list-inside"><b>${x.mon} (T${x.tietPPCT})</b> — PPCT: "<i>${x.tichHopPPCT}</i>" → <span class="text-amber-700 font-bold">AI chưa trả chi tiết, vui lòng kiểm tra trực tiếp</span>${btn}</li>`;
                }).join('')}</ul>`;
            }
        } else if (dsTichHopChuan.length > 0) {
            thChiTiet = `<ul class="mt-1 list-disc pl-4 text-[11px] space-y-0.5">${dsTichHopChuan.map(x => {
                let tkRaw = window.timTuKhoaThucTeChoMucGA(x.mon, x.tietPPCT, x.tenBaiChuan || x.tenBaiPPCT || '', x.tichHopPPCT || '', bangChuan);
                let tk = String(tkRaw || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                let monArg = String(x.mon || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
                let tietArg = String(x.tietPPCT || '').replace(/\D/g, '');
                let btn = tk ? ` <button type="button" onclick="nhayToiViTriAiChiRaGA('${tk}', '${monArg}', '${tietArg}')" class="ml-1 px-1.5 py-0.5 bg-emerald-200 hover:bg-emerald-300 text-emerald-950 rounded text-[10px] font-bold cursor-pointer inline-flex items-center" title="Cuộn thẳng tới vị trí tiết này trong giáo án để kiểm chứng">📍 Tới vị trí</button>` : '';
                return `<li><b>${x.mon} (T${x.tietPPCT})</b>: <i>${x.tichHopPPCT}</i>${btn}</li>`;
            }).join('')}</ul>`;
        }
    }

    let sp = kq.danh_gia_su_pham || {};
    let spChiTietParts = [];
    let dsLoiKienThuc = Array.isArray(sp.loi_kien_thuc) ? sp.loi_kien_thuc.filter(Boolean) : [];
    if (sp.chinh_xac_kien_thuc || dsLoiKienThuc.length > 0) {
        let htmlLoiKT = dsLoiKienThuc.length > 0
            ? `<ul class="mt-1 space-y-1 text-rose-800 font-semibold">${dsLoiKienThuc.map((lk, idx) => {
                if (lk && typeof lk === 'object') {
                    let vt = lk.vi_tri ? `<b>${lk.vi_tri}:</b> ` : '';
                    let nd = lk.noi_dung || '';
                    let btn = window.taoNutGhimViTriTuVanBanGA(nd, lk.vi_tri || '', lk.tu_khoa_tim || '', bangChuan, 'bg-rose-200 hover:bg-rose-300 text-rose-950');
                    return `<li class="flex items-start gap-1.5"><input type="checkbox" checked data-loai-loi="kien_thuc" data-idx="${idx}" onchange="capNhatTrangThaiChonLoiAiGA(this)" class="chk-chon-loi-ai-ga mt-0.5 accent-emerald-600 cursor-pointer flex-none" title="Chọn ghi lỗi này vào nhận xét; bỏ tích nếu AI duyệt nhầm"><div class="flex-1 min-w-0"><span class="noi-dung-loi-ai-txt">${vt}${nd}</span>${btn}</div></li>`;
                }
                let btnStrKt = window.taoNutGhimViTriTuVanBanGA(String(lk || ''), '', '', bangChuan, 'bg-rose-200 hover:bg-rose-300 text-rose-950');
                return `<li class="flex items-start gap-1.5"><input type="checkbox" checked data-loai-loi="kien_thuc" data-idx="${idx}" onchange="capNhatTrangThaiChonLoiAiGA(this)" class="chk-chon-loi-ai-ga mt-0.5 accent-emerald-600 cursor-pointer flex-none" title="Chọn ghi lỗi này vào nhận xét; bỏ tích nếu AI duyệt nhầm"><div class="flex-1 min-w-0"><span class="noi-dung-loi-ai-txt">${lk}</span>${btnStrKt}</div></li>`;
            }).join('')}</ul>`
            : '';
        spChiTietParts.push(`<div><b>• Độ chính xác kiến thức (Phép tính, Đáp án, Kiến thức môn):</b> ${sp.chinh_xac_kien_thuc || ''}${htmlLoiKT}</div>`);
    }
    let mucTieuTichHopTxt = khongCoTichHopTuan
        ? 'Trong tuần không có môn nào tích hợp.'
        : (sp.muc_tieu_va_tich_hop || '');
    if (mucTieuTichHopTxt) {
        spChiTietParts.push(`<div><b>• Tích hợp (Chuẩn – Đủ – Đúng; Mục tiêu ↔ Hoạt động):</b> ${mucTieuTichHopTxt}</div>`);
    }
    if (sp.muc_tieu_va_hoat_dong) {
        spChiTietParts.push(`<div><b>• Mục tiêu ↔ Hoạt động (Phù hợp – Rõ ràng – Đáp ứng mục tiêu):</b> ${sp.muc_tieu_va_hoat_dong}</div>`);
    }
    // Đánh giá từng tiết: mục tiêu (I) có hoạt động (III) tương ứng hay chưa
    const escDG = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let dsDGTiet = Array.isArray(kq.danh_gia_tung_tiet) ? kq.danh_gia_tung_tiet.filter(Boolean) : [];
    if (dsDGTiet.length > 0) {
        let soDat = dsDGTiet.filter(x => x.dat !== false && !x.chua_danh_gia).length;
        let soChuaDG = dsDGTiet.filter(x => x.chua_danh_gia && x.dat !== false).length;
        let dongDG = dsDGTiet.map(x => {
            let ok = x.dat !== false;
            let ghiChu = [];
            if (Array.isArray(x.thieu_muc) && x.thieu_muc.length) ghiChu.push(`<span class="text-rose-700">Thiếu mục: ${escDG(x.thieu_muc.join(', '))}</span>`);
            if (Array.isArray(x.y_chua_co_hoat_dong) && x.y_chua_co_hoat_dong.length) ghiChu.push(`<span class="text-rose-700">Mục tiêu chưa có hoạt động: ${escDG(x.y_chua_co_hoat_dong.join('; '))}</span>`);
            if (x.nhan_xet) ghiChu.push(escDG(x.nhan_xet));
            let btn = (!ok && x.tu_khoa_tim) ? window.taoNutGhimViTriTuVanBanGA(x.nhan_xet || '', x.vi_tri || '', x.tu_khoa_tim, bangChuan, 'bg-rose-200 hover:bg-rose-300 text-rose-950') : '';
            if (ok && x.chua_danh_gia) ghiChu.push('<span class="text-slate-400">AI chưa đánh giá tiết này (bấm ↻ Chạy lại nếu cần)</span>');
            return `<tr class="${ok ? '' : 'bg-rose-50'}"><td class="border px-1 text-center">${!ok ? '❌' : (x.chua_danh_gia ? '⚪' : '✅')}</td><td class="border px-1 whitespace-nowrap">${escDG(x.vi_tri || x.ma)}</td><td class="border px-1">${ghiChu.join('<br>')}${btn}</td></tr>`;
        }).join('');
        spChiTietParts.push(`<details ${soDat < dsDGTiet.length ? 'open' : ''}><summary class="cursor-pointer"><b>• Mục tiêu → Hoạt động từng tiết:</b> đạt ${soDat}/${dsDGTiet.length} tiết${soChuaDG ? ` (${soChuaDG} tiết AI chưa đánh giá)` : ''}</summary>
            <div class="mt-1 overflow-x-auto"><table class="w-full text-[10px] border-collapse"><tbody>${dongDG}</tbody></table></div></details>`);
    }
    if (sp.van_phong && (sp.van_phong.nhan_xet || sp.van_phong.so_loi)) {
        let vpDat = sp.van_phong.dat !== false;
        spChiTietParts.push(`<div><b>• Văn phong sư phạm:</b> <span class="${vpDat ? 'text-emerald-700' : 'text-rose-700'} font-bold">${vpDat ? 'Đạt' : 'Cần chỉnh sửa'}</span> — ${escDG(sp.van_phong.nhan_xet || '')}${sp.van_phong.so_loi ? ` <i>(${sp.van_phong.so_loi} câu cần viết lại, xem mục Nhắc nhở có nhãn [Văn phong])</i>` : ''}</div>`);
    }
    if (sp.doi_chieu_giao_an_mau) {
        spChiTietParts.push(`<div><b>• Đối chiếu giáo án mẫu:</b> ${sp.doi_chieu_giao_an_mau}</div>`);
    }
    if (Array.isArray(sp.diem_can_khac_phuc) && sp.diem_can_khac_phuc.filter(Boolean).length > 0) {
        spChiTietParts.push(`<div><b>• Gợi ý tham khảo:</b><ul class="list-disc pl-4 mt-0.5 space-y-0.5">${sp.diem_can_khac_phuc.filter(Boolean).map(d => {
            if (d && typeof d === 'object') {
                let vtD = d.vi_tri ? `<b>${d.vi_tri}:</b> ` : '';
                let ndD = d.noi_dung || d.mo_ta || '';
                let laSaiMon = /^soạn sai môn/i.test(ndD);
                let btnD = window.taoNutGhimViTriTuVanBanGA(ndD, d.vi_tri || '', d.tu_khoa_tim || '', bangChuan, laSaiMon ? 'bg-rose-200 hover:bg-rose-300 text-rose-950' : 'bg-emerald-200 hover:bg-emerald-300 text-emerald-950');
                return laSaiMon ? `<li class="text-rose-800 font-bold">${vtD}${ndD}${btnD}</li>` : `<li>${vtD}${ndD || JSON.stringify(d)}${btnD}</li>`;
            }
            let btnDStr = window.taoNutGhimViTriTuVanBanGA(String(d || ''), '', '', bangChuan, 'bg-emerald-200 hover:bg-emerald-300 text-emerald-950');
            return `<li>${d}${btnDStr}</li>`;
        }).join('')}</ul></div>`);
    }
    let dsLoiNho = Array.isArray(sp.loi_nho_nhac_nho) ? sp.loi_nho_nhac_nho.filter(Boolean) : [];
    if (Array.isArray(kq.loi_nho_nhac_nho)) {
        dsLoiNho = dsLoiNho.concat(kq.loi_nho_nhac_nho.filter(Boolean));
    }
    let htmlLoiNho = dsLoiNho.length > 0
        ? `<div class="p-2 rounded border bg-amber-50 border-amber-300 text-amber-950"><div class="font-extrabold">📌 Nhắc nhở lỗi nhỏ:</div><ul class="mt-1 text-[11px] space-y-1.5">${dsLoiNho.map((x, idx) => {
            if (x && typeof x === 'object') {
                let viTri = x.vi_tri ? `<b>${x.vi_tri}:</b> ` : '';
                let nd = x.noi_dung || '';
                let btnTim = window.taoNutGhimViTriTuVanBanGA(nd, x.vi_tri || '', x.tu_khoa_tim || '', bangChuan, 'bg-amber-200 hover:bg-amber-300 text-amber-950');
                return `<li class="flex items-start gap-1.5"><input type="checkbox" checked data-loai-loi="loi_nho" data-idx="${idx}" onchange="capNhatTrangThaiChonLoiAiGA(this)" class="chk-chon-loi-ai-ga mt-0.5 accent-emerald-600 cursor-pointer flex-none" title="Chọn ghi lỗi này vào nhận xét; bỏ tích nếu AI duyệt nhầm"><div class="flex-1 min-w-0"><span class="noi-dung-loi-ai-txt">${viTri}${nd}</span>${btnTim}</div></li>`;
            }
            let btnTimStr = window.taoNutGhimViTriTuVanBanGA(String(x || ''), '', '', bangChuan, 'bg-amber-200 hover:bg-amber-300 text-amber-950');
            return `<li class="flex items-start gap-1.5"><input type="checkbox" checked data-loai-loi="loi_nho" data-idx="${idx}" onchange="capNhatTrangThaiChonLoiAiGA(this)" class="chk-chon-loi-ai-ga mt-0.5 accent-emerald-600 cursor-pointer flex-none" title="Chọn ghi lỗi này vào nhận xét; bỏ tích nếu AI duyệt nhầm"><div class="flex-1 min-w-0"><span class="noi-dung-loi-ai-txt">${x}</span>${btnTimStr}</div></li>`;
        }).join('')}</ul></div>`
        : '';

    let htmlMuc4 = spChiTietParts.length > 0
        ? renderThe('4. Đánh giá sư phạm &amp; Mục tiêu – Hoạt động', sp.dat !== false, '', `<div class="mt-1 text-[11px] space-y-1.5 leading-relaxed">${spChiTietParts.join('')}</div>`)
        : '';

    let htmlYeuCauKhac = kq.yeu_cau_khac
        ? `<div class="p-2 rounded border bg-blue-50 border-blue-200 text-blue-950"><div class="font-extrabold">🔎 Yêu cầu khác:</div><div class="mt-0.5 text-[11px] whitespace-pre-wrap">${kq.yeu_cau_khac}</div></div>`
        : '';

    // Bảng dữ liệu chuẩn hệ thống đã dùng (TKB -> SĐB -> PPCT) để người duyệt kiểm chứng trước khi tin kết quả AI
    const escBC = (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    let dsBC = (bangChuan && Array.isArray(bangChuan.danhSachTietChuan)) ? bangChuan.danhSachTietChuan.filter(Boolean) : [];
    let htmlBangChuan = dsBC.length > 0
        ? `<details class="p-2 rounded border bg-slate-50 border-slate-200 text-slate-800"><summary class="font-extrabold text-[11px] cursor-pointer">🗂️ Dữ liệu chuẩn đã dùng (${dsBC.length} tiết: TKB → Sổ đầu bài → PPCT)</summary>
            <div class="mt-1 overflow-x-auto"><table class="w-full text-[10px] border-collapse">
            <thead><tr class="bg-slate-200"><th class="border px-1">Lớp</th><th class="border px-1">Thứ/Buổi/Tiết</th><th class="border px-1">Môn</th><th class="border px-1">Tiết PPCT</th><th class="border px-1">Tên bài</th><th class="border px-1">Tích hợp (sheet PPCT)</th><th class="border px-1">Trong giáo án (máy đối chiếu)</th></tr></thead>
            <tbody>${dsBC.map(x => `<tr><td class="border px-1">${escBC(x.lop)}</td><td class="border px-1 whitespace-nowrap">${escBC(x.thu)} ${escBC(x.buoi)} T${escBC(x.tietTkb)}${x.tuSdb ? '<div class="text-rose-700 whitespace-normal">Theo Sổ đầu bài (TKB tuần ghi môn/GV khác)</div>' : ''}</td><td class="border px-1">${escBC(x.mon)}</td>` +
                `<td class="border px-1 text-center font-bold">${escBC(x.tietPPCT)}<div class="font-normal ${String(x.nguonTiet || '').indexOf('Tự tính') === 0 ? 'text-amber-700' : 'text-slate-500'}">${escBC(x.nguonTiet || '')}</div></td>` +
                `<td class="border px-1">${escBC(x.tenBaiChuan)}${x.canhBaoSdb ? `<div class="text-rose-700">${escBC(x.canhBaoSdb)}</div>` : ''}${x.khopPPCT === false ? '<div class="text-rose-700">Không tìm thấy dòng PPCT</div>' : ''}</td>` +
                `<td class="border px-1 italic">${escBC(x.tichHopPPCT)}</td>` +
                `<td class="border px-1">${!x.ga ? '<span class="text-slate-400">—</span>' : (!x.ga.timThay && x.ga.doiMon
                    ? `<b class="text-rose-700">Soạn sai môn: giáo án ghi ${escBC(x.ga.doiMon)} (GV khác soạn)</b><div class="text-rose-700">Thiếu bài soạn ${escBC(x.mon || '')} theo Sổ đầu bài</div>`
                    : !x.ga.timThay
                    ? `<b class="text-rose-700">Không có bài soạn</b>${x.ga.monKhacTaiViTri ? `<div class="text-rose-700">Vị trí này ghi: ${escBC(x.ga.monKhacTaiViTri)}</div>` : ''}`
                    : `<b class="${x.ga.lech ? 'text-rose-700' : 'text-emerald-700'}">${x.ga.lech ? 'Lệch tên bài/tiết' : 'Có bài soạn'}</b>${x.ga.soPPCT ? ` · TIẾT ${escBC(x.ga.soPPCT)}` : ''}${x.ga.tiLeTen !== null && x.ga.tiLeTen !== undefined ? ` · khớp tên ${Math.round(x.ga.tiLeTen * 100)}%` : ''}` +
                      `<div class="text-slate-600">${escBC(x.ga.dauBai)}</div>` +
                      (x.ga.tichHop ? `<div class="${x.ga.tichHop.mucTieu >= 0.5 && x.ga.tichHop.hoatDong >= 0.5 ? 'text-emerald-700' : 'text-amber-700'}">Tích hợp: mục tiêu ${Math.round(x.ga.tichHop.mucTieu * 100)}%, hoạt động ${Math.round(x.ga.tichHop.hoatDong * 100)}%</div>` : ''))}</td></tr>`).join('')}</tbody></table></div></details>`
        : '';

    vungKQ.classList.remove('hidden');
    vungKQ.innerHTML =
        (kq._moHinh ? `<div class="text-[10px] text-slate-500">Mô hình AI: <b>${String(kq._moHinh).replace(/[<>&"]/g, '')}</b>${kq._thoiGianMs ? ` · ${Math.round(kq._thoiGianMs / 1000)} giây` : ''} · AI chỉ gợi ý, cán bộ duyệt quyết định.</div>` : '') +
        renderThe(`1. Số tiết phân công (${dt.tong_soan ?? '?'}/${(() => { const tg = (bangChuan && bangChuan.tongTietPhanCong !== undefined) ? bangChuan.tongTietPhanCong : dt.tong_phan_cong; const dm = Number(dt.tong_sai_mon) || 0; return tg === undefined ? '?' : (dm ? tg + `, ${dm} tiết soạn sai môn` : tg); })()})`, dtDat, dtTomTat, dtChiTiet) +
        renderThe('2. Tên bài theo SĐB / PPCT', tbDat, tbTomTat, tbChiTiet) +
        renderThe('3. Nội dung tích hợp', thDat, thTomTat, thChiTiet) +
        htmlMuc4 +
        htmlLoiNho +
        htmlYeuCauKhac +
        htmlBangChuan +
        `<div id="thanhChonLoiAiGA" class="hidden flex items-center justify-between gap-2 px-2 py-1 rounded bg-slate-100 border border-slate-200 text-[11px]">
            <span id="demLoiAiDaChonGA" class="font-bold text-slate-700"></span>
            <div class="flex items-center gap-1.5">
                <button type="button" onclick="chonTatCaLoiAiGA(true)" class="text-blue-700 hover:underline font-bold cursor-pointer">Chọn hết</button>
                <span class="text-slate-300">|</span>
                <button type="button" onclick="chonTatCaLoiAiGA(false)" class="text-slate-600 hover:underline font-bold cursor-pointer">Bỏ chọn hết</button>
            </div>
        </div>` +
        `<div class="flex gap-1.5">
            <button type="button" id="btnApDungAiVaoNxGA" onclick="apDungKetQuaAiVaoGopYGA()" class="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold rounded shadow cursor-pointer transition">📋 Đưa vào nhận xét chung</button>
            <button type="button" onclick="if(window._giaoAnDangDuyetIdGA) chayAiDuyetGiaoAnGA(window._giaoAnDangDuyetIdGA, true)" class="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-bold rounded shadow cursor-pointer transition" title="Chạy phân tích lại từ đầu (bỏ qua kết quả đã lưu)">↻ Chạy lại</button>
        </div>` +
        (kq._thoiGianMs ? `<div class="mt-1 text-[10px] text-slate-500 text-right">Tôi đã nghĩ ${(kq._thoiGianMs / 1000).toFixed(1)} giây</div>` : '');
    window.capNhatTrangThaiChonLoiAiGA();
};

window.capNhatTrangThaiChonLoiAiGA = function(el) {
    let vungKQ = document.getElementById('vungKetQuaAiDuyetGA');
    if (!vungKQ) return;
    let chks = Array.from(vungKQ.querySelectorAll('.chk-chon-loi-ai-ga'));
    let dem = 0;
    chks.forEach(chk => {
        if (chk.checked) dem++;
        let li = chk.closest('li');
        let txt = li ? li.querySelector('.noi-dung-loi-ai-txt') : null;
        if (txt) {
            if (chk.checked) txt.classList.remove('opacity-50', 'line-through');
            else txt.classList.add('opacity-50', 'line-through');
        }
    });
    let thanh = document.getElementById('thanhChonLoiAiGA');
    let demEl = document.getElementById('demLoiAiDaChonGA');
    if (thanh && demEl) {
        if (chks.length > 0) {
            thanh.classList.remove('hidden');
            demEl.textContent = `Đã chọn ${dem}/${chks.length} lỗi sẽ ghi`;
        } else {
            thanh.classList.add('hidden');
        }
    }
    if (el && window._giaoAnDangDuyetIdGA && window._ketQuaAiHienTaiGA && typeof window.luuNeoLichSuLoiGA === 'function') {
        let ga = (window.duLieuGiaoAnToanCuc || []).find(x => x.id === window._giaoAnDangDuyetIdGA);
        if (ga) {
            let kqLoc = window.layKetQuaAiDaLocTheoChonGA(window._ketQuaAiHienTaiGA);
            window.luuNeoLichSuLoiGA(ga, kqLoc, window.trichXuatTextGiaoAnChoAIGA(ga.fileId));
        }
    }
};

window.chonTatCaLoiAiGA = function(chon) {
    let vungKQ = document.getElementById('vungKetQuaAiDuyetGA');
    if (!vungKQ) return;
    vungKQ.querySelectorAll('.chk-chon-loi-ai-ga').forEach(chk => {
        chk.checked = !!chon;
    });
    window.capNhatTrangThaiChonLoiAiGA(vungKQ.querySelector('.chk-chon-loi-ai-ga'));
};

window.layKetQuaAiDaLocTheoChonGA = function(kqGoc) {
    if (!kqGoc) return kqGoc;
    let vungKQ = document.getElementById('vungKetQuaAiDuyetGA');
    let chks = vungKQ ? Array.from(vungKQ.querySelectorAll('.chk-chon-loi-ai-ga')) : [];
    if (chks.length === 0) return kqGoc;

    let tapChon = {
        lech_bai: new Set(),
        tich_hop: new Set(),
        kien_thuc: new Set(),
        loi_nho: new Set()
    };
    chks.forEach(chk => {
        let loai = chk.getAttribute('data-loai-loi');
        let idx = parseInt(chk.getAttribute('data-idx') || '-1', 10);
        if (chk.checked && loai && tapChon[loai] && idx >= 0) {
            tapChon[loai].add(idx);
        }
    });

    let kq = { ...kqGoc };

    if (kqGoc.ten_bai_ppct) {
        let dsGoc = Array.isArray(kqGoc.ten_bai_ppct.danh_sach_lech) ? kqGoc.ten_bai_ppct.danh_sach_lech.filter(Boolean) : [];
        let dsLoc = dsGoc.filter((_, i) => tapChon.lech_bai.has(i));
        kq.ten_bai_ppct = {
            ...kqGoc.ten_bai_ppct,
            danh_sach_lech: dsLoc,
            dat: dsGoc.length > 0 ? (dsLoc.length === 0 ? true : !!kqGoc.ten_bai_ppct.dat) : !!kqGoc.ten_bai_ppct.dat,
            _daBoQuaTatCa: (dsGoc.length > 0 && dsLoc.length === 0)
        };
    }

    if (kqGoc.noi_dung_tich_hop) {
        let dsGoc = Array.isArray(kqGoc.noi_dung_tich_hop.chi_tiet) ? kqGoc.noi_dung_tich_hop.chi_tiet.filter(Boolean) : [];
        let idxLoiTH = 0;
        let soLoiTHGoc = 0;
        let soLoiTHChon = 0;
        let dsLoc = dsGoc.filter(x => {
            if (x.dat) return true;
            soLoiTHGoc++;
            let giu = tapChon.tich_hop.has(idxLoiTH++);
            if (giu) soLoiTHChon++;
            return giu;
        });
        kq.noi_dung_tich_hop = {
            ...kqGoc.noi_dung_tich_hop,
            chi_tiet: dsLoc,
            dat: soLoiTHGoc > 0 ? (soLoiTHChon === 0 ? true : !!kqGoc.noi_dung_tich_hop.dat) : !!kqGoc.noi_dung_tich_hop.dat,
            _daBoQuaTatCa: (soLoiTHGoc > 0 && soLoiTHChon === 0)
        };
    }
    if (kqGoc.danh_gia_su_pham) {
        let dsKTGoc = Array.isArray(kqGoc.danh_gia_su_pham.loi_kien_thuc) ? kqGoc.danh_gia_su_pham.loi_kien_thuc.filter(Boolean) : [];
        let dsKTLoc = dsKTGoc.filter((_, i) => tapChon.kien_thuc.has(i));
        kq.danh_gia_su_pham = {
            ...kqGoc.danh_gia_su_pham,
            loi_kien_thuc: dsKTLoc,
            loi_nho_nhac_nho: [],
            _daBoQuaLoiKT: (dsKTGoc.length > 0 && dsKTLoc.length === 0)
        };
    }

    let dsLoiNhoGoc = []
        .concat(Array.isArray(kqGoc.danh_gia_su_pham?.loi_nho_nhac_nho) ? kqGoc.danh_gia_su_pham.loi_nho_nhac_nho : [])
        .concat(Array.isArray(kqGoc.loi_nho_nhac_nho) ? kqGoc.loi_nho_nhac_nho : [])
        .filter(Boolean);
    kq.loi_nho_nhac_nho = dsLoiNhoGoc.filter((_, i) => tapChon.loi_nho.has(i));

    return kq;
};

window.apDungKetQuaAiVaoGopYGA = function() {
    if (!window._ketQuaAiHienTaiGA) return;
    let kq = window.layKetQuaAiDaLocTheoChonGA(window._ketQuaAiHienTaiGA);
    if (!kq) return;

    let norm = s => String(s || '').trim().toLowerCase().normalize('NFC');
    let tapMonLoiThucSu = new Set();
    let dsLoiKTCheck = Array.isArray(kq.danh_gia_su_pham?.loi_kien_thuc) ? kq.danh_gia_su_pham.loi_kien_thuc : [];
    dsLoiKTCheck.forEach(lk => {
        let vt = (lk && typeof lk === 'object') ? String(lk.vi_tri || '').split('-')[0].trim() : '';
        if (vt) tapMonLoiThucSu.add(norm(vt));
    });
    if (kq.ten_bai_ppct && !kq.ten_bai_ppct.dat && Array.isArray(kq.ten_bai_ppct.danh_sach_lech)) {
        kq.ten_bai_ppct.danh_sach_lech.filter(Boolean).forEach(x => { if (x.mon) tapMonLoiThucSu.add(norm(x.mon)); });
    }
    if (kq.noi_dung_tich_hop && !kq.noi_dung_tich_hop.dat && Array.isArray(kq.noi_dung_tich_hop.chi_tiet)) {
        kq.noi_dung_tich_hop.chi_tiet.filter(x => x && !x.dat).forEach(x => { if (x.mon) tapMonLoiThucSu.add(norm(x.mon)); });
    }
    if (kq.du_tiet && !kq.du_tiet.dat && Array.isArray(kq.du_tiet.chi_tiet_mon)) {
        kq.du_tiet.chi_tiet_mon.filter(x => x && !x.dat).forEach(x => { if (x.mon) tapMonLoiThucSu.add(norm(x.mon)); });
    }

    let mapGopY = {};
    Object.entries(kq.goi_y_nhan_xet_theo_mon || {}).forEach(([kMon, vGopY]) => {
        if (!vGopY || !String(vGopY).trim()) return;
        let kN = norm(kMon);
        let coLoi = Array.from(tapMonLoiThucSu).some(m => m === kN || m.includes(kN) || kN.includes(m));
        if (coLoi) mapGopY[kMon] = vGopY;
    });
    let dsLoiKTApply = Array.isArray(kq.danh_gia_su_pham?.loi_kien_thuc) ? kq.danh_gia_su_pham.loi_kien_thuc : [];
    dsLoiKTApply.forEach(lk => {
        if (!lk || typeof lk !== 'object') return;
        let vt = String(lk.vi_tri || '').split('-')[0].trim();
        let nd = String(lk.noi_dung || '').trim();
        if (vt && nd && !Object.keys(mapGopY).some(k => norm(k) === norm(vt) || norm(vt).includes(norm(k)))) {
            mapGopY[vt] = nd;
        }
    });
    if (kq.ten_bai_ppct && !kq.ten_bai_ppct.dat && Array.isArray(kq.ten_bai_ppct.danh_sach_lech)) {
        kq.ten_bai_ppct.danh_sach_lech.filter(Boolean).forEach(x => {
            let vt = String(x.mon || '').trim();
            if (vt && !Object.keys(mapGopY).some(k => norm(k) === norm(vt) || norm(vt).includes(norm(k)))) {
                mapGopY[vt] = `Lệch tên bài (T${x.tiet_ppct || ''}): "${x.ten_bai_giao_an || ''}" ≠ "${x.ten_bai_ppct || ''}"`;
            }
        });
    }
    if (kq.noi_dung_tich_hop && !kq.noi_dung_tich_hop.dat && Array.isArray(kq.noi_dung_tich_hop.chi_tiet)) {
        kq.noi_dung_tich_hop.chi_tiet.filter(x => x && !x.dat).forEach(x => {
            let vt = String(x.mon || '').trim();
            if (vt && !Object.keys(mapGopY).some(k => norm(k) === norm(vt) || norm(vt).includes(norm(k)))) {
                mapGopY[vt] = `Chưa đạt tích hợp (T${x.tiet_ppct || ''}): ${x.yeu_cau_ppct || ''}`;
            }
        });
    }

    document.querySelectorAll('#modalXemDuyetGiaoAn [data-ga-mon-row]').forEach(row => {
        let monRow = row.getAttribute('data-ga-mon-row');
        let gopYMon = '';
        for (let k in mapGopY) {
            if (norm(k) === norm(monRow) || norm(monRow).includes(norm(k))) {
                gopYMon = String(mapGopY[k] || '').trim();
                break;
            }
        }
        let radio = row.querySelector(`input[type="radio"][value="${gopYMon ? 'CAN_SUA' : 'DA_DUYET'}"]`);
        if (radio) radio.checked = true;
        let ta = row.querySelector('.inp-nx-mon-ga');
        if (ta) {
            ta.value = gopYMon || '';
            ta.style.height = 'auto';
            ta.style.height = ta.scrollHeight + 'px';
        }
    });

    let nxChung = document.getElementById('txtNhanXetChungGA');
    if (nxChung) {
        let dsLechBaiApply = (kq.ten_bai_ppct && !kq.ten_bai_ppct.dat && Array.isArray(kq.ten_bai_ppct.danh_sach_lech))
            ? kq.ten_bai_ppct.danh_sach_lech.filter(Boolean)
            : [];
        let dsLoiTHApply = (kq.noi_dung_tich_hop && !kq.noi_dung_tich_hop.dat && Array.isArray(kq.noi_dung_tich_hop.chi_tiet))
            ? kq.noi_dung_tich_hop.chi_tiet.filter(x => x && !x.dat)
            : [];
        let dsLoiNhoApply = []
            .concat(Array.isArray(kq.danh_gia_su_pham?.loi_nho_nhac_nho) ? kq.danh_gia_su_pham.loi_nho_nhac_nho : [])
            .concat(Array.isArray(kq.loi_nho_nhac_nho) ? kq.loi_nho_nhac_nho : [])
            .filter(Boolean);

        let tomTatTenBai = kq.ten_bai_ppct?._daBoQuaTatCa ? 'Tên bài phù hợp với SĐB / PPCT.' : kq.ten_bai_ppct?.tom_tat;
        let tomTatTichHop = kq.noi_dung_tich_hop?._daBoQuaTatCa ? 'Nội dung tích hợp phù hợp.' : kq.noi_dung_tich_hop?.tom_tat;
        let tomTatKienThuc = kq.danh_gia_su_pham?._daBoQuaLoiKT ? 'Kiến thức, phép tính và đáp án phù hợp.' : kq.danh_gia_su_pham?.chinh_xac_kien_thuc;

        let cacMuc = [];
        let sttMuc = 1;

        if (kq.du_tiet?.tom_tat) {
            cacMuc.push(`${sttMuc++}. Số tiết phân công: ${kq.du_tiet.tom_tat}`);
        }

        if (tomTatTenBai || dsLechBaiApply.length > 0) {
            let dong = `${sttMuc++}. Tên bài (SĐB / PPCT): ${tomTatTenBai || ''}`.trim();
            if (dsLechBaiApply.length > 0) {
                dong += '\n' + dsLechBaiApply.map(x => /^SOẠN SAI MÔN/i.test(x.ket_luan || '') ? `   - ${x.mon || ''} (T${x.tiet_ppct || ''}): ${x.ket_luan}` : `   - ${x.mon || ''} (T${x.tiet_ppct || ''}): "${x.ten_bai_giao_an || ''}" ≠ "${x.ten_bai_ppct || ''}"`).join('\n');
            }
            cacMuc.push(dong);
        }

        if (tomTatTichHop || dsLoiTHApply.length > 0) {
            let dong = `${sttMuc++}. Nội dung tích hợp: ${tomTatTichHop || ''}`.trim();
            if (dsLoiTHApply.length > 0) {
                dong += '\n' + dsLoiTHApply.map(x => `   - ${x.mon || ''} (T${x.tiet_ppct || ''}): ${x.yeu_cau_ppct || ''}`).join('\n');
            }
            cacMuc.push(dong);
        }

        let spLines = [];
        if (tomTatKienThuc) spLines.push(`   - Kiến thức: ${tomTatKienThuc}`);
        if (dsLoiKTApply.length > 0) {
            dsLoiKTApply.forEach(x => {
                let txt = (x && typeof x === 'object') ? `${x.vi_tri ? x.vi_tri + ': ' : ''}${x.noi_dung || ''}` : String(x);
                if (txt.trim()) spLines.push(`     + ${txt.trim()}`);
            });
        }
        if (kq.danh_gia_su_pham?.muc_tieu_va_hoat_dong) {
            spLines.push(`   - Mục tiêu – Hoạt động: ${kq.danh_gia_su_pham.muc_tieu_va_hoat_dong}`);
        }
        let dsTietChuaDatApply = Array.isArray(kq.danh_gia_tung_tiet) ? kq.danh_gia_tung_tiet.filter(x => x && x.dat === false) : [];
        dsTietChuaDatApply.forEach(x => {
            let ly = [];
            if (Array.isArray(x.thieu_muc) && x.thieu_muc.length) ly.push('thiếu mục ' + x.thieu_muc.join(', '));
            if (Array.isArray(x.y_chua_co_hoat_dong) && x.y_chua_co_hoat_dong.length) ly.push('mục tiêu chưa có hoạt động: ' + x.y_chua_co_hoat_dong.join('; '));
            if (x.nhan_xet) ly.push(x.nhan_xet);
            spLines.push(`     + ${x.vi_tri || x.ma}: ${ly.join('; ')}`);
        });
        if (kq.danh_gia_su_pham?.van_phong?.nhan_xet) {
            spLines.push(`   - Văn phong: ${kq.danh_gia_su_pham.van_phong.nhan_xet}`);
        }
        if (kq.danh_gia_su_pham?.doi_chieu_giao_an_mau) {
            spLines.push(`   - Đối chiếu giáo án mẫu: ${kq.danh_gia_su_pham.doi_chieu_giao_an_mau}`);
        }
        if (spLines.length > 0) {
            cacMuc.push(`${sttMuc++}. Đánh giá sư phạm:\n${spLines.join('\n')}`);
        }

        if (dsLoiNhoApply.length > 0) {
            let dongNho = dsLoiNhoApply.map(x => {
                let txt = (x && typeof x === 'object') ? `${x.vi_tri ? x.vi_tri + ': ' : ''}${x.noi_dung || ''}` : String(x);
                return `   - ${txt.trim()}`;
            }).join('\n');
            cacMuc.push(`${sttMuc++}. Lưu ý rút kinh nghiệm:\n${dongNho}`);
        }

        if (kq.yeu_cau_khac) {
            cacMuc.push(`${sttMuc++}. Yêu cầu khác: ${kq.yeu_cau_khac}`);
        }

        nxChung.value = cacMuc.join('\n');
        nxChung.style.height = 'auto';
        nxChung.style.height = Math.min(320, Math.max(90, nxChung.scrollHeight)) + 'px';
        nxChung.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    let btnApDung = document.getElementById('btnApDungAiVaoNxGA');
    if (btnApDung) {
        let txtCu = btnApDung.innerHTML;
        btnApDung.innerHTML = '✓ Đã đưa vào nhận xét chung';
        setTimeout(() => { if (document.getElementById('btnApDungAiVaoNxGA')) btnApDung.innerHTML = txtCu; }, 2000);
    }
};
// =========================================================================
// THUẬT TOÁN NEO NGỮ CẢNH ĐA LỚP + TRIGRAM FUZZY MATCHING (THEO DÕI SỬA LỖI)
// =========================================================================
window.taoKhoaLichSuLoiGA = function(ga) {
    if (!ga) return '';
    let dinhDanh = String(ga.maGV || ga.tenGV || ga.maGv || ga.tenGv || ga.id || '').trim().toLowerCase().normalize('NFC');
    return `${dinhDanh}__Tuan${String(ga.tuan || '')}`;
};

window.tinhDoTuongDongTrigramGA = function(a, b) {
    const chuan = s => String(s || '').normalize('NFC').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
    let sa = chuan(a), sb = chuan(b);
    if (!sa || !sb) return 0;
    if (sa === sb) return 1;
    if (sa.length < 3 || sb.length < 3) return sa.includes(sb) || sb.includes(sa) ? 0.8 : 0;
    const layGram = s => {
        let g = new Set();
        for (let i = 0; i <= s.length - 3; i++) g.add(s.slice(i, i + 3));
        return g;
    };
    let ga = layGram(sa), gb = layGram(sb);
    let giao = 0;
    ga.forEach(x => { if (gb.has(x)) giao++; });
    return (2 * giao) / (ga.size + gb.size);
};

window.taoNeoViTriChoLoiGA = function(item, noiDungGiaoAn) {
    let tk = String((item && item.tu_khoa_tim) || '').trim();
    let nd = String((item && item.noi_dung) || '').trim();
    let viTri = String((item && item.vi_tri) || '').trim();
    let lines = String(noiDungGiaoAn || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    let idxTim = -1;
    let tkNorm = tk.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

    if (tkNorm) {
        idxTim = lines.findIndex(ln => ln.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').includes(tkNorm));
    }
    if (idxTim === -1 && tkNorm) {
        let best = 0;
        lines.forEach((ln, idx) => {
            let sc = window.tinhDoTuongDongTrigramGA(ln, tk);
            if (sc > best && sc >= 0.45) { best = sc; idxTim = idx; }
        });
    }

    let tieuDeTiet = '';
    if (idxTim !== -1) {
        for (let k = idxTim; k >= 0; k--) {
            if (/^(?:tiết|bài)\s*\d+/i.test(lines[k])) { tieuDeTiet = lines[k].slice(0, 120); break; }
        }
    }
    let nguCanhTruoc = idxTim > 0 ? lines.slice(Math.max(0, idxTim - 2), idxTim).join(' ').slice(-90) : '';
    let nguCanhSau = idxTim !== -1 && idxTim < lines.length - 1 ? lines.slice(idxTim + 1, Math.min(lines.length, idxTim + 3)).join(' ').slice(0, 90) : '';

    return {
        vi_tri: viTri,
        noi_dung: nd,
        tu_khoa_tim: tk,
        tieu_de_tiet: tieuDeTiet,
        ngu_canh_truoc: nguCanhTruoc,
        ngu_canh_sau: nguCanhSau
    };
};

window.timViTriNeoThongMinhGA = function(noiDungMoi, anchor) {
    if (!noiDungMoi || !anchor) return { trangThai: 'khong_tim_thay', tuKhoaNhay: '' };
    let lines = String(noiDungMoi).split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    let tk = String(anchor.tu_khoa_tim || '').trim();
    let tkNorm = tk.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();

    if (tkNorm) {
        let idxExact = lines.findIndex(ln => ln.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').includes(tkNorm));
        if (idxExact !== -1) {
            return { trangThai: 'chua_sua', tuKhoaNhay: tk, doanHienTai: lines[idxExact] };
        }
    }

    let startIdx = 0, endIdx = lines.length;
    if (anchor.tieu_de_tiet) {
        let bestH = 0, idxH = -1;
        lines.forEach((ln, idx) => {
            if (/^(?:tiết|bài)\s*\d+/i.test(ln)) {
                let sc = window.tinhDoTuongDongTrigramGA(ln, anchor.tieu_de_tiet);
                if (sc > bestH && sc >= 0.45) { bestH = sc; idxH = idx; }
            }
        });
        if (idxH !== -1) {
            startIdx = idxH;
            for (let k = idxH + 1; k < lines.length; k++) {
                if (/^tiết\s*\d+/i.test(lines[k]) && k - idxH > 3) { endIdx = k; break; }
            }
        }
    }

    let bestScore = 0, bestIdx = -1;
    for (let i = startIdx; i < endIdx; i++) {
        let prevTxt = lines.slice(Math.max(0, i - 2), i).join(' ');
        let nextTxt = lines.slice(i + 1, Math.min(lines.length, i + 3)).join(' ');
        let scTruoc = anchor.ngu_canh_truoc ? window.tinhDoTuongDongTrigramGA(prevTxt, anchor.ngu_canh_truoc) : 0;
        let scSau = anchor.ngu_canh_sau ? window.tinhDoTuongDongTrigramGA(nextTxt, anchor.ngu_canh_sau) : 0;
        let tong = (anchor.ngu_canh_truoc && anchor.ngu_canh_sau) ? (scTruoc + scSau) / 2 : Math.max(scTruoc, scSau);
        if (tong > bestScore) { bestScore = tong; bestIdx = i; }
    }

    if (bestIdx !== -1 && bestScore >= 0.32) {
        let dongMoi = lines[bestIdx];
        let tuKhoaNhay = dongMoi.split(/\s+/).slice(0, 7).join(' ');
        return { trangThai: 'da_thay_doi', tuKhoaNhay: tuKhoaNhay, doanHienTai: dongMoi, doTinCay: Math.round(bestScore * 100) };
    }

    if (startIdx > 0 && lines[startIdx]) {
        return { trangThai: 've_tiet_hoc', tuKhoaNhay: lines[startIdx].split(/\s+/).slice(0, 6).join(' '), doanHienTai: lines[startIdx] };
    }
    return { trangThai: 'khong_tim_thay', tuKhoaNhay: tk };
};

// Tách môn + Tiết PPCT từ nhãn vị trí của mốc lỗi (VD "TC Toán (Tiết 23)") để nút nhảy kiểm tra được tiết có trong giáo án không
window.thamSoMonTietTuViTriGA = function(viTri) {
    let m = String(viTri || '').match(/^\s*(.+?)\s*\(\s*(?:Tiết|T)\s*(?:PPCT\s*)?(\d{1,3})\s*\)/i);
    if (!m) return ['', ''];
    let monTach = m[1].split(/\s+[-–]\s+/).pop().trim();   // "Thứ 2 - Chiều - Tiết 2 - TC Toán" -> "TC Toán"
    if (/^(thứ|tiết)\s/i.test(monTach)) return ['', ''];
    return [monTach.replace(/'/g, "\\'").replace(/"/g, '&quot;'), m[2]];
};

window._neoLoiVuaTaoTheoIdGA = window._neoLoiVuaTaoTheoIdGA || {};
window.luuNeoLichSuLoiGA = function(ga, kq, noiDungGiaoAn) {
    if (!ga || !kq) return;
    let dsKT = Array.isArray(kq.danh_gia_su_pham?.loi_kien_thuc) ? kq.danh_gia_su_pham.loi_kien_thuc : [];
    let dsNho = []
        .concat(Array.isArray(kq.danh_gia_su_pham?.loi_nho_nhac_nho) ? kq.danh_gia_su_pham.loi_nho_nhac_nho : [])
        .concat(Array.isArray(kq.loi_nho_nhac_nho) ? kq.loi_nho_nhac_nho : []);
    let dsLechBai = (kq.ten_bai_ppct && !kq.ten_bai_ppct.dat && Array.isArray(kq.ten_bai_ppct.danh_sach_lech))
        ? kq.ten_bai_ppct.danh_sach_lech.filter(Boolean).map(x => ({
            vi_tri: `${x.mon || ''} (Tiết ${x.tiet_ppct || ''})`,
            noi_dung: `Tên bài lệch PPCT: Chuẩn "${x.ten_bai_ppct || ''}" ≠ GA "${x.ten_bai_giao_an || ''}"`,
            tu_khoa_tim: x.ten_bai_giao_an || x.ten_bai_ppct || ''
        }))
        : [];
    let dsLoiTH = (kq.noi_dung_tich_hop && !kq.noi_dung_tich_hop.dat && Array.isArray(kq.noi_dung_tich_hop.chi_tiet))
        ? kq.noi_dung_tich_hop.chi_tiet.filter(x => x && !x.dat).map(x => ({
            vi_tri: `${x.mon || ''} (Tiết ${x.tiet_ppct || ''})`,
            noi_dung: `Chưa đạt tích hợp PPCT: "${x.yeu_cau_ppct || ''}"`,
            tu_khoa_tim: window.timTuKhoaThucTeChoMucGA(x.mon, x.tiet_ppct, x.tu_khoa_tim, (x.yeu_cau_ppct || '') + ' ' + (x.thuc_te_giao_an || ''), window._bangChuanAiHienTaiGA)
        }))
        : [];
    let tatCa = []
        .concat(dsKT.map(x => ({ ...((typeof x === 'object') ? x : { noi_dung: String(x) }), loai: 'kien_thuc' })))
        .concat(dsNho.map(x => ({ ...((typeof x === 'object') ? x : { noi_dung: String(x) }), loai: 'loi_nho' })))
        .concat(dsLechBai.map(x => ({ ...x, loai: 'lech_bai' })))
        .concat(dsLoiTH.map(x => ({ ...x, loai: 'tich_hop' })));
    let dsNeo = tatCa.map(item => ({
        ...window.taoNeoViTriChoLoiGA(item, noiDungGiaoAn),
        loai: item.loai
    }));

    window._neoLoiVuaTaoTheoIdGA[ga.id] = dsNeo;
    try {
        let key = window.taoKhoaLichSuLoiGA(ga);
        let raw = localStorage.getItem('AI_DUYET_GA_ANCHORS_V1');
        let map = raw ? JSON.parse(raw) : {};
        if (dsNeo.length === 0) {
            delete map[key];
        } else {
            map[key] = {
                ngayLuu: new Date().toLocaleString('vi-VN'),
                fileId: ga.fileId || '',
                dsLoi: dsNeo
            };
        }
        let keys = Object.keys(map);
        if (keys.length > 40) delete map[keys[0]];
        localStorage.setItem('AI_DUYET_GA_ANCHORS_V1', JSON.stringify(map));
    } catch (e) {}
};

window.hienThiTheoDoiLoiCuTheoFileGA = function(fileId) {
    let ga = (window._giaoAnDangMoIdGA && (window.duLieuGiaoAnToanCuc || []).find(x => x.id === window._giaoAnDangMoIdGA))
        || (window.duLieuGiaoAnToanCuc || []).find(x => x.fileId === fileId);
    if (!ga) return;
    let vungKQ = document.getElementById('vungKetQuaAiDuyetGA');
    if (!vungKQ || (!vungKQ.classList.contains('hidden') && !vungKQ.querySelector('[data-theo-doi-loi-cu="1"]'))) return;

    let banGhi = null;
    if (ga.chiTietMon && Array.isArray(ga.chiTietMon._neoLoiAI) && ga.chiTietMon._neoLoiAI.length > 0) {
        banGhi = { ngayLuu: ga.ngayDuyet || 'Từ phiếu duyệt', dsLoi: ga.chiTietMon._neoLoiAI };
    } else {
        try {
            let raw = localStorage.getItem('AI_DUYET_GA_ANCHORS_V1');
            let map = raw ? JSON.parse(raw) : {};
            banGhi = map[window.taoKhoaLichSuLoiGA(ga)] || null;
        } catch (e) {}
    }
    if (!banGhi || !Array.isArray(banGhi.dsLoi) || banGhi.dsLoi.length === 0) return;

    let noiDungMoi = window.trichXuatTextGiaoAnChoAIGA(fileId || ga.fileId);

    let htmlItems = banGhi.dsLoi.map(anchor => {
        let kqTim = noiDungMoi ? window.timViTriNeoThongMinhGA(noiDungMoi, anchor) : { trangThai: 'cho_tai', tuKhoaNhay: anchor.tu_khoa_tim || '' };
        let badge = kqTim.trangThai === 'chua_sua'
            ? `<span class="px-1.5 py-0.5 rounded bg-rose-100 text-rose-800 font-bold text-[10px]">⚠️ Chưa sửa (còn nguyên chữ cũ)</span>`
            : (kqTim.trangThai === 'da_thay_doi'
                ? `<span class="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">✅ Đã thay đổi tại vị trí này</span>`
                : (kqTim.trangThai === 'cho_tai'
                    ? `<span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-bold text-[10px]">📄 Bấm để mở &amp; kiểm tra vị trí</span>`
                    : `<span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">🔎 Nhảy tới tiết liên quan</span>`));
        let tkNhay = String(kqTim.tuKhoaNhay || anchor.tu_khoa_tim || '').replace(/'/g, "\\'");
        let doanMoiHtml = (kqTim.trangThai === 'da_thay_doi' && kqTim.doanHienTai)
            ? `<div class="mt-0.5 text-[10px] text-emerald-900 bg-emerald-50 border border-emerald-200 rounded px-1.5 py-0.5"><b>Hiện tại:</b> ${kqTim.doanHienTai}</div>`
            : '';
        return `<li class="p-1.5 rounded bg-white border border-amber-200">
            <div class="flex items-center justify-between gap-1 flex-wrap">
                <span class="font-bold text-[11px] text-slate-800">${anchor.vi_tri || 'Vị trí lỗi trước'}</span>
                ${badge}
            </div>
            <div class="mt-0.5 text-[11px] text-slate-700">${anchor.noi_dung}</div>
            ${doanMoiHtml}
            ${tkNhay ? `<button type="button" onclick="nhayToiViTriAiChiRaGA('${tkNhay}', '${window.thamSoMonTietTuViTriGA(anchor.vi_tri)[0]}', '${window.thamSoMonTietTuViTriGA(anchor.vi_tri)[1]}')" class="mt-1 px-1.5 py-0.5 bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 rounded font-bold text-[10px] cursor-pointer">📍 Tới vị trí kiểm tra</button>` : ''}
        </li>`;
    }).join('');

    let soChuaSua = 0, soDaSua = 0;
    let chipsPdf = [];
    banGhi.dsLoi.forEach((anchor, i) => {
        let kqTim = noiDungMoi ? window.timViTriNeoThongMinhGA(noiDungMoi, anchor) : { trangThai: 'cho_tai', tuKhoaNhay: anchor.tu_khoa_tim || '' };
        if (kqTim.trangThai === 'chua_sua') soChuaSua++;
        else if (kqTim.trangThai === 'da_thay_doi') soDaSua++;
        let tk = String(kqTim.tuKhoaNhay || anchor.tu_khoa_tim || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
        let icon = kqTim.trangThai === 'chua_sua' ? '⚠️' : (kqTim.trangThai === 'da_thay_doi' ? '✅' : '📍');
        let clsChip = kqTim.trangThai === 'chua_sua'
            ? 'bg-rose-100 hover:bg-rose-200 text-rose-900 border-rose-300'
            : (kqTim.trangThai === 'da_thay_doi'
                ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-900 border-emerald-300'
                : 'bg-white hover:bg-amber-100 text-amber-900 border-amber-300');
        if (tk) {
            let [monChip, tietChip] = window.thamSoMonTietTuViTriGA(anchor.vi_tri);
            chipsPdf.push(`<button type="button" onclick="nhayToiViTriAiChiRaGA('${tk}', '${monChip}', '${tietChip}')" class="px-2 py-0.5 rounded border font-bold text-[10.5px] cursor-pointer ${clsChip}">${icon} ${anchor.vi_tri || ('Lỗi ' + (i + 1))}</button>`);
        }
    });

    let bannerPdf = document.getElementById('canhBaoSuaLoiPdfAoGA');
    if (bannerPdf) {
        let tomTatPdf = noiDungMoi
            ? `<span class="font-extrabold">${soChuaSua > 0 ? `⚠️ Còn ${soChuaSua} lỗi chưa sửa` : '✅ Không còn chữ lỗi cũ'}${soDaSua > 0 ? ` · ${soDaSua} vị trí đã thay đổi` : ''}</span>`
            : `<span class="font-extrabold">📌 Có ${banGhi.dsLoi.length} lỗi đã ghim từ lần duyệt trước</span>`;
        bannerPdf.className = `bg-amber-50 border-b ${soChuaSua > 0 ? 'border-rose-300 bg-rose-50 text-rose-950' : 'border-amber-300 text-amber-950'} px-3 py-1.5 text-[11px] flex items-center justify-between gap-2 flex-wrap flex-none`;
        bannerPdf.innerHTML = `<div class="flex items-center gap-1.5 flex-wrap">${tomTatPdf}<div class="flex items-center gap-1 flex-wrap">${chipsPdf.join('')}</div></div>`;
    }

    vungKQ.classList.remove('hidden');
    vungKQ.innerHTML = `
        <div data-theo-doi-loi-cu="1" class="p-2.5 rounded border bg-amber-50 border-amber-300 text-amber-950 space-y-1.5">
            <div class="font-extrabold text-xs">📌 Đối soát ${banGhi.dsLoi.length} lỗi từ lần duyệt trước (${banGhi.ngayLuu || ''})</div>
            <ul class="space-y-1.5">${htmlItems}</ul>
        </div>`;
};

// Kiểm tra một tiết (môn + Tiết PPCT) có trong văn bản giáo án hay không.
// Giáo án thường trình bày: "Tiết N <Môn>" (tiết trong buổi) -> dòng "TIẾT <số PPCT>: <tên bài>".
// Trả về: { trangThai: 'co', tuKhoa } | { trangThai: 'khong' } | { trangThai: 'khong_ro' } (không đủ dấu hiệu để kết luận)
window.kiemTraTietCoTrongGiaoAnGA = function(vanBan, mon, tiet) {
    let tietSo = String(tiet || '').match(/\d+/);
    tietSo = tietSo ? String(Number(tietSo[0])) : '';
    let monKey = window.chuanMonSoKhopGA ? window.chuanMonSoKhopGA(mon) : String(mon || '').toLowerCase();
    if (!vanBan || !tietSo || !monKey) return { trangThai: 'khong_ro' };
    const DS_MON = ['tiếng việt', 'toán', 'hoạt động trải nghiệm', 'đạo đức', 'tự nhiên và xã hội', 'khoa học', 'lịch sử và địa lí', 'công nghệ', 'tin học', 'tiếng anh', 'âm nhạc', 'mĩ thuật', 'giáo dục thể chất', 'ai', 'trí tuệ nhân tạo'];
    const chuanMonDong = (txt) => {
        let t = String(txt || '').normalize('NFC').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[:\-–.\t]+/g, ' ').replace(/\s+/g, ' ').trim();
        let mSau = t.match(/^(.+?)\s+tăng cường$/);           // "Tiếng Việt Tăng cường" -> "tăng cường tiếng việt"
        if (mSau) t = 'tăng cường ' + mSau[1];
        let k = window.chuanMonSoKhopGA ? window.chuanMonSoKhopGA(t) : t;
        if (/^trí tuệ nhân tạo/.test(k)) k = 'ai';
        let goc = k.replace(/^tăng cường /, '');
        return DS_MON.indexOf(goc) !== -1 ? k : '';
    };
    let lines = String(vanBan).split(/\r?\n/);
    let monHienTai = '';
    let soTieuDe = 0, coKhoiMon = false;
    let soKhoiMon = 0, soKhoiMonCoSo = 0, khoiHienTaiCoSo = false;
    let soTheoMon = new Set();
    let dongTimThay = '';
    for (let i = 0; i < lines.length; i++) {
        let ln = lines[i].trim();
        if (!ln) continue;
        let mTd = ln.match(/^tiết\s*(\d{1,2})(?:\s*\+\s*\d{1,2})*\s*[:.\-–\t ]\s*(.+)$/i);
        let monTd = mTd ? chuanMonDong(mTd[2]) : '';
        if (mTd && monTd) {                                    // Dòng tiêu đề tiết trong buổi: "Tiết 2: TOÁN"
            soTieuDe++;
            monHienTai = monTd;
            khoiHienTaiCoSo = false;
            if (monTd === monKey) { coKhoiMon = true; soKhoiMon++; }
            continue;
        }
        let mPpct = ln.match(/^tiết\s*(\d{1,3}(?:\s*[+,&\-–]\s*\d{1,3})*)\s*[:.\-–]/i);
        if (mPpct && monHienTai === monKey) {                  // Dòng "TIẾT 24: <tên bài>" ngay trong khối của môn
            let dsSo = (mPpct[1].match(/\d+/g) || []).map(n => Number(n));
            if (dsSo.length === 2 && /[-–]/.test(mPpct[1]) && dsSo[1] > dsSo[0] && dsSo[1] - dsSo[0] < 10) {
                for (let n = dsSo[0] + 1; n < dsSo[1]; n++) dsSo.push(n);
            }
            dsSo.forEach(n => soTheoMon.add(String(n)));
            if (!khoiHienTaiCoSo) { khoiHienTaiCoSo = true; soKhoiMonCoSo++; }
            if (!dongTimThay && dsSo.map(String).indexOf(tietSo) !== -1) dongTimThay = ln;
        }
    }
    if (dongTimThay) return { trangThai: 'co', tuKhoa: dongTimThay.split(/\s+/).slice(0, 7).join(' ') };
    // Chỉ kết luận "không có" khi: có khung tiết rõ ràng và (không có khối nào của môn, hoặc MỌI khối của môn đều ghi số Tiết PPCT)
    if (soTieuDe >= 3 && (!coKhoiMon || (soKhoiMon > 0 && soKhoiMonCoSo === soKhoiMon))) return { trangThai: 'khong' };
    return { trangThai: 'khong_ro' };
};

window.hienThongBaoNhanhGA = function(noiDung) {
    let el = document.getElementById('thongBaoNhanhGA');
    if (!el) {
        el = document.createElement('div');
        el.id = 'thongBaoNhanhGA';
        el.className = 'fixed left-1/2 -translate-x-1/2 bottom-6 z-[9999] max-w-md px-4 py-2.5 rounded-lg shadow-lg bg-amber-100 border border-amber-400 text-amber-950 text-sm font-bold transition-opacity';
        document.body.appendChild(el);
    }
    el.textContent = noiDung;
    el.style.opacity = '1';
    clearTimeout(window._hetGioThongBaoNhanhGA);
    window._hetGioThongBaoNhanhGA = setTimeout(() => { el.style.opacity = '0'; }, 4000);
};

window.nhayToiViTriAiChiRaGA = async function(tuKhoa, monOpt = '', tietOpt = '', trangOpt = '') {
    if (!tuKhoa && !monOpt && !tietOpt && !trangOpt) return;
    // Tiết cần tìm không có trong giáo án -> báo rõ, không nhảy tới tiết khác cùng môn
    if (monOpt && tietOpt) {
        try {
            let gaDangXem = (window.duLieuGiaoAnToanCuc || []).find(x => x.id === window._giaoAnDangDuyetIdGA);
            let vanBanGA = gaDangXem ? window.trichXuatTextGiaoAnChoAIGA(gaDangXem.fileId) : '';
            // Từ khóa AI/máy chủ đưa ra có thật trong giáo án -> nhảy thẳng tới đúng chỗ đó (VD đúng từ sai chính tả), không thay bằng tiêu đề tiết
            const chuanTK = (t) => String(t || '').normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
            if (tuKhoa && chuanTK(tuKhoa).length >= 4 && chuanTK(vanBanGA).indexOf(chuanTK(tuKhoa)) !== -1) throw 'giu_tu_khoa';
            let kqKiem = window.kiemTraTietCoTrongGiaoAnGA(vanBanGA, monOpt, tietOpt);
            if (kqKiem.trangThai === 'khong') {
                window.hienThongBaoNhanhGA(`Không tìm thấy ${monOpt} (Tiết PPCT ${String(tietOpt).replace(/\D/g, '')}) trong giáo án`);
                return;
            }
            if (kqKiem.trangThai === 'co' && kqKiem.tuKhoa) tuKhoa = kqKiem.tuKhoa;
        } catch (eKiem) {}
    }
    window._nguCanhNhayViTriGA = {
        mon: monOpt || '',
        tiet: String(tietOpt || '').replace(/\D/g, ''),
        trang: parseInt(trangOpt, 10) || 0
    };
    try {
        if (_trangThaiTimKiemGA && _trangThaiTimKiemGA.cheDoHienTai !== 'bai_hoc') {
            window.chuyenCheDoXemGiaoAnGA('bai_hoc');
            await new Promise(r => setTimeout(r, 400));
        }
        let inp = document.getElementById('inpTimTrongGiaoAnGA');
        if (inp && tuKhoa) inp.value = tuKhoa;
        if (typeof window.timKiemThuCongTrongGiaoAnGA === 'function' && tuKhoa) {
            window.timKiemThuCongTrongGiaoAnGA(false);
        }
        if ((!_trangThaiTimKiemGA || !_trangThaiTimKiemGA.ketQua || _trangThaiTimKiemGA.ketQua.length === 0) && (monOpt || tietOpt || tuKhoa)) {
            let monChuan = String(monOpt || '').replace(/\d+$/, '').trim();
            if (/^hđtn$/i.test(monChuan)) monChuan = 'Hoạt động trải nghiệm';
            else if (/^ls&đl$/i.test(monChuan)) monChuan = 'Lịch sử và Địa lí';
            else if (/^tnxh$/i.test(monChuan)) monChuan = 'Tự nhiên và Xã hội';
            let wrap = document.getElementById('noiDungBaiHocZoomGA');
            if (wrap && wrap.getAttribute('data-loai') === 'pdf' && typeof window.dinhViTrangPdfDaTaiGA === 'function') {
                window.dinhViTrangPdfDaTaiGA(monChuan, tuKhoa || '', tietOpt || '', true);
            } else if (typeof window.dinhViVaCuonDenBaiGA === 'function') {
                window.dinhViVaCuonDenBaiGA(monChuan, tuKhoa || '', tietOpt || '', true);
            }
        }
    } finally {
        window._nguCanhNhayViTriGA = null;
    }
};
