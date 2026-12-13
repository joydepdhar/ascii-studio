import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MAX_PIXELS,
  getImageSize,
  loadImage,
  validateImageFile,
} from '../utils/imageUtils.js';

const EMPTY = { file: null, url: null, image: null, width: 0, height: 0, loading: false, error: null };

/**
 * Owns the uploaded file, its object URL and the decoded <img>.
 * A rejected file never replaces a working image, and the previous
 * object URL is always revoked when it is replaced or the page unmounts.
 */
export function useImageUpload() {
  const [state, setState] = useState(EMPTY);
  const urlRef = useRef(null);
  const tokenRef = useRef(0);

  const revokeCurrent = useCallback(() => {
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
  }, []);

  useEffect(() => revokeCurrent, [revokeCurrent]);

  const selectFile = useCallback(
    async (file) => {
      const problem = validateImageFile(file);
      if (problem) {
        setState((prev) => ({ ...prev, error: problem }));
        return false;
      }

      const token = ++tokenRef.current;
      const url = URL.createObjectURL(file);
      setState((prev) => ({ ...prev, loading: true, error: null }));

      try {
        const image = await loadImage(url);
        const size = getImageSize(image);
        if (token !== tokenRef.current) {
          URL.revokeObjectURL(url);
          return false;
        }
        if (size.width * size.height > MAX_PIXELS) {
          throw new Error('This image has too many pixels to process. Try a smaller one.');
        }
        revokeCurrent();
        urlRef.current = url;
        setState({ file, url, image, ...size, loading: false, error: null });
        return true;
      } catch (err) {
        URL.revokeObjectURL(url);
        if (token === tokenRef.current) {
          setState((prev) => ({ ...prev, loading: false, error: err.message }));
        }
        return false;
      }
    },
    [revokeCurrent],
  );

  const clear = useCallback(() => {
    tokenRef.current += 1;
    revokeCurrent();
    setState(EMPTY);
  }, [revokeCurrent]);

  const dismissError = useCallback(() => {
    setState((prev) => ({ ...prev, error: null }));
  }, []);

  return { ...state, selectFile, clear, dismissError };
}
