import { readdir, access, appendFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const htmlFiles = async (folder) => {
  try {
    return (await readdir(resolve(root, folder), { withFileTypes: true }))
      .filter(entry => entry.isFile() && /\.html?$/i.test(entry.name))
      .map(entry => resolve(root, folder, entry.name));
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
};
const setReady = async (ready) => {
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `ready=${ready}\n`);
  }
};

let hasIndex = false;
try { await access(resolve(root, 'site/index.html')); hasIndex = true; }
catch (error) { if (error.code !== 'ENOENT') throw error; }

if (!hasIndex) {
  const candidates = [...await htmlFiles('course'), ...await htmlFiles('.')];
  if (candidates.length === 0) {
    await setReady(false);
    const message = 'Chưa triển khai: cần tải tệp HTML khóa học gốc vào thư mục course/. Bật Settings → Pages → Source: GitHub Actions trước lần triển khai đầu tiên.';
    console.log(message);
    if (process.env.GITHUB_STEP_SUMMARY) {
      await appendFile(process.env.GITHUB_STEP_SUMMARY, `## Đang chờ nội dung khóa học\n\n${message}\n`);
    }
    process.exit(0);
  }
  if (candidates.length > 1) {
    throw new Error('Có nhiều tệp HTML nguồn. Hãy giữ một tệp khóa học duy nhất trong course/ hoặc nhập tệp đã chọn vào site/index.html.');
  }
  const imported = spawnSync(process.execPath, [resolve(root, 'scripts/import-course.mjs'), candidates[0]], { stdio: 'inherit' });
  if (imported.status !== 0) process.exit(imported.status ?? 1);
}

const checked = spawnSync(process.execPath, [resolve(root, 'scripts/check-site.mjs')], { stdio: 'inherit' });
if (checked.status !== 0) process.exit(checked.status ?? 1);
await setReady(true);
