// Các hàm nhỏ dùng chung, không đụng tới CSDL nên dễ kiểm thử.
export function traLoi(data, status = 200, headers = {}) {
  return Response.json(data, { status, headers });
}

export function loi(message, status = 400) {
  return traLoi({ error: message }, status);
}

export function soDienThoaiHopLe(phone) {
  return /^0\d{9}$/.test(String(phone ?? ''));
}

export function tinhTong(items) {
  return items.reduce((tong, item) => tong + item.price * item.quantity, 0);
}

// Từ mỗi trạng thái chỉ được chuyển sang các trạng thái trong danh sách.
const BUOC_TIEP = {
  moi: ['dang_giao', 'huy'],
  dang_giao: ['hoan_thanh', 'huy'],
  hoan_thanh: [],
  huy: []
};

export function duocChuyen(cu, moi) {
  return (BUOC_TIEP[cu] ?? []).includes(moi);
}