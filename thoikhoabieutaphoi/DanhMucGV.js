let duLieuDanhMucGV = [];
// Cột A–F giữ nguyên vị trí cũ (máy chủ & Thống kê đọc 'Định Mức Tuần' ở cột D).
// 3 cột mới nối vào cuối (G, H, I) để không làm lệch chỉ số cột đang đọc theo vị trí.
const TIEU_DE_DM_GV = ['Mã GV', 'Họ Tên', 'Tổ Chuyên Môn', 'Định Mức Tuần', 'Trạng Thái', 'Hộp Thư', 'Định Mức Tiêu Chuẩn', 'Số Tiết Giảm Trừ', 'Số Tiết Cần Dạy'];

// Đọc số tiết từ ô (sheet/Excel/ô nhập): trả '' nếu trống hoặc không hợp lệ, ngược lại số >= 0 (làm tròn 2 chữ số)
function docSoTietDMGV(giaTri) {
    if (giaTri === undefined || giaTri === null) return '';
    let chuoi = String(giaTri).trim().replace(',', '.');
    if (chuoi === '') return '';
    let so = Number(chuoi);
    if (!isFinite(so) || so < 0) return '';
    // Định mức tính theo số tiết nguyên/tuần (Thống kê đọc bằng parseInt) nên làm tròn về số nguyên
    return Math.round(so);
}

// Số tiết cần dạy = Định mức tiêu chuẩn − Số tiết giảm trừ (trống nếu chưa nhập định mức tiêu chuẩn)
function tinhSoTietCanDayDMGV(gv) {
    let tieuChuan = docSoTietDMGV(gv.dinhMucTieuChuan);
    if (tieuChuan === '') return '';
    let giamTru = docSoTietDMGV(gv.soTietGiamTru);
    return tieuChuan - (giamTru === '' ? 0 : giamTru);
}

// Người dùng chốt (12/2026): khi đã nhập Định mức tiêu chuẩn thì "Định mức Tuần" (cột D – giá trị Thống kê/Phân công đọc)
// tự lấy bằng Số tiết cần dạy. Chưa nhập tiêu chuẩn thì giữ nguyên Định mức Tuần nhập tay như cũ.
function coTuDongDinhMucTuanDMGV(gv) {
    let soTiet = tinhSoTietCanDayDMGV(gv);
    return soTiet !== '' && soTiet >= 0;
}
function dongBoDinhMucTuanDMGV(gv) {
    if (coTuDongDinhMucTuanDMGV(gv)) gv.dinhMuc = tinhSoTietCanDayDMGV(gv);
    return gv;
}

async function taiDuLieuDanhMucGV() {
    const tbody = document.getElementById('vungDuLieuDanhMucGV');
    tbody.innerHTML = `<tr><td colspan="11" class="text-center py-10 text-slate-500 font-bold"><div class="dong-ho-quay dhq-lon text-blue-600 mx-auto mb-3"></div>Đang tải Danh mục Giáo viên...</td></tr>`;
    
    try {
        const phanHoi = await fetch(`${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDanhMucGV`);
        const duLieuS = await phanHoi.json();
        
        duLieuDanhMucGV = [];
        if (duLieuS && duLieuS.length > 1) {
            for (let i = 1; i < duLieuS.length; i++) {
                let ma = (duLieuS[i][0] !== undefined && duLieuS[i][0] !== null) ? String(duLieuS[i][0]).trim() : '';
                let ten = (duLieuS[i][1] !== undefined && duLieuS[i][1] !== null) ? String(duLieuS[i][1]).trim() : '';
                if (ma === '' && ten === '') continue;

                duLieuDanhMucGV.push({
                    maGv: ma,
                    hoTen: ten,
                    toChuyenMon: (duLieuS[i][2] !== undefined && duLieuS[i][2] !== null) ? String(duLieuS[i][2]).trim() : '',
                    dinhMuc: (duLieuS[i][3] !== undefined && duLieuS[i][3] !== null) ? duLieuS[i][3] : '',
                    trangThai: duLieuS[i][4] ? String(duLieuS[i][4]).trim() : 'Đang công tác',
                    hopThu: (duLieuS[i][5] !== undefined && duLieuS[i][5] !== null) ? String(duLieuS[i][5]).trim() : '',
                    // Dữ liệu cũ chưa có cột G, H thì để trống
                    dinhMucTieuChuan: docSoTietDMGV(duLieuS[i][6]),
                    soTietGiamTru: docSoTietDMGV(duLieuS[i][7])
                });
                dongBoDinhMucTuanDMGV(duLieuDanhMucGV[duLieuDanhMucGV.length - 1]);
            }
        }
        veBangDanhMucGV();
    } catch (loi) {
        tbody.innerHTML = `<tr><td colspan="11" class="text-center py-10 text-red-600 font-bold">${window.moTaLoiMangHeThong(loi, true)}</td></tr>`;
    }
}

