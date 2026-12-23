import { useId, useRef, useState } from 'react';
import { QTY_TIERS } from '../lib/quote';
import { cn } from '../lib/utils';

const MAX_UNITS = 1_000_000;

interface QuantityPickerProps {
  /** A tier from QTY_TIERS, or an exact number of units. */
  qty: number | string;
  productName: string;
  onChange: (qty: number | string) => void;
  /** "large" matches the size and color choices on the product page; "compact" fits a quote list line. */
  size?: 'compact' | 'large';
}

const STYLES = {
  compact: {
    group: 'grid grid-cols-4 gap-1.5',
    pill: 'h-9 text-xs font-bold',
    active: 'border-[#1A1A1A] bg-[#1A1A1A] text-white shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-slate-400 hover:text-[#1A1A1A]',
    field: 'max-w-none',
    input: 'h-10 px-4',
  },
  large: {
    group: 'flex flex-wrap gap-3',
    pill: 'px-5 py-2.5 text-sm font-semibold',
    active: 'border-slate-400 bg-slate-50 text-[#1A1A1A] shadow-sm',
    idle: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50',
    field: 'max-w-xs',
    input: 'h-11 px-5',
  },
};

/** Quantity for one product: pick a tier, or choose Custom and type the exact number of units. */
export function QuantityPicker({ qty, productName, onChange, size = 'compact' }: QuantityPickerProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  // Custom was pressed but no number is typed yet; after that the number itself keeps the field open
  const [customPressed, setCustomPressed] = useState(false);
  // While typing, the text lives here so the field can be empty for a moment
  const [draft, setDraft] = useState<string | null>(null);
  const units = typeof qty === 'number' ? String(qty) : '';
  const customOpen = customPressed || typeof qty === 'number';
  const styles = STYLES[size];
  const pill = (active: boolean) => cn(
    'rounded-full whitespace-nowrap border cursor-pointer transition-[background-color,border-color,color,box-shadow]',
    styles.pill,
    active ? styles.active : styles.idle,
  );

  const openCustom = () => {
    setCustomPressed(true);
    // The field appears on this render; focus it once it exists
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div role="group" aria-label={`Quantity of ${productName}`} className={styles.group}>
        {QTY_TIERS.map((tier) => (
          <button
            key={tier}
            type="button"
            aria-pressed={!customOpen && qty === tier}
            onClick={() => { setCustomPressed(false); setDraft(null); onChange(tier); }}
            className={pill(!customOpen && qty === tier)}
          >
            {size === 'compact' ? tier.replace(/\s/g, '') : tier}
          </button>
        ))}
        <button type="button" aria-pressed={customOpen} onClick={openCustom} className={pill(customOpen)}>
          Custom
        </button>
      </div>

      {customOpen && (
        <div className={cn('flex items-center gap-2 animate-subtle-fade', styles.field)}>
          <label htmlFor={inputId} className="sr-only">Exact units of {productName}</label>
          {/* "required" only matters inside a form, where it stops a request with an empty custom amount */}
          <input
            ref={inputRef}
            id={inputId}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            required
            placeholder="Enter units"
            value={draft ?? units}
            onFocus={() => setDraft(units)}
            onChange={(e) => {
              const digits = e.target.value.replace(/\D/g, '').replace(/^0+/, '').slice(0, String(MAX_UNITS).length);
              setDraft(digits);
              if (digits) {
                setCustomPressed(false);
                onChange(Math.min(Number(digits), MAX_UNITS));
              }
            }}
            onBlur={() => setDraft(null)}
            className={cn('flex-1 min-w-0 rounded-full border border-slate-200 bg-white text-[16px] font-bold text-[#1A1A1A] placeholder:font-medium placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:outline-none focus:border-[#1A1A1A]', styles.input)}
          />
          <span className="text-sm font-semibold text-slate-500">units</span>
        </div>
      )}
    </div>
  );
}
