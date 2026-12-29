import { loi } from './tien-ich.js';
import { danhSachSanPham } from './san-pham.js';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const viec = `${request.method} ${url.pathname}`;

    if (viec === 'GET /api/san-pham') return danhSachSanPham(url, env);

    return loi('Không tìm thấy đường dẫn.', 404);
  }
};