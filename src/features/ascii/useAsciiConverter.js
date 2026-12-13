import { useEffect, useRef, useState } from 'react';
import { convertImageData, sampleImage } from './asciiEngine.js';
import { resolveRamp } from './asciiPresets.js';

const DEBOUNCE_MS = 80;

/**
 * Converts `image` whenever the conversion settings change.
 * Resizing is the costly step, so it is cached per (image, width, charset) and
 * reused while only the character set or invert option changes.
 * Color mode, text color and font size only affect rendering, so they
 * never trigger a new conversion.
 */
export function useAsciiConverter(image, settings) {
  const [state, setState] = useState({ result: null, status: 'idle', error: null });
  const sampleCache = useRef({ image: null, width: null, data: null });
  const { width, charset, customChars, invert, background } = settings;

  useEffect(() => {
    if (!image) {
      sampleCache.current = { image: null, width: null, data: null };
      setState({ result: null, status: 'idle', error: null });
      return undefined;
    }

    let cancelled = false;
    setState((prev) => ({ ...prev, status: 'working', error: null }));

    const timer = setTimeout(() => {
      try {
        const cache = sampleCache.current;
        let data = cache.data;
        if (cache.image !== image || cache.width !== width || cache.charset !== charset) {
          data = sampleImage(image, width, charset);
          sampleCache.current = { image, width, charset, data };
        }
        const result = convertImageData(data, {
          ramp: resolveRamp(charset, customChars),
          invert,
          background,
          braille: charset.startsWith('braille'),
          dither: charset === 'braille-dither',
        });
        if (!cancelled) setState({ result, status: 'ready', error: null });
      } catch (err) {
        if (!cancelled) {
          setState({
            result: null,
            status: 'error',
            error: err?.message || 'The image could not be converted.',
          });
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [image, width, charset, customChars, invert, background]);

  return state;
}
