import { useState } from 'react';
import { MathFormula } from '../../components/MathFormula';
import { Panel, RangeField, Stat } from '../../components/ui';
import { PARABOLIC_ANTENNAS, type AntennaEntry } from '../../data/antennasCatalog';
import { beamwidth3dBDeg, ghzToHz, parabolicAntennaGainDbi, wavelengthMeters } from '../../domain/physics';
import { texNumber } from '../satellites/orbitModel';

function computeFor(antenna: AntennaEntry, diameterM: number, frequencyGHz: number) {
  const efficiency = antenna.efficiency?.value ?? 0.55;
  return {
    efficiency,
    gainDbi: parabolicAntennaGainDbi(diameterM, frequencyGHz, efficiency),
    beamwidthDeg: beamwidth3dBDeg(wavelengthMeters(ghzToHz(frequencyGHz)), diameterM),
  };
}

function AntennaSelect({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (id: string) => void }) {
  return (
    <label htmlFor={id} className="block text-sm text-slate-300">
      {label}
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1 w-full rounded-md border border-c3-edge bg-c3-bg px-2 py-1 text-slate-100"
      >
        {PARABOLIC_ANTENNAS.map((a) => (
          <option key={a.id} value={a.id}>
            {a.shortName} (η = {a.efficiency?.value.toFixed(2)})
          </option>
        ))}
      </select>
    </label>
  );
}

export function GainComparator() {
  const [leftId, setLeftId] = useState('prime-focus');
  const [rightId, setRightId] = useState('offset');
  const [diameterM, setDiameterM] = useState(2.4);
  const [frequencyGHz, setFrequencyGHz] = useState(14);

  const left = PARABOLIC_ANTENNAS.find((a) => a.id === leftId) ?? (PARABOLIC_ANTENNAS[0] as AntennaEntry);
  const right = PARABOLIC_ANTENNAS.find((a) => a.id === rightId) ?? (PARABOLIC_ANTENNAS[1] as AntennaEntry);
  const l = computeFor(left, diameterM, frequencyGHz);
  const r = computeFor(right, diameterM, frequencyGHz);
  const delta = r.gainDbi - l.gainDbi;

  return (
    <Panel title="Comparador lado a lado" subtitle="Mismo diámetro y frecuencia: la diferencia la pone la eficiencia de apertura η">
      <div className="grid gap-3 md:grid-cols-2">
        <RangeField id="diameter-slider" label="Diámetro D" value={diameterM} min={0.6} max={9} step={0.1} unit="m" onChange={setDiameterM} format={(v) => v.toFixed(1)} />
        <RangeField id="frequency-slider" label="Frecuencia f" value={frequencyGHz} min={1} max={30} step={0.5} unit="GHz" onChange={setFrequencyGHz} format={(v) => v.toFixed(1)} />
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        {[
          { side: 'izquierda', id: 'left-antenna', value: leftId, set: setLeftId, ant: left, res: l },
          { side: 'derecha', id: 'right-antenna', value: rightId, set: setRightId, ant: right, res: r },
        ].map(({ side, id, value, set, ant, res }) => (
          <div key={side} className="space-y-2 rounded-lg border border-c3-edge bg-c3-bg/50 p-3" data-testid={`comparator-${side}`}>
            <AntennaSelect id={id} label={`Antena ${side}`} value={value} onChange={set} />
            <dl className="grid grid-cols-2 gap-2">
              <Stat label="Ganancia" value={`${res.gainDbi.toFixed(2)} dBi`} />
              <Stat label="θ −3 dB" value={`${res.beamwidthDeg.toFixed(3)}°`} tone="amber" />
            </dl>
            <p className="text-xs text-slate-400">
              η = {res.efficiency.toFixed(2)} ({ant.efficiency?.origin === 'cátedra' ? 'valor de cátedra / Telepuerto 602' : 'valor típico de referencia'})
            </p>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-slate-100">
        <MathFormula
          display
          tex={`G = 10\\log\\left[\\eta\\left(\\frac{\\pi\\,\\textcolor{#f59e0b}{${texNumber(diameterM, 1)}}\\cdot \\textcolor{#f59e0b}{${texNumber(frequencyGHz, 1)}\\cdot 10^{9}}}{3\\cdot 10^{8}}\\right)^{2}\\right],\\qquad \\theta_{-3dB} = 75\\frac{\\lambda}{D} = \\textcolor{#22d3ee}{${texNumber(l.beamwidthDeg, 3)}^{\\circ}}`}
          label="Ganancia de antena parabólica y ancho de haz"
        />
        <MathFormula
          display
          tex={`\\Delta G = 10\\log\\frac{\\eta_{der}}{\\eta_{izq}} = 10\\log\\frac{${texNumber(r.efficiency, 2)}}{${texNumber(l.efficiency, 2)}} = \\textcolor{#22d3ee}{${texNumber(delta, 2)}\\ \\text{dB}}`}
          label="Diferencia de ganancia"
        />
        <p className="text-sm" data-testid="gain-delta">
          Diferencia (derecha − izquierda): <span className="font-mono text-cyan-300">{delta >= 0 ? '+' : ''}{delta.toFixed(2)} dB</span>. El ancho de haz
          depende solo de λ/D, por eso es igual en ambas.
        </p>
      </div>
    </Panel>
  );
}
