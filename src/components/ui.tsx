import type { ReactNode } from 'react';

export function Panel({ children, className = '', title, subtitle, actions }: {
  children: ReactNode;
  className?: string;
  title?: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <section className={`rounded-xl border border-c3-edge bg-c3-panel/90 p-4 shadow-lg shadow-black/30 ${className}`}>
      {(title || actions) && (
        <header className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div>
            {title && <h3 className="text-base font-semibold text-slate-100">{title}</h3>}
            {subtitle && <p className="text-sm text-slate-400">{subtitle}</p>}
          </div>
          {actions}
        </header>
      )}
      {children}
    </section>
  );
}

const BADGE_TONES = {
  cyan: 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300',
  amber: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
  emerald: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
  rose: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  slate: 'border-slate-500/40 bg-slate-500/10 text-slate-300',
} as const;

export type BadgeTone = keyof typeof BADGE_TONES;

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: BadgeTone }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-medium ${BADGE_TONES[tone]}`}>
      {children}
    </span>
  );
}

export function Stat({ label, value, tone = 'cyan' }: { label: string; value: ReactNode; tone?: 'cyan' | 'amber' | 'emerald' }) {
  const color = { cyan: 'text-cyan-300', amber: 'text-amber-300', emerald: 'text-emerald-300' }[tone];
  return (
    <div className="rounded-lg border border-c3-edge bg-c3-bg/60 px-3 py-2">
      <dt className="text-xs uppercase tracking-wide text-slate-400">{label}</dt>
      <dd className={`font-mono text-lg font-semibold ${color}`}>{value}</dd>
    </div>
  );
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { readonly id: T; readonly label: string }[];
  value: T;
  onChange: (id: T) => void;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-lg border border-c3-edge bg-c3-bg/70 p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={`rounded-md px-3 py-1 text-sm font-medium transition ${
            value === o.id ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/60' : 'text-slate-300 hover:bg-slate-700/40'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function RangeField({
  id,
  label,
  value,
  min,
  max,
  step,
  unit,
  onChange,
  format = (v) => v.toLocaleString('es-AR'),
  disabled = false,
  hint,
  valueText,
}: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  onChange: (value: number) => void;
  format?: (v: number) => string;
  disabled?: boolean;
  /** Aclaración visible asociada al control (p. ej. por qué está deshabilitado). */
  hint?: string;
  /** Texto accesible del valor (aria-valuetext) cuando `value` es un índice y no la magnitud. */
  valueText?: string;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="flex items-baseline justify-between text-sm text-slate-300">
        <span>{label}</span>
        <span className="font-mono text-cyan-300">
          {format(value)} {unit}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={valueText}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(e) => {
          const next = Number(e.target.value);
          if (Number.isFinite(next)) onChange(Math.min(max, Math.max(min, next)));
        }}
        className="w-full accent-cyan-400 disabled:cursor-not-allowed disabled:opacity-40"
      />
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-slate-500">
          {hint}
        </p>
      )}
    </div>
  );
}
