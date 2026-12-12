let dsThamSo = [];
let dsQuanTri = [];
// Danh mục vị trí kiêm nhiệm: lưu ở CAI_DAT cột G (Tên), H (Số tiết giảm trừ), I (Ghi chú); cột F để trống ngăn cách.
// Các cột A, B, C, E giữ nguyên vị trí (máy chủ đọc tham số ở A–C, tài khoản Quản trị ở E).
let dsViTriKiemNhiem = []; // [{ ten, soTiet, ghiChu, tenGoc, tenDaApDung }] – tenGoc: tên lúc tải về (nhận biết đổi tên/xoá khi lưu)
let daTaiViTriKN = false;     // đã tải danh mục vị trí từ máy chủ
let viTriKNChuaLuu = false;   // danh mục vị trí có sửa đổi chưa lưu lên máy chủ
const TIEU_DE_CAI_DAT = ['MaThamSo', 'GiaTri', 'GhiChu', '', 'Quyền Admin', '', 'Vị trí kiêm nhiệm', 'Số tiết giảm trừ', 'Ghi chú vị trí'];

// Chống vỡ HTML khi chèn chữ người dùng nhập vào value="..." hoặc nội dung ô
function maHoaHtmlCaiDat(giaTri) {
    return String(giaTri === undefined || giaTri === null ? '' : giaTri)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Số tiết: số nguyên >= 0, '' nếu trống/không hợp lệ
function docSoTietViTriKN(giaTri) {
    if (giaTri === undefined || giaTri === null) return '';
    let chuoi = String(giaTri).trim().replace(',', '.');
    if (chuoi === '') return '';
    let so = Number(chuoi);
    if (!isFinite(so) || so < 0) return '';
    return Math.floor(so);
}

// Đọc danh mục vị trí kiêm nhiệm từ dữ liệu sheet CAI_DAT (dòng 1 là tiêu đề). Dùng chung cho tab Danh mục GV.
function docDanhMucViTriKiemNhiem(duLieu) {
    let ds = [];
    if (!Array.isArray(duLieu)) return ds;
    for (let i = 1; i < duLieu.length; i++) {
        let r = duLieu[i] || [];
        let ten = (r[6] !== undefined && r[6] !== null) ? String(r[6]).trim() : '';
        if (ten === '') continue;
        ds.push({ ten: ten, soTiet: docSoTietViTriKN(r[7]), ghiChu: (r[8] !== undefined && r[8] !== null) ? String(r[8]).trim() : '' });
    }
    return ds;
}

async function taiDuLieuCaiDatHeThong() {
    const tbThamSo = document.getElementById('vungThamSo');
    const tbQuanTri = document.getElementById('vungQuanTri');
    
    // Nâng cấp: Sửa colspan thành 3 do đã bỏ cột xoá
    tbThamSo.innerHTML = `<tr><td colspan="3" class="text-center py-10 font-bold text-slate-500">Đang tải cấu hình...</td></tr>`;
    tbQuanTri.innerHTML = `<tr><td colspan="2" class="text-center py-10 font-bold text-slate-500">Đang tải cấu hình...</td></tr>`;
    const tbViTri = document.getElementById('vungViTriKiemNhiem');
    if (tbViTri) tbViTri.innerHTML = `<tr><td colspan="5" class="text-center py-6 font-bold text-slate-500">Đang tải cấu hình...</td></tr>`;

    try {
        const phanHoi = await fetch(`${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layCaiDat`);
        const duLieu = await phanHoi.json();
        
        dsThamSo = []; dsQuanTri = [];
        dsViTriKiemNhiem = docDanhMucViTriKiemNhiem(duLieu).map(vt => Object.assign(vt, { tenGoc: vt.ten, tenDaApDung: vt.ten }));
        daTaiViTriKN = true; viTriKNChuaLuu = false;
        
        if (duLieu && duLieu.length > 1) {
            for (let i = 1; i < duLieu.length; i++) {
                let r = duLieu[i];
                if (r[0] && String(r[0]).trim() !== '') {
                    dsThamSo.push({ maThamSo: String(r[0]).trim(), giaTri: r[1] !== undefined ? String(r[1]).trim() : '', ghiChu: r[2] !== undefined ? String(r[2]).trim() : '' });
                }
                if (r[4] && String(r[4]).trim() !== '') {
                    dsQuanTri.push(String(r[4]).trim());
                }
            }
        }
        veGiaoDienThamSo(); veGiaoDienQuanTri(); veGiaoDienViTriKiemNhiem();
    } catch (loi) { console.error("Lỗi tải cài đặt:", loi); }
}

function veGiaoDienThamSo() {
    const tbody = document.getElementById('vungThamSo');
    let html = '';
    dsThamSo.forEach((ts, idx) => {
        // [NÂNG CẤP]: Đặt biến chứa thuộc tính chữ mờ (placeholder)
        let chuMoGiaTri = '';
        let classChuMo = '';
        
        // Kiểm tra đúng dòng mã tham số TRANG_THAI_WEB để chèn chỉ dẫn
        if (ts.maThamSo.trim() === 'TRANG_THAI_WEB') {
            chuMoGiaTri = 'placeholder="Hoạt động/Bảo trì"';
            // Thêm định dạng chữ mờ nghiêng, nhạt màu để phân biệt với dữ liệu thật
            classChuMo = 'placeholder:text-gray-400 placeholder:italic placeholder:font-normal';
        }

        // Nâng cấp: Khoá input Mã tham số (readonly), bỏ onchange, bỏ toàn bộ thẻ td chứa nút Xoá
        html += `<tr class="hover:bg-slate-50">
            <td class="p-0 border border-gray-300"><input type="text" value="${ts.maThamSo}" readonly class="w-full h-full min-h-[35px] px-2 outline-none bg-transparent font-extrabold text-blue-900 text-left uppercase cursor-not-allowed"></td>
            <td class="p-0 border border-gray-300"><input type="text" ${chuMoGiaTri} value="${ts.giaTri}" onchange="capNhatThamSo(${idx}, 'giaTri', this.value)" class="w-full h-full min-h-[35px] px-2 outline-none bg-transparent text-center font-bold text-slate-800 ${classChuMo}"></td>
            <td class="p-0 border border-gray-300"><input type="text" value="${ts.ghiChu}" onchange="capNhatThamSo(${idx}, 'ghiChu', this.value)" class="w-full h-full min-h-[35px] px-2 outline-none bg-transparent text-left italic text-gray-600"></td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

function veGiaoDienQuanTri() {
    const tbody = document.getElementById('vungQuanTri');
    let html = '';
    dsQuanTri.forEach((qt, idx) => {
        html += `<tr class="hover:bg-slate-50">
            <td class="p-0 border border-gray-300"><input type="text" value="${qt}" onchange="capNhatQuanTri(${idx}, this.value)" class="w-full h-full min-h-[35px] px-2 outline-none bg-transparent text-left font-bold text-purple-800"></td>
            <td class="p-1 border border-gray-300">
                <button onclick="xoaQuanTri(${idx})" title="Xoá" class="bg-red-100 hover:bg-red-200 text-red-600 font-bold px-2 py-1.5 rounded transition shadow-sm">✕</button>
            </td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

function veGiaoDienViTriKiemNhiem() {
    const tbody = document.getElementById('vungViTriKiemNhiem');
    if (!tbody) return;
    if (dsViTriKiemNhiem.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center py-6 text-slate-500 italic">Chưa có vị trí nào. Bấm "+ Thêm vị trí" để bổ sung.</td></tr>`;
        return;
    }
    let html = '';
    dsViTriKiemNhiem.forEach((vt, idx) => {
        html += `<tr class="hover:bg-slate-50" data-idx="${idx}">
            <td class="py-1 px-2 border border-gray-300 font-bold text-slate-500">${idx + 1}</td>
            <td class="p-0 border border-gray-300"><input type="text" value="${maHoaHtmlCaiDat(vt.ten)}" onchange="capNhatViTri(${idx}, 'ten', this.value)" placeholder="VD: Tổ trưởng chuyên môn" class="w-full h-full min-h-[35px] px-2 outline-none bg-transparent text-left font-bold text-blue-900 placeholder:text-gray-400 placeholder:font-normal placeholder:italic"></td>
            <td class="p-0 border border-gray-300"><input type="number" min="0" step="1" value="${maHoaHtmlCaiDat(vt.soTiet)}" onchange="capNhatViTri(${idx}, 'soTiet', this.value)" class="w-full h-full min-h-[35px] px-2 outline-none bg-transparent text-center font-bold text-orange-700"></td>
            <td class="p-0 border border-gray-300"><input type="text" value="${maHoaHtmlCaiDat(vt.ghiChu)}" onchange="capNhatViTri(${idx}, 'ghiChu', this.value)" class="w-full h-full min-h-[35px] px-2 outline-none bg-transparent text-left italic text-gray-600"></td>
            <td class="p-1 border border-gray-300">
                <button onclick="xoaViTri(${idx})" title="Xoá" class="bg-red-100 hover:bg-red-200 text-red-600 font-bold px-2 py-1.5 rounded transition shadow-sm">✕</button>
            </td>
        </tr>`;
    });
    tbody.innerHTML = html;
}

// =========================================================================
// KHỐI ĐỒNG BỘ & THAO TÁC CÀI ĐẶT (ĐÃ NÂNG CẤP KIÊN CỐ)
// =========================================================================

function dongBoDomSangState() {
    dsThamSo = [];
    document.querySelectorAll('#vungThamSo tr').forEach(tr => {
        let cacInput = tr.querySelectorAll('input');
        // Nâng cấp: Cấu trúc DOM vẫn giữ nguyên 3 thẻ input (vì input 1 chuyển sang readonly) nên logic đồng bộ không bị vỡ.
        if (cacInput && cacInput.length === 3) {
            dsThamSo.push({ 
                maThamSo: cacInput[0].value, 
                giaTri: cacInput[1].value, 
                ghiChu: cacInput[2].value 
            });
        }
    });
    
    dsQuanTri = [];
    document.querySelectorAll('#vungQuanTri tr').forEach(tr => {
        let input = tr.querySelector('input');
        if (input) {
            dsQuanTri.push(input.value);
        }
    });

    // Vị trí kiêm nhiệm: cập nhật tại chỗ để giữ tenGoc của từng dòng
    document.querySelectorAll('#vungViTriKiemNhiem tr[data-idx]').forEach(tr => {
        let vt = dsViTriKiemNhiem[parseInt(tr.getAttribute('data-idx'), 10)];
        let cacInput = tr.querySelectorAll('input');
        if (vt && cacInput.length === 3) {
            vt.ten = cacInput[0].value;
            vt.soTiet = docSoTietViTriKN(cacInput[1].value);
            vt.ghiChu = cacInput[2].value;
        }
    });
}

function capNhatThamSo(idx, truong, giaTri) { dsThamSo[idx][truong] = giaTri; }
// Đã loại bỏ hoàn toàn hàm themDongThamSo() và xoaThamSo() theo yêu cầu.

function capNhatQuanTri(idx, giaTri) { dsQuanTri[idx] = giaTri; }
function themDongQuanTri() { dongBoDomSangState(); dsQuanTri.push(''); veGiaoDienQuanTri(); }
function capNhatViTri(idx, truong, giaTri) {
    if (!dsViTriKiemNhiem[idx]) return;
    dsViTriKiemNhiem[idx][truong] = truong === 'soTiet' ? docSoTietViTriKN(giaTri) : giaTri;
    apDanhMucViTriSangDMGV();
}

function caiDatViTriChuaLuu() { return viTriKNChuaLuu; }

// Danh mục vị trí đang sửa trên màn hình (có thể chưa lưu) và bảng đổi tên: tên lúc tải -> tên hiện tại.
// Dòng đang để trống tên hoặc trùng tên tạm giữ tên đã áp dụng trước đó để không làm mất vị trí của giáo viên.
function layDanhMucViTriDangSua() {
    if (!daTaiViTriKN) return null;
    let ds = [], mapGoc = {};
    dsViTriKiemNhiem.forEach(vt => {
        let ten = tenHieuLucViTriKN(vt);
        if (!ten || ds.some(x => x.ten.toLowerCase() === ten.toLowerCase())) return;
        ds.push({ ten: ten, soTiet: vt.soTiet, ghiChu: String(vt.ghiChu || '').trim() });
        if (vt.tenGoc && vt.tenGoc.toLowerCase() !== ten.toLowerCase()) mapGoc[vt.tenGoc.toLowerCase()] = ten;
    });
    return { ds: ds, mapGoc: mapGoc };
}

// Tên dùng để tính: tên đang gõ nếu hợp lệ (không trống, không trùng dòng khác), ngược lại tên đã áp dụng trước đó
function tenHieuLucViTriKN(vt) {
    let ten = String(vt.ten || '').trim();
    let trung = ten !== '' && dsViTriKiemNhiem.some(x => x !== vt && String(x.ten || '').trim().toLowerCase() === ten.toLowerCase());
    return (ten !== '' && !/[;\n]/.test(ten) && !trung) ? ten : String(vt.tenDaApDung || '').trim();
}

// Sửa danh mục vị trí -> tab Danh mục Giáo viên tính lại ngay (chưa ghi máy chủ).
// Bấm Lưu ở tab nào cũng ghi đủ cả CAI_DAT và DM_GIAOVIEN.
function apDanhMucViTriSangDMGV() {
    viTriKNChuaLuu = true;
    let dm = layDanhMucViTriDangSua();
    if (!dm) return;
    let mapMoi = {};
    dsViTriKiemNhiem.forEach(vt => {
        let ten = tenHieuLucViTriKN(vt), cu = String(vt.tenDaApDung || '').trim();
        if (ten && cu && cu.toLowerCase() !== ten.toLowerCase()) mapMoi[cu.toLowerCase()] = ten;
    });
    if (typeof apDanhMucTamThoiDMGV === 'function') apDanhMucTamThoiDMGV(dm.ds, mapMoi);
    dsViTriKiemNhiem.forEach(vt => { vt.tenDaApDung = tenHieuLucViTriKN(vt); });
}

function themDongViTri() {
    dongBoDomSangState();
    dsViTriKiemNhiem.push({ ten: '', soTiet: '', ghiChu: '', tenGoc: '', tenDaApDung: '' });
    viTriKNChuaLuu = true;
    veGiaoDienViTriKiemNhiem();
    let cacO = document.querySelectorAll('#vungViTriKiemNhiem tr[data-idx] input[type="text"]');
    if (cacO.length >= 2) cacO[cacO.length - 2].focus();
}

// Tên các giáo viên đang chọn vị trí (dùng dữ liệu tab Danh mục GV nếu đã mở, nếu chưa thì tải từ máy chủ)
async function layTenGvDangChonViTri(tenViTri) {
    let khoa = String(tenViTri || '').trim().toLowerCase();
    if (!khoa) return [];
    if (typeof duLieuDanhMucGV !== 'undefined' && duLieuDanhMucGV.length > 0) {
        return duLieuDanhMucGV.filter(gv => (gv.viTriKiemNhiem || []).some(t => t.toLowerCase() === khoa))
            .map(gv => gv.hoTen || gv.maGv);
    }
    const phanHoi = await fetch(`${CAU_HINH_FRONTEND.URL_API_MAY_CHU}?thaoTac=layDanhMucGV`);
    const duLieu = await phanHoi.json();
    let ds = [];
    if (Array.isArray(duLieu)) {
        for (let i = 1; i < duLieu.length; i++) {
            let r = duLieu[i] || [];
            let cacTen = String(r[8] === undefined || r[8] === null ? '' : r[8]).split(/[;\n]/).map(t => t.trim().toLowerCase());
            if (cacTen.indexOf(khoa) !== -1) ds.push(String(r[1] || r[0] || '').trim());
        }
    }
    return ds;
}

async function xoaViTri(idx) {
    dongBoDomSangState();
    let vt = dsViTriKiemNhiem[idx];
    if (!vt) return;
    let tenKiemTra = vt.tenGoc || vt.ten;
    let thongBao = `Xoá vị trí "${vt.ten || '(chưa đặt tên)'}" khỏi danh mục?`;
    if (tenKiemTra) {
        try {
            let dsGv = await layTenGvDangChonViTri(tenKiemTra);
            if (dsGv.length > 0) {
                let lietKe = dsGv.slice(0, 10).join(', ') + (dsGv.length > 10 ? `, ... (${dsGv.length} người)` : '');
                thongBao = `⚠️ Vị trí "${tenKiemTra}" đang được chọn cho ${dsGv.length} giáo viên: ${lietKe}.\n\n`
                    + `Nếu xoá, Số tiết cần dạy của các giáo viên này được tính lại ngay (tăng thêm ${vt.soTiet || 0} tiết); bấm Lưu để ghi lên máy chủ.\n\nĐồng chí vẫn muốn xoá?`;
            }
        } catch (loi) {
            thongBao = `Không kiểm tra được giáo viên nào đang chọn vị trí "${tenKiemTra}" (lỗi mạng).\nNếu có, Số tiết cần dạy của họ sẽ được tính lại. Vẫn xoá?`;
        }
    }
    if (!confirm(thongBao)) return;
    dsViTriKiemNhiem.splice(idx, 1);
    veGiaoDienViTriKiemNhiem();
    apDanhMucViTriSangDMGV();
}

// Kiểm tra danh mục vị trí trước khi lưu; trả về chuỗi lỗi hoặc ''
function kiemTraDanhMucViTri() {
    let daCo = {};
    for (let i = 0; i < dsViTriKiemNhiem.length; i++) {
        let vt = dsViTriKiemNhiem[i];
        let ten = String(vt.ten || '').trim();
        if (ten === '') return `Dòng ${i + 1} của Danh mục vị trí kiêm nhiệm chưa có Tên vị trí.`;
        if (/[;\n]/.test(ten)) return `Tên vị trí "${ten}" không được chứa dấu chấm phẩy (;).`;
        if (vt.soTiet === '') return `Vị trí "${ten}" chưa có Số tiết giảm trừ (số nguyên từ 0 trở lên).`;
        let khoa = ten.toLowerCase();
        if (daCo[khoa]) return `Tên vị trí "${ten}" bị trùng. Mỗi vị trí chỉ nhập một lần.`;
        daCo[khoa] = true;
    }
    return '';
}

function xoaQuanTri(idx) { if(confirm("Hủy quyền Admin của tài khoản này?")) { dongBoDomSangState(); dsQuanTri.splice(idx, 1); veGiaoDienQuanTri(); } }

// tuyChon.tuDMGV = true: gọi từ nút Lưu của tab Danh mục GV (không báo thành công, không tự ghi DM_GIAOVIEN
// vì tab đó ghi ngay sau). Trả về true nếu lưu được.
async function luuCaiDatSangMayChu(tuyChon) {
    const tuDMGV = !!(tuyChon && tuyChon.tuDMGV);
    const btn = document.querySelector('#khungCaiDat button[onclick="luuCaiDatSangMayChu()"]');
    let textGoc = btn.innerHTML;
    btn.innerHTML = `Đang lưu...`; btn.disabled = true;
    let thanhCong = false;

    try {
        // Chốt hạ dữ liệu từ giao diện vào mảng trước khi chuẩn bị Payload gửi đi
        dongBoDomSangState();
        // Bỏ dòng vị trí để trống hoàn toàn (bấm Thêm nhưng chưa nhập)
        dsViTriKiemNhiem = dsViTriKiemNhiem.filter(vt => String(vt.ten || '').trim() !== '' || vt.soTiet !== '' || String(vt.ghiChu || '').trim() !== '' || vt.tenGoc);
        let loiViTri = kiemTraDanhMucViTri();
        if (loiViTri) { alert('⚠️ ' + (tuDMGV ? 'Chưa lưu được vì Danh mục vị trí kiêm nhiệm (tab Cài đặt) có lỗi: ' : '') + loiViTri); veGiaoDienViTriKiemNhiem(); return false; }

        let mangGhi = [TIEU_DE_CAI_DAT];
        let soDongMax = Math.max(dsThamSo.length, dsQuanTri.length, dsViTriKiemNhiem.length);

        for (let i = 0; i < soDongMax; i++) {
            let ts = dsThamSo[i] || { maThamSo: '', giaTri: '', ghiChu: '' };
            let qt = dsQuanTri[i] || '';
            let vt = dsViTriKiemNhiem[i] || { ten: '', soTiet: '', ghiChu: '' };
            
            // Ép kiểu trim() làm sạch khoảng trắng thừa
            if(ts.maThamSo.trim() !== '' || qt.trim() !== '' || String(vt.ten).trim() !== '') {
                mangGhi.push([ts.maThamSo.trim(), ts.giaTri.trim(), ts.ghiChu.trim(), '', qt.trim(),
                    '', String(vt.ten).trim(), vt.soTiet, String(vt.ghiChu || '').trim()]);
            }
        }

        // Đổi tên vị trí: tên cũ (lúc tải) -> tên mới, để giáo viên đang chọn vẫn giữ vị trí
        let mapDoiTen = {};
        dsViTriKiemNhiem.forEach(vt => {
            if (vt.tenGoc && vt.tenGoc.trim().toLowerCase() !== String(vt.ten).trim().toLowerCase()) mapDoiTen[vt.tenGoc.trim().toLowerCase()] = String(vt.ten).trim();
        });

        const payload = { thaoTac: 'luuCaiDat', duLieu: mangGhi };
        const phanHoi = await fetch(CAU_HINH_FRONTEND.URL_API_MAY_CHU, { method: 'POST', body: JSON.stringify(payload) });
        const ketQua = await phanHoi.json();
        
        if (ketQua.trangThai === 'Thành công') { 
            thanhCong = true;
            viTriKNChuaLuu = false;
            let thongBaoGv = '';
            if (!tuDMGV && typeof dongBoDMGVTheoDanhMucViTri === 'function') {
                let dsMoi = dsViTriKiemNhiem.map(vt => ({ ten: String(vt.ten).trim(), soTiet: vt.soTiet, ghiChu: String(vt.ghiChu || '').trim() }));
                try {
                    thongBaoGv = await dongBoDMGVTheoDanhMucViTri(dsMoi, mapDoiTen);
                } catch (loiDb) {
                    thongBaoGv = '⚠️ Chưa cập nhật được Số tiết cần dạy của giáo viên theo danh mục mới (' + window.moTaLoiMangHeThong(loiDb) + '). Hãy mở tab Danh mục Giáo viên và bấm Lưu Hệ Thống.';
                }
            }
            dsViTriKiemNhiem.forEach(vt => { vt.ten = String(vt.ten).trim(); vt.tenGoc = vt.ten; vt.tenDaApDung = vt.ten; });
            veGiaoDienViTriKiemNhiem();
            if (!tuDMGV) alert("Đã lưu Cấu hình hệ thống thành công! Vui lòng tải lại trang (F5) để các thông số mới có hiệu lực." + (thongBaoGv ? '\n\n' + thongBaoGv : '')); 
        } else { alert("Lỗi từ máy chủ: " + ketQua.thongBao); }
    } catch(loi) { alert(window.moTaLoiMangHeThong(loi)); } 
    finally { btn.innerHTML = textGoc; btn.disabled = false; }
    return thanhCong;
}

function moTabCaiDat() {
    const cacMenu = ['menuTKB', 'menuThongKe', 'menuPhanCong', 'menuKhungChuongTrinh', 'menuDanhMucGV', 'menuCaiDat'];
    cacMenu.forEach(id => {
        let m = document.getElementById(id);
        if (m) {
            m.classList.remove('bg-menu-hover', 'border-menu-active');
            m.classList.add('border-transparent');
            let span = m.querySelector('span');
            if (span) { span.classList.remove('text-menu-active'); span.classList.add('text-white'); }
        }
    });
    
    let mActive = document.getElementById('menuCaiDat');
    if (mActive) {
        mActive.classList.remove('border-transparent');
        mActive.classList.add('bg-menu-hover', 'border-menu-active');
        let spanActive = mActive.querySelector('span');
        if (spanActive) { spanActive.classList.remove('text-white'); spanActive.classList.add('text-menu-active'); }
    }

    ['khungTKB', 'khungThongKe', 'khungPhanCong', 'khungKhungChuongTrinh', 'khungDanhMucGV'].forEach(id => {
        let el = document.getElementById(id);
        if (el) { el.classList.remove('block', 'flex'); el.classList.add('hidden'); }
    });
    
    let thanhCongCu = document.getElementById('thanhCongCuTKB');
    if (thanhCongCu) { thanhCongCu.classList.remove('flex'); thanhCongCu.classList.add('hidden'); }

    let khungCD = document.getElementById('khungCaiDat');
    if (khungCD) { khungCD.classList.remove('hidden'); khungCD.classList.add('flex'); }

    taiDuLieuCaiDatHeThong();
}
