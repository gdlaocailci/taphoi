(function () {
    let dangTraLoi = false;
    let tepDangChon = null; // { tenFile, mimeType, base64, noiDungText }
    let lichSuHoiThoai = [];

    // =========================================================================
    // 1. CSS TÙY CHỈNH CHO TRỢ LÝ AI (TƯƠNG THÍCH BOOTSTRAP 5, KHÔNG CẦN TAILWIND)
    // =========================================================================
    function chenCssTroLyAI() {
        if (document.getElementById('pgv-troly-ai-style')) return;
        const style = document.createElement('style');
        style.id = 'pgv-troly-ai-style';
        style.textContent = `
            #cumTroLyAINoiBo.pgv-ai-khong-quyen { display: none !important; }
            #cumTroLyAINoiBo {
                position: fixed;
                bottom: 105px;
                right: 26px;
                z-index: 10060;
                font-family: 'Segoe UI', Arial, sans-serif !important;
            }
            #btnMoTroLyAI {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                background: linear-gradient(135deg, #0b5394, #1e70b8);
                color: #fff;
                font-weight: 700;
                font-size: 13.5px;
                padding: 9px 16px;
                border-radius: 999px;
                border: 1px solid #93c5fd;
                box-shadow: 0 6px 18px rgba(11, 83, 148, 0.35);
                cursor: move;
                touch-action: none;
                user-select: none;
                transition: transform 0.2s ease, box-shadow 0.2s ease;
            }
            #btnMoTroLyAI:hover {
                transform: translateY(-2px);
                box-shadow: 0 8px 22px rgba(11, 83, 148, 0.45);
            }
            #hopChatTroLyAI {
                width: 400px;
                max-width: 94vw;
                height: 540px;
                max-height: 85vh;
                background: #fff;
                border: 1px solid #cbd5e1;
                border-radius: 16px;
                box-shadow: 0 16px 40px rgba(15, 23, 42, 0.25);
                display: flex;
                flex-direction: column;
                overflow: hidden;
            }
            #hopChatTroLyAI.pgv-ai-hidden,
            #btnMoTroLyAI.pgv-ai-hidden,
            #vungTepDinhKemAI.pgv-ai-hidden {
                display: none !important;
            }
            #hopChatTroLyAI.pgv-ai-fullscreen {
                position: fixed !important;
                top: 0 !important;
                left: 0 !important;
                right: 0 !important;
                bottom: 0 !important;
                width: 100vw !important;
                height: 100vh !important;
                max-width: 100vw !important;
                max-height: 100vh !important;
                border-radius: 0 !important;
                border: none !important;
                z-index: 10061 !important;
            }
            #headerHopChatAI {
                background: #0b5394;
                color: #fff;
                padding: 10px 14px;
                display: flex;
                align-items: center;
                justify-content: space-between;
                cursor: move;
                touch-action: none;
                user-select: none;
                flex-shrink: 0;
            }
            .pgv-ai-hdr-btn {
                background: transparent;
                border: none;
                color: #dbeafe;
                padding: 4px 7px;
                border-radius: 6px;
                cursor: pointer;
                line-height: 1;
                transition: background-color 0.15s, color 0.15s;
            }
            .pgv-ai-hdr-btn:hover {
                background: rgba(255, 255, 255, 0.16);
                color: #fff;
            }
            #noiDungChatAI {
                flex: 1 1 auto;
                padding: 12px;
                overflow-y: auto;
                background: #f8fafc;
                display: flex;
                flex-direction: column;
                gap: 10px;
                font-size: 13px;
            }
            .pgv-ai-welcome {
                background: #eff6ff;
                border: 1px solid #bfdbfe;
                color: #1e293b;
                padding: 10px 12px;
                border-radius: 12px;
                font-size: 12.5px;
                line-height: 1.5;
            }
            .pgv-ai-quick-bar {
                padding: 6px 10px;
                background: #f1f5f9;
                border-top: 1px solid #e2e8f0;
                display: flex;
                flex-wrap: wrap;
                gap: 6px;
                flex-shrink: 0;
            }
            .pgv-ai-quick-btn {
                font-size: 11.5px;
                font-weight: 600;
                padding: 4px 10px;
                border-radius: 999px;
                border: 1px solid #93c5fd;
                background: #fff;
                color: #0b5394;
                cursor: pointer;
                transition: all 0.15s;
            }
            .pgv-ai-quick-btn:hover {
                background: #0b5394;
                color: #fff;
                border-color: #0b5394;
            }
            .pgv-ai-msg-user {
                align-self: flex-end;
                max-width: 85%;
                background: #0b5394;
                color: #fff;
                padding: 9px 12px;
                border-radius: 12px 12px 2px 12px;
                font-size: 12.5px;
                white-space: pre-wrap;
                word-break: break-word;
            }
            .pgv-ai-msg-bot {
                align-self: flex-start;
                max-width: 92%;
                background: #fff;
                border: 1px solid #e2e8f0;
                color: #1e293b;
                padding: 10px 12px;
                border-radius: 12px 12px 12px 2px;
                font-size: 12.5px;
                line-height: 1.55;
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
                word-break: break-word;
            }
            #vungTepDinhKemAI {
                padding: 6px 12px;
                background: #eff6ff;
                border-top: 1px solid #bfdbfe;
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 12px;
                color: #1e3a8a;
                flex-shrink: 0;
            }
            #formGuiCauHoiAI {
                padding: 8px 10px;
                background: #fff;
                border-top: 1px solid #e2e8f0;
                flex-shrink: 0;
            }
            .pgv-ai-input-wrap {
                display: flex;
                align-items: flex-end;
                gap: 6px;
                background: #f1f5f9;
                border: 1px solid #cbd5e1;
                border-radius: 20px;
                padding: 5px 8px;
            }
            .pgv-ai-input-wrap:focus-within {
                border-color: #0b5394;
                background: #fff;
                box-shadow: 0 0 0 2px rgba(11, 83, 148, 0.15);
            }
            #inputCauHoiAI {
                flex: 1;
                border: none;
                background: transparent;
                outline: none;
                resize: none;
                font-size: 13px !important;
                line-height: 1.4;
                max-height: 110px;
                padding: 4px 2px;
                font-family: 'Segoe UI', Arial, sans-serif !important;
            }
            .pgv-ai-round-btn {
                width: 32px;
                height: 32px;
                border-radius: 50%;
                border: none;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                flex-shrink: 0;
            }
            #btnChonFileAI {
                background: transparent;
                color: #475569;
            }
            #btnChonFileAI:hover {
                background: #e2e8f0;
                color: #0b5394;
            }
            #btnGuiAI {
                background: #0b5394;
                color: #fff;
            }
            #btnGuiAI:hover:not(:disabled) {
                background: #1e70b8;
            }
            #btnGuiAI:disabled {
                opacity: 0.5;
                cursor: not-allowed;
            }
        `;
        document.head.appendChild(style);
    }

    // =========================================================================
    // 2. TRÍCH XUẤT TOÀN BỘ DỮ LIỆU UI (BAO GỒM VÙNG ẨN, CẮT DÒNG & CÁC TAB KHÁC)
    // =========================================================================
    function layTextSach(el) {
        if (!el) return '';
        const clone = el.cloneNode(true);
        clone.querySelectorAll('script, style').forEach(n => n.remove());
        return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    }

    function layGiaTriO(cell) {
        if (!cell) return '';
        const inputs = cell.querySelectorAll('input, select, textarea');
        if (inputs.length > 0) {
            const vals = Array.from(inputs).map(el => {
                if (el.tagName === 'SELECT') {
                    return (el.options[el.selectedIndex]?.text || el.value || '').trim();
                }
                if (el.type === 'checkbox' || el.type === 'radio') {
                    return el.checked ? (el.value || 'Đã chọn') : '';
                }
                return (el.value || '').trim();
            }).filter(Boolean);
            if (vals.length > 0) return vals.join(' ');
        }
        return layTextSach(cell);
    }

    function laPhanTuDangHien(el) {
        if (!el) return false;
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden';
    }

    function trichXuatBangTongQuat(container, tieuDe) {
        if (!container) return '';
        const blocks = [];
        const tables = Array.from(container.querySelectorAll('table'));

        if (tables.length > 0) {
            tables.forEach((tbl, idx) => {
                const rows = Array.from(tbl.querySelectorAll('tr'));
                const lines = rows.map(tr => {
                    const cells = Array.from(tr.querySelectorAll('th, td'));
                    const vals = cells.map(c => layGiaTriO(c) || '-');
                    return vals.some(v => v !== '-') ? vals.join(' | ') : '';
                }).filter(Boolean);

                if (lines.length > 0) {
                    blocks.push(`[Bảng ${idx + 1}]\n${lines.join('\n')}`);
                }
            });
        }

        const noiDungBang = blocks.join('\n\n');
        const vanBanBoSung = noiDungBang || layTextSach(container);
        if (!vanBanBoSung || vanBanBoSung.includes('Đang tải dữ liệu...')) return '';
        return `MÀN HÌNH: ${tieuDe}\n${vanBanBoSung}`.slice(0, 45000);
    }

    function trichXuatTabNhiemVu(pane) {
        const tenGv = layTextSach(document.getElementById('chuTenGv'));
        const chucVu = layTextSach(document.getElementById('chuChucVu'));
        const namHoc = layTextSach(document.getElementById('chuNamHoc'));
        const thang = layTextSach(document.getElementById('chuThoiGian'));
        const trangThai = layTextSach(document.getElementById('chuTrangThai'));
        const ketQua = layTextSach(document.getElementById('chuKqHthi'));
        const ngayNghi = document.getElementById('nhapSngayNghi')?.value || '0';
        const lyDoNghi = document.getElementById('nhapLdoNghi')?.value?.trim() || '';
        const diemThuong = document.getElementById('nhapDiemThuong')?.value || '0';
        const baoCao = document.getElementById('nhapBcao')?.value?.trim() || '';
        const yKien = document.getElementById('nhapYkien')?.value?.trim() || '';

        let dsTepMinhChung = '';
        if (Array.isArray(window.tepdinhkBcao) && window.tepdinhkBcao.length > 0) {
            dsTepMinhChung = window.tepdinhkBcao
                .map((t, i) => `- Minh chứng ${i + 1}: ${t.tentep} (${t.duongd})`)
                .join('\n');
        }

        let nguCanh = [
            `MÀN HÌNH: Phiếu giao việc & Tự đánh giá cá nhân`,
            `- Cán bộ: ${tenGv} | Chức vụ: ${chucVu}`,
            `- Thời gian: ${thang} - Năm học: ${namHoc}`,
            `- Trạng thái: ${trangThai} | Kết quả tự đánh giá: ${ketQua}`,
            `- Số ngày nghỉ: ${ngayNghi}${lyDoNghi ? ` (Lý do: ${lyDoNghi})` : ''} | Điểm thưởng: ${diemThuong}`,
            baoCao ? `\n[Nội dung báo cáo cá nhân]\n${baoCao}` : '\n[Nội dung báo cáo cá nhân]\n(Chưa nhập báo cáo)',
            dsTepMinhChung ? `\n[Danh sách tệp minh chứng đính kèm]\n${dsTepMinhChung}` : '',
            yKien ? `\n[Ý kiến / Kiến nghị]\n${yKien}` : ''
        ].filter(Boolean).join('\n');

        const bangNhiemVu = trichXuatBangTongQuat(pane, 'Bảng tiêu chí & nhiệm vụ cá nhân');
        return `${nguCanh}\n\n${bangNhiemVu}`.slice(0, 50000);
    }

    function trichXuatTabBaoCao(pane) {
        const namHoc = document.getElementById('locNamBcao')?.value || '';
        const bang = document.getElementById('bangBcao');
        if (!bang) return trichXuatBangTongQuat(pane, 'Tổng hợp báo cáo');

        const headers = Array.from(bang.querySelectorAll('thead th')).map(th => layTextSach(th));
        const rows = Array.from(bang.querySelectorAll('tbody tr')).map(tr => {
            const cells = Array.from(tr.querySelectorAll('td'));
            if (cells.length === 0) return '';
            const dongVals = cells.map((td, idx) => {
                const badge = layTextSach(td.querySelector('.pgv-bcao-diem-badge'));
                const ndEl = td.querySelector('.ndYk');
                const links = Array.from(td.querySelectorAll('a[onclick*="moKhungXemTep"]')).map(a => {
                    const m = (a.getAttribute('onclick') || '').match(/moKhungXemTep\(['"]([^'"]+)['"]\)/);
                    return m ? `${layTextSach(a)}: ${m[1]}` : layTextSach(a);
                });
                let txt = ndEl ? layTextSach(ndEl) : layTextSach(td);
                let kq = txt || '-';
                if (badge && !kq.includes(badge)) kq = `[${badge}] ${kq}`;
                if (links.length > 0 && !kq.includes('http')) kq += ` (${links.join('; ')})`;
                return `${headers[idx] || `Cột ${idx + 1}`}: ${kq}`;
            });
            return dongVals.join(' | ');
        }).filter(Boolean);

        if (rows.length === 0 || rows.every(r => r.includes('Đang tải dữ liệu'))) return '';
        return `MÀN HÌNH: Tổng hợp báo cáo (Năm học: ${namHoc})\n${rows.join('\n')}`.slice(0, 50000);
    }

    function layThongTinMinhChungDangMo() {
        const modal = document.getElementById('modal_xem_tep');
        if (modal && laPhanTuDangHien(modal) && typeof urlTepXemTruocHienTai === 'string' && urlTepXemTruocHienTai.trim() !== '') {
            return urlTepXemTruocHienTai.trim();
        }
        return '';
    }

    function layNguCanhTrangHienTai() {
        let phanMoRong = '';
        const urlMinhChung = layThongTinMinhChungDangMo();
        if (urlMinhChung) {
            phanMoRong = `[CỬA SỔ XEM TRƯỚC MINH CHỨNG ĐANG MỞ]\nĐường dẫn tệp minh chứng đang mở: ${urlMinhChung}\n(Hệ thống máy chủ sẽ đọc trực tiếp nội dung tệp minh chứng này nếu có thể).\n\n`;
        }

        const panes = [
            { id: 'khuNhiemVu', ten: 'Nhiệm vụ & Tự đánh giá', fn: trichXuatTabNhiemVu },
            { id: 'khuBaoCao', ten: 'Tổng hợp báo cáo', fn: trichXuatTabBaoCao },
            { id: 'khuTongHop', ten: 'Tổng hợp kết quả' },
            { id: 'khuGiaoViecChinh', ten: 'Giao việc' },
            { id: 'khuNghi', ten: 'Theo dõi ngày nghỉ' },
            { id: 'khuYkien', ten: 'Tổng hợp ý kiến' },
            { id: 'khuYkienGiamSat', ten: 'Ý kiến lãnh đạo & giám sát' },
            { id: 'khuNhacBaoCao', ten: 'Danh sách nhắc báo cáo' },
            { id: 'khuTieuChi', ten: 'Tiêu chí đánh giá Giáo viên' },
            { id: 'khuTieuChiNV', ten: 'Tiêu chí đánh giá Nhân viên' },
            { id: 'khuTieuChiQL', ten: 'Tiêu chí đánh giá Quản lý' }
        ];

        let tabDangMoText = '';
        const cacTabAn = [];

        for (const p of panes) {
            const el = document.getElementById(p.id);
            if (!el || !el.innerHTML.trim()) continue;
            const dangActive = el.classList.contains('active') && laPhanTuDangHien(el);
            const noiDung = p.fn ? p.fn(el) : trichXuatBangTongQuat(el, p.ten);
            if (!noiDung || !noiDung.trim()) continue;

            if (dangActive) {
                tabDangMoText = `=== [TAB ĐANG MỞ TRÊN MÀN HÌNH: ${p.ten}] ===\n${noiDung}`;
            } else {
                cacTabAn.push(`=== [TAB ĐANG ẨN TRONG HỆ THỐNG: ${p.ten}] ===\n${noiDung.slice(0, 12000)}`);
            }
        }

        const ketQua = [phanMoRong + tabDangMoText, ...cacTabAn].filter(Boolean).join('\n\n');
        return (ketQua || 'MÀN HÌNH: Hệ thống Đánh giá hiệu quả công việc (Phiếu giao việc).').slice(0, 85000);
    }

    // =========================================================================
    // 3. ĐỌC TỆP ĐÍNH KÈM (EXCEL, PDF, ẢNH, TXT, CSV)
    // =========================================================================
    async function docTepDinhKem(file) {
        const gioiHanMB = 4;
        if (file.size > gioiHanMB * 1024 * 1024) {
            throw new Error(`Tệp vượt quá ${gioiHanMB}MB. Vui lòng chọn tệp nhỏ hơn.`);
        }
        const tenLower = file.name.toLowerCase();

        if (tenLower.endsWith('.xlsx') || tenLower.endsWith('.xls')) {
            if (typeof XLSX === 'undefined') throw new Error('Thư viện đọc Excel chưa sẵn sàng.');
            const buffer = await file.arrayBuffer();
            const wb = XLSX.read(buffer, { type: 'array' });
            const ketQuaSheet = wb.SheetNames.map(tenSheet => `[Sheet: ${tenSheet}]\n${XLSX.utils.sheet_to_csv(wb.Sheets[tenSheet])}`).join('\n\n');
            return { tenFile: file.name, noiDungText: ketQuaSheet.slice(0, 25000) };
        }

        if (tenLower.endsWith('.txt') || tenLower.endsWith('.csv') || tenLower.endsWith('.json')) {
            const text = await file.text();
            return { tenFile: file.name, noiDungText: text.slice(0, 25000) };
        }

        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => {
                const base64 = String(reader.result || '').split(',')[1] || '';
                const mimeType = file.type || (tenLower.endsWith('.pdf') ? 'application/pdf' : 'image/png');
                resolve({ tenFile: file.name, mimeType, base64 });
            };
            reader.onerror = () => reject(new Error('Không đọc được tệp đã chọn.'));
            reader.readAsDataURL(file);
        });
    }

    // =========================================================================
    // 4. GIAO DIỆN & TƯƠNG TÁC HỘP CHAT TRỢ LÝ AI
    // =========================================================================
    function taoGiaoDienTroLyAI() {
        if (document.getElementById('cumTroLyAINoiBo')) return;
        chenCssTroLyAI();

        const wrapper = document.createElement('div');
        wrapper.id = 'cumTroLyAINoiBo';
        // Mặc định ẩn; chỉ hiện khi đã đăng nhập và có quyền (window.PGV_CO_TRO_LY_AI)
        if (window.PGV_CO_TRO_LY_AI !== true) wrapper.classList.add('pgv-ai-khong-quyen');
        wrapper.innerHTML = `
            <button id="btnMoTroLyAI" type="button" title="Bấm để mở hoặc kéo thả để di chuyển">
                <i class="bi bi-stars" style="font-size: 16px;"></i>
                <span>Trợ lý Gemini</span>
            </button>

            <div id="hopChatTroLyAI" class="pgv-ai-hidden">
                <div id="headerHopChatAI" title="Kéo để di chuyển khung">
                    <div style="min-width: 0; padding-right: 8px;">
                        <div style="font-weight: 700; font-size: 13.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Trợ lý Phân tích Minh chứng</div>
                        <div style="font-size: 11px; color: #bfdbfe; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">Đọc màn hình &amp; đối chiếu bộ tiêu chí</div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 4px; flex-shrink: 0;">
                        <button id="btnMoiHoiThoaiAI" type="button" title="Cuộc trò chuyện mới" class="pgv-ai-hdr-btn">
                            <i class="bi bi-plus-lg"></i>
                        </button>
                        <button id="btnToanManHinhAI" type="button" title="Giãn toàn màn hình" class="pgv-ai-hdr-btn">
                            <i id="iconToanManHinhAI" class="bi bi-arrows-fullscreen"></i>
                        </button>
                        <button id="btnDongTroLyAI" type="button" title="Đóng khung chat" class="pgv-ai-hdr-btn" style="font-size: 18px; line-height: 1;">&times;</button>
                    </div>
                </div>

                <div id="noiDungChatAI">
                    <div class="pgv-ai-welcome">
                        Xin chào! Tôi có thể <b>đọc toàn bộ dữ liệu trên màn hình (kể cả vùng ẩn/thu gọn và các tab khác)</b>, đọc trực tiếp <b>tệp minh chứng đang xem trước</b> và đối chiếu với <b>bộ tiêu chí đánh giá</b> của nhà trường. Bạn cũng có thể dán ảnh (Ctrl+V) hoặc đính kèm file PDF/Excel/Ảnh.
                    </div>
                </div>

                <div class="pgv-ai-quick-bar">
                    <button type="button" class="pgv-ai-quick-btn" data-prompt="Hãy đọc dữ liệu trên màn hình và đối chiếu minh chứng với bộ tiêu chí xem đã đảm bảo chưa? Chỉ rõ điểm đạt, điểm còn thiếu hoặc chưa rõ.">
                        <i class="bi bi-check2-square me-1"></i>Phân tích minh chứng &amp; tiêu chí
                    </button>
                    <button type="button" class="pgv-ai-quick-btn" data-prompt="Tóm tắt nhanh tình hình nộp báo cáo và điểm số nổi bật trên màn hình hiện tại.">
                        <i class="bi bi-bar-chart-line me-1"></i>Tóm tắt màn hình
                    </button>
                </div>

                <div id="vungTepDinhKemAI" class="pgv-ai-hidden">
                    <span id="tenTepDinhKemAI" style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-weight: 600;"></span>
                    <button id="btnXoaTepAI" type="button" style="background: none; border: none; color: #dc2626; font-weight: 700; cursor: pointer; margin-left: 8px;">&times;</button>
                </div>

                <form id="formGuiCauHoiAI">
                    <input id="inputFileAI" type="file" accept=".pdf,.xlsx,.xls,.csv,.txt,.png,.jpg,.jpeg,.webp" style="display: none;">
                    <div class="pgv-ai-input-wrap">
                        <button id="btnChonFileAI" type="button" title="Đính kèm tệp (Excel, PDF, Ảnh, TXT)" class="pgv-ai-round-btn">
                            <i class="bi bi-paperclip" style="font-size: 16px;"></i>
                        </button>
                        <textarea id="inputCauHoiAI" rows="1" placeholder="Đặt câu hỏi hoặc dán ảnh minh chứng..."></textarea>
                        <button id="btnGuiAI" type="submit" title="Gửi câu hỏi" class="pgv-ai-round-btn">
                            <i class="bi bi-send-fill" style="font-size: 13px;"></i>
                        </button>
                    </div>
                </form>
            </div>
        `;
        document.body.appendChild(wrapper);

        const btnMo = document.getElementById('btnMoTroLyAI');
        const btnDong = document.getElementById('btnDongTroLyAI');
        const hopChat = document.getElementById('hopChatTroLyAI');
        const headerHopChat = document.getElementById('headerHopChatAI');
        const btnToanManHinh = document.getElementById('btnToanManHinhAI');
        const iconToanManHinh = document.getElementById('iconToanManHinhAI');
        const form = document.getElementById('formGuiCauHoiAI');
        const input = document.getElementById('inputCauHoiAI');
        const khungTin = document.getElementById('noiDungChatAI');
        const inputFile = document.getElementById('inputFileAI');
        const btnChonFile = document.getElementById('btnChonFileAI');
        const vungTep = document.getElementById('vungTepDinhKemAI');
        const tenTep = document.getElementById('tenTepDinhKemAI');
        const btnXoaTep = document.getElementById('btnXoaTepAI');
        const btnMoiHoiThoai = document.getElementById('btnMoiHoiThoaiAI');

        function tuDongGianOInput() {
            input.style.height = 'auto';
            input.style.height = `${Math.min(input.scrollHeight, 110)}px`;
        }
        input.addEventListener('input', tuDongGianOInput);

        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
                e.preventDefault();
                if (typeof form.requestSubmit === 'function') form.requestSubmit();
                else document.getElementById('btnGuiAI')?.click();
            }
        });

        input.addEventListener('paste', async (e) => {
            const items = Array.from(e.clipboardData?.items || []);
            const imgItem = items.find(it => it.type && it.type.startsWith('image/'));
            if (imgItem) {
                e.preventDefault();
                const blob = imgItem.getAsFile();
                if (!blob) return;
                const ext = (blob.type.split('/')[1] || 'png').replace(/[^a-z0-9]/gi, '');
                const file = new File([blob], `anh_dan_${Date.now()}.${ext}`, { type: blob.type || 'image/png' });
                try {
                    tepDangChon = await docTepDinhKem(file);
                    tenTep.textContent = `📎 ${tepDangChon.tenFile}`;
                    vungTep.classList.remove('pgv-ai-hidden');
                    input.focus();
                } catch (err) {
                    alert(err.message || 'Không thể đọc ảnh vừa dán.');
                }
                return;
            }
            setTimeout(tuDongGianOInput, 0);
        });

        wrapper.querySelectorAll('.pgv-ai-quick-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                if (dangTraLoi) return;
                input.value = btn.getAttribute('data-prompt') || '';
                tuDongGianOInput();
                if (typeof form.requestSubmit === 'function') form.requestSubmit();
                else document.getElementById('btnGuiAI')?.click();
            });
        });

        let vuaKeoXong = false;
        let dangToanManHinh = false;
        function kepViTri(left, top, el) {
            const r = el.getBoundingClientRect();
            return {
                left: Math.min(Math.max(8, left), Math.max(8, window.innerWidth - (r.width || 150) - 8)),
                top: Math.min(Math.max(8, top), Math.max(8, window.innerHeight - (r.height || 44) - 8))
            };
        }
        function apDungViTri(left, top) {
            wrapper.style.right = 'auto';
            wrapper.style.bottom = 'auto';
            wrapper.style.left = `${left}px`;
            wrapper.style.top = `${top}px`;
        }

        function kichHoatKeo(handleEl, isHeader) {
            let dangNhan = false, daKeo = false, sx = 0, sy = 0, sl = 0, st = 0, pid = null;
            handleEl.addEventListener('pointerdown', (e) => {
                if (isHeader && (dangToanManHinh || e.target.closest('button'))) return;
                if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
                const r = wrapper.getBoundingClientRect();
                dangNhan = true; daKeo = false; pid = e.pointerId;
                sx = e.clientX; sy = e.clientY; sl = r.left; st = r.top;
                try { handleEl.setPointerCapture(e.pointerId); } catch (_) {}
            });
            handleEl.addEventListener('pointermove', (e) => {
                if (!dangNhan || e.pointerId !== pid) return;
                const dx = e.clientX - sx, dy = e.clientY - sy;
                if (!daKeo && Math.hypot(dx, dy) > 5) daKeo = true;
                if (!daKeo) return;
                const pos = kepViTri(sl + dx, st + dy, wrapper);
                apDungViTri(pos.left, pos.top);
            });
            function ketThuc(e) {
                if (!dangNhan || e.pointerId !== pid) return;
                dangNhan = false;
                try { handleEl.releasePointerCapture(e.pointerId); } catch (_) {}
                if (daKeo && !isHeader) {
                    vuaKeoXong = true;
                    setTimeout(() => { vuaKeoXong = false; }, 120);
                }
                pid = null;
            }
            handleEl.addEventListener('pointerup', ketThuc);
            handleEl.addEventListener('pointercancel', ketThuc);
        }
        kichHoatKeo(btnMo, false);
        kichHoatKeo(headerHopChat, true);

        btnToanManHinh.addEventListener('click', () => {
            dangToanManHinh = !dangToanManHinh;
            hopChat.classList.toggle('pgv-ai-fullscreen', dangToanManHinh);
            iconToanManHinh.className = dangToanManHinh ? 'bi bi-fullscreen-exit' : 'bi bi-arrows-fullscreen';
            btnToanManHinh.title = dangToanManHinh ? 'Thu nhỏ khung chat' : 'Giãn toàn màn hình';
            khungTin.scrollTop = khungTin.scrollHeight;
            input.focus();
        });

        btnMo.addEventListener('click', () => {
            if (vuaKeoXong) return;
            btnMo.classList.add('pgv-ai-hidden');
            hopChat.classList.remove('pgv-ai-hidden');
            if (wrapper.style.left && wrapper.style.top) {
                const pos = kepViTri(parseFloat(wrapper.style.left) || 8, parseFloat(wrapper.style.top) || 8, wrapper);
                apDungViTri(pos.left, pos.top);
            }
            input.focus();
        });

        btnDong.addEventListener('click', () => {
            if (dangToanManHinh) {
                dangToanManHinh = false;
                hopChat.classList.remove('pgv-ai-fullscreen');
                iconToanManHinh.className = 'bi bi-arrows-fullscreen';
            }
            hopChat.classList.add('pgv-ai-hidden');
            btnMo.classList.remove('pgv-ai-hidden');
        });

        btnChonFile.addEventListener('click', () => inputFile.click());
        btnXoaTep.addEventListener('click', () => {
            tepDangChon = null;
            inputFile.value = '';
            vungTep.classList.add('pgv-ai-hidden');
        });

        btnMoiHoiThoai.addEventListener('click', () => {
            if (dangTraLoi) return;
            lichSuHoiThoai = [];
            tepDangChon = null;
            inputFile.value = '';
            vungTep.classList.add('pgv-ai-hidden');
            khungTin.innerHTML = `<div class="pgv-ai-welcome">Đã bắt đầu cuộc trò chuyện mới! Hãy đặt câu hỏi hoặc bấm <b>Phân tích minh chứng &amp; tiêu chí</b> để AI kiểm tra màn hình hiện tại.</div>`;
            input.focus();
        });

        inputFile.addEventListener('change', async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
                tepDangChon = await docTepDinhKem(file);
                tenTep.textContent = `📎 ${tepDangChon.tenFile}`;
                vungTep.classList.remove('pgv-ai-hidden');
                input.focus();
            } catch (err) {
                alert(err.message || 'Không thể đọc tệp này.');
                inputFile.value = '';
            }
        });

        function lamSachKyHieuKyThuat(vanBan) {
            return String(vanBan || '')
                .replace(/\$\\rightarrow\$|\\rightarrow/g, '→')
                .replace(/\$\\leftarrow\$|\\leftarrow/g, '←')
                .replace(/\$\\leftrightarrow\$|\\leftrightarrow/g, '↔')
                .replace(/\$\\Rightarrow\$|\\Rightarrow/g, '⇒')
                .replace(/\$\\geq?\$|\\geq?/g, '≥')
                .replace(/\$\\leq?\$|\\leq?/g, '≤')
                .replace(/\$\\times\$|\\times/g, '×')
                .replace(/\$\\approx\$|\\approx/g, '≈')
                .replace(/\$\\neq\$|\\neq/g, '≠')
                .replace(/\$([^$\n]{1,40})\$/g, '$1');
        }

        function dinhDangTraLoiDep(vanBan) {
            vanBan = lamSachKyHieuKyThuat(vanBan);
            let safe = String(vanBan || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
            return safe.split('\n').map(line => {
                let s = line.trim();
                if (!s) return '<div style="height: 6px;"></div>';
                if (/^#{1,6}\s+/.test(s)) {
                    s = s.replace(/^#{1,6}\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1');
                    return `<div style="font-weight: 700; color: #0b5394; font-size: 13px; margin-top: 6px;">${s}</div>`;
                }
                const fmt = txt => txt
                    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
                    .replace(/(^|[^\*])\*([^\*\n]+?)\*(?!\*)/g, '$1<em>$2</em>');
                if (/^[\*\-]\s+/.test(s)) {
                    return `<div style="display: flex; gap: 6px; padding-left: 4px;"><span style="color: #0b5394; font-weight: 700;">•</span><span style="flex: 1;">${fmt(s.replace(/^[\*\-]\s+/, ''))}</span></div>`;
                }
                return `<div>${fmt(s)}</div>`;
            }).join('');
        }

        function themTinNhan(vaiTro, noiDung) {
            const div = document.createElement('div');
            div.className = vaiTro === 'user' ? 'pgv-ai-msg-user' : 'pgv-ai-msg-bot';
            if (vaiTro === 'user') {
                div.textContent = noiDung;
            } else {
                const ndEl = document.createElement('div');
                ndEl.innerHTML = dinhDangTraLoiDep(noiDung);
                const footerEl = document.createElement('div');
                footerEl.style.cssText = 'display: none; margin-top: 6px; padding-top: 4px; border-top: 1px solid #f1f5f9; text-align: right;';
                const btnCopy = document.createElement('button');
                btnCopy.type = 'button';
                btnCopy.style.cssText = 'background: none; border: none; color: #64748b; font-size: 11px; cursor: pointer; padding: 2px 6px; border-radius: 4px;';
                btnCopy.innerHTML = '<i class="bi bi-clipboard me-1"></i>Sao chép';
                btnCopy.addEventListener('click', () => {
                    navigator.clipboard?.writeText(div._rawText || ndEl.innerText || '').then(() => {
                        btnCopy.innerHTML = '<i class="bi bi-check2 me-1 text-success"></i>Đã chép';
                        setTimeout(() => { btnCopy.innerHTML = '<i class="bi bi-clipboard me-1"></i>Sao chép'; }, 1500);
                    });
                });
                footerEl.appendChild(btnCopy);
                div.appendChild(ndEl);
                div.appendChild(footerEl);
                div._ndEl = ndEl;
                div._footerEl = footerEl;
                div._rawText = lamSachKyHieuKyThuat(noiDung);
            }
            khungTin.appendChild(div);
            khungTin.scrollTop = khungTin.scrollHeight;
            return div;
        }

        function capNhatTraLoi(div, noiDung, choCopy, dinhDang) {
            if (!div._ndEl) { div.textContent = String(noiDung || ''); return; }
            div._ndEl.innerHTML = dinhDang ? dinhDangTraLoiDep(noiDung) : String(noiDung || '');
            div._rawText = lamSachKyHieuKyThuat(noiDung);
            if (div._footerEl) div._footerEl.style.display = (choCopy && div._rawText.trim()) ? 'block' : 'none';
        }

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const cauHoi = input.value.trim();
            if ((!cauHoi && !tepDangChon) || dangTraLoi) return;

            if (typeof window.khachApi === 'undefined' || typeof window.khachApi.hoiTroLyAi !== 'function') {
                themTinNhan('assistant', 'Chưa tìm thấy hàm kết nối API trợ lý AI trong index.html.');
                return;
            }

            const tepGui = tepDangChon;
            const nhanUser = tepGui ? `${cauHoi || 'Phân tích tệp đính kèm'}\n[📎 ${tepGui.tenFile}]` : cauHoi;

            input.value = '';
            tuDongGianOInput();
            tepDangChon = null;
            inputFile.value = '';
            vungTep.classList.add('pgv-ai-hidden');

            themTinNhan('user', nhanUser);
            const oTraLoi = themTinNhan('assistant', 'Đang đọc dữ liệu màn hình, tiêu chí và minh chứng...');
            dangTraLoi = true;
            document.getElementById('btnGuiAI').disabled = true;

            const lichSuGanDay = lichSuHoiThoai.slice(-12);
            const nguCanhGui = layNguCanhTrangHienTai();

            window.khachApi.hoiTroLyAi({
                cauHoi: cauHoi,
                nguCanh: nguCanhGui,
                lichSuHoiThoai: lichSuGanDay,
                tepDinhKem: tepGui,
                urlMinhChung: layThongTinMinhChungDangMo()
            }, function (kq) {
                dangTraLoi = false;
                document.getElementById('btnGuiAI').disabled = false;
                const traLoi = (kq && (kq.traLoi || kq.tra_loi)) ? (kq.traLoi || kq.tra_loi) : '';
                if (traLoi) {
                    capNhatTraLoi(oTraLoi, traLoi, true, true);
                    lichSuHoiThoai.push({ vaiTro: 'user', noiDung: nhanUser });
                    lichSuHoiThoai.push({ vaiTro: 'assistant', noiDung: String(traLoi) });
                    if (lichSuHoiThoai.length > 20) lichSuHoiThoai = lichSuHoiThoai.slice(-20);
                } else {
                    capNhatTraLoi(oTraLoi, 'Không nhận được phản hồi hợp lệ từ máy chủ.', false, false);
                }
                khungTin.scrollTop = khungTin.scrollHeight;
                input.focus();
            }, function (loi) {
                dangTraLoi = false;
                document.getElementById('btnGuiAI').disabled = false;
                capNhatTraLoi(oTraLoi, 'Lỗi: ' + (loi && loi.message ? loi.message : String(loi)), false, false);
                khungTin.scrollTop = khungTin.scrollHeight;
                input.focus();
            });
        });
    }

    // Cập nhật ẩn/hiện theo quyền (gọi sau khi tải xong quyền người dùng)
    window.pgvCapNhatTroLyAI = function () {
        var el = document.getElementById('cumTroLyAINoiBo');
        if (!el) return;
        var coQuyen = window.PGV_CO_TRO_LY_AI === true;
        el.classList.toggle('pgv-ai-khong-quyen', !coQuyen);
        if (!coQuyen) { var hop = document.getElementById('hopChatTroLyAI'); if (hop) hop.classList.add('pgv-ai-hidden'); }
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', taoGiaoDienTroLyAI);
    } else {
        taoGiaoDienTroLyAI();
    }
})();
