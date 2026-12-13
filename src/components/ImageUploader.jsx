import { useRef } from 'react';
import { ImagePlus, Loader2, Sparkles } from 'lucide-react';
import { ACCEPT_ATTR } from '../utils/imageUtils.js';
import { useFileDrop } from '../hooks/useFileDrop.js';

export default function ImageUploader({ onSelect, onSample, loading }) {
  const inputRef = useRef(null);
  const { dragging, dropProps } = useFileDrop(onSelect);

  const handleChange = (event) => {
    const file = event.target.files?.[0];
    if (file) onSelect(file);
    event.target.value = ''; // allow choosing the same file again
  };

  return (
    <div>
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={loading}
        aria-describedby="upload-hint"
        {...dropProps}
        className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center transition-colors duration-200 disabled:cursor-wait ${
          dragging
            ? 'border-accent bg-accent/10'
            : 'border-line bg-ink hover:border-accent/60 hover:bg-panel-2'
        }`}
      >
        <span className="grid h-11 w-11 place-items-center rounded-xl bg-panel-2 text-accent">
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          ) : (
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          )}
        </span>
        <span className="text-sm font-medium">
          {loading ? 'Reading image...' : dragging ? 'Drop to upload' : 'Drop an image here, or browse'}
        </span>
        <span id="upload-hint" className="text-xs text-muted">
          PNG, JPG, WebP or GIF, up to 15 MB
        </span>
      </button>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTR}
        onChange={handleChange}
        className="sr-only"
        tabIndex={-1}
        aria-label="Choose an image file"
      />

      <button
        type="button"
        onClick={onSample}
        disabled={loading}
        className="mt-3 inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:text-accent disabled:opacity-50"
      >
        <Sparkles className="h-4 w-4" aria-hidden="true" />
        Try a sample image
      </button>
    </div>
  );
}
