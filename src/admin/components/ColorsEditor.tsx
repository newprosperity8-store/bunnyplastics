import { useId, useState, type KeyboardEvent } from 'react';
import { X } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { COLOR_MAP } from '../../constants/colors';
import { inputClass } from './ui';

export function ColorSwatch({ color }: { color: string }) {
  return (
    <span
      className="w-4 h-4 rounded-full border border-black/15 shrink-0"
      style={{ background: COLOR_MAP[color] ?? 'conic-gradient(#ef4444, #eab308, #84cc16, #3b82f6, #a855f7, #ef4444)' }}
      aria-hidden
    />
  );
}

/** Colour chips: type a colour and press Enter or Add. Suggestions come from the site's colour list. */
export function ColorsEditor({ colors, error, onChange }: { colors: string[]; error?: string; onChange: (colors: string[]) => void }) {
  const [typed, setTyped] = useState('');
  const listId = useId();

  const add = () => {
    const name = typed.trim().replace(/\s+/g, ' ');
    if (!name) return;
    // "red" becomes "Red", to match the site's colour names
    const known = Object.keys(COLOR_MAP).find((c) => c.toLowerCase() === name.toLowerCase());
    const color = known ?? name.charAt(0).toUpperCase() + name.slice(1);
    if (!colors.some((c) => c.toLowerCase() === color.toLowerCase())) onChange([...colors, color]);
    setTyped('');
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') { e.preventDefault(); add(); }
  };

  return (
    <div className="flex flex-col gap-3">
      {colors.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Colours">
          {colors.map((color) => (
            <li key={color} className="inline-flex items-center gap-2 rounded-full bg-[#F5F5F5] pl-3 pr-1 h-10 font-semibold">
              <ColorSwatch color={color} />
              {color}
              <button type="button" onClick={() => onChange(colors.filter((c) => c !== color))} className="w-8 h-8 rounded-full inline-flex items-center justify-center hover:bg-[#EBE7DF]" aria-label={`Remove ${color}`}>
                <X className="w-4 h-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="flex gap-2">
        <label className="flex-1">
          <span className="sr-only">Add a colour</span>
          <input list={listId} value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={onKeyDown} placeholder="Add a colour, e.g. Blue" className={inputClass} aria-invalid={error ? true : undefined} />
        </label>
        <datalist id={listId}>{Object.keys(COLOR_MAP).map((c) => <option key={c} value={c} />)}</datalist>
        <Button type="button" variant="secondary" onClick={add}>Add</Button>
      </div>
      {error && <p className="text-sm text-primary font-semibold">{error}</p>}
    </div>
  );
}
