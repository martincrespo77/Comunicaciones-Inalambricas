import { describe, expect, it } from 'vitest';
import { PhysicsDomainError } from '../../physics/errors';
import {
  evaluateSpectrumArbitration,
  findCabfraBandsByFrequency,
  formatCabfraLabel,
  isBandUnattributedInArgentina,
  type CabfraBandEntry,
  type SpectrumArbitrationInput,
} from '../unit4Regulation';

function band(id: string, freqMinMHz: number, freqMaxMHz: number, attributed = true): CabfraBandEntry {
  return {
    id,
    connector: 'CX',
    freqMinMHz,
    freqMaxMHz,
    bandLabel: `${freqMinMHz} - ${freqMaxMHz} MHz`,
    uitRegion2Services: [{ serviceName: 'Fijo', category: 'PRIMARIA' }],
    argentinaH1Services: [attributed ? { serviceName: 'Fijo', category: 'PRIMARIA' } : { serviceName: 'No atribuida', category: 'NO_ATRIBUIDA' }],
    argentinaH2Details: '-',
    practicalUsage: '-',
    examTip: '-',
  };
}

const BANDS = [band('a', 100, 200), band('b', 200, 300), band('c', 150, 160)];

const BASE: SpectrumArbitrationInput = {
  band: band('x', 2400, 2450),
  incumbentServiceName: 'Fijo',
  incumbentCategory: 'PRIMARIA',
  challengerServiceName: 'SBP',
  challengerCategory: 'SECUNDARIA',
  challengerClaimsProtection: false,
  challengerCausesHarmfulInterference: false,
};

const arbitrate = (patch: Partial<SpectrumArbitrationInput>) => evaluateSpectrumArbitration({ ...BASE, ...patch });

describe('formatCabfraLabel', () => {
  it('MAYÚSCULAS para primaria, minúsculas para secundaria y rótulo explícito sin atribución', () => {
    expect(formatCabfraLabel({ serviceName: 'Radionavegación aeronáutica', category: 'PRIMARIA' })).toBe('RADIONAVEGACIÓN AERONÁUTICA');
    expect(formatCabfraLabel({ serviceName: 'AFICIONADOS Por Satélite', category: 'SECUNDARIA' })).toBe('aficionados por satélite');
    expect(formatCabfraLabel({ serviceName: 'cualquiera', category: 'NO_ATRIBUIDA' })).toBe('NO ATRIBUIDA');
  });
});

describe('findCabfraBandsByFrequency', () => {
  const ids = (f: number) => findCabfraBandsByFrequency(BANDS, f).map((b) => b.id);

  it('coincidencia interior, límites inclusivos y sub-bandas solapadas o contiguas', () => {
    expect(ids(250)).toEqual(['b']);
    expect(ids(100)).toEqual(['a']);
    expect(ids(300)).toEqual(['b']);
    expect(ids(200)).toEqual(['a', 'b']);
    expect(ids(155)).toEqual(['a', 'c']);
  });

  it('fuera de rango devuelve vacío', () => {
    expect(ids(99.999)).toEqual([]);
    expect(ids(300.001)).toEqual([]);
  });

  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])('frecuencia inválida %s lanza PhysicsDomainError', (f) => {
    expect(() => findCabfraBandsByFrequency(BANDS, f)).toThrow(PhysicsDomainError);
    expect(() => findCabfraBandsByFrequency(BANDS, f)).toThrow(/freqMHz/);
  });
});

