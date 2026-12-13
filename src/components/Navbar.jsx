import { ShieldCheck } from 'lucide-react';

export default function Navbar() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-ink/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <a href="#top" className="flex items-center gap-2.5 rounded-lg" aria-label="ASCII Studio home">
          <span
            className="grid h-8 w-8 place-items-center rounded-lg bg-accent font-mono text-sm font-medium text-ink"
            aria-hidden="true"
          >
            :#
          </span>
          <span className="text-[15px] font-semibold tracking-tight">ASCII Studio</span>
        </a>

        <p
          className="flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1.5 text-xs text-muted"
          title="Conversion and export run entirely in your browser. Nothing is uploaded."
        >
          <ShieldCheck className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
          <span className="hidden sm:inline">Images stay on your device</span>
          <span className="sm:hidden">On-device</span>
        </p>
      </div>
    </header>
  );
}
