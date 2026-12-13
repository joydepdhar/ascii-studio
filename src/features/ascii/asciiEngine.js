// Pure conversion logic: pixels in, characters out. No React in here.
import { drawImageScaled, getImageSize } from '../../utils/imageUtils.js';

// Monospace cell geometry. A character is 0.6em wide and a line is 1.1em
// tall, so the grid is resampled with this ratio to keep proportions right.
export const CHAR_WIDTH_EM = 0.6;
export const LINE_HEIGHT_EM = 1.1;
export const CELL_ASPECT = CHAR_WIDTH_EM / LINE_HEIGHT_EM;
export const FONT_STACK =
  '"DM Mono", ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';

export function getGridSize(srcWidth, srcHeight, cols) {
  const c = Math.max(1, Math.round(cols));
  const rows = Math.max(1, Math.round(c * (srcHeight / srcWidth) * CELL_ASPECT));
  return { cols: c, rows };
}

/** Step 2 of the pipeline: resize the image to the character grid. */
export function sampleImage(image, cols, charset = 'standard') {
  const { width, height } = getImageSize(image);
  if (charset.startsWith('braille')) {
    const grid = getGridSize(width, height, cols);
    return drawImageScaled(image, grid.cols * 2, grid.rows * 4);
  }
  const grid = getGridSize(width, height, cols);
  return drawImageScaled(image, grid.cols, grid.rows);
}

export function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function luminance(r, g, b) {
  // Rec. 709 luminance must be measured in linear light, not gamma encoded
  // sRGB. Convert back to sRGB so the rest of the renderer can keep using 0–255.
  const linear = (v) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  const y = 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
  return 255 * (y <= 0.0031308 ? y * 12.92 : 1.055 * y ** (1 / 2.4) - 0.055);
}

/**
 * Steps 3-5: brightness -> character.
 * Returns { cols, rows, grid, lines, text, colors } where `grid` holds one
 * array of characters per row and `colors` holds RGB triplets per cell.
 */
export function convertImageData(imageData, { ramp, invert = false, background = '#000000', braille = false, dither = false }) {
  const { width, height, data } = imageData;
  const chars = Array.from(ramp);
  const last = chars.length - 1;
  const [br, bg, bb] = hexToRgb(background);
  const cols = braille ? Math.floor(width / 2) : width;
  const rows = braille ? Math.floor(height / 4) : height;
  const colors = new Uint8ClampedArray(cols * rows * 3);
  const grid = new Array(rows);
  const tones = new Float32Array(width * height);

  // A small percentile stretch uses the full character ramp for both hazy
  // portraits and high contrast photos without letting a few outliers dominate.
  const histogram = new Uint32Array(256);
  for (let p = 0; p < width * height; p++) {
    const i = p * 4;
    const a = data[i + 3] / 255;
    const y = luminance(data[i] * a + br * (1 - a), data[i + 1] * a + bg * (1 - a), data[i + 2] * a + bb * (1 - a));
    tones[p] = y;
    histogram[Math.round(y)]++;
  }
  const percentile = (fraction) => {
    const target = Math.floor(width * height * fraction);
    let count = 0;
    for (let i = 0; i < histogram.length; i++) {
      count += histogram[i];
      if (count > target) return i;
    }
    return 255;
  };
  const shadow = percentile(0.02);
  const highlight = percentile(0.98);
  const toneRange = Math.max(1, highlight - shadow);

  // Preserve broad tonal range while avoiding aggressive per-image contrast
  // stretching. A gentle gamma lift keeps faces readable without clipping.
  const toneAt = (index) => {
    const normalized = Math.max(0, Math.min(1, (tones[index] - shadow) / toneRange));
    return normalized ** 0.88;
  };

  let dottedTones = null;
  if (braille && dither) {
    // Floyd–Steinberg error diffusion spreads midtones over nearby dots,
    // producing smoother gradients than a hard threshold at every pixel.
    dottedTones = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const i = y * width + x;
        let level = toneAt(i);
        if (invert) level = 1 - level;
        level = Math.max(0, Math.min(1, level + dottedTones[i]));
        const dot = level >= 0.5 ? 1 : 0;
        dottedTones[i] = dot;
        const error = level - dot;
        if (x + 1 < width) dottedTones[i + 1] += error * (7 / 16);
        if (y + 1 < height) {
          if (x > 0) dottedTones[i + width - 1] += error * (3 / 16);
          dottedTones[i + width] += error * (5 / 16);
          if (x + 1 < width) dottedTones[i + width + 1] += error * (1 / 16);
        }
      }
    }
  }

  if (braille) {
    // Unicode Braille order: left 1,2,3,7 then right 4,5,6,8.
    const dots = [1, 2, 4, 64, 8, 16, 32, 128];
    for (let y = 0; y < rows; y++) {
      const row = new Array(cols);
      for (let x = 0; x < cols; x++) {
        let mask = 0;
        let rr = 0;
        let gg = 0;
        let bl = 0;
        for (let p = 0; p < 8; p++) {
          const px = x * 2 + (p >= 4 ? 1 : 0);
          const py = y * 4 + (p < 4 ? p : p - 4);
          const src = (py * width + px) * 4;
          const alpha = data[src + 3] / 255;
          const tone = tones[py * width + px];
          let level = toneAt(py * width + px);
          if (invert) level = 1 - level;
          if (dither ? dottedTones[py * width + px] : level >= 0.5) mask |= dots[p];
          rr += data[src] * alpha + br * (1 - alpha);
          gg += data[src + 1] * alpha + bg * (1 - alpha);
          bl += data[src + 2] * alpha + bb * (1 - alpha);
        }
        row[x] = String.fromCodePoint(0x2800 + mask);
        const dst = (y * cols + x) * 3;
        colors[dst] = rr / 8;
        colors[dst + 1] = gg / 8;
        colors[dst + 2] = bl / 8;
      }
      grid[y] = row;
    }
    const lines = grid.map((row) => row.join(''));
    return { cols, rows, grid, lines, text: lines.join('\n'), colors };
  }

  for (let y = 0; y < height; y++) {
    const row = new Array(width);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const a = data[i + 3] / 255;
      // Blend transparent pixels onto the chosen background.
      const r = data[i] * a + br * (1 - a);
      const g = data[i + 1] * a + bg * (1 - a);
      const b = data[i + 2] * a + bb * (1 - a);

      let level = toneAt(y * width + x);
      // Slightly lift midtones to keep facial features and soft details legible.
      if (invert) level = 1 - level;
      row[x] = chars[Math.min(last, Math.floor(level * chars.length))];

      const c = (y * width + x) * 3;
      colors[c] = r;
      colors[c + 1] = g;
      colors[c + 2] = b;
    }
    grid[y] = row;
  }

  const lines = grid.map((row) => row.join(''));
  return { cols: width, rows: height, grid, lines, text: lines.join('\n'), colors };
}

