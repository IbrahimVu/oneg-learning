import { build } from 'vite';
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'site/chia-video');
await build({ root: resolve(root, 'tools/video-splitter'), base: './', build: { outDir: output, emptyOutDir: true }, optimizeDeps: { exclude: ['@ffmpeg/ffmpeg'] } });
await mkdir(resolve(output, 'ffmpeg'), { recursive: true });
for (const file of ['ffmpeg-core.js', 'ffmpeg-core.wasm']) await cp(resolve(root, 'node_modules/@ffmpeg/core/dist/esm', file), resolve(output, 'ffmpeg', file));
const packages = ['@ffmpeg/ffmpeg', '@ffmpeg/core'];
const notices = [];
for (const name of packages) {
  const folder = resolve(root, 'node_modules', name), metadata = JSON.parse(await readFile(resolve(folder, 'package.json'), 'utf8'));
  let license = '';
  for (const file of ['LICENSE', 'LICENSE.txt', 'COPYING']) {
    try { license = await readFile(resolve(folder, file), 'utf8'); break; } catch (error) { if (error.code !== 'ENOENT') throw error; }
  }
  if (!license) license = await readFile(resolve(root, 'tools/video-splitter/licenses', name === '@ffmpeg/core' ? 'GPL-2.0.txt' : 'ffmpeg-wrapper-MIT.txt'), 'utf8');
  const repository = metadata.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
  notices.push(`${name} ${metadata.version}\nLicense: ${metadata.license}\nSource and build recipes: ${repository}\n${license}`);
}
await writeFile(resolve(output, 'THIRD_PARTY_NOTICES.txt'), notices.join('\n\n================================\n\n'));
