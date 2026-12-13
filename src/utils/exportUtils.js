// Copy and download helpers. Everything happens locally in the browser.
import {
  CHAR_WIDTH_EM,
  FONT_STACK,
  LINE_HEIGHT_EM,
  cellColorHex,
  escapeHtml,
  toColoredHtml,
} from '../features/ascii/asciiEngine.js';

const MAX_CANVAS_SIDE = 12000;
const MAX_CANVAS_AREA = 90_000_000;

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall through to the legacy approach (e.g. insecure context).
    }
  }
  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
  document.body.appendChild(area);
  area.select();
  const ok = document.execCommand('copy');
  area.remove();
  if (!ok) throw new Error('Copy failed. Select the text and copy it manually.');
}

export function downloadText(text, filename) {
  downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), filename);
}

export function buildHtmlDocument(result, { mode, textColor, background, fontSize, title }) {
  const body = toColoredHtml(result, mode, textColor);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title || 'ASCII art')}</title>
<style>
  html, body { margin: 0; background: ${background}; }
  pre {
    margin: 0;
    padding: 24px;
    width: max-content;
    min-width: 100%;
    box-sizing: border-box;
    color: ${textColor};
    font-family: ${FONT_STACK};
    font-size: ${fontSize}px;
    line-height: ${LINE_HEIGHT_EM};
    white-space: pre;
    font-variant-ligatures: none;
  }
</style>
</head>
<body>
<pre>${body}</pre>
</body>
</html>
`;
}

export function downloadHtml(result, options, filename) {
  const html = buildHtmlDocument(result, options);
  downloadBlob(new Blob([html], { type: 'text/html;charset=utf-8' }), filename);
}

async function ensureMonoFont() {
  try {
    if (document.fonts?.load) await document.fonts.load('400 16px "DM Mono"');
  } catch {
    // The fallback monospace font is used instead.
  }
}

/**
 * Draws the ASCII grid onto a canvas. Each glyph is centered in its own cell,
 * so colors and alignment stay exact whatever font ends up being used.
 */
export async function renderAsciiToCanvas(
  result,
  { mode, textColor, background, fontSize, scale = 2 },
) {
  await ensureMonoFont();

  const cellW = fontSize * CHAR_WIDTH_EM;
  const cellH = fontSize * LINE_HEIGHT_EM;
  const naturalW = result.cols * cellW;
  const naturalH = result.rows * cellH;
  const fit = Math.min(
    scale,
    MAX_CANVAS_SIDE / naturalW,
    MAX_CANVAS_SIDE / naturalH,
    Math.sqrt(MAX_CANVAS_AREA / (naturalW * naturalH)),
  );

  const cw = cellW * fit;
  const ch = cellH * fit;
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(naturalW * fit));
  canvas.height = Math.max(1, Math.ceil(naturalH * fit));

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.font = `${fontSize * fit}px ${FONT_STACK}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let activeColor = null;
  for (let y = 0; y < result.rows; y++) {
    const row = result.grid[y];
    for (let x = 0; x < row.length; x++) {
      const glyph = row[x];
      if (glyph === ' ') continue;
      const color = cellColorHex(result, x, y, mode, textColor);
      if (color !== activeColor) {
        ctx.fillStyle = color;
        activeColor = color;
      }
      ctx.fillText(glyph, (x + 0.5) * cw, (y + 0.5) * ch);
    }
  }
  return canvas;
}

export function canvasToBlob(canvas, type = 'image/png') {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('The image could not be created. Try a smaller width or font size.'));
    }, type);
  });
}

export async function downloadPng(result, options, filename) {
  const canvas = await renderAsciiToCanvas(result, { ...options, scale: 2 });
  const blob = await canvasToBlob(canvas);
  canvas.width = 0;
  canvas.height = 0;
  downloadBlob(blob, filename);
}