describe('evaluateSpectrumArbitration', () => {
  it('secundario que interfiere a un primario → cese inmediato (aun reclamando protección)', () => {
    for (const challengerClaimsProtection of [false, true]) {
      expect(arbitrate({ challengerCausesHarmfulInterference: true, challengerClaimsProtection })).toMatchObject({
        verdict: 'CESE_INMEDIATO',
        allowedToOperate: false,
        mustMitigateInterference: true,
        protectionRight: false,
      });
    }
  });

  it('secundario que reclama protección ante un primario → reclamo rechazado', () => {
    const r = arbitrate({ challengerClaimsProtection: true });
    expect(r).toMatchObject({ verdict: 'RECLAMO_RECHAZADO', allowedToOperate: true, protectionRight: false });
    expect(r.legalRule).toMatch(/5\.28/);
  });

  it('secundario compatible con el primario → autorizado sin protección', () => {
    expect(arbitrate({})).toMatchObject({ verdict: 'AUTORIZADO_SIN_PROTECCION', allowedToOperate: true, mustMitigateInterference: false, protectionRight: false });
    expect(arbitrate({ hasNationalT10Authorization: true }).verdict).toBe('AUTORIZADO_SIN_PROTECCION');
  });

  it('sin autorización T10 no se opera, y la interferencia a un primario prevalece', () => {
    expect(arbitrate({ hasNationalT10Authorization: false })).toMatchObject({ verdict: 'SIN_AUTORIZACION_NACIONAL', allowedToOperate: false });
    expect(arbitrate({ hasNationalT10Authorization: false, challengerCausesHarmfulInterference: true }).verdict).toBe('CESE_INMEDIATO');
    expect(arbitrate({ hasNationalT10Authorization: false, challengerCategory: 'PRIMARIA' }).verdict).toBe('SIN_AUTORIZACION_NACIONAL');
  });

  it('primario frente a secundario → prioridad absoluta', () => {
    expect(arbitrate({ challengerCategory: 'PRIMARIA', incumbentCategory: 'SECUNDARIA', challengerCausesHarmfulInterference: true })).toMatchObject({
      verdict: 'PRIORIDAD_PRIMARIA',
      allowedToOperate: true,
      mustMitigateInterference: false,
      protectionRight: true,
    });
  });

  it('coprimarios → coordinación con igualdad de derechos; interfiriendo debe mitigar', () => {
    expect(arbitrate({ challengerCategory: 'PRIMARIA' })).toMatchObject({ verdict: 'COORDINACION_COPRIMARIA', allowedToOperate: true, mustMitigateInterference: false, protectionRight: true });
    expect(arbitrate({ challengerCategory: 'PRIMARIA', challengerCausesHarmfulInterference: true })).toMatchObject({
      verdict: 'COORDINACION_COPRIMARIA',
      allowedToOperate: false,
      mustMitigateInterference: true,
    });
  });

  it('secundario frente a secundario → sin protección contra la asignación anterior', () => {
    expect(arbitrate({ incumbentCategory: 'SECUNDARIA', challengerClaimsProtection: true })).toMatchObject({
      verdict: 'COORDINACION_SECUNDARIOS',
      allowedToOperate: true,
      protectionRight: false,
    });
    expect(arbitrate({ incumbentCategory: 'SECUNDARIA', challengerCausesHarmfulInterference: true })).toMatchObject({ allowedToOperate: false, mustMitigateInterference: true });
  });

  it.each(['PRIMARIA', 'SECUNDARIA', 'NO_ATRIBUIDA'] as const)('solicitante no atribuido frente a incumbente %s → prohibido', (incumbentCategory) => {
    expect(arbitrate({ challengerCategory: 'NO_ATRIBUIDA', incumbentCategory })).toMatchObject({ verdict: 'PROHIBIDO', allowedToOperate: false, protectionRight: false });
  });

  it('banda NO ATRIBUIDA en Argentina → prohibido cualquiera sea la categoría invocada', () => {
    const empty = band('na', 64000, 66000, false);
    expect(isBandUnattributedInArgentina(empty)).toBe(true);
    for (const challengerCategory of ['PRIMARIA', 'SECUNDARIA', 'NO_ATRIBUIDA'] as const) {
      expect(arbitrate({ band: empty, challengerCategory }).verdict).toBe('PROHIBIDO');
    }
  });

  it('incumbente sin atribución no genera derechos frente a un solicitante atribuido', () => {
    for (const challengerCategory of ['PRIMARIA', 'SECUNDARIA'] as const) {
      expect(arbitrate({ challengerCategory, incumbentCategory: 'NO_ATRIBUIDA' })).toMatchObject({ verdict: 'INCUMBENTE_SIN_ATRIBUCION', allowedToOperate: true });
    }
  });
});
