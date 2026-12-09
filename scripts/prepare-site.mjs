import { readdir, access, appendFile, readFile, writeFile, mkdir, copyFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { hasMp4Header } from './mp4-header.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const source = process.argv[2];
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

if (!hasIndex || source) {
  const candidates = source
    ? [resolve(root, source)]
    : [...await htmlFiles('course'), ...await htmlFiles('.')];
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

// Publish only attached originals; private ChatGPT Library links cannot be used
// as public document URLs. Keep their absence explicit in the course UI.
const resourceFiles = {};
for (const [key, file] of [['review', 'review.pdf'], ['decision', 'decision.pdf'], ['video', 'video.mp4']]) {
  const original = resolve(root, 'course/assets', file);
  try { await access(original); }
  catch (error) { if (error.code === 'ENOENT') continue; throw error; }
  if (key === 'video' && !await hasMp4Header(original)) {
    resourceFiles.videoIssue = 'invalid';
    console.warn('::warning file=course/assets/video.mp4::Tệp không có dữ liệu MP4 hợp lệ. Không bật nút phát video.');
    continue;
  }
  await mkdir(resolve(root, 'site/assets'), { recursive: true });
  await copyFile(original, resolve(root, 'site/assets', file));
  resourceFiles[key] = `assets/${file}`;
}
const videoParts = [];
for (let part = 1; part <= 4; part++) {
  const file = `video-${part}.mp4`, path = resolve(root, 'course/assets', file);
  try { if (await hasMp4Header(path)) videoParts.push(file); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
if (videoParts.length === 4) {
  for (const file of videoParts) await copyFile(resolve(root, 'course/assets', file), resolve(root, 'site/assets', file));
  resourceFiles.videoParts = videoParts.map(file => `assets/${file}`);
}
const index = resolve(root, 'site/index.html');
const marker = /<!-- ONEG_RESOURCES -->[\s\S]*?<!-- \/ONEG_RESOURCES -->/;
const html = (await readFile(index, 'utf8')).replace(marker, '');
const config = `<!-- ONEG_RESOURCES --><script>window.ONEG_RESOURCE_FILES=${JSON.stringify(resourceFiles)};</script><!-- /ONEG_RESOURCES -->`;
await writeFile(index, html.replace(/<\/head>/i, `${config}</head>`));

const checked = spawnSync(process.execPath, [resolve(root, 'scripts/check-site.mjs')], { stdio: 'inherit' });
if (checked.status !== 0) process.exit(checked.status ?? 1);
await setReady(true);
