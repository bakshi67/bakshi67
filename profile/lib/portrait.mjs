import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

export async function buildPortraitGrid(avatarPath, cropCfg, size = 40) {
  let resolved = avatarPath;
  try {
    await fs.access(resolved);
  } catch {
    const alt = path.join(path.dirname(path.dirname(resolved)), 'avatar.jpeg');
    resolved = alt;
  }

  const img = sharp(resolved).rotate();
  const meta = await img.metadata();
  const imgW = meta.width || 800;
  const imgH = meta.height || 800;

  const crop = cropCfg || { left: 0.24, top: 0.01, width: 0.67, height: 0.49 };
  const rawW = Math.round(imgW * crop.width);
  const rawH = Math.round(imgH * crop.height);
  const side = Math.max(40, Math.min(rawW, rawH, imgW, imgH));
  const left = Math.max(0, Math.min(imgW - side, Math.round(imgW * crop.left + (rawW - side) / 2)));
  const top = Math.max(0, Math.min(imgH - side, Math.round(imgH * crop.top)));

  const { data } = await img
    .extract({ left, top, width: side, height: side })
    .resize(size, size, { kernel: sharp.kernel.lanczos3 })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = [];
  for (let i = 0; i < size * size; i += 1) {
    const r = data[i * 3];
    const g = data[i * 3 + 1];
    const b = data[i * 3 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const sat = Math.max(r, g, b) - Math.min(r, g, b);
    pixels.push({ r, g, b, lum, sat });
  }

  // Estimate wall background from top-left and top-right corners
  const cornerIdx = [0, 1, 2, size - 3, size - 2, size - 1, size, size * 2 - 1];
  let bgR = 0;
  let bgG = 0;
  let bgB = 0;
  for (const idx of cornerIdx) {
    bgR += pixels[idx].r;
    bgG += pixels[idx].g;
    bgB += pixels[idx].b;
  }
  bgR /= cornerIdx.length;
  bgG /= cornerIdx.length;
  bgB /= cornerIdx.length;

  const isWallCandidate = (idx) => {
    const p = pixels[idx];
    const dist = Math.hypot(p.r - bgR, p.g - bgG, p.b - bgB);
    return p.lum > 140 && p.sat < 44 && dist < 76;
  };

  // Flood-fill plain background from top, left, and right edges (not bottom center where neck/collar sit)
  const isBg = new Uint8Array(size * size);
  const queue = [];
  const pushIfBg = (r, c) => {
    if (r < 0 || r >= size || c < 0 || c >= size) return;
    const idx = r * size + c;
    if (isBg[idx]) return;
    if (isWallCandidate(idx)) {
      isBg[idx] = 1;
      queue.push([r, c]);
    }
  };

  for (let c = 0; c < size; c += 1) pushIfBg(0, c);
  for (let r = 0; r < size; r += 1) {
    pushIfBg(r, 0);
    pushIfBg(r, size - 1);
  }

  while (queue.length > 0) {
    const [r, c] = queue.shift();
    pushIfBg(r - 1, c);
    pushIfBg(r + 1, c);
    pushIfBg(r, c - 1);
    pushIfBg(r, c + 1);
  }

  const fgLums = [];
  for (let i = 0; i < pixels.length; i += 1) {
    if (!isBg[i]) fgLums.push(pixels[i].lum);
  }
  fgLums.sort((a, b) => a - b);
  const lo = fgLums[Math.floor(fgLums.length * 0.06)] ?? 30;
  const hi = fgLums[Math.floor(fgLums.length * 0.94)] ?? 210;
  const span = Math.max(20, hi - lo);

  // Returns grid of normalized brightness 0..1 (or -1 for empty background)
  const grid = [];
  for (let r = 0; r < size; r += 1) {
    const row = [];
    for (let c = 0; c < size; c += 1) {
      const idx = r * size + c;
      if (isBg[idx]) {
        row.push(-1);
      } else {
        const norm = Math.max(0, Math.min(1, (pixels[idx].lum - lo) / span));
        row.push(norm);
      }
    }
    grid.push(row);
  }
  return grid;
}

export function shadeForMode(normLum, mode) {
  if (normLum < 0) return 0; // empty background square
  const bucket = Math.max(0, Math.min(6, Math.round(normLum * 6)));
  // Light mode: dark hair/eyes = shade 7 (deepest), bright skin = shade 1 (lightest)
  // Dark mode: flipped so bright skin = shade 7 (brightest red), dark hair/shadows = shade 1
  return mode === 'light' ? 7 - bucket : 1 + bucket;
}
