/**
 * Dominio puro de la Unidad 4: atribución de bandas (CABFRA / RR UIT-R) y arbitraje espectral.
 * Las categorías de atribución tienen comportamiento propio: el arbitraje se resuelve por doble
 * despacho sobre la matriz `categoría solicitante × categoría incumbente`, sin cadenas de `if`.
 */
import { assertPositive } from '../physics/errors';

export type AttributionCategory = 'PRIMARIA' | 'SECUNDARIA' | 'NO_ATRIBUIDA';

export interface CabfraServiceEntry {
  readonly serviceName: string;
  readonly category: AttributionCategory;
  /** Calificador del servicio (sentido del enlace, exclusiones, notas al pie). */
  readonly notes?: string;
}

export interface CabfraBandEntry {
  readonly id: string;
  /** Conector de hoja del CABFRA (C1 … C59) que vincula la H1 con la H2. */
  readonly connector: string;
  readonly freqMinMHz: number;
  readonly freqMaxMHz: number;
  readonly bandLabel: string;
  /** H1, columna izquierda: atribución UIT Región 2. */
  readonly uitRegion2Services: readonly CabfraServiceEntry[];
  /** H1, columna derecha: atribución en la República Argentina (MAYÚSCULAS primaria, minúsculas secundaria). */
  readonly argentinaH1Services: readonly CabfraServiceEntry[];
  /** H2 "Detalle de Argentina": servicios (T10), características y normativa nacional. */
  readonly argentinaH2Details: string;
  readonly practicalUsage: string;
  readonly examTip: string;
}

export type ArbitrationVerdict =
  | 'PROHIBIDO'
  | 'SIN_AUTORIZACION_NACIONAL'
  | 'CESE_INMEDIATO'
  | 'RECLAMO_RECHAZADO'
  | 'AUTORIZADO_SIN_PROTECCION'
  | 'COORDINACION_SECUNDARIOS'
  | 'PRIORIDAD_PRIMARIA'
  | 'COORDINACION_COPRIMARIA'
  | 'INCUMBENTE_SIN_ATRIBUCION';

export interface SpectrumArbitrationInput {
  readonly band: CabfraBandEntry;
  readonly incumbentServiceName: string;
  readonly incumbentCategory: AttributionCategory;
  readonly challengerServiceName: string;
  readonly challengerCategory: AttributionCategory;
  readonly challengerClaimsProtection: boolean;
  readonly challengerCausesHarmfulInterference: boolean;
  /** Autorización / condición nacional (T10) del solicitante. Solo `false` explícito la niega. */
  readonly hasNationalT10Authorization?: boolean;
}

export interface SpectrumArbitrationResult {
  readonly verdict: ArbitrationVerdict;
  readonly allowedToOperate: boolean;
  readonly mustMitigateInterference: boolean;
  /** Derecho del solicitante a reclamar protección frente al incumbente. */
  readonly protectionRight: boolean;
  readonly legalRule: string;
  readonly explanation: string;
}

interface CategoryBehavior {
  readonly formatName: (serviceName: string) => string;
}

const CATEGORY_BEHAVIOR: Readonly<Record<AttributionCategory, CategoryBehavior>> = {
  PRIMARIA: { formatName: (name) => name.toLocaleUpperCase('es-AR') },
  SECUNDARIA: { formatName: (name) => name.toLocaleLowerCase('es-AR') },
  NO_ATRIBUIDA: { formatName: () => 'NO ATRIBUIDA' },
};

/**
 * Rótulo con la regla tipográfica del CABFRA: MAYÚSCULAS = atribución primaria,
 * minúsculas = secundaria. Una sub-banda sin atribución se rotula `NO ATRIBUIDA`.
 */
export function formatCabfraLabel(entry: CabfraServiceEntry): string {
  return CATEGORY_BEHAVIOR[entry.category].formatName(entry.serviceName);
}

/**
 * Bandas que contienen la frecuencia, con ambos límites inclusivos (en una frontera entre
 * sub-bandas contiguas se devuelven las dos).
 *
 * @throws PhysicsDomainError si `freqMHz` no es finita o es <= 0.
 */
export function findCabfraBandsByFrequency(bands: readonly CabfraBandEntry[], freqMHz: number): readonly CabfraBandEntry[] {
  assertPositive('freqMHz', freqMHz, 'MHz');
  return bands.filter((b) => freqMHz >= b.freqMinMHz && freqMHz <= b.freqMaxMHz);
}

