import { useCallback, useEffect, useMemo, useState } from 'react';
import { TriangleAlert, X } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import HeroSphere from './components/HeroSphere.jsx';
import ImageUploader from './components/ImageUploader.jsx';
import ImagePreview from './components/ImagePreview.jsx';
import ControlPanel from './components/ControlPanel.jsx';
import AsciiPreview from './components/AsciiPreview.jsx';
import ExportButtons from './components/ExportButtons.jsx';
import FullscreenPreview from './components/FullscreenPreview.jsx';
import { useImageUpload } from './hooks/useImageUpload.js';
import { useAsciiConverter } from './features/ascii/useAsciiConverter.js';
import { toColoredHtml } from './features/ascii/asciiEngine.js';
import { DEFAULT_SETTINGS } from './features/ascii/asciiPresets.js';
import { createSampleImageFile } from './utils/imageUtils.js';

const RAMP_PREVIEW = ' .:-=+*#%@';

function Card({ title, children }) {
  return (
    <section className="rounded-2xl border border-line bg-panel p-4 sm:p-5">
      <h2 className="mb-4 text-sm font-medium">{title}</h2>
      {children}
    </section>
  );
}

export default function App() {
  const upload = useImageUpload();
  const { selectFile } = upload;
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [fullscreen, setFullscreen] = useState(false);
  const [sampleError, setSampleError] = useState(null);

  const { result, status, error: convertError } = useAsciiConverter(upload.image, settings);

  const html = useMemo(
    () => (result ? toColoredHtml(result, settings.colorMode, settings.textColor) : ''),
    [result, settings.colorMode, settings.textColor],
  );

  const updateSettings = useCallback((patch) => setSettings((s) => ({ ...s, ...patch })), []);
  const resetSettings = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const handleSample = useCallback(async () => {
    setSampleError(null);
    try {
      await selectFile(await createSampleImageFile());
    } catch (err) {
      setSampleError(err.message);
    }
  }, [selectFile]);

  useEffect(() => {
    if (!result) setFullscreen(false);
  }, [result]);

  const problem = upload.error || sampleError;
  const dismissProblem = () => {
    upload.dismissError();
    setSampleError(null);
  };

  return (
    <div id="top" className="min-h-screen">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 sm:px-6">
        <section className="grid items-center gap-8 py-10 md:grid-cols-[1fr_auto] md:py-14">
          <div className="max-w-xl">
            <p className="mb-3 inline-flex rounded-full border border-pink-400/30 bg-pink-400/10 px-3 py-1 text-xs font-medium uppercase tracking-[0.18em] text-pink-200">
              A tiny art crush ✦ made by you
            </p>
            <h1 className="text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
              Your favorite pic,<br />
              <span className="text-pink-300">but make it a love note.</span>
            </h1>
            <p className="mt-4 text-base text-muted sm:text-lg">
              Turn your favorite photo into one-of-a-kind text art for your person. Pick a vibe,
              add your own words, then send it as a post, wallpaper or little digital keepsake.
              Your photo stays right here in your browser.
            </p>
            <p className="mt-6 select-none font-mono text-xl tracking-[0.35em] text-accent" aria-hidden="true">
              {Array.from(RAMP_PREVIEW).map((ch, i) => (
                <span key={i} style={{ opacity: 0.25 + (i / (RAMP_PREVIEW.length - 1)) * 0.75 }}>
                  {ch === ' ' ? '\u00a0' : ch}
                </span>
              ))}
            </p>
          </div>
          <div className="hidden justify-self-end md:block">
            <HeroSphere />
          </div>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[400px_minmax(0,1fr)]">
          <div className="min-w-0 space-y-6">
            <Card title="Source image">
              {upload.url ? (
                <ImagePreview
                  url={upload.url}
                  file={upload.file}
                  width={upload.width}
                  height={upload.height}
                  loading={upload.loading}
                  onReplace={selectFile}
                  onClear={upload.clear}
                />
              ) : (
                <ImageUploader onSelect={selectFile} onSample={handleSample} loading={upload.loading} />
              )}

              {problem && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-3 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-200"
                >
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="min-w-0 flex-1">{problem}</p>
                  <button
                    type="button"
                    onClick={dismissProblem}
                    aria-label="Dismiss message"
                    className="grid h-6 w-6 shrink-0 place-items-center rounded-md hover:bg-white/10"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </Card>

            <Card title="Pick your vibe">
              <ControlPanel settings={settings} onChange={updateSettings} onReset={resetSettings} />
            </Card>
          </div>

          <div className="min-w-0 space-y-6 lg:sticky lg:top-20">
            <AsciiPreview
              result={result}
              html={html}
              status={status}
              error={convertError}
              settings={settings}
              imageUrl={upload.url}
              onFullscreen={() => setFullscreen(true)}
              onSample={handleSample}
            />
            <ExportButtons result={result} settings={settings} file={upload.file} />
          </div>
        </div>
      </main>

      <Footer />

      <FullscreenPreview
        open={fullscreen}
        onClose={() => setFullscreen(false)}
        html={html}
        result={result}
        settings={settings}
      />
    </div>
  );
}
