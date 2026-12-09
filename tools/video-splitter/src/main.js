import { FFmpeg } from '@ffmpeg/ffmpeg';
import workerURL from '@ffmpeg/ffmpeg/worker?worker&url';
import { MIB, planFourParts, verifyPreservation } from './rules.js';
import './style.css';

const $ = id => document.getElementById(id);
let engine = null, job = 0, busy = false, objectURLs = [];
const sizeText = bytes => `${(bytes / MIB).toFixed(2)} MiB`;
const timeText = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
function status(title, detail = '', error = false) { $('status').textContent = title; $('detail').textContent = detail; $('detail').classList.toggle('error', error); }
function clearResults() { objectURLs.forEach(URL.revokeObjectURL); objectURLs = []; $('results').hidden = true; $('parts').replaceChildren(); }
function urlFor(blob) { const url = URL.createObjectURL(blob); objectURLs.push(url); return url; }
function controls() { $('video-file').disabled = busy; $('upload-limit').disabled = busy; $('split').disabled = busy || !$('video-file').files.length; $('cancel').hidden = !busy; }
$('video-file').addEventListener('change', () => {
  clearResults(); const file = $('video-file').files[0];
  $('file-info').textContent = file ? `${file.name} · ${sizeText(file.size)}` : 'Chọn tệp Video_GTCL_KNL.mp4 từ máy của bạn.';
  status(file ? 'Đã chọn video. Bấm “Chia thành 4 phần” để bắt đầu.' : 'Sẵn sàng khi bạn chọn video.'); controls();
});
$('cancel').addEventListener('click', () => { job++; engine?.terminate(); engine = null; busy = false; $('progress').hidden = true; clearResults(); status('Đã hủy xử lý. Tệp gốc được giữ nguyên.'); controls(); });

async function inspect(ffmpeg, path, output) {
  const code = await ffmpeg.ffprobe(['-v', 'error', '-show_format', '-show_streams', '-show_packets', '-show_data_hash', 'sha256', '-of', 'json', path, '-o', output]);
  // The pinned single-thread core leaves its -1 return sentinel unchanged when
  // ffprobe returns normally. Require complete structured output as well.
  if (code !== 0 && code !== -1) throw new Error('Không đọc được thông tin MP4. Hãy kiểm tra tệp gốc có phát bình thường hay không.');
  const probe = JSON.parse(await ffmpeg.readFile(output, 'utf8'));
  if (!probe.format || !Array.isArray(probe.streams) || !Array.isArray(probe.packets) || probe.error) throw new Error('Thông tin kiểm tra MP4 chưa đầy đủ.');
  return probe;
}

