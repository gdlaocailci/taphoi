# DamBaoChatLuong_TaPhoi

Phần mềm tự đánh giá chất lượng giáo dục và quản lý hồ sơ công nhận trường đạt chuẩn quốc gia theo **Thông tư số 57/2026/TT-BGDĐT** (cấp tiểu học và THCS).

## Cấu trúc

| Tệp | Vai trò |
|---|---|
| `index.html`, `style.css`, `app.js`, `api.js` | Giao diện web (chạy trên GitHub Pages hoặc máy chủ tĩnh) |
| `ketnoi.js` | Cấu hình: Google Client ID, URL Web App. Không ghi mật khẩu, mã PIN, danh sách email (kho công khai) |
| `danh_muc_tt57.json` | 15 tiêu chí Phụ lục II (chép nguyên văn), minh chứng gợi ý, dữ liệu định lượng chính, yêu cầu thành phần |
| `hannop.js` | Hạn nộp minh chứng theo tiêu chí: nhãn màu, khung cảnh báo đầu trang, bảng đặt hạn (tab Tổng quan) |
| `goi_y_minh_chung.js`, `nhapmc.js` | Gợi ý tên minh chứng bổ sung theo tiêu chí; hộp chọn nhanh và hướng dẫn từng ô ở Kho minh chứng |
| `soanthao.js`, `baocao.js` | Trợ lý soạn thảo: khung mô tả hiện trạng, kiểm tra trích dẫn mã minh chứng, Báo cáo tự đánh giá theo Mẫu số 1 Phụ lục V |

## Triển khai

1. Bằng tài khoản Google của nhà trường, tạo bảng tính mới; mở Tiện ích mở rộng > Apps Script; tạo 4 tệp `Code.gs`, `Api.gs`, `DanhMuc.gs`, `Sidebar.html` (mã máy chủ không còn lưu trong kho này; bản gốc nằm trong Apps Script của bảng tính nhà trường, khôi phục được từ lịch sử kho nếu cần).
2. Tải lại bảng tính, chọn trình đơn **Kiểm định TT57 > Cài đặt lần đầu**. Điền trang `CAU_HINH` (tên trường, ID sổ điện tử, `GOOGLE_CLIENT_ID`), trang `PHAN_QUYEN` (email, vai trò, tiêu chí phân công). Chọn **Khai báo năm học** cho năm hiện hành và các năm học trước cần nhập bổ sung.
3. Trong Apps Script: Triển khai > Tùy chọn triển khai mới > Ứng dụng web; Thực thi với tư cách: Tôi; Ai có quyền truy cập: Bất kỳ ai. Sao chép URL `/exec` vào `WEB_APP_URL` trong `ketnoi.js`.
4. Trong Google Cloud Console, thêm địa chỉ trang web (ví dụ `https://gdlaocailci.github.io`) vào "Authorized JavaScript origins" của OAuth Client ID.

Lưu ý: mã Apps Script phải tạo **từ bảng tính** (Tiện ích mở rộng > Apps Script), không tạo riêng ở script.google.com. Khi chạy "Cài đặt lần đầu", ID bảng tính được lưu vào Thuộc tính tập lệnh `SPREADSHEET_ID` để Web App luôn đọc đúng bảng tính. Sau khi sửa mã, cần Triển khai > Quản lý bản triển khai > Sửa > Phiên bản mới để Web App nhận mã mới (URL giữ nguyên).

Máy chủ xác thực từng yêu cầu bằng ID token Google và phân quyền theo trang `PHAN_QUYEN`; chỉ đọc sổ điện tử của nhà trường, không ghi.

**Tốc độ.** Khi mở trang sau đăng nhập, web gọi máy chủ một lần (`khoiDong`) thay cho 6 lần; sau khi lưu phiếu chấm, nộp/sửa/duyệt minh chứng, phân quyền, hạn nộp, máy chủ trả luôn dữ liệu mới nên web không phải tải lại. Trong một yêu cầu, máy chủ chỉ mở bảng tính một lần; trang `CAU_HINH` và `PHAN_QUYEN` được nhớ tạm tối đa 2 phút, xóa ngay khi phần mềm ghi vào hai trang này hoặc khi sửa tay trên bảng tính (hàm `onEdit`, cần mã gắn với bảng tính). Ảnh chụp lớn hơn 1,5 MB được thu nhỏ (cạnh dài 2400 px, JPG) trước khi tải lên, trừ khi bỏ chọn ô "Tự giảm dung lượng ảnh". Thời gian từng lần gọi máy chủ hiện trong Console của trình duyệt (F12), dòng `[Tốc độ]`.

