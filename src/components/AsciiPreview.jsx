import { useEffect, useRef, useState } from 'react';
import { Columns2, FileText, Loader2, Maximize2, Sparkles, TriangleAlert } from 'lucide-react';
import { LINE_HEIGHT_EM } from '../features/ascii/asciiEngine.js';
import { canvasToBlob, renderAsciiToCanvas } from '../utils/exportUtils.js';

/** The <pre> that shows ASCII output. Shared with the fullscreen view. */
export function AsciiPre({ html, fontSize, color, background }) {
  return (
    <pre
      className="ascii-output-reveal relative m-0 w-max min-w-full p-4 font-mono"
      style={{
        fontSize,
        lineHeight: LINE_HEIGHT_EM,
        color,
        background,
        whiteSpace: 'pre',
        fontVariantLigatures: 'none',
      }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function CompareView({ result, imageUrl, settings }) {
  const [position, setPosition] = useState(50);
  const [ascii, setAscii] = useState(null); // { url, aspect }
  const urlRef = useRef(null);
  const draggingRef = useRef(false);
  const boxRef = useRef(null);
  const { colorMode, textColor, background } = settings;

  // Render the ASCII result to an image so it can be laid over the original.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const canvas = await renderAsciiToCanvas(result, {
          mode: colorMode,
          textColor,
          background,
          fontSize: 10,
          scale: 2,
        });
        const aspect = canvas.width / canvas.height;
        const blob = await canvasToBlob(canvas);
        canvas.width = 0;
        canvas.height = 0;
        if (cancelled) return;
        const next = URL.createObjectURL(blob);
        if (urlRef.current) URL.revokeObjectURL(urlRef.current);
        urlRef.current = next;
        setAscii({ url: next, aspect });
      } catch {
        if (!cancelled) setAscii(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [result, colorMode, textColor, background]);

  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    },
    [],
  );

  const moveTo = (clientX) => {
    const rect = boxRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return;
    setPosition(Math.round(Math.min(100, Math.max(0, ((clientX - rect.left) / rect.width) * 100))));
  };

  if (!ascii) {
    return (
      <div className="grid h-full place-items-center">
        <Loader2 className="h-5 w-5 animate-spin text-accent" aria-label="Preparing comparison" />
      </div>
    );
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-3 p-4">
      <div
        ref={boxRef}
        className="relative touch-none select-none overflow-hidden rounded-xl border border-line"
        style={{ aspectRatio: ascii.aspect }}
        onPointerDown={(e) => {
          draggingRef.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          moveTo(e.clientX);
        }}
        onPointerMove={(e) => draggingRef.current && moveTo(e.clientX)}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerCancel={() => {
          draggingRef.current = false;
        }}
      >
        <img src={ascii.url} alt="ASCII version" className="block h-full w-full" draggable={false} />
        <img
          src={imageUrl}
          alt="Original image"
          className="absolute inset-0 h-full w-full"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          draggable={false}
        />
        <span className="pointer-events-none absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">
          Original
        </span>
        <span className="pointer-events-none absolute right-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-xs text-white">
          ASCII
        </span>
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-accent"
          style={{ left: `${position}%`, transform: 'translateX(-50%)' }}
        >
          <span className="absolute left-1/2 top-1/2 grid h-8 w-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-accent text-ink shadow-lg">
            <Columns2 className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </div>
      <label className="flex items-center gap-3 text-sm text-muted">
        <span className="shrink-0">Comparison position</span>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          className="h-5 w-full cursor-pointer accent-accent"
        />
      </label>
    </div>
  );
}

function EmptyState({ onSample }) {
  return (
    <div className="grid h-full place-items-center p-6 text-center">
      <div className="max-w-xs">
        <p className="text-base font-medium">Your ASCII art appears here</p>
        <p className="mt-2 text-sm text-muted">
          Upload an image, or start with a sample to see how the settings change the result.
        </p>
        <button
          type="button"
          onClick={onSample}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-line bg-panel-2 px-4 py-2 text-sm transition-colors hover:border-accent/60"
        >
          <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" />
          Try a sample image
        </button>
      </div>
    </div>
  );
}

export default function AsciiPreview({
  result,
  html,
  status,
  error,
  settings,
  imageUrl,
  onFullscreen,
  onSample,
}) {
  const [tab, setTab] = useState('ascii');
  const hasResult = Boolean(result);
  const activeTab = hasResult ? tab : 'ascii';

  const tabClass = (id) =>
    `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition-colors ${
      activeTab === id ? 'bg-panel-2 text-white' : 'text-muted hover:text-white'
    }`;

  return (
    <section aria-labelledby="preview-heading" className="min-w-0 rounded-2xl border border-line bg-panel">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2.5">
        <h2 id="preview-heading" className="sr-only">
          ASCII preview
        </h2>
        <div role="group" aria-label="Preview mode" className="flex gap-1">
          <button type="button" aria-pressed={activeTab === 'ascii'} onClick={() => setTab('ascii')} className={tabClass('ascii')}>
            <FileText className="h-4 w-4" aria-hidden="true" />
            ASCII
          </button>
          <button
            type="button"
            aria-pressed={activeTab === 'compare'}
            disabled={!hasResult}
            onClick={() => setTab('compare')}
            className={`${tabClass('compare')} disabled:opacity-40`}
          >
            <Columns2 className="h-4 w-4" aria-hidden="true" />
            Compare
          </button>
        </div>

        <div className="flex items-center gap-3">
          {status === 'working' && (
            <span className="inline-flex items-center gap-1.5 text-xs text-muted" role="status">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-accent" aria-hidden="true" />
              Updating
            </span>
          )}
          {hasResult && (
            <span className="font-mono text-xs text-muted">
              {result.cols} × {result.rows} chars
            </span>
          )}
          <button
            type="button"
            onClick={onFullscreen}
            disabled={!hasResult}
            aria-label="Open full-screen preview"
            className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-panel-2 text-muted transition-colors hover:border-accent/60 hover:text-white disabled:opacity-40"
          >
            <Maximize2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="ascii-scroll h-[60vh] min-h-[320px] overflow-auto rounded-b-2xl lg:h-[calc(100vh-17rem)] lg:min-h-[420px]"
        style={{ background: activeTab === 'ascii' && hasResult ? settings.background : undefined }}
        tabIndex={0}
        role="region"
        aria-label={activeTab === 'ascii' ? 'ASCII art output' : 'Original and ASCII comparison'}
      >
        {error ? (
          <div role="alert" className="grid h-full place-items-center p-6 text-center">
            <div className="max-w-xs">
              <TriangleAlert className="mx-auto h-6 w-6 text-red-300" aria-hidden="true" />
              <p className="mt-2 text-sm">{error}</p>
            </div>
          </div>
        ) : !hasResult ? (
          imageUrl ? (
            <div className="grid h-full place-items-center">
              <Loader2 className="h-5 w-5 animate-spin text-accent" aria-label="Converting" />
            </div>
          ) : (
            <EmptyState onSample={onSample} />
          )
        ) : activeTab === 'compare' ? (
          <CompareView result={result} imageUrl={imageUrl} settings={settings} />
        ) : (
          <AsciiPre
            key={result}
            html={html}
            fontSize={settings.fontSize}
            color={settings.textColor}
            background={settings.background}
          />
        )}
      </div>
    </section>
  );
}
