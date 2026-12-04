import { Antenna, BookOpenCheck, CheckCircle2, Flame, GalleryHorizontalEnd, Mic, Nfc, Radar, RadioTower, Satellite, SatelliteDish, Scale, Star, type LucideIcon } from 'lucide-react';
import { Panel, Stat } from '../../components/ui';
import { RECOGNITION_CHALLENGES } from '../../data/recognitionChallenges';
import { U1_MISSION_IDS } from '../../data/unit1Scenarios';
import { U2_MISSION_IDS } from '../../data/unit2Scenarios';
import { U3_MISSION_IDS } from '../../data/unit3Scenarios';
import { U4_MISSION_IDS } from '../../data/unit4Scenarios';
import { TRACKED_VIEWS, type ViewId } from '../navigation';
import { ALL_MISSION_IDS, ORAL_MISSION_IDS } from '../progress/missionCatalog';
import { campaignProgressPercent } from '../progress/progressStore';
import { useProgress } from '../progress/useProgress';

interface ModuleCard {
  readonly view: ViewId;
  readonly title: string;
  readonly description: string;
  readonly icon: LucideIcon;
  readonly accent: string;
}

const MODULES: readonly ModuleCard[] = [
  { view: 'satellites', title: 'Módulo 1 — Explorador de Satélites', description: 'Órbitas LEO/MEO/GEO/HEO animadas, Cinturón de Clarke con ARSAT, Kepler y RTT en vivo.', icon: Satellite, accent: 'text-cyan-300' },
  { view: 'antennas', title: 'Módulo 2 — Catálogo de Antenas', description: 'Prime Focus vs Offset vs Gregoriana, sectoriales, NFC y el Telepuerto del Batallón 602.', icon: Antenna, accent: 'text-amber-300' },
  { view: 'challenge', title: 'Módulo 3 — Desafío de Criterio Oral', description: '16 casos reales por ronda con devolución estilo tribunal.', icon: BookOpenCheck, accent: 'text-emerald-300' },
  { view: 'unit1', title: 'Módulo 4 — Labs Unidad 1 (Propagación)', description: 'Ionosfera HF (MUF/FOT, capa D, zona de silencio), Fresnel, factor K, criterio UIT y diversidad de Vigants con 6 misiones.', icon: RadioTower, accent: 'text-sky-300' },
  { view: 'unit2', title: 'Módulo 5 — Labs Unidad 2 (Satélites y Telepuerto)', description: 'Apuntamiento a ARSAT, lluvia oblicua y G/T; Telepuerto 602 con TDMA iDirect (ACM), FDMA, back-off e intermodulación, con 6 misiones.', icon: SatelliteDish, accent: 'text-rose-300' },
  { view: 'unit3', title: 'Módulo 6 — Labs Unidad 3 (Celular y Campo Cercano)', description: 'Clúster hexagonal, C/I y sectorización, CDMA, handover hard vs soft, arquitectura GSM y campo cercano NFC/RFID/ZigBee/Bluetooth, con 6 misiones.', icon: Nfc, accent: 'text-teal-300' },
  { view: 'unit4', title: 'Módulo 7 — Regulación y CABFRA (Unidad 4)', description: 'Explorador H1/H2 del CABFRA, arbitraje primario vs secundario, Decreto 764/2000, ENACOM y UIT/ISO/IEC/IEEE, con 4 misiones.', icon: Scale, accent: 'text-indigo-300' },
  { view: 'oral', title: 'Módulo 8 — Simulador de Examen Oral Final', description: 'Mesa del tribunal con 2 bolillas de unidades distintas, 5 pizarrones mudos y el Banco Real 2017–2025 con rúbrica automática y voz opcional, con 4 misiones.', icon: Mic, accent: 'text-fuchsia-300' },
  { view: 'gallery', title: 'Galería Visual del Curso', description: 'Figuras reales de los apuntes y el TP con filtros, búsqueda y tips de examen.', icon: GalleryHorizontalEnd, accent: 'text-violet-300' },
];

const ROADMAP: readonly { readonly pkg: number; readonly title: string; readonly scope: string }[] = [
  { pkg: 1, title: 'Fundación y motor físico verificado', scope: 'Satélites, antenas, galería y desafío de criterio oral.' },
  { pkg: 2, title: 'Labs Unidad 1', scope: 'Ionosfera, Fresnel, factor K y diversidad de Vigants.' },
  { pkg: 3, title: 'Labs Unidad 2', scope: 'Apuntamiento, lluvia, G/T y Telepuerto 602.' },
  { pkg: 4, title: 'Labs Unidad 3', scope: 'Celular, CDMA, handover y campo cercano.' },
  { pkg: 5, title: 'Regulación Unidad 4', scope: 'CABFRA, arbitraje, Dec. 764/2000 y organismos.' },
  { pkg: 6, title: 'Simulador de Examen Oral Final', scope: '2 bolillas, pizarrón mudo, Banco Real 2017–2025 y voz.' },
];

