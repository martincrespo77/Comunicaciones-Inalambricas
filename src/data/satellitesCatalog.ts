import type { OrbitClassId, SatelliteBandId, SatelliteServiceId, SourceRef } from '../domain/models/catalog';

const U2_NOCIONES: SourceRef = { doc: 'Unidad 2 — 1. Enlaces satelitales nociones iniciales.pdf' };
const TELEPUERTO: SourceRef = { doc: 'Informe_Telepuerto_Batallon602.pdf' };

export interface OrbitClass {
  readonly id: OrbitClassId;
  readonly name: string;
  readonly altitudeRange: string;
  readonly description: string;
  readonly examples: readonly string[];
  readonly pros: readonly string[];
  readonly cons: readonly string[];
  /** Parámetros por defecto del simulador (altitudes sobre la superficie, km). */
  readonly simulation: { readonly perigeeAltitudeKm: number; readonly apogeeAltitudeKm: number };
  /** Rango del slider de altitud (órbitas circulares) [km]. */
  readonly altitudeSliderKm: { readonly min: number; readonly max: number; readonly step: number };
  readonly source: SourceRef;
}

export const ORBIT_CLASSES: readonly OrbitClass[] = [
  {
    id: 'LEO',
    name: 'Órbita baja (LEO)',
    altitudeRange: '400 a 1 400 km',
    description:
      'Órbitas circulares o elípticas de baja altitud. Cada satélite se ve unos 20 minutos, por lo que hace falta conmutar entre satélites (enlaces cruzados) y una constelación numerosa para cubrir el globo.',
    examples: ['Iridium', 'Starlink'],
    pros: ['Latencia muy baja (pocos ms)', 'Menor atenuación de espacio libre', 'Terminales más chicas'],
    cons: ['Muchos satélites para cobertura continua', 'Handover entre satélites', 'Efecto Doppler marcado'],
    simulation: { perigeeAltitudeKm: 780, apogeeAltitudeKm: 780 },
    altitudeSliderKm: { min: 400, max: 1400, step: 10 },
    source: U2_NOCIONES,
  },
  {
    id: 'MEO',
    name: 'Órbita media (MEO)',
    altitudeRange: '10 000 a 20 000 km (GNSS hasta ~23 200 km)',
    description:
      'Órbitas circulares intermedias, típicas de los sistemas de posicionamiento: GPS (24 satélites, 6 planos, 55°), GLONASS (19 100 km, 64,8°) y Galileo (23 222 km).',
    examples: ['GPS', 'GLONASS', 'Galileo'],
    pros: ['Cobertura amplia con decenas de satélites', 'Latencia intermedia'],
    cons: ['Atraviesan los cinturones de Van Allen (radiación)', 'Requieren seguimiento'],
    simulation: { perigeeAltitudeKm: 20_200, apogeeAltitudeKm: 20_200 },
    altitudeSliderKm: { min: 10_000, max: 24_000, step: 100 },
    source: U2_NOCIONES,
  },
  {
    id: 'GEO',
    name: 'Órbita geoestacionaria (GEO)',
    altitudeRange: '≈ 35 786 km (radio 42 164 km)',
    description:
      'Órbita circular ecuatorial sincrónica con la rotación terrestre (cinturón de Clarke): el satélite queda fijo sobre un punto del ecuador. Con tres satélites se cubre casi todo el planeta, salvo los casquetes polares.',
    examples: ['ARSAT-1', 'ARSAT-2', 'Intelsat', 'Inmarsat'],
    pros: ['Antena fija, sin seguimiento', 'Visión las 24 h', 'Gran huella de cobertura'],
    cons: ['Latencia ≈ 240–270 ms por salto', 'Sin cobertura polar (> ~81° de latitud)', '≈ 200 dB de espacio libre'],
    simulation: { perigeeAltitudeKm: 35_786, apogeeAltitudeKm: 35_786 },
    altitudeSliderKm: { min: 30_000, max: 40_000, step: 50 },
    source: U2_NOCIONES,
  },
  {
    id: 'HEO',
    name: 'Órbita elíptica alta (HEO)',
    altitudeRange: 'Perigeo 200–1 000 km · Apogeo ≈ 38 000 km',
    description:
      'Órbita muy excéntrica: el satélite pasa rápido por el perigeo y se mueve lento en el apogeo (2.ª ley de Kepler), permaneciendo horas sobre las latitudes altas que un GEO no cubre.',
    examples: ['Molniya'],
    pros: ['Cobertura de latitudes altas', 'Largo tiempo de visibilidad cerca del apogeo'],
    cons: ['Distancia y Doppler variables', 'Requiere varios satélites y seguimiento'],
    simulation: { perigeeAltitudeKm: 600, apogeeAltitudeKm: 38_000 },
    altitudeSliderKm: { min: 200, max: 1000, step: 10 },
    source: U2_NOCIONES,
  },
];

