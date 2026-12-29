$('formTim').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('thongBao').textContent = '';
  $('ketQua').hidden = true;
  try {
    const don = await goiApi('/tra-cuu', 'POST', Object.fromEntries(new FormData(e.target)));
    $('ketQua').hidden = false;
    $('ketQua').innerHTML = `<h2>Đơn ${sach(don.code)}</h2>
      <p>Trạng thái: <b>${TRANG_THAI[don.status]}</b></p>
      <p>Thanh toán: ${don.paid ? 'Đã thanh toán' : 'Chưa thanh toán'}</p>
      <p>Ngày đặt: ${sach(don.created_at)}</p>
      <ul>${don.items.map((i) => `<li>${sach(i.product_name)} x ${i.quantity}</li>`).join('')}</ul>
      <p>Tổng tiền: <span class="gia">${tien(don.total)}</span></p>`;
  } catch (err) {
    $('thongBao').textContent = err.message;
  }
});