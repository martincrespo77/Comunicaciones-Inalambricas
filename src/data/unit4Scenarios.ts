/**
 * Datos curados, escenarios y misiones de la Unidad 4 (regulación, UIT, ENACOM y CABFRA).
 * Las atribuciones transcriben el CABFRA Ed. 2016: `argentinaH1Services` es la columna
 * "República Argentina" de la H1 y puede diferir de la columna "Región 2 – UIT".
 * La resolución de conflictos vive en `domain/regulation`.
 */
import {
  evaluateSpectrumArbitration,
  type ArbitrationVerdict,
  type CabfraBandEntry,
  type CabfraServiceEntry,
  type SpectrumArbitrationInput,
  type SpectrumArbitrationResult,
} from '../domain/regulation/unit4Regulation';
import { LAB_MISSION_POINTS, type Mission } from './missions';

export const CABFRA_SOURCE_DOC = 'Sistemas de comunicaciones Inalambricas/Unidad 4/CABFRA - WU - EDICIÓN 2016_06032017.pdf';
export const ANTECEDENTES_SOURCE_DOC = 'Sistemas de comunicaciones Inalambricas/Unidad 4/Antecedentes organizaciones y normativas para Comunicaciones Inalambrias.pdf';

// ─── CABFRA ─────────────────────────────────────────────────────────────────

const pri = (serviceName: string, notes?: string): CabfraServiceEntry => ({ serviceName, category: 'PRIMARIA', notes });
const sec = (serviceName: string, notes?: string): CabfraServiceEntry => ({ serviceName, category: 'SECUNDARIA', notes });
const UNATTRIBUTED: readonly CabfraServiceEntry[] = [{ serviceName: 'No atribuida', category: 'NO_ATRIBUIDA' }];

const SPACE_TO_EARTH = 'espacio-Tierra';
const EARTH_TO_SPACE = 'Tierra-espacio';
const EXCEPT_AERONAUTICAL = 'salvo móvil aeronáutico';

const UIT_902_928: readonly CabfraServiceEntry[] = [pri('Fijo'), sec('Aficionados'), sec('Móvil', EXCEPT_AERONAUTICAL), sec('Radiolocalización')];
const H2_ISM_900 = 'SEE (secundario, uso privado, 902–928 MHz), SIALBA (secundario), Sistemas de Baja Potencia – SBP (secundario; 67SC12, 86SC14, 15ENACOM16), SLM, SIDUP e inalámbricos de acceso a la red telefónica.';

