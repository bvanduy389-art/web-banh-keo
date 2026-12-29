import { loi } from './tien-ich.js';
import { danhSachSanPham } from './san-pham.js';
import { datHang, traCuu } from './don-hang.js';

export default {
  async fetch(request, env) {
    try {
      return await xuLy(request, env);
    } catch (e) {
      console.error(e);
      return loi('Máy chủ gặp lỗi.', 500);
    }
  }
};

async function xuLy(request, env) {
  const url = new URL(request.url);
  const viec = `${request.method} ${url.pathname}`;

  // Yêu cầu POST có kèm dữ liệu dạng JSON.
  let body = {};
  if (request.method === 'POST') {
    body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return loi('Dữ liệu gửi lên không đúng.');
  }

  if (viec === 'GET /api/san-pham') return danhSachSanPham(url, env);
  if (viec === 'POST /api/don-hang') return datHang(body, env);
  if (viec === 'POST /api/tra-cuu') return traCuu(body, env);

  return loi('Không tìm thấy đường dẫn.', 404);
}