$('split').addEventListener('click', async () => {
  const file = $('video-file').files[0]; if (!file || busy) return;
  clearResults(); const id = ++job;
  const limit = ($('upload-limit').value === 'web' ? 25 : 100) * MIB;
  if (!/\.mp4$/i.test(file.name)) { status('Hãy chọn video MP4 gốc.', 'Công cụ giữ định dạng MP4 và không tự đổi định dạng khác.', true); return; }
  if (file.size >= limit * 4) { status('Dung lượng quá lớn cho 4 phần ở giới hạn đã chọn.', `Tệp gốc ${sizeText(file.size)}; tổng giới hạn 4 phần là ${sizeText(limit * 4)}. Chọn cách tải bằng Git nếu phù hợp.`, true); return; }
  busy = true; controls(); $('progress').hidden = false; $('progress').value = 0;
  try {
    status('Đang chuẩn bị công cụ…', 'Lần đầu có thể mất một lúc để tải bộ xử lý. Video của bạn vẫn ở trên máy.');
    engine = new FFmpeg(); const ffmpeg = engine;
    const base = new URL('./ffmpeg/', location.href);
    let cutting = false;
    ffmpeg.on('progress', event => { if (cutting && id === job && Number.isFinite(event.progress)) $('progress').value = Math.min(60, 20 + Math.max(0, event.progress) * 40); });
    await ffmpeg.load({ classWorkerURL: workerURL, coreURL: new URL('ffmpeg-core.js', base).href, wasmURL: new URL('ffmpeg-core.wasm', base).href });
    if (id !== job) return;
    status('Đang đọc video và tìm điểm chia…');
    await ffmpeg.writeFile('input.mp4', new Uint8Array(await file.arrayBuffer()));
    const original = await inspect(ffmpeg, 'input.mp4', 'original.json');
    const plan = planFourParts(original, limit);
    const brand = original.format?.tags?.major_brand?.trim();
    const formatOptions = 'movflags=+faststart' + (brand && /^[a-zA-Z0-9]{4}$/.test(brand) ? `:brand=${brand}` : '');
    status('Đang chia thành 4 video…', 'Sao chép trực tiếp luồng hình và tiếng, không mã hóa lại.'); $('progress').value = 20; cutting = true;
    const code = await ffmpeg.exec(['-i', 'input.mp4', '-map', '0', '-c', 'copy', '-f', 'segment', '-segment_times', plan.cuts.map(n => n.toFixed(6)).join(','), '-segment_time_delta', '0.00001', '-reset_timestamps', '1', '-segment_format', 'mp4', '-segment_format_options', formatOptions, 'part_%d.mp4']);
    cutting = false;
    if (code !== 0) throw new Error('Không chia được tệp ở chế độ giữ nguyên dữ liệu. Công cụ không chuyển sang mã hóa lại.');
    const files = (await ffmpeg.listDir('/')).filter(entry => /^part_\d+\.mp4$/.test(entry.name)).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    if (files.length !== 4) throw new Error('Các keyframe của video không tạo được đúng 4 phần. Chưa có kết quả đạt yêu cầu.');
    const probes = [], parts = [];
    for (let i = 0; i < 4; i++) {
      status(`Đang kiểm tra phần ${i + 1}/4…`, 'Đối chiếu mã dữ liệu và thông số hình/tiếng với bản gốc.'); $('progress').value = 60 + (i + 1) * 8;
      probes.push(await inspect(ffmpeg, files[i].name, `check-${i}.json`));
      const data = await ffmpeg.readFile(files[i].name);
      if (data.byteLength >= limit) throw new Error(`Phần ${i + 1} có dung lượng ${sizeText(data.byteLength)}, vượt giới hạn đã chọn. Keyframe và phần đầu MP4 khiến 4 phần chưa vừa dung lượng; không giảm chất lượng để ép tệp.`);
      parts.push({ data, duration: Number(probes[i].format.duration), size: data.byteLength });
    }
    const verified = verifyPreservation(original, probes);
    if (id !== job) return;
    const prefix = file.name.replace(/\.mp4$/i, '').replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_');
    const report = { original: file.name, method: 'stream copy, keyframe boundaries, MP4', mediaDataIdentical: true, sourceDuration: plan.duration, cuts: plan.cuts, checkedStreams: verified, limitBytes: limit, parts: [] };
    parts.forEach((part, i) => {
      const filename = `${prefix}_phan_${i + 1}.mp4`, url = urlFor(new Blob([part.data], { type: 'video/mp4' }));
      const card = document.createElement('article'), title = document.createElement('h3'), info = document.createElement('p'), video = document.createElement('video'), download = document.createElement('a');
      title.textContent = `Phần ${i + 1}`; info.textContent = `${timeText(part.duration)} · ${sizeText(part.size)}`;
      video.src = url; video.controls = true; video.playsInline = true; video.preload = 'metadata'; video.setAttribute('aria-label', `Xem video phần ${i + 1}`);
      download.href = url; download.download = filename; download.className = 'download'; download.textContent = `Tải phần ${i + 1}`;
      card.append(title, info, video, download); $('parts').append(card);
      report.parts.push({ file: filename, bytes: part.size, duration: part.duration });
    });
    $('manifest').href = urlFor(new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })); $('manifest').download = `${prefix}_kiem_tra.json`;
    $('verification').textContent = 'Đã xác nhận: dữ liệu nén của hình và tiếng khớp với tệp gốc; cả 4 tệp đều vừa giới hạn đã chọn.';
    $('results').hidden = false; $('progress').value = 100;
    status('Đã tạo đủ 4 video.', 'Tải từng phần bên dưới, sau đó đưa các tệp MP4 lên GitHub.');
  } catch (error) {
    if (id === job) { clearResults(); status('Chưa tạo được 4 phần đạt yêu cầu.', error?.message || 'Trình duyệt không đủ bộ nhớ hoặc không xử lý được tệp này.', true); }
  } finally {
    if (id === job) { engine?.terminate(); engine = null; busy = false; controls(); }
  }
});
