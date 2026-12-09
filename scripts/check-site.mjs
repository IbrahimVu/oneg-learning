import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
let html;
try {
  html = await readFile(resolve(root, 'site/index.html'), 'utf8');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  console.error('Chưa có nội dung khóa học. Nhập tệp HTML gốc bằng npm run import -- <tệp>.');
  process.exit(1);
}

const required = [
  ['tài liệu HTML', /<html(?:\s|>)/i],
  ['nội dung trang', /<body(?:\s|>)/i],
  ['tiêu đề', /<title>[^<]+<\/title>/i],
  ['mã hóa UTF-8', /<meta\b[^>]*charset\s*=\s*["']?utf-8/i],
  ['khung nhìn di động', /<meta\b[^>]*name\s*=\s*["']viewport["']/i]
];
const missing = required.filter(([, pattern]) => !pattern.test(html));
if (missing.length) {
  console.error('Cần bổ sung: ' + missing.map(([name]) => name).join(', '));
  process.exit(1);
}
console.log('HTML sẵn sàng cho bước kiểm tra giao diện và chức năng.');
