import { useEffect, useRef, useState } from 'react';
import { Check, Copy, FileCode2, FileText, ImageDown, Loader2, Video } from 'lucide-react';
import {
  baseFilename,
  copyText,
  downloadHtml,
  downloadPng,
  downloadText,
  downloadVideo,
} from '../utils/exportUtils.js';

export default function ExportButtons({ result, settings, file }) {
  const [busy, setBusy] = useState(null);
  const [motion, setMotion] = useState('aurora');
  const [message, setMessage] = useState({ type: 'idle', text: '' });
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(null);
  const disabled = !result;

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const notify = (type, text) => {
    setMessage({ type, text });
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setMessage({ type: 'idle', text: '' }), 3500);
  };

  const options = {
    mode: settings.colorMode,
    textColor: settings.textColor,
    background: settings.background,
    fontSize: settings.fontSize,
    title: `${baseFilename(file)} (ASCII Studio)`,
  };

  const run = async (label, task) => {
    try {
      await task();
      notify('ok', label);
    } catch (err) {
      notify('error', err?.message || 'Export failed. Please try again.');
    }
  };

  const handleCopy = () =>
    run('Copied ASCII text to the clipboard.', async () => {
      await copyText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });

  const handlePng = async () => {
    setBusy('png');
    await run('PNG downloaded.', () => downloadPng(result, options, `${baseFilename(file)}.png`));
    setBusy(null);
  };

  const handleVideo = async () => {
    setBusy('video');
    await run('Animated video downloaded (WebM).', () =>
      downloadVideo(result, options, `${baseFilename(file)}.webm`, motion),
    );
    setBusy(null);
  };

  const buttonClass =
    'inline-flex items-center justify-center gap-2 rounded-xl border border-line bg-panel-2 px-3 py-2.5 text-sm transition-colors hover:border-accent/60 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line';

  return (
    <section aria-labelledby="export-heading" className="rounded-2xl border border-line bg-panel p-4">
      <h2 id="export-heading" className="mb-3 text-sm font-medium">
        Export
      </h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <button type="button" onClick={handleCopy} disabled={disabled} className={buttonClass}>
          {copied ? (
            <Check className="h-4 w-4 text-accent" aria-hidden="true" />
          ) : (
            <Copy className="h-4 w-4" aria-hidden="true" />
          )}
          {copied ? 'Copied' : 'Copy'}
        </button>
        <button
          type="button"
          disabled={disabled}
          className={buttonClass}
          onClick={() =>
            run('TXT downloaded.', async () => downloadText(result.text, `${baseFilename(file)}.txt`))
          }
        >
          <FileText className="h-4 w-4" aria-hidden="true" />
          Download TXT
        </button>
        <button type="button" onClick={handlePng} disabled={disabled || busy === 'png'} className={buttonClass}>
          {busy === 'png' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <ImageDown className="h-4 w-4" aria-hidden="true" />
          )}
          Download PNG
        </button>
        <button
          type="button"
          disabled={disabled}
          className={buttonClass}
          onClick={() =>
            run('HTML downloaded.', async () => downloadHtml(result, options, `${baseFilename(file)}.html`))
          }
        >
          <FileCode2 className="h-4 w-4" aria-hidden="true" />
          Download HTML
        </button>
        <button type="button" onClick={handleVideo} disabled={disabled || busy === 'video'} className={buttonClass}>
          {busy === 'video' ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
          <Video className="h-4 w-4" aria-hidden="true" />
          )}
          Download video
        </button>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted">Video motion</span>
        <div role="group" aria-label="Video motion" className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-ink p-1">
          {[
            ['zoom', 'Cinematic'],
            ['drift', 'Float'],
            ['pulse', 'Soft pulse'],
            ['aurora', 'Aurora'],
            ['heartbeat', 'Heartbeat'],
            ['starlight', 'Starlight'],
            ['shimmer', 'Shimmer'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={motion === value}
              onClick={() => setMotion(value)}
              className={`rounded-md px-2.5 py-1.5 text-xs transition-colors ${motion === value ? 'bg-panel-2 text-white' : 'text-muted hover:text-white'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p className="mt-2 text-xs text-muted">5 sec · looping motion · compact WebM</p>
      <p
        role={message.type === 'error' ? 'alert' : 'status'}
        aria-live="polite"
        className={`mt-3 min-h-5 text-xs ${message.type === 'error' ? 'text-red-300' : 'text-muted'}`}
      >
        {message.text ||
          (settings.colorMode === 'mono'
            ? 'Colors and background are preserved in every export.'
            : 'Your artwork colors are preserved in every export.')}
      </p>
    </section>
  );
}
