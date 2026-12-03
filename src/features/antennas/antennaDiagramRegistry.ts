import type { ComponentType } from 'react';
import type { AntennaDiagramKind } from '../../domain/models/catalog';
import {
  CellularSectorDiagram,
  GregorianDiagram,
  NfcLoopDiagram,
  OffsetDiagram,
  PassiveReflectorDiagram,
  PrimeFocusDiagram,
  SpaceDiversityDiagram,
  TerrestrialDiagram,
} from './AntennaDiagrams';

/** Mapa tipo de diagrama → componente (sin condicionales por tipo en la UI). */
export const ANTENNA_DIAGRAMS: Readonly<Record<AntennaDiagramKind, ComponentType>> = {
  'prime-focus': PrimeFocusDiagram,
  offset: OffsetDiagram,
  gregorian: GregorianDiagram,
  'terrestrial-std-hp': TerrestrialDiagram,
  'passive-reflector': PassiveReflectorDiagram,
  'space-diversity': SpaceDiversityDiagram,
  'cellular-sector': CellularSectorDiagram,
  'nfc-loop': NfcLoopDiagram,
};