function veBangDanhMucGV() {
    const tbody = document.getElementById('vungDuLieuDanhMucGV');
    if (duLieuDanhMucGV.length === 0) {
        tbody.innerHTML = `<tr><td colspan="11" class="text-center py-10 text-slate-500 font-bold italic">Danh sách đang trống. Hãy thêm giáo viên mới hoặc Nhập từ Excel.</td></tr>`;
        return;
    }

    let html = '';
    duLieuDanhMucGV.forEach((gv, index) => {
        let optionsTrangThai = `
            <option value="Đang công tác" ${gv.trangThai === 'Đang công tác' ? 'selected' : ''}>Đang công tác</option>
            <option value="Nghỉ chế độ" ${gv.trangThai === 'Nghỉ chế độ' ? 'selected' : ''}>Nghỉ chế độ</option>
            <option value="Đã chuyển công tác" ${gv.trangThai === 'Đã chuyển công tác' ? 'selected' : ''}>Đã chuyển công tác</option>
        `;
        let soTietCanDay = tinhSoTietCanDayDMGV(gv);
        let tuDongDinhMuc = coTuDongDinhMucTuanDMGV(gv);

        html += `
        <tr class="hover:bg-slate-50 transition-colors">
            <td class="py-1 px-2 border border-gray-300 font-bold text-slate-500">${index + 1}</td>
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.maGv}" onchange="capNhatGv(${index}, 'maGv', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center font-bold text-blue-900"></td>
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.hoTen}" onchange="capNhatGv(${index}, 'hoTen', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-left font-semibold text-slate-800"></td>
            
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.hopThu}" onchange="capNhatGv(${index}, 'hopThu', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-left font-semibold text-indigo-700 placeholder-indigo-200" placeholder="...@gmail.com"></td>
            
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.toChuyenMon}" onchange="capNhatGv(${index}, 'toChuyenMon', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center"></td>
            <td class="p-0 border border-gray-300"><input id="oDinhMucTuanGV_${index}" type="number" value="${gv.dinhMuc}" ${tuDongDinhMuc ? 'readonly title="Tự lấy theo Số tiết cần dạy"' : ''} onchange="capNhatGv(${index}, 'dinhMuc', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center font-bold text-purple-700"></td>
            <td class="p-0 border border-gray-300"><input id="oTieuChuanGV_${index}" type="number" min="0" step="1" value="${gv.dinhMucTieuChuan}" onchange="capNhatGv(${index}, 'dinhMucTieuChuan', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center font-bold text-teal-700"></td>
            <td class="p-0 border border-gray-300"><input id="oGiamTruGV_${index}" type="number" min="0" step="1" value="${gv.soTietGiamTru}" onchange="capNhatGv(${index}, 'soTietGiamTru', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center font-bold text-orange-700"></td>
            <td id="oSoTietCanDayGV_${index}" class="py-1 px-2 border border-gray-300 bg-slate-50 font-bold ${mauSoTietCanDayDMGV(soTietCanDay)}" title="Tự tính: Định mức tiêu chuẩn − Số tiết giảm trừ">${soTietCanDay}</td>
            <td class="p-0 border border-gray-300">
                <select onchange="capNhatGv(${index}, 'trangThai', this.value)" class="w-full h-full min-h-[30px] outline-none bg-transparent text-center cursor-pointer ${gv.trangThai === 'Đang công tác' ? 'text-green-700 font-bold' : 'text-gray-500 italic'}">
                    ${optionsTrangThai}
                </select>
            </td>
            <td class="py-1 px-2 border border-gray-300 space-x-1">
                <button onclick="dichChuyenGv(${index}, -1)" title="Lên" class="bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold p-1 rounded leading-none transition">▲</button>
                <button onclick="dichChuyenGv(${index}, 1)" title="Xuống" class="bg-gray-200 hover:bg-gray-300 text-gray-700 font-bold p-1 rounded leading-none transition">▼</button>
                <button onclick="xoaGv(${index})" title="Xoá" class="bg-red-100 hover:bg-red-200 text-red-600 font-bold px-2 py-1 rounded leading-none transition ml-1">✕</button>
            </td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

function mauSoTietCanDayDMGV(soTiet) {
    return (soTiet !== '' && soTiet < 0) ? 'text-red-600' : 'text-emerald-700';
}

// Cập nhật riêng ô "Số tiết cần dạy" của 1 dòng (không vẽ lại cả bảng để không mất con trỏ khi đang nhập)
function capNhatOSoTietCanDayDMGV(index) {
    let o = document.getElementById('oSoTietCanDayGV_' + index);
    if (!o || !duLieuDanhMucGV[index]) return;
    let soTiet = tinhSoTietCanDayDMGV(duLieuDanhMucGV[index]);
    o.textContent = soTiet;
    o.classList.remove('text-red-600', 'text-emerald-700');
    o.classList.add(mauSoTietCanDayDMGV(soTiet));

    // Định mức Tuần đi theo Số tiết cần dạy (khoá ô khi tự động, mở lại khi xoá Định mức tiêu chuẩn)
    let gv = dongBoDinhMucTuanDMGV(duLieuDanhMucGV[index]);
    let oDinhMuc = document.getElementById('oDinhMucTuanGV_' + index);
    if (oDinhMuc) {
        let tuDong = coTuDongDinhMucTuanDMGV(gv);
        oDinhMuc.value = gv.dinhMuc;
        oDinhMuc.readOnly = tuDong;
        oDinhMuc.title = tuDong ? 'Tự lấy theo Số tiết cần dạy' : '';
    }
}

function capNhatGv(index, truong, giaTri) { 
    if (truong === 'maGv') {
        let maMoi = String(giaTri || '').trim();
        if (maMoi !== '') {
            let biTrung = duLieuDanhMucGV.some((gv, idx) => idx !== index && String(gv.maGv || '').trim().toLowerCase() === maMoi.toLowerCase());
            if (biTrung) {
                alert(`⚠️ LỖI DỮ LIỆU:\nMã giáo viên "${maMoi}" đã tồn tại trong hệ thống. Vui lòng nhập một mã khác để tránh xung đột thuật toán xếp lịch!`);
                veBangDanhMucGV(); 
                return; 
            }
        }
        duLieuDanhMucGV[index][truong] = maMoi; 
    } else if (truong === 'dinhMucTieuChuan' || truong === 'soTietGiamTru') {
        duLieuDanhMucGV[index][truong] = docSoTietDMGV(giaTri);
        let oNhap = document.getElementById((truong === 'dinhMucTieuChuan' ? 'oTieuChuanGV_' : 'oGiamTruGV_') + index);
        if (oNhap) oNhap.value = duLieuDanhMucGV[index][truong]; // hiện đúng giá trị đã chuẩn hoá (số nguyên)
        capNhatOSoTietCanDayDMGV(index);
    } else {
        duLieuDanhMucGV[index][truong] = giaTri; 
    }
}

function themDongGiaoVienMoi() { 
    duLieuDanhMucGV.push({ maGv: '', hoTen: '', hopThu: '', toChuyenMon: 'Tiểu học', dinhMuc: '', trangThai: 'Đang công tác', dinhMucTieuChuan: '', soTietGiamTru: '' }); 
    veBangDanhMucGV(); 
}

function xoaGv(index) { 
    if (confirm("Đồng chí có chắc chắn muốn xoá giáo viên này khỏi danh mục?")) { 
        duLieuDanhMucGV.splice(index, 1); veBangDanhMucGV(); 
    } 
}

function dichChuyenGv(index, huong) {
    if (index + huong < 0 || index + huong >= duLieuDanhMucGV.length) return;
    let tam = duLieuDanhMucGV[index];
    duLieuDanhMucGV[index] = duLieuDanhMucGV[index + huong];
    duLieuDanhMucGV[index + huong] = tam;
    veBangDanhMucGV();
}

async function luuDuLieuDanhMucGVSangMayChu() {
    const btn = document.querySelector('#khungDanhMucGV button[onclick="luuDuLieuDanhMucGVSangMayChu()"]');
    let textGoc = btn ? btn.innerHTML : '';
    if (btn) { btn.innerHTML = `Đang lưu...`; btn.disabled = true; }

    try {
        let mangGhi = [TIEU_DE_DM_GV]; 
        for (let i = 0; i < duLieuDanhMucGV.length; i++) {
            let gv = duLieuDanhMucGV[i];
            let ma = String(gv.maGv || '').trim();
            let ten = String(gv.hoTen || '').trim();

            if (ma === '' && ten !== '') {
                alert(`⚠️ Dòng số ${i + 1} (${ten}) chưa có Mã GV. Vui lòng nhập Mã GV để hệ thống không bỏ sót giáo viên khi xếp lịch và thống kê!`);
                if (btn) { btn.innerHTML = textGoc; btn.disabled = false; }
                return;
            }

            let soTietCanDay = tinhSoTietCanDayDMGV(gv);
            if (soTietCanDay !== '' && soTietCanDay < 0) {
                alert(`⚠️ Dòng số ${i + 1} (${ten || ma}): Số tiết giảm trừ lớn hơn Định mức tiêu chuẩn. Vui lòng kiểm tra lại trước khi lưu!`);
                if (btn) { btn.innerHTML = textGoc; btn.disabled = false; }
                return;
            }

            if (ma !== '') {
                gv.maGv = ma;
                gv.hoTen = ten;
                dongBoDinhMucTuanDMGV(gv);
                mangGhi.push([ma, ten, gv.toChuyenMon, gv.dinhMuc, gv.trangThai, gv.hopThu,
                    docSoTietDMGV(gv.dinhMucTieuChuan), docSoTietDMGV(gv.soTietGiamTru), soTietCanDay]);
            }
        }

        const payload = { thaoTac: 'luuDanhMucGV', duLieu: mangGhi };
        const phanHoi = await fetch(CAU_HINH_FRONTEND.URL_API_MAY_CHU, { method: 'POST', body: JSON.stringify(payload) });
        const ketQua = await phanHoi.json();
        
        if (ketQua.trangThai === 'Thành công') { 
            // [NÂNG CẤP ĐỒNG BỘ TỨC THÌ VÀO Ô CHỌN TKB]:
            // Gán trực tiếp Mã GV Cột A (không lấy Họ tên Cột B) vào thongSoHocVu & localStorage
            if (typeof thongSoHocVu !== 'undefined') {
                let dsGvMoi = [];
                duLieuDanhMucGV.forEach(gv => {
                    let ma = String(gv.maGv || '').trim();
                    if (ma && ma !== '---' && dsGvMoi.indexOf(ma) === -1) {
                        dsGvMoi.push(ma);
                    }
                });
                thongSoHocVu.DANH_SACH_GIAO_VIEN = dsGvMoi;

                if (!thongSoHocVu.DINH_MUC_GIAO_VIEN) thongSoHocVu.DINH_MUC_GIAO_VIEN = {};
                duLieuDanhMucGV.forEach(gv => {
                    let ma = String(gv.maGv || '').trim();
                    if (ma) {
                        thongSoHocVu.DINH_MUC_GIAO_VIEN[ma] = parseInt(gv.dinhMuc, 10) || 0;
                    }
                });

                if (typeof layKhoaCachLy === 'function') {
                    localStorage.setItem(layKhoaCachLy('SmartTKB_CauHinh'), JSON.stringify(thongSoHocVu));
                }
            }

            // Gọi hàm cập nhật datalist Giáo viên và bộ lọc trên giao diện Thời khóa biểu
            if (typeof window.capNhatDatalistTKB === 'function') {
                window.capNhatDatalistTKB();
            }

            // Đồng bộ ngầm bổ sung từ máy chủ để bảo đảm toàn vẹn
            if (typeof window.dongBoDanhMucMonVaGiaoVien === 'function') {
                window.dongBoDanhMucMonVaGiaoVien(false);
            }

            // Đồng bộ luôn cây danh mục bên phân hệ Thống kê nếu có
            if (typeof taiCayDanhMucThongKe === 'function') {
                taiCayDanhMucThongKe();
            }

            alert("Đã đồng bộ Danh mục Giáo viên lên hệ thống và cập nhật vào ô chọn Thời khóa biểu thành công!"); 
        } 
        else { alert("Lỗi từ máy chủ: " + ketQua.thongBao); }
    } catch(loi) { alert(window.moTaLoiMangHeThong(loi)); } 
    finally { if (btn) { btn.innerHTML = textGoc; btn.disabled = false; } }
}

function xuatExcelDanhMucGV() {
    if (typeof XLSX === 'undefined') { alert("Thư viện Excel chưa sẵn sàng."); return; }
    let mangXuat = [TIEU_DE_DM_GV];
    duLieuDanhMucGV.forEach(gv => { 
        mangXuat.push([gv.maGv, gv.hoTen, gv.toChuyenMon, gv.dinhMuc, gv.trangThai, gv.hopThu,
            docSoTietDMGV(gv.dinhMucTieuChuan), docSoTietDMGV(gv.soTietGiamTru), tinhSoTietCanDayDMGV(gv)]); 
    });
    
    let wb = XLSX.utils.book_new();
    let ws = XLSX.utils.aoa_to_sheet(mangXuat);
    
    ws['!cols'] = [{wch: 10}, {wch: 25}, {wch: 20}, {wch: 15}, {wch: 20}, {wch: 35}, {wch: 20}, {wch: 18}, {wch: 17}];
    XLSX.utils.book_append_sheet(wb, ws, "DM_GIAOVIEN");
    XLSX.writeFile(wb, "DanhMucGiaoVien.xlsx");
}

function nhapExcelDanhMucGV(e) {
    if (typeof XLSX === 'undefined') { 
        alert("Thư viện Excel chưa sẵn sàng. Đồng chí vui lòng thử lại sau vài giây."); 
        return; 
    }
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(evt) {
        try {
            const data = new Uint8Array(evt.target.result);
            const workbook = XLSX.read(data, { type: 'array' });
            const worksheet = workbook.Sheets[workbook.SheetNames[0]];
            
            const duLieuExcel = XLSX.utils.sheet_to_json(worksheet, { header: 1, defval: '' });

            if (duLieuExcel.length < 2) {
                alert("Bảng Excel trống hoặc thiếu dòng tiêu đề.");
                return;
            }
            
            let ghiDe = confirm("Đồng chí muốn XÓA TRẮNG danh sách hiện tại để nạp mới (OK), hay THÊM NỐI TIẾP vào danh sách cũ (Cancel)?");
            if (ghiDe) duLieuDanhMucGV = []; 

            let soGvBiTrung = 0;

            for (let i = 1; i < duLieuExcel.length; i++) {
                let row = duLieuExcel[i];
                let tenGvMoi = row[1] !== undefined && row[1] !== null ? String(row[1]).trim() : '';
                let maGvMoi = row[0] !== undefined && row[0] !== null ? String(row[0]).trim() : '';
                if (maGvMoi === '' && tenGvMoi !== '') {
                    maGvMoi = tenGvMoi;
                }
                
                if (maGvMoi !== '') {
                    let biTrung = duLieuDanhMucGV.some(gv => String(gv.maGv || '').trim().toLowerCase() === maGvMoi.toLowerCase());
                    if (biTrung && !ghiDe) {
                        soGvBiTrung++;
                        continue; 
                    }

                    let dinhMuc = row[3] !== '' && !isNaN(row[3]) ? parseInt(row[3], 10) : '';

                    duLieuDanhMucGV.push({
                        maGv: maGvMoi,
                        hoTen: tenGvMoi,
                        toChuyenMon: row[2] ? String(row[2]).trim() : 'Tiểu học',
                        dinhMuc: dinhMuc,
                        trangThai: row[4] ? String(row[4]).trim() : 'Đang công tác',
                        hopThu: row[5] ? String(row[5]).trim() : '',
                        // File Excel mẫu cũ (6 cột) vẫn nhập được; cột I "Số tiết cần dạy" luôn tự tính lại
                        dinhMucTieuChuan: docSoTietDMGV(row[6]),
                        soTietGiamTru: docSoTietDMGV(row[7])
                    });
                    dongBoDinhMucTuanDMGV(duLieuDanhMucGV[duLieuDanhMucGV.length - 1]);
                }
            }
            
            veBangDanhMucGV();
            
            let thongBao = "Nạp dữ liệu từ Excel lên giao diện thành công!";
            if (soGvBiTrung > 0) {
                thongBao += `\nĐã tự động bỏ qua ${soGvBiTrung} giáo viên bị trùng mã.`;
            }
            thongBao += "\nĐồng chí vui lòng kiểm tra lại bảng và bấm 'Lưu...' để đưa lên hệ thống.";
            
            alert(thongBao);
        } catch (loi) { 
            alert("Lỗi khi đọc file Excel: " + loi.message); 
        } finally { 
            e.target.value = ''; 
        }
    };
    reader.readAsArrayBuffer(file);
}

function moTabDanhMucGV() {
    const cacMenu = ['menuTKB', 'menuThongKe', 'menuPhanCong', 'menuKhungChuongTrinh', 'menuDanhMucGV'];
    cacMenu.forEach(id => {
        let m = document.getElementById(id);
        if (m) {
            m.classList.remove('bg-menu-hover', 'border-menu-active');
            m.classList.add('border-transparent');
            let span = m.querySelector('span');
            if (span) { span.classList.remove('text-menu-active'); span.classList.add('text-white'); }
        }
    });
    
    let mActive = document.getElementById('menuDanhMucGV');
    if (mActive) {
        mActive.classList.remove('border-transparent');
        mActive.classList.add('bg-menu-hover', 'border-menu-active');
        let spanActive = mActive.querySelector('span');
        if (spanActive) { spanActive.classList.remove('text-white'); spanActive.classList.add('text-menu-active'); }
    }

    ['khungTKB', 'khungThongKe', 'khungPhanCong', 'khungKhungChuongTrinh'].forEach(id => {
        let el = document.getElementById(id);
        if (el) { el.classList.remove('block', 'flex'); el.classList.add('hidden'); }
    });
    
    let thanhCongCu = document.getElementById('thanhCongCuTKB');
    if (thanhCongCu) { thanhCongCu.classList.remove('flex'); thanhCongCu.classList.add('hidden'); }

    let khungDmgv = document.getElementById('khungDanhMucGV');
    if (khungDmgv) { khungDmgv.classList.remove('hidden'); khungDmgv.classList.add('flex'); }

    taiDuLieuDanhMucGV();
}
