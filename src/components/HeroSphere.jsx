import { useEffect, useRef } from 'react';
import { renderSphere } from '../features/ascii/asciiEngine.js';

const COLS = 46;
const ROWS = 22;

/** A slowly orbiting light on an ASCII sphere. Static for reduced-motion users. */
export default function HeroSphere() {
  const ref = useRef(null);

  useEffect(() => {
    const node = ref.current;
    if (!node) return undefined;
    node.textContent = renderSphere(COLS, ROWS, 0.6);

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let angle = 0.6;
    const timer = setInterval(() => {
      angle += 0.07;
      node.textContent = renderSphere(COLS, ROWS, angle);
    }, 110);
    return () => clearInterval(timer);
  }, []);

  return (
    <pre
      ref={ref}
      aria-hidden="true"
      className="m-0 select-none font-mono text-[10px] leading-[1.1] text-accent sm:text-[11px]"
    />
  );
}
