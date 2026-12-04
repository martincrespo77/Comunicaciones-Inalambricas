import type { KeyboardEvent } from 'react';
import { BLIND_BOARD_VIEWBOX } from '../../data/oralExamBank';
import type { BlindBoardDiagram } from '../../domain/exam/oralExam';
import { BOARD_RENDERERS } from './boardRenderers';

/** Estado visual de un marcador después de corregir. */
export type MarkerVerdict = 'correct' | 'incorrect';

const MARKER_STYLE: Readonly<Record<MarkerVerdict | 'pending', { fill: string; stroke: string }>> = {
  pending: { fill: '#0f172a', stroke: '#22d3ee' },
  correct: { fill: '#047857', stroke: '#6ee7b7' },
  incorrect: { fill: '#be123c', stroke: '#fda4af' },
};

const VERDICT_TEXT: Readonly<Record<MarkerVerdict, string>> = { correct: ', correcto', incorrect: ', incorrecto' };

/**
 * Pizarrón mudo: el dibujo no contiene ningún rótulo; solo marcadores numerados accesibles
 * (`role="button"`, Enter/Espacio) sincronizados con los selectores de la lista.
 */
export function BlindBoardSvg({
  board,
  idPrefix,
  selectedHotspotId,
  verdicts,
  onSelectHotspot,
}: {
  board: BlindBoardDiagram;
  idPrefix: string;
  selectedHotspotId: string | null;
  verdicts: Readonly<Record<string, MarkerVerdict>>;
  onSelectHotspot: (hotspotId: string) => void;
}) {
  const onKeyDown = (e: KeyboardEvent<SVGGElement>, id: string) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    onSelectHotspot(id);
  };
  return (
    <svg
      viewBox={`0 0 ${BLIND_BOARD_VIEWBOX.width} ${BLIND_BOARD_VIEWBOX.height}`}
      role="group"
      aria-label={`Pizarrón mudo: ${board.title}`}
      className="h-auto w-full rounded-lg border border-c3-edge bg-[#0b1220]"
      data-testid="blind-board-svg"
    >
      {BOARD_RENDERERS[board.kind]({ idPrefix })}
      {board.hotspots.map((h) => {
        const verdict = verdicts[h.id];
        const style = MARKER_STYLE[verdict ?? 'pending'];
        const selected = selectedHotspotId === h.id;
        return (
          <g
            key={h.id}
            role="button"
            tabIndex={0}
            aria-pressed={selected}
            aria-label={`Marcador ${h.markerNumber}${verdict ? VERDICT_TEXT[verdict] : ''}`}
            data-testid={`marker-${h.markerNumber}`}
            onClick={() => onSelectHotspot(h.id)}
            onKeyDown={(e) => onKeyDown(e, h.id)}
            className="cursor-pointer outline-none [&:focus-visible>circle]:stroke-white"
          >
            {selected && <circle cx={h.x} cy={h.y} r={17} fill="none" stroke="#fbbf24" strokeWidth={3} />}
            <circle cx={h.x} cy={h.y} r={12} fill={style.fill} stroke={style.stroke} strokeWidth={2} />
            <text x={h.x} y={h.y + 4} textAnchor="middle" fontSize={12} fontWeight={700} fill="#f8fafc" aria-hidden="true" pointerEvents="none">
              {h.markerNumber}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