/** Record a short, framed WebM loop from the ASCII render. */
export async function downloadVideo(result, options, filename, motion = 'zoom') {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('Video export is not supported by this browser. Try a recent version of Chrome or Firefox.');
  }
  const source = await renderAsciiToCanvas(result, { ...options, scale: 1 });
  const maxSide = 680;
  const ratio = Math.min(1, maxSide / source.width, maxSide / source.height);
  const artWidth = Math.max(2, Math.round(source.width * ratio / 2) * 2);
  const artHeight = Math.max(2, Math.round(source.height * ratio / 2) * 2);
  const padding = Math.max(20, Math.round(Math.min(artWidth, artHeight) * 0.07));
  const canvas = document.createElement('canvas');
  canvas.width = artWidth + padding * 2;
  canvas.height = artHeight + padding * 2;
  const ctx = canvas.getContext('2d');
  const stream = canvas.captureStream(24);
  const mimeType = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
    .find((type) => MediaRecorder.isTypeSupported(type));
  const recorder = new MediaRecorder(stream, {
    ...(mimeType ? { mimeType } : {}),
    videoBitsPerSecond: 850_000,
  });
  const chunks = [];
  recorder.ondataavailable = (event) => event.data.size && chunks.push(event.data);
  const completed = new Promise((resolve, reject) => {
    recorder.onerror = () => reject(new Error('Video recording failed. Please try again.'));
    recorder.onstop = () => resolve(new Blob(chunks, { type: recorder.mimeType || 'video/webm' }));
  });
  const duration = 5000;
  const started = performance.now();
  recorder.start();
  await new Promise((resolve) => {
    const frame = (now) => {
      const t = Math.min(1, (now - started) / duration);
      const phase = t * Math.PI * 2;
      const wave = Math.sin(phase);
      const ease = (1 - Math.cos(phase)) / 2;
      let zoom = 1;
      let dx = 0;
      let dy = 0;
      if (motion === 'zoom') zoom = 1.008 + ease * 0.025;
      if (motion === 'drift') {
        dx = wave * canvas.width * 0.008;
        dy = Math.cos(t * Math.PI * 2) * canvas.height * 0.008;
        zoom = 1.025;
      }
      if (motion === 'pulse') zoom = 1.012 + ease * 0.012;
      if (motion === 'heartbeat') {
        const beat = Math.pow(Math.max(0, Math.sin(phase * 2)), 12);
        zoom = 1 + beat * 0.025;
      }
      ctx.fillStyle = options.background;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const glow = ctx.createRadialGradient(
        canvas.width * (motion === 'aurora' ? 0.5 + wave * 0.12 : 0.5),
        canvas.height * (motion === 'aurora' ? 0.5 + Math.cos(phase) * 0.08 : 0.5),
        0,
        canvas.width * (motion === 'aurora' ? 0.5 + wave * 0.12 : 0.5),
        canvas.height * (motion === 'aurora' ? 0.5 + Math.cos(phase) * 0.08 : 0.5),
        Math.max(canvas.width, canvas.height) * 0.72,
      );
      glow.addColorStop(0, 'rgba(255,255,255,0.045)');
      glow.addColorStop(1, 'rgba(0,0,0,0.12)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (motion === 'aurora') {
        const aura = ctx.createLinearGradient(0, canvas.height * (0.2 + wave * 0.15), canvas.width, canvas.height * (0.8 - wave * 0.15));
        aura.addColorStop(0, 'rgba(255,120,183,0.10)');
        aura.addColorStop(0.48, 'rgba(167,139,250,0.08)');
        aura.addColorStop(1, 'rgba(255,255,255,0.015)');
        ctx.fillStyle = aura;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        zoom = 1.008 + ease * 0.016;
        dx = wave * canvas.width * 0.004;
        dy = Math.cos(phase) * canvas.height * 0.003;
      }
      const drawW = artWidth * 0.9 * zoom;
      const drawH = artHeight * 0.9 * zoom;
      const x = (canvas.width - drawW) / 2 + dx;
      const y = (canvas.height - drawH) / 2 + dy;
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,0.28)';
      ctx.shadowBlur = Math.max(8, padding * 0.45);
      ctx.drawImage(source, x, y, drawW, drawH);
      ctx.restore();
      if (motion === 'heartbeat') drawFloatingHearts(ctx, canvas.width, canvas.height, t);
      if (motion === 'starlight') drawStarlight(ctx, canvas.width, canvas.height, t);
      if (motion === 'shimmer') drawShimmer(ctx, canvas.width, canvas.height, t);
      if (t < 1) requestAnimationFrame(frame);
      else resolve();
    };
    requestAnimationFrame(frame);
  });
  recorder.stop();
  const blob = await completed;
  stream.getTracks().forEach((track) => track.stop());
  source.width = 0;
  source.height = 0;
  canvas.width = 0;
  canvas.height = 0;
  if (!blob.size) throw new Error('The video could not be created. Please try again.');
  downloadBlob(blob, filename);
}

function drawHeart(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.32);
  ctx.bezierCurveTo(x - size * 0.85, y - size * 0.18, x - size * 0.5, y - size * 0.8, x, y - size * 0.28);
  ctx.bezierCurveTo(x + size * 0.5, y - size * 0.8, x + size * 0.85, y - size * 0.18, x, y + size * 0.32);
  ctx.fill();
}

function drawFloatingHearts(ctx, width, height, t) {
  const hearts = [
    [0.12, 0.82, 0.024, 0.18], [0.86, 0.74, 0.018, 0.65], [0.2, 0.56, 0.014, 0.38],
    [0.77, 0.48, 0.022, 0.05], [0.36, 0.9, 0.012, 0.76], [0.92, 0.88, 0.013, 0.48],
  ];
  hearts.forEach(([x, y, size, offset], index) => {
    const progress = (t + offset) % 1;
    ctx.save();
    ctx.globalAlpha = Math.sin(progress * Math.PI) * 0.42;
    ctx.fillStyle = index % 2 ? '#ffffff' : '#f2a6c8';
    drawHeart(ctx, x * width + Math.sin(progress * Math.PI * 2) * 5, (y - progress * 0.2) * height, size * width);
    ctx.restore();
  });
}

function drawStarlight(ctx, width, height, t) {
  for (let i = 0; i < 18; i++) {
    const x = ((i * 0.61803398875) % 1) * width;
    const y = ((i * 0.38196601125 + t * 0.04) % 1) * height;
    const twinkle = 0.15 + (Math.sin(t * Math.PI * 4 + i * 2.1) + 1) * 0.22;
    const radius = i % 4 === 0 ? 1.5 : 0.8;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,255,255,${twinkle})`;
    ctx.fill();
  }
}

function drawShimmer(ctx, width, height, t) {
  const center = ((t * 1.35) % 1.4 - 0.2) * width;
  const gradient = ctx.createLinearGradient(center - width * 0.13, 0, center + width * 0.13, height);
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.5, 'rgba(255,255,255,0.10)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
}

export function baseFilename(file) {
  const raw = file?.name ? file.name.replace(/\.[^.]+$/, '') : 'image';
  const safe = raw.replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'image';
  return `${safe}-ascii`;
}
