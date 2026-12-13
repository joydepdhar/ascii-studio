import { useRef } from 'react';
import { Loader2, RefreshCw, Trash2 } from 'lucide-react';
import { ACCEPT_ATTR, formatBytes } from '../utils/imageUtils.js';
import { useFileDrop } from '../hooks/useFileDrop.js';

export default function ImagePreview({ url, file, width, height, loading, onReplace, onClear }) {
  const inputRef = useRef(null);
  const { dragging, dropProps } = useFileDrop(onReplace);

  const handleChange = (event) => {
    const next = event.target.files?.[0];
    if (next) onReplace(next);
    event.target.value = '';
  };

  return (
    <div {...dropProps}>
      <div
        className={`relative overflow-hidden rounded-xl border bg-ink transition-colors ${
          dragging ? 'border-accent' : 'border-line'
        }`}
      >
        <img
          src={url}
          alt={`Preview of ${file?.name ?? 'the uploaded image'}`}
          className="mx-auto block max-h-64 w-full object-contain"
          draggable={false}
        />
        {(loading || dragging) && (
          <div className="absolute inset-0 grid place-items-center bg-ink/70 text-sm">
            {loading ? (
              <Loader2 className="h-5 w-5 animate-spin text-accent" aria-label="Loading" />
            ) : (
              <span className="text-accent">Drop to replace</span>
            )}
          </div>
        )}
      </div>

      <div className="mt-3 flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium" title={file?.name}>
            {file?.name}
          </p>
          <p className="font-mono text-xs text-muted">
            {width} × {height} px, {formatBytes(file?.size ?? 0)}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-panel-2 px-3 py-2 text-sm transition-colors hover:border-accent/60 disabled:opacity-50"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Replace
          </button>
          <button
            type="button"
            onClick={onClear}
            aria-label="Remove image"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel-2 text-muted transition-colors hover:border-red-400/60 hover:text-red-300"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        onChange={handleChange}
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose a replacement image"
      />
    </div>
  );
}