export const CABFRA_BANDS: readonly CabfraBandEntry[] = [
  {
    id: 'c5-am',
    connector: 'C5',
    freqMinMHz: 0.535,
    freqMaxMHz: 1.605,
    bandLabel: '535 - 1605 kHz',
    uitRegion2Services: [pri('Radiodifusión')],
    argentinaH1Services: [pri('Radiodifusión')],
    argentinaH2Details: 'Servicio de Radiodifusión Sonora por Modulación de Amplitud (AM): 107 canales de 10 kHz. Ley 23.461 y Res. 1028SC98. Los servicios móvil marítimo y de radionavegación aeronáutica están en las sub-bandas contiguas del mismo conector (por debajo de 535 kHz).',
    practicalUsage: 'Emisoras de radio AM.',
    examTip: 'El conector C5 abarca 495–1800 kHz: no confundas la banda AM (535–1605 kHz) con las sub-bandas marítimas y aeronáuticas vecinas.',
  },
  {
    id: 'c18-fm',
    connector: 'C18',
    freqMinMHz: 88,
    freqMaxMHz: 108,
    bandLabel: '88 - 108 MHz',
    uitRegion2Services: [pri('Radiodifusión')],
    argentinaH1Services: [pri('Radiodifusión')],
    argentinaH2Details: 'Radiodifusión sonora FM: canales 201 a 300 (100 canales de 200 kHz), Res. 142SC96 y 251SC02. Sistemas de Baja Potencia – SBP con categoría secundaria (67SC12, 86SC14, 15ENACOM16).',
    practicalUsage: 'Emisoras FM y dispositivos de baja potencia.',
    examTip: 'La H1 solo muestra RADIODIFUSIÓN; que el SBP es secundario recién aparece en la H2. H1 y H2 son complementarias.',
  },
  {
    id: 'c19-metsat',
    connector: 'C19',
    freqMinMHz: 137.825,
    freqMaxMHz: 138,
    bandLabel: '137.825 - 138 MHz',
    uitRegion2Services: [pri('Operaciones espaciales', SPACE_TO_EARTH), pri('Meteorología por satélite', SPACE_TO_EARTH), pri('Investigación espacial', SPACE_TO_EARTH), sec('Fijo'), sec('Móvil', 'salvo móvil aeronáutico (R)'), sec('Móvil por satélite', SPACE_TO_EARTH)],
    argentinaH1Services: [pri('Operaciones espaciales', SPACE_TO_EARTH), pri('Meteorología por satélite', SPACE_TO_EARTH), pri('Investigación espacial', SPACE_TO_EARTH), sec('Fijo'), sec('Móvil', 'salvo móvil aeronáutico (R)'), sec('Móvil por satélite', SPACE_TO_EARTH)],
    argentinaH2Details: 'Servicio Móvil por Satélite (sistemas no geoestacionarios, 1385SC98), Operaciones Espaciales, Meteorología por Satélite e Investigación Espacial según RR UIT Región 2, Art. 5.',
    practicalUsage: 'Descarga de imágenes y telemetría de satélites meteorológicos de órbita baja.',
    examTip: 'En 137.825–138 MHz el móvil por satélite es secundario; en la sub-banda anterior (137.175–137.825) es primario.',
  },
  {
    id: 'c25e-700',
    connector: 'C25E',
    freqMinMHz: 698,
    freqMaxMHz: 806,
    bandLabel: '698 - 806 MHz',
    uitRegion2Services: [pri('Móvil'), pri('Radiodifusión'), sec('Fijo')],
    argentinaH1Services: [pri('Móvil terrestre')],
    argentinaH2Details: 'Servicio de Comunicaciones Móviles Avanzadas – SCMA (18SC/14, 37SC14, 1033ENACOM17, 1034ENACOM17). Nota nacional N25.',
    practicalUsage: '4G LTE, banda 28 (plan APT 700 MHz): el "dividendo digital".',
    examTip: 'La UIT Región 2 admite radiodifusión en 698–806 MHz, pero la columna Argentina solo atribuye MÓVIL TERRESTRE. Siempre leé la columna derecha.',
  },
  {
    id: 'c26-902',
    connector: 'C26',
    freqMinMHz: 902,
    freqMaxMHz: 905,
    bandLabel: '902 - 905 MHz',
    uitRegion2Services: UIT_902_928,
    argentinaH1Services: [pri('Fijo'), sec('Móvil')],
    argentinaH2Details: `Acceso inalámbrico al servicio básico telefónico (WLL). ${H2_ISM_900}`,
    practicalUsage: 'Banda ISM de la Región 2: enlaces de espectro ensanchado, sensores y telemetría.',
    examTip: 'Ser "banda ISM" no da protección: SEE, SIALBA y SBP son secundarios frente al FIJO primario.',
  },
  {
    id: 'c26-905',
    connector: 'C26',
    freqMinMHz: 905,
    freqMaxMHz: 915,
    bandLabel: '905 - 915 MHz',
    uitRegion2Services: UIT_902_928,
    argentinaH1Services: [pri('Fijo'), pri('Móvil')],
    argentinaH2Details: `Telefonía por medios inalámbricos (STMI) y SCMA (1033ENACOM17). ${H2_ISM_900}`,
    practicalUsage: 'Banda ISM de la Región 2 compartida con servicios móviles.',
    examTip: 'Solo en 905–915 MHz el MÓVIL sube a primario en Argentina (en la columna UIT sigue siendo secundario).',
  },
  {
    id: 'c26-915',
    connector: 'C26',
    freqMinMHz: 915,
    freqMaxMHz: 928,
    bandLabel: '915 - 928 MHz',
    uitRegion2Services: UIT_902_928,
    argentinaH1Services: [pri('Fijo'), sec('Móvil')],
    argentinaH2Details: H2_ISM_900,
    practicalUsage: 'LoRa, RFID UHF y radios de espectro ensanchado.',
    examTip: 'Aficionados y radiolocalización figuran como secundarios en la columna UIT, no en la columna Argentina.',
  },
  {
    id: 'c28-gnss',
    connector: 'C28',
    freqMinMHz: 1559,
    freqMaxMHz: 1610,
    bandLabel: '1559 - 1610 MHz',
    uitRegion2Services: [pri('Radionavegación aeronáutica'), pri('Radionavegación por satélite', `${SPACE_TO_EARTH}, espacio-espacio`)],
    argentinaH1Services: [pri('Radionavegación aeronáutica'), pri('Radionavegación por satélite', `${SPACE_TO_EARTH}, espacio-espacio`)],
    argentinaH2Details: 'Servicio de Radionavegación Aeronáutica (SRNA) y de Radionavegación por Satélite (SRNS), RR UIT Región 2, Art. 5.',
    practicalUsage: 'GNSS: GPS L1 (1575,42 MHz), GLONASS y Galileo.',
    examTip: 'Dos servicios coprimarios de seguridad de la vida: no hay lugar para emisiones secundarias.',
  },
  {
    id: 'c32-2400',
    connector: 'C32',
    freqMinMHz: 2400,
    freqMaxMHz: 2450,
    bandLabel: '2400 - 2450 MHz',
    uitRegion2Services: [pri('Fijo'), pri('Móvil'), pri('Radiolocalización'), sec('Aficionados')],
    argentinaH1Services: [pri('Fijo'), sec('Aficionados por satélite', SPACE_TO_EARTH)],
    argentinaH2Details: 'Sistemas Multicanales Digitales (MXD). SEE y SIALBA con categoría secundaria (2400–2483,5 MHz), SIDUP, Aficionados por Satélite (banda de 13 cm) y Sistemas de Baja Potencia – SBP secundarios (67SC12, 86SC14, 15ENACOM16). Nota al pie UIT 5.150 (aplicaciones ICM/ISM).',
    practicalUsage: 'Wi-Fi 2,4 GHz, Bluetooth y ZigBee.',
    examTip: 'Wi-Fi y Bluetooth operan a título secundario: no interfieren al FIJO primario ni reclaman protección frente a él.',
  },
  {
    id: 'c32-2450',
    connector: 'C32',
    freqMinMHz: 2450,
    freqMaxMHz: 2483.5,
    bandLabel: '2450 - 2483.5 MHz',
    uitRegion2Services: [pri('Fijo'), pri('Móvil'), pri('Radiolocalización')],
    argentinaH1Services: [pri('Fijo')],
    argentinaH2Details: 'Sistemas Multicanales Digitales (MXD). SEE y SIALBA con categoría secundaria (2400–2483,5 MHz), SIDUP y Sistemas de Baja Potencia – SBP secundarios (67SC12, 86SC14, 15ENACOM16).',
    practicalUsage: 'Wi-Fi 2,4 GHz y Bluetooth (mitad superior de la banda ISM).',
    examTip: 'La UIT incluye MÓVIL y RADIOLOCALIZACIÓN, pero la columna Argentina solo atribuye FIJO.',
  },
  {
    id: 'c35-cdown',
    connector: 'C35',
    freqMinMHz: 3700,
    freqMaxMHz: 4200,
    bandLabel: '3700 - 4200 MHz',
    uitRegion2Services: [pri('Fijo'), pri('Fijo por satélite', SPACE_TO_EARTH), pri('Móvil', EXCEPT_AERONAUTICAL)],
    argentinaH1Services: [pri('Fijo por satélite', SPACE_TO_EARTH), sec('Fijo')],
    argentinaH2Details: 'Servicio Fijo por Satélite – sistemas de satélites geoestacionarios (3167CNT93).',
    practicalUsage: 'Banda C, enlace descendente satelital.',
    examTip: 'En Argentina el FIJO terrestre queda secundario para proteger las estaciones terrenas receptoras.',
  },
  {
    id: 'c38-cup',
    connector: 'C38',
    freqMinMHz: 5925,
    freqMaxMHz: 6425,
    bandLabel: '5925 - 6425 MHz',
    uitRegion2Services: [pri('Fijo'), pri('Fijo por satélite', EARTH_TO_SPACE), pri('Móvil')],
    argentinaH1Services: [pri('Fijo por satélite', EARTH_TO_SPACE), sec('Fijo')],
    argentinaH2Details: 'Servicio Fijo por Satélite – sistemas de satélites geoestacionarios (3167CNT93).',
    practicalUsage: 'Banda C, enlace ascendente satelital (par de 3700–4200 MHz).',
    examTip: 'Banda C: sube en 6 GHz y baja en 4 GHz. El ascendente usa la frecuencia más alta.',
  },
  {
    id: 'c44-kudown',
    connector: 'C44',
    freqMinMHz: 11700,
    freqMaxMHz: 12200,
    bandLabel: '11.7 - 12.2 GHz',
    uitRegion2Services: [pri('Fijo', 'hasta 12,1 GHz'), pri('Fijo por satélite', SPACE_TO_EARTH), sec('Móvil', `${EXCEPT_AERONAUTICAL}, hasta 12,1 GHz`)],
    argentinaH1Services: [pri('Fijo por satélite', SPACE_TO_EARTH)],
    argentinaH2Details: 'Servicio Fijo por Satélite – sistemas de satélites geoestacionarios (3167CNT93).',
    practicalUsage: 'Banda Ku, descendente de VSAT (p. ej. capacidad ARSAT).',
    examTip: 'Entre 11,7 y 12,2 GHz Argentina atribuye únicamente el FIJO POR SATÉLITE.',
  },
  {
    id: 'c44-dth',
    connector: 'C44',
    freqMinMHz: 12200,
    freqMaxMHz: 12700,
    bandLabel: '12.2 - 12.7 GHz',
    uitRegion2Services: [pri('Fijo'), pri('Móvil', EXCEPT_AERONAUTICAL), pri('Radiodifusión'), pri('Radiodifusión por satélite')],
    argentinaH1Services: [pri('Fijo'), pri('Móvil', EXCEPT_AERONAUTICAL), pri('Radiodifusión por satélite')],
    argentinaH2Details: 'Radiodifusión por Satélite – SRS (satélites geoestacionarios, RR Apéndice 30), transporte de programas de TV (475SC00), radiodifusión por suscripción con vínculo radioeléctrico y transmisión de datos (2531ENACOM16, 6396ENACOM16).',
    practicalUsage: 'TV satelital directa al hogar (DTH).',
    examTip: 'Ejemplo clásico de coprimarios: FIJO, MÓVIL y RADIODIFUSIÓN POR SATÉLITE comparten con igualdad de derechos.',
  },
  {
    id: 'c45-radar',
    connector: 'C45',
    freqMinMHz: 13750,
    freqMaxMHz: 14000,
    bandLabel: '13.75 - 14 GHz',
    uitRegion2Services: [pri('Fijo por satélite', EARTH_TO_SPACE), pri('Radiolocalización'), sec('Exploración de la Tierra por satélite'), sec('Frecuencias patrón y señales horarias por satélite', EARTH_TO_SPACE), sec('Investigación espacial')],
    argentinaH1Services: [pri('Fijo por satélite', EARTH_TO_SPACE), sec('Radiolocalización')],
    argentinaH2Details: 'Servicio Fijo por Satélite – satélites geoestacionarios (389SC99). Servicio de Radiolocalización (237SC00): convivencia radar / satélite.',
    practicalUsage: 'Ampliación del ascendente Ku, compartida con radares.',
    examTip: 'Trampa clásica: en la columna UIT la RADIOLOCALIZACIÓN es primaria; en la columna Argentina es secundaria frente al satélite.',
  },
  {
    id: 'c46-kuup',
    connector: 'C46',
    freqMinMHz: 14000,
    freqMaxMHz: 14500,
    bandLabel: '14 - 14.5 GHz',
    uitRegion2Services: [pri('Fijo por satélite', EARTH_TO_SPACE), pri('Radionavegación', '14–14,3 GHz'), pri('Fijo', '14,4–14,5 GHz'), pri('Móvil', 'salvo móvil aeronáutico, 14,4–14,5 GHz'), sec('Móvil por satélite', EARTH_TO_SPACE)],
    argentinaH1Services: [pri('Fijo por satélite', EARTH_TO_SPACE)],
    argentinaH2Details: 'Servicio Fijo por Satélite – sistemas de satélites geoestacionarios (3167CNT93).',
    practicalUsage: 'Banda Ku, ascendente de estaciones terrenas y VSAT hacia ARSAT.',
    examTip: 'La columna Argentina solo atribuye FIJO POR SATÉLITE: los demás servicios de la columna UIT no están atribuidos en el país.',
  },
  {
    id: 'c57-bajo',
    connector: 'C57',
    freqMinMHz: 55780,
    freqMaxMHz: 57000,
    bandLabel: '55.78 - 57 GHz',
    uitRegion2Services: [pri('Exploración de la Tierra por satélite', 'pasivo'), pri('Fijo'), pri('Entre satélites'), pri('Móvil'), pri('Investigación espacial', 'pasivo')],
    argentinaH1Services: UNATTRIBUTED,
    argentinaH2Details: 'No atribuida (RR UIT Región 2, Art. 5).',
    practicalUsage: 'Sin uso autorizado en Argentina.',
    examTip: 'Que la UIT atribuya servicios no habilita a operarlos: en Argentina figura (NO ATRIBUIDA).',
  },
  {
    id: 'c57-wigig',
    connector: 'C57',
    freqMinMHz: 57000,
    freqMaxMHz: 64000,
    bandLabel: '57 - 64 GHz',
    uitRegion2Services: [pri('Fijo'), pri('Móvil'), pri('Entre satélites'), pri('Exploración de la Tierra por satélite', 'pasivo, hasta 59,3 GHz'), pri('Radiolocalización', 'desde 59 GHz'), pri('Investigación espacial', 'pasivo, hasta 59,3 GHz')],
    argentinaH1Services: [pri('Fijo'), pri('Móvil')],
    argentinaH2Details: 'SIALBA en modalidad compartida (1336ENACOM17).',
    practicalUsage: 'WiGig (IEEE 802.11ad) y enlaces de 60 GHz.',
    examTip: 'La absorción por oxígeno a 60 GHz limita el alcance y favorece el reuso de frecuencias.',
  },
  {
    id: 'c57-alto',
    connector: 'C57',
    freqMinMHz: 64000,
    freqMaxMHz: 66000,
    bandLabel: '64 - 66 GHz',
    uitRegion2Services: [pri('Fijo'), pri('Entre satélites'), pri('Móvil', EXCEPT_AERONAUTICAL), pri('Exploración de la Tierra por satélite', '65–66 GHz'), pri('Investigación espacial', '65–66 GHz')],
    argentinaH1Services: UNATTRIBUTED,
    argentinaH2Details: 'No atribuida (RR UIT Región 2, Art. 5).',
    practicalUsage: 'Sin uso autorizado en Argentina.',
    examTip: 'A 64 GHz termina la banda atribuida: un canal que se extienda más arriba cae en sub-banda NO ATRIBUIDA.',
  },
];

