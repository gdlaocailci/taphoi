/**
 * CẤU HÌNH KẾT NỐI — chỉ sửa tệp này khi triển khai.
 * GOOGLE_CLIENT_ID: OAuth Client ID (loại Web), thêm địa chỉ trang web vào "Authorized JavaScript origins".
 *                   Giá trị này phải trùng tham số GOOGLE_CLIENT_ID trong trang CAU_HINH của tệp dữ liệu.
 * WEB_APP_URL:      URL triển khai Ứng dụng web của Apps Script (kết thúc bằng /exec).
 * TU_DONG_DANG_NHAP: true = đăng nhập một lần (SSO): đăng nhập Google một lần, máy chủ cấp mã phiên (mặc định 30 ngày)
 *                   lưu trên máy, mở lại trang là vào ngay (cả trong cửa sổ web của ứng dụng khác).
 *                   false = như cũ, mỗi lần mở trang bấm "Đăng nhập".
 * Không ghi mật khẩu, mã PIN hay danh sách email vào tệp này: kho đang để công khai.
 */
const KET_NOI = {
  GOOGLE_CLIENT_ID: "1097384743947-1jdc5rhhmbu0s9jp5vgt814g4f4id7lu.apps.googleusercontent.com",
  WEB_APP_URL: "https://script.google.com/macros/s/AKfycbzKkzKRwlsQv_cyM9d-sjgKLklzDEqLnJKi9tKFfDJENGr-CcQMbtvGgoTKfOKau-pHJA/exec",
  TU_DONG_DANG_NHAP: true
};
