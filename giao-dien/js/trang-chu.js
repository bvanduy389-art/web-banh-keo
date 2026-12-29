let sanPham = [];

async function taiSanPham() {
  const q = new URLSearchParams({ q: $('tim').value, category: $('loai').value });
  try {
    sanPham = await goiApi('/san-pham?' + q);
    $('thongBao').textContent = sanPham.length ? '' : 'Không tìm thấy sản phẩm nào.';
    $('danhSach').innerHTML = sanPham.map((sp) => `
      <div class="the">
        ${theAnh(sp)}
        <b>${sach(sp.name)}</b>
        <span class="mo">${sach(sp.description)}</span>
        <span class="gia">${tien(sp.price)}</span>
        <span class="mo">Còn ${sp.stock}</span>
        <button data-id="${sp.id}" ${sp.stock ? '' : 'disabled'}>${sp.stock ? 'Thêm vào giỏ' : 'Hết hàng'}</button>
      </div>`).join('');
  } catch (e) {
    $('thongBao').textContent = e.message;
  }
}

$('danhSach').addEventListener('click', (e) => {
  const sp = sanPham.find((s) => s.id === Number(e.target.dataset.id));
  if (!sp) return;
  const gio = layGio();
  const co = gio.find((i) => i.id === sp.id);
  if ((co?.quantity ?? 0) >= sp.stock) {
    $('thongBao').textContent = `${sp.name} chỉ còn ${sp.stock}.`;
    return;
  }
  if (co) co.quantity += 1;
  else gio.push({ id: sp.id, name: sp.name, price: sp.price, quantity: 1 });
  luuGio(gio);
  $('thongBao').textContent = `Đã thêm ${sp.name} vào giỏ.`;
});

$('tim').addEventListener('input', taiSanPham);
$('loai').addEventListener('change', taiSanPham);
taiSanPham();