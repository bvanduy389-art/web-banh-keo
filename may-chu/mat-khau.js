// Không lưu mật khẩu thật, chỉ lưu bản băm kèm chuỗi ngẫu nhiên (salt).
export function chuoiNgauNhien(soByte = 16) {
  const bytes = crypto.getRandomValues(new Uint8Array(soByte));
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function bamMatKhau(password, salt) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 10000 }, key, 256);
  return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
}