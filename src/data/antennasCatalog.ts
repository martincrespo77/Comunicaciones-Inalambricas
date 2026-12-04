import type { AntennaDiagramKind, SourceRef } from '../domain/models/catalog';

export type AntennaCategory = 'satelital' | 'terrestre' | 'celular' | 'campo-cercano';

export interface ApertureEfficiency {
  readonly value: number;
  /** `cátedra`: valor indicado en el material del curso; `típico`: referencia de diseño usual. */
  readonly origin: 'cátedra' | 'típico';
}

export interface AntennaEntry {
  readonly id: string;
  readonly name: string;
  readonly shortName: string;
  readonly category: AntennaCategory;
  readonly diagram: AntennaDiagramKind;
  /** Eficiencia de apertura η (solo reflectores). */
  readonly efficiency?: ApertureEfficiency;
  /** Relación frente/espalda [dB] (antenas terrestres). */
  readonly frontToBackDb?: { readonly std: number; readonly hp: number };
  readonly role: string;
  readonly physics: string;
  readonly pros: readonly string[];
  readonly cons: readonly string[];
  readonly telepuerto602?: string;
  readonly formulaTex: string;
  readonly examTip: string;
  readonly relatedAssetIds: readonly string[];
  readonly source: SourceRef;
}

const TELEPUERTO: SourceRef = { doc: 'Informe_Telepuerto_Batallon602.pdf' };
const U1_RADIOENLACES: SourceRef = { doc: 'Unidad 1 — 2.Propagacion por ondas directa o espacial - Radionelaces C.pdf' };
const U3_CELULAR: SourceRef = { doc: 'Unidad 3 — Sistemas celulares conceptos basicos.pdf' };
const U3_CAMPO: SourceRef = { doc: 'Unidad 3 — Apunte comunicaciones en el campo cercano 2.pdf' };

