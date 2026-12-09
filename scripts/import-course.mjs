import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];

if (!source) {
  console.error('Cách dùng: npm run import -- /đường/dẫn/website-học-tập.html');
  process.exit(1);
}

const html = await readFile(resolve(source), 'utf8');
if (!/<html(?:\s|>)/i.test(html) || !/<body(?:\s|>)/i.test(html)) {
  throw new Error('Tệp nguồn cần là một tài liệu HTML đầy đủ.');
}
if (/chatgpt-theme|Log in or sign up|id=["']sandboxFrame["']/i.test(html)) {
  throw new Error('Đây là trang đăng nhập hoặc trang bao ngoài. Hãy tải tệp HTML gốc từ Library.');
}

// Preserve the original course, including its question bank and local progress key.
// Importing copies text only; it does not execute any script from the source file.
await mkdir(resolve(root, 'site'), { recursive: true });
await writeFile(resolve(root, 'site/index.html'), html);
await writeFile(resolve(root, 'site/.nojekyll'), '');
console.log('Đã nhập tài liệu vào site/index.html. Chạy npm run check trước khi triển khai.');
