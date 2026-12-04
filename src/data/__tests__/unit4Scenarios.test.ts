import { describe, expect, it } from 'vitest';
import { findCabfraBandsByFrequency, formatCabfraLabel } from '../../domain/regulation/unit4Regulation';
import { findCourseAsset } from '../courseAssets';
import {
  ARBITER_CASES,
  ARGENTINA_TIMELINE,
  CABFRA_BANDS,
  CABFRA_CONNECTORS,
  DEC764_AUDIT_CASES,
  DEC764_REGULATIONS,
  ENACOM_QUESTION,
  INTERNATIONAL_ORGS,
  ORG_MATCH_CHALLENGES,
  U4_FIGURES,
  U4_MISSIONS,
  U4_MISSION_IDS,
  findCabfraBand,
  initialUnit4State,
  resetUnit4Section,
  resolveArbiterCase,
  type Unit4LabState,
} from '../unit4Scenarios';

const argLabels = (id: string) => findCabfraBand(id).argentinaH1Services.map(formatCabfraLabel);
const mission = (id: string) => {
  const m = U4_MISSIONS.find((x) => x.id === id);
  if (!m) throw new Error(`misión ${id} inexistente`);
  return m;
};

describe('CABFRA curado', () => {
  it('cubre los conectores clave con IDs únicos y rangos válidos', () => {
    expect(CABFRA_CONNECTORS).toEqual(['C5', 'C18', 'C19', 'C25E', 'C26', 'C28', 'C32', 'C35', 'C38', 'C44', 'C45', 'C46', 'C57']);
    expect(new Set(CABFRA_BANDS.map((b) => b.id)).size).toBe(CABFRA_BANDS.length);
    for (const b of CABFRA_BANDS) {
      expect(b.freqMinMHz).toBeLessThan(b.freqMaxMHz);
      expect(b.argentinaH1Services.length).toBeGreaterThan(0);
      expect(b.argentinaH2Details.length).toBeGreaterThan(0);
    }
  });

  it('la tipografía de la columna Argentina reproduce la H1 del CABFRA 2016', () => {
    expect(argLabels('c32-2400')).toEqual(['FIJO', 'aficionados por satélite']);
    expect(argLabels('c32-2450')).toEqual(['FIJO']);
    expect(argLabels('c25e-700')).toEqual(['MÓVIL TERRESTRE']);
    expect(argLabels('c35-cdown')).toEqual(['FIJO POR SATÉLITE', 'fijo']);
    expect(argLabels('c45-radar')).toEqual(['FIJO POR SATÉLITE', 'radiolocalización']);
    expect(argLabels('c46-kuup')).toEqual(['FIJO POR SATÉLITE']);
    expect(argLabels('c26-905')).toEqual(['FIJO', 'MÓVIL']);
    expect(argLabels('c57-wigig')).toEqual(['FIJO', 'MÓVIL']);
    expect(argLabels('c57-bajo')).toEqual(['NO ATRIBUIDA']);
    expect(argLabels('c57-alto')).toEqual(['NO ATRIBUIDA']);
  });

  it('frecuencias de examen caen en el conector esperado', () => {
    const connectors = (f: number) => findCabfraBandsByFrequency(CABFRA_BANDS, f).map((b) => b.connector);
    expect(connectors(2450)).toEqual(['C32', 'C32']);
    expect(connectors(1575.42)).toEqual(['C28']);
    expect(connectors(14200)).toEqual(['C46']);
    expect(connectors(750)).toEqual(['C25E']);
    expect(connectors(1)).toEqual(['C5']);
  });
});

