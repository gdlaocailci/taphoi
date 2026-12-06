// =========================================================================
// MODULE KÝ SỐ TÍCH HỢP 4 PHƯƠNG THỨC (VGCA USB, VGCA MPKI, VNPT SMARTCA, VIETTEL MYSIGN)
// Tác giả: Hệ thống Quản lý Chuyên môn Trường học
// =========================================================================
(function (global) {
    'use strict';

    const STORAGE_KEY_METHOD = 'KySo_PhuongThucMacDinh_V1';
    const STORAGE_KEY_USER_CA = 'KySo_TaiKhoanNguoiKy_V1';

    const DANH_SACH_PHUONG_THUC = [
        {
            id: 'VGCA_USB',
            icon: '🔐',
            ten: 'USB Token Ban Cơ yếu Chính phủ (VGCA)',
            moTa: 'Ký cục bộ qua phần mềm VGCA Sign Service trên máy tính (cần cắm USB Token).'
        },
        {
            id: 'VGCA_MPKI',
            icon: '🛡️',
            ten: 'Ban Cơ yếu Chính phủ - VGCA MPKI (Không dùng Token)',
            moTa: 'Ký số tập trung cá nhân qua ứng dụng VGCA MPKI trên điện thoại (không cần cắm USB).'
        },
        {
            id: 'VNPT_SMARTCA',
            icon: '📱',
            ten: 'VNPT SmartCA (Xác thực trên điện thoại)',
            moTa: 'Ký số từ xa, gửi yêu cầu xác thực trực tiếp về ứng dụng VNPT SmartCA.'
        },
        {
            id: 'VIETTEL_MYSIGN',
            icon: '📲',
            ten: 'Viettel MySign (Xác thực trên điện thoại)',
            moTa: 'Ký số từ xa, xác nhận bằng sinh trắc học hoặc mã PIN trên ứng dụng MySign.'
        }
    ];

    function escapeHtml(str) {
        return String(str || '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function layApiUrlMacDinh() {
        if (typeof CAU_HINH_FRONTEND !== 'undefined' && CAU_HINH_FRONTEND.URL_API_MAY_CHU) {
            return CAU_HINH_FRONTEND.URL_API_MAY_CHU;
        }
        return '';
    }

    // Nạp lười thư viện html2pdf (chỉ nạp khi người dùng bấm Ký số, không làm chậm lúc mở trang)
    let _promiseHtml2Pdf = null;
    function napThuVienHtml2Pdf() {
        if (typeof global.html2pdf === 'function') return Promise.resolve(global.html2pdf);
        if (_promiseHtml2Pdf) return _promiseHtml2Pdf;
        _promiseHtml2Pdf = new Promise((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js';
            sc.onload = () => resolve(global.html2pdf);
            sc.onerror = () => {
                _promiseHtml2Pdf = null;
                reject(new Error('Không thể tải thư viện tạo PDF. Vui lòng kiểm tra kết nối mạng.'));
            };
            document.head.appendChild(sc);
        });
        return _promiseHtml2Pdf;
    }

    let _promisePdfMake = null;
    function napThuVienPdfMake() {
        if (global.pdfMake && typeof global.pdfMake.createPdf === 'function' && global.pdfMake.vfs) {
            return Promise.resolve(global.pdfMake);
        }
        if (_promisePdfMake) return _promisePdfMake;
        const napScript = (src) => new Promise((resolve, reject) => {
            const sc = document.createElement('script');
            sc.src = src;
            sc.onload = resolve;
            sc.onerror = () => reject(new Error('Không tải được ' + src));
            document.head.appendChild(sc);
        });
        _promisePdfMake = (async () => {
            try {
                if (!global.pdfMake) {
                    await napScript('https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/pdfmake.min.js');
                }
                if (!global.pdfMake || !global.pdfMake.vfs) {
                    await napScript('https://cdnjs.cloudflare.com/ajax/libs/pdfmake/0.2.10/vfs_fonts.min.js');
                }
                if (!global.pdfMake || typeof global.pdfMake.createPdf !== 'function') {
                    throw new Error('Không khởi tạo được pdfMake.');
                }
                return global.pdfMake;
            } catch (e) {
                _promisePdfMake = null;
                throw e;
            }
        })();
        return _promisePdfMake;
    }

    async function taoPdfBase64TuPdfMake(docDefinition) {
        const pm = await napThuVienPdfMake();
        return new Promise((resolve, reject) => {
            try {
                pm.createPdf(docDefinition).getBase64((b64) => {
                    if (b64) resolve(b64);
                    else reject(new Error('Không xuất được dữ liệu PDF Base64.'));
                });
            } catch (e) {
                reject(e);
            }
        });
    }

    // Chuyển vùng HTML thành PDF Base64 chuẩn (dùng khi chưa có bản PDF trên Drive)
    async function taoPdfBase64TuHtml(htmlNoiDung, tuyChon = {}) {
        const html2pdfLib = await napThuVienHtml2Pdf();
        const host = document.createElement('div');
        host.style.position = 'fixed';
        host.style.left = '0';
        host.style.top = '0';
        host.style.width = '0';
        host.style.height = '0';
        host.style.overflow = 'hidden';
        host.style.pointerEvents = 'none';
        host.style.zIndex = '-9999';

        const wrapper = document.createElement('div');
        wrapper.style.width = tuyChon.khoGiay === 'portrait' ? '760px' : '1060px';
        wrapper.style.background = '#ffffff';
        wrapper.style.color = '#0f172a';
        wrapper.style.padding = '12px';
        wrapper.style.boxSizing = 'border-box';
        wrapper.innerHTML = htmlNoiDung;
        host.appendChild(wrapper);
        document.body.appendChild(host);

        try {
            const opt = {
                margin: [6, 6, 6, 6],
                filename: tuyChon.tenFile || 'TaiLieu_KySo.pdf',
                image: { type: 'jpeg', quality: 0.95 },
                html2canvas: {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    backgroundColor: '#ffffff',
                    scrollX: 0,
                    scrollY: 0
                },
                pagebreak: {
                    mode: ['avoid-all', 'css', 'legacy'],
                    avoid: ['tr', '.sdb-khong-cat-trang']
                },
                jsPDF: {
                    unit: 'mm',
                    format: 'a4',
                    orientation: tuyChon.khoGiay === 'portrait' ? 'portrait' : 'landscape'
                }
            };
            const dataUri = await html2pdfLib().set(opt).from(wrapper).outputPdf('datauristring');
            const idxComma = String(dataUri || '').indexOf(',');
            return idxComma !== -1 ? dataUri.slice(idxComma + 1) : dataUri;
        } finally {
            host.remove();
        }
    }

    // Nạp động vgcaplugin.js nếu có sẵn trên host, nếu không sẽ dùng WebSocket trực tiếp tới cổng 8987
    let _promiseVgcaScript = null;
    function napVgcaPluginJs() {
        if (typeof global.vgca_sign_approved === 'function' || typeof global.vgca_sign_file === 'function') {
            return Promise.resolve(true);
        }
        if (_promiseVgcaScript) return _promiseVgcaScript;
        _promiseVgcaScript = new Promise((resolve) => {
            const thuNguon = ['./vgcaplugin.js', 'vgcaplugin.js'];
            let idx = 0;
            const thuTai = () => {
                if (idx >= thuNguon.length) {
                    _promiseVgcaScript = null;
                    resolve(false);
                    return;
                }
                const sc = document.createElement('script');
                sc.src = thuNguon[idx++];
                sc.onload = () => resolve(typeof global.vgca_sign_approved === 'function' || typeof global.vgca_sign_file === 'function');
                sc.onerror = () => { sc.remove(); thuTai(); };
                document.head.appendChild(sc);
            };
            thuTai();
        });
        return _promiseVgcaScript;
    }

    // Gọi trực tiếp VGCASignService qua WebSocket (chuẩn vgcaplugin.js: wss://127.0.0.1:8987/SignApproved)
    function goiVgcaQuaWebSocket(jsonPrms, danhSachDuongDan) {
        const endpoints = danhSachDuongDan || [
            'wss://127.0.0.1:8987/SignApproved',
            'wss://localhost:8987/SignApproved',
            'ws://127.0.0.1:8987/SignApproved',
            'wss://127.0.0.1:8987/SignFile',
            'ws://127.0.0.1:8987/SignFile'
        ];
        return new Promise((resolve, reject) => {
            let idx = 0;
            const thuKetNoi = () => {
                if (idx >= endpoints.length) {
                    reject(new Error(
                        'Không kết nối được phần mềm VGCA Sign Service trên máy tính (cổng 8987).\n\n' +
                        'Cách khắc phục nhanh:\n' +
                        '1. Kiểm tra biểu tượng VGCA Sign Service ở khay hệ thống (góc dưới phải Windows) đang chạy.\n' +
                        '2. Nếu đang chạy nhưng trình duyệt chặn chứng chỉ nội bộ, hãy mở tab mới truy cập: https://127.0.0.1:8987 -> chọn "Nâng cao" -> "Tiếp tục truy cập 127.0.0.1 (không an toàn)", rồi quay lại bấm Ký số.\n' +
                        '3. Nếu trình duyệt hỏi quyền "Truy cập mạng cục bộ", hãy bấm Cho phép (Allow).'
                    ));
                    return;
                }
                const url = endpoints[idx++];
                let daPhanHoi = false;
                let ws;
                try {
                    ws = new WebSocket(url);
                } catch (eWs) {
                    thuKetNoi();
                    return;
                }
                const timer = setTimeout(() => {
                    if (!daPhanHoi) {
                        daPhanHoi = true;
                        try { ws.close(); } catch (e) {}
                        thuKetNoi();
                    }
                }, 3500);

                ws.onopen = () => {
                    clearTimeout(timer);
                    try {
                        ws.send(jsonPrms);
                    } catch (eSend) {
                        daPhanHoi = true;
                        try { ws.close(); } catch (e) {}
                        thuKetNoi();
                    }
                };
                ws.onmessage = (evt) => {
                    daPhanHoi = true;
                    clearTimeout(timer);
                    try { ws.close(); } catch (e) {}
                    resolve(evt.data);
                };
                ws.onerror = () => {
                    clearTimeout(timer);
                    if (!daPhanHoi) {
                        daPhanHoi = true;
                        try { ws.close(); } catch (e) {}
                        thuKetNoi();
                    }
                };
                ws.onclose = () => {
                    clearTimeout(timer);
                    if (!daPhanHoi) {
                        daPhanHoi = true;
                        thuKetNoi();
                    }
                };
            };
            thuKetNoi();
        });
    }

    // Chuyển PDF Base64 thành URL HTTPS thật: ưu tiên Cloudflare KV (~0.1s), dự phòng Cache GAS
    async function taoUrlHttpsTaiPdfChoVgca(taiLieu, uploadHandlerUrl, apiUrl) {
        if (taiLieu.fileUrlTaiPdf && /^https?:\/\//i.test(taiLieu.fileUrlTaiPdf)) {
            return taiLieu.fileUrlTaiPdf;
        }
        if (!taiLieu.pdfBase64) {
            throw new Error('Không có dữ liệu PDF đầu vào để ký.');
        }

        const sepWorker = uploadHandlerUrl.includes('?') ? '&' : '?';

        // 1. Thử lưu thẳng lên Cloudflare KV nếu Worker đã gắn VGCA_KV (siêu nhanh, bỏ qua Google Apps Script)
        try {
            const resKv = await fetch(uploadHandlerUrl + sepWorker + 'action=cache', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    tenFile: taiLieu.tenFile || 'SoDauBai.pdf',
                    pdfBase64: taiLieu.pdfBase64
                })
            });
            if (resKv.ok) {
                const kqKv = await resKv.json();
                if (kqKv && kqKv.ok && kqKv.id) {
                    return uploadHandlerUrl + sepWorker + 'id=' + encodeURIComponent(kqKv.id);
                }
            }
        } catch (eKv) {}

        // 2. Dự phòng qua Cache Google Apps Script nếu Worker chưa gắn KV
        if (!apiUrl) {
            throw new Error('Thiếu URL máy chủ API để tạo liên kết tải PDF tạm cho VGCA.');
        }
        const res = await fetch(apiUrl, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'luuPdfTamCacheKySo',
                tenFile: taiLieu.tenFile || 'SoDauBai.pdf',
                pdfBase64: taiLieu.pdfBase64
            })
        });
        const kq = await res.json();
        if (!kq || kq.trangThai !== 'thanh_cong' || !kq.cacheId) {
            throw new Error((kq && kq.thongBao) || 'Không thể tạo liên kết tải PDF tạm cho VGCA.');
        }
        const sepApi = apiUrl.includes('?') ? '&' : '?';
        const gasFetchUrl = apiUrl + sepApi + 'thaoTac=layPdfTamCacheKySo&cacheId=' + encodeURIComponent(kq.cacheId);
        return uploadHandlerUrl + sepWorker + 'pdfUrl=' + encodeURIComponent(gasFetchUrl);
    }

    // Thực thi ký qua VGCA USB Token (Local VGCA Sign Service + Cloudflare Worker)
    async function kyQuaVgcaUsbToken(taiLieu, uploadHandlerUrl, apiUrl) {
        if (!uploadHandlerUrl) {
            throw new Error('Chưa cấu hình URL cầu nối VGCA (VGCA_UPLOAD_HANDLER_URL).');
        }

        const pdfUrlHoacData = await taoUrlHttpsTaiPdfChoVgca(taiLieu, uploadHandlerUrl, apiUrl);

        const prms = {
            FileUploadHandler: uploadHandlerUrl,
            SessionId: '',
            FileName: pdfUrlHoacData,
            DocNumber: taiLieu.soHieu || '',
            IssuedDate: taiLieu.ngayKy || '',
            SignType: taiLieu.viTriKy === 'BGH' ? 1 : 0
        };
        const jsonPrms = JSON.stringify(prms);

        const xuLyPhanHoiVgca = (rv) => {
            const kq = (typeof rv === 'string') ? JSON.parse(rv) : rv;
            const statusOk = kq && (kq.Status === 0 || kq.Status === '0' || kq.Status === true || kq.Status === 'true');
            if (statusOk && kq.FileServer) {
                let fsStr = String(kq.FileServer).trim();
                let tenFileKq = kq.FileName || taiLieu.tenFile || 'signed.pdf';
                // Nếu VGCA bọc nguyên JSON của Worker vào FileServer -> tự giải nén
                if (fsStr.startsWith('{')) {
                    try {
                        const inner = JSON.parse(fsStr);
                        if (inner && inner.FileServer) {
                            fsStr = String(inner.FileServer).trim();
                            if (inner.FileName) tenFileKq = inner.FileName;
                        }
                    } catch (eInner) {}
                }
                const commaIdx = fsStr.indexOf(',');
                const b64 = commaIdx !== -1 ? fsStr.slice(commaIdx + 1) : fsStr;
                if (!b64) {
                    throw new Error('Dữ liệu PDF đã ký trả về bị rỗng.');
                }
                return {
                    pdfBase64: b64,
                    fileName: tenFileKq
                };
            }
            throw new Error((kq && kq.Message) || 'Người dùng đã hủy hoặc ký USB Token thất bại.');
        };

        const coPlugin = await napVgcaPluginJs();
        if (coPlugin && (typeof global.vgca_sign_approved === 'function' || typeof global.vgca_sign_file === 'function')) {
            return new Promise((resolve, reject) => {
                const hamKy = typeof global.vgca_sign_approved === 'function'
                    ? global.vgca_sign_approved
                    : global.vgca_sign_file;
                try {
                    hamKy(jsonPrms, function (rv) {
                        try {
                            resolve(xuLyPhanHoiVgca(rv));
                        } catch (eParse) {
                            reject(eParse);
                        }
                    });
                } catch (eCall) {
                    reject(new Error('Lỗi gọi VGCA Sign Service: ' + eCall.message));
                }
            });
        }

        const rvWs = await goiVgcaQuaWebSocket(jsonPrms);
        return xuLyPhanHoiVgca(rvWs);
    }

    // Thực thi ký từ xa qua Backend GAS (VGCA MPKI / VNPT SmartCA / Viettel MySign)
    async function kyQuaDichVuTuXa(phuongThuc, taiLieu, taiKhoanCa, apiUrl) {
        if (!apiUrl) {
            throw new Error('Chưa cấu hình URL máy chủ API để thực hiện ký số từ xa.');
        }
        const phanHoi = await fetch(apiUrl, {
            method: 'POST',
            body: JSON.stringify({
                thaoTac: 'thucHienKySoTuXa',
                phuongThuc: phuongThuc,
                taiKhoanKy: taiKhoanCa,
                fileIdGoc: taiLieu.fileId || '',
                pdfBase64: taiLieu.pdfBase64 || '',
                tenFile: taiLieu.tenFile || 'TaiLieu_KySo.pdf',
                viTriKy: taiLieu.viTriKy || 'GVCN',
                trangKy: taiLieu.trangKy || 0,
                toaDoKy: taiLieu.toaDoKy || null,
                maHoSo: taiLieu.id || ''
            })
        });
        const kq = await phanHoi.json();
        if (!kq || kq.trangThai !== 'thanh_cong') {
            throw new Error((kq && kq.thongBao) ? kq.thongBao : 'Ký số từ xa không thành công.');
        }
        return {
            pdfBase64: kq.pdfBase64 || '',
            fileIdMoi: kq.fileIdMoi || '',
            linkXemMoi: kq.linkXemMoi || '',
            fileName: kq.tenFile || taiLieu.tenFile || 'signed.pdf'
        };
    }

    // Mở hộp thoại chọn tài liệu & 4 phương thức ký số
    function moModalKySoSDB(danhSachTaiLieu, tuyChon = {}) {
        const ds = Array.isArray(danhSachTaiLieu) ? danhSachTaiLieu.filter(Boolean) : [danhSachTaiLieu].filter(Boolean);
        if (ds.length === 0) {
            alert('⚠️ Không có tài liệu nào được chọn để ký số.');
            return;
        }

        const cu = document.getElementById('modalChonPhuongThucKySo');
        if (cu) cu.remove();

        let ptMacDinh = 'VGCA_USB';
        let tkCaMacDinh = '';
        try {
            ptMacDinh = localStorage.getItem(STORAGE_KEY_METHOD) || 'VGCA_USB';
            tkCaMacDinh = localStorage.getItem(STORAGE_KEY_USER_CA) || '';
        } catch (e) {}

        const optionsTaiLieuHtml = ds.map((tl, idx) =>
            `<option value="${idx}">${escapeHtml(tl.nhanHienThi || tl.tenFile || ('File ' + (idx + 1)))}</option>`
        ).join('');

        const radioPhuongThucHtml = DANH_SACH_PHUONG_THUC.map(pt => {
            const checked = pt.id === ptMacDinh;
            return `
                <label class="kyso-opt-card flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition ${checked ? 'border-blue-600 bg-blue-50/70 shadow-xs' : 'border-slate-200 bg-white hover:border-blue-300'}">
                    <input type="radio" name="kySoPhuongThuc" value="${pt.id}" ${checked ? 'checked' : ''} class="mt-1 accent-blue-600 w-4 h-4 flex-none cursor-pointer">
                    <div class="min-w-0 flex-1">
                        <div class="font-bold text-slate-900 text-xs sm:text-sm flex items-center gap-1.5">
                            <span>${pt.icon}</span>
                            <span>${escapeHtml(pt.ten)}</span>
                        </div>
                        <div class="text-[11px] sm:text-xs text-slate-600 mt-0.5 leading-snug">${escapeHtml(pt.moTa)}</div>
                    </div>
                </label>`;
        }).join('');

        const modal = document.createElement('div');
        modal.id = 'modalChonPhuongThucKySo';
        modal.className = 'fixed inset-0 z-[10060] bg-black/55 backdrop-blur-[1px] flex items-center justify-center p-3 font-sans';
        modal.innerHTML = `
            <div class="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92dvh]" onclick="event.stopPropagation()">
                <div class="px-5 pt-4 pb-2 text-center border-b border-slate-100 relative">
                    <h3 class="text-base sm:text-lg font-extrabold text-blue-900 tracking-wide uppercase flex items-center justify-center gap-2">
                        <span>✍️</span><span>CHỌN PHƯƠNG THỨC KÝ SỐ TÀI LIỆU</span>
                    </h3>
                    <button type="button" id="btnDongModalKySo" class="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-700 text-xl font-bold leading-none cursor-pointer" title="Đóng">&times;</button>
                </div>

                <div class="p-4 sm:p-5 space-y-3.5 overflow-y-auto flex-1">
                    <div>
                        <label class="block text-xs font-extrabold text-slate-800 mb-1.5">1. Chọn tài liệu cần ký:</label>
                        <select id="selTaiLieuKySo" class="w-full px-3 py-2 text-xs sm:text-sm font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 cursor-pointer">
                            ${optionsTaiLieuHtml}
                        </select>
                    </div>

                    <div>
                        <label class="block text-xs font-extrabold text-slate-800 mb-1.5">2. Chọn phương thức ký số:</label>
                        <div id="vungRadioPhuongThucKySo" class="space-y-2">
                            ${radioPhuongThucHtml}
                        </div>
                    </div>

                    <div id="vungNhapTaiKhoanKySo" class="${ptMacDinh === 'VGCA_USB' ? 'hidden' : ''} bg-slate-50 border border-slate-200 rounded-lg p-3">
                        <label class="block text-xs font-bold text-slate-800 mb-1">Tài khoản / Số CCCD ký số từ xa:</label>
                        <input type="text" id="inpTaiKhoanKySo" value="${escapeHtml(tkCaMacDinh)}" placeholder="VD: 01019900xxxx hoặc tài khoản SmartCA / MySign / MPKI" class="w-full px-3 py-1.5 text-xs sm:text-sm border border-slate-300 rounded-md outline-none focus:border-blue-600 bg-white">
                    </div>

                    <div class="flex items-start gap-2 text-[11px] sm:text-xs text-slate-600 bg-blue-50/50 border border-blue-100 rounded-lg px-3 py-2">
                        <span class="flex-none mt-0.5">ℹ️</span>
                        <span>Sau khi ký thành công, hệ thống sẽ tự động lưu bản PDF đã ký, xóa tệp gốc cũ và cập nhật liên kết mới vào hồ sơ.</span>
                    </div>

                    <div id="thongBaoTienTrinhKySo" class="hidden text-xs font-bold text-blue-800 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 flex items-center gap-2">
                        <div class="w-4 h-4 border-2 border-blue-700 border-t-transparent rounded-full animate-spin flex-none"></div>
                        <span id="txtTienTrinhKySo">Đang chuẩn bị tài liệu ký số...</span>
                    </div>
                </div>

                <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2">
                    <span id="lblTienDoNhieuLopKySo" class="text-xs font-bold text-slate-600">${ds.length > 1 ? `Tổng số: ${ds.length} lớp được chọn` : ''}</span>
                    <div class="flex items-center gap-2">
                        <button type="button" id="btnHuyModalKySo" class="px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-lg cursor-pointer transition">Đóng</button>
                        ${ds.length > 1 ? `<button type="button" id="btnKyTatCaKySo" class="px-4 py-2 text-xs sm:text-sm font-extrabold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow cursor-pointer transition">🚀 Ký tất cả (${ds.length} lớp)</button>` : ''}
                        <button type="button" id="btnThucHienKySo" class="px-5 py-2 text-xs sm:text-sm font-extrabold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow cursor-pointer transition">Thực hiện ký số</button>
                    </div>
                </div>
            </div>`;

        document.body.appendChild(modal);

        const dongModal = () => {
            modal.remove();
            if (typeof tuyChon.onCancel === 'function') tuyChon.onCancel();
        };

        modal.onclick = dongModal;
        modal.querySelector('#btnDongModalKySo').onclick = dongModal;
        modal.querySelector('#btnHuyModalKySo').onclick = dongModal;

        const vungRadio = modal.querySelector('#vungRadioPhuongThucKySo');
        const vungTk = modal.querySelector('#vungNhapTaiKhoanKySo');
        vungRadio.addEventListener('change', (e) => {
            const val = e.target && e.target.value ? e.target.value : 'VGCA_USB';
            modal.querySelectorAll('.kyso-opt-card').forEach(card => {
                const inp = card.querySelector('input[type="radio"]');
                if (inp && inp.checked) {
                    card.className = 'kyso-opt-card flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition border-blue-600 bg-blue-50/70 shadow-xs';
                } else {
                    card.className = 'kyso-opt-card flex items-start gap-3 p-3 rounded-lg border cursor-pointer transition border-slate-200 bg-white hover:border-blue-300';
                }
            });
            if (vungTk) vungTk.classList.toggle('hidden', val === 'VGCA_USB');
        });

        const btnThucHien = modal.querySelector('#btnThucHienKySo');
        const btnKyTatCa = modal.querySelector('#btnKyTatCaKySo');
        const btnHuy = modal.querySelector('#btnHuyModalKySo');
        const selTaiLieu = modal.querySelector('#selTaiLieuKySo');
        const lblTienDoNhieuLop = modal.querySelector('#lblTienDoNhieuLopKySo');
        const boxTienTrinh = modal.querySelector('#thongBaoTienTrinhKySo');
        const txtTienTrinh = modal.querySelector('#txtTienTrinhKySo');

        const trangThaiDaKy = ds.map(() => false);
        const capNhatDropdownTrangThai = () => {
            if (!selTaiLieu) return;
            Array.from(selTaiLieu.options).forEach((opt, i) => {
                const goc = ds[i].nhanHienThi || ds[i].tenFile || ('File ' + (i + 1));
                opt.textContent = trangThaiDaKy[i] ? ('✅ ' + goc + ' (Đã ký)') : goc;
            });
            const soDaKy = trangThaiDaKy.filter(Boolean).length;
            const conLai = ds.length - soDaKy;
            if (lblTienDoNhieuLop && ds.length > 1) {
                lblTienDoNhieuLop.textContent = `Đã ký ${soDaKy}/${ds.length} lớp`;
            }
            if (btnKyTatCa) {
                if (conLai <= 0) {
                    btnKyTatCa.classList.add('hidden');
                } else {
                    btnKyTatCa.textContent = `🚀 Ký tất cả (${conLai} lớp còn lại)`;
                }
            }
        };

        const thucThiKyMotTaiLieu = async (idxMucTieu, phuongThuc, taiKhoanCa, nhanTienDo) => {
            const taiLieu = { ...ds[idxMucTieu] };
            const prefix = nhanTienDo ? (nhanTienDo + ' - ') : '';

            if (typeof taiLieu.taiPdfTruocKhiKy === 'function' && !taiLieu.pdfBase64 && !taiLieu.fileUrlTaiPdf) {
                txtTienTrinh.innerText = prefix + 'Đang chuẩn bị dữ liệu PDF...';
                const duLieuChuanBi = await taiLieu.taiPdfTruocKhiKy();
                if (duLieuChuanBi && typeof duLieuChuanBi === 'object') {
                    Object.assign(taiLieu, duLieuChuanBi);
                }
            }

            if (!taiLieu.pdfBase64 && !taiLieu.fileUrlTaiPdf && taiLieu.htmlNoiDung) {
                txtTienTrinh.innerText = prefix + 'Đang tạo tệp PDF chuẩn để ký số...';
                taiLieu.pdfBase64 = await taoPdfBase64TuHtml(taiLieu.htmlNoiDung, {
                    tenFile: taiLieu.tenFile,
                    khoGiay: taiLieu.khoGiay || 'landscape'
                });
            }

            let ketQuaKy = null;
            if (phuongThuc === 'VGCA_USB') {
                txtTienTrinh.innerText = prefix + 'Đang kết nối USB Token qua VGCA Sign Service...';
                const uploadUrl = tuyChon.vgcaUploadHandlerUrl || (typeof CAU_HINH_FRONTEND !== 'undefined' && CAU_HINH_FRONTEND.VGCA_UPLOAD_HANDLER_URL) || global.VGCA_UPLOAD_HANDLER_URL || '';
                const apiUrlVgca = tuyChon.apiUrl || layApiUrlMacDinh();
                ketQuaKy = await kyQuaVgcaUsbToken(taiLieu, uploadUrl, apiUrlVgca);
            } else {
                txtTienTrinh.innerText = prefix + 'Đã gửi yêu cầu ký số. Vui lòng xác nhận trên điện thoại...';
                const apiUrl = tuyChon.apiUrl || layApiUrlMacDinh();
                ketQuaKy = await kyQuaDichVuTuXa(phuongThuc, taiLieu, taiKhoanCa, apiUrl);
            }

            const cbLuu = typeof tuyChon.onSigned === 'function' ? tuyChon.onSigned : tuyChon.onSuccess;
            if (typeof cbLuu !== 'function') {
                throw new Error('Thiếu hàm lưu tệp đã ký (onSigned). Vui lòng tải lại trang (Ctrl+F5) để cập nhật SoDauBai.js mới nhất.');
            }
            txtTienTrinh.innerText = prefix + 'Đang lưu bản PDF đã ký lên Drive...';
            await cbLuu({
                phuongThuc: phuongThuc,
                taiKhoanKy: taiKhoanCa,
                taiLieu: taiLieu,
                ...ketQuaKy
            });
            trangThaiDaKy[idxMucTieu] = true;
            capNhatDropdownTrangThai();
        };

        const khoaNutKhiDangKy = (dangChay) => {
            btnThucHien.disabled = dangChay;
            if (btnKyTatCa) btnKyTatCa.disabled = dangChay;
            btnHuy.disabled = dangChay;
            if (selTaiLieu) selTaiLieu.disabled = dangChay;
            btnThucHien.classList.toggle('opacity-60', dangChay);
            btnThucHien.classList.toggle('cursor-wait', dangChay);
            if (btnKyTatCa) btnKyTatCa.classList.toggle('opacity-60', dangChay);
            boxTienTrinh.classList.toggle('hidden', !dangChay);
        };

        const layThongTinPhuongThuc = () => {
            const checkedRadio = modal.querySelector('input[name="kySoPhuongThuc"]:checked');
            const phuongThuc = checkedRadio ? checkedRadio.value : 'VGCA_USB';
            const taiKhoanCa = (modal.querySelector('#inpTaiKhoanKySo')?.value || '').trim();
            if (phuongThuc !== 'VGCA_USB' && !taiKhoanCa) {
                alert('⚠️ Vui lòng nhập Tài khoản / Số CCCD ký số từ xa.');
                modal.querySelector('#inpTaiKhoanKySo')?.focus();
                return null;
            }
            try {
                localStorage.setItem(STORAGE_KEY_METHOD, phuongThuc);
                if (taiKhoanCa) localStorage.setItem(STORAGE_KEY_USER_CA, taiKhoanCa);
            } catch (e) {}
            return { phuongThuc, taiKhoanCa };
        };

        btnThucHien.onclick = async () => {
            const info = layThongTinPhuongThuc();
            if (!info) return;
            const idxChon = parseInt(selTaiLieu.value, 10) || 0;
            khoaNutKhiDangKy(true);
            try {
                await thucThiKyMotTaiLieu(idxChon, info.phuongThuc, info.taiKhoanCa, '');
                const idxTiep = trangThaiDaKy.findIndex(v => !v);
                if (ds.length === 1 || idxTiep === -1) {
                    if (typeof tuyChon.onAllFinished === 'function') await tuyChon.onAllFinished();
                    modal.remove();
                } else {
                    selTaiLieu.value = String(idxTiep);
                    khoaNutKhiDangKy(false);
                }
            } catch (err) {
                alert('⚠️ Ký số không thành công:\n' + (err && err.message ? err.message : err));
                khoaNutKhiDangKy(false);
            }
        };

        if (btnKyTatCa) {
            btnKyTatCa.onclick = async () => {
                const info = layThongTinPhuongThuc();
                if (!info) return;
                const dsChuaKy = trangThaiDaKy.map((ok, i) => ok ? -1 : i).filter(i => i !== -1);
                if (dsChuaKy.length === 0) return modal.remove();
                khoaNutKhiDangKy(true);
                try {
                    for (let k = 0; k < dsChuaKy.length; k++) {
                        const idxLop = dsChuaKy[k];
                        selTaiLieu.value = String(idxLop);
                        await thucThiKyMotTaiLieu(idxLop, info.phuongThuc, info.taiKhoanCa, `Lớp ${k + 1}/${dsChuaKy.length}`);
                    }
                    if (typeof tuyChon.onAllFinished === 'function') await tuyChon.onAllFinished();
                    modal.remove();
                } catch (err) {
                    alert('⚠️ Quá trình ký nhiều lớp dừng lại:\n' + (err && err.message ? err.message : err));
                    khoaNutKhiDangKy(false);
                }
            };
        }
    }

    global.KySoTichHop = {
        DANH_SACH_PHUONG_THUC: DANH_SACH_PHUONG_THUC,
        moModalKySo: moModalKySoSDB,
        taoPdfBase64TuHtml: taoPdfBase64TuHtml,
        taoPdfBase64TuPdfMake: taoPdfBase64TuPdfMake
    };
    global.moModalKySoSDB = moModalKySoSDB;
})(window);
