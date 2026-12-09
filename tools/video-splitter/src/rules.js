export const MIB = 1024 * 1024;

export function planFourParts(probe, limitBytes) {
  const formats = String(probe.format?.format_name || '').split(',');
  const brand = String(probe.format?.tags?.major_brand || '').trim();
  if (!formats.includes('mp4') || !brand || brand === 'qt' || /^3g[2p]/i.test(brand)) throw new Error('Nội dung tệp không phải MP4 gốc được hỗ trợ. Công cụ không đổi container để tránh thay định dạng.');
  const video = probe.streams.find(s => s.codec_type === 'video' && !s.disposition?.attached_pic);
  if (!video) throw new Error('Tệp không có luồng hình video để chia.');
  const duration = Number(probe.format?.duration || video.duration);
  if (!(duration > 0)) throw new Error('Không đọc được thời lượng video.');
  const boundaries = [{ bytes: 0, time: 0 }];
  let bytes = 0, firstKey = true;
  for (const packet of probe.packets || []) {
    if (Number(packet.stream_index) === video.index && packet.flags?.includes('K')) {
      const time = Number(packet.pts_time);
      if (firstKey) firstKey = false;
      else if (time > boundaries.at(-1).time && time < duration) boundaries.push({ bytes, time });
    }
    bytes += Number(packet.size) || 0;
  }
  boundaries.push({ bytes, time: duration });
  const weights = boundaries.slice(1).map((b, i) => b.bytes - boundaries[i].bytes);
  if (weights.length < 4) throw new Error('Video không có đủ keyframe để tạo 4 phần độc lập mà không mã hóa lại.');
  if (!bytes) throw new Error('Không đọc được dữ liệu hình và tiếng của video.');
  let low = weights.reduce((largest, size) => Math.max(largest, size), Math.ceil(bytes / 4)), high = bytes;
  const groupsNeeded = capacity => {
    let groups = 1, sum = 0;
    for (const size of weights) {
      if (sum + size > capacity) { groups++; sum = 0; }
      sum += size;
    }
    return groups;
  };
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (groupsNeeded(mid) <= 4) high = mid; else low = mid + 1;
  }
  if (low >= limitBytes) throw new Error('Không thể xếp các đoạn giữa keyframe thành 4 phần vừa giới hạn đã chọn. Hãy chọn tải bằng Git nếu phù hợp; công cụ không giảm chất lượng để ép dung lượng.');
  const indexes = [];
  let sum = 0, remaining = 4;
  for (let i = weights.length - 1; i >= 0; i--) {
    if (sum + weights[i] > low || i + 1 < remaining) {
      indexes.unshift(i + 1); remaining--; sum = 0;
    }
    sum += weights[i];
  }
  if (indexes.length !== 3) throw new Error('Không xác định được đúng 3 điểm chia.');
  return { cuts: indexes.map(i => boundaries[i].time), duration, payloadBytes: bytes, maxPayloadBytes: low };
}

const fields = ['codec_type', 'codec_name', 'profile', 'codec_tag_string', 'width', 'height', 'pix_fmt', 'sample_rate', 'channels', 'channel_layout', 'sample_aspect_ratio', 'color_space', 'color_transfer', 'color_primaries'];
const mediaStreams = probe => probe.streams.filter(s => ['video', 'audio'].includes(s.codec_type) && !s.disposition?.attached_pic);
const hashes = (probe, index) => (probe.packets || []).filter(p => Number(p.stream_index) === index).map(p => {
  if (!p.data_hash) throw new Error('Chưa đọc được mã kiểm tra dữ liệu hình/tiếng.');
  return p.data_hash;
});

export function verifyPreservation(original, parts) {
  if (parts.length !== 4) throw new Error('Kết quả không có đúng 4 video.');
  const source = mediaStreams(original);
  for (let i = 0; i < parts.length; i++) {
    const streams = mediaStreams(parts[i]);
    if (streams.length !== source.length) throw new Error(`Phần ${i + 1} thiếu luồng hình hoặc tiếng.`);
    source.forEach((stream, index) => {
      for (const field of fields) {
        if (String(stream[field] ?? '') !== String(streams[index][field] ?? '')) throw new Error(`Phần ${i + 1} thay đổi thông số ${field}; chưa thể xác nhận giữ nguyên định dạng.`);
      }
    });
  }
  const counts = [];
  source.forEach((stream, index) => {
    const expected = hashes(original, stream.index);
    const actual = parts.flatMap(part => hashes(part, mediaStreams(part)[index].index));
    if (expected.length !== actual.length || expected.some((hash, i) => hash !== actual[i])) throw new Error('Dữ liệu hình/tiếng của 4 phần chưa khớp hoàn toàn với gốc. Công cụ dừng để tránh cung cấp bản chia không đạt yêu cầu.');
    counts.push({ type: stream.codec_type, codec: stream.codec_name, packets: expected.length });
  });
  return counts;
}
