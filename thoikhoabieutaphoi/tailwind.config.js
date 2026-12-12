// Dựng tệp giaodien.css (thay cho cdn.tailwindcss.com để app mở nhanh hơn).
// Khi thêm/sửa class Tailwind trong .html/.js của thư mục này, chạy lại (cần Node.js):
//   npx tailwindcss@3 -c tailwind.config.js -i tailwind.nguon.css -o giaodien.css --minify
// rồi tăng ?v= của giaodien.css trong index.html.
module.exports = {
  content: { relative: true, files: ['./*.html', './*.js', '../pwa.js', '../cua-so-noi.js'] },
  theme: { extend: {} },
  plugins: []
};