export const CABFRA_CONNECTORS: readonly string[] = [...new Set(CABFRA_BANDS.map((b) => b.connector))];

export function findCabfraBand(id: string): CabfraBandEntry {
  const band = CABFRA_BANDS.find((b) => b.id === id);
  if (!band) throw new Error(`Banda CABFRA desconocida: ${id}`);
  return band;
}

// ─── Casos de arbitraje ─────────────────────────────────────────────────────

export const VERDICT_LABELS: Readonly<Record<ArbitrationVerdict, string>> = {
  PROHIBIDO: 'Operación prohibida (sin atribución)',
  SIN_AUTORIZACION_NACIONAL: 'Falta autorización nacional (T10)',
  CESE_INMEDIATO: 'Cese o mitigación inmediata',
  RECLAMO_RECHAZADO: 'Reclamo de protección rechazado',
  AUTORIZADO_SIN_PROTECCION: 'Autorizado sin derecho a protección',
  COORDINACION_SECUNDARIOS: 'Coordinación entre secundarios',
  PRIORIDAD_PRIMARIA: 'Prioridad del servicio primario',
  COORDINACION_COPRIMARIA: 'Coordinación entre coprimarios',
  INCUMBENTE_SIN_ATRIBUCION: 'El incumbente no tiene atribución',
};