**Đăng nhập một lần (SSO).** Lần đầu bấm nút Google để đăng nhập; máy chủ cấp một mã phiên của phần mềm (mặc định 30 ngày, đổi bằng dòng `PHIEN_SO_NGAY` | `7` ở trang `CAU_HINH`, từ 1 đến 90) lưu trên máy, nên mở lại trang hay mở trong cửa sổ web của ứng dụng khác đều vào ngay, không cần Google tự đăng nhập. Máy chủ chỉ lưu mã đã băm (Thuộc tính tập lệnh, khóa `ph_...`) và mỗi lần gọi vẫn kiểm tra `PHAN_QUYEN`, `SSO_TEN_MIEN` như cũ: xóa một người khỏi `PHAN_QUYEN` là người đó hết vào được ngay. Bấm "Đăng xuất" thì hủy mã phiên. Cần buộc mọi người đăng nhập lại (ví dụ mất máy): chạy hàm `huyTatCaPhienDangNhap` trong trình soạn thảo Apps Script. Máy chủ cũ chưa có mã phiên thì web dùng phiên Google (khoảng 1 giờ, tự gia hạn) như trước. Tắt tính năng: `TU_DONG_DANG_NHAP: false` trong `ketnoi.js`. Chỉ nhận tài khoản của tổ chức (Google Workspace): thêm dòng `SSO_TEN_MIEN` | `tentruong.edu.vn` vào trang `CAU_HINH` (nhiều tên miền cách nhau dấu phẩy, để trống là như cũ); máy chủ kiểm tra mục tên miền do Google ký, tài khoản `ADMIN_EMAIL` luôn được vào.

**Không mở được cửa sổ đăng nhập Google** (thường gặp khi mở trang trong cửa sổ web của một ứng dụng): bấm dòng "Không mở được cửa sổ đăng nhập?" dưới nút Google, trang sẽ chuyển hẳn sang Google rồi quay về. Cần thêm một lần trong Google Cloud Console, mục OAuth Client ID, phần "Authorized redirect URIs": `https://gdlaocailci.github.io/taphoi/DamBaoChatLuong_TaPhoi/` (đúng như địa chỉ trang, có dấu `/` cuối).

## Danh mục lựa chọn minh chứng theo đặc thù đơn vị

- Mỗi tiêu chí trong `danh_muc_tt57.json` có trường `luaChonMinhChung`: tên minh chứng, các ý yêu cầu đáp ứng (1a = Mức 1 ý a), cấp, đặc thù đơn vị phù hợp, dạng minh chứng, nguồn.
- Nguồn "Thông tư" là gợi ý nguyên văn Phụ lục II; nguồn "Đề xuất" là minh chứng bổ sung để tham khảo, không phải quy định.
- Sửa danh mục trực tiếp trong `danh_muc_tt57.json` (công cụ sinh danh mục và bộ kiểm thử cũ vẫn xem được trong lịch sử kho, commit trước khi dọn kho).
- Trên giao diện (tab Tiêu chí), đánh dấu đặc thù của trường để hiện thêm lựa chọn phù hợp; lựa chọn được lưu trên trình duyệt. Nút "Nộp theo mẫu này" điền sẵn biểu mẫu nộp; ý đáp ứng được ghi vào cột Ghi chú dạng `Đáp ứng ý 1.1: 1a 2b` để đánh dấu ý đã có minh chứng.

## Trợ lý soạn thảo văn bản tự đánh giá

- **Phiếu chấm (tab Tiêu chí):** nút "Gợi ý khung mô tả Mức 1/Mức 2" tạo khung theo từng ý yêu cầu, trích sẵn mã minh chứng đã gắn ý (định dạng `(MC.1.1.01, MC.1.1.02)` theo Phụ lục IV), ghi riêng minh chứng chờ duyệt, thêm số liệu đã đồng bộ từ sổ điện tử. Chỗ nhà trường tự viết để trong ngoặc vuông `[ ... ]`; phần mềm không tự sinh số liệu. Dưới mỗi ô mô tả có nhắc nhở: thiếu mã minh chứng, mã không có trong danh mục, còn ngoặc vuông.
- **Tab Soạn báo cáo:** nhập Phần I (thông tin chung, bối cảnh, quá trình tự đánh giá), đánh giá chung từng tiêu chuẩn, Phần III (khái quát, kiến nghị). Bản nháp lưu trên trình duyệt theo năm học và cấp học. Phần II lấy từ phiếu chấm; bảng tổng hợp, mức đạt (Điều 5 khoản 3) và danh mục minh chứng (chỉ minh chứng đã duyệt, mã có liên kết điện tử) tự động.
- Nút **Rà soát trước khi in**, **Xem trước**, **Tải về Word** (.doc, mở bằng Word rồi lưu .docx nếu cần), **In / lưu PDF**.
- Không cần triển khai lại Apps Script: trợ lý chỉ dùng các chức năng máy chủ đã có.