export const ANTENNAS: readonly AntennaEntry[] = [
  {
    id: 'prime-focus',
    name: 'Parabólica de foco centrado (Prime Focus)',
    shortName: 'Prime Focus',
    category: 'satelital',
    diagram: 'prime-focus',
    efficiency: { value: 0.55, origin: 'cátedra' },
    role: 'Solo recepción (RX) en el Telepuerto 602.',
    physics:
      'El alimentador (feedhorn) está en el foco, sobre el eje de simetría: el propio feed y sus soportes bloquean el centro del haz reflejado (enmascaramiento), con pérdidas por difracción y menor ganancia efectiva.',
    pros: ['Construcción simple y económica', 'Geometría simétrica fácil de apuntar'],
    cons: [
      'Bloqueo central (blockage) → menor η',
      'No admite HPA/LNB en el foco sin aumentar el bloqueo → largos tramos de guía con pérdidas',
      'Inviable para transmisión eficiente',
    ],
    telepuerto602:
      'Se usa únicamente como antena receptora: sin equipamiento activo en el foco, las pérdidas de feeder son aceptables porque no hay potencia de transmisión en juego.',
    formulaTex: 'G = \\eta\\left(\\frac{\\pi D f}{c}\\right)^2,\\quad \\eta \\approx 0{,}55',
    examTip: 'Si te preguntan por qué no transmite: bloqueo central + pérdidas de guía hasta un HPA lejano. Comparala con la offset.',
    relatedAssetIds: ['u2-desapuntamiento', 'u2-temp-ruido-elevacion'],
    source: TELEPUERTO,
  },
  {
    id: 'offset',
    name: 'Parabólica offset (foco descentrado)',
    shortName: 'Offset',
    category: 'satelital',
    diagram: 'offset',
    efficiency: { value: 0.85, origin: 'cátedra' },
    role: 'TX/RX: configuración predominante del Telepuerto 602.',
    physics:
      'El reflector es una porción descentrada del paraboloide: el foco queda fuera del camino del haz reflejado, sin bloqueo central. El HPA y el LNB se montan directamente sobre el feed.',
    pros: [
      'Sin enmascaramiento → mayor eficiencia de apertura',
      'HPA/LNB sobre el feed → pérdidas de guía mínimas',
      'Inclinación natural del plato: ayuda a mitigar la rotación de polarización por efecto Faraday',
    ],
    cons: ['Geometría asimétrica: el apuntamiento en elevación no coincide con la inclinación aparente del plato'],
    telepuerto602:
      'Antena TX/RX principal del telepuerto, con unidades de reserva activa. El ajuste del ángulo de polarización del feed compensa el efecto Faraday.',
    formulaTex: 'G = \\eta\\left(\\frac{\\pi D f}{c}\\right)^2,\\quad \\eta \\approx 0{,}85',
    examTip: 'Con el mismo D y f, la offset gana 10·log(0,85/0,55) ≈ 1,9 dB sobre la de foco centrado.',
    relatedAssetIds: ['u2-enlace-up-down', 'u2-desapuntamiento'],
    source: TELEPUERTO,
  },
  {
    id: 'gregorian',
    name: 'Parabólica Gregoriana (doble reflector)',
    shortName: 'Gregoriana',
    category: 'satelital',
    diagram: 'gregorian',
    efficiency: { value: 0.75, origin: 'típico' },
    role: 'Enlace principal hacia ARSAT-1 en banda Ku, con antena de reserva activa.',
    physics:
      'Un subreflector elíptico ubicado más allá del foco del reflector principal redirige la energía del feed: iluminación muy controlada, bajo derrame (spillover) y baja temperatura de ruido.',
    pros: ['Gran apertura con excelente control del lóbulo principal', 'Lóbulos secundarios bajos', 'Feed y electrónica accesibles detrás del reflector'],
    cons: ['Mecánica más compleja y costosa', 'El subreflector también produce algo de bloqueo'],
    telepuerto602:
      'Irradia la señal FDMA combinada y recibe el downlink de ARSAT-1. Una segunda Gregoriana de mantenimiento/reserva está en condición operativa activa.',
    formulaTex: '\\theta_{-3\\,dB} = 75\\,\\frac{\\lambda}{D}',
    examTip: 'Diferenciala de la Cassegrain: en la Gregoriana el subreflector es elíptico y está más allá del foco (en la Cassegrain es hiperbólico y antes del foco).',
    relatedAssetIds: ['u2-enlace-up-down', 'u2-backoff-intermod'],
    source: TELEPUERTO,
  },
  {
    id: 'terrestrial-std-hp',
    name: 'Parabólicas terrestres STD vs HP',
    shortName: 'Terrestre STD/HP',
    category: 'terrestre',
    diagram: 'terrestrial-std-hp',
    efficiency: { value: 0.55, origin: 'típico' },
    frontToBackDb: { std: 36, hp: 62 },
    role: 'Radioenlaces de microondas punto a punto.',
    physics:
      'La versión HP (alta performance) agrega un radomo/escudo cilíndrico absorbente que reduce la radiación trasera y lateral: la relación frente-espalda pasa de 36 dB (STD) a 62 dB (HP).',
    pros: ['HP: menor interferencia en nodos con muchos enlaces y reuso de frecuencias', 'STD: más liviana y barata'],
    cons: ['HP: más peso y carga de viento en la torre'],
    formulaTex: '\\text{F/B}_{\\text{STD}} = 36\\ \\text{dB} \\qquad \\text{F/B}_{\\text{HP}} = 62\\ \\text{dB}',
    examTip: 'Te preguntan cuándo usar HP: en nodos congestionados o cuando hay que reusar la misma frecuencia en direcciones opuestas.',
    relatedAssetIds: ['u1-zonas-fresnel', 'u1-enacom-bandas'],
    source: U1_RADIOENLACES,
  },
  {
    id: 'passive-reflector',
    name: 'Reflector pasivo (espejo plano / back-to-back)',
    shortName: 'Reflector pasivo',
    category: 'terrestre',
    diagram: 'passive-reflector',
    role: 'Sortear obstáculos sin un repetidor activo (sin energía en el sitio).',
    physics:
      'Una superficie plana refleja la microonda como un espejo refleja la luz. Su ganancia crece con el área efectiva a·cos ψ y con f⁴. La variante back-to-back usa dos parabólicas unidas por guía.',
    pros: ['Sin alimentación ni mantenimiento electrónico', 'Útil en cerros de difícil acceso'],
    cons: ['Doble atenuación de espacio libre (dos vanos)', 'Grandes superficies a frecuencias bajas'],
    formulaTex: 'G_{rp} = 42{,}8 + 40\\log f_{GHz} + 20\\log\\left(a\\cos\\psi\\right)',
    examTip: 'El balance con reflector pasivo suma dos atenuaciones de espacio libre y resta la ganancia del reflector.',
    relatedAssetIds: ['u1-geometria-fresnel'],
    source: U1_RADIOENLACES,
  },
  {
    id: 'space-diversity',
    name: 'Arreglo de diversidad espacial vertical (Vigants)',
    shortName: 'Diversidad vertical',
    category: 'terrestre',
    diagram: 'space-diversity',
    role: 'Combatir el desvanecimiento por multitrayecto (rayo directo + reflejado).',
    physics:
      'Dos antenas receptoras separadas verticalmente Δh reciben la interferencia directo–reflejado con fases distintas: es improbable que ambas sufran un desvanecimiento profundo a la vez.',
    pros: ['Mejora fuerte de la disponibilidad sobre agua o terreno reflectivo'],
    cons: ['Segunda antena y receptor; más carga en la torre'],
    formulaTex: '\\Delta h = \\frac{\\lambda\\, d}{4\\, h_1}',
    examTip: 'Parciales 2017/2022/2025: d = 50 km, f = 7,5 GHz, h₁ = 68 m → Δh ≈ 7,35 m.',
    relatedAssetIds: ['u1-zonas-fresnel', 'u1-ge-perfil'],
    source: U1_RADIOENLACES,
  },
  {
    id: 'cellular-sector',
    name: 'Celular omnidireccional vs sectorial 120° / 60°',
    shortName: 'Celular sectorial',
    category: 'celular',
    diagram: 'cellular-sector',
    role: 'Radiobases de telefonía celular.',
    physics:
      'La antena omnidireccional recibe interferencia de las 6 celdas co-canal del primer anillo; sectorizar con lóbulos de 120° o 60° deja solo 2 o 1 interferentes, mejorando C/I.',
    pros: ['Mejor C/I → se puede reducir N y aumentar capacidad', 'Menor interferencia co-canal'],
    cons: ['Los canales de la celda se reparten entre sectores', 'Más handovers (incluso dentro de la celda) y mayor costo'],
    formulaTex: '\\frac{C}{I}\\Big|_{omni} = \\frac{Q^{4}}{6},\\qquad Q = \\sqrt{3N}',
    examTip: 'N = 7: C/I omni ≈ 18,66 dB; con 120° el apunte llega a ≈ 24,5 dB considerando un interferente a D y otro a D + 0,7R.',
    relatedAssetIds: ['u3-sectorizacion', 'u3-cluster-celdas'],
    source: U3_CELULAR,
  },
  {
    id: 'nfc-loop',
    name: 'Lazo inductivo de campo cercano (RFID / NFC 13,56 MHz)',
    shortName: 'Lazo NFC',
    category: 'campo-cercano',
    diagram: 'nfc-loop',
    role: 'Identificación y pagos a centímetros de distancia.',
    physics:
      'Lector y tag son bobinas acopladas magnéticamente (como un transformador con núcleo de aire) dentro de la región de campo cercano r < λ/2π ≈ 3,5 m. El tag pasivo se energiza con el campo del lector y responde modulando la carga.',
    pros: ['Tag pasivo sin batería', 'Alcance de ~10 cm: seguridad física por proximidad', 'Banda ISM 13,56 MHz sin licencia'],
    cons: ['Alcance muy corto', 'Baja tasa de datos'],
    formulaTex: 'r_{\\text{campo cercano}} < \\frac{\\lambda}{2\\pi} = \\frac{c}{2\\pi f}',
    examTip: 'Explicá por qué es "campo cercano": a 13,56 MHz λ ≈ 22 m, y la comunicación ocurre a centímetros, muy dentro de λ/2π.',
    relatedAssetIds: ['u3-rfid-pasivo', 'u3-mapa-corto-alcance'],
    source: U3_CAMPO,
  },
];