export interface ArbiterCase {
  readonly id: string;
  readonly title: string;
  readonly bandId: string;
  readonly scenario: string;
  readonly question: string;
  readonly arbitration: Omit<SpectrumArbitrationInput, 'band'>;
  readonly options: readonly ArbitrationVerdict[];
  readonly expectedVerdict: ArbitrationVerdict;
  readonly examExplanation: string;
}

export const ARBITER_CASES: readonly ArbiterCase[] = [
  {
    id: 'arb-wifi-fijo',
    title: 'Caso 1 — Baja potencia contra un enlace fijo',
    bandId: 'c32-2400',
    scenario: 'Un equipo Wi-Fi / SBP en 2400–2450 MHz interfiere perjudicialmente un radioenlace del servicio FIJO autorizado.',
    question: '¿Qué resuelve la autoridad sobre el equipo de baja potencia?',
    arbitration: { incumbentServiceName: 'Fijo (radioenlace MXD)', incumbentCategory: 'PRIMARIA', challengerServiceName: 'Sistema de Baja Potencia', challengerCategory: 'SECUNDARIA', challengerClaimsProtection: false, challengerCausesHarmfulInterference: true },
    options: ['AUTORIZADO_SIN_PROTECCION', 'CESE_INMEDIATO', 'COORDINACION_COPRIMARIA'],
    expectedVerdict: 'CESE_INMEDIATO',
    examExplanation: 'El SBP es secundario (H2) y el FIJO es PRIMARIO (H1): no puede causarle interferencia perjudicial. Debe cesar o mitigar hasta eliminarla.',
  },
  {
    id: 'arb-scma-700',
    title: 'Caso 2 — Dos operadores SCMA en 700 MHz',
    bandId: 'c25e-700',
    scenario: 'Un operador despliega 4G en 698–806 MHz y sus estaciones afectan a las de otro operador SCMA ya autorizado en la zona lindera. Ambos tienen la misma atribución.',
    question: '¿Cómo se resuelve?',
    arbitration: { incumbentServiceName: 'Móvil terrestre (SCMA incumbente)', incumbentCategory: 'PRIMARIA', challengerServiceName: 'Móvil terrestre (SCMA entrante)', challengerCategory: 'PRIMARIA', challengerClaimsProtection: false, challengerCausesHarmfulInterference: true },
    options: ['PRIORIDAD_PRIMARIA', 'PROHIBIDO', 'COORDINACION_COPRIMARIA'],
    expectedVerdict: 'COORDINACION_COPRIMARIA',
    examExplanation: 'Misma categoría primaria: igualdad de derechos y coordinación técnica según H2 / ENACOM. El entrante debe mitigar la interferencia que causa.',
  },
  {
    id: 'arb-arsat-ku',
    title: 'Caso 3 — Estación terrena ARSAT en banda Ku',
    bandId: 'c46-kuup',
    scenario: 'Hipótesis de examen: una nueva estación terrena del Fijo por Satélite quiere transmitir en 14–14,5 GHz y un sistema autorizado a título secundario alega que llegó primero.',
    question: '¿Quién tiene la prioridad?',
    arbitration: { incumbentServiceName: 'Sistema secundario preexistente', incumbentCategory: 'SECUNDARIA', challengerServiceName: 'Fijo por satélite (estación ARSAT)', challengerCategory: 'PRIMARIA', challengerClaimsProtection: true, challengerCausesHarmfulInterference: false },
    options: ['PRIORIDAD_PRIMARIA', 'COORDINACION_SECUNDARIOS', 'RECLAMO_RECHAZADO'],
    expectedVerdict: 'PRIORIDAD_PRIMARIA',
    examExplanation: 'La antigüedad no cambia la categoría: el secundario no puede reclamar protección frente a un primario actual ni futuro.',
  },
  {
    id: 'arb-na-64',
    title: 'Caso 4 — Equipo en 64–66 GHz',
    bandId: 'c57-alto',
    scenario: 'Una empresa quiere instalar un enlace punto a punto en 65 GHz argumentando que la columna UIT Región 2 atribuye el servicio FIJO.',
    question: '¿Puede operar?',
    arbitration: { incumbentServiceName: 'Ninguno', incumbentCategory: 'NO_ATRIBUIDA', challengerServiceName: 'Fijo (enlace de 65 GHz)', challengerCategory: 'NO_ATRIBUIDA', challengerClaimsProtection: false, challengerCausesHarmfulInterference: false },
    options: ['AUTORIZADO_SIN_PROTECCION', 'PROHIBIDO', 'PRIORIDAD_PRIMARIA'],
    expectedVerdict: 'PROHIBIDO',
    examExplanation: 'La columna República Argentina dice (NO ATRIBUIDA). Las frecuencias se asignan según el cuadro nacional vigente (Reglamento de Espectro, art. 7).',
  },
  {
    id: 'arb-radar-sfs',
    title: 'Caso 5 — Radar contra satélite en 13,75–14 GHz',
    bandId: 'c45-radar',
    scenario: 'Un radar de radiolocalización interfiere perjudicialmente el enlace ascendente del Fijo por Satélite. Su operador sostiene que en la UIT es primario.',
    question: '¿Qué corresponde en Argentina?',
    arbitration: { incumbentServiceName: 'Fijo por satélite', incumbentCategory: 'PRIMARIA', challengerServiceName: 'Radiolocalización', challengerCategory: 'SECUNDARIA', challengerClaimsProtection: true, challengerCausesHarmfulInterference: true },
    options: ['COORDINACION_COPRIMARIA', 'CESE_INMEDIATO', 'AUTORIZADO_SIN_PROTECCION'],
    expectedVerdict: 'CESE_INMEDIATO',
    examExplanation: 'Manda la columna Argentina: radiolocalización en minúsculas (secundaria). Debe cesar la interferencia y su reclamo de protección es improcedente.',
  },
  {
    id: 'arb-see-900',
    title: 'Caso 6 — Espectro ensanchado reclama protección',
    bandId: 'c26-915',
    scenario: 'Un usuario SEE en 915–928 MHz, que no interfiere a nadie, denuncia interferencias de un enlace del servicio FIJO y exige que se lo apague.',
    question: '¿Prospera el reclamo?',
    arbitration: { incumbentServiceName: 'Fijo', incumbentCategory: 'PRIMARIA', challengerServiceName: 'Sistema de Espectro Ensanchado', challengerCategory: 'SECUNDARIA', challengerClaimsProtection: true, challengerCausesHarmfulInterference: false },
    options: ['RECLAMO_RECHAZADO', 'PRIORIDAD_PRIMARIA', 'COORDINACION_COPRIMARIA'],
    expectedVerdict: 'RECLAMO_RECHAZADO',
    examExplanation: 'El SEE es secundario (H2): puede seguir operando, pero no tiene derecho a protección frente al FIJO primario.',
  },
];