export interface SatelliteService {
  readonly id: SatelliteServiceId;
  readonly name: string;
  readonly description: string;
  readonly examples: readonly string[];
  readonly typicalBands: readonly SatelliteBandId[];
}

export const SATELLITE_SERVICES: readonly SatelliteService[] = [
  {
    id: 'FSS',
    name: 'Servicio Satelital Fijo',
    description: 'Comunicaciones entre estaciones terrenas fijas (troncales, VSAT, telepuertos).',
    examples: ['ARSAT-1', 'ARSAT-2', 'Telepuerto Batallón 602'],
    typicalBands: ['C', 'Ku', 'Ka'],
  },
  {
    id: 'MSS',
    name: 'Servicio Satelital Móvil',
    description: 'Comunicaciones con terminales móviles (terrestres, marítimos, aeronáuticos).',
    examples: ['Iridium', 'Inmarsat'],
    typicalBands: ['L', 'S'],
  },
  {
    id: 'BSS',
    name: 'Servicio Satelital de Radiodifusión',
    description: 'Difusión directa al hogar (TV satelital DTH/DBS).',
    examples: ['SkyTV'],
    typicalBands: ['Ku', 'Ka'],
  },
  {
    id: 'RNSS',
    name: 'Radionavegación por Satélite',
    description: 'Posicionamiento y tiempo (GNSS).',
    examples: ['GPS', 'GLONASS', 'Galileo'],
    typicalBands: ['L'],
  },
];

export interface SatelliteBand {
  readonly id: SatelliteBandId;
  readonly range: string;
  readonly use: string;
  /** Frecuencia representativa para comparar atenuaciones [GHz]. */
  readonly representativeGHz: number;
  readonly note: string;
}

/** Tabla de bandas del apunte U2 (pág. 5–6). */
export const SATELLITE_BANDS: readonly SatelliteBand[] = [
  { id: 'UHF', range: '0,43 – 1,3 GHz', use: 'Experimental / aficionados', representativeGHz: 0.8, note: 'Antenas simples; poco ancho de banda.' },
  { id: 'L', range: '1,53 – 2,7 GHz', use: 'MSS', representativeGHz: 1.6, note: 'Móviles y GNSS; muy poca atenuación por lluvia.' },
  { id: 'S', range: '2,7 – 3,5 GHz', use: 'MSS', representativeGHz: 3, note: 'Servicios móviles.' },
  { id: 'C', range: 'DL 3,7–4,2 / UL 5,925–6,425 GHz', use: 'FSS', representativeGHz: 6, note: 'Robusta frente a la lluvia; antenas grandes. Faraday notable.' },
  { id: 'X', range: 'DL 7,25–7,745 / UL 7,9–8,395 GHz', use: 'Investigación – uso militar', representativeGHz: 8, note: 'Reservada a usos gubernamentales/militares.' },
  { id: 'Ku', range: 'DL 11,7–12,2 / UL 14–14,5 GHz (América)', use: 'FSS / BSS', representativeGHz: 14, note: 'Banda de ARSAT y del Telepuerto 602; la lluvia ya pesa.' },
  { id: 'Ka', range: '18 – 31 GHz', use: 'BSS / banda ancha', representativeGHz: 30, note: 'Mucho ancho de banda y haces puntuales; muy sensible a la lluvia (ACM).' },
  { id: 'Q/V', range: '≈ 40 / 50 GHz', use: 'FSS experimental', representativeGHz: 45, note: 'Enlaces de alimentación futuros; atenuación atmosférica severa.' },
];