export const PARABOLIC_ANTENNAS: readonly AntennaEntry[] = ANTENNAS.filter((a) => a.efficiency !== undefined);

export function findAntenna(id: string): AntennaEntry | undefined {
  return ANTENNAS.find((a) => a.id === id);
}

export interface TelepuertoFact {
  readonly label: string;
  readonly value: string;
}

/** Ficha del caso real: Telepuerto del Batallón de Comunicaciones 602 (Campo de Mayo). */
export const TELEPUERTO_602 = {
  name: 'Telepuerto — Batallón de Comunicaciones 602',
  location: 'Campo de Mayo, Provincia de Buenos Aires',
  mission:
    'Nodo central de comunicaciones satelitales de la Fuerza: conectividad segura y redundante para guarniciones y unidades desplegadas, garantizando el C3 (comando, control y comunicaciones).',
  facts: [
    { label: 'Satélites', value: 'ARSAT-1 (≈ 72° O, Ku) y ARSAT-2 (81° O, Ku/Ka) — GEO ≈ 35 786 km' },
    { label: 'Antenas', value: 'Offset TX/RX · Foco centrado solo RX · Gregoriana hacia ARSAT-1 con reserva activa' },
    { label: 'Acceso', value: 'TDMA (hub iDirect, DVB-S2, ACM automático) y FDMA (portadoras fijas, ajuste manual)' },
    { label: 'Cadena TDMA', value: 'IP/MPLS → Hub iDirect → Módem banda L (950–1450 MHz) → BUC → HPA → Antena → Satélite → VSAT → LNB → Módem remoto' },
    { label: 'Retardo', value: '≈ 240–270 ms por salto GEO' },
    { label: 'Objetivo de BER', value: '< 10⁻⁷ para datos' },
  ] satisfies readonly TelepuertoFact[],
  acmTable: [
    { condition: 'Enlace óptimo', modulation: '16APSK / 8PSK', fec: '7/8 — 5/6', efficiency: 'Alta', robustness: 'Baja' },
    { condition: 'Degradación moderada', modulation: 'QPSK', fec: '3/4 — 2/3', efficiency: 'Media', robustness: 'Media' },
    { condition: 'Enlace degradado (lluvia / desapuntamiento)', modulation: 'QPSK / BPSK', fec: '1/2', efficiency: 'Baja', robustness: 'Muy alta' },
  ],
  source: TELEPUERTO,
} as const;

