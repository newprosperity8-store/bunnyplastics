import { useId, useState } from 'react';

const MAX_UNITS = 1_000_000;

interface QuantityInputProps {
  /** An exact number of units, or a range picked on the product page such as "101 - 1000". */
  qty: number | string;
  productName: string;
  onChange: (units: number) => void;
}

/**
 * Lets the buyer type exactly how many units they need. A picked range shows as the hint
 * until they type a number; an empty or zero entry goes back to what was there before.
 */
export function QuantityInput({ qty, productName, onChange }: QuantityInputProps) {
  const id = useId();
  // While typing, the text is held here so the field can be empty for a moment
  const [draft, setDraft] = useState<string | null>(null);
  const saved = typeof qty === 'number' ? String(qty) : '';

  return (
    <div className="flex items-center gap-2 mt-auto">
      <label htmlFor={id} className="sr-only">Units of {productName}</label>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={draft ?? saved}
        placeholder={typeof qty === 'string' ? qty : undefined}
        onFocus={() => setDraft(saved)}
        onChange={(e) => {
          const digits = e.target.value.replace(/\D/g, '').slice(0, String(MAX_UNITS).length);
          setDraft(digits);
          const units = Number(digits);
          if (units >= 1) onChange(Math.min(units, MAX_UNITS));
        }}
        onBlur={() => setDraft(null)}
        className="w-28 h-9 px-4 rounded-full border border-slate-200 bg-white text-sm font-bold text-[#1A1A1A] placeholder:font-semibold placeholder:text-slate-400 transition-colors hover:border-slate-300 focus:outline-none focus:border-[#1A1A1A]"
      />
      <span className="text-sm font-semibold text-slate-500">units</span>
    </div>
  );
}
