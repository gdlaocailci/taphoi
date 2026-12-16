/* =========================================================================
 * CoChuVuaO.js – Tự co cỡ chữ tên MÔN / GIÁO VIÊN cho vừa ô lưới TKB
 * - Chỉ áp cho ô nhập input[id^="mon_"], input[id^="gv_"] trong #vungHienThiDuLieu.
 * - Tên ngắn giữ nguyên cỡ chữ gốc; tên dài co dần, không nhỏ hơn CO_TOI_THIEU.
 * - Nếu ở cỡ tối thiểu vẫn không vừa: hiện dấu … và gắn title để rê chuột xem đủ tên.
 * - Không sửa app.js, không đổi dữ liệu; chỉ gắn data-co-chu + biến --co-chu trên ô.
 * - Tắt: window.TAT_CO_CHU_VUA_O = true
 * ========================================================================= */
(function () {
    'use strict';
    if (window.TAT_CO_CHU_VUA_O) return;

    var CHON_O = '#vungHienThiDuLieu input[id^="mon_"], #vungHienThiDuLieu input[id^="gv_"]';
    var TI_LE_TOI_THIEU = 0.62;   // không co nhỏ hơn 62% cỡ gốc
    var CO_TOI_THIEU = 9;         // và không nhỏ hơn 9px để vẫn đọc được
    var DU_PHONG = 3;             // chừa 3px tránh sát mép

    // Đặt cỡ qua biến CSS + bộ chọn có id (thắng `.bang-excel input {... !important}` của điện thoại).
    // Khi đang nhập trên điện thoại vẫn trả về 16px để trình duyệt không tự phóng to.
    var css = document.createElement('style');
    css.id = 'coChuVuaOCss';
    css.textContent = '#vungHienThiDuLieu input[data-co-chu]{font-size:var(--co-chu) !important;}'
        + '#vungHienThiDuLieu input[data-co-title]{text-overflow:ellipsis;}'
        + '@media (pointer: coarse){#vungHienThiDuLieu input[data-co-chu]:focus{font-size:16px !important;}}';
    (document.head || document.documentElement).appendChild(css);

    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');

    function laOCanCo(el) {
        return el && el.tagName === 'INPUT' && el.id && (el.id.indexOf('mon_') === 0 || el.id.indexOf('gv_') === 0)
            && el.closest && el.closest('#vungHienThiDuLieu');
    }

    // Ô có thuộc tính list (datalist): Chrome/Edge chừa chỗ bên phải cho mũi tên chọn (~20px)
    // dù không hiện. Đo 1 lần độ hụt thật bằng ô thử ẩn, không đoán con số cố định.
    var hutList = null;
    function doHutList(mau) {
        if (hutList !== null) return hutList;
        hutList = 0;
        try {
            var k = document.createElement('input');
            k.type = 'text';
            k.setAttribute('list', mau.getAttribute('list'));
            k.className = mau.className;
            k.style.cssText = 'position:absolute;left:-9999px;top:0;visibility:hidden;width:200px;padding:0;border:0;font-family:' + getComputedStyle(mau).fontFamily;
            k.value = 'MMMMMMMMMM';
            document.body.appendChild(k);
            var thap = 4, cao = 40;
            for (var i = 0; i < 12; i++) { // tìm cỡ chữ lớn nhất không tràn
                var giua = (thap + cao) / 2;
                k.style.setProperty('font-size', giua + 'px', 'important');
                if (k.scrollWidth <= k.clientWidth) thap = giua; else cao = giua;
            }
            var cs = getComputedStyle(k);
            ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + thap + 'px ' + cs.fontFamily;
            hutList = Math.max(0, Math.ceil(k.clientWidth - ctx.measureText(k.value).width));
            k.remove();
        } catch (e) { hutList = 0; }
        return hutList;
    }

    function chuHienThi(el) {
        var v = String(el.value || '').trim();
        return v || String(el.placeholder || '').trim();
    }

    // Đo & co 1 nhóm ô: tách pha ĐỌC và GHI để tránh tính lại bố cục nhiều lần
    function coNhom(dsO) {
        if (!ctx || !dsO.length) return;
        // Pha 1: gỡ cỡ chữ đã đặt để đọc lại cỡ gốc theo CSS hiện hành (máy tính / điện thoại)
        dsO.forEach(function (el) { if (el.dataset.coChu) delete el.dataset.coChu; });
        // Pha 2: đọc
        var ketQua = dsO.map(function (el) {
            var rong = el.clientWidth;
            if (!rong) return null; // bảng đang ẩn: để lần sau
            var cs = getComputedStyle(el);
            var coGoc = parseFloat(cs.fontSize) || 16;
            var vungChu = rong - (parseFloat(cs.paddingLeft) || 0) - (parseFloat(cs.paddingRight) || 0) - DU_PHONG
                - (el.hasAttribute('list') ? doHutList(el) : 0);
            var chu = chuHienThi(el);
            if (!chu || chu === '--' || chu === '---' || vungChu <= 0) return { el: el, co: 0, du: true, khoa: chu + '|' + rong };
            ctx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + coGoc + 'px ' + cs.fontFamily;
            var rongChu = ctx.measureText(chu).width;
            if (rongChu <= vungChu) return { el: el, co: 0, du: true, khoa: chu + '|' + rong };
            var coMoi = coGoc * vungChu / rongChu;
            var coSan = Math.max(CO_TOI_THIEU, coGoc * TI_LE_TOI_THIEU);
            var du = coMoi >= coSan;
            return { el: el, co: Math.floor(Math.max(coMoi, coSan) * 10) / 10, du: du, chu: chu, khoa: chu + '|' + rong };
        });
        // Pha 3: ghi
        ketQua.forEach(function (kq) {
            if (!kq) return;
            var el = kq.el;
            if (kq.co) {
                el.style.setProperty('--co-chu', kq.co + 'px');
                el.dataset.coChu = '1';
            }
            if (!kq.du) {
                el.title = kq.chu;
                el.dataset.coTitle = '1';
            } else if (el.dataset.coTitle) {
                el.removeAttribute('title');
                delete el.dataset.coTitle;
            }
            el.dataset.coKhoa = kq.khoa;
        });
    }

    function coTatCa(batBuoc) {
        var ds = Array.prototype.slice.call(document.querySelectorAll(CHON_O));
        if (!batBuoc) {
            ds = ds.filter(function (el) { return el.dataset.coKhoa !== (chuHienThi(el) + '|' + el.clientWidth); });
        }
        coNhom(ds);
    }

    // Gom nhiều lần gọi trong cùng khung hình
    var dangCho = false, choBatBuoc = false;
    function henCo(batBuoc) {
        if (batBuoc) choBatBuoc = true;
        if (dangCho) return;
        dangCho = true;
        requestAnimationFrame(function () {
            var b = choBatBuoc; dangCho = false; choBatBuoc = false;
            try { coTatCa(b); } catch (e) { console.warn('CoChuVuaO:', e); }
        });
    }

    // Gõ / chọn / rời ô / bấm vào ô (khi bấm, app đưa tên vào placeholder)
    ['input', 'change', 'blur', 'focus'].forEach(function (ten) {
        document.addEventListener(ten, function (e) {
            if (laOCanCo(e.target)) setTimeout(function () { coNhom([e.target]); }, 0);
        }, true);
    });

    // Lưới được vẽ lại (đổi tuần, đổi lớp, tải dữ liệu…)
    function ganTheoDoi() {
        var tbody = document.getElementById('vungHienThiDuLieu');
        if (!tbody) return false;
        new MutationObserver(function () { henCo(false); }).observe(tbody, { childList: true, subtree: true });
        henCo(true);
        return true;
    }
    if (!ganTheoDoi()) document.addEventListener('DOMContentLoaded', ganTheoDoi);

    // Đổi kích thước / xoay màn hình: cỡ gốc có thể đổi theo CSS điện thoại
    var hen = null;
    window.addEventListener('resize', function () { clearTimeout(hen); hen = setTimeout(function () { henCo(true); }, 150); });

    // App có chỗ gán .value trực tiếp (không phát sự kiện): quét nhẹ, chỉ co ô có chữ/độ rộng đổi
    setInterval(function () { if (!document.hidden) henCo(false); }, 1200);

    window.coChuVuaOTKB = function () { henCo(true); };
})();
