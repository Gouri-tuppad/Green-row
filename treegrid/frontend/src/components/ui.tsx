import { ReactNode, useEffect, useState } from "react";
import type { AG } from "../types";

export const Card = ({ title, children }: { title?: string; children: ReactNode }) => (
  <div className="card">{title && <h2>{title}</h2>}{children}</div>
);
export const Row = ({ k, v }: { k: ReactNode; v: ReactNode }) => (
  <div className="row"><span>{k}</span><b>{v}</b></div>
);
export const Note = ({ children, bright }: { children: ReactNode; bright?: boolean }) => (
  <p className={"note" + (bright ? " bright" : "")}>{children}</p>
);
export const money = (n: number) => "Rs. " + Math.round(n).toLocaleString("en-IN");
export const ag = (a: AG) => `${a.acres} ac ${String(a.guntas).padStart(2, "0")} gu`;
export const cents = (a: AG) => (a.acres * 100 + a.guntas * 2.5).toFixed(1);

/** Number input that lets the user clear the field while typing. */
export function Num({ label, value, onChange, min = 0, step = 1, disabled }:
  { label: string; value: number; onChange: (v: number) => void; min?: number; step?: number; disabled?: boolean }) {
  const [text, setText] = useState(String(value));
  useEffect(() => { if (parseFloat(text) !== value) setText(String(value)); }, [value]); // eslint-disable-line
  return (
    <label className="fld">{label}
      <input type="number" inputMode="decimal" value={text} min={min} step={step} disabled={disabled}
        onChange={(e) => { setText(e.target.value); const v = parseFloat(e.target.value); if (!isNaN(v) && v >= min) onChange(v); }} />
    </label>
  );
}

export function Fetch<T>({ load, deps, children }: { load: () => Promise<T>; deps: unknown[]; children: (d: T) => ReactNode }) {
  const [data, setData] = useState<T | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    setData(null); setErr("");
    load().then((d) => live && setData(d)).catch((e) => live && setErr(e.message));
    return () => { live = false; };
  }, deps); // eslint-disable-line
  if (err) return <p className="error">{err}</p>;
  if (!data) return <p className="note">Loading…</p>;
  return <>{children(data)}</>;
}
