# ASCII Studio

Turn any image into ASCII art in your browser. Choose the characters, colors and size, then export as text, PNG or a standalone HTML page. Images are processed locally and never uploaded.

## Quick start

Requires Node.js 20.19+ or 22.12+ (Vite 8 requirement).

```bash
npm install
npm run dev       # start the dev server at http://localhost:5173
npm run build     # production build in dist/
npm run preview   # serve the production build locally
```

The build uses relative paths (`base: './'`), so the `dist/` folder can be hosted from any static host or sub-folder.

## Deploy to Netlify

Connect the repository to Netlify and use the settings in `netlify.toml` (`npm run build`, publish directory `dist`). Netlify installs dependencies from `package-lock.json`; no environment variables are required.

## Features

- Drag-and-drop or browse upload (PNG, JPG, JPEG, WebP, GIF), validated, 15 MB limit, preview, replace and remove.
- Output width 40 to 240 characters, font size 4 to 24 px.
- Character sets: Standard, Detailed, Blocks, Braille HD, Braille HD+, Binary, Minimal and Custom.
- Invert brightness, Mono / Grayscale / Color modes, background swatches and a custom color picker.
- Live preview with horizontal scrolling, full-screen view (zoom, fit to width, Esc to close) and a before/after slider.
- Export: copy text, download TXT, PNG and HTML, or create a 5-second animated WebM with cinematic zoom, float, pulse, heartbeat, starlight or shimmer motion. Video is rendered locally with a framed composition and compact bitrate. Colors are preserved in PNG, HTML and video.
- Keyboard accessible (visible focus, labelled controls, dialog focus trap) and reduced-motion friendly.

## How the conversion works

1. The image is decoded and kept in memory (`useImageUpload`).
2. It is resized to the character grid on a canvas. Large images are halved step by step first so pixels are averaged properly. Rows are computed from the font's cell shape (0.6em wide, 1.1em tall) so proportions look right.
3. Each pixel's brightness is calculated with the Rec. 709 luma formula. Transparent pixels are blended onto the chosen background.
4. Brightness picks a character from the ramp (dark to bright).
5. The text, plus a per-cell color table, is stored and rendered.

Resizing is cached per image and width, so changing only the character set or invert option is instant. Color mode, text color and font size are render-only and never trigger a new conversion.

## Project structure

```
src/
  main.jsx                    Entry point, fonts and global CSS
  App.jsx                     Page layout and state wiring
  components/
    Navbar.jsx                Logo and privacy indicator
    Footer.jsx                Footer
    HeroSphere.jsx            Decorative animated ASCII sphere
    ImageUploader.jsx         Drag-and-drop / browse upload area
    ImagePreview.jsx          Source image preview, replace and remove
    ControlPanel.jsx          All conversion and display settings
    AsciiPreview.jsx          Live preview and before/after comparison
    ExportButtons.jsx         Copy, TXT, PNG and HTML export
    FullscreenPreview.jsx     Full-screen modal with zoom
  features/ascii/
    asciiEngine.js            Pure conversion and HTML generation
    asciiPresets.js           Character sets, defaults, limits
    useAsciiConverter.js      Hook: debounced, cached conversion
  hooks/
    useImageUpload.js         File validation, object URLs, cleanup
    useFileDrop.js            Reusable drag-and-drop handlers
  utils/
    imageUtils.js             Validation, loading, canvas downscaling, sample image
    exportUtils.js            Clipboard, downloads, PNG rendering, HTML document
  styles/index.css            Tailwind v4 theme tokens and base styles
```

## Notes

- **Privacy:** there are no network calls. Fonts (DM Sans, DM Mono) are bundled through `@fontsource`, not loaded from a CDN.
- **Web Workers:** conversion runs on the main thread on purpose. The image is downscaled by the canvas to at most 240 columns first, so the character mapping touches under 60,000 pixels and finishes in a few milliseconds. A worker would add complexity without a visible gain.
- **Memory:** object URLs are revoked when an image is replaced, removed or the page unmounts. Temporary canvases are released after use.
- **Block characters:** the shading blocks are not part of DM Mono, so the browser may substitute another font in the on-screen preview. PNG export places every glyph in its own grid cell, so it stays aligned regardless.
- **Large PNG exports** are scaled down automatically to stay within browser canvas limits.
- **Animated GIFs** use their first frame.

## Dependencies

Runtime: `react`, `react-dom`, `lucide-react`, `@fontsource/dm-sans`, `@fontsource/dm-mono`.
Build: `vite`, `@vitejs/plugin-react`, `tailwindcss`, `@tailwindcss/vite`.
