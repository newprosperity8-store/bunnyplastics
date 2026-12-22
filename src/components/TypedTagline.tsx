import { useEffect, useState } from 'react';

const TYPE_MS = 55;
const ERASE_MS = 28;
/** Each line is on screen for about this long, from the first letter typed to the start of erasing. */
const LINE_MS = 5000;

type Phase = 'typing' | 'holding' | 'erasing';

/**
 * Types out each line, holds it, erases it, then moves to the next.
 * The first line is fully shown on the server, so search engines and screen readers read it as the heading.
 */
export function TypedTagline({ lines }: { lines: string[] }) {
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(lines[0].length);
  const [phase, setPhase] = useState<Phase>('holding');

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const line = lines[index];
    let timer: ReturnType<typeof setTimeout>;

    if (phase === 'typing') {
      timer = length < line.length
        ? setTimeout(() => setLength(length + 1), TYPE_MS)
        : setTimeout(() => setPhase('holding'), 0);
    } else if (phase === 'holding') {
      timer = setTimeout(() => setPhase('erasing'), Math.max(1500, LINE_MS - line.length * TYPE_MS));
    } else if (length > 0) {
      timer = setTimeout(() => setLength(length - 1), ERASE_MS);
    } else {
      timer = setTimeout(() => {
        setIndex((index + 1) % lines.length);
        setPhase('typing');
      }, 350);
    }
    return () => clearTimeout(timer);
  }, [lines, index, length, phase]);

  const longest = lines.reduce((a, b) => (b.length > a.length ? b : a));

  return (
    <>
      <span className="sr-only">{lines[0]}</span>
      {/* The longest line sits invisibly underneath, so the heading never changes height while typing */}
      <span aria-hidden className="grid">
        <span className="invisible col-start-1 row-start-1">{longest}</span>
        <span className="col-start-1 row-start-1">
          {lines[index].slice(0, length)}
          <span className="inline-block w-[0.08em] h-[0.95em] ml-[0.06em] -mb-[0.12em] bg-current rounded-full animate-caret" />
        </span>
      </span>
    </>
  );
}
