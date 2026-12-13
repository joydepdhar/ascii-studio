// Character ramps and default settings. Every ramp runs from the darkest
// pixel (first character) to the brightest pixel (last character).

export const CHARSETS = [
  { id: 'standard', label: 'Standard', ramp: ' .:-=+*#%@' },
  {
    id: 'detailed',
    label: 'Detailed',
    ramp: " .'`^\",:;Il!i><~+_-?][}{1)(|\\/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$",
  },
  { id: 'blocks', label: 'Blocks', ramp: ' ░▒▓█' },
  { id: 'braille', label: 'Braille HD', ramp: null },
  { id: 'braille-dither', label: 'Braille HD+', ramp: null },
  { id: 'binary', label: 'Binary', ramp: ' 01' },
  { id: 'minimal', label: 'Minimal', ramp: ' .+#' },
  { id: 'custom', label: 'Custom', ramp: null },
];

export const COLOR_MODES = [
  { id: 'mono', label: 'Mono' },
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'color', label: 'Color' },
];

export const BACKGROUND_SWATCHES = [
  { value: '#090B10', label: 'Near black' },
  { value: '#11151E', label: 'Navy' },
  { value: '#000000', label: 'Black' },
  { value: '#F4F4F0', label: 'Paper' },
  { value: '#FFFFFF', label: 'White' },
];

export const WIDTH_MIN = 40;
export const WIDTH_MAX = 240;
export const FONT_MIN = 4;
export const FONT_MAX = 24;
export const CUSTOM_MAX_LENGTH = 64;

export const DEFAULT_SETTINGS = {
  width: 200,
  charset: 'braille-dither',
  customChars: ' .:-=+*#',
  invert: false,
  colorMode: 'color',
  textColor: '#F5DCE8',
  background: '#100A13',
  fontSize: 8,
};

const FALLBACK_RAMP = CHARSETS[0].ramp;

/** Turns a charset id (and custom text) into the ramp string to use. */
export function resolveRamp(charsetId, customChars = '') {
  if (charsetId === 'custom') {
    // Strip line breaks and tabs, they would break the grid.
    const cleaned = customChars.replace(/[\r\n\t]/g, '');
    return Array.from(cleaned).length > 0 ? cleaned : FALLBACK_RAMP;
  }
  const preset = CHARSETS.find((c) => c.id === charsetId);
  return preset?.ramp ?? FALLBACK_RAMP;
}
