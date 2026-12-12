/* ChonMonGiaoVien.js – Khung chạm chọn Môn học & Giáo viên cho từng tiết trên lưới Thời khoá biểu.
 *
 * CHỈ THAY LỚP GIAO DIỆN CHỌN. Không đổi cấu trúc dữ liệu, hàm lưu/đọc, kiểm tra trùng hay tính toán:
 * - Bấm/chạm vào ô Môn hoặc ô GV của một tiết  -> mở khung chọn thay cho danh sách thả xuống (datalist).
 * - Bấm "Xong"/"Xoá tiết" -> ghi giá trị vào ĐÚNG ô <input> cũ rồi phát lại đúng chuỗi sự kiện cũ
 *   (input -> change -> blur) nên mọi xử lý sẵn có vẫn chạy y như khi chọn từ danh sách thả xuống:
 *   xacThucGiaTriHopLe, kiểm tra trùng GV (hộp cảnh báo + gợi ý), định mức AI, đánh dấu ô đã sửa,
 *   gỡ cờ ĐẨY/THẾ khi xoá môn, thanh gợi ý môn còn thiếu…
 * - Ô bị khoá (không có quyền / tuần đã niêm phong) là ô disabled -> không mở khung.
 * - Alt+Click (gắn nhãn ĐẨY/THẾ), Ctrl/⌘+Click, và dùng phím Tab vẫn đi đường cũ.
 * - Nút "Gõ bằng bàn phím" trong khung trả về cách nhập cũ cho ô đó.
 * Gợi ý giáo viên theo môn: bảng Phân công chuyên môn (đọc, không ghi) + TKB tuần đang xem.
 */
