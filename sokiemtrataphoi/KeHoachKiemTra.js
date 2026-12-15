/* ========================================================================== */
/* MODULE: KẾ HOẠCH KIỂM TRA (KeHoachKiemTra.js)                              */
/* - Lập lịch kiểm tra hằng tháng (Dự giờ, Khảo sát) theo từng tổ chuyên môn. */
/* - Ưu tiên: kiểm tra lại (chất lượng thấp) > chưa có > có ít > có nhiều.    */
/* - Mục tiêu: trong năm học 100% giáo viên được dự giờ và được khảo sát.     */
/* - CHỈ ĐỌC dữ liệu từ máy chủ (skt_kh_laydl). Không ghi bất kỳ thứ gì lên   */
/*   Sheet. Kế hoạch được tính lại từ dữ liệu kiểm tra mỗi lần mở tab.        */
/* Phụ thuộc có sẵn từ index.html: google.script.run, chuyentth, #so_wrapper  */
/* ========================================================================== */
(function () {
  const KH_CONTAINER_ID = "TabKeHoach";
  let khDuLieu = null;      // dữ liệu thô từ máy chủ
  let khDangTai = false;
  let khLuotTai = 0, khHenGio = null;
  let khKetQua = [];        // kết quả tính toán theo từng tổ

  /* ---------------------------- TIỆN ÍCH ---------------------------------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function bo_dau(s) {
    return String(s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase().trim();
  }
  function chuanHoaTen(s) {
    return String(s || "").normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
  }
  function parseNgay(s) {
    const m = String(s || "").trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
    if (!m) return null;
    const d = new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1]));
    return isNaN(d.getTime()) ? null : d;
  }
  function dinhDangNgay(d) {
    if (!d) return "";
    return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2) + "/" + d.getFullYear();
  }
  function tenThang(d) { return "Tháng " + (d.getMonth() + 1) + "/" + d.getFullYear(); }

  // Xếp loại thấp => cần kiểm tra lại
  function laXepLoaiThap(xl) {
    const k = bo_dau(xl);
    if (!k) return false;
    return ["tb", "trung binh", "yeu", "kem", "chua dat", "khong dat", "cd", "chua hoan thanh"].indexOf(k) >= 0;
  }
  function mucDoThap(xl) { // càng nhỏ càng tệ, dùng để sắp xếp
    const k = bo_dau(xl);
    if (["kem", "yeu", "chua dat", "khong dat", "cd"].indexOf(k) >= 0) return 0;
    return 1;
  }

  // Năm học: bắt đầu 01/09, kết thúc 31/05 (các tháng kế hoạch: 9 -> 5)
  function namHocHienTai(homNay) {
    return homNay.getMonth() >= 8 ? homNay.getFullYear() : homNay.getFullYear() - 1; // từ 01/09 là năm học mới; tháng 6-8 vẫn thuộc năm học cũ
  }
  function layNgayHomNay() {
    const d = parseNgay(khDuLieu && khDuLieu.homNay);
    return d || new Date();
  }

  /* ---------------------------- CSS --------------------------------------- */
  function napCSS() {
    if (document.getElementById("khkt-style")) return;
    const st = document.createElement("style");
    st.id = "khkt-style";
    st.textContent = `
      .khkt-layout { font-family: "Times New Roman", serif; width: 100%; box-sizing: border-box; flex: 1 1 auto; min-height: 0; overflow-y: auto; overflow-x: hidden; padding-right: 4px; }
      .khkt-header { background:#fff; padding:6px 12px; border-radius:6px; border-top:3px solid #1e3a8a; box-shadow:0 1px 3px rgba(0,0,0,.06); margin-bottom:8px; text-align:center; }
      .khkt-title { font-size:19px; font-weight:900; color:#1e3a8a; text-transform:uppercase; margin:0 0 2px; letter-spacing:.8px; }
      .khkt-sub { font-size:14px; color:#475569; }
      .khkt-bar { display:flex; flex-wrap:wrap; gap:10px; align-items:center; background:#fff; padding:6px 10px; border:1px solid #cbd5e1; border-radius:6px; margin-bottom:6px; font-size:14px; }
      .khkt-bar label { font-weight:bold; color:#1e3a8a; margin:0; }
      .khkt-bar select, .khkt-bar input[type=number] { height:32px; border:1px solid #64748b; border-radius:4px; padding:0 8px; font-family:inherit; font-size:14px; }
      .khkt-btn { height:32px; padding:0 14px; border:none; border-radius:4px; color:#fff; font-weight:bold; font-family:inherit; font-size:14px; cursor:pointer; }
      .khkt-btn-blue { background:#1e40af; } .khkt-btn-green { background:#15803d; } .khkt-btn-gray { background:#475569; } .khkt-btn-red { background:#b91c1c; }
      .khkt-btn:disabled { opacity:.6; cursor:not-allowed; }
      .khkt-msg { background:#fff; border:1px dashed #94a3b8; border-radius:6px; padding:18px; text-align:center; color:#475569; font-size:15px; }
      .khkt-msg.khkt-err { color:#b91c1c; border-color:#b91c1c; font-weight:bold; }
      .khkt-cards { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px; }
      .khkt-card { flex:0 0 auto; display:flex; align-items:baseline; gap:8px; background:#fff; border:1px solid #cbd5e1; border-left:4px solid #1e3a8a; border-radius:6px; padding:3px 12px; }
      .khkt-card b { font-size:17px; color:#1e3a8a; }
      .khkt-card span { font-size:13px; color:#475569; }
      .khkt-card.red { border-left-color:#b91c1c; } .khkt-card.red b { color:#b91c1c; }
      .khkt-card.amber { border-left-color:#d97706; } .khkt-card.amber b { color:#d97706; }
      .khkt-to { background:#fff; border:1px solid #cbd5e1; border-radius:6px; margin-bottom:8px; overflow:hidden; }
      .khkt-to-head { background:#1e3a8a; color:#fff; padding:4px 12px; font-weight:bold; font-size:14px; text-transform:uppercase; }
      .khkt-to-head small { font-weight:normal; text-transform:none; opacity:.85; font-size:13px; margin-left:8px; }
      .khkt-to-body { padding:6px 8px; }
      .khkt-warn { background:#fef3c7; border:1px solid #f59e0b; color:#92400e; border-radius:4px; padding:3px 10px; margin-bottom:6px; font-size:13px; }
      .khkt-ok { background:#dcfce7; border:1px solid #16a34a; color:#166534; border-radius:4px; padding:3px 10px; margin-bottom:6px; font-size:13px; }
      .khkt-table { width:100%; border-collapse:collapse; font-size:13px; margin-bottom:6px; }
      .khkt-table.khkt-ct { width:auto; max-width:none; } .khkt-ct th, .khkt-ct td { white-space:nowrap; }
      .khkt-table .w1 { white-space:nowrap; }
      .khkt-table.khkt-fix { table-layout:fixed; } .khkt-fix td { white-space:normal; overflow-wrap:anywhere; }
      .khkt-fix td.w1, .khkt-fix th.w1 { white-space:nowrap; overflow:visible; }
      .khkt-table th { background:#dbeafe; color:#1e3a8a; border:1px solid #94a3b8; padding:2px 6px; text-align:center; }
      .khkt-table td { border:1px solid #cbd5e1; padding:2px 6px; vertical-align:middle; line-height:1.3; }
      .khkt-table td.c { text-align:center; }
      .khkt-h { font-weight:bold; color:#1e3a8a; margin:6px 0 3px; font-size:14px; text-transform:uppercase; }
      .khkt-tag { display:inline-block; border-radius:8px; padding:0 5px; font-size:10px; font-weight:normal; line-height:15px; color:#fff; margin:0 0 0 3px; white-space:nowrap; vertical-align:middle; }
      .khkt-tag.ktl { background:#b91c1c; } .khkt-tag.chua { background:#d97706; } .khkt-tag.it { background:#2563eb; } .khkt-tag.nhieu { background:#15803d; }
      .khkt-thay { font-size:11px; color:#7c3aed; font-style:italic; }
      .khkt-nut-thay { border:1px solid #cbd5e1; background:#fff; border-radius:4px; font-size:12px; line-height:14px; padding:0 4px; margin-left:3px; cursor:pointer; color:#1e3a8a; }
      .khkt-nut-them { border:1px dashed #16a34a; background:#f0fdf4; color:#15803d; border-radius:4px; font-size:12px; line-height:14px; padding:1px 6px; cursor:pointer; font-weight:bold; }
      .khkt-loc { width:100%; box-sizing:border-box; padding:6px 8px; margin:8px 0 0; border:1px solid #cbd5e1; border-radius:4px; }
      .khkt-nut-xoa { color:#b91c1c; border-color:#fca5a5; }
      .khkt-modal { position:fixed; inset:0; background:rgba(15,23,42,.45); z-index:2000; display:flex; align-items:center; justify-content:center; }
      .khkt-modal > div { background:#fff; border-radius:8px; padding:16px 18px; width:min(440px,92vw); box-shadow:0 10px 30px rgba(0,0,0,.25); }
      .khkt-modal select { width:100%; margin:8px 0 12px; padding:6px; }
      .khkt-name { display:inline-block; margin:1px 4px 1px 0; padding:1px 5px; border:1px solid #cbd5e1; border-radius:4px; background:#f8fafc; font-size:13px; }
      .khkt-scroll { overflow-x:auto; }
      @media print { .khkt-bar, .khkt-btn { display:none !important; } }
    `;
    document.head.appendChild(st);
  }

  function damBaoKhungTab() {
    let c = document.getElementById(KH_CONTAINER_ID);
    if (!c) {
      const w = document.getElementById("so_wrapper");
      if (w) {
        c = document.createElement("div");
        c.id = KH_CONTAINER_ID;
        c.className = "tab-content";
        w.appendChild(c);
      }
    }
    return c;
  }

  /* ---------------------------- GIAO DIỆN KHUNG --------------------------- */
  function dungKhung() {
    const c = damBaoKhungTab();
    if (!c) return;
    napCSS();
    c.innerHTML = `
      <div class="khkt-layout">
        <div class="khkt-header">
          <h2 class="khkt-title">KẾ HOẠCH KIỂM TRA</h2>
          <div class="khkt-sub">Lịch kiểm tra hằng tháng (Dự giờ, Khảo sát) theo tổ chuyên môn - tự động tính từ dữ liệu đã kiểm tra.</div>
        </div>
        <div class="khkt-bar">
          <label for="khkt_namhoc">Năm học:</label>
          <select id="khkt_namhoc" onchange="khkt_lapKeHoach()"></select>
          <label for="khkt_to">Tổ:</label>
          <select id="khkt_to" onchange="khkt_lapKeHoach()"></select>
          <label for="khkt_thang">Tháng:</label>
          <select id="khkt_thang" onchange="khkt_veLai()"></select>
          <label for="khkt_quota">Số lượt/tháng mỗi loại:</label>
          <input type="number" id="khkt_quota" min="1" max="200" placeholder="15% GV" title="Để trống: khoảng 15% tổng số giáo viên của tổ (làm tròn lên)" style="width:100px;" onchange="khkt_lapKeHoach()">
          <label style="font-weight:normal;"><input type="checkbox" id="khkt_extra" onchange="khkt_lapKeHoach()"> Bổ sung lượt cho người đã có ít/nhiều</label>
          <button class="khkt-btn khkt-btn-blue" id="khkt_btn_tai" onclick="khkt_taiDuLieu(true)">🔄 Tải lại dữ liệu</button>
          <select id="khkt_xl_pham" title="Phạm vi xuất Excel / Word"><option value="all">Phạm vi: cả năm học</option><option value="t">Phạm vi: tháng đang chọn</option><option value="w0">Phạm vi: tuần 1 của tháng</option><option value="w1">Phạm vi: tuần 2 của tháng</option><option value="w2">Phạm vi: tuần 3 của tháng</option><option value="w3">Phạm vi: tuần 4 của tháng</option></select>
          <button class="khkt-btn khkt-btn-green" id="khkt_btn_xlsx" onclick="khkt_xuatExcel()" disabled>⬇ Xuất Excel</button>
          <button class="khkt-btn khkt-btn-blue" id="khkt_btn_docx" onclick="khkt_xuatWord()" disabled>📄 Xuất Word</button>
          <button class="khkt-btn khkt-btn-blue" id="khkt_btn_in" onclick="khkt_inKeHoach()" disabled>🖨 In kế hoạch tháng</button>
        </div>
        <div id="khkt_ketqua"><div class="khkt-msg">Đang tải dữ liệu...</div></div>
      </div>`;
  }

  function hienThongBao(html, loi) {
    const kq = document.getElementById("khkt_ketqua");
    if (kq) kq.innerHTML = `<div class="khkt-msg${loi ? " khkt-err" : ""}">${html}</div>`;
  }

  /* ---------------------------- TẢI DỮ LIỆU ------------------------------- */
  // Bộ nhớ đệm trình duyệt (sessionStorage): mở lại tab hiện ngay dữ liệu lần trước, đồng thời cập nhật ngầm từ máy chủ
  function khoaDemTrinhDuyet() {
    try { return "khkt_dl_" + (sessionStorage.getItem("SKT_MA_DON_VI") || "") + "_" + (sessionStorage.getItem("SKT_DINHDANH_TAIK") || ""); } catch (e) { return ""; }
  }
  function docDemTrinhDuyet() {
    try {
      const k = khoaDemTrinhDuyet(); if (!k) return null;
      const o = JSON.parse(sessionStorage.getItem(k) || "null");
      return o && o.kq && o.kq.tcon && Date.now() - o.t < 30 * 60 * 1000 ? o.kq : null;
    } catch (e) { return null; }
  }
  function ghiDemTrinhDuyet(kq) {
    try { const k = khoaDemTrinhDuyet(); if (k) sessionStorage.setItem(k, JSON.stringify({ t: Date.now(), kq: kq })); } catch (e) {}
  }

  window.khkt_taiDuLieu = function (lamMoi) {
    if (khDangTai) return;
    khDangTai = true;
    const btn = document.getElementById("khkt_btn_tai");
    if (btn) btn.disabled = true;
    const dem = lamMoi === true ? null : docDemTrinhDuyet();
    if (dem) {
      khDuLieu = dem; // hiện ngay từ đệm, bên dưới vẫn cập nhật ngầm
      try { napBoLoc(); window.khkt_lapKeHoach(); } catch (e) { console.error("[KeHoachKiemTra]", e); }
    } else {
      hienThongBao("⏳ Đang tải dữ liệu kiểm tra và lập kế hoạch...");
    }

    // Chống treo: sau 40 giây chưa có phản hồi thì báo rõ; nếu máy chủ trả lời muộn vẫn hiển thị bình thường
    const luot = ++khLuotTai;
    clearTimeout(khHenGio);
    khHenGio = setTimeout(function () {
      if (luot !== khLuotTai || !khDangTai) return;
      khDangTai = false;
      if (btn) btn.disabled = false;
      if (dem) return;
      hienThongBao("Máy chủ Google phản hồi quá chậm (hơn 40 giây). Hãy bấm \"Tải lại dữ liệu\"; nếu vẫn lỗi, kiểm tra kết nối mạng hoặc mở F12 > Console để xem lỗi.", true);
    }, 40000);

    google.script.run
      .withSuccessHandler(function (kq) {
        clearTimeout(khHenGio);
        khDangTai = false;
        if (btn) btn.disabled = false;
        try {
          if (!kq || !kq.tcon) {
            khDuLieu = null;
            hienThongBao(esc((kq && kq.tbao) || "Không tải được dữ liệu."), true);
            return;
          }
          const khacDem = !dem || JSON.stringify(dem) !== JSON.stringify(kq);
          ghiDemTrinhDuyet(kq);
          if (!khacDem) return; // dữ liệu mới giống bản đang hiển thị
          khDuLieu = kq;
          napBoLoc();
          window.khkt_lapKeHoach();
        } catch (e) {
          console.error("[KeHoachKiemTra]", e);
          hienThongBao("Lỗi xử lý dữ liệu kế hoạch: " + esc(e && e.message) + ". Hãy báo người quản trị.", true);
        }
      })
      .withFailureHandler(function (err) {
        clearTimeout(khHenGio);
        khDangTai = false;
        if (btn) btn.disabled = false;
        if (!dem) hienThongBao("Lỗi kết nối máy chủ: " + esc(err && err.message), true);
      })
      .skt_kh_laydl(lamMoi === true);
  };

  function napBoLoc() {
    const homNay = layNgayHomNay();
    const y0 = namHocHienTai(homNay);
    const selNam = document.getElementById("khkt_namhoc");
    if (selNam) {
      const cu = selNam.value;
      selNam.innerHTML = [y0 + 1, y0, y0 - 1].map(function (y) {
        return `<option value="${y}">${y} - ${y + 1}</option>`;
      }).join("");
      selNam.value = cu && selNam.querySelector(`option[value="${cu}"]`) ? cu : String(y0);
    }
    const selTo = document.getElementById("khkt_to");
    if (selTo) {
      const cu = selTo.value;
      let h = "";
      if (khDuLieu.dsTo.length > 1) h += `<option value="__all__">Tất cả các tổ</option>`;
      khDuLieu.dsTo.forEach(function (t) { h += `<option value="${esc(t.ma)}">${esc(t.ten)}</option>`; });
      selTo.innerHTML = h;
      if (cu && selTo.querySelector(`option[value="${cu.replace(/"/g, '\\"')}"]`)) selTo.value = cu;
    }
  }

  /* ---------------------------- THUẬT TOÁN LẬP KẾ HOẠCH ------------------- */
  const RANK = { KTL: 0, CHUA: 1, IT: 2, NHIEU: 3 };
  // Nhãn trạng thái theo loại: Dự giờ (DG) và Khảo sát (KS)
  const NHAN = {
    // Chỉ 4 ghi chú: Chưa dự, Dự lại (dự giờ); Chưa KS, KS lại (khảo sát). Người đã có lượt và đạt yêu cầu thì không ghi chú.
    DG: { KTL: "Dự lại", CHUA: "Chưa dự", IT: "", NHIEU: "" },
    KS: { KTL: "KS lại", CHUA: "Chưa KS", IT: "", NHIEU: "" }
  };
  const CLASS = { KTL: "ktl", CHUA: "chua", IT: "it", NHIEU: "nhieu" };

  function phanTichNguoi(nguoi, lichSu, ngayDau, ngayCuoi) {
    const lsTheoTen = {};
    lichSu.forEach(function (r) {
      const k = chuanHoaTen(r[0]);
      (lsTheoTen[k] = lsTheoTen[k] || []).push(r);
    });
    return nguoi.map(function (n) {
      const ds = lsTheoTen[chuanHoaTen(n.ten)] || [];
      const sk = { DG: [], KS: [] };
      ds.forEach(function (r) {
        const ngay = parseNgay(r[1]);
        if (!ngay || ngay < ngayDau || ngay > ngayCuoi) return;
        const nd = bo_dau(r[2]);
        const gd = r[4], ks = r[5], khac = r[6];
        if (/du\s*gio/.test(nd) || gd !== "") sk.DG.push({ ngay: ngay, xl: gd || khac || "" });
        if (/khao\s*sat/.test(nd) || ks !== "") sk.KS.push({ ngay: ngay, xl: ks || khac || "" });
      });
      const out = { ten: n.ten, to: n.to };
      ["DG", "KS"].forEach(function (loai) {
        const e = sk[loai].sort(function (a, b) { return a.ngay - b.ngay; });
        const cuoi = e.length ? e[e.length - 1] : null;
        const thap = !!(cuoi && laXepLoaiThap(cuoi.xl));
        let nhom;
        if (thap) nhom = "KTL";
        else if (e.length === 0) nhom = "CHUA";
        else if (e.length === 1) nhom = "IT";
        else nhom = "NHIEU";
        out[loai] = { so: e.length, cuoiNgay: cuoi ? cuoi.ngay : null, cuoiXL: cuoi ? cuoi.xl : "", nhom: nhom, thang: null };
      });
      return out;
    });
  }

  function soSanhUuTien(loai) {
    return function (a, b) {
      const x = a[loai], y = b[loai];
      if (RANK[x.nhom] !== RANK[y.nhom]) return RANK[x.nhom] - RANK[y.nhom];
      if (x.nhom === "KTL" && mucDoThap(x.cuoiXL) !== mucDoThap(y.cuoiXL)) return mucDoThap(x.cuoiXL) - mucDoThap(y.cuoiXL);
      if (x.so !== y.so) return x.so - y.so;
      const tx = x.cuoiNgay ? x.cuoiNgay.getTime() : 0, ty = y.cuoiNgay ? y.cuoiNgay.getTime() : 0;
      if (tx !== ty) return tx - ty; // kiểm tra lâu nhất trước
      return a.ten.localeCompare(b.ten, "vi");
    };
  }

  function layDsThang(y0, homNay) {
    const thangs = [];
    const batDau = new Date(y0, 8, 1);
    let cur = new Date(Math.max(batDau.getTime(), new Date(homNay.getFullYear(), homNay.getMonth(), 1).getTime()));
    // Từ ngày 25 trở đi: lịch bắt đầu từ tháng kế tiếp (nếu vẫn thuộc năm học đang xem)
    if (cur.getFullYear() === homNay.getFullYear() && cur.getMonth() === homNay.getMonth() && homNay.getDate() >= 25) {
      cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
    }
    const ketThuc = new Date(y0 + 1, 4, 1); // tháng 5
    while (cur <= ketThuc) { thangs.push(new Date(cur)); cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1); }
    return thangs;
  }

  // Ba tháng hè (6, 7, 8): không dự giờ/khảo sát, kiểm tra các nội dung khác (không dựa dữ liệu Sheet)
  const NOI_DUNG_HE = ["An toàn cơ sở vật chất", "Bồi dưỡng chuyên môn", "Lao động cải tạo cơ sở vật chất"];
  function layThangHe(y0) { return [5, 6, 7].map(function (m) { return new Date(y0 + 1, m, 1); }); }
  function laThangHe(chon) { return /^\d+-[567]$/.test(chon || ""); }
  function khoangThang(thang) {
    const f = function (d) { return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2); };
    const dau = thuHaiDauThang(thang), cuoi = new Date(dau.getFullYear(), dau.getMonth(), dau.getDate() + 7 * SO_TUAN - 1);
    return f(dau) + " - " + f(cuoi);
  }

  const TI_LE_MOI_THANG = 0.15; // mỗi tháng kiểm tra khoảng 15% tổng số giáo viên của tổ
  const SO_TUAN = 4;            // mỗi tháng chia 4 tuần, bắt đầu từ thứ Hai đầu tiên của tháng

  function thuHaiDauThang(thang) {
    const d = new Date(thang.getFullYear(), thang.getMonth(), 1);
    while (d.getDay() !== 1) d.setDate(d.getDate() + 1);
    return d;
  }
  function khoangTuan(thang, tuan) { // tuan: 0..3
    const dau = thuHaiDauThang(thang);
    dau.setDate(dau.getDate() + 7 * tuan);
    const cuoi = new Date(dau.getFullYear(), dau.getMonth(), dau.getDate() + 6);
    const f = function (d) { return ("0" + d.getDate()).slice(-2) + "/" + ("0" + (d.getMonth() + 1)).slice(-2); };
    return "Tuần " + (tuan + 1) + " (" + f(dau) + " - " + f(cuoi) + ")";
  }

  // Các tuần (0..3) còn hiệu lực: bỏ tuần đã kết thúc trước ngày hôm nay (chỉ ảnh hưởng tháng hiện tại)
  function tuanHopLe(thang, homNay) {
    const hn = new Date(homNay.getFullYear(), homNay.getMonth(), homNay.getDate());
    const ds = [];
    for (let w = 0; w < SO_TUAN; w++) {
      const dau = thuHaiDauThang(thang);
      const cuoi = new Date(dau.getFullYear(), dau.getMonth(), dau.getDate() + 7 * w + 6);
      if (cuoi >= hn) ds.push(w);
    }
    return ds.length ? ds : [0, 1, 2, 3];
  }

  /* ---------------------------- THAY THẾ NGƯỜI NGHỈ ------------------------ */
  // Danh sách thay thế lưu trên trình duyệt (localStorage), không ghi vào Sheet.
  // Mỗi mục: { to, loai: "DG"|"KS", thang: "yyyy-m", goc: tên người nghỉ, thay: tên người thay }
  function khoaThayThe(y0) {
    try { return "khkt_thay_" + (sessionStorage.getItem("SKT_MA_DON_VI") || "") + "_" + y0; } catch (e) { return "khkt_thay_" + y0; }
  }
  function docThayThe(y0) {
    try { const a = JSON.parse(localStorage.getItem(khoaThayThe(y0)) || "[]"); return Array.isArray(a) ? a : []; } catch (e) { return []; }
  }
  function ghiThayThe(y0, ds) {
    try { localStorage.setItem(khoaThayThe(y0), JSON.stringify(ds)); } catch (e) {}
  }
  function khoaThang(t) { return t.getFullYear() + "-" + t.getMonth(); }

  // Áp dụng thay thế: người thay nhận suất của người nghỉ; người nghỉ đổi sang suất cũ của người thay
  // (nếu người thay chưa có suất thì người nghỉ vào danh sách "chờ xếp lại" để bảo đảm 100%).
  function apDungThayThe(kq, ds, dsThay) {
    kq.choXep = { DG: [], KS: [] };
    kq.thayLoi = 0;
    dsThay.forEach(function (e) {
      if (e.kieu === "them") { // người kiểm tra tự thêm một đối tượng vào tuần
        const mt = kq.thangs.findIndex(function (t) { return khoaThang(t) === e.thang; });
        const P = ds.filter(function (q) { return chuanHoaTen(q.ten) === chuanHoaTen(e.ten); })[0];
        if (mt < 0 || !P) { kq.thayLoi++; return; }
        kq.lich[e.loai].forEach(function (a2) { const j = a2.indexOf(P); if (j >= 0) a2.splice(j, 1); });
        const jc = kq.choXep[e.loai].indexOf(P); if (jc >= 0) kq.choXep[e.loai].splice(jc, 1);
        kq.lich[e.loai][mt].push(P);
        P[e.loai].thang = kq.thangs[mt]; P[e.loai].tuan = e.tuan; P[e.loai].themTay = true;
        P[e.loai].choXep = false; P[e.loai].xepLai = false; P[e.loai].thayCho = null;
        return;
      }
      const loai = e.loai, m = kq.thangs.findIndex(function (t) { return khoaThang(t) === e.thang; });
      const tim = function (ten) { return ds.filter(function (p) { return chuanHoaTen(p.ten) === chuanHoaTen(ten); })[0]; };
      const A = tim(e.goc), B = e.thay ? tim(e.thay) : null;
      if (e.thay === "" || e.thay == null) { // chỉ xóa người nghỉ khỏi tháng, không có người thay
        const aa = m >= 0 ? kq.lich[e.loai][m] : null, ia = aa && A ? aa.indexOf(A) : -1;
        if (ia < 0) { kq.thayLoi++; return; }
        aa.splice(ia, 1);
        A[e.loai].thang = null; A[e.loai].tuan = null; A[e.loai].choXep = true;
        kq.choXep[e.loai].push(A);
        return;
      }
      if (m < 0 || !A || !B || A === B) { kq.thayLoi++; return; }
      const arr = kq.lich[loai][m], iA = arr.indexOf(A);
      if (iA < 0 || arr.indexOf(B) >= 0) { kq.thayLoi++; return; }
      const slotA = { thang: A[loai].thang, tuan: A[loai].tuan };
      let mB = -1, jB = -1;
      kq.lich[loai].forEach(function (a2, mm) { const j = a2.indexOf(B); if (j >= 0) { mB = mm; jB = j; } });
      const slotB = { thang: B[loai].thang, tuan: B[loai].tuan };
      arr[iA] = B;
      B[loai].thang = slotA.thang; B[loai].tuan = slotA.tuan; B[loai].thayCho = A.ten;
      if (mB >= 0) {
        kq.lich[loai][mB][jB] = A;
        A[loai].thang = slotB.thang; A[loai].tuan = slotB.tuan; A[loai].xepLai = true;
      } else {
        A[loai].thang = null; A[loai].tuan = null; A[loai].choXep = true;
        kq.choXep[loai].push(A);
      }
    });
  }

  function lapChoMotTo(to, nguoiCuaTo, lichSu, y0, homNay, quotaNhap, lapThem, dsThay) {
    const ngayDau = new Date(y0, 8, 1), ngayCuoi = new Date(y0 + 1, 7, 31, 23, 59, 59);
    const ds = phanTichNguoi(nguoiCuaTo, lichSu, ngayDau, ngayCuoi);
    const thangs = layDsThang(y0, homNay);
    const kq = { to: to, nguoi: ds, thangs: thangs, lich: {}, canhBao: [], quota: {} };
    ["DG", "KS"].forEach(function (loai) {
      const batBuoc = ds.filter(function (p) { return p[loai].nhom === "KTL" || p[loai].nhom === "CHUA"; });
      const them = ds.filter(function (p) { return p[loai].nhom === "IT" || p[loai].nhom === "NHIEU"; });
      const soThang = thangs.length;
      const quotaTuDong = soThang ? Math.max(1, Math.ceil(ds.length * TI_LE_MOI_THANG)) : 0;
      const toiThieu = soThang ? Math.max(1, Math.ceil(batBuoc.length / soThang)) : 0;
      const quota = quotaNhap && quotaNhap > 0 ? quotaNhap : quotaTuDong;
      kq.quota[loai] = { quota: quota, tuDong: quotaTuDong, toiThieu: toiThieu, batBuoc: batBuoc.length };
      kq.lich[loai] = thangs.map(function () { return []; });
      if (!soThang) return;
      if (quota * soThang < batBuoc.length) {
        kq.canhBao.push((loai === "DG" ? "Dự giờ" : "Khảo sát") + ": với " + quota + " lượt/tháng chỉ xếp được " + (quota * soThang) +
          "/" + batBuoc.length + " người cần kiểm tra - cần tối thiểu " + toiThieu + " lượt/tháng để bảo đảm 100% trong năm học.");
      }
      const hangDoi = batBuoc.slice().sort(soSanhUuTien(loai));
      if (lapThem) Array.prototype.push.apply(hangDoi, them.slice().sort(soSanhUuTien(loai)));
      let idx = 0;
      for (let m = 0; m < soThang && idx < hangDoi.length; m++) {
        const hopLe = tuanHopLe(thangs[m], homNay);
        for (let k = 0; k < quota && idx < hangDoi.length; k++, idx++) {
          kq.lich[loai][m].push(hangDoi[idx]);
          hangDoi[idx][loai].thang = thangs[m];
          hangDoi[idx][loai].tuan = hopLe[k % hopLe.length]; // rải đều vào các tuần còn hiệu lực, người ưu tiên cao xếp tuần đầu
        }
      }
    });
    apDungThayThe(kq, ds, (dsThay || []).filter(function (e) { return e.to === to.ma; }));
    // Người vừa dự giờ vừa khảo sát trong cùng tháng: lệch tuần để không trùng
    ds.forEach(function (p) {
      if (p.DG.thang && p.KS.thang && p.DG.thang.getTime() === p.KS.thang.getTime() && p.DG.tuan === p.KS.tuan && !p.KS.themTay) {
        const hl = tuanHopLe(p.KS.thang, homNay);
        p.KS.tuan = hl[(hl.indexOf(p.KS.tuan) + Math.ceil(hl.length / 2)) % hl.length];
      }
    });
    return kq;
  }

  window.khkt_lapKeHoach = function () {
    if (!khDuLieu) return;
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value) || namHocHienTai(layNgayHomNay());
    const toChon = (document.getElementById("khkt_to") || {}).value || "__all__";
    const quotaNhap = parseInt((document.getElementById("khkt_quota") || {}).value, 10) || 0;
    const lapThem = !!(document.getElementById("khkt_extra") || {}).checked;
    const homNay = layNgayHomNay();

    const dsToHienThi = khDuLieu.dsTo.filter(function (t) { return toChon === "__all__" || t.ma === toChon; });
    khKetQua = dsToHienThi.map(function (t) {
      const nguoiCuaTo = khDuLieu.nguoi.filter(function (n) { return n.to.toLowerCase() === t.ma.toLowerCase(); });
      return lapChoMotTo(t, nguoiCuaTo, khDuLieu.lichSu, y0, homNay, quotaNhap, lapThem, docThayThe(y0));
    });
    napOChonThang();
    veKetQua(y0);
    ["khkt_btn_xlsx", "khkt_btn_docx", "khkt_btn_in"].forEach(function (id) {
      const b = document.getElementById(id);
      if (b) b.disabled = !khKetQua.length;
    });
  };

  function napOChonThang() {
    const sel = document.getElementById("khkt_thang");
    if (!sel) return;
    const cu = sel.value;
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value) || namHocHienTai(layNgayHomNay());
    const thangs = (khKetQua.length ? khKetQua[0].thangs : []).concat(khKetQua.length ? layThangHe(y0) : []);
    sel.innerHTML = thangs.map(function (t) {
      return `<option value="${t.getFullYear()}-${t.getMonth()}">${esc(tenThang(t))}</option>`;
    }).join("");
    if (cu && sel.querySelector(`option[value="${cu}"]`)) sel.value = cu;
  }
  window.khkt_veLai = function () {
    if (!khDuLieu) return;
    veKetQua(Number((document.getElementById("khkt_namhoc") || {}).value));
  };

  /* ---------------------------- HIỂN THỊ ---------------------------------- */
  // Tên hiển thị trong ô lịch (kèm ghi chú thay thế / xếp lại)
  function ghiChuThay(p, loai) {
    const x = p[loai];
    return x.themTay ? ` <span class="khkt-thay">(thêm)</span>` : x.thayCho ? ` <span class="khkt-thay">(thay ${esc(x.thayCho)})</span>` : (x.xepLai ? ` <span class="khkt-thay">(xếp lại)</span>` : "");
  }
  // Chỉ người kiểm tra (x) và quản trị (xxx) được thay thế/xóa/đổi đối tượng; tài khoản khác chỉ xem
  function coQuyenSua() {
    const q = String(window.sktquyenht || "").trim().toLowerCase();
    return q === "x" || q === "xxx";
  }
  function nutThay(rIdx, loai, mIdx, p) {
    if (!coQuyenSua()) return "";
    const x = p[loai];
    if (x.themTay) return `<button type="button" class="khkt-nut-thay" title="Bỏ người đã thêm khỏi tuần này" onclick="khkt_moThayThe(${rIdx},'${loai}',${mIdx},${khKetQua[rIdx].lich[loai][mIdx].indexOf(p)})">↩</button>`;
    return `<button type="button" class="khkt-nut-thay" title="${x.thayCho || x.xepLai ? "Xóa thay thế" : "Người này nghỉ: chọn người thay"}" onclick="khkt_moThayThe(${rIdx},'${loai}',${mIdx},${khKetQua[rIdx].lich[loai][mIdx].indexOf(p)})">${x.thayCho || x.xepLai ? "↩" : "⇄"}</button>` +
      (x.thayCho || x.xepLai ? "" : `<button type="button" class="khkt-nut-thay khkt-nut-xoa" title="Xóa người này khỏi lịch tháng (nghỉ, chưa có người thay)" onclick="khkt_moThayThe(${rIdx},'${loai}',${mIdx},${khKetQua[rIdx].lich[loai][mIdx].indexOf(p)},true)">✕</button>`);
  }
  function tag(nhom, loai) { const t = NHAN[loai][nhom]; return t ? `<span class="khkt-tag ${CLASS[nhom]}">${t}</span>` : ""; }

  function veKetQua(y0) {
    const kq = document.getElementById("khkt_ketqua");
    if (!kq) return;
    if (!khKetQua.length) { hienThongBao("Chưa có tổ chuyên môn nào để lập kế hoạch."); return; }

    let h = "";
    khKetQua.forEach(function (r) {
      const n = r.nguoi.length;
      const chuaDG = r.nguoi.filter(function (p) { return p.DG.so === 0; }).length;
      const chuaKS = r.nguoi.filter(function (p) { return p.KS.so === 0; }).length;
      const ktl = r.nguoi.filter(function (p) { return p.DG.nhom === "KTL" || p.KS.nhom === "KTL"; }).length;

      h += `<div class="khkt-to"><div class="khkt-to-head">${esc(r.to.ten)} (${esc(r.to.ma)}) - Năm học ${y0} - ${y0 + 1}</div><div class="khkt-to-body">`;
      if (!n) {
        h = h.slice(0, h.lastIndexOf('<div class="khkt-to">')) + `<div class="khkt-to"><div class="khkt-to-head">${esc(r.to.ten)} (${esc(r.to.ma)})<small>Chưa có người nào được chọn tổ ở tab Cấp quyền truy cập</small></div></div>`;
        return;
      }
      h += `<div class="khkt-cards">
        <div class="khkt-card"><b>${n}</b><span>Người được kiểm tra</span></div>
        <div class="khkt-card amber"><b>${chuaDG}</b><span>Chưa được dự giờ</span></div>
        <div class="khkt-card amber"><b>${chuaKS}</b><span>Chưa được khảo sát</span></div>
        <div class="khkt-card red"><b>${ktl}</b><span>Cần kiểm tra lại</span></div>
      </div>`;
      if (!r.thangs.length) {
        h += `<div class="khkt-warn">Năm học này không còn tháng nào để lập lịch (dự giờ, khảo sát lập từ tháng 9 đến hết tháng 5; tháng 6-8 kiểm tra nội dung khác). Hãy chọn năm học kế tiếp ở ô Năm học.</div>`;
      }
      r.canhBao.forEach(function (c) { h += `<div class="khkt-warn">⚠ ${esc(c)}</div>`; });
      ["DG", "KS"].forEach(function (loai) {
        if (r.choXep && r.choXep[loai].length) h += `<div class="khkt-warn">⚠ ${loai === "DG" ? "Dự giờ" : "Khảo sát"}: đã loại khỏi lịch tháng, chờ xếp lại: ${r.choXep[loai].map(function (p) { return esc(p.ten) + (coQuyenSua() ? ` <button type="button" class="khkt-nut-thay" onclick="khkt_hoanTacNghi(${khKetQua.indexOf(r)},'${loai}',${r.choXep[loai].indexOf(p)})">↩ Hoàn tác</button>` : ""); }).join(" ")}</div>`;
      });
      if (r.thayLoi) h += `<div class="khkt-warn">⚠ ${r.thayLoi} mục thay thế đã lưu không còn khớp với kế hoạch hiện tại (dữ liệu hoặc số lượt đã đổi) nên không được áp dụng.</div>`;
      if (r.thangs.length && !r.canhBao.length) {
        h += `<div class="khkt-ok">✔ Với ${r.quota.DG.quota} lượt dự giờ và ${r.quota.KS.quota} lượt khảo sát mỗi tháng, đến hết tháng 5 toàn bộ ${n} người đều được dự giờ và khảo sát.</div>`;
      }

      // Lịch theo tháng
      if (r.thangs.length) {
        h += `<div class="khkt-h">Lịch kiểm tra theo tháng</div><div class="khkt-scroll"><table class="khkt-table khkt-fix"><colgroup><col style="width:112px"><col><col></colgroup><thead><tr>
          <th class="w1">Tháng</th><th>Dự giờ</th><th>Khảo sát</th></tr></thead><tbody>`;
        r.thangs.forEach(function (t, i) {
          const cel = function (loai) {
            const ds = r.lich[loai][i];
            if (!ds.length) return `<span style="color:#94a3b8;">—</span>`;
            return ds.map(function (p) { return `<span class="khkt-name">${esc(p.ten)} ${tag(p[loai].nhom, loai)}${ghiChuThay(p, loai)}</span>`; }).join("");
          };
          h += `<tr><td class="c w1"><b>${esc(tenThang(t))}</b></td><td>${cel("DG")}</td><td>${cel("KS")}</td></tr>`;
        });
        layThangHe(y0).forEach(function (t) {
          h += `<tr><td class="c w1"><b>${esc(tenThang(t))}</b></td><td colspan="2">Kiểm tra: ${NOI_DUNG_HE.map(esc).join("; ")}</td></tr>`;
        });
        h += `</tbody></table></div>`;
      }

      // Chi tiết tháng đang chọn: chia 4 tuần từ thứ Hai đầu tiên của tháng
      const chon = (document.getElementById("khkt_thang") || {}).value;
      const mIdx = r.thangs.findIndex(function (t) { return t.getFullYear() + "-" + t.getMonth() === chon; });
      if (laThangHe(chon)) {
        const tHe = layThangHe(y0).filter(function (t) { return t.getFullYear() + "-" + t.getMonth() === chon; })[0];
        h += `<div class="khkt-h">Chi tiết ${esc(tenThang(tHe))} - kiểm tra trong tháng hè (${khoangThang(tHe)})</div><div class="khkt-scroll"><table class="khkt-table khkt-fix"><colgroup><col style="width:60px"><col><col style="width:170px"></colgroup><thead><tr>
          <th class="w1">STT</th><th>Nội dung kiểm tra</th><th>Thời gian</th></tr></thead><tbody>`;
        NOI_DUNG_HE.forEach(function (nd, i) { h += `<tr><td class="c">${i + 1}</td><td>${esc(nd)}</td><td class="c">${khoangThang(tHe)}</td></tr>`; });
        h += `</tbody></table></div>`;
      } else if (mIdx >= 0) {
        const tChon = r.thangs[mIdx];
        h += `<div class="khkt-h">Chi tiết ${esc(tenThang(tChon))} - chia ${SO_TUAN} tuần từ thứ Hai đầu tiên của tháng</div><div class="khkt-scroll"><table class="khkt-table khkt-fix"><colgroup><col style="width:170px"><col><col></colgroup><thead><tr>
          <th class="w1">Tuần</th><th>Dự giờ</th><th>Khảo sát</th></tr></thead><tbody>`;
        for (let w = 0; w < SO_TUAN; w++) {
          const cel = function (loai) {
            const ds = r.lich[loai][mIdx].filter(function (p) { return p[loai].tuan === w; });
            const nutThem = coQuyenSua() ? `<button type="button" class="khkt-nut-them" onclick="khkt_moThem(${khKetQua.indexOf(r)},'${loai}',${mIdx},${w})">+ Thêm</button>` : "";
            if (!ds.length) return `<span style="color:#94a3b8;">—</span> ${nutThem}`;
            return ds.map(function (p) { return `<span class="khkt-name">${esc(p.ten)} ${tag(p[loai].nhom, loai)}${ghiChuThay(p, loai)}${nutThay(khKetQua.indexOf(r), loai, mIdx, p)}</span>`; }).join("") + nutThem;
          };
          h += `<tr><td class="c w1"><b>${esc(khoangTuan(tChon, w))}</b></td><td>${cel("DG")}</td><td>${cel("KS")}</td></tr>`;
        }
        h += `</tbody></table></div>`;
      }

      // Bảng chi tiết từng người
      const sapXep = r.nguoi.slice().sort(function (a, b) {
        const ra = Math.min(RANK[a.DG.nhom], RANK[a.KS.nhom]), rb = Math.min(RANK[b.DG.nhom], RANK[b.KS.nhom]);
        return ra !== rb ? ra - rb : a.ten.localeCompare(b.ten, "vi");
      });
      h += `<div class="khkt-h">Chi tiết từng người (đã kiểm tra trong năm học)</div><div class="khkt-scroll"><table class="khkt-table khkt-ct"><thead><tr>
        <th rowspan="2">STT</th><th rowspan="2">Họ và tên</th>
        <th colspan="4">Dự giờ</th><th colspan="4">Khảo sát</th></tr><tr>
        <th>Lần</th><th>XL gần nhất</th><th>Ghi chú</th><th>Dự kiến</th>
        <th>Lần</th><th>XL gần nhất</th><th>Ghi chú</th><th>Dự kiến</th></tr></thead><tbody>`;
      sapXep.forEach(function (p, i) {
        const o = function (loai) {
          const x = p[loai];
          const xl = x.cuoiNgay ? esc(x.cuoiXL || "") + ` <small style="color:#64748b;">${dinhDangNgay(x.cuoiNgay)}</small>` : "";
          const dk = x.thang ? "T" + (x.thang.getMonth() + 1) + "/" + x.thang.getFullYear() + " - Tuần " + (x.tuan + 1) + (x.themTay ? " (thêm)" : x.thayCho ? " (thay " + esc(x.thayCho) + ")" : x.xepLai ? " (xếp lại)" : "") : (x.choXep ? "Chờ xếp lại" : "—");
          return `<td class="c">${x.so}</td><td class="c">${xl}</td><td class="c">${tag(x.nhom, loai) || "—"}</td><td class="c">${dk}</td>`;
        };
        h += `<tr><td class="c">${i + 1}</td><td><b>${esc(p.ten)}</b></td>${o("DG")}${o("KS")}</tr>`;
      });
      h += `</tbody></table></div></div></div>`;
    });
    kq.innerHTML = h;
  }

  /* ---------------------------- HỘP CHỌN NGƯỜI THAY ----------------------- */
  // Ô gõ chữ lọc (bỏ dấu, không phân biệt hoa thường) + danh sách chọn
  function nhanUngVien(q, loai) {
    return `${esc(q.ten)} - ${q[loai].so} lần${NHAN[loai][q[loai].nhom] ? " - " + NHAN[loai][q[loai].nhom] : ""}${q[loai].thang ? " - đang xếp " + esc(tenThang(q[loai].thang)) + (q[loai].tuan != null ? " T" + (q[loai].tuan + 1) : "") : ""}`;
  }
  function hopChon(ung, loai) {
    window._khktUngVien = ung; window._khktLoai = loai;
    return `<input type="text" id="khkt_loc" class="khkt-loc" placeholder="Gõ tên để lọc tìm..." oninput="khkt_locChon()" autocomplete="off">
      <select id="khkt_chon_thay" size="1">${ung.map(function (q, i) { return `<option value="${i}">${nhanUngVien(q, loai)}</option>`; }).join("")}</select>`;
  }
  window.khkt_locChon = function () {
    const k = bo_dau((document.getElementById("khkt_loc") || {}).value);
    const sel = document.getElementById("khkt_chon_thay"); if (!sel) return;
    const ung = window._khktUngVien || [], loai = window._khktLoai;
    sel.innerHTML = ung.map(function (q, i) { return bo_dau(q.ten).indexOf(k) >= 0 ? `<option value="${i}">${nhanUngVien(q, loai)}</option>` : ""; }).join("") || `<option value="-1">(không có kết quả)</option>`;
    sel.size = 1;
  };
  window.khkt_moThem = function (rIdx, loai, mIdx, w) {
    if (!coQuyenSua()) return;
    const r = khKetQua[rIdx]; if (!r) return;
    const t = r.thangs[mIdx], tenLoai = loai === "DG" ? "dự giờ" : "khảo sát";
    const trongTuan = r.lich[loai][mIdx].filter(function (q) { return q[loai].tuan === w; });
    const ung = r.nguoi.filter(function (q) { return trongTuan.indexOf(q) < 0; }).sort(soSanhUuTien(loai));
    const dongCu = document.getElementById("khkt_modal"); if (dongCu) dongCu.remove();
    const md = document.createElement("div");
    md.id = "khkt_modal"; md.className = "khkt-modal";
    md.innerHTML = `<div>Thêm đối tượng ${tenLoai} vào <b>${esc(khoangTuan(t, w))}</b> - ${esc(tenThang(t))}. Gõ tên để lọc, chọn người (cùng tổ):
      ${hopChon(ung, loai)}
      <div style="font-size:12px;color:#64748b;margin-top:6px;">Nếu người này đang được xếp ở tuần/tháng khác thì sẽ chuyển về tuần này. Chỉ lưu trên trình duyệt này, không ghi vào Sheet.</div>
      <div style="margin-top:12px;text-align:right;"><button class="khkt-btn khkt-btn-green" ${ung.length ? "" : "disabled"} onclick="khkt_xacNhanThem(${rIdx},'${loai}',${mIdx},${w})">Thêm vào tuần</button>
      <button class="khkt-btn khkt-btn-gray" onclick="khkt_dongThay()">Hủy</button></div></div>`;
    document.body.appendChild(md);
    const o = document.getElementById("khkt_loc"); if (o) o.focus();
  };
  window.khkt_xacNhanThem = function (rIdx, loai, mIdx, w) {
    if (!coQuyenSua()) return;
    const r = khKetQua[rIdx]; if (!r) return;
    const i = Number((document.getElementById("khkt_chon_thay") || {}).value);
    const q = (window._khktUngVien || [])[i]; if (!q) return;
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value);
    const tk = khoaThang(r.thangs[mIdx]), ten = chuanHoaTen(q.ten);
    let ds = docThayThe(y0).filter(function (e) {
      if (e.to !== r.to.ma || e.loai !== loai) return true;
      if (e.kieu === "them") return chuanHoaTen(e.ten) !== ten;
      return !(e.thay === "" && chuanHoaTen(e.goc) === ten); // bỏ mục "đã loại" của chính người này
    });
    ds.push({ kieu: "them", to: r.to.ma, loai: loai, thang: tk, tuan: w, ten: q.ten });
    ghiThayThe(y0, ds);
    window.khkt_dongThay();
    window.khkt_lapKeHoach();
  };
  window.khkt_moThayThe = function (rIdx, loai, mIdx, pIdx, cheDoXoa) {
    if (!coQuyenSua()) return;
    const r = khKetQua[rIdx]; if (!r) return;
    const p = r.lich[loai][mIdx][pIdx]; if (!p) return;
    const t = r.thangs[mIdx], tenLoai = loai === "DG" ? "dự giờ" : "khảo sát";
    const dongCu = document.getElementById("khkt_modal"); if (dongCu) dongCu.remove();
    const md = document.createElement("div");
    md.id = "khkt_modal"; md.className = "khkt-modal";
    let noi = "";
    if (p[loai].themTay) {
      noi = `<b>${esc(p.ten)}</b> được thêm thủ công vào ${tenLoai} ${esc(tenThang(t))}. Bỏ khỏi tuần này?<div style="margin-top:12px;text-align:right;">
        <button class="khkt-btn khkt-btn-red" onclick="khkt_xacNhanThay(${rIdx},'${loai}',${mIdx},${pIdx},-4)">Bỏ khỏi tuần</button>
        <button class="khkt-btn khkt-btn-gray" onclick="khkt_dongThay()">Hủy</button></div>`;
    } else if (p[loai].thayCho) {
      noi = `<b>${esc(p.ten)}</b> đang thay cho <b>${esc(p[loai].thayCho)}</b> (${tenLoai} ${esc(tenThang(t))}).<div style="margin-top:12px;text-align:right;">
        <button class="khkt-btn khkt-btn-red" onclick="khkt_xacNhanThay(${rIdx},'${loai}',${mIdx},${pIdx},-1)">Xóa thay thế</button>
        <button class="khkt-btn khkt-btn-gray" onclick="khkt_dongThay()">Hủy</button></div>`;
    } else if (p[loai].xepLai) {
      noi = `<b>${esc(p.ten)}</b> đã được xếp lại do nghỉ (${tenLoai}).<div style="margin-top:12px;text-align:right;">
        <button class="khkt-btn khkt-btn-red" onclick="khkt_xacNhanThay(${rIdx},'${loai}',${mIdx},${pIdx},-2)">Xóa thay thế</button>
        <button class="khkt-btn khkt-btn-gray" onclick="khkt_dongThay()">Hủy</button></div>`;
    } else if (cheDoXoa) {
      noi = `Xác nhận loại <b>${esc(p.ten)}</b> khỏi lịch ${tenLoai} ${esc(tenThang(t))}? Người này không còn trong tháng này và được ghi vào mục "chờ xếp lại" phía trên bảng (có nút hoàn tác để đưa lại).<div style="margin-top:12px;text-align:right;">
        <button class="khkt-btn khkt-btn-red" onclick="khkt_xacNhanThay(${rIdx},'${loai}',${mIdx},${pIdx},-3)">Xóa khỏi tháng</button>
        <button class="khkt-btn khkt-btn-gray" onclick="khkt_dongThay()">Hủy</button></div>`;
    } else {
      const ung = r.nguoi.filter(function (q) { return q !== p && r.lich[loai][mIdx].indexOf(q) < 0; }).sort(soSanhUuTien(loai));
      noi = `<b>${esc(p.ten)}</b> nghỉ, không ${tenLoai} được trong ${esc(tenThang(t))}. Gõ tên để lọc, chọn người thay (cùng tổ, xếp theo thứ tự ưu tiên):
        ${hopChon(ung, loai)}
        <div style="font-size:12px;color:#64748b;">Người nghỉ sẽ được xếp sang suất của người thay (hoặc vào danh sách "chờ xếp lại" nếu người thay chưa có suất) để vẫn bảo đảm 100%. Chỉ lưu trên trình duyệt này, không ghi vào Sheet.</div>
        <div style="margin-top:12px;text-align:right;"><button class="khkt-btn khkt-btn-blue" ${ung.length ? "" : "disabled"} onclick="khkt_xacNhanThay(${rIdx},'${loai}',${mIdx},${pIdx},Number(document.getElementById('khkt_chon_thay').value))">Thay thế</button>
        <button class="khkt-btn khkt-btn-red" onclick="khkt_moThayThe(${rIdx},'${loai}',${mIdx},${pIdx},true)" title="Loại người này khỏi lịch tháng, không cần chọn người thay">Xóa khỏi tháng</button>
        <button class="khkt-btn khkt-btn-gray" onclick="khkt_dongThay()">Hủy</button></div>
        <div style="font-size:12px;color:#64748b;margin-top:6px;text-align:right;">"Xóa khỏi tháng": loại người nghỉ khỏi lịch tháng này mà không cần chọn người thay; người đó vào mục "chờ xếp lại" để không bị bỏ sót khi tính 100%. "Xóa thay thế" chỉ dùng cho người đã được thay.</div>`;
    }
    md.innerHTML = `<div>${noi}</div>`;
    document.body.appendChild(md);
  };
  window.khkt_hoanTacNghi = function (rIdx, loai, i) {
    if (!coQuyenSua()) return;
    const r = khKetQua[rIdx]; if (!r || !r.choXep[loai][i]) return;
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value);
    const ten = chuanHoaTen(r.choXep[loai][i].ten);
    ghiThayThe(y0, docThayThe(y0).filter(function (e) { return !(e.to === r.to.ma && e.loai === loai && chuanHoaTen(e.goc) === ten); }));
    window.khkt_lapKeHoach();
  };
  window.khkt_dongThay = function () { const m = document.getElementById("khkt_modal"); if (m) m.remove(); };
  window.khkt_xacNhanThay = function (rIdx, loai, mIdx, pIdx, iThay) {
    if (!coQuyenSua()) return;
    const r = khKetQua[rIdx]; if (!r) return;
    const p = r.lich[loai][mIdx][pIdx]; if (!p) return;
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value);
    const tk = khoaThang(r.thangs[mIdx]);
    let ds = docThayThe(y0);
    if (iThay >= 0) {
      const q = (window._khktUngVien || [])[iThay]; if (!q) return;
      ds = ds.filter(function (e) { return !(e.to === r.to.ma && e.loai === loai && e.thang === tk && chuanHoaTen(e.goc) === chuanHoaTen(p.ten)); });
      ds.push({ to: r.to.ma, loai: loai, thang: tk, goc: p.ten, thay: q.ten });
    } else if (iThay === -4) { // bỏ người đã thêm thủ công
      ds = ds.filter(function (e) { return !(e.kieu === "them" && e.to === r.to.ma && e.loai === loai && chuanHoaTen(e.ten) === chuanHoaTen(p.ten)); });
    } else if (iThay === -3) { // xóa người nghỉ khỏi tháng, không có người thay
      ds = ds.filter(function (e) { return !(e.to === r.to.ma && e.loai === loai && e.thang === tk && chuanHoaTen(e.goc) === chuanHoaTen(p.ten)); });
      ds.push({ to: r.to.ma, loai: loai, thang: tk, goc: p.ten, thay: "" });
    } else if (iThay === -2) { // người nghỉ đã được xếp lại: xóa thay thế của chính người này
      ds = ds.filter(function (e) { return !(e.to === r.to.ma && e.loai === loai && chuanHoaTen(e.goc) === chuanHoaTen(p.ten)); });
    } else {
      ds = ds.filter(function (e) { return !(e.to === r.to.ma && e.loai === loai && e.thang === tk && chuanHoaTen(e.thay) === chuanHoaTen(p.ten)); });
    }
    ghiThayThe(y0, ds);
    window.khkt_dongThay();
    window.khkt_lapKeHoach();
  };

  /* ---------------------------- XUẤT EXCEL (.xlsx) ------------------------ */
  const EXCELJS_URL = "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js";
  function napExcelJS() {
    return new Promise(function (resolve, reject) {
      if (window.ExcelJS) return resolve(window.ExcelJS);
      const sc = document.createElement("script");
      sc.src = EXCELJS_URL;
      sc.onload = function () { window.ExcelJS ? resolve(window.ExcelJS) : reject(new Error("Không nạp được thư viện Excel.")); };
      sc.onerror = function () { reject(new Error("Không tải được thư viện xuất Excel (kiểm tra kết nối mạng).")); };
      document.head.appendChild(sc);
    });
  }

  function tieuDeBang(ws, hang, soCot) {
    const r = ws.getRow(hang);
    r.height = 30;
    for (let c = 1; c <= soCot; c++) {
      const o = r.getCell(c);
      o.font = { name: "Times New Roman", size: 12, bold: true, color: { argb: "FF1E3A8A" } };
      o.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDBEAFE" } };
      o.alignment = { vertical: "middle", horizontal: "center", wrapText: true };
      o.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
    }
  }
  function vienOChiTiet(ws, tuHang, soCot, canGiua) {
    for (let h = tuHang; h <= ws.rowCount; h++) {
      for (let c = 1; c <= soCot; c++) {
        const o = ws.getRow(h).getCell(c);
        o.font = { name: "Times New Roman", size: 12 };
        o.alignment = { vertical: "middle", horizontal: canGiua.indexOf(c) >= 0 ? "center" : "left", wrapText: true };
        o.border = { top: { style: "thin" }, left: { style: "thin" }, bottom: { style: "thin" }, right: { style: "thin" } };
      }
    }
  }

  window.khkt_xuatExcel = function () {
    if (!khKetQua.length) return;
    const btn = document.getElementById("khkt_btn_xlsx");
    if (btn) { btn.disabled = true; btn.innerText = "⏳ Đang tạo file..."; }
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value);
    const khoiPhuc = function () { if (btn) { btn.disabled = false; btn.innerText = "⬇ Xuất Excel"; } };

    napExcelJS().then(function (ExcelJS) {
      const wb = new ExcelJS.Workbook();
      wb.creator = typeof SKT_TEN_PM !== "undefined" ? SKT_TEN_PM : "Sổ kiểm tra nội bộ";

      // Phạm vi xuất: cả năm, tháng đang chọn, hoặc một tuần của tháng đang chọn
      const phamVi = (document.getElementById("khkt_xl_pham") || {}).value || "all";
      const chonT = (document.getElementById("khkt_thang") || {}).value;
      const tuanLoc = /^w\d$/.test(phamVi) ? Number(phamVi.slice(1)) : -1;
      const theoThang = phamVi !== "all";
      const heChon = theoThang && laThangHe(chonT);
      const trongPham = function (thang, tuan) { // thang: Date, tuan: 0..3
        if (!theoThang) return true;
        if (!thang || khoaThang(thang) !== chonT) return false;
        return tuanLoc < 0 || tuan === tuanLoc;
      };
      const hauTo = theoThang ? " - " + (document.getElementById("khkt_thang") && document.getElementById("khkt_thang").selectedOptions[0] ? document.getElementById("khkt_thang").selectedOptions[0].text : "") + (tuanLoc >= 0 ? " - Tuần " + (tuanLoc + 1) : "") : "";
      const tenTep = theoThang ? "_" + chonT + (tuanLoc >= 0 ? "_tuan" + (tuanLoc + 1) : "") : "";
      window._khktTenTep = tenTep;

      // Trang 1: Kế hoạch theo tháng / tuần (mỗi người một dòng)
      const ws1 = wb.addWorksheet("Kế hoạch theo tháng", { views: [{ state: "frozen", ySplit: 3 }] });
      ws1.mergeCells("A1:H1");
      ws1.getCell("A1").value = "KẾ HOẠCH KIỂM TRA NĂM HỌC " + y0 + " - " + (y0 + 1) + hauTo;
      ws1.getCell("A1").font = { name: "Times New Roman", size: 14, bold: true };
      ws1.getCell("A1").alignment = { horizontal: "center" };
      ws1.getRow(3).values = ["Tổ", "Tháng", "Tuần", "Thời gian", "Loại kiểm tra", "STT", "Họ và tên", "Mức ưu tiên"];
      tieuDeBang(ws1, 3, 8);
      khKetQua.forEach(function (r) {
        r.thangs.forEach(function (t, i) {
          [["DG", "Dự giờ"], ["KS", "Khảo sát"]].forEach(function (lk) {
            const loai = lk[0];
            for (let w = 0; w < SO_TUAN; w++) {
              if (!trongPham(t, w)) continue;
              const ds = r.lich[loai][i].filter(function (p) { return p[loai].tuan === w; });
              ds.forEach(function (p, k) {
                ws1.addRow([r.to.ten, tenThang(t), "Tuần " + (w + 1), khoangTuan(t, w).replace(/^Tuần \d+ \(|\)$/g, ""), lk[1], k + 1, p.ten + (p[loai].themTay ? " (thêm)" : p[loai].thayCho ? " (thay " + p[loai].thayCho + ")" : ""), NHAN[loai][p[loai].nhom]]);
              });
            }
          });
        });
      });
      vienOChiTiet(ws1, 4, 8, [2, 3, 4, 5, 6, 8]);
      [24, 14, 10, 20, 16, 8, 32, 18].forEach(function (w, i) { ws1.getColumn(i + 1).width = w; });
      ws1.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: 8 } };

      // Trang 2: Chi tiết từng người
      const ws2 = wb.addWorksheet("Chi tiết từng người", { views: [{ state: "frozen", ySplit: 3, xSplit: 2 }] });
      ws2.mergeCells("A1:L1");
      ws2.getCell("A1").value = "TÌNH HÌNH KIỂM TRA TRONG NĂM HỌC " + y0 + " - " + (y0 + 1) + " VÀ DỰ KIẾN" + hauTo;
      ws2.getCell("A1").font = { name: "Times New Roman", size: 14, bold: true };
      ws2.getCell("A1").alignment = { horizontal: "center" };
      ws2.getRow(3).values = ["Tổ", "Họ và tên", "Dự giờ: số lần", "Dự giờ: xếp loại gần nhất", "Dự giờ: ngày", "Dự giờ: mức ưu tiên", "Dự giờ: dự kiến",
        "Khảo sát: số lần", "Khảo sát: xếp loại gần nhất", "Khảo sát: ngày", "Khảo sát: mức ưu tiên", "Khảo sát: dự kiến"];
      tieuDeBang(ws2, 3, 12);
      khKetQua.forEach(function (r) {
        r.nguoi.forEach(function (p) {
          if (theoThang && !trongPham(p.DG.thang, p.DG.tuan) && !trongPham(p.KS.thang, p.KS.tuan)) return;
          ws2.addRow([r.to.ten, p.ten,
            p.DG.so, p.DG.cuoiXL, p.DG.cuoiNgay ? dinhDangNgay(p.DG.cuoiNgay) : "", NHAN.DG[p.DG.nhom], p.DG.thang ? tenThang(p.DG.thang) + " - Tuần " + (p.DG.tuan + 1) : (p.DG.choXep ? "Chờ xếp lại" : ""),
            p.KS.so, p.KS.cuoiXL, p.KS.cuoiNgay ? dinhDangNgay(p.KS.cuoiNgay) : "", NHAN.KS[p.KS.nhom], p.KS.thang ? tenThang(p.KS.thang) + " - Tuần " + (p.KS.tuan + 1) : (p.KS.choXep ? "Chờ xếp lại" : "")]);
        });
      });
      vienOChiTiet(ws2, 4, 12, [3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      [22, 30, 10, 14, 13, 16, 22, 10, 14, 13, 16, 22].forEach(function (w, i) { ws2.getColumn(i + 1).width = w; });
      ws2.autoFilter = { from: { row: 3, column: 1 }, to: { row: 3, column: 12 } };

      // Trang 3: Kiểm tra tháng hè (6, 7, 8)
      const ws3 = wb.addWorksheet("Kiểm tra tháng hè");
      ws3.mergeCells("A1:E1");
      ws3.getCell("A1").value = "KẾ HOẠCH KIỂM TRA THÁNG HÈ NĂM HỌC " + y0 + " - " + (y0 + 1);
      ws3.getCell("A1").font = { name: "Times New Roman", size: 14, bold: true };
      ws3.getCell("A1").alignment = { horizontal: "center" };
      ws3.getRow(3).values = ["Tháng", "Thời gian", "STT", "Nội dung kiểm tra", "Người kiểm tra"];
      tieuDeBang(ws3, 3, 5);
      layThangHe(y0).forEach(function (t) {
        if (theoThang && khoaThang(t) !== chonT) return;
        NOI_DUNG_HE.forEach(function (nd, i) { ws3.addRow([tenThang(t), khoangThang(t), i + 1, nd, ""]); });
      });
      vienOChiTiet(ws3, 4, 5, [1, 2, 3]);
      [14, 20, 8, 40, 24].forEach(function (w, i) { ws3.getColumn(i + 1).width = w; });

      // Phạm vi một tháng: bỏ trang không liên quan (tháng thường không có trang hè; tháng hè không có dự giờ/khảo sát)
      if (theoThang && !heChon) wb.removeWorksheet(ws3.id);
      if (heChon) { wb.removeWorksheet(ws1.id); wb.removeWorksheet(ws2.id); }

      return wb.xlsx.writeBuffer();
    }).then(function (buf) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
      a.download = "ke_hoach_kiem_tra_" + y0 + "-" + (y0 + 1) + (window._khktTenTep || "") + ".xlsx";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      khoiPhuc();
    }).catch(function (err) {
      khoiPhuc();
      alert("Không xuất được file Excel: " + (err && err.message));
    });
  };

  /* ---------------------------- THỂ THỨC VĂN BẢN (NĐ 30/2020/NĐ-CP) -------- */
  // Cơ quan chủ quản, địa danh, ký hiệu lấy từ cấu hình đơn vị (ketnoi.js) nếu đã khai báo; chưa có thì để trống chỗ điền.
  function cauHinhDonVi() {
    try {
      const ma = sessionStorage.getItem("SKT_MA_DON_VI") || "TRUONG_1";
      return (typeof MA_TRAN_UI_CLIENT !== "undefined" && MA_TRAN_UI_CLIENT[ma]) || {};
    } catch (e) { return {}; }
  }
  const CHAM = "............";
  function dauVanBan(tenTruong) {
    const ch = cauHinhDonVi();
    const cqcq = String(ch.TEN_CO_QUAN_CHU_QUAN || "").trim().toUpperCase();
    const diaDanh = String(ch.DIA_DANH || "").trim();
    const kyHieu = String(ch.KY_HIEU_KH || "").trim();
    return `<table class="tieude"><tr>
        <td class="trai">${cqcq ? `<div class="cq">${esc(cqcq)}</div>` : ""}<div class="tt">${esc(String(tenTruong || "").toUpperCase())}</div><div class="gachngan"></div>
          <div class="so">Số: ${CHAM}/${esc(kyHieu || "KH-" + CHAM.slice(0, 4))}</div></td>
        <td class="phai"><div class="qh">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
          <div class="tn"><span class="gachduoi">Độc lập - Tự do - Hạnh phúc</span></div>
          <div class="ngay"><i>${esc(diaDanh || CHAM)}, ngày ${CHAM.slice(0, 5)} tháng ${CHAM.slice(0, 5)} năm 20${CHAM.slice(0, 5)}</i></div></td>
      </tr></table>`;
  }
  function chanVanBan() {
    return `<table class="ky"><tr>
        <td class="noinhan"><b><i>Nơi nhận:</i></b><br>- Các tổ chuyên môn, giáo viên;<br>- Lưu: VT, hồ sơ kiểm tra.</td>
        <td class="chucvu"><b>HIỆU TRƯỞNG</b><br><i>(Ký, ghi rõ họ tên, đóng dấu)</i></td>
      </tr><tr><td class="lap" colspan="2"><b>NGƯỜI LẬP KẾ HOẠCH</b><br><i>(Ký, ghi rõ họ tên)</i></td></tr></table>`;
  }

  /* ---------------------------- IN KẾ HOẠCH THÁNG (A4) -------------------- */
  // Chỉ in nội dung kế hoạch của tháng và tổ đang chọn, không in giao diện phần mềm.
  window.khkt_inKeHoach = function () {
    if (!khKetQua.length) return;
    const chon = (document.getElementById("khkt_thang") || {}).value;
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value);
    const tenTruong = typeof SKT_TEN_TRUONG_UP !== "undefined" ? String(SKT_TEN_TRUONG_UP).trim() : "";
    const trang = [];
    let tChonDauTien = null;

    if (laThangHe(chon)) {
      const tHe = layThangHe(y0).filter(function (t) { return t.getFullYear() + "-" + t.getMonth() === chon; })[0];
      tChonDauTien = tHe;
      const hangHe = NOI_DUNG_HE.map(function (nd, i) {
        return `<tr><td class="c">${i + 1}</td><td>${esc(nd)}</td><td class="c">${khoangThang(tHe)}</td><td></td></tr>`;
      }).join("");
      trang.push(`<section class="trang">
        ${dauVanBan(tenTruong)}
        <h2>KẾ HOẠCH</h2>
        <p class="trichyeu">Kiểm tra tháng ${tHe.getMonth() + 1}/${tHe.getFullYear()} (thời gian hè) - Năm học ${y0} - ${y0 + 1}</p>
        <p>Nhà trường lập kế hoạch kiểm tra tháng ${tHe.getMonth() + 1}/${tHe.getFullYear()} (thời gian hè) như sau:</p>
        <table class="bang"><thead><tr><th style="width:8%">STT</th><th>Nội dung kiểm tra</th><th style="width:20%">Thời gian</th><th style="width:20%">Người kiểm tra</th></tr></thead><tbody>${hangHe}</tbody></table>
        ${chanVanBan()}
      </section>`);
    } else khKetQua.forEach(function (r) {
      const mIdx = r.thangs.findIndex(function (t) { return t.getFullYear() + "-" + t.getMonth() === chon; });
      if (mIdx < 0 || !r.nguoi.length) return;
      const t = r.thangs[mIdx];
      tChonDauTien = tChonDauTien || t;
      let hang = "";
      for (let w = 0; w < SO_TUAN; w++) {
        const cel = function (loai) {
          const ds = r.lich[loai][mIdx].filter(function (p) { return p[loai].tuan === w; });
          if (!ds.length) return "";
          return ds.map(function (p, k) {
            return (k + 1) + ". " + esc(p.ten) + (p[loai].themTay ? " <i>(thêm)</i>" : p[loai].thayCho ? " <i>(thay " + esc(p[loai].thayCho) + ")</i>" : p[loai].nhom === "KTL" ? " <i>(" + NHAN[loai].KTL.toLowerCase() + ")</i>" : "");
          }).join("<br>");
        };
        const kt = khoangTuan(t, w).match(/^(Tuần \d+) \((.+)\)$/);
        hang += `<tr><td class="c"><b>${kt[1]}</b></td><td class="c">${kt[2]}</td><td>${cel("DG")}</td><td>${cel("KS")}</td><td></td></tr>`;
      }
      const soDG = r.lich.DG[mIdx].length, soKS = r.lich.KS[mIdx].length;
      trang.push(`<section class="trang">
        ${dauVanBan(tenTruong)}
        <h2>KẾ HOẠCH</h2>
        <p class="trichyeu">Kiểm tra tháng ${t.getMonth() + 1}/${t.getFullYear()} - ${esc(r.to.ten)} - Năm học ${y0} - ${y0 + 1}</p>
        <p>Căn cứ tình hình kiểm tra nội bộ đã thực hiện, nhà trường lập kế hoạch kiểm tra tháng ${t.getMonth() + 1}/${t.getFullYear()} như sau: dự giờ ${soDG} lượt, khảo sát ${soKS} lượt.</p>
        <table class="bang"><thead><tr><th style="width:11%">Tuần</th><th style="width:17%">Thời gian</th><th>Dự giờ</th><th>Khảo sát</th><th style="width:17%">Người kiểm tra</th></tr></thead><tbody>${hang}</tbody></table>
        ${chanVanBan()}
      </section>`);
    });

    if (!trang.length) { alert("Chưa có nội dung kế hoạch để in cho tháng đã chọn."); return; }

    const css = `@page { size: A4 portrait; margin: 18mm 15mm 18mm 25mm; }
      body { font-family: "Times New Roman", serif; font-size: 13pt; color: #000; margin: 0; }
      .trang { page-break-after: always; } .trang:last-child { page-break-after: auto; }
      table { border-collapse: collapse; width: 100%; }
      .tieude td { vertical-align: top; text-align: center; font-size: 12pt; }
      .tieude .trai { width: 46%; } .tieude .phai { width: 54%; }
      .tieude .cq { text-transform: uppercase; }
      .tieude .tt { font-weight: bold; margin-top: 2px; white-space: nowrap; font-size: 11.5pt; }
      .tieude .gachngan { width: 50%; margin: 2px auto 0; border-bottom: 1px solid #000; height: 0; }
      .gachduoi { display: inline-block; border-bottom: 1px solid #000; padding-bottom: 1px; }
      .tieude .so { margin-top: 8px; }
      .tieude .qh { font-weight: bold; white-space: nowrap; font-size: 12pt; }
      .tieude .tn { font-weight: bold; font-size: 13pt; margin-top: 2px; }
      .tieude .ngay { text-align: right; margin-top: 10px; font-size: 13pt; }
      h2 { text-align: center; font-size: 14pt; font-weight: bold; margin: 22px 0 2px; }
      .trichyeu { text-align: center; font-weight: bold; margin: 0 0 10px; }
      .c { text-align: center; } p { margin: 6px 0; text-align: justify; }
      .bang { margin-top: 10px; } .bang th, .bang td { border: 1px solid #000; padding: 5px 6px; vertical-align: top; font-size: 12pt; }
      .bang th { text-align: center; background: #f1f1f1; } .bang td.c { text-align: center; } .bang tr { page-break-inside: avoid; }
      .ky { margin-top: 20px; } .ky td { vertical-align: top; }
      .ky .noinhan { width: 55%; text-align: left; font-size: 11pt; } .ky .chucvu { width: 45%; text-align: center; height: 110px; }
      .ky .lap { text-align: center; padding-top: 6px; }`;
    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Kế hoạch kiểm tra tháng ${tChonDauTien.getMonth() + 1}-${tChonDauTien.getFullYear()}</title><style>${css}</style></head><body>${trang.join("")}</body></html>`;

    const cu = document.getElementById("khkt_khung_in");
    if (cu) cu.remove();
    const fr = document.createElement("iframe");
    fr.id = "khkt_khung_in";
    fr.style.cssText = "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
    document.body.appendChild(fr);
    const doc = fr.contentWindow.document;
    doc.open(); doc.write(html); doc.close();
    setTimeout(function () {
      fr.contentWindow.focus();
      fr.contentWindow.print();
    }, 300);
  };

  /* ---------------------------- XUẤT WORD (.docx) -------------------------- */
  // Tạo tệp .docx ngay trên trình duyệt (không dùng thư viện ngoài, không gọi máy chủ).
  const crcBang = (function () {
    const b = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; b[n] = c >>> 0; } return b;
  })();
  function crc32(u8) { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcBang[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function taoZip(tep) { // tep: [{ten, noiDung(string)}], lưu không nén
    const mh = new TextEncoder(), phan = [], trungTam = [];
    let vt = 0;
    const u16 = function (v) { return [v & 255, (v >>> 8) & 255]; };
    const u32 = function (v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; };
    tep.forEach(function (f) {
      const ten = mh.encode(f.ten), nd = mh.encode(f.noiDung), crc = crc32(nd);
      const dau = [0x50, 0x4B, 3, 4].concat(u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(nd.length), u32(nd.length), u16(ten.length), u16(0));
      phan.push(new Uint8Array(dau), ten, nd);
      trungTam.push(new Uint8Array([0x50, 0x4B, 1, 2].concat(u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(nd.length), u32(nd.length), u16(ten.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(vt))), ten);
      vt += dau.length + ten.length + nd.length;
    });
    let kt = 0; trungTam.forEach(function (p) { kt += p.length; });
    const cuoi = new Uint8Array([0x50, 0x4B, 5, 6].concat(u16(0), u16(0), u16(tep.length), u16(tep.length), u32(kt), u32(vt), u16(0)));
    return new Blob(phan.concat(trungTam, [cuoi]), { type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" });
  }
  function xm(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function wRun(t, o) {
    o = o || {};
    return '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/>' + (o.b ? "<w:b/>" : "") + (o.i ? "<w:i/>" : "") + (o.u ? '<w:u w:val="single"/>' : "") +
      '<w:sz w:val="' + (o.sz || 26) + '"/><w:szCs w:val="' + (o.sz || 26) + '"/></w:rPr><w:t xml:space="preserve">' + xm(t) + "</w:t></w:r>";
  }
  function wPara(runs, o) {
    o = o || {};
    return "<w:p><w:pPr>" + (o.giu ? "<w:keepNext/>" : "") + (o.ngatTrang ? "<w:pageBreakBefore/>" : "") +
      (o.vien ? '<w:pBdr><w:bottom w:val="single" w:sz="6" w:space="1" w:color="000000"/></w:pBdr>' : "") +
      '<w:spacing w:before="' + (o.truoc || 0) + '" w:after="' + (o.sau || 0) + '" w:line="' + (o.dong || 264) + '" w:lineRule="auto"/>' +
      (o.le ? '<w:ind w:left="' + o.le + '" w:right="' + o.le + '"/>' : "") + '<w:jc w:val="' + (o.can || "left") + '"/></w:pPr>' + (runs || "") + "</w:p>";
  }
  function wO(rong, paras, o) {
    o = o || {};
    return '<w:tc><w:tcPr><w:tcW w:w="' + rong + '" w:type="dxa"/>' + (o.nen ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.nen + '"/>' : "") + '<w:vAlign w:val="' + (o.doc || "top") + '"/></w:tcPr>' + (paras || wPara("")) + "</w:tc>";
  }
  function wBang(cot, hang, coVien) {
    const v = coVien ? '<w:tblBorders>' + ["top", "left", "bottom", "right", "insideH", "insideV"].map(function (k) { return '<w:' + k + ' w:val="single" w:sz="4" w:space="0" w:color="000000"/>'; }).join("") + "</w:tblBorders>" : "";
    return '<w:tbl><w:tblPr><w:tblW w:w="' + cot.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/><w:jc w:val="center"/>' + v +
      '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:left w:w="80" w:type="dxa"/><w:right w:w="80" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' +
      cot.map(function (c) { return '<w:gridCol w:w="' + c + '"/>'; }).join("") + "</w:tblGrid>" + hang.join("") + "</w:tbl>";
  }
  function wHang(cells, coDinh) { return "<w:tr>" + (coDinh ? "<w:trPr><w:cantSplit/></w:trPr>" : "") + cells.join("") + "</w:tr>"; }

  const W_TONG = 9354; // A4, lề trái 30mm, phải 15mm
  function wDauVanBan(tenTruong, ngatTrang) {
    const ch = cauHinhDonVi();
    const cqcq = String(ch.TEN_CO_QUAN_CHU_QUAN || "").trim().toUpperCase();
    const diaDanh = String(ch.DIA_DANH || "").trim();
    const kyHieu = String(ch.KY_HIEU_KH || "").trim();
    const wt = 3900, wp = W_TONG - wt;
    let trai = "";
    if (cqcq) trai += wPara(wRun(cqcq, { sz: 24 }), { can: "center" });
    trai += wPara(wRun(String(tenTruong || "").toUpperCase(), { b: 1, sz: 23 }), { can: "center" });
    trai += wPara("", { vien: 1, le: 975, dong: 120 });
    trai += wPara(wRun("Số: " + CHAM + "/" + (kyHieu || "KH-" + CHAM.slice(0, 4)), { sz: 26 }), { can: "center", truoc: 120 });
    let phai = wPara(wRun("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM", { b: 1, sz: 23 }), { can: "center" });
    phai += wPara(wRun("Độc lập - Tự do - Hạnh phúc", { b: 1, u: 1, sz: 26 }), { can: "center" });
    phai += wPara(wRun((diaDanh || CHAM) + ", ngày " + CHAM.slice(0, 5) + " tháng " + CHAM.slice(0, 5) + " năm 20" + CHAM.slice(0, 5), { i: 1, sz: 26 }), { can: "right", truoc: 200 });
    return (ngatTrang ? '<w:p><w:pPr><w:pageBreakBefore/><w:spacing w:before="0" w:after="0" w:line="20" w:lineRule="exact"/></w:pPr></w:p>' : "") + wBang([wt, wp], [wHang([wO(wt, trai), wO(wp, phai)])], false);
  }
  function wChanVanBan() {
    const a = 5100, b = W_TONG - a;
    const noiNhan = wPara(wRun("Nơi nhận:", { b: 1, i: 1, sz: 22 })) + wPara(wRun("- Các tổ chuyên môn, giáo viên;", { sz: 22 })) + wPara(wRun("- Lưu: VT, hồ sơ kiểm tra.", { sz: 22 }));
    const hieuTruong = wPara(wRun("HIỆU TRƯỞNG", { b: 1, sz: 26 }), { can: "center" }) + wPara(wRun("(Ký, ghi rõ họ tên, đóng dấu)", { i: 1, sz: 26 }), { can: "center" }) + wPara("", { truoc: 1400 });
    const lap = wPara(wRun("NGƯỜI LẬP KẾ HOẠCH", { b: 1, sz: 26 }), { can: "center", giu: 1 }) + wPara(wRun("(Ký, ghi rõ họ tên)", { i: 1, sz: 26 }), { can: "center" });
    return wPara("", { truoc: 120 }) +
      wBang([a, b], [wHang([wO(a, noiNhan), wO(b, hieuTruong)], 1)], false) +
      wBang([W_TONG], [wHang([wO(W_TONG, lap)], 1)], false);
  }
  function wOTuan(muc) { // muc: [{ten, ghi}]
    return muc.length ? muc.map(function (m, k) {
      return wPara(wRun((k + 1) + ". " + m.ten, { sz: 26 }) + (m.ghi ? wRun(" (" + m.ghi + ")", { i: 1, sz: 26 }) : ""));
    }).join("") : wPara("");
  }
  function wTieuDeBang(cot, nhan) {
    return wHang(nhan.map(function (t, i) { return wO(cot[i], wPara(wRun(t, { b: 1, sz: 26 }), { can: "center", giu: 1 }), { doc: "center" }); }), 1);
  }

  // Dựng nội dung một trang kế hoạch (một tổ, một tháng; tuanLoc: -1 = cả tháng, 0..3 = một tuần)
  function wTrangThang(r, mIdx, tuanLoc, y0, tenTruong, ngatTrang) {
    const t = r.thangs[mIdx];
    const cot = [1000, 1600, 2700, 2700, 1354];
    const tuanDS = tuanLoc >= 0 ? [tuanLoc] : [0, 1, 2, 3];
    let soDG = 0, soKS = 0;
    const hang = tuanDS.map(function (w) {
      const lay = function (loai) {
        return r.lich[loai][mIdx].filter(function (p) { return p[loai].tuan === w; }).map(function (p) {
          return { ten: p.ten, ghi: p[loai].themTay ? "thêm" : p[loai].thayCho ? "thay " + p[loai].thayCho : p[loai].nhom === "KTL" ? NHAN[loai].KTL.toLowerCase() : "" };
        });
      };
      const dg = lay("DG"), ks = lay("KS");
      soDG += dg.length; soKS += ks.length;
      const kt = khoangTuan(t, w).match(/^(Tuần \d+) \((.+)\)$/);
      return wHang([
        wO(cot[0], wPara(wRun(kt[1], { b: 1 }), { can: "center" })),
        wO(cot[1], wPara(wRun(kt[2]), { can: "center" })),
        wO(cot[2], wOTuan(dg)), wO(cot[3], wOTuan(ks)), wO(cot[4], wPara(""))
      ], 1);
    });
    const ky = (t.getMonth() + 1) + "/" + t.getFullYear();
    const pham = tuanLoc >= 0 ? " - Tuần " + (tuanLoc + 1) : "";
    return wDauVanBan(tenTruong, ngatTrang) +
      wPara(wRun("KẾ HOẠCH", { b: 1, sz: 28 }), { can: "center", truoc: 360, giu: 1 }) +
      wPara(wRun("Kiểm tra tháng " + ky + pham + " - " + r.to.ten + " - Năm học " + y0 + " - " + (y0 + 1), { b: 1, sz: 26 }), { can: "center", sau: 160, giu: 1 }) +
      wPara(wRun("Căn cứ tình hình kiểm tra nội bộ đã thực hiện, nhà trường lập kế hoạch kiểm tra tháng " + ky + pham.toLowerCase().replace(" - ", " ") + " như sau: dự giờ " + soDG + " lượt, khảo sát " + soKS + " lượt."), { can: "both", sau: 120 }) +
      wBang(cot, [wTieuDeBang(cot, ["Tuần", "Thời gian", "Dự giờ", "Khảo sát", "Người kiểm tra"])].concat(hang), true) +
      wChanVanBan();
  }
  function wTrangHe(tHe, y0, tenTruong, ngatTrang) {
    const cot = [800, 3900, 2400, 2254];
    const ky = (tHe.getMonth() + 1) + "/" + tHe.getFullYear();
    const hang = NOI_DUNG_HE.map(function (nd, i) {
      return wHang([wO(cot[0], wPara(wRun(String(i + 1)), { can: "center" })), wO(cot[1], wPara(wRun(nd))), wO(cot[2], wPara(wRun(khoangThang(tHe)), { can: "center" })), wO(cot[3], wPara(""))], 1);
    });
    return wDauVanBan(tenTruong, ngatTrang) +
      wPara(wRun("KẾ HOẠCH", { b: 1, sz: 28 }), { can: "center", truoc: 360, giu: 1 }) +
      wPara(wRun("Kiểm tra tháng " + ky + " (thời gian hè) - Năm học " + y0 + " - " + (y0 + 1), { b: 1, sz: 26 }), { can: "center", sau: 160, giu: 1 }) +
      wPara(wRun("Nhà trường lập kế hoạch kiểm tra tháng " + ky + " (thời gian hè) như sau:"), { can: "both", sau: 120 }) +
      wBang(cot, [wTieuDeBang(cot, ["STT", "Nội dung kiểm tra", "Thời gian", "Người kiểm tra"])].concat(hang), true) +
      wChanVanBan();
  }

  window.khkt_xuatWord = function () {
    if (!khKetQua.length) return;
    const btn = document.getElementById("khkt_btn_docx");
    const y0 = Number((document.getElementById("khkt_namhoc") || {}).value);
    const phamVi = (document.getElementById("khkt_xl_pham") || {}).value || "all";
    const chonT = (document.getElementById("khkt_thang") || {}).value;
    const tuanLoc = /^w\d$/.test(phamVi) ? Number(phamVi.slice(1)) : -1;
    const theoThang = phamVi !== "all";
    const tenTruong = typeof SKT_TEN_TRUONG_UP !== "undefined" ? String(SKT_TEN_TRUONG_UP).trim() : "";
    const thanh = [];
    const them = function (f) { thanh.push(f(thanh.length > 0)); };

    if (!(theoThang && laThangHe(chonT))) {
      khKetQua.forEach(function (r) {
        if (!r.nguoi.length) return;
        r.thangs.forEach(function (t, mIdx) {
          if (theoThang && khoaThang(t) !== chonT) return;
          them(function (ngat) { return wTrangThang(r, mIdx, tuanLoc, y0, tenTruong, ngat); });
        });
      });
    }
    if (!theoThang || laThangHe(chonT)) {
      layThangHe(y0).forEach(function (t) {
        if (theoThang && khoaThang(t) !== chonT) return;
        them(function (ngat) { return wTrangHe(t, y0, tenTruong, ngat); });
      });
    }
    if (!thanh.length) { alert("Chưa có nội dung kế hoạch để xuất cho phạm vi đã chọn."); return; }

    try {
      const ns = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"';
      const doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + ns + "><w:body>" + thanh.join("") +
        '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="851" w:bottom="1134" w:left="1701" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>';
      const blob = taoZip([
        { ten: "[Content_Types].xml", noiDung: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>' },
        { ten: "_rels/.rels", noiDung: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
        { ten: "word/document.xml", noiDung: doc }
      ]);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "ke_hoach_kiem_tra_" + y0 + "-" + (y0 + 1) + (theoThang ? "_" + chonT + (tuanLoc >= 0 ? "_tuan" + (tuanLoc + 1) : "") : "") + ".docx";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
    } catch (err) {
      alert("Không xuất được file Word: " + (err && err.message));
    }
  };

  /* ---------------------------- MỞ TAB (GỌI TỪ MENU) ---------------------- */
  window.khkt_moTab = function (nutMenu) {
    damBaoKhungTab();
    if (typeof chuyentth === "function") chuyentth(KH_CONTAINER_ID, nutMenu);
    if (nutMenu) nutMenu.classList.add("active");
    if (!document.getElementById("khkt_ketqua")) dungKhung();
    window.khkt_taiDuLieu();
  };
})();
