// Image helpers: file validation, loading and high-quality downscaling.

export const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
export const MAX_PIXELS = 150_000_000; // refuse absurdly large decoded images
export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const ACCEPT_ATTR = '.png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif';
const EXTENSION_PATTERN = /\.(png|jpe?g|webp|gif)$/i;

export function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Returns an error message, or null when the file is acceptable. */
export function validateImageFile(file) {
  if (!file) return 'No file was selected.';
  const typeOk =
    ACCEPTED_TYPES.includes(file.type) || (!file.type && EXTENSION_PATTERN.test(file.name));
  if (!typeOk) return 'Unsupported file type. Use a PNG, JPG, WebP or GIF image.';
  if (file.size === 0) return 'This file is empty.';
  if (file.size > MAX_FILE_SIZE) {
    return `This file is ${formatBytes(file.size)}. The maximum size is 15 MB.`;
  }
  return null;
}

export function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('This image could not be read. The file may be damaged.'));
    image.src = url;
  });
}

export function getImageSize(image) {
  return {
    width: image.naturalWidth || image.width,
    height: image.naturalHeight || image.height,
  };
}

/**
 * Scales `source` to targetW x targetH and returns RGBA ImageData.
 * Large images are halved step by step first, which averages pixels
 * properly instead of skipping them (much better tonal quality).
 */
export function drawImageScaled(source, targetW, targetH) {
  let { width: cw, height: ch } = getImageSize(source);
  let current = source;
  let temp = null;

  while (cw > targetW * 2 || ch > targetH * 2) {
    const nw = cw > targetW * 2 ? Math.ceil(cw / 2) : cw;
    const nh = ch > targetH * 2 ? Math.ceil(ch / 2) : ch;
    const step = document.createElement('canvas');
    step.width = nw;
    step.height = nh;
    const stepCtx = step.getContext('2d');
    stepCtx.imageSmoothingEnabled = true;
    stepCtx.imageSmoothingQuality = 'high';
    stepCtx.drawImage(current, 0, 0, cw, ch, 0, 0, nw, nh);
    if (temp) {
      temp.width = 0;
      temp.height = 0;
    }
    temp = step;
    current = step;
    cw = nw;
    ch = nh;
  }

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const ctx = out.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(current, 0, 0, cw, ch, 0, 0, targetW, targetH);
  const data = ctx.getImageData(0, 0, targetW, targetH);

  if (temp) {
    temp.width = 0;
    temp.height = 0;
  }
  out.width = 0;
  out.height = 0;
  return data;
}

/** Draws a small colorful scene so people can try the tool without a file. */
export function createSampleImageFile() {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 640;
    const ctx = canvas.getContext('2d');

    const sky = ctx.createLinearGradient(0, 0, 0, 640);
    sky.addColorStop(0, '#141a4a');
    sky.addColorStop(0.55, '#c2467a');
    sky.addColorStop(1, '#ffb36b');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 960, 640);

    const sun = ctx.createRadialGradient(480, 330, 10, 480, 330, 170);
    sun.addColorStop(0, '#fffbe0');
    sun.addColorStop(0.45, '#ffd25a');
    sun.addColorStop(1, 'rgba(255, 140, 60, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(0, 0, 960, 640);

    const ridge = (color, points) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 640);
      points.forEach(([x, y]) => ctx.lineTo(x, y));
      ctx.lineTo(960, 640);
      ctx.closePath();
      ctx.fill();
    };
    ridge('#5a2a63', [[0, 430], [170, 340], [330, 420], [520, 310], [700, 410], [860, 350], [960, 400]]);
    ridge('#1c1033', [[0, 520], [200, 450], [380, 520], [600, 440], [800, 510], [960, 470]]);

    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error('Could not create the sample image.'));
      resolve(new File([blob], 'sample-sunset.png', { type: 'image/png' }));
    }, 'image/png');
  });
}