export function resolveArbiterCase(c: ArbiterCase): SpectrumArbitrationResult {
  return evaluateSpectrumArbitration({ band: findCabfraBand(c.bandId), ...c.arbitration });
}

// ─── Marco regulatorio argentino ────────────────────────────────────────────

export interface TimelineMilestone {
  readonly id: string;
  readonly period: string;
  readonly norm: string;
  readonly title: string;
  readonly summary: string;
  readonly keyPoints: readonly string[];
}

export const ARGENTINA_TIMELINE: readonly TimelineMilestone[] = [
  {
    id: 'entel',
    period: '1972',
    norm: 'Ley 19.798 / ENTel',
    title: 'Monopolio estatal y marco fundacional',
    summary: 'ENTel, la Secretaría de Comunicaciones y el Ejército Argentino hicieron crecer las redes del país bajo la Ley de Telecomunicaciones 19.798.',
    keyPoints: ['Prestación estatal monopólica', 'Ley 19.798: marco legal fundacional'],
  },
  {
    id: 'dec1842',
    period: '1987',
    norm: 'Decreto 1842/87',
    title: 'Inicio de la desregulación',
    summary: 'Sienta las primeras bases para la privatización y la apertura a la competencia.',
    keyPoints: ['Apertura de servicios en competencia', 'Antecede a la Ley de Reforma del Estado'],
  },
  {
    id: 'privatizacion',
    period: '1989–1990',
    norm: 'Decretos 731/89 y 62/90',
    title: 'Privatización de ENTel',
    summary: 'El 731/89 fija los lineamientos y modifica la Ley 19.798; el 62/90 aprueba los pliegos. El servicio básico telefónico queda en dos licenciatarias regionales (Norte: Telecom; Sur: Telefónica) con exclusividad temporal.',
    keyPoints: ['Exclusividad temporal del servicio básico telefónico e internacional', 'Metas de penetración y calidad', 'Fecha tope de apertura total: 8 de noviembre de 2000'],
  },
  {
    id: 'dec264',
    period: '1998',
    norm: 'Decreto 264/98',
    title: 'Plan de liberalización',
    summary: 'Desregula la telefonía básica con una transición de competencia limitada a cuatro prestadores hasta la apertura plena.',
    keyPoints: ['Periodo de transición', 'Cronograma de presuscripción de larga distancia', 'Competencia plena desde noviembre de 2000'],
  },
  {
    id: 'dec764',
    period: '2000',
    norm: 'Decreto 764/2000',
    title: 'Desregulación integral: cuatro reglamentos',
    summary: 'Aprueba los Reglamentos de Licencias, de Interconexión, de Servicio Universal y de Administración, Gestión y Control del Espectro.',
    keyPoints: ['Competencia sin distorsiones', 'Protección del usuario', 'Interconexión e interoperabilidad obligatorias'],
  },
  {
    id: 'comfer-aftic',
    period: '2009–2014',
    norm: 'COMFER → AFSCA (Ley 26.522) y AFTIC (Ley 27.078)',
    title: 'Radiodifusión y TIC por separado',
    summary: 'El COMFER regulaba la radiodifusión; la Ley 26.522 lo reemplaza por la AFSCA y la Ley 27.078 (Argentina Digital) crea la AFTIC para las TIC.',
    keyPoints: ['COMFER: autoridad histórica de radiodifusión', 'AFSCA: servicios de comunicación audiovisual', 'AFTIC: tecnologías de la información y las comunicaciones'],
  },
  {
    id: 'enacom',
    period: 'Diciembre 2015',
    norm: 'Decreto 267/2015',
    title: 'Creación de ENACOM',
    summary: 'Fusiona AFSCA y AFTIC en el Ente Nacional de Comunicaciones, ente autárquico y descentralizado que conduce la convergencia como autoridad de aplicación y control de espectro, licencias y medios.',
    keyPoints: ['Autoridad convergente', 'Defensa de la competencia', 'Reducción de la brecha digital'],
  },
];

