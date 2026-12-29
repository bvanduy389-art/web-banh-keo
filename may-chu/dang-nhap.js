import { traLoi, loi } from './tien-ich.js';
import { bamMatKhau, chuoiNgauNhien } from './mat-khau.js';

const TAM_GIO = 8 * 60 * 60;

function layToken(request) {
  const cookie = request.headers.get('Cookie') ?? '';
  return cookie.match(/(?:^|;\s*)phien=([a-f0-9]+)/)?.[1] ?? '';
}

function taoCookie(token, giay, request) {
  const secure = new URL(request.url).protocol === 'https:' ? '; Secure' : '';
  return `phien=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${giay}${secure}`;
}

export async function dangNhap(request, body, env) {
  const user = await env.DB.prepare('SELECT * FROM users WHERE username = ?')
    .bind(String(body.username ?? '').trim()).first();
  const hash = await bamMatKhau(String(body.password ?? ''), user?.salt ?? 'khong-co');
  if (!user || hash !== user.password_hash) return loi('Sai tên đăng nhập hoặc mật khẩu.', 401);

  const token = chuoiNgauNhien(32);
  await env.DB.prepare('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(token, user.id, Date.now() + TAM_GIO * 1000).run();
  return traLoi({ username: user.username, role: user.role }, 200,
    { 'Set-Cookie': taoCookie(token, TAM_GIO, request) });
}

export async function dangXuat(request, env) {
  await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(layToken(request)).run();
  return traLoi({ ok: true }, 200, { 'Set-Cookie': taoCookie('', 0, request) });
}

// Trả về người đang đăng nhập, hoặc null.
export function nguoiDung(request, env) {
  return env.DB.prepare(
    `SELECT u.username, u.role FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ?`
  ).bind(layToken(request), Date.now()).first();
}