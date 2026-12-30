import React, { useEffect, useState } from 'react';
import { MAX_WASTAGE_PCT, STANDARD_WASTAGE_PCT, WASTAGE_CATEGORIES, validWastagePct, type WastageCategory } from '../../services/wastagePolicy';

interface WastagePanelProps {
  category: WastageCategory;
  /** null when fabrics use different rates, or the included wastage is unknown. */
  pct: number | null;
  onChange: (category: WastageCategory, pct: number) => void;
  disabled?: boolean;
  note?: string;
}

export const WastagePanel: React.FC<WastagePanelProps> = ({ category, pct, onChange, disabled = false, note }) => {
  const [text, setText] = useState(pct === null ? '' : String(pct));
  useEffect(() => { setText(pct === null ? '' : String(pct)); }, [pct]);
  const standard = STANDARD_WASTAGE_PCT[category];
  const invalid = text.trim() !== '' && !validWastagePct(Number(text));
  return (
    <section aria-label="Product category and fabric wastage" className="rounded-lg border border-teal-200 bg-teal-50/50 p-3 space-y-2 text-xs">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <span className="block font-bold text-slate-800 mb-1">Product Category</span>
          <div role="group" aria-label="Product category" className="grid grid-cols-3 gap-2">
            {WASTAGE_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                disabled={disabled}
                aria-pressed={c === category}
                onClick={() => onChange(c, STANDARD_WASTAGE_PCT[c])}
                className={`rounded-lg border px-2 py-1.5 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                  c === category ? 'border-teal-600 bg-teal-600 text-white' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                {c} · {STANDARD_WASTAGE_PCT[c]}%
              </button>
            ))}
          </div>
        </div>
        <label className="block font-bold text-slate-800">
          Fabric Wastage %
          <input
            type="number"
            min="0"
            max={MAX_WASTAGE_PCT}
            step="0.5"
            value={text}
            disabled={disabled}
            aria-invalid={invalid}
            onChange={(e) => {
              setText(e.target.value);
              if (e.target.value.trim() !== '' && validWastagePct(Number(e.target.value))) onChange(category, Number(e.target.value));
            }}
            onBlur={() => setText(pct === null ? '' : String(pct))}
            className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none disabled:bg-slate-100"
          />
        </label>
      </div>
      {invalid && <p role="alert" className="font-semibold text-rose-700">Enter a wastage percentage from 0 to {MAX_WASTAGE_PCT}.</p>}
      {!disabled && pct !== null && pct !== standard && (
        <p className="text-amber-800">
          Using {pct}%. The company standard for {category} is {standard}%.{' '}
          <button type="button" onClick={() => onChange(category, standard)} className="font-bold underline">Use {standard}%</button>
        </p>
      )}
      {note && <p className="text-slate-600">{note}</p>}
    </section>
  );
};
