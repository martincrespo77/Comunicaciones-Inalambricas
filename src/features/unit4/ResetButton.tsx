import { RotateCcw } from 'lucide-react';

export function ResetButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="inline-flex items-center gap-1 rounded-md border border-c3-edge px-2 py-1 text-xs text-slate-200 hover:border-cyan-500/60">
      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> {label}
    </button>
  );
}
