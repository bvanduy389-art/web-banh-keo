import { traLoi, loi } from './tien-ich.js';

export async function danhSachSanPham(url, env) {
  const q = url.searchParams.get('q') ?? '';
  const category = url.searchParams.get('category') ?? '';
  const { results } = await env.DB.prepare(
    `SELECT id, name, category, price, stock, image, description FROM products
     WHERE active = 1 AND instr(lower(name), lower(?1)) > 0 AND (?2 = '' OR category = ?2)
     ORDER BY id`
  ).bind(q, category).all();
  return traLoi(results);
}

function docSanPham(body) {
  const sp = {
    name: String(body.name ?? '').trim(),
    category: String(body.category ?? '').trim(),
    price: Number(body.price),
    stock: Number(body.stock),
    image: String(body.image ?? '').trim() || '/anh/mac-dinh.svg',
    description: String(body.description ?? '').trim()
  };
  const anhHopLe = /^(\/anh\/|https:\/\/)/.test(sp.image);
  const hopLe = sp.name && sp.category && anhHopLe &&
    Number.isInteger(sp.price) && sp.price > 0 &&
    Number.isInteger(sp.stock) && sp.stock >= 0;
  return hopLe ? sp : null;
}

export async function themSanPham(body, env) {
  const sp = docSanPham(body);
  if (!sp) return loi('Thông tin sản phẩm chưa đúng.');
  await env.DB.prepare(
    'INSERT INTO products (name, category, price, stock, image, description) VALUES (?, ?, ?, ?, ?, ?)'
  ).bind(sp.name, sp.category, sp.price, sp.stock, sp.image, sp.description).run();
  return traLoi({ ok: true }, 201);
}

export async function suaSanPham(id, body, env) {
  const sp = docSanPham(body);
  if (!sp) return loi('Thông tin sản phẩm chưa đúng.');
  const kq = await env.DB.prepare(
    `UPDATE products SET name = ?, category = ?, price = ?, stock = ?, image = ?, description = ?
     WHERE id = ? AND active = 1`
  ).bind(sp.name, sp.category, sp.price, sp.stock, sp.image, sp.description, id).run();
  return kq.meta.changes ? traLoi({ ok: true }) : loi('Không tìm thấy sản phẩm.', 404);
}

// Chỉ ẩn sản phẩm, để đơn hàng cũ vẫn còn dữ liệu.
export async function xoaSanPham(id, env) {
  const kq = await env.DB.prepare('UPDATE products SET active = 0 WHERE id = ? AND active = 1').bind(id).run();
  return kq.meta.changes ? traLoi({ ok: true }) : loi('Không tìm thấy sản phẩm.', 404);
}