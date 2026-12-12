let duLieuDanhMucGV = [];
// Cột D giữ vị trí cũ và là "Số tiết cần dạy" – giá trị Thống kê, Phân công và máy chủ đọc (gv.dinhMuc).
// 2 cột mới nối vào cuối (G, H) để không làm lệch chỉ số cột đang đọc theo vị trí.
// Dữ liệu cũ chưa có cột G: số ở cột D (định mức tuần cũ) được hiểu là Định mức tiêu chuẩn, giảm trừ = 0
// → Số tiết cần dạy = số cũ, thống kê không đổi.
// Cột I = các vị trí kiêm nhiệm đã chọn (tên, cách nhau "; "), J = giảm trừ khác nhập tay.
// H vẫn là TỔNG giảm trừ = tổng số tiết các vị trí (theo danh mục ở Cài đặt) + giảm trừ khác.
// Dòng cũ chưa có I/J: toàn bộ số ở H được hiểu là "giảm trừ khác" → H, D không đổi.
const TIEU_DE_DM_GV = ['Mã GV', 'Họ Tên', 'Tổ Chuyên Môn', 'Số Tiết Cần Dạy', 'Trạng Thái', 'Hộp Thư', 'Định Mức Tiêu Chuẩn', 'Số Tiết Giảm Trừ', 'Vị Trí Kiêm Nhiệm', 'Giảm Trừ Khác'];

// Danh mục vị trí kiêm nhiệm đọc từ CAI_DAT: [{ ten, soTiet, ghiChu }]; null = chưa tải được
let dsViTriKiemNhiemDMGV = null;