export type RegulationId = 'licencias' | 'interconexion' | 'servicio-universal' | 'espectro';

export interface Dec764Regulation {
  readonly id: RegulationId;
  readonly annex: string;
  readonly name: string;
  readonly shortName: string;
  readonly purpose: string;
  readonly highlights: readonly string[];
}

export const DEC764_REGULATIONS: readonly Dec764Regulation[] = [
  {
    id: 'licencias',
    annex: 'Anexo I',
    name: 'Reglamento de Licencias para Servicios de Telecomunicaciones',
    shortName: 'Licencias',
    purpose: 'Rige la entrega de licencias y la prestación de servicios de telecomunicaciones (excluye radiodifusión).',
    highlights: ['Art. 5: Licencia Única de Servicios de Telecomunicaciones (fijo o móvil, alámbrico o inalámbrico, en todo el país)', 'Licencias sin límite de tiempo, a demanda y en forma reglada', 'Art. 10: obligaciones del prestador (interconectarse, privacidad, emergencias gratuitas)', 'Libre elección de tecnología y arquitectura de red'],
  },
  {
    id: 'interconexion',
    annex: 'Anexo II',
    name: 'Reglamento Nacional de Interconexión (RNI)',
    shortName: 'Interconexión',
    purpose: 'Establece los principios de los convenios de interconexión entre prestadores en beneficio del usuario.',
    highlights: ['Art. 5: objetivos (orientación a costos, transparencia, igualdad, reciprocidad y no discriminación)', 'Art. 18.2: facilidades esenciales; las negativas pueden someterse a la autoridad', 'Interconexión obligatoria, arquitecturas abiertas e interoperabilidad', 'Coubicación y límites al prestador dominante'],
  },
  {
    id: 'servicio-universal',
    annex: 'Anexo III',
    name: 'Reglamento General del Servicio Universal (SU)',
    shortName: 'Servicio Universal',
    purpose: 'Garantiza el acceso equitativo a los servicios en zonas no rentables y para grupos vulnerables.',
    highlights: ['Acceso con independencia de la ubicación geográfica y la condición socioeconómica', 'Atiende lo que el mercado por sí solo no cubre'],
  },
  {
    id: 'espectro',
    annex: 'Anexo IV',
    name: 'Reglamento sobre Administración, Gestión y Control del Espectro Radioeléctrico',
    shortName: 'Administración del Espectro',
    purpose: 'Administra el espectro, recurso escaso y limitado de dominio público, cuya gestión es indelegable del Estado; las autorizaciones son a título precario.',
    highlights: ['Art. 4.1: planificación, políticas y autorizaciones de uso de frecuencias', 'Art. 4.2: poder de policía, control e identificación de interferencias perjudiciales', 'Art. 7: asignación según el cuadro de atribución vigente de la República Argentina', 'Art. 10: vigencia de la asignación de cinco años, renovable', 'Art. 18: registro y homologación de equipos', 'Art. 28: disposición transitoria por cambio del tipo de servicio'],
  },
];

export interface AuditCase {
  readonly id: string;
  readonly situation: string;
  readonly answer: RegulationId;
  readonly justification: string;
}

export const DEC764_AUDIT_CASES: readonly AuditCase[] = [
  { id: 'aud-licencia', situation: 'Una cooperativa quiere ofrecer telefonía y datos al público en todo el país y pregunta qué habilitación necesita.', answer: 'licencias', justification: 'Licencia Única de Servicios de Telecomunicaciones (art. 5): habilita cualquier servicio, fijo o móvil, alámbrico o inalámbrico.' },
  { id: 'aud-facilidad', situation: 'El prestador histórico niega a un entrante el acceso a un elemento de red indispensable para dar el servicio.', answer: 'interconexion', justification: 'RNI art. 18.2 (facilidades esenciales): la negativa puede someterse a la autoridad, que evalúa su razonabilidad y factibilidad.' },
  { id: 'aud-rural', situation: 'Un paraje de frontera sin rentabilidad comercial no tiene ningún acceso a los servicios básicos.', answer: 'servicio-universal', justification: 'El Servicio Universal asegura acceso equitativo en zonas no rentables y para grupos vulnerables.' },
  { id: 'aud-frecuencia', situation: 'Un prestador pide frecuencias para un radioenlace y quiere saber en qué sub-banda puede asignársele y por cuánto tiempo.', answer: 'espectro', justification: 'Reglamento de Espectro: art. 7 (asignación según el cuadro vigente) y art. 10 (vigencia de cinco años, renovable).' },
  { id: 'aud-emergencias', situation: 'Un licenciatario cobra las llamadas a los servicios de emergencia.', answer: 'licencias', justification: 'Reglamento de Licencias art. 10: entre las obligaciones del prestador está el acceso gratuito a las llamadas de emergencia.' },
  { id: 'aud-homologacion', situation: 'Se detectan equipos transmisores sin registrar ni homologar que generan interferencias perjudiciales.', answer: 'espectro', justification: 'Reglamento de Espectro: art. 18 (registro y homologación) y art. 4.2 (poder de policía y control).' },
];