/** `true` si la columna Argentina de la H1 no atribuye ningún servicio en la sub-banda. */
export function isBandUnattributedInArgentina(band: CabfraBandEntry): boolean {
  return band.argentinaH1Services.every((s) => s.category === 'NO_ATRIBUIDA');
}

type Resolver = (input: SpectrumArbitrationInput) => SpectrumArbitrationResult;

const RULE_UNATTRIBUTED = 'RR UIT Art. 5 / CABFRA: sin atribución en la columna República Argentina no se puede operar el servicio.';
const RULE_SECONDARY_VS_PRIMARY =
  'RR UIT 5.28–5.30: un servicio secundario no debe causar interferencia perjudicial a un servicio primario (actual o futuro) ni puede reclamar protección frente a él.';
const RULE_SECONDARY_VS_SECONDARY =
  'RR UIT 5.31: un servicio secundario solo puede reclamar protección contra interferencias de estaciones secundarias a las que se asignen frecuencias ulteriormente.';
const RULE_PRIMARY_VS_SECONDARY = 'RR UIT Art. 5: el servicio primario tiene prioridad; el secundario debe ceder si le causa interferencia perjudicial.';
const RULE_COPRIMARY = 'RR UIT Art. 5 / CABFRA H2: los servicios coprimarios tienen igualdad de derechos y deben coordinar según la normativa nacional (T10 / ENACOM).';
const RULE_NATIONAL_AUTHORIZATION = 'CABFRA H2 / Dec. 764/2000 (Reglamento de Espectro): la atribución no basta, se requiere autorización o condición de uso nacional.';

const forbidden: Resolver = ({ band, challengerServiceName }) => ({
  verdict: 'PROHIBIDO',
  allowedToOperate: false,
  mustMitigateInterference: false,
  protectionRight: false,
  legalRule: RULE_UNATTRIBUTED,
  explanation: `«${challengerServiceName}» no tiene atribución en Argentina en ${band.bandLabel} (${band.connector}): la operación está prohibida, interfiera o no.`,
});

const missingAuthorization: Resolver = ({ band, challengerServiceName }) => ({
  verdict: 'SIN_AUTORIZACION_NACIONAL',
  allowedToOperate: false,
  mustMitigateInterference: false,
  protectionRight: false,
  legalRule: RULE_NATIONAL_AUTHORIZATION,
  explanation: `«${challengerServiceName}» no cuenta con la autorización o condición T10 exigida en ${band.bandLabel} (${band.connector}): no puede operar hasta obtenerla.`,
});

/** Antepone la exigencia de autorización nacional a una resolución. */
const requiringAuthorization =
  (resolve: Resolver): Resolver =>
  (input) =>
    input.hasNationalT10Authorization === false ? missingAuthorization(input) : resolve(input);

const secondaryVsPrimary: Resolver = (input) => {
  const { challengerServiceName: who, incumbentServiceName: vs } = input;
  // La interferencia perjudicial a un primario prevalece sobre cualquier otra consideración.
  if (input.challengerCausesHarmfulInterference) {
    const claim = input.challengerClaimsProtection ? ' Su reclamo de protección además es improcedente.' : '';
    return {
      verdict: 'CESE_INMEDIATO',
      allowedToOperate: false,
      mustMitigateInterference: true,
      protectionRight: false,
      legalRule: RULE_SECONDARY_VS_PRIMARY,
      explanation: `«${who}» (secundario) interfiere perjudicialmente a «${vs}» (primario): debe cesar o mitigar hasta eliminar la interferencia.${claim}`,
    };
  }
  return requiringAuthorization(() =>
    input.challengerClaimsProtection
      ? {
          verdict: 'RECLAMO_RECHAZADO',
          allowedToOperate: true,
          mustMitigateInterference: false,
          protectionRight: false,
          legalRule: RULE_SECONDARY_VS_PRIMARY,
          explanation: `«${who}» (secundario) no puede reclamar protección frente a «${vs}» (primario): puede seguir operando, pero debe tolerar la interferencia.`,
        }
      : {
          verdict: 'AUTORIZADO_SIN_PROTECCION',
          allowedToOperate: true,
          mustMitigateInterference: false,
          protectionRight: false,
          legalRule: RULE_SECONDARY_VS_PRIMARY,
          explanation: `«${who}» puede operar a título secundario mientras no interfiera a «${vs}», sin derecho a protección frente a él.`,
        },
  )(input);
};

