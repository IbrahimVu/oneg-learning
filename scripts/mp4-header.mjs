import { open } from 'node:fs/promises';

// Reject empty placeholders before exposing a video link. This is a lightweight
// container-header check; playback is checked separately for uploaded media.
export async function hasMp4Header(path) {
  const file = await open(path, 'r');
  try {
    if ((await file.stat()).size < 32) return false;
    const header = Buffer.alloc(16);
    const { bytesRead } = await file.read(header, 0, header.length, 0);
    return bytesRead === header.length && header.toString('ascii', 4, 8) === 'ftyp';
  } finally {
    await file.close();
  }
}
