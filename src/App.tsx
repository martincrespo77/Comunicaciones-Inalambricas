import { Download, Radio } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { AntennaLab } from './features/antennas/AntennaLab';
import { RecognitionGame } from './features/challenge/RecognitionGame';
import { Dashboard } from './features/dashboard/Dashboard';
import { Gallery } from './features/gallery/Gallery';
import { OralExamSimulator } from './features/oral/OralExamSimulator';
import { VIEWS, type ViewId } from './features/navigation';
import { ProgressProvider } from './features/progress/ProgressProvider';
import type { KeyValueStorage } from './features/progress/progressStore';
import { recordVisit } from './features/progress/progressStore';
import { useProgress, useProgressStore } from './features/progress/useProgress';
import { useInstallPrompt } from './features/pwa/useInstallPrompt';
import type { RandomSource } from './features/challenge/roundBuilder';
import { SatelliteExplorer } from './features/satellites/SatelliteExplorer';
import { Unit1Lab } from './features/unit1/Unit1Lab';
import { Unit2Lab } from './features/unit2/Unit2Lab';
import { Unit3Lab } from './features/unit3/Unit3Lab';
import { Unit4Lab } from './features/unit4/Unit4Lab';

interface ShellProps {
  readonly challengeRandom?: RandomSource;
}

function Shell({ challengeRandom }: ShellProps) {
  const [view, setView] = useState<ViewId>('dashboard');
  const store = useProgressStore();
  const { canInstall, promptInstall } = useInstallPrompt();
  const progress = useProgress();

  useEffect(() => {
    store.update((s) => recordVisit(s, view));
  }, [store, view]);

  // Funciones de render (no componentes creados en cada render): el tipo de cada vista
  // se mantiene estable y su estado interno no se pierde cuando cambia el progreso.
  const renderView: Readonly<Record<ViewId, () => ReactNode>> = {
    dashboard: () => <Dashboard onNavigate={setView} />,
    satellites: () => <SatelliteExplorer />,
    antennas: () => <AntennaLab />,
    challenge: () => <RecognitionGame random={challengeRandom} />,
    unit1: () => <Unit1Lab />,
    unit2: () => <Unit2Lab />,
    unit3: () => <Unit3Lab />,
    unit4: () => <Unit4Lab />,
    oral: () => <OralExamSimulator random={challengeRandom} />,
    gallery: () => <Gallery />,
  };

  return (
    <div className="min-h-screen bg-c3-bg text-slate-100">
      <header className="sticky top-0 z-40 border-b border-c3-edge bg-c3-bg/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2">
            <Radio className="h-6 w-6 text-cyan-400" aria-hidden="true" />
            <div>
              <h1 className="text-lg font-bold leading-tight text-slate-100">Operación Espectro — FIE</h1>
              <p className="text-xs text-slate-400">Sistemas de Comunicaciones Inalámbricas</p>
            </div>
          </div>
          <nav aria-label="Navegación principal" className="flex flex-wrap gap-1">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setView(v.id)}
                aria-current={view === v.id ? 'page' : undefined}
                title={v.label}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
                  view === v.id ? 'bg-cyan-500/20 text-cyan-200 ring-1 ring-cyan-400/60' : 'text-slate-300 hover:bg-slate-700/40'
                }`}
              >
                {v.shortLabel}
              </button>
            ))}
          </nav>
          <div className="flex items-center gap-3">
            {canInstall && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/50 px-2.5 py-1 text-xs font-medium text-cyan-200 transition hover:bg-cyan-500/20"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Instalar app
              </button>
            )}
            <p className="font-mono text-sm text-amber-300" aria-label="Puntaje total">
              ★ {progress.score} pts
            </p>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6">
        {renderView[view]()}
      </main>
      <footer className="border-t border-c3-edge py-4 text-center text-xs text-slate-500">
        Material basado en los apuntes de cátedra, parciales 2017/2022/2025, la guía 2021, el CABFRA 2016 y el informe del Telepuerto del Batallón de Comunicaciones 602.
      </footer>
    </div>
  );
}

export default function App({ storage, challengeRandom }: { storage?: KeyValueStorage | null; challengeRandom?: RandomSource }) {
  return (
    <ProgressProvider storage={storage}>
      <Shell challengeRandom={challengeRandom} />
    </ProgressProvider>
  );
}
