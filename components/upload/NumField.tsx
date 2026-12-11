"use client";

import { useState } from "react";

type Props = {
  id: string;
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  nullable?: boolean;
  srOnlyLabel?: boolean;
};

/** Number input that keeps the raw text while typing (so "-" or "12." are allowed). */
export function NumField({ id, label, value, onChange, nullable, srOnlyLabel }: Props) {
  const [text, setText] = useState(value === null ? "" : String(value));
  const n = text.trim() === "" ? null : Number(text);
  const invalid = (n === null && !nullable) || (n !== null && !Number.isFinite(n));

  return (
    <div>
      <label htmlFor={id} className={srOnlyLabel ? "sr-only" : "label"}>{label}</label>
      <input
        id={id}
        inputMode="decimal"
        className="input tabular-nums"
        value={text}
        aria-invalid={invalid}
        placeholder={nullable ? "Not on statement" : undefined}
        onChange={(e) => {
          setText(e.target.value);
          const t = e.target.value.trim();
          const v = t === "" ? null : Number(t);
          if (v === null ? nullable : Number.isFinite(v)) onChange(v);
        }}
      />
    </div>
  );
}
