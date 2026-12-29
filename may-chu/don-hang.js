import { traLoi, loi, soDienThoaiHopLe, tinhTong, duocChuyen } from './tien-ich.js';
import { chuoiNgauNhien } from './mat-khau.js';

export async function datHang(body, env) {
  const name = String(body.name ?? '').trim();
  const phone = String(body.phone ?? '').trim();
  const address = String(body.address ?? '').trim();
  const note = String(body.note ?? '').trim();
  const payment = body.payment;

  if (!name || !address) return loi('Vui lòng nhập họ tên và địa chỉ.');
  if (!soDienThoaiHopLe(phone)) return loi('Số điện thoại phải có 10 số, bắt đầu bằng 0.');
  if (!['cod', 'chuyen_khoan'].includes(payment)) return loi('Cách thanh toán chưa đúng.');
  if (!Array.isArray(body.items) || body.items.length === 0 || body.items.length > 50) {
    return loi('Giỏ hàng đang trống.');
  }

  // Lấy giá từ CSDL, không tin giá do trình duyệt gửi lên.
  const items = [];
  for (const item of body.items) {
    const quantity = Number(item?.quantity);
    const id = Number(item?.id);
    if (!Number.isInteger(id) || !Number.isInteger(quantity) || quantity <= 0) return loi('Số lượng chưa đúng.');
    if (items.some((i) => i.id === id)) return loi('Sản phẩm bị trùng trong giỏ.');
    const sp = await env.DB.prepare('SELECT id, name, price, stock FROM products WHERE id = ? AND active = 1')
      .bind(id).first();
    if (!sp) return loi('Có sản phẩm không còn bán.', 409);
    if (sp.stock < quantity) return loi(`${sp.name} chỉ còn ${sp.stock}.`, 409);
    items.push({ ...sp, quantity });
  }

  const total = tinhTong(items);
  const code = 'DH' + chuoiNgauNhien(4).toUpperCase();

  // batch: hoặc tất cả lệnh cùng thành công, hoặc không lệnh nào được lưu.
  const lenh = [
    env.DB.prepare(
      `INSERT INTO orders (code, customer_name, phone, address, note, payment_method, total)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).bind(code, name, phone, address, note, payment, total)
  ];
  for (const item of items) {
    lenh.push(
      env.DB.prepare('UPDATE products SET stock = stock - ? WHERE id = ?').bind(item.quantity, item.id),
      env.DB.prepare(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity)
         VALUES ((SELECT id FROM orders WHERE code = ?), ?, ?, ?, ?)`
      ).bind(code, item.id, item.name, item.price, item.quantity)
    );
  }
  try {
    await env.DB.batch(lenh);
  } catch (e) {
    console.error(e);
    return loi('Hàng vừa hết hoặc có lỗi, vui lòng thử lại.', 409);
  }
  return traLoi({ code, total, qr: payment === 'chuyen_khoan' ? taoQR(code, total, env) : null }, 201);
}

// Tích hợp dịch vụ VietQR: trả về đường dẫn ảnh QR có sẵn số tiền và mã đơn.
export function taoQR(code, total, env) {
  if (!env.NGAN_HANG || !env.SO_TAI_KHOAN) return null;
  const p = new URLSearchParams({ amount: total, addInfo: code, accountName: env.TEN_TAI_KHOAN });
  return `https://img.vietqr.io/image/${env.NGAN_HANG}-${env.SO_TAI_KHOAN}-compact2.png?${p}`;
}

async function layMatHang(orderId, env) {
  const { results } = await env.DB.prepare(
    'SELECT product_name, price, quantity FROM order_items WHERE order_id = ?').bind(orderId).all();
  return results;
}

export async function traCuu(body, env) {
  const don = await env.DB.prepare(
    `SELECT id, code, customer_name, total, status, paid, payment_method, created_at
     FROM orders WHERE code = ? AND phone = ?`
  ).bind(String(body.code ?? '').trim().toUpperCase(), String(body.phone ?? '').trim()).first();
  if (!don) return loi('Không tìm thấy đơn hàng.', 404);
  return traLoi({ ...don, items: await layMatHang(don.id, env) });
}

export async function danhSachDon(env) {
  const { results } = await env.DB.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT 100').all();
  for (const don of results) don.items = await layMatHang(don.id, env);
  return traLoi(results);
}

export async function capNhatDon(id, body, env) {
  const don = await env.DB.prepare('SELECT status FROM orders WHERE id = ?').bind(id).first();
  if (!don) return loi('Không tìm thấy đơn hàng.', 404);

  if (body.paid === true) {
    if (don.status === 'huy') return loi('Đơn đã huỷ.', 409);
    await env.DB.prepare('UPDATE orders SET paid = 1 WHERE id = ?').bind(id).run();
    return traLoi({ ok: true });
  }

  if (!duocChuyen(don.status, body.status)) return loi('Không thể chuyển sang trạng thái này.', 409);
  const lenh = [];
  if (body.status === 'huy') {
    // Huỷ đơn thì trả hàng về kho.
    lenh.push(env.DB.prepare(
      `UPDATE products SET stock = stock + (SELECT quantity FROM order_items
         WHERE order_id = ?1 AND product_id = products.id)
       WHERE id IN (SELECT product_id FROM order_items WHERE order_id = ?1)
         AND (SELECT status FROM orders WHERE id = ?1) = ?2`
    ).bind(id, don.status));
  }
  lenh.push(env.DB.prepare('UPDATE orders SET status = ? WHERE id = ? AND status = ?')
    .bind(body.status, id, don.status));
  await env.DB.batch(lenh);
  return traLoi({ ok: true });
}

export async function baoCao(env) {
  const tong = await env.DB.prepare(
    `SELECT COUNT(*) AS so_don,
            COALESCE(SUM(CASE WHEN status = 'hoan_thanh' THEN total END), 0) AS doanh_thu,
            COALESCE(SUM(status = 'moi'), 0) AS don_moi
     FROM orders`).first();
  const { results } = await env.DB.prepare(
    `SELECT i.product_name, SUM(i.quantity) AS so_luong
     FROM order_items i JOIN orders o ON o.id = i.order_id
     WHERE o.status = 'hoan_thanh'
     GROUP BY i.product_id ORDER BY so_luong DESC LIMIT 5`).all();
  return traLoi({ ...tong, ban_chay: results });
}