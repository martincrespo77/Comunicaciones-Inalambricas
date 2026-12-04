import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { CellularLab } from './CellularLab';
import { NearFieldLab } from './NearFieldLab';

type LabTab = 'cellular' | 'near-field';

const TABS: readonly { readonly id: LabTab; readonly label: string }[] = [
  { id: 'cellular', label: 'Lab U3-A · Redes celulares' },
  { id: 'near-field', label: 'Lab U3-B · Campo cercano y corto alcance' },
];

/**
 * Módulo 6 — Laboratorios de la Unidad 3. Ambos labs quedan montados (se ocultan con `hidden`)
 * para conservar su estado al cambiar de pestaña; la animación del lab oculto se pausa.
 */
export function Unit3Lab() {
  const [tab, setTab] = useState<LabTab>('cellular');
  const baseId = useId();
  const tabRefs = useRef<Partial<Record<LabTab, HTMLButtonElement | null>>>({});

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const keys: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowLeft: -1 };
    const step = keys[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const idx = TABS.findIndex((t) => t.id === tab);
    const next = TABS[(idx + step + TABS.length) % TABS.length];
    if (!next) return;
    setTab(next.id);
    tabRefs.current[next.id]?.focus();
  };

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-2xl font-bold text-slate-100">Laboratorios de la Unidad 3 — Celular y Campo Cercano</h2>
        <p className="text-sm text-slate-400">
          Clúster hexagonal, C/I y sectorización, capacidad FDMA/TDMA/CDMA, handover hard vs soft y arquitectura GSM; campo cercano vs lejano, impedancia de onda y NFC/RFID/ZigBee/Bluetooth.
        </p>
      </header>
      <div role="tablist" aria-label="Laboratorios de la Unidad 3" className="inline-flex flex-wrap gap-1 rounded-lg border border-c3-edge bg-c3-bg/70 p-1" onKeyDown={onKeyDown}>
        {TABS.map((t) => (
          <button
            key={t.id}
            ref={(el) => {
              tabRefs.current[t.id] = el;
            }}
            type="button"
            role="tab"
            id={`${baseId}-tab-${t.id}`}
            aria-selected={tab === t.id}
            aria-controls={`${baseId}-panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            onClick={() => setTab(t.id)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              tab === t.id ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/60' : 'text-slate-300 hover:bg-slate-700/40'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${baseId}-panel-cellular`} aria-labelledby={`${baseId}-tab-cellular`} hidden={tab !== 'cellular'}>
        <CellularLab active={tab === 'cellular'} />
      </div>
      <div role="tabpanel" id={`${baseId}-panel-near-field`} aria-labelledby={`${baseId}-tab-near-field`} hidden={tab !== 'near-field'}>
        <NearFieldLab active={tab === 'near-field'} />
      </div>
    </div>
  );
}
