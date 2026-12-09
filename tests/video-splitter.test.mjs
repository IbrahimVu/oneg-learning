import test from 'node:test';
import assert from 'node:assert/strict';
import { planFourParts, verifyPreservation } from '../tools/video-splitter/src/rules.js';

const stream = { index: 0, codec_type: 'video', codec_name: 'h264', profile: 'High', width: 1920, height: 1080, pix_fmt: 'yuv420p' };
function fixture(weights) {
  return { streams: [stream], format: { duration: weights.length * 2, format_name: 'mov,mp4,m4a,3gp,3g2,mj2', tags: { major_brand: 'isom' } }, packets: weights.map((size, i) => ({ stream_index: 0, size, flags: 'K_', pts_time: String(i * 2), data_hash: `SHA256:frame${i}` })) };
}
test('renaming a different container to MP4 cannot bypass format preservation', () => {
  const probe = fixture([1, 1, 1, 1]); probe.format.format_name = 'matroska,webm';
  assert.throws(() => planFourParts(probe, 10), /không phải MP4/);
});
test('QuickTime MOV is not silently remuxed to MP4', () => {
  const probe = fixture([1, 1, 1, 1]); probe.format.tags.major_brand = 'qt  ';
  assert.throws(() => planFourParts(probe, 10), /không phải MP4/);
});
test('four outputs balance encoded bytes instead of assuming equal bitrate', () => {
  const plan = planFourParts(fixture([8, 2, 2, 2, 2, 2, 2, 2, 2, 8]), 9);
  assert.deepEqual(plan.cuts, [2, 10, 18]);
  assert.equal(plan.maxPayloadBytes, 8);
});
test('exactly four GOPs produce exactly three cuts', () => {
  assert.deepEqual(planFourParts(fixture([1, 2, 3, 4]), 5).cuts, [2, 4, 6]);
});
test('too few independently decodable starts is rejected', () => {
  assert.throws(() => planFourParts(fixture([1, 1, 1]), 10), /không có đủ keyframe/);
});
test('an indivisible large GOP cannot pass an upload limit', () => {
  assert.throws(() => planFourParts(fixture([1, 1, 11, 1]), 10), /vừa giới hạn/);
});
const source = fixture([1, 1, 1, 1]);
const parts = source.packets.map(packet => ({ streams: [structuredClone(stream)], packets: [structuredClone(packet)] }));
test('all compressed packets in order and original stream parameters pass', () => {
  assert.deepEqual(verifyPreservation(source, parts), [{ type: 'video', codec: 'h264', packets: 4 }]);
});
test('a missing packet is rejected', () => {
  const changed = structuredClone(parts); changed[2].packets = [];
  assert.throws(() => verifyPreservation(source, changed), /chưa khớp/);
});
test('changed packet bytes are rejected even when codec is unchanged', () => {
  const changed = structuredClone(parts); changed[2].packets[0].data_hash = 'SHA256:changed';
  assert.throws(() => verifyPreservation(source, changed), /chưa khớp/);
});
test('resolution changes are rejected', () => {
  const changed = structuredClone(parts); changed[2].streams[0].width = 1280;
  assert.throws(() => verifyPreservation(source, changed), /thay đổi thông số width/);
});
