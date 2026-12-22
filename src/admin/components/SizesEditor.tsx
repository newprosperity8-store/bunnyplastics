import { Plus, Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { emptySize, type SizeDraft } from './product-draft';
import { Field, inputClass } from './ui';

interface SizesEditorProps {
  sizes: SizeDraft[];
  errors: Record<string, string>;
  onChange: (sizes: SizeDraft[]) => void;
}

const MEASURES = {
  box: [['length', 'Length'], ['width', 'Width'], ['height', 'Height']],
  round: [['diameter', 'Diameter'], ['height', 'Height']],
} as const;

export function SizesEditor({ sizes, errors, onChange }: SizesEditorProps) {
  const set = (index: number, patch: Partial<SizeDraft>) =>
    onChange(sizes.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  const several = sizes.length > 1;

  return (
    <div className="flex flex-col gap-4">
      {sizes.length === 0 && (
        <p className="text-slate-600">No size yet. The product page shows no dimensions until you add one.</p>
      )}

      {sizes.map((size, i) => (
        <fieldset key={size.key} className="rounded-2xl border-2 border-[#EBE7DF] p-4 md:p-5">
          <legend className="px-2 font-bold">{several ? `Size ${i + 1}` : 'Dimensions'}</legend>

          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <label className="inline-flex items-center gap-2 font-semibold cursor-pointer min-h-11">
              <input type="checkbox" checked={size.round} onChange={(e) => set(i, { round: e.target.checked })} className="w-5 h-5 accent-primary" />
              Round product (diameter)
            </label>
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange(sizes.filter((_, j) => j !== i))}>
              <Trash2 className="w-4 h-4 mr-1.5" aria-hidden />Remove size
            </Button>
          </div>

          <div className={`grid gap-3 ${size.round ? 'grid-cols-2' : 'grid-cols-3'}`}>
            {MEASURES[size.round ? 'round' : 'box'].map(([key, label]) => (
              <Field key={key} label={`${label} (in)`} error={errors[`sizes.${i}.${key}`]}>
                {(props) => (
                  <input {...props} inputMode="decimal" value={size[key]} onChange={(e) => set(i, { [key]: e.target.value })} className={inputClass} />
                )}
              </Field>
            ))}
          </div>

          {several && (
            <div className="grid gap-3 sm:grid-cols-3 mt-3">
              <Field label="Size button" hint="e.g. S, M, L" error={errors[`sizes.${i}.label`]}>
                {(props) => <input {...props} value={size.label} onChange={(e) => set(i, { label: e.target.value })} className={inputClass} />}
              </Field>
              <Field label="Code for this size" hint="e.g. 111-L(T)" error={errors[`sizes.${i}.code`]}>
                {(props) => <input {...props} value={size.code} onChange={(e) => set(i, { code: e.target.value })} className={inputClass} />}
              </Field>
              <Field label="Capacity" hint="e.g. 45 L" error={errors[`sizes.${i}.capacity`]}>
                {(props) => <input {...props} value={size.capacity} onChange={(e) => set(i, { capacity: e.target.value })} className={inputClass} />}
              </Field>
            </div>
          )}
        </fieldset>
      ))}

      <Button type="button" variant="secondary" className="self-start" onClick={() => onChange([...sizes, emptySize()])}>
        <Plus className="w-5 h-5 mr-2" aria-hidden />{sizes.length === 0 ? 'Add dimensions' : 'Add another size'}
      </Button>
      {sizes.length === 1 && <p className="text-sm text-slate-500">Add another size only if buyers choose between sizes (like S, M, L).</p>}
    </div>
  );
}