export const ENACOM_QUESTION = {
  id: 'aud-enacom',
  question: '¿Qué es ENACOM y qué norma lo crea?',
  options: [
    { id: 'cnc', label: 'El nombre que el Decreto 764/2000 dio a la Comisión Nacional de Comunicaciones.' },
    { id: 'dec267', label: 'La autoridad convergente creada por el Decreto 267/2015 al fusionar AFSCA y AFTIC.' },
    { id: 'comfer', label: 'El organismo de radiodifusión creado por la Ley 19.798.' },
  ],
  correctOptionId: 'dec267',
  justification: 'ENACOM (Decreto 267, diciembre de 2015) es un ente autárquico y descentralizado, autoridad de aplicación y control de espectro, licencias y medios.',
} as const;

// ─── Organismos internacionales ─────────────────────────────────────────────

export interface InternationalOrg {
  readonly id: 'uit' | 'iso' | 'iec' | 'ieee';
  readonly acronym: string;
  readonly name: string;
  readonly founded: string;
  readonly seat: string;
  readonly role: string;
  readonly facts: readonly string[];
}

export const INTERNATIONAL_ORGS: readonly InternationalOrg[] = [
  {
    id: 'uit',
    acronym: 'UIT / ITU',
    name: 'Unión Internacional de Telecomunicaciones',
    founded: '1865, París (como Unión Telegráfica Internacional)',
    seat: 'Ginebra, Suiza',
    role: 'Reglamentación, normalización y desarrollo de las telecomunicaciones; gestión internacional del espectro y de la órbita geoestacionaria.',
    facts: ['Nombre actual desde 1932 (Madrid)', 'Organismo especializado de la ONU desde 1947', 'UIT-R: radiocomunicaciones, Reglamento de Radiocomunicaciones, espectro y órbitas GEO', 'UIT-T: normalización de las telecomunicaciones', 'UIT-D: desarrollo', 'Argentina pertenece a la Región 2 (Américas)'],
  },
  {
    id: 'iso',
    acronym: 'ISO',
    name: 'Organización Internacional de Normalización',
    founded: '1947',
    seat: 'Ginebra, Suiza',
    role: 'Federación mundial de entidades nacionales de normalización (una por país).',
    facts: ['Modelo de referencia ISO-OSI de 7 capas (1980)', 'Normas de calidad e ingeniería', 'Normas conjuntas ISO/IEC'],
  },
  {
    id: 'iec',
    acronym: 'IEC / CEI',
    name: 'Comisión Electrotécnica Internacional',
    founded: '1906 (resolución del Congreso Eléctrico de San Luis, 1904)',
    seat: 'Ginebra (en Londres hasta 1948)',
    role: 'Normalización eléctrica, electrónica y tecnologías relacionadas.',
    facts: ['Primer presidente: Lord Kelvin', 'Vocabulario Electrotécnico Internacional (1938)', 'Unidades gauss, hercio y weber; sistema Giorgi, antecedente del SI', 'Comités técnicos y normas conjuntas ISO/IEC (JTC 1)'],
  },
  {
    id: 'ieee',
    acronym: 'IEEE',
    name: 'Instituto de Ingenieros Eléctricos y Electrónicos',
    founded: '1884 (raíces: AIEE); IEEE desde 1963 al fusionarse AIEE e IRE',
    seat: 'Estados Unidos (asociación mundial)',
    role: 'Asociación profesional sin fines de lucro dedicada a la estandarización y el desarrollo técnico.',
    facts: ['Entre sus fundadores: Edison y Graham Bell', '802.3: Ethernet', '802.11: Wi-Fi', '802.15: WPAN (Bluetooth, ZigBee)', '802.16: WiMAX'],
  },
];

export type OrgAnswerId = 'uit-r' | 'uit-t' | 'uit-d' | 'iso' | 'iec' | 'ieee';

export const ORG_ANSWER_OPTIONS: readonly { readonly id: OrgAnswerId; readonly label: string }[] = [
  { id: 'uit-r', label: 'UIT-R' },
  { id: 'uit-t', label: 'UIT-T' },
  { id: 'uit-d', label: 'UIT-D' },
  { id: 'iso', label: 'ISO' },
  { id: 'iec', label: 'IEC / CEI' },
  { id: 'ieee', label: 'IEEE' },
];

export interface OrgMatchChallenge {
  readonly id: string;
  readonly question: string;
  readonly answer: OrgAnswerId;
  readonly justification: string;
}

export const ORG_MATCH_CHALLENGES: readonly OrgMatchChallenge[] = [
  { id: 'org-geo', question: '¿Quién gestiona el espectro radioeléctrico y las órbitas de los satélites geoestacionarios?', answer: 'uit-r', justification: 'El sector de Radiocomunicaciones de la UIT, a través del Reglamento de Radiocomunicaciones.' },
  { id: 'org-norm', question: '¿Qué sector de la UIT normaliza las telecomunicaciones?', answer: 'uit-t', justification: 'UIT-T, Sector de Normalización.' },
  { id: 'org-dev', question: '¿Qué sector asiste a los países en desarrollo en telecomunicaciones?', answer: 'uit-d', justification: 'UIT-D, Sector de Desarrollo.' },
  { id: 'org-osi', question: '¿Quién desarrolló en 1980 el modelo de referencia OSI de 7 capas?', answer: 'iso', justification: 'Es el modelo ISO-OSI de interconexión de sistemas abiertos.' },
  { id: 'org-giorgi', question: '¿Quién impulsó el sistema Giorgi (antecedente del SI) y tuvo a Lord Kelvin como primer presidente?', answer: 'iec', justification: 'La CEI/IEC, fundada en 1906.' },
  { id: 'org-802', question: '¿Quién define los estándares 802.11 y 802.15?', answer: 'ieee', justification: 'El comité IEEE 802: Wi-Fi (802.11) y WPAN (802.15).' },
];