(function () {
    'use strict';
    if (window.__chonMonGiaoVienTKB) return;
    window.__chonMonGiaoVienTKB = true;

    var ID_KHUNG = 'popupChonMonGV';
    var trangThai = null;          // { lop, thu, buoi, tiet, oMon, oGv, mon, gv, monGoc, gvGoc, xemHetGv }
    var boQuaLanSau = null;        // ô được phép đi đường cũ (Gõ bằng bàn phím)
    var mapPhanCong = null;        // { lopChuanHoa: { monChuanHoa: 'GV1, GV2' } }
    var dangTaiPhanCong = false;

    // ---------------------------------------------------------------- tiện ích
    function chuan(s) { return String(s == null ? '' : s).normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' '); }
    function boDau(s) { return chuan(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd'); }
    function hv() { return (typeof thongSoHocVu !== 'undefined' && thongSoHocVu) ? thongSoHocVu : (window.thongSoHocVu || {}); }
    function laTrong(v) { v = String(v || '').trim(); return !v || v === '--' || v === '---'; }

    function dsDuyNhat(mang) {
        var kq = [], da = new Set();
        (mang || []).forEach(function (x) {
            var t = String(x || '').trim();
            if (!t || t === '---' || t === '--' || da.has(t.toLowerCase())) return;
            da.add(t.toLowerCase()); kq.push(t);
        });
        return kq;
    }
    function dsMon() { return dsDuyNhat(hv().DANH_SACH_MON_HOC); }
    function dsGv() { return dsDuyNhat(hv().DANH_SACH_GIAO_VIEN); }
    function hoTenGv(ma) {
        var tu = hv().TU_DIEN_HO_TEN_GV || {};
        var t = tu[ma] || tu[String(ma).trim()] || '';
        t = String(t || '').trim();
        return (t && chuan(t) !== chuan(ma)) ? t : '';
    }
    // Đổi tên GV bất kỳ về đúng cách viết trong danh mục (giá trị hợp lệ của ô cũ)
    function gvTheoDanhMuc(ten) {
        var c = chuan(ten), ds = dsGv();
        for (var i = 0; i < ds.length; i++) if (chuan(ds[i]) === c) return ds[i];
        return '';
    }
    function tachGv(s) { return String(s || '').split(/[,;&]/).map(function (x) { return x.trim(); }).filter(Boolean); }

    function laOTkb(el) {
        if (!el || el.tagName !== 'INPUT' || !el.id) return false;
        if (!/^(mon|gv)_/.test(el.id) || el.id.split('_').length < 5) return false;
        return !!el.closest('#vungHienThiDuLieu');
    }

    // ---------------------------------------------------------------- dữ liệu phân công (chỉ đọc)
    function napPhanCongTuBang(bang) {
        // Bảng PHAN_CONG: dòng 0 = [Lớp, Môn 1, Môn 2…]; mỗi dòng sau = [Mã lớp, GV môn 1, GV môn 2…]
        if (!Array.isArray(bang) || bang.length < 2) return;
        var tieuDe = bang[0] || [];
        mapPhanCong = mapPhanCong || {};
        for (var i = 1; i < bang.length; i++) {
            var dong = bang[i] || [], lop = chuan(dong[0]);
            if (!lop) continue;
            mapPhanCong[lop] = mapPhanCong[lop] || {};
            for (var j = 1; j < tieuDe.length; j++) {
                var mon = chuan(tieuDe[j]), gv = String(dong[j] == null ? '' : dong[j]).trim();
                if (mon && gv) mapPhanCong[lop][mon] = gv;
            }
        }
    }
    function napPhanCongTuDoiTuong(ds) {
        if (!Array.isArray(ds)) return;
        mapPhanCong = mapPhanCong || {};
        ds.forEach(function (pc) {
            if (!pc || typeof pc !== 'object') return;
            var lop = chuan(pc.maLop || pc.lop || pc['Lớp'] || pc['Mã Lớp']);
            var mon = chuan(pc.monHoc || pc.mon || pc['Môn'] || pc['Môn Học'] || pc['Môn học']);
            var gv = String(pc.maGv || pc.gv || pc['Mã GV'] || pc['Giáo viên'] || '').trim();
            if (lop && mon && gv) { mapPhanCong[lop] = mapPhanCong[lop] || {}; mapPhanCong[lop][mon] = gv; }
        });
    }
    function taiPhanCongNgam() {
        if (mapPhanCong || dangTaiPhanCong) return;
        if (Array.isArray(hv().PHAN_CONG)) { napPhanCongTuDoiTuong(hv().PHAN_CONG); if (mapPhanCong) return; }
        if (typeof CAU_HINH_FRONTEND === 'undefined' || !CAU_HINH_FRONTEND.URL_API_MAY_CHU) return;
        dangTaiPhanCong = true;
        var url = CAU_HINH_FRONTEND.URL_API_MAY_CHU + '?thaoTac=layDuLieuKhoiTao';
        var p = (typeof fetchVoiCoCheThuLai === 'function') ? fetchVoiCoCheThuLai(url, {}, 1, 30000) : fetch(url);
        Promise.resolve(p).then(function (r) { return r.json(); }).then(function (d) {
            if (d && Array.isArray(d.phanCong)) napPhanCongTuBang(d.phanCong);
            if (!mapPhanCong) mapPhanCong = {};
            if (trangThai) veGiaoVien();
        }).catch(function () { /* không có phân công: vẫn gợi ý theo TKB */ })
          .then(function () { dangTaiPhanCong = false; });
    }

    // Giáo viên gợi ý cho (lớp, môn): phân công đúng lớp -> đang dạy môn này ở lớp này -> đang dạy môn này ở lớp khác
    function goiYGiaoVien(lop, mon) {
        var kq = [], da = new Set(), cMon = chuan(mon), cLop = chuan(lop);
        function them(ten, nguon) {
            var g = gvTheoDanhMuc(ten);
            if (!g || da.has(g.toLowerCase())) return;
            da.add(g.toLowerCase()); kq.push({ gv: g, nguon: nguon });
        }
        if (!cMon) return kq;
        if (mapPhanCong && mapPhanCong[cLop] && mapPhanCong[cLop][cMon]) tachGv(mapPhanCong[cLop][cMon]).forEach(function (g) { them(g, 'pc'); });

        var cungLop = [], lopKhac = {};
        function quet(l, m, g) {
            if (chuan(m) !== cMon || laTrong(g)) return;
            tachGv(g).forEach(function (x) {
                if (chuan(l) === cLop) cungLop.push(x);
                else lopKhac[x] = (lopKhac[x] || 0) + 1;
            });
        }
        // Lưới đang hiển thị (gồm cả chỉnh sửa chưa lưu)
        document.querySelectorAll('#vungHienThiDuLieu input[id^="mon_"]').forEach(function (oM) {
            if (trangThai && oM === trangThai.oMon) return;
            var p = oM.id.split('_'), l = p.slice(4).join('_');
            var oG = document.getElementById('gv_' + p[1] + '_' + p[2] + '_' + p[3] + '_' + l);
            quet(l, oM.value, oG ? oG.value : '');
        });
        // Các lớp không hiển thị trong dữ liệu tuần
        if (typeof duLieuTkbHienTai !== 'undefined' && Array.isArray(duLieuTkbHienTai)) {
            var lopUI = new Set();
            document.querySelectorAll('th[data-cotlop]').forEach(function (th) { lopUI.add(th.getAttribute('data-cotlop')); });
            duLieuTkbHienTai.forEach(function (t) { if (t && !lopUI.has(t.maLop)) quet(t.maLop, t.monHoc, t.maGv); });
        }
        cungLop.forEach(function (g) { them(g, 'lop'); });
        Object.keys(lopKhac).sort(function (a, b) { return lopKhac[b] - lopKhac[a]; }).forEach(function (g) { them(g, 'khac'); });
        return kq;
    }

    function monConThieu(lop) {
        var kq = {};
        try {
            if (typeof window.phanTichChiTietDinhMucTungMon !== 'function') return kq;
            var pt = (window.phanTichChiTietDinhMucTungMon(lop) || {})[lop];
            ((pt && pt.dsMonThieu) || []).forEach(function (m) { if (m && m.mon) kq[chuan(m.mon)] = m.soThieu; });
        } catch (e) { }
        return kq;
    }

    // ---------------------------------------------------------------- giao diện
    var CSS =
        '#' + ID_KHUNG + '{position:fixed;inset:0;z-index:10080;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:12px}' +
        '#' + ID_KHUNG + ' .cmgv-hop{background:#fff;width:100%;max-width:600px;max-height:90vh;max-height:90dvh;border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.3);display:flex;flex-direction:column;overflow:hidden;font-family:inherit}' +
        '#' + ID_KHUNG + ' .cmgv-dau{display:flex;align-items:center;gap:8px;padding:10px 14px;border-bottom:1px solid #e2e8f0;background:#f8fafc}' +
        '#' + ID_KHUNG + ' .cmgv-tieude{font-weight:800;color:#0f172a;font-size:15px;flex:1;min-width:0}' +
        '#' + ID_KHUNG + ' .cmgv-tieude small{display:block;font-weight:600;color:#64748b;font-size:12px}' +
        '#' + ID_KHUNG + ' .cmgv-than{overflow-y:auto;padding:10px 14px;flex:1;-webkit-overflow-scrolling:touch}' +
        '#' + ID_KHUNG + ' .cmgv-nhan{font-size:12px;font-weight:800;color:#475569;text-transform:uppercase;letter-spacing:.04em;margin:6px 0}' +
        '#' + ID_KHUNG + ' .cmgv-tim{width:100%;box-sizing:border-box;border:1px solid #cbd5e1;border-radius:10px;padding:8px 10px;font-size:16px;outline:none;margin-bottom:8px}' +
        '#' + ID_KHUNG + ' .cmgv-tim:focus{border-color:#2563eb;box-shadow:0 0 0 2px rgba(37,99,235,.2)}' +
        '#' + ID_KHUNG + ' .cmgv-luoi{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:6px}' +
        '#' + ID_KHUNG + ' .cmgv-nut{position:relative;min-height:44px;padding:6px 8px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;color:#0f172a;font-weight:700;font-size:14px;line-height:1.2;cursor:pointer;text-align:center;word-break:break-word}' +
        '#' + ID_KHUNG + ' .cmgv-nut:hover{border-color:#2563eb;background:#eff6ff}' +
        '#' + ID_KHUNG + ' .cmgv-nut.cmgv-chon{background:#2563eb;border-color:#1d4ed8;color:#fff}' +
        '#' + ID_KHUNG + ' .cmgv-nut small{display:block;font-weight:500;font-size:11px;opacity:.8}' +
        '#' + ID_KHUNG + ' .cmgv-thieu{position:absolute;top:-6px;right:-4px;background:#e11d48;color:#fff;font-size:10px;font-weight:800;border-radius:9px;padding:1px 5px}' +
        '#' + ID_KHUNG + ' .cmgv-goiy{border-color:#16a34a;background:#f0fdf4}' +
        '#' + ID_KHUNG + ' .cmgv-goiy.cmgv-chon{background:#16a34a;border-color:#15803d;color:#fff}' +
        '#' + ID_KHUNG + ' .cmgv-ghichu{font-size:12px;color:#64748b;margin:4px 0 6px}' +
        '#' + ID_KHUNG + ' .cmgv-lienket{background:none;border:none;color:#2563eb;font-weight:700;font-size:13px;cursor:pointer;padding:6px 0}' +
        '#' + ID_KHUNG + ' .cmgv-chan{display:flex;align-items:center;gap:8px;padding:10px 14px;border-top:1px solid #e2e8f0;background:#f8fafc;flex-wrap:wrap}' +
        '#' + ID_KHUNG + ' .cmgv-btn{min-height:42px;padding:8px 16px;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;border:1px solid transparent}' +
        '#' + ID_KHUNG + ' .cmgv-xoa{background:#fff;border-color:#fda4af;color:#be123c}' +
        '#' + ID_KHUNG + ' .cmgv-huy{background:#fff;border-color:#cbd5e1;color:#334155;margin-left:auto}' +
        '#' + ID_KHUNG + ' .cmgv-xong{background:#2563eb;color:#fff}' +
        '#' + ID_KHUNG + ' .cmgv-dong{background:none;border:none;font-size:22px;line-height:1;color:#64748b;cursor:pointer;padding:4px 8px}' +
        '#' + ID_KHUNG + ' .cmgv-rong{font-size:13px;color:#94a3b8;font-style:italic;padding:4px 0}' +
        '@media (max-width:640px){#' + ID_KHUNG + '{align-items:flex-end;padding:0}' +
        '#' + ID_KHUNG + ' .cmgv-hop{max-width:none;border-radius:16px 16px 0 0;max-height:88vh;max-height:88dvh;padding-bottom:env(safe-area-inset-bottom)}' +
        '#' + ID_KHUNG + ' .cmgv-luoi{grid-template-columns:repeat(3,minmax(0,1fr))}}';

    function ganCss() {
        if (document.getElementById('cssChonMonGV')) return;
        var st = document.createElement('style');
        st.id = 'cssChonMonGV';
        st.textContent = CSS;
        document.head.appendChild(st);
    }

    function taoNut(chu, phu, chon, them) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'cmgv-nut' + (chon ? ' cmgv-chon' : '') + (them ? ' ' + them : '');
        b.appendChild(document.createTextNode(chu));
        if (phu) { var s = document.createElement('small'); s.textContent = phu; b.appendChild(s); }
        return b;
    }

    function khop(tuKhoa, ten, phu) {
        if (!tuKhoa) return true;
        var k = boDau(tuKhoa);
        return boDau(ten).indexOf(k) !== -1 || (phu && boDau(phu).indexOf(k) !== -1);
    }

    function veMon() {
        var hop = document.getElementById(ID_KHUNG); if (!hop || !trangThai) return;
        var luoi = hop.querySelector('[data-vung="mon"]');
        var tk = hop.querySelector('[data-tim="mon"]').value;
        luoi.innerHTML = '';
        var dem = 0;
        dsMon().forEach(function (m) {
            if (!khop(tk, m)) return;
            dem++;
            var b = taoNut(m, '', chuan(m) === chuan(trangThai.mon));
            var thieu = trangThai.thieu[chuan(m)];
            if (thieu) {
                var t = document.createElement('span'); t.className = 'cmgv-thieu'; t.textContent = 'thiếu ' + thieu;
                t.title = 'Lớp còn thiếu ' + thieu + ' tiết môn này trong tuần'; b.appendChild(t);
            }
            b.addEventListener('click', function () { chonMon(m); });
            luoi.appendChild(b);
        });
        if (!dem) luoi.innerHTML = '<div class="cmgv-rong">Không tìm thấy môn phù hợp.</div>';
    }

    function veGiaoVien() {
        var hop = document.getElementById(ID_KHUNG); if (!hop || !trangThai) return;
        var vung = hop.querySelector('[data-vung="gv"]');
        vung.innerHTML = '';
        if (!trangThai.oGv) { vung.innerHTML = '<div class="cmgv-rong">Tiết này không có ô giáo viên.</div>'; return; }

        var goiY = goiYGiaoVien(trangThai.lop, trangThai.mon);
        var ghiChu = document.createElement('div'); ghiChu.className = 'cmgv-ghichu';
        if (!trangThai.mon) ghiChu.textContent = 'Chọn môn trước để thấy giáo viên dạy môn đó.';
        else if (goiY.length) ghiChu.textContent = 'Giáo viên dạy môn ' + trangThai.mon + (mapPhanCong ? ' (theo phân công chuyên môn và TKB):' : ' (theo TKB tuần này):');
        else ghiChu.textContent = dangTaiPhanCong ? 'Đang tải phân công chuyên môn…' : 'Chưa có giáo viên nào được phân công/xếp dạy môn ' + trangThai.mon + '. Mở danh sách tất cả giáo viên bên dưới.';
        vung.appendChild(ghiChu);

        var luoiGoiY = document.createElement('div'); luoiGoiY.className = 'cmgv-luoi';
        var daCo = new Set();
        goiY.forEach(function (x) {
            daCo.add(x.gv.toLowerCase());
            var phu = hoTenGv(x.gv) || (x.nguon === 'pc' ? 'Phân công' : (x.nguon === 'lop' ? 'Đang dạy lớp' : ''));
            var b = taoNut(x.gv, phu, chuan(x.gv) === chuan(trangThai.gv), 'cmgv-goiy');
            b.addEventListener('click', function () { chonGv(x.gv); });
            luoiGoiY.appendChild(b);
        });
        // Giáo viên đang chọn mà không nằm trong gợi ý: vẫn hiện để thấy rõ
        if (trangThai.gv && !daCo.has(trangThai.gv.toLowerCase())) {
            var bHt = taoNut(trangThai.gv, hoTenGv(trangThai.gv) || 'Đang chọn', true);
            bHt.addEventListener('click', function () { chonGv(trangThai.gv); });
            luoiGoiY.appendChild(bHt);
            daCo.add(trangThai.gv.toLowerCase());
        }
        if (luoiGoiY.children.length) vung.appendChild(luoiGoiY);

        var tatCa = dsGv();
        var nutMo = document.createElement('button');
        nutMo.type = 'button'; nutMo.className = 'cmgv-lienket';
        nutMo.textContent = trangThai.xemHetGv ? '▾ Ẩn danh sách tất cả giáo viên' : '▸ Chọn giáo viên khác (' + tatCa.length + ')';
        nutMo.addEventListener('click', function () { trangThai.xemHetGv = !trangThai.xemHetGv; veGiaoVien(); });
        vung.appendChild(nutMo);

        if (trangThai.xemHetGv) {
            var tim = document.createElement('input');
            tim.type = 'search'; tim.className = 'cmgv-tim'; tim.placeholder = 'Tìm giáo viên (gõ không dấu cũng được)…';
            tim.value = trangThai.timGv || '';
            var luoiHet = document.createElement('div'); luoiHet.className = 'cmgv-luoi';
            var veHet = function () {
                luoiHet.innerHTML = '';
                var dem = 0;
                tatCa.forEach(function (g) {
                    var ht = hoTenGv(g);
                    if (!khop(trangThai.timGv, g, ht)) return;
                    dem++;
                    var b = taoNut(g, ht, chuan(g) === chuan(trangThai.gv));
                    b.addEventListener('click', function () { chonGv(g); });
                    luoiHet.appendChild(b);
                });
                if (!dem) luoiHet.innerHTML = '<div class="cmgv-rong">Không tìm thấy giáo viên phù hợp.</div>';
            };
            tim.addEventListener('input', function () { trangThai.timGv = tim.value; veHet(); });
            vung.appendChild(tim);
            vung.appendChild(luoiHet);
            veHet();
        }
    }

    function chonMon(m) {
        if (!trangThai) return;
        var doiMon = chuan(m) !== chuan(trangThai.mon);
        trangThai.mon = m;
        // Đổi môn: tự gợi ý sẵn GV được phân công / đang dạy môn đó ở lớp này (vẫn đổi được)
        if (doiMon && trangThai.oGv) {
            var gy = goiYGiaoVien(trangThai.lop, m);
            var gvHopMon = gy.some(function (x) { return chuan(x.gv) === chuan(trangThai.gv); });
            if (gy.length && !gvHopMon) trangThai.gv = gy[0].gv;
        }
        veMon(); veGiaoVien();
    }
    function chonGv(g) { if (!trangThai) return; trangThai.gv = g; veGiaoVien(); }

    // ---------------------------------------------------------------- ghi qua đường cũ
    // Mô phỏng đúng thao tác cũ: focus (lưu giá trị cũ) -> chọn giá trị -> input -> change -> blur
    function ghiQuaDuongCu(oNhap, giaTri) {
        if (!oNhap || oNhap.disabled) return false;
        var cu = String(oNhap.value || '').trim();
        var moi = String(giaTri || '').trim();
        if (chuan(cu) === chuan(moi)) return true;
        var td = oNhap.closest('td');
        oNhap.dataset.val = cu;
        oNhap.dataset.valGoc = cu;
        oNhap.dataset.daSuaTruocDo = (td && td.getAttribute('data-thaydoi') === 'true') ? '1' : '0';
        oNhap.value = moi || '---';
        oNhap.dispatchEvent(new Event('input', { bubbles: true }));
        oNhap.dispatchEvent(new Event('change', { bubbles: true }));
        oNhap.dispatchEvent(new FocusEvent('blur'));
        if (oNhap.dataset.dangChoXacNhanTrung === '1') return 'pending';
        return chuan(oNhap.value) === chuan(moi);
    }

    function apDung(xoaTiet) {
        if (!trangThai) return;
        var t = trangThai;
        var mon = xoaTiet ? '' : t.mon, gv = xoaTiet ? '' : t.gv;
        dong();
        var kqMon = true;
        if (t.oMon && chuan(mon) !== chuan(t.monGoc)) kqMon = ghiQuaDuongCu(t.oMon, mon);
        // Môn bị trả lại (vd. huỷ ở cảnh báo định mức AI) thì không đổi GV theo môn đó
        if (kqMon === false) return;
        if (t.oGv && chuan(gv) !== chuan(t.gvGoc)) ghiQuaDuongCu(t.oGv, gv);
    }

    function dong() {
        trangThai = null;
        var hop = document.getElementById(ID_KHUNG);
        if (hop) hop.remove();
        document.removeEventListener('keydown', phimTat, true);
    }
    function phimTat(e) {
        if (!trangThai) return;
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); dong(); }
    }

    function giaTriHienTai(o) {
        if (!o) return '';
        var v = String(o.value || '').trim();
        // Ô đang mở theo cách cũ (đã tạm xoá chữ để hiện danh sách) thì giá trị thật nằm ở data-val
        if (!v && document.activeElement === o) v = String(o.dataset.val || '').trim();
        return laTrong(v) ? '' : v;
    }

    function moKhung(oNhap) {
        var p = oNhap.id.split('_');
        var thu = p[1], buoi = p[2], tiet = p[3], lop = p.slice(4).join('_');
        var oMon = document.getElementById('mon_' + thu + '_' + buoi + '_' + tiet + '_' + lop);
        var oGv = document.getElementById('gv_' + thu + '_' + buoi + '_' + tiet + '_' + lop);
        if (oMon && oMon.disabled) oMon = null;
        if (oGv && oGv.disabled) oGv = null;
        if (!oMon && !oGv) return;
        var mon = giaTriHienTai(oMon), gv = giaTriHienTai(oGv);
        if (document.activeElement === oMon || document.activeElement === oGv) document.activeElement.blur();

        ganCss();
        dong();
        trangThai = { lop: lop, thu: thu, buoi: buoi, tiet: tiet, oMon: oMon, oGv: oGv, mon: mon, gv: gv, monGoc: mon, gvGoc: gv, xemHetGv: false, timGv: '', thieu: monConThieu(lop) };

        var hop = document.createElement('div');
        hop.id = ID_KHUNG;
        hop.setAttribute('role', 'dialog');
        hop.setAttribute('aria-modal', 'true');
        hop.innerHTML =
            '<div class="cmgv-hop">' +
            '  <div class="cmgv-dau"><div class="cmgv-tieude"></div><button type="button" class="cmgv-dong" title="Đóng" aria-label="Đóng">✕</button></div>' +
            '  <div class="cmgv-than">' +
            '    <div class="cmgv-nhan">Môn học</div>' +
            '    <input type="search" class="cmgv-tim" data-tim="mon" placeholder="Tìm nhanh môn (gõ không dấu cũng được)…" autocomplete="off">' +
            '    <div class="cmgv-luoi" data-vung="mon"></div>' +
            '    <div class="cmgv-nhan" style="margin-top:14px">Giáo viên</div>' +
            '    <div data-vung="gv"></div>' +
            '    <button type="button" class="cmgv-lienket" data-go-phim style="margin-top:10px;color:#64748b">⌨ Gõ bằng bàn phím (cách nhập cũ)</button>' +
            '  </div>' +
            '  <div class="cmgv-chan">' +
            '    <button type="button" class="cmgv-btn cmgv-xoa">Xoá tiết</button>' +
            '    <button type="button" class="cmgv-btn cmgv-huy">Huỷ</button>' +
            '    <button type="button" class="cmgv-btn cmgv-xong">Xong</button>' +
            '  </div>' +
            '</div>';
        var td = hop.querySelector('.cmgv-tieude');
        td.textContent = 'Lớp ' + lop;
        var sm = document.createElement('small'); sm.textContent = thu + ' · Buổi ' + buoi + ' · Tiết ' + tiet; td.appendChild(sm);

        hop.addEventListener('click', function (e) { if (e.target === hop) dong(); });
        hop.querySelector('.cmgv-dong').addEventListener('click', dong);
        hop.querySelector('.cmgv-huy').addEventListener('click', dong);
        hop.querySelector('.cmgv-xong').addEventListener('click', function () { apDung(false); });
        hop.querySelector('.cmgv-xoa').addEventListener('click', function () { apDung(true); });
        hop.querySelector('[data-tim="mon"]').addEventListener('input', veMon);
        hop.querySelector('[data-go-phim]').addEventListener('click', function () {
            var o = oNhap; dong(); boQuaLanSau = o; o.focus();
        });
        if (!oMon) { hop.querySelector('[data-tim="mon"]').style.display = 'none'; }

        document.body.appendChild(hop);
        document.addEventListener('keydown', phimTat, true);
        if (oMon) veMon(); else hop.querySelector('[data-vung="mon"]').innerHTML = '<div class="cmgv-rong">Bạn không có quyền đổi môn ở ô này.</div>';
        veGiaoVien();
        taiPhanCongNgam();
    }

    // ---------------------------------------------------------------- bắt thao tác bấm/chạm trên lưới
    function canBoQua(e, el) {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.button && e.button !== 0)) return true;
        if (window.TAT_KHUNG_CHON_MON_GV === true) return true;
        if (el.disabled || el.readOnly) return true;
        if (boQuaLanSau === el) return true;
        return false;
    }
    document.addEventListener('mousedown', function (e) {
        var el = e.target;
        if (!laOTkb(el) || canBoQua(e, el)) return;
        e.preventDefault(); // không cho ô nhận focus -> không bật danh sách thả xuống / bàn phím ảo
    }, true);
    document.addEventListener('click', function (e) {
        var el = e.target;
        if (!laOTkb(el) || canBoQua(e, el)) return;
        e.preventDefault();
        e.stopPropagation(); // chặn onclick showPicker() của ô cũ
        moKhung(el);
    }, true);
    // Ô "Gõ bằng bàn phím" dùng xong (rời ô) thì lần sau lại mở khung chọn
    document.addEventListener('focusout', function (e) { if (boQuaLanSau && e.target === boQuaLanSau) boQuaLanSau = null; }, true);

    window.moKhungChonMonGiaoVien = function (idO) { var o = document.getElementById(idO); if (laOTkb(o) && !o.disabled) moKhung(o); };
})();
