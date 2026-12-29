function hienGio() {
  const gio = layGio();
  $('formDat').hidden = gio.length === 0;
  if (gio.length === 0) {
    $('gio').innerHTML = '<p>Giỏ hàng đang trống. <a href="/">Chọn bánh kẹo</a></p>';
    return;
  }
  const tong = gio.reduce((t, i) => t + i.price * i.quantity, 0);
  $('gio').innerHTML = `<table>
    <tr><th>Sản phẩm</th><th>Giá</th><th>Số lượng</th><th></th></tr>
    ${gio.map((i) => `<tr>
      <td>${sach(i.name)}</td>
      <td>${tien(i.price)}</td>
      <td><input type="number" min="1" value="${i.quantity}" data-sua="${i.id}" aria-label="Số lượng ${sach(i.name)}"></td>
      <td><button class="phu" data-xoa="${i.id}">Xoá</button></td>
    </tr>`).join('')}
  </table><p>Tổng tiền: <span class="gia">${tien(tong)}</span></p>`;
}

$('gio').addEventListener('change', (e) => {
  const gio = layGio();
  const mon = gio.find((i) => i.id === Number(e.target.dataset.sua));
  if (!mon) return;
  mon.quantity = Math.max(1, Math.floor(Number(e.target.value)) || 1);
  luuGio(gio);
  hienGio();
});

$('gio').addEventListener('click', (e) => {
  if (!e.target.dataset.xoa) return;
  luuGio(layGio().filter((i) => i.id !== Number(e.target.dataset.xoa)));
  hienGio();
});

$('formDat').addEventListener('submit', async (e) => {
  e.preventDefault();
  const nut = e.submitter;
  nut.disabled = true; // tránh bấm hai lần thành hai đơn
  $('thongBao').textContent = '';
  try {
    const data = Object.fromEntries(new FormData(e.target));
    data.items = layGio().map((i) => ({ id: i.id, quantity: i.quantity }));
    const kq = await goiApi('/don-hang', 'POST', data);
    luuGio([]);
    hienGio();
    $('ketQua').hidden = false;
    $('ketQua').innerHTML = `<h2>Đặt hàng thành công</h2>
      <p>Mã đơn: <b>${sach(kq.code)}</b>. Hãy lưu mã này để tra cứu.</p>
      <p>Tổng tiền: <span class="gia">${tien(kq.total)}</span></p>
      ${kq.qr ? `<p>Quét mã để chuyển khoản:</p><img class="qr" src="${sach(kq.qr)}" alt="Mã QR chuyển khoản">` : ''}
      ${data.payment === 'chuyen_khoan' && !kq.qr ? '<p>Cửa hàng sẽ gọi để gửi thông tin chuyển khoản.</p>' : ''}`;
  } catch (err) {
    $('thongBao').textContent = err.message;
  } finally {
    nut.disabled = false;
  }
});

hienGio();