export const U4_FIGURES: readonly string[] = ['u1-enacom-bandas', 'u1-zona-lluvia'];

// ─── Misiones ───────────────────────────────────────────────────────────────

export type Unit4Section = 'lookup' | 'arbiter' | 'audit' | 'orgs';

export interface Unit4LabState {
  /** Sección que reinicia y enfoca el escenario cargado. */
  readonly focus: Unit4Section;
  readonly exploredBandIds: readonly string[];
  /** Primera respuesta dada a cada caso (queda fija hasta reiniciar la sección). */
  readonly arbiterAnswers: Readonly<Record<string, ArbitrationVerdict>>;
  readonly auditAnswers: Readonly<Record<string, string>>;
  readonly orgAnswers: Readonly<Record<string, OrgAnswerId>>;
}

export function initialUnit4State(focus: Unit4Section = 'lookup'): Unit4LabState {
  return { focus, exploredBandIds: [], arbiterAnswers: {}, auditAnswers: {}, orgAnswers: {} };
}

const SECTION_RESET: Readonly<Record<Unit4Section, Partial<Unit4LabState>>> = {
  lookup: { exploredBandIds: [] },
  arbiter: { arbiterAnswers: {} },
  audit: { auditAnswers: {} },
  orgs: { orgAnswers: {} },
};

/** Reinicia solo la sección indicada, conservando el avance en las demás. */
export function resetUnit4Section(state: Unit4LabState, section: Unit4Section): Unit4LabState {
  return { ...state, ...SECTION_RESET[section], focus: section };
}

export function lookupChecklist(state: Unit4LabState): { readonly secondary: boolean; readonly unattributed: boolean } {
  const explored = CABFRA_BANDS.filter((b) => state.exploredBandIds.includes(b.id));
  const has = (category: CabfraServiceEntry['category']) => explored.some((b) => b.argentinaH1Services.some((s) => s.category === category));
  return { secondary: has('SECUNDARIA'), unattributed: has('NO_ATRIBUIDA') };
}

export const MISSION_MIN_ARBITER_CASES = 4;

export function correctArbiterCount(state: Unit4LabState): number {
  return ARBITER_CASES.filter((c) => state.arbiterAnswers[c.id] === c.expectedVerdict).length;
}

export function correctAuditCount(state: Unit4LabState): number {
  const cases = DEC764_AUDIT_CASES.filter((c) => state.auditAnswers[c.id] === c.answer).length;
  return cases + (state.auditAnswers[ENACOM_QUESTION.id] === ENACOM_QUESTION.correctOptionId ? 1 : 0);
}

export function correctOrgCount(state: Unit4LabState): number {
  return ORG_MATCH_CHALLENGES.filter((c) => state.orgAnswers[c.id] === c.answer).length;
}

export const U4_MISSIONS: readonly Mission<Unit4LabState>[] = [
  {
    id: 'u4-cabfra-lookup',
    title: 'Lectura del CABFRA: H1 y H2',
    briefing: 'En el explorador, consultá una banda con un servicio secundario (minúsculas) en la columna Argentina y una sub-banda NO ATRIBUIDA; compará la H1 con el detalle de la H2.',
    hint: 'Probá 2450 MHz y después el conector C57.',
    points: LAB_MISSION_POINTS,
    startState: () => initialUnit4State('lookup'),
    isAccomplished: (s) => {
      const c = lookupChecklist(s);
      return c.secondary && c.unattributed;
    },
  },
  {
    id: 'u4-spectrum-arbiter',
    title: 'Árbitro del espectro',
    briefing: `Resolvé correctamente al menos ${MISSION_MIN_ARBITER_CASES} de los ${ARBITER_CASES.length} casos de arbitraje. Cada caso admite una sola respuesta hasta reiniciar.`,
    hint: 'Primero fijate la categoría en la columna Argentina; después, quién interfiere y quién reclama.',
    points: LAB_MISSION_POINTS,
    startState: () => initialUnit4State('arbiter'),
    isAccomplished: (s) => correctArbiterCount(s) >= MISSION_MIN_ARBITER_CASES,
  },
  {
    id: 'u4-dec764-audit',
    title: 'Auditoría del Decreto 764/2000',
    briefing: 'Asigná cada situación a uno de los 4 Reglamentos e identificá el rol de ENACOM (Decreto 267/2015), todo sin errores.',
    hint: 'Habilitación → Licencias; redes entre prestadores → Interconexión; zonas no rentables → Servicio Universal; frecuencias y equipos → Espectro.',
    points: LAB_MISSION_POINTS,
    startState: () => initialUnit4State('audit'),
    isAccomplished: (s) => correctAuditCount(s) === DEC764_AUDIT_CASES.length + 1,
  },
  {
    id: 'u4-orgs-match',
    title: 'Competencias de UIT, ISO, IEC e IEEE',
    briefing: 'Emparejá todas las competencias históricas y técnicas con el organismo o sector correcto.',
    hint: 'UIT-R: espectro y órbitas; ISO: OSI; IEC: Kelvin y Giorgi; IEEE: familia 802.',
    points: LAB_MISSION_POINTS,
    startState: () => initialUnit4State('orgs'),
    isAccomplished: (s) => correctOrgCount(s) === ORG_MATCH_CHALLENGES.length,
  },
];

export const U4_MISSION_IDS: readonly string[] = U4_MISSIONS.map((m) => m.id);
