import { MathFormula } from '../../components/MathFormula';
import { Stat } from '../../components/ui';
import { formatDuration, texNumber, type OrbitMetrics } from './orbitModel';

const HL_INPUT = '#f59e0b';
const HL_OUTPUT = '#22d3ee';

export function OrbitCalculator({ metrics }: { metrics: OrbitMetrics }) {
  const { orbit, isCircular } = metrics;
  const a = texNumber(orbit.semiMajorAxisKm, 0);
  const periodH = texNumber(orbit.periodSec / 3600, 2);

  return (
    <div className="space-y-3" data-testid="orbit-calculator">
      <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="Período T" value={formatDuration(orbit.periodSec)} />
        <Stat
          label={isCircular ? 'Velocidad v' : 'v perigeo / apogeo'}
          value={
            isCircular
              ? `${orbit.perigeeVelocityKmS.toFixed(3)} km/s`
              : `${orbit.perigeeVelocityKmS.toFixed(2)} / ${orbit.apogeeVelocityKmS.toFixed(2)} km/s`
          }
          tone="emerald"
        />
        <Stat
          label={isCircular ? 'RTT (4h/c)' : 'RTT perigeo / apogeo'}
          value={isCircular ? `${metrics.rttPerigeeMs.toFixed(1)} ms` : `${metrics.rttPerigeeMs.toFixed(0)} / ${metrics.rttApogeeMs.toFixed(0)} ms`}
          tone="amber"
        />
        <Stat label="Excentricidad e" value={orbit.eccentricity.toFixed(3)} />
      </dl>

      <div className="rounded-lg border border-c3-edge bg-c3-bg/60 p-3 text-slate-100">
        <MathFormula
          display
          tex={`T = 2\\pi\\sqrt{\\frac{\\textcolor{${HL_INPUT}}{a}^{3}}{\\mu}} = 2\\pi\\sqrt{\\frac{(\\textcolor{${HL_INPUT}}{${a}\\ \\text{km}})^{3}}{3{,}986\\cdot 10^{5}}} = \\textcolor{${HL_OUTPUT}}{${periodH}\\ \\text{h}}`}
          label="Tercera ley de Kepler"
        />
        {isCircular ? (
          <MathFormula
            display
            tex={`v = \\sqrt{\\frac{\\mu}{\\textcolor{${HL_INPUT}}{r}}} = \\textcolor{${HL_OUTPUT}}{${texNumber(orbit.perigeeVelocityKmS, 3)}\\ \\text{km/s}}`}
            label="Velocidad orbital circular"
          />
        ) : (
          <MathFormula
            display
            tex={`v = \\sqrt{\\mu\\left(\\frac{2}{\\textcolor{${HL_INPUT}}{r}} - \\frac{1}{\\textcolor{${HL_INPUT}}{a}}\\right)}\\quad\\Rightarrow\\quad v_p = \\textcolor{${HL_OUTPUT}}{${texNumber(orbit.perigeeVelocityKmS, 2)}},\\ v_a = \\textcolor{${HL_OUTPUT}}{${texNumber(orbit.apogeeVelocityKmS, 2)}}\\ \\text{km/s}`}
            label="Ecuación vis-viva"
          />
        )}
        <MathFormula
          display
          tex={`RTT = \\frac{4\\,\\textcolor{${HL_INPUT}}{h}}{c} = \\textcolor{${HL_OUTPUT}}{${texNumber(isCircular ? metrics.rttPerigeeMs : metrics.rttApogeeMs, 1)}\\ \\text{ms}}${isCircular ? '' : '\\ \\text{(en el apogeo)}'}`}
          label="Retardo ida y vuelta por doble salto"
        />
        <p className="mt-1 text-xs text-slate-400">
          <span className="text-amber-300">Ámbar</span>: variables que controlás con el slider ·{' '}
          <span className="text-cyan-300">cian</span>: resultado. μ = 3,986·10⁵ km³/s², Rₑ = 6378 km, c = 3·10⁵ km/s.
        </p>
        {Math.abs(metrics.driftDegPerDay) > 0.05 && isCircular && (
          <p className="mt-1 text-xs text-amber-200" data-testid="geo-drift">
            Deriva respecto de la Tierra: {metrics.driftDegPerDay > 0 ? '+' : ''}
            {metrics.driftDegPerDay.toFixed(1)}°/día {metrics.driftDegPerDay > 0 ? '(se adelanta hacia el Este)' : '(se atrasa hacia el Oeste)'}
          </p>
        )}
      </div>
    </div>
  );
}