function maHoaHtmlDMGV(giaTri) {
    return String(giaTri === undefined || giaTri === null ? '' : giaTri)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// "Tổ trưởng; Chủ tịch CĐ" -> ['Tổ trưởng', 'Chủ tịch CĐ'] (bỏ trống, bỏ trùng)
function tachDsViTriDMGV(giaTri) {
    let ds = [];
    String(giaTri === undefined || giaTri === null ? '' : giaTri).split(/[;\n]/).forEach(t => {
        t = t.trim();
        if (t !== '' && !ds.some(x => x.toLowerCase() === t.toLowerCase())) ds.push(t);
    });
    return ds;
}

function timViTriDMGV(ten, danhMuc) {
    let khoa = String(ten || '').trim().toLowerCase();
    return (danhMuc || []).find(vt => String(vt.ten).trim().toLowerCase() === khoa) || null;
}

// Tổng số tiết của các vị trí đã chọn theo danh mục (vị trí không còn trong danh mục tính 0)
function tongTietViTriDMGV(dsTen, danhMuc) {
    return (dsTen || []).reduce((tong, ten) => {
        let vt = timViTriDMGV(ten, danhMuc);
        return tong + (vt && vt.soTiet !== '' ? Number(vt.soTiet) || 0 : 0);
    }, 0);
}

// Tổng giảm trừ của 1 GV = vị trí kiêm nhiệm + giảm trừ khác ('' nếu không có gì, như dữ liệu cũ)
function tinhTongGiamTruDMGV(gv) {
    let khac = docSoTietDMGV(gv.giamTruKhac);
    let dsTen = gv.viTriKiemNhiem || [];
    if (dsTen.length === 0) return khac;
    // Chưa tải được danh mục: giữ nguyên tổng đã lưu trên sheet để không làm sai số liệu
    if (dsViTriKiemNhiemDMGV === null) return gv.soTietGiamTruDaLuu !== undefined && gv.soTietGiamTruDaLuu !== '' ? gv.soTietGiamTruDaLuu : (khac === '' ? 0 : khac);
    return tongTietViTriDMGV(dsTen, dsViTriKiemNhiemDMGV) + (khac === '' ? 0 : khac);
}

// Đọc số tiết từ ô (sheet/Excel/ô nhập): '' nếu trống/không hợp lệ, ngược lại số nguyên >= 0
// (Thống kê vốn đọc định mức bằng parseInt nên dùng số nguyên)
function docSoTietDMGV(giaTri) {
    if (giaTri === undefined || giaTri === null) return '';
    let chuoi = String(giaTri).trim().replace(',', '.');
    if (chuoi === '') return '';
    let so = Number(chuoi);
    if (!isFinite(so) || so < 0) return '';
    return Math.floor(so); // giống parseInt mà Thống kê đang dùng
}

// Số tiết cần dạy = Định mức tiêu chuẩn − Số tiết giảm trừ ('' nếu chưa có Định mức tiêu chuẩn)
function tinhSoTietCanDayDMGV(gv) {
    let tieuChuan = docSoTietDMGV(gv.dinhMucTieuChuan);
    if (tieuChuan === '') return '';
    let giamTru = docSoTietDMGV(gv.soTietGiamTru);
    return tieuChuan - (giamTru === '' ? 0 : giamTru);
}

// Tạo bản ghi GV từ 1 dòng (sheet hoặc Excel) theo bố cục cột A–H
function taoBanGhiGvTuDongDMGV(dong, maGv, hoTen) {
    let laDuLieuMoi = dong.length > 6 && String(dong[6] === undefined || dong[6] === null ? '' : dong[6]).trim() !== '';
    let gv = {
        maGv: maGv,
        hoTen: hoTen,
        toChuyenMon: (dong[2] !== undefined && dong[2] !== null && String(dong[2]).trim() !== '') ? String(dong[2]).trim() : 'Tiểu học',
        trangThai: dong[4] ? String(dong[4]).trim() : 'Đang công tác',
        hopThu: (dong[5] !== undefined && dong[5] !== null) ? String(dong[5]).trim() : '',
        dinhMucTieuChuan: laDuLieuMoi ? docSoTietDMGV(dong[6]) : docSoTietDMGV(dong[3]),
        soTietGiamTru: laDuLieuMoi ? docSoTietDMGV(dong[7]) : ''
    };
    let coCotViTri = dong.length > 8 && (String(dong[8] === undefined || dong[8] === null ? '' : dong[8]).trim() !== ''
        || String(dong[9] === undefined || dong[9] === null ? '' : dong[9]).trim() !== '');
    gv.viTriKiemNhiem = coCotViTri ? tachDsViTriDMGV(dong[8]) : [];
    gv.giamTruKhac = coCotViTri ? docSoTietDMGV(dong[9]) : gv.soTietGiamTru;
    gv.soTietGiamTruDaLuu = gv.soTietGiamTru;
    gv.soTietGiamTru = tinhTongGiamTruDMGV(gv);
    gv.dinhMuc = tinhSoTietCanDayDMGV(gv);
    return gv;
}

async function taiDuLieuDanhMucGV() {
    const tbody = document.getElementById('vungDuLieuDanhMucGV');
    tbody.innerHTML = `<tr><td colspan="10" class="text-center py-10 text-slate-500 font-bold"><div class="dong-ho-quay dhq-lon text-blue-600 mx-auto mb-3"></div>Đang tải Danh mục Giáo viên...</td></tr>`;
    
    try {
        // Tải song song danh mục vị trí kiêm nhiệm (CAI_DAT); lỗi thì vẫn hiện bảng với tổng giảm trừ đã lưu
        const [phanHoi, duLieuCD] = await Promise.all([
            fetch(`${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDanhMucGV`),
            fetch(`${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layCaiDat`).then(r => r.json()).catch(() => null)
        ]);
        const duLieuS = await phanHoi.json();
        dsViTriKiemNhiemDMGV = (Array.isArray(duLieuCD) && typeof docDanhMucViTriKiemNhiem === 'function') ? docDanhMucViTriKiemNhiem(duLieuCD) : null;
        // Danh mục vị trí đang sửa dở ở tab Cài đặt (chưa lưu) được ưu tiên để 2 tab khớp nhau
        let dmDangSua = (typeof caiDatViTriChuaLuu === 'function' && caiDatViTriChuaLuu()) ? layDanhMucViTriDangSua() : null;
        if (dmDangSua) dsViTriKiemNhiemDMGV = dmDangSua.ds;
        
        duLieuDanhMucGV = [];
        if (duLieuS && duLieuS.length > 1) {
            for (let i = 1; i < duLieuS.length; i++) {
                let ma = (duLieuS[i][0] !== undefined && duLieuS[i][0] !== null) ? String(duLieuS[i][0]).trim() : '';
                let ten = (duLieuS[i][1] !== undefined && duLieuS[i][1] !== null) ? String(duLieuS[i][1]).trim() : '';
                if (ma === '' && ten === '') continue;

                let gvMoi = taoBanGhiGvTuDongDMGV(duLieuS[i], ma, ten);
                gvMoi.toChuyenMon = (duLieuS[i][2] !== undefined && duLieuS[i][2] !== null) ? String(duLieuS[i][2]).trim() : '';
                // Dữ liệu cũ có định mức không phải số (hiếm) thì giữ nguyên giá trị gốc để Thống kê đọc như trước
                if (gvMoi.dinhMuc === '' && duLieuS[i].length <= 6 && duLieuS[i][3] !== undefined && duLieuS[i][3] !== null) gvMoi.dinhMuc = duLieuS[i][3];
                gvMoi.soTietCanDayDaLuu = duLieuS[i][3];
                if (dmDangSua && gvMoi.viTriKiemNhiem.length > 0) {
                    gvMoi.viTriKiemNhiem = doiTenViTriDMGV(gvMoi.viTriKiemNhiem, dmDangSua.mapGoc);
                    gvMoi.soTietGiamTru = tinhTongGiamTruDMGV(gvMoi);
                    gvMoi.dinhMuc = tinhSoTietCanDayDMGV(gvMoi);
                }
                duLieuDanhMucGV.push(gvMoi);
            }
        }
        veBangDanhMucGV();
        hienThongBaoViTriDMGV();
    } catch (loi) {
        tbody.innerHTML = `<tr><td colspan="10" class="text-center py-10 text-red-600 font-bold">${window.moTaLoiMangHeThong(loi, true)}</td></tr>`;
    }
}

function veBangDanhMucGV() {
    const tbody = document.getElementById('vungDuLieuDanhMucGV');
    if (duLieuDanhMucGV.length === 0) {
        tbody.innerHTML = `<tr><td colspan="10" class="text-center py-10 text-slate-500 font-bold italic">Danh sách đang trống. Hãy thêm giáo viên mới hoặc Nhập từ Excel.</td></tr>`;
        return;
    }

    let html = '';
    duLieuDanhMucGV.forEach((gv, index) => {
        let optionsTrangThai = `
            <option value="Đang công tác" ${gv.trangThai === 'Đang công tác' ? 'selected' : ''}>Đang công tác</option>
            <option value="Nghỉ chế độ" ${gv.trangThai === 'Nghỉ chế độ' ? 'selected' : ''}>Nghỉ chế độ</option>
            <option value="Đã chuyển công tác" ${gv.trangThai === 'Đã chuyển công tác' ? 'selected' : ''}>Đã chuyển công tác</option>
        `;

        html += `
        <tr class="hover:bg-slate-50 transition-colors">
            <td class="py-1 px-2 border border-gray-300 font-bold text-slate-500">${index + 1}</td>
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.maGv}" onchange="capNhatGv(${index}, 'maGv', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center font-bold text-blue-900"></td>
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.hoTen}" onchange="capNhatGv(${index}, 'hoTen', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-left font-semibold text-slate-800"></td>
            
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.hopThu}" onchange="capNhatGv(${index}, 'hopThu', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-left font-semibold text-indigo-700 placeholder-indigo-200" placeholder="...@gmail.com"></td>
            
            <td class="p-0 border border-gray-300"><input type="text" value="${gv.toChuyenMon}" onchange="capNhatGv(${index}, 'toChuyenMon', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center"></td>
            <td class="p-0 border border-gray-300"><input id="oTieuChuanGV_${index}" type="number" min="0" step="1" value="${gv.dinhMucTieuChuan}" onchange="capNhatGv(${index}, 'dinhMucTieuChuan', this.value)" class="w-full h-full min-h-[30px] px-2 outline-none bg-transparent text-center font-bold text-purple-700"></td>
            <td class="p-0 border border-gray-300"><button type="button" id="oGiamTruGV_${index}" onclick="moChonViTriDMGV(${index})" title="${maHoaHtmlDMGV(moTaGiamTruDMGV(gv))}" class="w-full h-full min-h-[30px] px-1 py-0.5 outline-none bg-transparent hover:bg-orange-50 cursor-pointer">${htmlOGiamTruDMGV(gv)}</button></td>
            <td id="oSoTietCanDayGV_${index}" class="py-1 px-2 border border-gray-300 bg-slate-50 font-bold ${mauSoTietCanDayDMGV(gv.dinhMuc)}" title="Tự tính: Định mức tiêu chuẩn − Số tiết giảm trừ (Thống kê tính theo số này)">${gv.dinhMuc}</td>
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

// Nội dung ô Số tiết giảm trừ: tổng + tên các vị trí (rút gọn)
function htmlOGiamTruDMGV(gv) {
    let tong = gv.soTietGiamTru === '' ? '–' : gv.soTietGiamTru;
    let html = `<div class="font-bold text-orange-700">${tong}</div>`;
    let dsTen = gv.viTriKiemNhiem || [];
    if (dsTen.length > 0) {
        html += `<div class="text-[10px] leading-tight text-slate-600 truncate max-w-[110px] mx-auto">${maHoaHtmlDMGV(dsTen.join(', '))}</div>`;
    }
    return html;
}

function moTaGiamTruDMGV(gv) {
    let dong = [];
    (gv.viTriKiemNhiem || []).forEach(ten => {
        let vt = timViTriDMGV(ten, dsViTriKiemNhiemDMGV);
        dong.push(`${ten}: ${vt ? (vt.soTiet || 0) + ' tiết' : (dsViTriKiemNhiemDMGV === null ? '?' : 'không còn trong danh mục')}`);
    });
    let khac = docSoTietDMGV(gv.giamTruKhac);
    if (khac !== '' && khac > 0) dong.push(`Giảm trừ khác: ${khac} tiết`);
    return (dong.length ? dong.join('\n') + '\n' : '') + 'Bấm để chọn vị trí kiêm nhiệm';
}

function mauSoTietCanDayDMGV(soTiet) {
    return (soTiet !== '' && soTiet < 0) ? 'text-red-600' : 'text-emerald-700';
}

// Cập nhật riêng ô "Số tiết cần dạy" của 1 dòng (không vẽ lại cả bảng để không mất con trỏ khi đang nhập)
function capNhatOSoTietCanDayDMGV(index) {
    let gv = duLieuDanhMucGV[index];
    if (!gv) return;
    gv.dinhMuc = tinhSoTietCanDayDMGV(gv);
    let oGiamTru = document.getElementById('oGiamTruGV_' + index);
    if (oGiamTru) { oGiamTru.innerHTML = htmlOGiamTruDMGV(gv); oGiamTru.title = moTaGiamTruDMGV(gv); }
    let o = document.getElementById('oSoTietCanDayGV_' + index);
    if (!o) return;
    o.textContent = gv.dinhMuc;
    o.classList.remove('text-red-600', 'text-emerald-700');
    o.classList.add(mauSoTietCanDayDMGV(gv.dinhMuc));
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
    } else if (truong === 'dinhMucTieuChuan') {
        duLieuDanhMucGV[index][truong] = docSoTietDMGV(giaTri);
        let oNhap = document.getElementById('oTieuChuanGV_' + index);
        if (oNhap) oNhap.value = duLieuDanhMucGV[index][truong]; // hiện đúng giá trị đã chuẩn hoá (số nguyên)
        capNhatOSoTietCanDayDMGV(index);
    } else if (truong === 'giamTruKhac') {
        duLieuDanhMucGV[index].giamTruKhac = docSoTietDMGV(giaTri);
        duLieuDanhMucGV[index].soTietGiamTru = tinhTongGiamTruDMGV(duLieuDanhMucGV[index]);
        capNhatOSoTietCanDayDMGV(index);
    } else {
        duLieuDanhMucGV[index][truong] = giaTri; 
    }
}

function themDongGiaoVienMoi() { 
    duLieuDanhMucGV.push({ maGv: '', hoTen: '', hopThu: '', toChuyenMon: 'Tiểu học', dinhMuc: '', trangThai: 'Đang công tác', dinhMucTieuChuan: '', soTietGiamTru: '', viTriKiemNhiem: [], giamTruKhac: '' }); 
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
        // Lưu kèm danh mục vị trí vừa sửa: bỏ hẳn các vị trí đã xoá khỏi danh mục (đang hiện đỏ, 0 tiết)
        let boViTriDaXoa = typeof caiDatViTriChuaLuu === 'function' && caiDatViTriChuaLuu() && dsViTriKiemNhiemDMGV !== null;
        for (let i = 0; i < duLieuDanhMucGV.length; i++) {
            let gv = duLieuDanhMucGV[i];
            let ma = String(gv.maGv || '').trim();
            let ten = String(gv.hoTen || '').trim();

            if (ma === '' && ten !== '') {
                alert(`⚠️ Dòng số ${i + 1} (${ten}) chưa có Mã GV. Vui lòng nhập Mã GV để hệ thống không bỏ sót giáo viên khi xếp lịch và thống kê!`);
                if (btn) { btn.innerHTML = textGoc; btn.disabled = false; }
                return;
            }

            gv.soTietGiamTru = tinhTongGiamTruDMGV(gv);
            let soTietCanDay = tinhSoTietCanDayDMGV(gv);
            if (soTietCanDay !== '' && soTietCanDay < 0) {
                alert(`⚠️ Dòng số ${i + 1} (${ten || ma}): Số tiết giảm trừ lớn hơn Định mức tiêu chuẩn. Vui lòng kiểm tra lại trước khi lưu!`);
                if (btn) { btn.innerHTML = textGoc; btn.disabled = false; }
                return;
            }

            if (ma !== '') {
                if (boViTriDaXoa) gv.viTriKiemNhiem = (gv.viTriKiemNhiem || []).filter(t => timViTriDMGV(t, dsViTriKiemNhiemDMGV));
                gv.maGv = ma;
                gv.hoTen = ten;
                gv.dinhMuc = soTietCanDay;
                // Cột D = Số tiết cần dạy (Thống kê đọc), G = Định mức tiêu chuẩn, H = Tổng giảm trừ,
                // I = Vị trí kiêm nhiệm, J = Giảm trừ khác
                mangGhi.push([ma, ten, gv.toChuyenMon, soTietCanDay, gv.trangThai, gv.hopThu,
                    docSoTietDMGV(gv.dinhMucTieuChuan), docSoTietDMGV(gv.soTietGiamTru),
                    (gv.viTriKiemNhiem || []).join('; '), docSoTietDMGV(gv.giamTruKhac)]);
            }
        }

        // Danh mục vị trí sửa ở Cài đặt chưa lưu: lưu luôn CAI_DAT trước để số liệu 2 sheet đồng nhất
        let daLuuCaiDat = false;
        if (typeof caiDatViTriChuaLuu === 'function' && caiDatViTriChuaLuu()) {
            if (!(await luuCaiDatSangMayChu({ tuDMGV: true }))) return;
            daLuuCaiDat = true;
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

            duLieuDanhMucGV.forEach(gv => { gv.soTietGiamTruDaLuu = gv.soTietGiamTru; gv.soTietCanDayDaLuu = gv.dinhMuc; });
            hienThongBaoViTriDMGV();
            alert("Đã đồng bộ Danh mục Giáo viên lên hệ thống và cập nhật vào ô chọn Thời khóa biểu thành công!"
                + (daLuuCaiDat ? "\nĐã lưu luôn Danh mục vị trí kiêm nhiệm (Cài đặt Hệ thống)." : "")); 
        } 
        else { alert("Lỗi từ máy chủ: " + ketQua.thongBao); }
    } catch(loi) { alert(window.moTaLoiMangHeThong(loi)); } 
    finally { if (btn) { btn.innerHTML = textGoc; btn.disabled = false; } }
}

function xuatExcelDanhMucGV() {
    if (typeof XLSX === 'undefined') { alert("Thư viện Excel chưa sẵn sàng."); return; }
    let mangXuat = [TIEU_DE_DM_GV];
    duLieuDanhMucGV.forEach(gv => { 
        mangXuat.push([gv.maGv, gv.hoTen, gv.toChuyenMon, tinhSoTietCanDayDMGV(gv), gv.trangThai, gv.hopThu,
            docSoTietDMGV(gv.dinhMucTieuChuan), docSoTietDMGV(gv.soTietGiamTru),
            (gv.viTriKiemNhiem || []).join('; '), docSoTietDMGV(gv.giamTruKhac)]); 
    });
    
    let wb = XLSX.utils.book_new();
    let ws = XLSX.utils.aoa_to_sheet(mangXuat);
    
    ws['!cols'] = [{wch: 10}, {wch: 25}, {wch: 20}, {wch: 17}, {wch: 20}, {wch: 35}, {wch: 20}, {wch: 18}, {wch: 35}, {wch: 15}];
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

                    // File mẫu mới: G = Định mức tiêu chuẩn, H = Giảm trừ (cột D tự tính lại);
                    // file mẫu cũ 6 cột: cột D là Định mức tiêu chuẩn
                    duLieuDanhMucGV.push(taoBanGhiGvTuDongDMGV(row, maGvMoi, tenGvMoi));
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

// Dòng thông báo dưới tiêu đề: danh mục chưa tải được / vị trí không còn / số tiết đổi so với lần lưu trước
function hienThongBaoViTriDMGV() {
    let o = document.getElementById('thongBaoViTriDMGV');
    if (!o) return;
    let cacCau = [];
    let coViTri = duLieuDanhMucGV.some(gv => (gv.viTriKiemNhiem || []).length > 0);
    if (dsViTriKiemNhiemDMGV === null) {
        if (coViTri) cacCau.push('Chưa tải được Danh mục vị trí kiêm nhiệm: đang giữ nguyên tổng giảm trừ đã lưu.');
    } else {
        let soGvViTriMat = duLieuDanhMucGV.filter(gv => (gv.viTriKiemNhiem || []).some(t => !timViTriDMGV(t, dsViTriKiemNhiemDMGV))).length;
        if (soGvViTriMat > 0) cacCau.push(`${soGvViTriMat} giáo viên có vị trí không còn trong danh mục (tính 0 tiết).`);
    }
    let soGvDoi = duLieuDanhMucGV.filter(gv => gv.soTietCanDayDaLuu !== undefined && gv.dinhMuc !== ''
        && String(gv.soTietCanDayDaLuu).trim() !== '' && Number(gv.soTietCanDayDaLuu) !== Number(gv.dinhMuc)).length;
    if (typeof caiDatViTriChuaLuu === 'function' && caiDatViTriChuaLuu()) cacCau.push('Danh mục vị trí kiêm nhiệm vừa sửa ở Cài đặt chưa lưu: số tiết bên dưới đã tính theo danh mục mới; bấm "Lưu Hệ Thống" sẽ lưu cả hai.');
    if (soGvDoi > 0) cacCau.push(`${soGvDoi} giáo viên có Số tiết cần dạy khác lần lưu trước (do danh mục vị trí thay đổi). Bấm "Lưu Hệ Thống" để cập nhật cho Thống kê.`);
    o.textContent = cacCau.join(' ');
    o.classList.toggle('hidden', cacCau.length === 0);
}

// ---------- Hộp chọn vị trí kiêm nhiệm cho 1 giáo viên ----------
let chiSoGvDangChonViTri = -1;

function moChonViTriDMGV(index) {
    let gv = duLieuDanhMucGV[index];
    if (!gv) return;
    chiSoGvDangChonViTri = index;
    let hop = document.getElementById('hopChonViTriDMGV');
    if (!hop) {
        hop = document.createElement('div');
        hop.id = 'hopChonViTriDMGV';
        hop.className = 'fixed inset-0 z-[9999] bg-black/40 flex items-center justify-center p-3';
        hop.addEventListener('click', e => { if (e.target === hop) dongChonViTriDMGV(); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.getElementById('hopChonViTriDMGV') && !hop.classList.contains('hidden')) dongChonViTriDMGV(); });
        document.body.appendChild(hop);
    }

    let danhMuc = dsViTriKiemNhiemDMGV || [];
    let dsDaChon = gv.viTriKiemNhiem || [];
    let dsDong = '';
    danhMuc.forEach((vt, i) => {
        let daChon = dsDaChon.some(t => t.toLowerCase() === vt.ten.toLowerCase());
        dsDong += `<label class="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-orange-50 cursor-pointer" title="${maHoaHtmlDMGV(vt.ghiChu)}">
            <input type="checkbox" class="w-4 h-4" data-ten="${maHoaHtmlDMGV(vt.ten)}" ${daChon ? 'checked' : ''} onchange="doiViTriDMGV(this.dataset.ten, this.checked)">
            <span class="flex-1 text-left">${maHoaHtmlDMGV(vt.ten)}</span>
            <span class="font-bold text-orange-700 whitespace-nowrap">${vt.soTiet || 0} tiết</span>
        </label>`;
    });
    // Vị trí đã chọn nhưng không còn trong danh mục: hiện để bỏ chọn
    dsDaChon.filter(t => !timViTriDMGV(t, danhMuc)).forEach(t => {
        dsDong += `<label class="flex items-center gap-2 px-2 py-1.5 rounded bg-red-50 cursor-pointer">
            <input type="checkbox" class="w-4 h-4" data-ten="${maHoaHtmlDMGV(t)}" checked onchange="doiViTriDMGV(this.dataset.ten, this.checked)">
            <span class="flex-1 text-left text-red-700 line-through">${maHoaHtmlDMGV(t)}</span>
            <span class="text-xs text-red-700 whitespace-nowrap">${dsViTriKiemNhiemDMGV === null ? 'chưa tải danh mục' : 'không còn trong danh mục'}</span>
        </label>`;
    });
    if (danhMuc.length === 0) {
        dsDong += `<div class="px-2 py-3 text-sm italic text-slate-500">${dsViTriKiemNhiemDMGV === null
            ? 'Chưa tải được Danh mục vị trí kiêm nhiệm. Hãy tải lại trang.'
            : 'Chưa có vị trí nào. Thêm ở tab "1. Cài đặt Hệ thống" → Danh mục vị trí kiêm nhiệm.'}</div>`;
    }

    hop.innerHTML = `<div class="bg-white rounded-lg shadow-xl w-full max-w-md max-h-[90vh] flex flex-col font-sans">
        <div class="px-4 py-3 border-b bg-orange-50 rounded-t-lg">
            <div class="font-extrabold text-blue-900">SỐ TIẾT GIẢM TRỪ</div>
            <div class="text-sm text-slate-600">${maHoaHtmlDMGV(gv.hoTen || gv.maGv || 'Giáo viên mới')}</div>
        </div>
        <div class="px-3 py-2 overflow-auto flex-1">
            <div class="text-xs font-bold text-slate-500 uppercase px-2 mb-1">Vị trí kiêm nhiệm (chọn được nhiều)</div>
            ${dsDong}
            <div class="flex items-center gap-2 px-2 py-2 mt-1 border-t">
                <span class="flex-1 text-left text-sm">Giảm trừ khác (nhập tay)</span>
                <input id="oGiamTruKhacDMGV" type="number" min="0" step="1" value="${gv.giamTruKhac === '' ? '' : gv.giamTruKhac}" oninput="doiGiamTruKhacDMGV(this.value)" class="w-20 border border-gray-300 rounded px-2 py-1 text-center font-bold text-orange-700 outline-none">
            </div>
        </div>
        <div class="px-4 py-3 border-t flex items-center gap-3">
            <div id="tongKetViTriDMGV" class="flex-1 text-sm text-left"></div>
            <button type="button" onclick="dongChonViTriDMGV()" class="bg-blue-700 hover:bg-blue-800 text-white font-bold px-4 py-1.5 rounded">Đóng</button>
        </div>
    </div>`;
    hop.classList.remove('hidden');
    capNhatTongKetViTriDMGV();
}

function capNhatTongKetViTriDMGV() {
    let gv = duLieuDanhMucGV[chiSoGvDangChonViTri];
    let o = document.getElementById('tongKetViTriDMGV');
    if (!gv || !o) return;
    let tong = gv.soTietGiamTru === '' ? 0 : gv.soTietGiamTru;
    let canDay = tinhSoTietCanDayDMGV(gv);
    o.innerHTML = `Tổng giảm trừ: <b class="text-orange-700">${tong}</b> tiết`
        + (canDay === '' ? '' : ` · Cần dạy: <b class="${mauSoTietCanDayDMGV(canDay)}">${canDay}</b>`)
        + (canDay !== '' && canDay < 0 ? `<div class="text-red-600 text-xs">Giảm trừ lớn hơn Định mức tiêu chuẩn!</div>` : '');
}

function doiViTriDMGV(ten, chon) {
    let gv = duLieuDanhMucGV[chiSoGvDangChonViTri];
    if (!gv) return;
    let ds = (gv.viTriKiemNhiem || []).filter(t => t.toLowerCase() !== String(ten).toLowerCase());
    if (chon) ds.push(ten);
    gv.viTriKiemNhiem = ds;
    gv.soTietGiamTru = tinhTongGiamTruDMGV(gv);
    capNhatOSoTietCanDayDMGV(chiSoGvDangChonViTri);
    capNhatTongKetViTriDMGV();
}

function doiGiamTruKhacDMGV(giaTri) {
    if (chiSoGvDangChonViTri < 0) return;
    capNhatGv(chiSoGvDangChonViTri, 'giamTruKhac', giaTri);
    capNhatTongKetViTriDMGV();
}

function dongChonViTriDMGV() {
    let hop = document.getElementById('hopChonViTriDMGV');
    if (hop) { hop.classList.add('hidden'); hop.innerHTML = ''; }
    chiSoGvDangChonViTri = -1;
}

// Chỉ đổi tên (không bỏ vị trí nào), bỏ trùng
function doiTenViTriDMGV(dsTen, mapDoiTen) {
    let ketQua = [];
    (dsTen || []).forEach(t => {
        let tenMoi = mapDoiTen[String(t).trim().toLowerCase()] || t;
        if (!ketQua.some(x => x.toLowerCase() === tenMoi.toLowerCase())) ketQua.push(tenMoi);
    });
    return ketQua;
}

// Gọi từ Cài đặt mỗi khi sửa danh mục vị trí (chưa lưu): tính lại ngay các giáo viên đang mở.
// Vị trí vừa xoá vẫn hiện (đỏ, 0 tiết) để chọn lại được; khi lưu sẽ được bỏ hẳn.
function apDanhMucTamThoiDMGV(danhMuc, mapDoiTen) {
    dsViTriKiemNhiemDMGV = danhMuc;
    if (duLieuDanhMucGV.length === 0) return;
    duLieuDanhMucGV.forEach(gv => {
        gv.viTriKiemNhiem = doiTenViTriDMGV(gv.viTriKiemNhiem, mapDoiTen || {});
        gv.soTietGiamTru = tinhTongGiamTruDMGV(gv);
        gv.dinhMuc = tinhSoTietCanDayDMGV(gv);
    });
    veBangDanhMucGV();
    hienThongBaoViTriDMGV();
}

// Áp danh mục vị trí mới (sau khi lưu ở Cài đặt): đổi tên, bỏ vị trí đã xoá
function apDanhMucMoiChoDsViTriDMGV(dsTen, mapDoiTen, danhMucMoi) {
    let ketQua = [];
    (dsTen || []).forEach(t => {
        let tenMoi = mapDoiTen[String(t).trim().toLowerCase()] || t;
        let vt = timViTriDMGV(tenMoi, danhMucMoi);
        if (vt && !ketQua.some(x => x.toLowerCase() === vt.ten.toLowerCase())) ketQua.push(vt.ten);
    });
    return ketQua;
}

// Gọi từ Cài đặt sau khi lưu danh mục vị trí: tính lại giáo viên đang chọn vị trí và ghi lại DM_GIAOVIEN
// (chỉ đụng tới dòng có vị trí kiêm nhiệm, chỉ sửa cột D, H, I). Trả về câu thông báo ('' nếu không có gì đổi).
async function dongBoDMGVTheoDanhMucViTri(danhMucMoi, mapDoiTen) {
    mapDoiTen = mapDoiTen || {};
    dsViTriKiemNhiemDMGV = danhMucMoi;

    // 1. Dữ liệu đang mở ở tab Danh mục GV (giữ các chỉnh sửa chưa lưu)
    if (duLieuDanhMucGV.length > 0) {
        duLieuDanhMucGV.forEach(gv => {
            gv.viTriKiemNhiem = apDanhMucMoiChoDsViTriDMGV(gv.viTriKiemNhiem, mapDoiTen, danhMucMoi);
            gv.soTietGiamTru = tinhTongGiamTruDMGV(gv);
            gv.dinhMuc = tinhSoTietCanDayDMGV(gv);
        });
        veBangDanhMucGV();
    }

    // 2. Dữ liệu trên sheet
    const phanHoi = await fetch(`${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDanhMucGV`);
    const duLieuS = await phanHoi.json();
    if (!Array.isArray(duLieuS) || duLieuS.length < 2) return '';

    let soCot = Math.max(TIEU_DE_DM_GV.length, ...duLieuS.map(r => (r || []).length));
    let mangGhi = duLieuS.map(r => { let d = (r || []).slice(); while (d.length < soCot) d.push(''); return d; });
    TIEU_DE_DM_GV.forEach((td, c) => { if (String(mangGhi[0][c] || '').trim() === '') mangGhi[0][c] = td; });

    let dsDoi = [], dsAm = [];
    for (let i = 1; i < mangGhi.length; i++) {
        let r = mangGhi[i];
        let dsCu = tachDsViTriDMGV(r[8]);
        if (dsCu.length === 0) continue;
        let dsMoi = apDanhMucMoiChoDsViTriDMGV(dsCu, mapDoiTen, danhMucMoi);
        let khac = docSoTietDMGV(r[9]);
        let tong = tongTietViTriDMGV(dsMoi, danhMucMoi) + (khac === '' ? 0 : khac);
        let tieuChuan = docSoTietDMGV(r[6]);
        let canDay = tieuChuan === '' ? r[3] : tieuChuan - tong;
        let tenGv = String(r[1] || r[0] || '').trim();
        if (tieuChuan !== '' && canDay < 0) { dsAm.push(tenGv); continue; }
        let chuoiMoi = dsMoi.join('; ');
        if (String(r[8]).trim() !== chuoiMoi || Number(r[7]) !== tong || String(r[3]) !== String(canDay)) {
            r[3] = canDay; r[7] = tong; r[8] = chuoiMoi;
            dsDoi.push(tenGv);
        }
    }
    if (dsAm.length > 0) {
        return `⚠️ Chưa cập nhật Danh mục giáo viên vì ${dsAm.length} giáo viên sẽ có giảm trừ lớn hơn định mức: ${dsAm.join(', ')}. Hãy kiểm tra lại số tiết của vị trí hoặc định mức của các giáo viên này.`;
    }
    if (dsDoi.length === 0) return '';

    const phanHoiLuu = await fetch(CAU_HINH_FRONTEND.URL_API_MAY_CHU, { method: 'POST', body: JSON.stringify({ thaoTac: 'luuDanhMucGV', duLieu: mangGhi }) });
    const ketQua = await phanHoiLuu.json();
    if (ketQua.trangThai !== 'Thành công') {
        return '⚠️ Chưa cập nhật được Danh mục giáo viên: ' + (ketQua.thongBao || 'lỗi máy chủ') + '. Hãy mở tab Danh mục Giáo viên và bấm Lưu Hệ Thống.';
    }
    if (duLieuDanhMucGV.length > 0) {
        // Ghi nhận giá trị vừa lưu trên sheet (theo Mã GV) để dòng thông báo "khác lần lưu trước" chính xác
        let theoMa = {};
        mangGhi.slice(1).forEach(r => { theoMa[String(r[0] || '').trim().toLowerCase()] = r; });
        duLieuDanhMucGV.forEach(gv => {
            let r = theoMa[String(gv.maGv || '').trim().toLowerCase()];
            if (r) { gv.soTietGiamTruDaLuu = docSoTietDMGV(r[7]); gv.soTietCanDayDaLuu = r[3]; }
        });
        hienThongBaoViTriDMGV();
    }
    return `Đã tính lại Số tiết cần dạy cho ${dsDoi.length} giáo viên theo danh mục vị trí mới: ${dsDoi.join(', ')}.`;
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
