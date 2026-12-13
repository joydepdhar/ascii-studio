import { useId } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  BACKGROUND_SWATCHES,
  CHARSETS,
  COLOR_MODES,
  CUSTOM_MAX_LENGTH,
  FONT_MAX,
  FONT_MIN,
  WIDTH_MAX,
  WIDTH_MIN,
  resolveRamp,
} from '../features/ascii/asciiPresets.js';

function Slider({ label, value, min, max, step = 1, unit = '', onChange }) {
  const id = useId();
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label htmlFor={id} className="text-sm">
          {label}
        </label>
        <output htmlFor={id} className="font-mono text-xs text-accent">
          {value}
          {unit}
        </output>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-5 w-full cursor-pointer accent-accent"
      />
    </div>
  );
}

function Toggle({ label, description, checked, onChange }) {
  const labelId = useId();
  const descId = useId();
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p id={labelId} className="text-sm">
          {label}
        </p>
        {description && (
          <p id={descId} className="text-xs text-muted">
            {description}
          </p>
        )}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        aria-describedby={description ? descId : undefined}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full border transition-colors ${
          checked ? 'border-accent bg-accent' : 'border-line bg-ink'
        }`}
      >
        <span
          className={`absolute left-[3px] top-[3px] h-4 w-4 rounded-full transition-transform ${
            checked ? 'translate-x-5 bg-ink' : 'translate-x-0 bg-muted'
          }`}
        />
      </button>
    </div>
  );
}

function ColorField({ label, value, onChange }) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="text-sm">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <span className="font-mono text-xs uppercase text-muted">{value}</span>
        <input
          id={id}
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-9 w-12 cursor-pointer rounded-lg border border-line bg-ink p-1"
        />
      </div>
    </div>
  );
}

export default function ControlPanel({ settings, onChange, onReset }) {
  const customId = useId();
  const charsetLabelId = useId();
  const modeLabelId = useId();
  const bgLabelId = useId();
  const customEmpty = settings.charset === 'custom' && settings.customChars.replace(/[\r\n\t]/g, '') === '';

  return (
    <div className="space-y-6">
      <div>
        <p className="mb-2 text-sm text-muted">Quick mood</p>
        <div className="grid grid-cols-3 gap-2">
          {[
            { label: '💌 Love note', value: { colorMode: 'mono', textColor: '#FF78B7', background: '#210F20', width: 100 } },
            { label: '🍒 Cherry pop', value: { colorMode: 'color', background: '#180D19', width: 100 } },
            { label: '🫧 Soft launch', value: { colorMode: 'grayscale', background: '#F4F4F0', width: 120 } },
          ].map((mood) => (
            <button
              key={mood.label}
              type="button"
              onClick={() => onChange(mood.value)}
              className="rounded-xl border border-line bg-ink px-2 py-2.5 text-xs transition-all hover:-translate-y-0.5 hover:border-accent/70 hover:bg-panel-2 sm:text-sm"
            >
              {mood.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Start with a mood, then make it yours.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-1">
        <Slider
          label="Output width"
          value={settings.width}
          min={WIDTH_MIN}
          max={WIDTH_MAX}
          unit=" chars"
          onChange={(width) => onChange({ width })}
        />
        <Slider
          label="Font size"
          value={settings.fontSize}
          min={FONT_MIN}
          max={FONT_MAX}
          unit=" px"
          onChange={(fontSize) => onChange({ fontSize })}
        />
      </div>

      <div>
        <p id={charsetLabelId} className="mb-2 text-sm">
          Character set
        </p>
        <div role="group" aria-labelledby={charsetLabelId} className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
          {CHARSETS.map((set) => {
            const active = settings.charset === set.id;
            const sample = set.id.startsWith('braille')
              ? '⠿⠷⠋'
              : set.ramp
                ? Array.from(set.ramp).slice(0, 10).join('')
                : 'your own';
            return (
              <button
                key={set.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ charset: set.id })}
                className={`rounded-xl border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/10'
                    : 'border-line bg-ink hover:border-accent/50 hover:bg-panel-2'
                }`}
              >
                <span className="block text-sm">{set.label}</span>
                <span className="block h-4 overflow-hidden whitespace-pre font-mono text-xs text-muted">
                  {sample}
                </span>
              </button>
            );
          })}
        </div>
        {settings.charset === 'braille' && (
          <p className="mt-2 text-xs text-muted">
            Crisp eight dot patterns preserve edges and facial detail.
          </p>
        )}
        {settings.charset === 'braille-dither' && (
          <p className="mt-2 text-xs text-muted">
            Error diffusion spreads tones across nearby dots for smoother gradients.
          </p>
        )}

        {settings.charset === 'custom' && (
          <div className="mt-3">
            <label htmlFor={customId} className="mb-1.5 block text-sm">
              Custom characters
            </label>
            <input
              id={customId}
              type="text"
              value={settings.customChars}
              maxLength={CUSTOM_MAX_LENGTH}
              spellCheck={false}
              autoComplete="off"
              onChange={(e) => onChange({ customChars: e.target.value })}
              aria-describedby={`${customId}-hint`}
              className="w-full rounded-lg border border-line bg-ink px-3 py-2 font-mono text-sm outline-none transition-colors focus:border-accent"
            />
            <p id={`${customId}-hint`} className="mt-1.5 text-xs text-muted">
              {customEmpty
                ? 'Enter at least one character. Standard is used until then.'
                : `Order them from dark areas to bright areas, for example "${resolveRamp('standard').trim()}".`}
            </p>
          </div>
        )}
      </div>

      <Toggle
        label="Invert brightness"
        description="Swap dark and bright areas. Helpful on light backgrounds."
        checked={settings.invert}
        onChange={(invert) => onChange({ invert })}
      />

      <div>
        <p id={modeLabelId} className="mb-2 text-sm">
          Color mode
        </p>
        <div
          role="group"
          aria-labelledby={modeLabelId}
          className="grid grid-cols-3 gap-1 rounded-xl border border-line bg-ink p-1"
        >
          {COLOR_MODES.map((mode) => {
            const active = settings.colorMode === mode.id;
            return (
              <button
                key={mode.id}
                type="button"
                aria-pressed={active}
                onClick={() => onChange({ colorMode: mode.id })}
                className={`rounded-lg px-2 py-1.5 text-sm transition-colors ${
                  active ? 'bg-accent font-medium text-ink' : 'text-muted hover:text-white'
                }`}
              >
                {mode.label}
              </button>
            );
          })}
        </div>
        {settings.colorMode === 'mono' && (
          <div className="mt-3">
            <ColorField
              label="Text color"
              value={settings.textColor}
              onChange={(textColor) => onChange({ textColor })}
            />
          </div>
        )}
      </div>

      <div>
        <p id={bgLabelId} className="mb-2 text-sm">
          Background
        </p>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-labelledby={bgLabelId}>
          {BACKGROUND_SWATCHES.map((swatch) => {
            const active = settings.background.toLowerCase() === swatch.value.toLowerCase();
            return (
              <button
                key={swatch.value}
                type="button"
                aria-label={swatch.label}
                aria-pressed={active}
                title={swatch.label}
                onClick={() => onChange({ background: swatch.value })}
                style={{ backgroundColor: swatch.value }}
                className={`h-8 w-8 rounded-full border-2 transition-transform hover:scale-110 ${
                  active ? 'border-accent' : 'border-line'
                }`}
              />
            );
          })}
        </div>
        <div className="mt-3">
          <ColorField
            label="Custom background"
            value={settings.background.toUpperCase()}
            onChange={(background) => onChange({ background })}
          />
        </div>
      </div>

      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-muted transition-colors hover:text-accent"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Reset settings
      </button>
    </div>
  );
}