export function Dashboard({ onNavigate }: { onNavigate: (view: ViewId) => void }) {
  const progress = useProgress();
  const percent = campaignProgressPercent(progress, RECOGNITION_CHALLENGES.length, ALL_MISSION_IDS.length);
  const countDone = (ids: readonly string[]) => progress.completedMissionIds.filter((id) => ids.includes(id)).length;
  const u1Done = countDone(U1_MISSION_IDS);
  const u2Done = countDone(U2_MISSION_IDS);
  const u3Done = countDone(U3_MISSION_IDS);
  const u4Done = countDone(U4_MISSION_IDS);
  const oralDone = countDone(ORAL_MISSION_IDS);
  const totalDone = countDone(ALL_MISSION_IDS);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-cyan-400">
            <Radar className="h-4 w-4" aria-hidden="true" /> Centro de Control C3
          </p>
          <h2 className="text-3xl font-bold text-slate-100">Mapa de campaña</h2>
          <p className="text-sm text-slate-400">Paquetes 1–6: motor físico verificado, satélites, antenas, galería, laboratorios de las Unidades 1, 2 y 3, regulación (Unidad 4) y simulador de examen oral final.</p>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          <Stat label="Puntaje" value={progress.score} />
          <Stat label="Racha" value={<span className="inline-flex items-center gap-1"><Flame className="h-4 w-4" aria-hidden="true" />{progress.streak}</span>} tone="amber" />
          <Stat label="Mejor racha" value={<span className="inline-flex items-center gap-1"><Star className="h-4 w-4" aria-hidden="true" />{progress.bestStreak}</span>} tone="emerald" />
        </dl>
      </header>

      <Panel title="Progreso de la campaña" subtitle={`Módulos visitados: ${progress.visitedViews.filter((v) => TRACKED_VIEWS.includes(v)).length}/${TRACKED_VIEWS.length} · Casos dominados: ${progress.masteredChallengeIds.length}/${RECOGNITION_CHALLENGES.length} · Misiones U1: ${u1Done}/${U1_MISSION_IDS.length} · Misiones U2: ${u2Done}/${U2_MISSION_IDS.length} · Misiones U3: ${u3Done}/${U3_MISSION_IDS.length} · Misiones U4: ${u4Done}/${U4_MISSION_IDS.length} · Misiones Oral: ${oralDone}/${ORAL_MISSION_IDS.length} · Total: ${totalDone}/${ALL_MISSION_IDS.length}`}>
        <div
          role="progressbar"
          aria-label="Progreso de la campaña"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          className="h-3 overflow-hidden rounded-full bg-c3-edge"
        >
          <div className="h-full bg-gradient-to-r from-cyan-500 via-emerald-400 to-amber-400 transition-all" style={{ width: `${percent}%` }} />
        </div>
        <p className="mt-1 text-right font-mono text-sm text-cyan-300">{percent}%</p>
      </Panel>

      <section aria-labelledby="modules-title">
        <h3 id="modules-title" className="mb-2 text-lg font-semibold text-slate-200">Paquetes 1–6 — disponibles</h3>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {MODULES.map(({ view, title, description, icon: Icon, accent }) => {
            const visited = progress.visitedViews.includes(view);
            return (
              <button
                key={view}
                type="button"
                onClick={() => onNavigate(view)}
                className="group flex flex-col items-start gap-2 rounded-xl border border-c3-edge bg-c3-panel p-4 text-left transition hover:border-cyan-400/60 hover:bg-c3-panel/70"
              >
                <Icon className={`h-7 w-7 ${accent}`} aria-hidden="true" />
                <span className="font-semibold text-slate-100">{title}</span>
                <span className="text-sm text-slate-400">{description}</span>
                <span className={`mt-auto text-xs ${visited ? 'text-emerald-300' : 'text-slate-500'}`}>{visited ? '✔ Visitado' : 'Sin explorar'}</span>
              </button>
            );
          })}
        </div>
      </section>

      <section aria-labelledby="roadmap-title">
        <h3 id="roadmap-title" className="mb-2 text-lg font-semibold text-slate-200">Hoja de ruta — campaña completa</h3>
        <ol className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ROADMAP.map((r) => (
            <li key={r.pkg} className="rounded-xl border border-emerald-600/40 bg-c3-panel/50 p-3" aria-label={`Paquete ${r.pkg}: ${r.title} (disponible)`}>
              <p className="flex items-center gap-1 text-xs uppercase tracking-wide text-emerald-300">
                <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Paquete {r.pkg} · Disponible
              </p>
              <p className="font-medium text-slate-200">{r.title}</p>
              <p className="text-xs text-slate-500">{r.scope}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
