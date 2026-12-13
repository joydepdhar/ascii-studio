export default function Footer() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>ASCII Studio converts images in your browser. Nothing is sent to a server.</p>
        <p>Supports PNG, JPG, WebP and GIF up to 15 MB.</p>
      </div>
    </footer>
  );
}
