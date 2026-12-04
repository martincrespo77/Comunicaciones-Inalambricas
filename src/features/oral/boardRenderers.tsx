import type { ReactNode } from 'react';
import type { BlindBoardKind } from '../../domain/exam/oralExam';
import { CabfraCanvas, CellularCanvas, FresnelCanvas, IonosphereCanvas, SatelliteCanvas, type BoardCanvasProps } from './boardCanvases';

/** Mapa declarativo `kind → dibujo` (sin `if/else` por tipo de pizarrón). */
export const BOARD_RENDERERS: Readonly<Record<BlindBoardKind, (props: BoardCanvasProps) => ReactNode>> = {
  'ionosphere-hf': (p) => <IonosphereCanvas {...p} />,
  'fresnel-link': (p) => <FresnelCanvas {...p} />,
  'sat-link-gt': (p) => <SatelliteCanvas {...p} />,
  'cellular-cluster': (p) => <CellularCanvas {...p} />,
  'cabfra-sheets': (p) => <CabfraCanvas {...p} />,
};
