// Turns the photo into a 40x40 grid: null = background square, 0..1 = brightness of the subject.
import sharp from 'sharp';

const inShape = (s, x, y) =>
  s.type === 'ellipse'
    ? ((x - s.cx) / s.rx) ** 2 + ((y - s.cy) / s.ry) ** 2 <= 1
    : x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h;

export async function avatarGrid(file, cfg, N = 40) {
  const { left, top, size } = cfg.crop;
  const SUB = 6; // samples per cell side
  const px = N * SUB;
  const { data } = await sharp(file)
    .rotate()
    .extract({ left, top, width: size, height: size })
    .resize(px, px)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const scale = size / px;
  const cells = new Array(N * N).fill(null);
  const raw = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      let sum = 0, n = 0;
      for (let j = 0; j < SUB; j++) {
        for (let i = 0; i < SUB; i++) {
          const X = c * SUB + i, Y = r * SUB + j;
          // position in the original photo, so shapes in config.json use photo pixels
          const ox = left + (X + 0.5) * scale, oy = top + (Y + 0.5) * scale;
          if (!(cfg.include ?? []).some((s) => inShape(s, ox, oy))) continue;
          if ((cfg.exclude ?? []).some((s) => inShape(s, ox, oy))) continue;
          const k = (Y * px + X) * 3;
          const R = data[k] / 255, G = data[k + 1] / 255, B = data[k + 2] / 255;
          const max = Math.max(R, G, B), min = Math.min(R, G, B);
          const sat = max ? (max - min) / max : 0;
          // the wall is a mid-bright, muted beige/grey: skip it. Dark hair/shirt and saturated skin stay.
          // Set "skipWall": false in config.json for images with a plain black background.
          if (cfg.skipWall !== false && max > (cfg.wallMinBrightness ?? 0.38) && sat < (cfg.skinMinSaturation ?? 0.47)) continue;
          sum += 0.299 * R + 0.587 * G + 0.114 * B;
          n++;
        }
      }
      if (n >= SUB * SUB * 0.45) raw.push([r * N + c, sum / n]);
    }
  }
  // stretch contrast between the 4th and 97th percentile
  const sorted = raw.map((x) => x[1]).sort((a, b) => a - b);
  const lo = sorted[Math.floor(sorted.length * 0.04)] ?? 0;
  const hi = sorted[Math.floor(sorted.length * 0.97)] ?? 1;
  for (const [idx, v] of raw) cells[idx] = Math.min(1, Math.max(0, (v - lo) / (hi - lo || 1))) ** 0.9;
  return { N, cells };
}
