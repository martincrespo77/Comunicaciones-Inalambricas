import { useId, useRef, useState, type KeyboardEvent } from 'react';
import { IonosphereLab } from './IonosphereLab';
import { RadioLinkLab } from './RadioLinkLab';
import { SpectrumTableTab } from './SpectrumTableTab';

type LabTab = 'ionosphere' | 'radio-link' | 'spectrum';

const TABS: readonly { readonly id: LabTab; readonly label: string }[] = [
  { id: 'ionosphere', label: 'Lab U1-A · Ionosfera HF' },
  { id: 'radio-link', label: 'Lab U1-B · Radioenlace LOS' },
  { id: 'spectrum', label: 'Lab U1-C · Cuadro Espectro y Antenas' },
];

/**
 * Módulo 4 — Laboratorios de la Unidad 1. Los tres labs quedan montados (se ocultan con `hidden`)
 * para conservar su estado al cambiar de pestaña; la animación del lab oculto se pausa.
 */
export function Unit1Lab() {
  const [tab, setTab] = useState<LabTab>('ionosphere');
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
        <h2 className="text-2xl font-bold text-slate-100">Laboratorios de la Unidad 1 — Propagación</h2>
        <p className="text-sm text-slate-400">Ionosfera HF (MUF/FOT, capa D, zona de silencio), radioenlaces LOS (Fresnel, factor K, criterio UIT y diversidad de Vigants) y el cuadro del espectro VLF–EHF con sus antenas.</p>
      </header>
      <div role="tablist" aria-label="Laboratorios de la Unidad 1" className="inline-flex flex-wrap gap-1 rounded-lg border border-c3-edge bg-c3-bg/70 p-1" onKeyDown={onKeyDown}>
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
      <div role="tabpanel" id={`${baseId}-panel-ionosphere`} aria-labelledby={`${baseId}-tab-ionosphere`} hidden={tab !== 'ionosphere'}>
        <IonosphereLab active={tab === 'ionosphere'} />
      </div>
      <div role="tabpanel" id={`${baseId}-panel-radio-link`} aria-labelledby={`${baseId}-tab-radio-link`} hidden={tab !== 'radio-link'}>
        <RadioLinkLab active={tab === 'radio-link'} />
      </div>
      <div role="tabpanel" id={`${baseId}-panel-spectrum`} aria-labelledby={`${baseId}-tab-spectrum`} hidden={tab !== 'spectrum'}>
        <SpectrumTableTab />
      </div>
    </div>
  );
}
