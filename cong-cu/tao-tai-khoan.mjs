// Cách dùng: node cong-cu/tao-tai-khoan.mjs
// Tạo file tai-khoan.sql chứa tài khoản. File này không đưa lên GitHub.
import { createInterface } from 'node:readline/promises';
import { writeFileSync } from 'node:fs';
import { bamMatKhau, chuoiNgauNhien } from '../may-chu/mat-khau.js';

const rl = createInterface({ input: process.stdin, output: process.stdout });
const username = (await rl.question('Tên đăng nhập (chữ và số): ')).trim();
const password = await rl.question('Mật khẩu (ít nhất 8 ký tự): ');
const role = (await rl.question('Vai trò (quan_ly hoặc nhan_vien): ')).trim();
rl.close();

if (!/^\w+$/.test(username) || password.length < 8 || !['quan_ly', 'nhan_vien'].includes(role)) {
  console.error('Thông tin chưa đúng, hãy chạy lại.');
  process.exit(1);
}
const salt = chuoiNgauNhien();
const hash = await bamMatKhau(password, salt);
writeFileSync('tai-khoan.sql',
  `INSERT INTO users (username, password_hash, salt, role) VALUES ('${username}', '${hash}', '${salt}', '${role}');\n`);
console.log('Đã tạo file tai-khoan.sql');