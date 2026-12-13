import { useCallback, useEffect, useRef, useState } from 'react';
import { Minimize2, X, ZoomIn, ZoomOut } from 'lucide-react';
import { CHAR_WIDTH_EM } from '../features/ascii/asciiEngine.js';
import { AsciiPre } from './AsciiPreview.jsx';

const MIN_SIZE = 2;
const MAX_SIZE = 64;
const clamp = (n) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, n));

/** Modal full-screen view with zoom. Esc closes it and focus is kept inside. */
export default function FullscreenPreview({ open, onClose, html, result, settings }) {
  const dialogRef = useRef(null);
  const scrollRef = useRef(null);
  const closeRef = useRef(null);
  const [size, setSize] = useState(settings.fontSize);

  // Start from the current font size every time the view opens.
  useEffect(() => {
    if (open) setSize(settings.fontSize);
  }, [open, settings.fontSize]);

  // Lock page scroll, move focus in, and restore focus on close.
  useEffect(() => {
    if (!open) return undefined;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [open]);

  const handleKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusable = dialogRef.current?.querySelectorAll('button:not([disabled])');
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  const fitToWidth = useCallback(() => {
    const width = scrollRef.current?.clientWidth;
    if (!width || !result) return;
    setSize(clamp(Math.floor(((width - 32) / (result.cols * CHAR_WIDTH_EM)) * 10) / 10));
  }, [result]);

  if (!open || !result) return null;

  const barButton =
    'grid h-9 w-9 place-items-center rounded-lg text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-40';

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Full-screen ASCII preview"
      onKeyDown={handleKeyDown}
      className="fixed inset-0 z-50 flex flex-col"
      style={{ background: settings.background }}
    >
      <div
        ref={scrollRef}
        className="ascii-scroll min-h-0 flex-1 overflow-auto"
        tabIndex={0}
        aria-label="ASCII art output, scrollable"
      >
        <AsciiPre html={html} fontSize={size} color={settings.textColor} background={settings.background} />
      </div>

      <div className="absolute right-3 top-3 flex items-center gap-1 rounded-xl border border-line bg-panel/90 p-1 shadow-xl backdrop-blur">
        <span className="px-2 font-mono text-xs text-muted" aria-live="polite">
          {Math.round(size * 10) / 10}px
        </span>
        <button type="button" className={barButton} onClick={() => setSize((s) => clamp(s - 1))} disabled={size <= MIN_SIZE} aria-label="Zoom out">
          <ZoomOut className="h-4 w-4" aria-hidden="true" />
        </button>
        <button type="button" className={barButton} onClick={() => setSize((s) => clamp(s + 1))} disabled={size >= MAX_SIZE} aria-label="Zoom in">
          <ZoomIn className="h-4 w-4" aria-hidden="true" />
        </button>
        <button type="button" className={barButton} onClick={fitToWidth} aria-label="Fit to screen width">
          <Minimize2 className="h-4 w-4" aria-hidden="true" />
        </button>
        <button ref={closeRef} type="button" className={barButton} onClick={onClose} aria-label="Close full-screen preview">
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
