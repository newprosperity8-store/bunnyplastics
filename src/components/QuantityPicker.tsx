import { useId, useRef, useState } from 'react';
import { QTY_TIERS } from '../lib/quote';

const MAX_UNITS = 1_000_000;

interface QuantityPickerProps {
  /** A tier from QTY_TIERS, or an exact number of units. */
  qty: number | string;
  productName: string;
  onChange: (qty: number | string) => void;
}

const pill = (active: boolean) =>
  `h-9 rounded-full text-xs font-bold whitespace-nowrap border cursor-pointer transition-[background-color,border-color,color,box-shadow] ${
    active
      ? 'border-[#1A1A1A] bg-[#1A1A1A] text-white shadow-sm'
      : 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-[#1A1A1A]'
  }`;

/** Quantity for one quote line: pick a tier, or choose Custom and type the exact number of units. */
export function QuantityPicker({ qty, productName, onChange }: QuantityPickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [customOpen, setCustomOpen] = useState(typeof qty === 'number');
  // While typing, the text lives here so the field can be empty for a moment
  const [draft, setDraft] = useState<string | null>(null);
  const units = typeof qty === 'number' ? String(qty) : '';

  const openCustom = () => {
    setCustomOpen(true);
    // The field appears on this render; focus it once it exists
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div role="group" aria-label={`Quantity of ${productName}`} className="grid grid-cols-4 gap-1.5">
        {QTY_TIERS.map((tier) => (
          <button
            key={tier}
            type="button"
            aria-pressed={!customOpen && qty === tier}
            onClick={() => { setCustomOpen(false); onChange(tier); }}
            className={pill(!customOpen && qty === tier)}
          >
            {tier.replace(/\s/g, '')}
          </button>
        ))}
        <button type="button" aria-pressed={customOpen} onClick={openCustom} className={pill(customOpen)}>
          Custom
        </button>
      </div>

      {customOpen && (
        <div className="flex items-center gap-2 animate-subtle-fade">
          <label htmlFor={inputId} className="sr-only">Exact units of {productName}</label>
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Enter units"
            value={draft ?? units}
            onFocus={() => setDraft(units)}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').slice(0, String(MAX_UNITS).length);
              setDraft(digits);
              if (Number(digits) >= 1) onChange(Math.min(Number(digits), MAX_UNITS));
            }}
            onBlur={() => setDraft(null)}
            className="flex-1 min-w-0 h-10 px-4 rounded-full border border-slate-200 bg-white text-sm font-bold text-[#1A1A1A] placeholder:font-medium placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:outline-none focus:border-[#1A1A1A]"
          />
          <span className="text-sm font-semibold text-slate-500">units</span>
        </div>
      )}
    </div>
  );
}
