/**
 * Tipos de dominio compartidos por los catálogos curados y la UI.
 * Sin lógica de infraestructura ni dependencias de React.
 */

export type OrbitClassId = 'LEO' | 'MEO' | 'GEO' | 'HEO';

export type SatelliteServiceId = 'FSS' | 'MSS' | 'BSS' | 'RNSS';

export type SatelliteBandId = 'UHF' | 'L' | 'S' | 'C' | 'X' | 'Ku' | 'Ka' | 'Q/V';

export type AntennaDiagramKind =
  | 'prime-focus'
  | 'offset'
  | 'gregorian'
  | 'terrestrial-std-hp'
  | 'passive-reflector'
  | 'space-diversity'
  | 'cellular-sector'
  | 'nfc-loop';

export type ChallengeTopic =
  | 'orbitas'
  | 'satelites'
  | 'bandas'
  | 'antenas'
  | 'telepuerto-602'
  | 'radioenlaces'
  | 'celular'
  | 'campo-cercano';

/** Referencia a un documento del curso (siempre un PDF/TP real de la cátedra). */
export interface SourceRef {
  readonly doc: string;
  readonly page?: number;
}
