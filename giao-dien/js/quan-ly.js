let sanPham = [];
let dangSua = null; // id sản phẩm đang sửa, null là đang thêm mới
let vaiTro = '';

// Chạy một việc, nếu lỗi thì hiện thông báo.
async function thu(viec) {
  $('thongBao').textContent = '';
  try {
    await viec();
  } catch (e) {
    $('thongBao').textContent = e.message;
  }
}

async function moTrang() {
  let user;
  try {
    user = await goiApi('/quan-ly/toi');
  } catch {
    $('formDangNhap').hidden = false;
    $('khuQuanLy').hidden = true;
    return;
  }
  vaiTro = user.role;
  $('formDangNhap').hidden = true;
  $('khuQuanLy').hidden = false;
  $('ten').textContent = user.username;
  $('chiQuanLy').hidden = vaiTro !== 'quan_ly';
  await thu(taiLai);
}

async function taiLai() {
  await taiDon();
  if (vaiTro === 'quan_ly') {
    await taiSanPham();
    await taiBaoCao();
  }
}

async function taiBaoCao() {
  const bc = await goiApi('/quan-ly/bao-cao');
  $('baoCao').innerHTML = `<h2>Báo cáo</h2>
    <p>Doanh thu đơn hoàn thành: <span class="gia">${tien(bc.doanh_thu)}</span></p>
    <p>Tổng số đơn: <b>${bc.so_don}</b>. Đơn mới chờ xử lý: <b>${bc.don_moi}</b></p>
    <p>Bán chạy:</p>
    <ol>${bc.ban_chay.map((s) => `<li>${sach(s.product_name)}: ${s.so_luong}</li>`).join('') || '<li>Chưa có</li>'}</ol>`;
}

async function taiSanPham() {
  sanPham = await goiApi('/san-pham');
  $('bangSanPham').innerHTML = '<tr><th>Tên</th><th>Loại</th><th>Giá</th><th>Kho</th><th></th></tr>' +
    sanPham.map((s) => `<tr>
      <td>${theAnh(s)}<br>${sach(s.name)}</td><td>${sach(s.category)}</td>
      <td>${tien(s.price)}</td><td>${s.stock}</td>
      <td><button data-sua="${s.id}">Sửa</button> <button class="phu" data-xoa="${s.id}">Xoá</button></td>
    </tr>`).join('');
}

async function taiDon() {
  const ds = await goiApi('/quan-ly/don-hang');
  const nut = (id, tt, chu, lop = '') => `<button class="${lop}" data-don="${id}" data-tt="${tt}">${chu}</button>`;
  $('dsDon').innerHTML = ds.map((d) => `<div class="the">
    <b>${sach(d.code)}</b> · ${TRANG_THAI[d.status]} · ${d.paid ? 'Đã thanh toán' : 'Chưa thanh toán'}
    <p>${sach(d.customer_name)} · ${sach(d.phone)}<br>${sach(d.address)}<br>
      <span class="mo">${sach(d.created_at)} ${sach(d.note)}</span></p>
    <p>${d.items.map((i) => `${sach(i.product_name)} x ${i.quantity}`).join(', ')}</p>
    <p class="gia">${tien(d.total)}</p>
    ${d.status === 'moi' ? nut(d.id, 'dang_giao', 'Giao hàng') : ''}
    ${d.status === 'dang_giao' ? nut(d.id, 'hoan_thanh', 'Hoàn thành') : ''}
    ${!d.paid && d.status !== 'huy' ? nut(d.id, 'paid', 'Đã nhận tiền') : ''}
    ${['moi', 'dang_giao'].includes(d.status) ? nut(d.id, 'huy', 'Huỷ đơn', 'phu') : ''}
  </div>`).join('') || '<p>Chưa có đơn hàng.</p>';
}

$('formDangNhap').addEventListener('submit', (e) => {
  e.preventDefault();
  thu(async () => {
    await goiApi('/dang-nhap', 'POST', Object.fromEntries(new FormData(e.target)));
    e.target.reset();
    await moTrang();
  });
});

$('nutThoat').addEventListener('click', () => thu(async () => {
  await goiApi('/dang-xuat', 'POST', {});
  await moTrang();
}));

$('dsDon').addEventListener('click', (e) => {
  const { don, tt } = e.target.dataset;
  if (!don) return;
  if (tt === 'huy' && !confirm('Huỷ đơn này?')) return;
  thu(async () => {
    await goiApi('/quan-ly/don-hang/' + don, 'PUT', tt === 'paid' ? { paid: true } : { status: tt });
    await taiLai();
  });
});

$('bangSanPham').addEventListener('click', (e) => {
  const { sua, xoa } = e.target.dataset;
  if (sua) {
    const sp = sanPham.find((s) => s.id === Number(sua));
    dangSua = sp.id;
    $('tieuDeForm').textContent = 'Sửa: ' + sp.name;
    for (const o of ['name', 'category', 'price', 'stock', 'image', 'description']) {
      $('formSanPham').elements[o].value = sp[o];
    }
    $('formSanPham').scrollIntoView();
  }
  if (xoa && confirm('Xoá sản phẩm này?')) {
    thu(async () => {
      await goiApi('/quan-ly/san-pham/' + xoa, 'DELETE');
      await taiSanPham();
    });
  }
});

$('formSanPham').addEventListener('reset', () => {
  dangSua = null;
  $('tieuDeForm').textContent = 'Thêm sản phẩm';
});

$('formSanPham').addEventListener('submit', (e) => {
  e.preventDefault();
  thu(async () => {
    const data = Object.fromEntries(new FormData(e.target));
    if (dangSua) await goiApi('/quan-ly/san-pham/' + dangSua, 'PUT', data);
    else await goiApi('/quan-ly/san-pham', 'POST', data);
    e.target.reset();
    await taiSanPham();
  });
});

moTrang();