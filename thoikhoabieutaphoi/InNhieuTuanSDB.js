// =============================================================================
// IN SỔ ĐẦU BÀI NHIỀU TUẦN (LỚP ĐANG MỞ): 1 TỆP WORD (.docx), EXCEL (.xlsx) HOẶC IN TRỰC TIẾP
// - Hộp chọn: tích từng tuần tuỳ ý, chọn nhanh "Từ tuần … đến tuần …", chọn định dạng và hướng in.
// - Mỗi tuần dàn trang giống hệt bản xuất 1 tuần (XuatSoDauBaiVuaTrang.js): 1 trang dọc hoặc 2 trang ngang.
//   Word: mỗi tuần bắt đầu trang mới. Excel: mỗi tuần 1 sheet + 1 sheet chi tiết chuyên cần gộp các tuần.
// - Dữ liệu từng tuần lấy bằng cách tạm dựng bảng tuần đó (như ký số nhiều lớp), đọc xong trả lại tuần đang xem.
// - Quyền: quản trị in mọi tuần; giáo viên chỉ in tuần có tiết dạy ở lớp này (cùng quy tắc nút Xuất Word/Excel).
// Không sửa hành vi các nút xuất 1 tuần hiện có.
// =============================================================================
(function () {
    'use strict';

    const soTuan = v => parseInt(String(v == null ? '' : v).replace(/\D/g, ''), 10) || 0;
    const escHtml = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    // Cùng quy tắc quyền với xuatWordSoDauBai / xuatExcelSoDauBai (SoDauBai.js)
    function coQuyenXuatTuanLop(tuanChon, lopChon) {
        const theChotQuyen = document.getElementById('theChotQuyenSDB');
        const maGv = (typeof maGvDangNhapHeThong !== 'undefined' && maGvDangNhapHeThong) || (theChotQuyen ? theChotQuyen.getAttribute('data-madinhdanh') || '' : '');
        const quanTri = (typeof coToanQuyenSDB !== 'undefined' && coToanQuyenSDB) || (theChotQuyen ? theChotQuyen.getAttribute('data-quantri') === 'true' : false);
        if (quanTri) return true;
        if (!maGv || typeof duLieuTKBGopDaMap === 'undefined' || typeof window.chuanHoaDinhDanhGiaoVien !== 'function') return false;
        const maLC = window.chuanHoaDinhDanhGiaoVien(maGv);
        return duLieuTKBGopDaMap.some(d => {
            if (String(d['Tuần']).trim() !== tuanChon || String(d['Mã Lớp']).trim().toUpperCase() !== lopChon.toUpperCase()) return false;
            if (String(d['Môn Học']).trim() === '') return false;
            return window.chuanHoaDinhDanhGiaoVien(d['Mã GV']).split(/[,;&]/).map(g => g.trim()).includes(maLC);
        });
    }

    function tuanDaCoTrongMay(t) {
        return (typeof duLieuTKBGopDaMap !== 'undefined' && duLieuTKBGopDaMap.some(d => d._tuanSo === t)) ||
            !!(window.dsTuanDaNapSDB && window.dsTuanDaNapSDB.has(t));
    }

    // ---------------------------------------------------------------- hộp chọn tuần
    function hoiChonNhieuTuan(dsTuan, tuanDangXem, lopChon) {
        return new Promise(resolve => {
            let huongTruoc = 'ngang', dinhDangTruoc = 'word';
            try {
                huongTruoc = localStorage.getItem('SDB_HUONG_IN') === 'doc' ? 'doc' : 'ngang';
                dinhDangTruoc = localStorage.getItem('SDB_IN_NHIEU_TUAN_DD') || 'word';
                if (!['word', 'excel', 'in'].includes(dinhDangTruoc)) dinhDangTruoc = 'word';
            } catch (e) { /* bỏ qua */ }
            const tuyChonTuan = dsTuan.map(t => `<option value="${escHtml(t.value)}">Tuần ${t.so}</option>`).join('');
            const nen = document.createElement('div');
            nen.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.5);display:flex;align-items:center;justify-content:center;padding:12px;';
            nen.innerHTML = `<div style="background:#fff;border-radius:12px;padding:18px;max-width:520px;width:100%;max-height:92vh;overflow:auto;box-shadow:0 10px 30px rgba(0,0,0,.3);color:#0f172a;font-size:14px;">
                <div style="font-weight:bold;font-size:18px;">In Sổ đầu bài nhiều tuần – Lớp ${escHtml(lopChon)}</div>
                <div style="font-size:13px;color:#475569;margin:2px 0 12px;">Gộp các tuần đã chọn vào 1 tệp; mỗi tuần dàn trang như bản in 1 tuần.</div>
                <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:8px;">
                    <span style="font-weight:bold;">Từ</span><select data-tu style="border:1px solid #94a3b8;border-radius:6px;padding:4px;">${tuyChonTuan}</select>
                    <span style="font-weight:bold;">đến</span><select data-den style="border:1px solid #94a3b8;border-radius:6px;padding:4px;">${tuyChonTuan}</select>
                    <button type="button" data-khoang style="border:1px solid #1d4ed8;color:#1d4ed8;background:#eff6ff;border-radius:6px;padding:4px 10px;cursor:pointer;font-weight:bold;">Chọn khoảng</button>
                    <button type="button" data-tatca style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 10px;cursor:pointer;">Chọn tất cả</button>
                    <button type="button" data-bochon style="border:1px solid #cbd5e1;background:#fff;border-radius:6px;padding:4px 10px;cursor:pointer;">Bỏ chọn</button>
                </div>
                <div data-luoi style="display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:4px;border:1px solid #e2e8f0;border-radius:8px;padding:8px;max-height:220px;overflow:auto;">
                    ${dsTuan.map(t => `<label style="display:flex;align-items:center;gap:4px;cursor:pointer;white-space:nowrap;"><input type="checkbox" value="${escHtml(t.value)}" ${t.value === tuanDangXem ? 'checked' : ''}> Tuần ${t.so}</label>`).join('')}
                </div>
                <div data-dem style="font-size:13px;color:#1d4ed8;font-weight:bold;margin:6px 0 10px;"></div>
                <div style="display:flex;flex-wrap:wrap;gap:16px;margin-bottom:6px;">
                    <div><div style="font-weight:bold;margin-bottom:4px;">Định dạng</div>
                        <label style="margin-right:10px;cursor:pointer;"><input type="radio" name="sdbNtDinhDang" value="word" ${dinhDangTruoc === 'word' ? 'checked' : ''}> Word</label>
                        <label style="margin-right:10px;cursor:pointer;"><input type="radio" name="sdbNtDinhDang" value="excel" ${dinhDangTruoc === 'excel' ? 'checked' : ''}> Excel</label>
                        <label style="cursor:pointer;" title="Mở hộp thoại in của trình duyệt, không tải tệp về máy"><input type="radio" name="sdbNtDinhDang" value="in" ${dinhDangTruoc === 'in' ? 'checked' : ''}> In trực tiếp</label></div>
                    <div><div style="font-weight:bold;margin-bottom:4px;">Hướng in (khổ A4)</div>
                        <label style="margin-right:10px;cursor:pointer;"><input type="radio" name="sdbNtHuong" value="doc" ${huongTruoc === 'doc' ? 'checked' : ''}> Dọc (1 trang/tuần)</label>
                        <label style="cursor:pointer;"><input type="radio" name="sdbNtHuong" value="ngang" ${huongTruoc === 'ngang' ? 'checked' : ''}> Ngang (2 trang/tuần)</label></div>
                </div>
                <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:12px;">
                    <button type="button" data-huy style="border:1px solid #cbd5e1;border-radius:8px;padding:6px 14px;background:#fff;cursor:pointer;">Hủy</button>
                    <button type="button" data-dongy style="border:0;border-radius:8px;padding:6px 14px;background:#1d4ed8;color:#fff;font-weight:bold;cursor:pointer;">${dinhDangTruoc === 'in' ? 'In' : 'Tải về'}</button>
                </div>
            </div>`;
            const hop = () => Array.from(nen.querySelectorAll('[data-luoi] input[type=checkbox]'));
            const capNhatDem = () => {
                const n = hop().filter(c => c.checked).length;
                nen.querySelector('[data-dem]').textContent = n ? `Đã chọn ${n} tuần` : 'Chưa chọn tuần nào';
            };
            const selTu = nen.querySelector('[data-tu]'), selDen = nen.querySelector('[data-den]');
            if (dsTuan.length) { selTu.value = dsTuan[0].value; selDen.value = dsTuan[dsTuan.length - 1].value; }
            const dong = kq => { nen.remove(); resolve(kq); };
            nen.addEventListener('change', e => {
                if (e.target.name === 'sdbNtDinhDang') nen.querySelector('[data-dongy]').textContent = e.target.value === 'in' ? 'In' : 'Tải về';
                capNhatDem();
            });
            nen.addEventListener('click', e => {
                if (e.target === nen || e.target.closest('[data-huy]')) return dong(null);
                if (e.target.closest('[data-tatca]')) { hop().forEach(c => { c.checked = true; }); return capNhatDem(); }
                if (e.target.closest('[data-bochon]')) { hop().forEach(c => { c.checked = false; }); return capNhatDem(); }
                if (e.target.closest('[data-khoang]')) {
                    let a = soTuan(selTu.value), b = soTuan(selDen.value);
                    if (a > b) [a, b] = [b, a];
                    hop().forEach(c => { const t = soTuan(c.value); c.checked = t >= a && t <= b; });
                    return capNhatDem();
                }
                if (e.target.closest('[data-dongy]')) {
                    const tuan = hop().filter(c => c.checked).map(c => c.value);
                    if (!tuan.length) return alert('Vui lòng chọn ít nhất 1 tuần.');
                    const dinhDang = nen.querySelector('input[name=sdbNtDinhDang]:checked')?.value || 'word';
                    const huong = nen.querySelector('input[name=sdbNtHuong]:checked')?.value || 'ngang';
                    try { localStorage.setItem('SDB_HUONG_IN', huong); localStorage.setItem('SDB_IN_NHIEU_TUAN_DD', dinhDang); } catch (er) { /* bỏ qua */ }
                    dong({ tuan, dinhDang, huong });
                }
            });
            document.body.appendChild(nen);
            capNhatDem();
        });
    }

    function hienTienDo() {
        const nen = document.createElement('div');
        nen.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;';
        nen.innerHTML = `<div style="background:#fff;border-radius:12px;padding:18px 24px;text-align:center;box-shadow:0 10px 30px rgba(0,0,0,.3);min-width:240px;">
            <div class="dong-ho-quay dhq-lon text-blue-600" style="margin:0 auto 10px;"></div>
            <div data-chu style="font-weight:bold;color:#1e3a8a;">Đang chuẩn bị...</div></div>`;
        document.body.appendChild(nen);
        return { dat: chu => { nen.querySelector('[data-chu]').textContent = chu; }, dong: () => nen.remove() };
    }

    // Đọc chi tiết sĩ số/học sinh vắng của bảng đang hiển thị (cùng cách sheet CHI_TIET_CHUYEN_CAN của bản 1 tuần)
    function docChiTietChuyenCan(soTuanIn) {
        const ds = [];
        let thu = '', ngay = '';
        document.querySelectorAll('#vungHienThiSoDauBai .bang-so-dau-bai-container table tbody tr').forEach(tr => {
            const oThu = tr.querySelector('td[rowspan]');
            if (oThu) {
                const p = oThu.innerText.split('\n');
                thu = (p[0] || '').trim();
                ngay = p.length > 1 ? p[1].trim() : '';
            }
            const tdCC = tr.querySelector('td[data-loai="chuyenCan"]');
            const raw = tdCC ? tdCC.getAttribute('data-chitiet-cc') : null;
            let ct = null;
            if (raw) { try { ct = JSON.parse(decodeURIComponent(raw)); } catch (e) { /* bỏ qua */ } }
            if (!ct || !(ct.tongSiSo > 0)) return;
            let mon = '';
            const tdM = tr.querySelector('td[data-loai="mon"]');
            if (tdM) tdM.childNodes.forEach(nd => { if (nd.nodeType === 3) mon += nd.textContent; });
            const tdCK = tr.querySelector('td[data-loai="chuKy"]');
            const inpCK = tdCK ? tdCK.querySelector('input, textarea') : null;
            ds.push([
                soTuanIn, thu, ngay, tr.getAttribute('data-buoi') || '',
                tr.querySelector('td[data-loai="tietSDB"]')?.innerText.trim() || '', mon.trim(),
                ct.tongSiSo, ct.coMat, ct.vangCoPhep || 0, ct.vangKhongPhep || 0,
                Array.isArray(ct.dsVangCoPhep) ? ct.dsVangCoPhep.join(', ') : '',
                Array.isArray(ct.dsVangKhongPhep) ? ct.dsVangKhongPhep.join(', ') : '',
                inpCK ? inpCK.value.trim() : (tdCK ? tdCK.innerText.trim() : '')
            ]);
        });
        return ds;
    }

    function themSheetChuyenCan(workbook, lopChon, dsDong) {
        if (!dsDong.length) return;
        const ws = workbook.addWorksheet('CHI_TIET_CHUYEN_CAN');
        const vien = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
        const rTitle = ws.addRow([`CHI TIẾT SĨ SỐ & HỌC SINH VẮNG - LỚP ${lopChon}`]);
        rTitle.font = { name: 'Times New Roman', size: 14, bold: true };
        ws.mergeCells('A1:M1');
        rTitle.alignment = { horizontal: 'center', vertical: 'middle' };
        const rHead = ws.addRow(['Tuần', 'Thứ', 'Ngày', 'Buổi', 'Tiết', 'Môn Học', 'Tổng Sĩ Số', 'Có Mặt', 'Vắng Có Phép', 'Vắng Không Phép',
            'Tên HS Vắng (Có Phép)', 'Tên HS Vắng (Không Phép)', 'Giáo Viên Dạy']);
        rHead.font = { name: 'Times New Roman', size: 12, bold: true };
        rHead.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
        rHead.eachCell(c => { c.border = vien; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } }; });
        dsDong.forEach(arr => {
            const r = ws.addRow(arr);
            r.font = { name: 'Times New Roman', size: 12 };
            r.eachCell({ includeEmpty: true }, (c, i) => {
                c.border = vien;
                c.alignment = { vertical: 'middle', horizontal: [1, 2, 3, 4, 5, 7, 8, 9, 10].includes(i) ? 'center' : 'left', wrapText: true };
                if (i === 3) c.numFmt = '@';
            });
        });
        [7, 10, 13, 10, 7, 18, 12, 10, 14, 16, 28, 28, 20].forEach((w, i) => { ws.getColumn(i + 1).width = w; });
    }


    // ---------------------------------------------------------------- in trực tiếp (không tải tệp)
    // Dựng HTML theo đúng bố cục Word (cỡ chữ, bề rộng cột, chiều cao hàng tính sẵn) rồi gọi hộp thoại in của trình duyệt.
    // Khung kẻ giống Word/Excel: nét 0,75pt, ranh giới ngày 1,5pt, giữa các tiết cùng buổi nét đứt.
    const ID_VUNG_IN = 'sdbVungInTrucTiep';
    const KY_CAO = 56; // chỗ ký sống ≈ 2 cm, như bản Word
    const LE_IN = { tren: 28.35, phai: 28.35, duoi: 28.35, trai: 62 };
    const TIEU_DE_COT = ['THỨ', 'TIẾT', 'C.CẦN', 'MÔN', 'TIẾT PPCT', 'TÊN BÀI DẠY', 'NHẬN XÉT CỦA GV', 'XẾP LOẠI', 'GIÁO VIÊN DẠY'];
    const chuHtml = s => escHtml(s).replace(/\n/g, '<br>');

    function htmlTrang(dl, bc, trang) {
        const { co, cot, hs } = bc;
        const pt = v => `${+v.toFixed(2)}pt`;
        const dem = `padding:${pt(hs.demDoc)} ${pt(hs.demNgang)};`;
        const NET = '0.75pt solid #000', DAM = '1.5pt solid #000', DUT = '0.75pt dashed #000';
        let h = `<div class="sdbin-trang" style="width:${pt(bc.rongDung)};font-size:${pt(co)};line-height:${pt(co * hs.heSoDong)};">`;
        h += `<div style="display:flex;align-items:center;justify-content:space-between;height:${pt(bc.dau.tieuDe)};line-height:${pt((co + 1) * hs.heSoDong)};">` +
            `<b style="font-size:${pt(co + 1)}">${escHtml(dl.lop)}</b><i>${escHtml(dl.khoangNgay)}</i><b style="font-size:${pt(co + 1)}">${escHtml(dl.tuan)}</b></div>`;
        h += `<table style="width:${pt(cot.reduce((a, b) => a + b, 0))};"><colgroup>${cot.map(w => `<col style="width:${pt(w)}">`).join('')}</colgroup>`;
        h += `<tr style="height:${pt(bc.dau.cotTieuDe)}">` + TIEU_DE_COT.map(t => `<th style="${dem}border:${NET};">${t}</th>`).join('') + '</tr>';
        for (let iN = trang.tu; iN < trang.den; iN++) {
            const ngay = dl.dsNgay[iN];
            ngay.dong.forEach((d, iD) => {
                const cuoiNgay = iD === ngay.dong.length - 1;
                const dauBuoi = iD === 0 || ngay.dong[iD - 1].buoi !== d.buoi;
                const cuoiBuoi = cuoiNgay || ngay.dong[iD + 1].buoi !== d.buoi;
                const vien = `border-left:${NET};border-right:${NET};border-top:${iD === 0 ? DAM : (dauBuoi ? NET : DUT)};border-bottom:${cuoiNgay ? DAM : (cuoiBuoi ? NET : DUT)};`;
                h += `<tr style="height:${pt(bc.caoHang[iN][iD])}">`;
                if (iD === 0) {
                    h += `<td rowspan="${ngay.dong.length}" style="${dem}border:${NET};border-top:${DAM};border-bottom:${DAM};text-align:center;">` +
                        `<b>${escHtml(ngay.thu)}</b>${ngay.ngay ? `<br><span style="font-size:${pt(co - 1)}">${escHtml(ngay.ngay)}</span>` : ''}</td>`;
                }
                d.o.forEach((chu, i) => {
                    const giua = [0, 1, 2, 3, 6, 7].includes(i);
                    h += `<td style="${dem}${vien}text-align:${giua ? 'center' : 'left'};${i === 2 ? 'font-weight:bold;' : ''}">${chuHtml(chu)}</td>`;
                });
                h += '</tr>';
            });
        }
        h += '</table>';
        if (trang.coChan) {
            const rongTrai = cot.slice(0, 6).reduce((a, b) => a + b, 0);
            const khoi = (tieuDe, nx, ky, rong) => `<div style="width:${pt(rong)};padding-right:6pt;box-sizing:border-box;">` +
                `<b>${tieuDe}</b><div>${chuHtml(nx) || '&nbsp;'}</div><div style="height:${pt(KY_CAO)}"></div><b>Người ký: ${escHtml(ky)}</b></div>`;
            h += `<div style="display:flex;margin-top:6pt;">${khoi('Ý kiến nhận xét của giáo viên chủ nhiệm lớp:', dl.nxGVCN, dl.kyGVCN, rongTrai)}` +
                `${khoi('Ý kiến nhận xét của BGH:', dl.nxBGH, dl.kyBGH, cot.slice(6).reduce((a, b) => a + b, 0))}</div><div style="height:4pt"></div>`;
            dl.thongKe.forEach(t => {
                const p = t.indexOf(':');
                h += p > 0 ? `<div><b>${escHtml(t.slice(0, p + 1))}</b><i>${escHtml(t.slice(p + 1))}</i></div>` : `<div><b>${escHtml(t)}</b></div>`;
            });
        }
        return h + '</div>';
    }

    function inTrucTiep(dsCap, huong) {
        document.getElementById(ID_VUNG_IN)?.remove();
        document.getElementById(ID_VUNG_IN + '_css')?.remove();
        const css = document.createElement('style');
        css.id = ID_VUNG_IN + '_css';
        css.textContent = `#${ID_VUNG_IN}{display:none}
@media print{
@page{size:A4 ${huong === 'doc' ? 'portrait' : 'landscape'};margin:${LE_IN.tren}pt ${LE_IN.phai}pt ${LE_IN.duoi}pt ${LE_IN.trai}pt}
html,body{height:auto!important;min-height:0!important;overflow:visible!important;display:block!important;background:#fff!important}
body>*:not(#${ID_VUNG_IN}){display:none!important}
#${ID_VUNG_IN}{display:block!important;font-family:"Times New Roman",Times,serif;color:#000;-webkit-print-color-adjust:exact;print-color-adjust:exact}
#${ID_VUNG_IN} .sdbin-trang{break-after:page;page-break-after:always;break-inside:avoid}
#${ID_VUNG_IN} .sdbin-trang:last-child{break-after:auto;page-break-after:auto}
#${ID_VUNG_IN} table{border-collapse:collapse;table-layout:fixed}
#${ID_VUNG_IN} td,#${ID_VUNG_IN} th{vertical-align:middle;overflow:hidden;word-wrap:break-word;box-sizing:border-box}
#${ID_VUNG_IN} th{background:#f2f2f2;text-align:center;font-weight:bold}}`;
        const vung = document.createElement('div');
        vung.id = ID_VUNG_IN;
        vung.innerHTML = dsCap.map(c => c.bc.cacTrang.map(t => htmlTrang(c.dl, c.bc, t)).join('')).join('');
        document.head.appendChild(css);
        document.body.appendChild(vung);
        const donDep = () => { vung.remove(); css.remove(); };
        window.addEventListener('afterprint', donDep, { once: true });
        setTimeout(() => window.print(), 50);
    }

    // ---------------------------------------------------------------- luồng chính
    async function inSoDauBaiNhieuTuan() {
        const X = window.XuatSoDauBaiVuaTrang;
        if (!X || typeof X.taoDocxNhieuTuan !== 'function') return alert('Chưa tải được mô-đun xuất Sổ đầu bài. Vui lòng tải lại trang.');
        const selTuan = document.getElementById('chonTuanSo');
        const selLop = document.getElementById('chonLopSo');
        const vung = document.getElementById('vungHienThiSoDauBai');
        const tuanCu = selTuan ? selTuan.value : '';
        const lopChon = selLop ? selLop.value : '';
        if (!tuanCu || !lopChon || !vung || !vung.querySelector('.bang-so-dau-bai-container')) {
            return alert('Vui lòng chọn Tuần và Lớp để mở Sổ đầu bài trước khi in nhiều tuần.');
        }
        if (typeof coThayDoiChuaLuu_SDB !== 'undefined' && coThayDoiChuaLuu_SDB) {
            return alert('⚠️ Đồng chí có dữ liệu chưa lưu trên màn hình. Vui lòng bấm "Lưu sổ đầu bài" trước khi in nhiều tuần.');
        }

        const dsTuan = Array.from(selTuan.options).filter(o => o.value && !o.disabled)
            .map(o => ({ value: o.value, so: soTuan(o.value) })).filter(t => t.so > 0)
            .sort((a, b) => a.so - b.so);
        const chon = await hoiChonNhieuTuan(dsTuan, tuanCu, lopChon);
        if (!chon) return;
        const tuanIn = dsTuan.filter(t => chon.tuan.includes(t.value));

        const tienDo = hienTienDo();
        const boQua = [];
        const dsDuLieu = []; // [{ so, dl, chuyenCan }]
        try {
            // Bước 1: tải các tuần cũ chưa có trong máy (mỗi lần 1 tuần, như khi chọn tuần trên hộp chọn)
            for (let i = 0; i < tuanIn.length; i++) {
                const t = tuanIn[i];
                if (tuanDaCoTrongMay(t.so) || typeof window.taiBoSungTuanCuSoDauBai !== 'function') continue;
                tienDo.dat(`Đang tải dữ liệu Tuần ${t.so}...`);
                await window.taiBoSungTuanCuSoDauBai(t.value);
            }
            if (typeof coThayDoiChuaLuu_SDB !== 'undefined' && coThayDoiChuaLuu_SDB) {
                throw new Error('Có dữ liệu vừa sửa trên màn hình chưa lưu. Vui lòng lưu rồi in lại.');
            }

            // Bước 2: lần lượt dựng bảng từng tuần, đọc dữ liệu (đồng bộ, không xen ngang tải ngầm)
            tienDo.dat(`Đang dựng ${tuanIn.length} tuần...`);
            const lopTuDongCu = [window._lopTuDongChonSDB, window._lopTuDongTheoMaSDB];
            try {
                tuanIn.forEach(t => {
                    if (!tuanDaCoTrongMay(t.so)) { boQua.push(`Tuần ${t.so} (chưa tải được dữ liệu)`); return; }
                    if (!coQuyenXuatTuanLop(t.value, lopChon)) { boQua.push(`Tuần ${t.so} (không có tiết dạy ở lớp ${lopChon})`); return; }
                    selTuan.value = t.value;
                    if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') window.capNhatDanhSachLopTheoTuanSDB(t.value);
                    const optLop = Array.from(selLop.options).find(o => o.value === lopChon && !o.disabled);
                    if (!optLop) { boQua.push(`Tuần ${t.so} (lớp ${lopChon} không có trong tuần)`); return; }
                    selLop.value = lopChon;
                    thucThiKetXuatSoDauBaiLenLuoi();
                    const dl = X.thuThapDuLieu();
                    if (!dl || soTuan(dl.tuan) !== t.so) { boQua.push(`Tuần ${t.so} (không dựng được bảng)`); return; }
                    dsDuLieu.push({ so: t.so, dl, chuyenCan: chon.dinhDang === 'excel' ? docChiTietChuyenCan(t.so) : [] });
                });
            } finally {
                // Trả lại đúng tuần/lớp đang xem
                selTuan.value = tuanCu;
                if (typeof window.capNhatDanhSachLopTheoTuanSDB === 'function') window.capNhatDanhSachLopTheoTuanSDB(tuanCu);
                selLop.value = lopChon;
                if (typeof dongBoHienThiTuSelect === 'function') { dongBoHienThiTuSelect('chonTuanSo'); dongBoHienThiTuSelect('chonLopSo'); }
                thucThiKetXuatSoDauBaiLenLuoi();
                [window._lopTuDongChonSDB, window._lopTuDongTheoMaSDB] = lopTuDongCu;
                if (typeof coThayDoiChuaLuu_SDB !== 'undefined') coThayDoiChuaLuu_SDB = false;
            }

            if (!dsDuLieu.length) throw new Error('Không có tuần nào in được.\n' + boQua.join('\n'));

            const dsSo = dsDuLieu.map(d => d.so);
            const lienTuc = dsSo.every((s, i) => i === 0 || s === dsSo[i - 1] + 1);
            const hauTo = dsSo.length === 1 ? dsSo[0] : (lienTuc ? `${dsSo[0]}-${dsSo[dsSo.length - 1]}` : dsSo.join('_'));
            const tenGoc = `SoDauBai_Lop${lopChon}_Tuan${hauTo}`;

            if (chon.dinhDang === 'in') {
                const dsCap = dsDuLieu.map(d => ({ dl: d.dl, bc: X.lapBoCuc(d.dl, 'word', chon.huong) }));
                tienDo.dong();
                if (boQua.length) alert(`Sẽ in ${dsDuLieu.length} tuần.\nCác tuần không in:\n- ` + boQua.join('\n- '));
                inTrucTiep(dsCap, chon.huong);
                return;
            }
            tienDo.dat(`Đang tạo tệp ${chon.dinhDang === 'excel' ? 'Excel' : 'Word'} (${dsDuLieu.length} tuần)...`);
            if (chon.dinhDang === 'excel') {
                await X.napExcelJS();
                const workbook = new ExcelJS.Workbook();
                dsDuLieu.forEach(d => {
                    const ws = workbook.addWorksheet(`Tuan_${d.so}`);
                    X.dungSheetSoDauBai(ws, d.dl, X.lapBoCuc(d.dl, 'excel', chon.huong));
                });
                themSheetChuyenCan(workbook, lopChon, dsDuLieu.flatMap(d => d.chuyenCan));
                const buffer = await workbook.xlsx.writeBuffer();
                X.taiTep(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), tenGoc + '.xlsx');
            } else {
                const dsCap = dsDuLieu.map(d => ({ dl: d.dl, bc: X.lapBoCuc(d.dl, 'word', chon.huong) }));
                X.taiTep(await X.taoDocxNhieuTuan(dsCap), tenGoc + '.docx');
            }
            tienDo.dong();
            if (boQua.length) alert(`Đã tải tệp gồm ${dsDuLieu.length} tuần.\nCác tuần không in:\n- ` + boQua.join('\n- '));
        } catch (loi) {
            tienDo.dong();
            console.error(loi);
            alert('Không in được nhiều tuần: ' + (loi && loi.message ? loi.message : loi));
        }
    }

    window.inSoDauBaiNhieuTuan = inSoDauBaiNhieuTuan;
})();
