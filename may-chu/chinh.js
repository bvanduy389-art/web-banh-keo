import { traLoi, loi } from './tien-ich.js';
import { danhSachSanPham, themSanPham, suaSanPham, xoaSanPham } from './san-pham.js';
import { datHang, traCuu, danhSachDon, capNhatDon, baoCao } from './don-hang.js';
import { dangNhap, dangXuat, nguoiDung } from './dang-nhap.js';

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
  const path = url.pathname;
  const viec = `${request.method} ${path}`;

  if (path === '/sitemap.xml') return sitemap(url.origin);

  let body = {};
  if (request.method === 'POST' || request.method === 'PUT') {
    body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') return loi('Dữ liệu gửi lên không đúng.');
  }

  // Ai cũng dùng được
  if (viec === 'GET /api/san-pham') return danhSachSanPham(url, env);
  if (viec === 'POST /api/don-hang') return datHang(body, env);
  if (viec === 'POST /api/tra-cuu') return traCuu(body, env);
  if (viec === 'POST /api/dang-nhap') return dangNhap(request, body, env);
  if (viec === 'POST /api/dang-xuat') return dangXuat(request, env);

  // Từ đây trở xuống phải đăng nhập
  if (path.startsWith('/api/quan-ly/')) {
    const user = await nguoiDung(request, env);
    if (!user) return loi('Bạn cần đăng nhập.', 401);

    if (viec === 'GET /api/quan-ly/toi') return traLoi(user);
    if (viec === 'GET /api/quan-ly/don-hang') return danhSachDon(env);
    const don = path.match(/^\/api\/quan-ly\/don-hang\/(\d+)$/);
    if (don && request.method === 'PUT') return capNhatDon(Number(don[1]), body, env);

    // Chỉ quản lý
    if (user.role !== 'quan_ly') return loi('Bạn không có quyền làm việc này.', 403);
    if (viec === 'GET /api/quan-ly/bao-cao') return baoCao(env);
    if (viec === 'POST /api/quan-ly/san-pham') return themSanPham(body, env);
    const sp = path.match(/^\/api\/quan-ly\/san-pham\/(\d+)$/);
    if (sp && request.method === 'PUT') return suaSanPham(Number(sp[1]), body, env);
    if (sp && request.method === 'DELETE') return xoaSanPham(Number(sp[1]), env);
  }
  return loi('Không tìm thấy đường dẫn.', 404);
}

function sitemap(origin) {
  const trang = ['/', '/gio-hang', '/tra-cuu'];
  const urls = trang.map((t) => `<url><loc>${origin}${t}</loc></url>`).join('');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}