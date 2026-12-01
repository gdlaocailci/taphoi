/**
 * Cloudflare Worker làm cầu nối nhận tệp PDF đã ký từ VGCA Sign Service (sửa triệt để lỗi 0x0028).
 * Miễn phí 100% trên Cloudflare Workers (100.000 lượt/ngày).
 * Cách dùng: Dán mã này vào Cloudflare Workers -> Deploy -> Lấy URL dán vào Script Properties với tên: VGCA_UPLOAD_HANDLER_URL
 */
export default {
  async fetch(request) {
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "*"
        }
      });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ Status: true, Message: "VGCA Upload Handler OK" }), {
        headers: { "Content-Type": "application/json" }
      });
    }

    try {
      const formData = await request.formData();
      let file = null;
      for (const [, value] of formData.entries()) {
        if (value && typeof value.arrayBuffer === "function") {
          file = value;
          break;
        }
      }

      if (!file) {
        return new Response(JSON.stringify({ Status: false, Message: "Không tìm thấy tệp PDF tải lên.", FileName: "", FileServer: "" }), {
          headers: { "Content-Type": "application/json" }
        });
      }

      const bytes = new Uint8Array(await file.arrayBuffer());
      let binary = "";
      const chunkSize = 0x8000;
      for (let i = 0; i < bytes.length; i += chunkSize) {
        binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
      }
      const base64 = btoa(binary);

      return new Response(JSON.stringify({
        Status: true,
        Message: "",
        FileName: file.name || "signed.pdf",
        FileServer: "data:application/pdf;base64," + base64
      }), {
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*"
        }
      });
    } catch (err) {
      return new Response(JSON.stringify({
        Status: false,
        Message: err.message || "Lỗi xử lý tệp",
        FileName: "",
        FileServer: ""
      }), {
        headers: { "Content-Type": "application/json" }
      });
    }
  }
};