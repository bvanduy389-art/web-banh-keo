// Các hàm mọi trang đều dùng.
const $ = (id) => document.getElementById(id);
const tien = (so) => Number(so).toLocaleString('vi-VN') + ' đ';
const TRANG_THAI = { moi: 'Mới', dang_giao: 'Đang giao', hoan_thanh: 'Hoàn thành', huy: 'Đã huỷ' };

// Đổi ký tự đặc biệt để người dùng không chèn được mã HTML vào trang.
function sach(text) {
  const kyTu = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, (c) => kyTu[c]);
}

// Thẻ ảnh sản phẩm. Ảnh bị thiếu thì hiện ảnh mặc định.
function theAnh(sp) {
  return `<img class="hinh" src="${sach(sp.image)}" alt="${sach(sp.name)}" loading="lazy"
    onerror="this.onerror=null; this.src='/anh/mac-dinh.svg'">`;
}

async function goiApi(path, method = 'GET', data) {
  const res = await fetch('/api' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined
  });
  const kq = await res.json();
  if (!res.ok) throw new Error(kq.error);
  return kq;
}

// Giỏ hàng cất trong trình duyệt của khách.
const layGio = () => JSON.parse(localStorage.getItem('gio') ?? '[]');
function luuGio(gio) {
  localStorage.setItem('gio', JSON.stringify(gio));
  hienSoLuong();
}
function hienSoLuong() {
  if ($('soLuong')) $('soLuong').textContent = layGio().reduce((t, i) => t + i.quantity, 0);
}
hienSoLuong();