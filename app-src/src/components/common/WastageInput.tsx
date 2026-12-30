import React, { useEffect, useState } from 'react';
import { MAX_WASTAGE_PCT, validWastagePct } from '../../services/wastagePolicy';

export const WastageInput: React.FC<{
  /** null when fabrics use different rates, or the included wastage is unknown. */
  pct: number | null;
  onChange: (pct: number) => void;
  disabled?: boolean;
  note?: string;
}> = ({ pct, onChange, disabled = false, note }) => {
  const [text, setText] = useState(pct === null ? '' : String(pct));
  useEffect(() => { setText(pct === null ? '' : String(pct)); }, [pct]);
  const invalid = text.trim() !== '' && !validWastagePct(Number(text));
  return (
    <div className="text-xs">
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
            if (e.target.value.trim() !== '' && validWastagePct(Number(e.target.value))) onChange(Number(e.target.value));
          }}
          onBlur={() => setText(pct === null ? '' : String(pct))}
          className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 font-mono font-bold text-slate-900 focus:border-teal-600 focus:outline-none disabled:bg-slate-100"
        />
      </label>
      {invalid && <p role="alert" className="mt-1 font-semibold text-rose-700">Enter a wastage percentage from 0 to {MAX_WASTAGE_PCT}.</p>}
      {note && <p className="mt-1 text-slate-600">{note}</p>}
    </div>
  );
};