const secondaryVsSecondary: Resolver = (input) => {
  const interferes = input.challengerCausesHarmfulInterference;
  const claim = input.challengerClaimsProtection
    ? ' No puede reclamar contra una asignación secundaria anterior; solo contra las posteriores.'
    : ' Podrá reclamar protección solo contra asignaciones secundarias posteriores.';
  return {
    verdict: 'COORDINACION_SECUNDARIOS',
    allowedToOperate: !interferes,
    mustMitigateInterference: interferes,
    protectionRight: false,
    legalRule: RULE_SECONDARY_VS_SECONDARY,
    explanation:
      `«${input.challengerServiceName}» y «${input.incumbentServiceName}» son secundarios entre sí (ambos subordinados a cualquier primario) y coordinan según la H2.` +
      `${interferes ? ' El nuevo solicitante debe mitigar la interferencia que causa a la asignación anterior.' : ''}${claim}`,
  };
};

const primaryVsSecondary: Resolver = ({ challengerServiceName: who, incumbentServiceName: vs }) => ({
  verdict: 'PRIORIDAD_PRIMARIA',
  allowedToOperate: true,
  mustMitigateInterference: false,
  protectionRight: true,
  legalRule: RULE_PRIMARY_VS_SECONDARY,
  explanation: `«${who}» es primario frente a «${vs}» (secundario): tiene prioridad y protección, aunque el secundario ya estuviera operando.`,
});

const coprimary: Resolver = (input) => {
  const interferes = input.challengerCausesHarmfulInterference;
  return {
    verdict: 'COORDINACION_COPRIMARIA',
    allowedToOperate: !interferes,
    mustMitigateInterference: interferes,
    protectionRight: true,
    legalRule: RULE_COPRIMARY,
    explanation:
      `«${input.challengerServiceName}» y «${input.incumbentServiceName}» son coprimarios: igualdad de derechos y coordinación técnica obligatoria.` +
      (interferes ? ' Mientras cause interferencia perjudicial, el nuevo solicitante debe mitigarla antes de operar.' : ''),
  };
};

const incumbentUnattributed: Resolver = ({ challengerServiceName: who, incumbentServiceName: vs }) => ({
  verdict: 'INCUMBENTE_SIN_ATRIBUCION',
  allowedToOperate: true,
  mustMitigateInterference: false,
  protectionRight: true,
  legalRule: RULE_UNATTRIBUTED,
  explanation: `«${vs}» no tiene atribución en esta sub-banda y no genera derechos: «${who}», que sí está atribuido, puede operar y exigir que cese.`,
});

/** Matriz de doble despacho: `[categoría del solicitante][categoría del incumbente]`. */
const ARBITRATION_MATRIX: Readonly<Record<AttributionCategory, Readonly<Record<AttributionCategory, Resolver>>>> = {
  PRIMARIA: {
    PRIMARIA: requiringAuthorization(coprimary),
    SECUNDARIA: requiringAuthorization(primaryVsSecondary),
    NO_ATRIBUIDA: requiringAuthorization(incumbentUnattributed),
  },
  SECUNDARIA: {
    PRIMARIA: secondaryVsPrimary,
    SECUNDARIA: requiringAuthorization(secondaryVsSecondary),
    NO_ATRIBUIDA: requiringAuthorization(incumbentUnattributed),
  },
  NO_ATRIBUIDA: { PRIMARIA: forbidden, SECUNDARIA: forbidden, NO_ATRIBUIDA: forbidden },
};

/**
 * Arbitra el pedido de un solicitante frente a un incumbente en una sub-banda del CABFRA,
 * según las categorías de atribución del Reglamento de Radiocomunicaciones.
 * Una sub-banda `NO ATRIBUIDA` en Argentina prohíbe la operación cualquiera sea la categoría invocada.
 */
export function evaluateSpectrumArbitration(input: SpectrumArbitrationInput): SpectrumArbitrationResult {
  if (isBandUnattributedInArgentina(input.band)) return forbidden(input);
  return ARBITRATION_MATRIX[input.challengerCategory][input.incumbentCategory](input);
}