## Hạn nộp minh chứng (tự động) và email nhắc

- Hạn nộp tự tính, không nhập tay: `mochan.js` đọc tên minh chứng để xếp vào 4 nhóm theo thời điểm hình thành trong năm học: Đầu năm học, Cuối học kỳ I, Thường xuyên (nộp dần, có bản đầu tiên trước cuối học kỳ I), Cuối năm học.
- Mỗi tiêu chí cần các nhóm có trong minh chứng gợi ý nguyên văn của Thông tư cho tiêu chí đó. Hạn của tiêu chí là mốc sớm nhất còn thiếu minh chứng; nộp đủ nhóm đó thì hạn tự chuyển sang mốc sau.
- Ngày các mốc mặc định 15/10, 31/01, 31/05 (đề xuất theo lịch năm học thông thường, không phải quy định); quản trị đổi ở tab Tổng quan (lưu ở `CAU_HINH`: `HAN_MOC_DN`, `HAN_MOC_HK1`, `HAN_MOC_CN`). Cột "Hạn riêng" (trang `HAN_NOP`) chỉ dùng khi một tiêu chí cần hạn khác.
- Nhãn: Còn hạn, Sắp đến hạn (mặc định còn 7 ngày trở xuống; tham số `SO_NGAY_CANH_BAO_HAN`), Hôm nay là hạn, Quá hạn, Đã có MC các mốc, Đã đủ (tích tay).
- Email nhắc (mã `HanNop.gs`, dùng chung quy tắc với `mochan.js`): nút "Gửi email nhắc ngay" trên web, hoặc trình đơn bảng tính **Kiểm định TT57 > Bật email nhắc hạn nộp hằng ngày** (khoảng 7 giờ sáng; nhắc khi còn 7, 3, 1, 0 ngày và cứ 3 ngày một lần khi quá hạn). Người nhận: thành viên Hội đồng được phân công tiêu chí và email ghi thêm. Địa chỉ trang web trong thư lấy từ tham số `DIA_CHI_WEB` (nếu có).

## Gợi ý minh chứng và hướng dẫn nhập

- `goi_y_minh_chung.js` bổ sung khoảng 270 tên loại minh chứng thường có ở trường (chỉ là tên loại, không phải quy định), gộp với gợi ý Thông tư và mục "Đề xuất" của `danh_muc_tt57.json`.
- Ở Kho minh chứng: gõ tiêu chí, chọn trong hộp "Chọn nhanh tên minh chứng" để điền sẵn tên và ý đáp ứng; ô Tên vẫn gõ tự do (có danh sách gõ gợi ý). Mỗi ô có dòng ví dụ và nút ⓘ giải thích; nội dung hướng dẫn sửa trong `nhapmc.js`.

## Cài như ứng dụng riêng (không có thanh địa chỉ)

Trang là ứng dụng web cài được (PWA): `manifest.webmanifest`, biểu tượng trong `bieu-tuong/`, `sw.js` (chỉ lưu tạm tệp tĩnh của trang, luôn lấy bản mới trước; không đụng tới máy chủ Apps Script và đăng nhập Google), `caidat.js` (nút "Cài đặt ứng dụng" hiện khi trình duyệt cho phép).

- Máy tính (Chrome/Edge): mở trang, bấm nút "Cài đặt ứng dụng" trên thanh tiêu đề (hoặc biểu tượng cài đặt ở cuối ô địa chỉ) → Cài đặt.
- Điện thoại Android (Chrome): mở trang, bấm nút tải xuống màu vàng trên thanh tiêu đề (hoặc menu ⋮ → "Thêm vào màn hình chính" / "Cài đặt ứng dụng").
- Khi đổi tệp trang, tăng tên `KHO` trong `sw.js` nếu muốn xóa hẳn bản lưu tạm cũ (không bắt buộc: trang luôn lấy bản mới khi có mạng).
