import type { ReactNode } from 'react';

/** Line drawings for each category, plus "all". They take the text color, so they follow hover and active states. */
const ICONS: Record<string, ReactNode> = {
  all: (
    <>
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <rect x="22" y="6" width="12" height="12" rx="2" />
      <rect x="6" y="22" width="12" height="12" rx="2" />
      <rect x="22" y="22" width="12" height="12" rx="2" />
    </>
  ),
  'storage-box': (
    <>
      <rect x="5" y="9" width="30" height="7" rx="1" />
      <path d="M7 16v16h26V16" />
      <rect x="15" y="20" width="10" height="3" rx="1.5" />
    </>
  ),
  chairs: <path d="M12 5h16v16H12zM16 5v16M20 5v16M24 5v16M10 21h20v4H10zM12 25v11M28 25v11M12 31h16" />,
  'dish-cabinets': (
    <>
      <circle cx="20" cy="20" r="15" />
      <circle cx="20" cy="20" r="10" />
      <path d="M15 12v6c0 1.5 1 2.5 2 2.5V29M13 12v5M17 12v5M24 12c2.5 1 2.5 8 0 9v8" />
    </>
  ),
  drawers: (
    <>
      <rect x="5" y="9" width="30" height="22" rx="1" />
      <path d="M5 16h30M5 23h30M16 13h8M16 20h8M16 27h8M8 31v3M32 31v3" />
    </>
  ),
  tables: <path d="M4 14l4-5h24l4 5zM4 14h32v4H4zM7 18v15M33 18v15M11 18v9M29 18v9M7 24h26" />,
  basins: (
    <>
      <path d="M4 15h32M6 15l4 15h20l4-15M9 22h22" />
      <ellipse cx="20" cy="15" rx="16" ry="3" />
    </>
  ),
  others: (
    <>
      <circle cx="20" cy="20" r="15" />
      <path d="M13 20h.01M20 20h.01M27 20h.01" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
};

export function CategoryIcon({ id, className }: { id: string; className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" className={className} aria-hidden>
      {ICONS[id] ?? ICONS.others}
    </svg>
  );
}