export function convertImage(image, options) {
  return convertImageData(sampleImage(image, options.width, options.charset), {
    ...options,
    braille: options.charset.startsWith('braille'),
    dither: options.charset === 'braille-dither',
  });
}

/** Color of one cell for the active color mode, as { r, g, b } or a hex string. */
export function cellColorHex(result, x, y, mode, monoColor) {
  if (mode === 'mono') return monoColor;
  const i = (y * result.cols + x) * 3;
  let r = result.colors[i];
  let g = result.colors[i + 1];
  let b = result.colors[i + 2];
  if (mode === 'grayscale') {
    const l = Math.round(luminance(r, g, b));
    r = g = b = l;
  }
  // Keep six bits per channel: enough tonal detail for portraits while
  // grouping near-identical neighbours to keep exported HTML compact.
  const q = (v) => Math.min(255, (v + 2) & 0xfc);
  return `#${[q(r), q(g), q(b)].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

export function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** HTML for the <pre> body. Adjacent cells of one color share a single span. */
export function toColoredHtml(result, mode, monoColor) {
  if (mode === 'mono') return escapeHtml(result.text);

  const rows = new Array(result.rows);
  for (let y = 0; y < result.rows; y++) {
    let line = '';
    let run = null;
    let buf = '';
    const flush = () => {
      if (!buf) return;
      line += run ? `<span style="color:${run}">${buf}</span>` : buf;
      buf = '';
    };
    const row = result.grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === ' ') {
        buf += ' ';
        continue;
      }
      const color = cellColorHex(result, x, y, mode, monoColor);
      if (color !== run) {
        flush();
        run = color;
      }
      buf += escapeHtml(ch);
    }
    flush();
    rows[y] = line;
  }
  return rows.join('\n');
}

/** A shaded sphere used as a decorative illustration. `angle` orbits the light. */
export function renderSphere(cols, rows, angle = 0) {
  const ramp = ' .:-=+*#%@';
  const n = ramp.length;
  const W = cols * CHAR_WIDTH_EM;
  const H = rows * LINE_HEIGHT_EM;
  const R = (Math.min(W, H) / 2) * 0.96;
  const lx = Math.cos(angle) * 0.85;
  const ly = Math.sin(angle) * 0.55;
  const lz = 0.55;
  const ll = Math.hypot(lx, ly, lz);

  const lines = [];
  for (let y = 0; y < rows; y++) {
    const ny = ((y + 0.5) * LINE_HEIGHT_EM - H / 2) / R;
    let row = '';
    for (let x = 0; x < cols; x++) {
      const nx = ((x + 0.5) * CHAR_WIDTH_EM - W / 2) / R;
      const d2 = nx * nx + ny * ny;
      if (d2 > 1) {
        row += ' ';
        continue;
      }
      const nz = Math.sqrt(1 - d2);
      const light = Math.max(0, nx * lx + ny * ly + nz * lz) / ll;
      const level = 0.06 + 0.94 * light;
      row += ramp[Math.min(n - 1, Math.floor(level * n))];
    }
    lines.push(row);
  }
  return lines.join('\n');
}