export interface SatelliteEntry {
  readonly id: string;
  readonly name: string;
  readonly orbit: OrbitClassId;
  readonly services: readonly SatelliteServiceId[];
  readonly bands: readonly SatelliteBandId[];
  /** Altitud orbital (o perigeo/apogeo) [km]. */
  readonly altitudeKm: number;
  readonly apogeeAltitudeKm?: number;
  /** Posición orbital GEO, Este positivo / Oeste negativo [°]. */
  readonly orbitalLongitudeDeg?: number;
  readonly facts: readonly string[];
  readonly source: SourceRef;
}

export const SATELLITES: readonly SatelliteEntry[] = [
  {
    id: 'arsat-1',
    name: 'ARSAT-1',
    orbit: 'GEO',
    services: ['FSS'],
    bands: ['Ku'],
    altitudeKm: 35_786,
    orbitalLongitudeDeg: -71.8,
    facts: [
      'Posición orbital 71,8° O según el apunte (≈ 72° O en el informe del Telepuerto).',
      'Enlace principal de la antena Gregoriana del Telepuerto 602, con antena de reserva activa.',
      'Cobertura Cono Sur / Argentina en banda Ku.',
    ],
    source: TELEPUERTO,
  },
  {
    id: 'arsat-2',
    name: 'ARSAT-2',
    orbit: 'GEO',
    services: ['FSS'],
    bands: ['Ku', 'Ka'],
    altitudeKm: 35_786,
    orbitalLongitudeDeg: -81,
    facts: ['Posición orbital 81° O.', 'Bandas Ku / Ka; enlace múltiple / redundante del Telepuerto 602.'],
    source: TELEPUERTO,
  },
  {
    id: 'iridium',
    name: 'Iridium',
    orbit: 'LEO',
    services: ['MSS'],
    bands: ['L', 'Ka'],
    altitudeKm: 780,
    facts: [
      'Ejemplo de LEO y de MSS en el apunte.',
      'Usa enlaces cruzados inter-satelitales para alcanzar corresponsales fuera de la línea de vista.',
    ],
    source: U2_NOCIONES,
  },
  {
    id: 'starlink',
    name: 'Starlink',
    orbit: 'LEO',
    services: ['FSS'],
    bands: ['Ku', 'Ka'],
    altitudeKm: 550,
    facts: ['Megaconstelación LEO de banda ancha: latencia de pocos ms a costa de miles de satélites y antenas con seguimiento electrónico.'],
    source: U2_NOCIONES,
  },
  {
    id: 'gps',
    name: 'GPS',
    orbit: 'MEO',
    services: ['RNSS'],
    bands: ['L'],
    altitudeKm: 20_200,
    facts: ['EE. UU.: 24 satélites en 6 planos orbitales (4 por plano) con 55° de inclinación.'],
    source: U2_NOCIONES,
  },
  {
    id: 'glonass',
    name: 'GLONASS',
    orbit: 'MEO',
    services: ['RNSS'],
    bands: ['L'],
    altitudeKm: 19_100,
    facts: ['Rusia: 21 activos + 3 de reserva en 3 planos (8 por plano), 64,8° de inclinación, 19 100 km.'],
    source: U2_NOCIONES,
  },
  {
    id: 'galileo',
    name: 'Galileo',
    orbit: 'MEO',
    services: ['RNSS'],
    bands: ['L'],
    altitudeKm: 23_222,
    facts: ['Europa: 27 activos + 3 de reserva en 3 planos (9 por plano), 23 222 km.'],
    source: U2_NOCIONES,
  },
  {
    id: 'molniya',
    name: 'Molniya',
    orbit: 'HEO',
    services: ['FSS'],
    bands: ['C'],
    altitudeKm: 600,
    apogeeAltitudeKm: 38_000,
    facts: [
      'Constelación rusa de órbita elíptica: perigeo de cientos de km y apogeo ≈ 38 000 km.',
      'Permanece la mayor parte del período cerca del apogeo, sobre latitudes altas sin cobertura GEO.',
    ],
    source: U2_NOCIONES,
  },
];

export function findSatellite(id: string): SatelliteEntry | undefined {
  return SATELLITES.find((s) => s.id === id);
}

export function findOrbitClass(id: OrbitClassId): OrbitClass {
  const orbit = ORBIT_CLASSES.find((o) => o.id === id);
  if (!orbit) throw new Error(`Clase de órbita desconocida: ${id}`);
  return orbit;
}