describe('Casos de arbitraje, auditoría y organismos', () => {
  it('los 6 casos son coherentes con el motor de dominio', () => {
    expect(ARBITER_CASES).toHaveLength(6);
    for (const c of ARBITER_CASES) {
      expect(resolveArbiterCase(c).verdict, c.id).toBe(c.expectedVerdict);
      expect(c.options).toContain(c.expectedVerdict);
    }
  });

  it('el Decreto 764/2000 tiene 4 reglamentos y la auditoría los cubre todos', () => {
    expect(DEC764_REGULATIONS.map((r) => r.annex)).toEqual(['Anexo I', 'Anexo II', 'Anexo III', 'Anexo IV']);
    expect(new Set(DEC764_AUDIT_CASES.map((c) => c.answer)).size).toBe(4);
    expect(ENACOM_QUESTION.options.map((o) => o.id)).toContain(ENACOM_QUESTION.correctOptionId);
    expect(ARGENTINA_TIMELINE.map((m) => m.id)).toEqual(['entel', 'dec1842', 'privatizacion', 'dec264', 'dec764', 'comfer-aftic', 'enacom']);
  });

  it('fechas fundacionales de los organismos según el material de cátedra', () => {
    const founded = Object.fromEntries(INTERNATIONAL_ORGS.map((o) => [o.id, o.founded]));
    expect(founded.uit).toMatch(/1865.*París/);
    expect(founded.iso).toMatch(/1947/);
    expect(founded.iec).toMatch(/1906/);
    expect(founded.ieee).toMatch(/1884.*1963/);
  });

  it('las figuras referenciadas existen', () => {
    for (const id of U4_FIGURES) expect(findCourseAsset(id), id).toBeDefined();
  });
});

describe('Misiones U4', () => {
  const solved: Unit4LabState = {
    focus: 'lookup',
    exploredBandIds: ['c32-2400', 'c57-alto'],
    arbiterAnswers: Object.fromEntries(ARBITER_CASES.map((c) => [c.id, c.expectedVerdict])),
    auditAnswers: { ...Object.fromEntries(DEC764_AUDIT_CASES.map((c) => [c.id, c.answer])), [ENACOM_QUESTION.id]: ENACOM_QUESTION.correctOptionId },
    orgAnswers: Object.fromEntries(ORG_MATCH_CHALLENGES.map((c) => [c.id, c.answer])),
  };

  it('son 4, ninguna cumplida al inicio y todas cumplibles', () => {
    expect(U4_MISSION_IDS).toEqual(['u4-cabfra-lookup', 'u4-spectrum-arbiter', 'u4-dec764-audit', 'u4-orgs-match']);
    for (const m of U4_MISSIONS) {
      expect(m.isAccomplished(m.startState()), m.id).toBe(false);
      expect(m.isAccomplished(solved), m.id).toBe(true);
    }
  });

  it('el lookup exige una atribución secundaria y una NO ATRIBUIDA', () => {
    const m = mission('u4-cabfra-lookup');
    expect(m.isAccomplished({ ...initialUnit4State(), exploredBandIds: ['c32-2400'] })).toBe(false);
    expect(m.isAccomplished({ ...initialUnit4State(), exploredBandIds: ['c57-alto'] })).toBe(false);
  });

  it('arbitraje: 4 aciertos alcanzan, 3 no', () => {
    const answers = (n: number) => Object.fromEntries(ARBITER_CASES.slice(0, n).map((c) => [c.id, c.expectedVerdict]));
    const m = mission('u4-spectrum-arbiter');
    expect(m.isAccomplished({ ...initialUnit4State(), arbiterAnswers: answers(3) })).toBe(false);
    expect(m.isAccomplished({ ...initialUnit4State(), arbiterAnswers: answers(4) })).toBe(true);
  });

  it('auditoría y emparejamiento exigen todo correcto', () => {
    expect(mission('u4-dec764-audit').isAccomplished({ ...solved, auditAnswers: { ...solved.auditAnswers, [ENACOM_QUESTION.id]: 'cnc' } })).toBe(false);
    expect(mission('u4-orgs-match').isAccomplished({ ...solved, orgAnswers: { ...solved.orgAnswers, 'org-geo': 'iso' } })).toBe(false);
  });

  it('reiniciar una sección conserva las demás', () => {
    const s = resetUnit4Section(solved, 'orgs');
    expect(s.orgAnswers).toEqual({});
    expect(s.focus).toBe('orgs');
    expect(s.arbiterAnswers).toEqual(solved.arbiterAnswers);
    expect(s.exploredBandIds).toEqual(solved.exploredBandIds);
  });
});
