/**
 * Unidad 1 — Cuadro completo del espectro (14 bandas) y antenas por banda.
 *
 * Denominación, f, λ, designación métrica, usos y recuadro de ondas de radio (LF–EHF) salen de
 * `1.1 espesctro electromagnetico.pdf`; los modos de propagación, de `1.Propagacion ondas de radio C.pdf`
 * y `Clases sist. inalambricas.docx.pdf`. El cuadro no tiene columna de antenas: los tipos por banda y su
 * justificación por λ = c/f la agregan con el criterio de los apuntes y del catálogo de antenas.
 */
import type { SpectrumBandId, SpectrumBandSpec } from '../domain/physics/spectrumTable';

export const SPECTRUM_SOURCE_DOC =
  '1.1 espesctro electromagnetico.pdf · 1.Propagacion ondas de radio C.pdf · Clases sist. inalambricas.docx.pdf';

export const SPECTRUM_BANDS: readonly SpectrumBandSpec[] = [
  {
    id: 'ELF',
    acronym: 'ELF',
    englishName: 'Extremely Low Frequency',
    spanishName: 'Extremadamente baja frecuencia',
    isRadioWave: false,
    minHz: 0,
    maxHz: 3e3,
    frequencyLabel: '< 3 kHz',
    wavelengthLabel: '> 100 km',
    metricDesignation: '—',
    propagationMode:
      'Fuera del recuadro de ondas de radio del cuadro. Por debajo de 3 kHz λ supera los 100 km; como onda electromagnética penetra el suelo y el agua de mar, con un ancho de banda ínfimo.',
    typicalUses: 'El cuadro no indica uso (como onda electromagnética: señalización a submarinos y geofísica).',
    antennaTypes: ['Dipolos de tierra: hilos horizontales de decenas de km conectados al suelo', 'Bobinas y lazos de muchas espiras (recepción)'],
    antennaPhysicsNote:
      'Con λ > 100 km ninguna antena puede acercarse a λ/4: son eléctricamente diminutas, de eficiencia bajísima, y necesitan potencias enormes.',
    examTip: 'Es la primera fila del cuadro y no está en el bloque de ondas de radio. Ojo con la errata impresa en λ.',
    erratumNote: 'Fe de erratas: el apunte imprime «< 100 km» en λ; físicamente, si f < 3 kHz entonces λ = c/f > 100 km.',
  },
  {
    id: 'VLF',
    acronym: 'VLF',
    englishName: 'Very Low Frequency',
    spanishName: 'Muy baja frecuencia',
    isRadioWave: false,
    minHz: 3e3,
    maxHz: 30e3,
    frequencyLabel: '3 – 30 kHz',
    wavelengthLabel: '10 – 100 km',
    metricDesignation: 'Ondas miriamétricas',
    propagationMode:
      'Fuera del recuadro de ondas de radio. La cátedra la asocia al SONAR: ultrasonido, una onda mecánica (no electromagnética) que ocupa ese rango y se propaga mejor en sólidos y líquidos. La onda electromagnética VLF, a su vez, penetra el agua de mar y sirve para enlazar submarinos.',
    typicalUses: 'SONAR (cuadro); comunicación con submarinos.',
    antennaTypes: [
      'Transductores piezoeléctricos e hidrófonos (SONAR, acústico)',
      'Mástiles verticales gigantes con carga capacitiva en la cima',
      'Antenas de hilo remolcadas y lazos (recepción en submarinos)',
    ],
    antennaPhysicsNote:
      'A 15 kHz λ = 20 km y λ/4 = 5 km: imposible de construir en altura, por eso se usan mástiles mucho más cortos con carga en la cima. El SONAR no usa antena sino transductores, porque emite sonido.',
    examTip: 'Si preguntan por VLF: «muy baja frecuencia, 3–30 kHz, miriamétricas, SONAR», y aclarar que el SONAR es una onda mecánica.',
  },
  {
    id: 'LF',
    acronym: 'LF',
    englishName: 'Low Frequency',
    spanishName: 'Baja frecuencia',
    isRadioWave: true,
    minHz: 30e3,
    maxHz: 300e3,
    frequencyLabel: '30 – 300 kHz',
    wavelengthLabel: '1 – 10 km',
    metricDesignation: 'Ondas kilométricas',
    propagationMode:
      'Onda de superficie: sigue la curvatura terrestre por difracción, con polarización vertical. El suelo la absorbe, así que el gran alcance exige mucha potencia.',
    typicalUses: 'Ayuda a la navegación (radiofaros y balizas).',
    antennaTypes: [
      'Mástil radiador vertical corto con carga en la cima y plano de tierra de radiales',
      'Antenas de ferrita y de cuadro (recepción y radiogoniometría)',
      'Lazo inductivo a 125 kHz (RFID de baja frecuencia)',
    ],
    antennaPhysicsNote:
      'A 100 kHz λ = 3 km y λ/4 = 750 m: el mástil queda corto y se carga en la cima. Es vertical porque el suelo cortocircuita el campo eléctrico horizontal. A 125 kHz el RFID no usa radiación lejana: acopla dos bobinas en campo cercano.',
    examTip: 'Primera banda del recuadro de ondas de radio: kilométricas, onda de superficie, antena vertical.',
  },
  {
    id: 'MF',
    acronym: 'MF',
    englishName: 'Medium Frequency',
    spanishName: 'Frecuencia media',
    isRadioWave: true,
    minHz: 300e3,
    maxHz: 3e6,
    frequencyLabel: '0,3 – 3 MHz',
    wavelengthLabel: '100 – 1000 m',
    metricDesignation: 'Ondas hectométricas',
    propagationMode:
      'Onda de superficie (la forma habitual de la AM de día), muy eficaz sobre el mar. De noche, sin capa D, aparece además alcance por onda ionosférica.',
    typicalUses: 'Radio marítima, AM comercial.',
    antennaTypes: [
      'Mástil radiador vertical λ/4 (emisoras de AM) con plano de tierra de radiales',
      'Barra de ferrita (receptores de AM)',
      'Antenas de cuadro (radiogoniometría marítima)',
    ],
    antennaPhysicsNote:
      'A 1 MHz λ = 300 m y λ/4 = 75 m: la propia torre metálica es la antena. Polarización vertical para aprovechar la onda de superficie.',
    examTip: 'Ejemplo clásico: radio AM, onda de superficie, torre vertical de cuarto de onda.',
  },
  {
    id: 'HF',
    acronym: 'HF',
    englishName: 'High Frequency',
    spanishName: 'Alta frecuencia',
    isRadioWave: true,
    minHz: 3e6,
    maxHz: 30e6,
    frequencyLabel: '3 – 30 MHz',
    wavelengthLabel: '10 – 100 m',
    metricDesignation: 'Ondas decamétricas',
    propagationMode:
      'Onda ionosférica: se refracta en las capas E y F y vuelve a Tierra por saltos (MUF, FOT, zona de silencio). La capa D absorbe de día. NVIS para corto alcance sobre terreno obstaculizado.',
    typicalUses: 'Comunicaciones barco-avión.',
    antennaTypes: [
      'Dipolo λ/2 horizontal',
      'Antena NVIS: dipolo bajo o látigo abatido sobre vehículo',
      'Yagi-Uda y log-periódica (bandas altas, larga distancia)',
      'Vertical λ/4 y látigos',
      'Lazo inductivo a 13,56 MHz (RFID / NFC)',
    ],
    antennaPhysicsNote:
      'A 7 MHz λ ≈ 42,9 m y el dipolo λ/2 mide ≈ 21,4 m. El ángulo de disparo depende de la altura sobre el suelo: bajo para larga distancia, casi vertical (antena baja) para NVIS. A 13,56 MHz NFC trabaja con lazos en campo cercano.',
    examTip: 'HF = onda ionosférica. Diferenciar ángulo bajo (larga distancia) de NVIS (ángulo alto).',
  },
  {
    id: 'VHF',
    acronym: 'VHF',
    englishName: 'Very High Frequency',
    spanishName: 'Muy alta frecuencia',
    isRadioWave: true,
    minHz: 30e6,
    maxHz: 300e6,
    frequencyLabel: '30 – 300 MHz',
    wavelengthLabel: '1 – 10 m',
    metricDesignation: 'Ondas métricas',
    propagationMode:
      'Onda directa (línea de vista): la ionosfera ya no la devuelve. Algo acompaña la curvatura; el alcance depende de la altura de las antenas.',
    typicalUses: 'TV, FM, policía, taxis.',
    antennaTypes: ['Dipolo λ/2 y dipolo plegado', 'Yagi-Uda', 'Látigo λ/4 (vehículos y handies)', 'Plano de tierra y colineales'],
    antennaPhysicsNote:
      'A 100 MHz λ = 3 m: el dipolo λ/2 mide 1,5 m y el látigo λ/4, 75 cm. Ya es práctico agregar reflector y directores (Yagi) para ganar directividad.',
    examTip: 'Muy alta frecuencia, métricas, onda directa: FM y TV con Yagi, dipolos y látigos λ/4.',
  },
  {
    id: 'UHF',
    acronym: 'UHF',
    englishName: 'Ultra High Frequency',
    spanishName: 'Ultra alta frecuencia',
    isRadioWave: true,
    minHz: 300e6,
    maxHz: 3e9,
    frequencyLabel: '0,3 – 3 GHz',
    wavelengthLabel: '0,1 – 1 m',
    metricDesignation: 'Ondas decimétricas',
    propagationMode: 'Onda directa (línea de vista), con reflexiones, difracción y multitrayecto en entornos urbanos.',
    typicalUses: 'TV, radar, comunicaciones por satélite, comunicaciones móviles.',
    antennaTypes: [
      'Antenas sectoriales de panel (estaciones base celulares)',
      'Parche (patch / microstrip) en móviles y GPS',
      'Yagi-Uda',
      'Helicoidales (satélite, polarización circular)',
      'Látigo λ/4 y parabólicas de grilla',
    ],
    antennaPhysicsNote:
      'A 900 MHz λ ≈ 33,3 cm y λ/2 ≈ 16,7 cm: caben arreglos de dipolos dentro de un panel sectorial y parches integrados en el equipo.',
    examTip: 'Celular y TV digital: sectoriales de 120°/60° en la estación base, antena integrada en el móvil.',
  },
  {
    id: 'SHF',
    acronym: 'SHF',
    englishName: 'Super High Frequency',
    spanishName: 'Super alta frecuencia',
    isRadioWave: true,
    minHz: 3e9,
    maxHz: 30e9,
    frequencyLabel: '3 – 30 GHz',
    wavelengthLabel: '1 – 10 cm',
    metricDesignation: 'Ondas centimétricas',
    propagationMode:
      'Onda directa muy directiva: exige despejar la zona de Fresnel. La lluvia pesa cada vez más al subir la frecuencia (sobre todo arriba de ~10 GHz).',
    typicalUses: 'Enlaces de microondas, radar, WLL, LMDS (y enlaces satelitales en bandas C, X y Ku).',
    antennaTypes: [
      'Parabólica de foco primario (Prime Focus)',
      'Parabólica offset',
      'Parabólica Gregoriana',
      'Parabólicas terrestres estándar (STD) y de alto desempeño (HP)',
      'Reflectores pasivos',
      'Bocinas (alimentadores)',
    ],
    antennaPhysicsNote:
      'A 6 GHz λ = 5 cm: un plato de pocos metros mide decenas de λ y, como G = η·(π·D/λ)², logra ganancias altas con haz angosto. La HP agrega blindaje y radomo para bajar lóbulos laterales.',
    examTip: 'Radioenlaces y satélite = parabólicas. Saber distinguir Prime Focus, offset, Gregoriana, STD y HP.',
  },
  {
    id: 'EHF',
    acronym: 'EHF',
    englishName: 'Extremely High Frequency',
    spanishName: 'Extremadamente alta frecuencia',
    isRadioWave: true,
    minHz: 30e9,
    maxHz: 300e9,
    frequencyLabel: '30 – 300 GHz',
    wavelengthLabel: '1 – 10 mm',
    metricDesignation: 'Ondas milimétricas',
    propagationMode:
      'Onda directa casi como un haz de luz: alcance corto, fuerte atenuación por lluvia y gases (pico del oxígeno cerca de 60 GHz) y mucho ancho de banda.',
    typicalUses: 'Sistemas de aterrizaje, MVDS.',
    antennaTypes: ['Parabólicas de precisión de pequeño diámetro', 'Bocinas', 'Arreglos MIMO masivos y de fase (phased arrays)', 'Lentes dieléctricas'],
    antennaPhysicsNote:
      'A 60 GHz λ = 5 mm: cientos de elementos caben en pocos centímetros (MIMO masivo, haz orientable), y la superficie de un reflector exige tolerancias de fracciones de milímetro.',
    examTip: 'A mayor frecuencia: más directividad, más ancho de banda y menos alcance.',
  },
  {
    id: 'SUBMM',
    acronym: 'Submm',
    englishName: 'Submillimeter region',
    spanishName: 'Región submilimétrica',
    isRadioWave: false,
    minHz: 300e9,
    maxHz: 800e9,
    frequencyLabel: '300 – 800 GHz',
    wavelengthLabel: '0,4 – 1 mm',
    metricDesignation: 'Ondas decimilimétricas',
    propagationMode: 'Fuera del recuadro de ondas de radio. Solo línea de vista a muy corta distancia: la atmósfera la absorbe fuertemente.',
    typicalUses: 'Experimental.',
    antennaTypes: ['Bocinas corrugadas', 'Reflectores de superficie de alta precisión', 'Lentes dieléctricas'],
    antennaPhysicsNote: 'Con λ menor que 1 mm la tolerancia mecánica es extrema y las antenas se comportan casi como óptica.',
    examTip: 'Es la transición entre radio y óptica: «decimilimétricas, experimental».',
  },
  {
    id: 'IR',
    acronym: 'IR',
    englishName: 'Infrared',
    spanishName: 'Infrarrojo',
    isRadioWave: false,
    minHz: 800e9,
    maxHz: 400e12,
    frequencyLabel: '800 GHz – 400 THz',
    wavelengthLabel: '0,8 – 400 μm',
    metricDesignation: '—',
    propagationMode: 'Óptica: línea de vista o guiada por fibra; no atraviesa paredes. El cuerpo humano emite en infrarrojo.',
    typicalUses: 'Comunicaciones ópticas.',
    antennaTypes: ['No usa antenas de RF: LED o láser como emisor', 'Fotodiodos como receptor', 'Lentes; fibra óptica como guía'],
    antennaPhysicsNote: 'Con λ de micrómetros la radiación se colima con lentes y se detecta con semiconductores, no con conductores resonantes.',
    examTip: 'Comunicaciones ópticas: hablar de emisores y fotodetectores, no de dipolos.',
  },
  {
    id: 'VIS',
    acronym: 'V',
    englishName: 'Visible light',
    spanishName: 'Visible',
    isRadioWave: false,
    minHz: 400e12,
    maxHz: 750e12,
    frequencyLabel: '400 – 750 THz',
    wavelengthLabel: '0,4 – 0,8 μm',
    metricDesignation: '—',
    propagationMode: 'Óptica en línea de vista (enlaces de espacio libre) o guiada.',
    typicalUses: 'Comunicaciones ópticas.',
    antennaTypes: ['No usa antenas de RF: láser o LED', 'Fotodetectores', 'Telescopios y lentes (enlaces ópticos de espacio libre)'],
    antennaPhysicsNote: 'La apertura de una lente mide miles de λ o más: el haz es extremadamente angosto.',
    examTip: 'Visible: 0,4–0,8 μm, comunicaciones ópticas.',
  },
  {
    id: 'UV',
    acronym: 'UV',
    englishName: 'Ultraviolet',
    spanishName: 'Ultravioleta',
    isRadioWave: false,
    minHz: 750e12,
    maxHz: 1e16,
    frequencyLabel: '7,5·10¹⁴ – 10¹⁶ Hz',
    wavelengthLabel: '12 – 400 nm',
    metricDesignation: '—',
    propagationMode: 'Óptica de corto alcance: la atmósfera la absorbe. La radiación UV solar es la que ioniza la ionosfera.',
    typicalUses: 'Comunicaciones ópticas.',
    antennaTypes: ['No usa antenas de RF: fuentes UV (LED / láser)', 'Fotodetectores UV y óptica especial'],
    antennaPhysicsNote: 'Se trabaja con óptica y detectores cuánticos; no hay estructuras resonantes a esa escala.',
    examTip: 'Vincularlo con la propagación HF: el UV del Sol forma las capas ionizadas.',
    erratumNote: 'El cuadro imprime λ desde 12 nm; con f = 10¹⁶ Hz, c/f da 30 nm.',
  },
  {
    id: 'X',
    acronym: 'Rayos X',
    englishName: 'X-rays',
    spanishName: 'Rayos X',
    isRadioWave: false,
    minHz: 1e16,
    maxHz: 1e20,
    frequencyLabel: '10¹⁶ – 10²⁰ Hz',
    wavelengthLabel: '0,6 – 12 nm',
    metricDesignation: '—',
    propagationMode: 'Radiación ionizante; no se usa para comunicaciones. Los rayos X de las fulguraciones solares aumentan la absorción de la capa D.',
    typicalUses: 'El cuadro no indica uso (diagnóstico médico e industrial).',
    antennaTypes: ['No usa antenas: tubos de rayos X como fuente', 'Detectores de radiación'],
    antennaPhysicsNote: 'λ es comparable o menor que el tamaño de los átomos: la radiación se genera y detecta por procesos atómicos.',
    examTip: 'Última fila del cuadro. Conectar con los blackouts de HF (disturbios ionosféricos repentinos).',
    erratumNote: 'El cuadro imprime 0,6–12 nm; con c/f, el rango 10¹⁶–10²⁰ Hz corresponde a 30 nm – 3 pm.',
  },
];

export function spectrumBandById(id: SpectrumBandId): SpectrumBandSpec {
  const band = SPECTRUM_BANDS.find((b) => b.id === id);
  if (!band) throw new Error(`Banda desconocida: ${id}`);
  return band;
}

export type SpectrumDrillCategory = 'rango' | 'longitud' | 'designacion' | 'propagacion' | 'antena';

export interface SpectrumDrillQuestion {
  readonly id: string;
  readonly category: SpectrumDrillCategory;
  readonly bandId: SpectrumBandId;
  readonly prompt: string;
  readonly options: readonly string[];
  readonly correctIndex: number;
  readonly explanation: string;
}

export const SPECTRUM_DRILL_QUESTIONS: readonly SpectrumDrillQuestion[] = [
  {
    id: 'drill-vlf-rango',
    category: 'rango',
    bandId: 'VLF',
    prompt: '¿Qué banda del cuadro va de 3 a 30 kHz y se asocia al SONAR?',
    options: ['ELF', 'VLF (muy baja frecuencia)', 'LF (baja frecuencia)', 'MF (frecuencia media)'],
    correctIndex: 1,
    explanation: 'VLF: 3–30 kHz, λ de 10 a 100 km, ondas miriamétricas. El SONAR es una onda mecánica que ocupa ese rango.',
  },
  {
    id: 'drill-lf-designacion',
    category: 'designacion',
    bandId: 'LF',
    prompt: '¿Cuál es la designación métrica de la banda LF (30–300 kHz)?',
    options: ['Ondas kilométricas', 'Ondas hectométricas', 'Ondas miriamétricas', 'Ondas decamétricas'],
    correctIndex: 0,
    explanation: 'LF tiene λ de 1 a 10 km: ondas kilométricas, usadas en ayuda a la navegación.',
  },
  {
    id: 'drill-mf-antena',
    category: 'antena',
    bandId: 'MF',
    prompt: '¿Qué antena transmisora usa típicamente una emisora de AM en MF?',
    options: ['Parabólica offset', 'Arreglo MIMO masivo', 'Mástil radiador vertical de λ/4 con radiales', 'Panel sectorial de 120°'],
    correctIndex: 2,
    explanation: 'A 1 MHz λ/4 = 75 m: la torre es la antena, vertical para la onda de superficie.',
  },
  {
    id: 'drill-hf-propagacion',
    category: 'propagacion',
    bandId: 'HF',
    prompt: '¿Cuál es el modo de propagación característico de HF (3–30 MHz)?',
    options: ['Onda de superficie únicamente', 'Onda directa muy directiva', 'Guiada por fibra', 'Onda ionosférica por saltos'],
    correctIndex: 3,
    explanation: 'HF se refracta en las capas ionizadas y vuelve a Tierra; por debajo de 3 MHz domina la superficie y por encima de 30 MHz la onda directa.',
  },
  {
    id: 'drill-hf-nvis',
    category: 'antena',
    bandId: 'HF',
    prompt: 'Para enlazar a corta distancia en HF sobre terreno montañoso (NVIS), ¿qué antena conviene?',
    options: ['Dipolo horizontal bajo o látigo abatido', 'Mástil vertical con ángulo de disparo rasante', 'Reflector pasivo', 'Parabólica HP'],
    correctIndex: 0,
    explanation: 'NVIS radia casi vertical: antena paralela al suelo y baja, para que la señal baje cerca.',
  },
  {
    id: 'drill-vhf-longitud',
    category: 'longitud',
    bandId: 'VHF',
    prompt: '¿Qué longitudes de onda abarca VHF (muy alta frecuencia)?',
    options: ['10 – 100 m', '1 – 10 m', '0,1 – 1 m', '1 – 10 cm'],
    correctIndex: 1,
    explanation: 'VHF: 30–300 MHz, λ de 1 a 10 m, ondas métricas (TV, FM, policía, taxis).',
  },
  {
    id: 'drill-uhf-antena',
    category: 'antena',
    bandId: 'UHF',
    prompt: '¿Qué antena es típica de una estación base celular en UHF?',
    options: ['Dipolo de tierra de varios km', 'Barra de ferrita', 'Antena sectorial de panel', 'Mástil radiador de λ/4 de 75 m'],
    correctIndex: 2,
    explanation: 'En UHF λ es decimétrica: arreglos de dipolos en paneles sectoriales (120° o 60°).',
  },
  {
    id: 'drill-uhf-designacion',
    category: 'designacion',
    bandId: 'UHF',
    prompt: 'Las ondas decimétricas corresponden a la banda…',
    options: ['VHF', 'SHF', 'EHF', 'UHF'],
    correctIndex: 3,
    explanation: 'UHF: 0,3–3 GHz, λ de 0,1 a 1 m.',
  },
  {
    id: 'drill-shf-antena',
    category: 'antena',
    bandId: 'SHF',
    prompt: 'En un radioenlace de microondas a 6 GHz (SHF), ¿qué antenas se usan?',
    options: ['Parabólicas (STD / HP) y reflectores pasivos', 'Látigos λ/4', 'Lazos inductivos', 'Mástiles con carga en la cima'],
    correctIndex: 0,
    explanation: 'λ = 5 cm: un plato mide decenas de λ y da alta ganancia con haz angosto.',
  },
  {
    id: 'drill-ehf-rango',
    category: 'rango',
    bandId: 'EHF',
    prompt: '¿Cuál es el rango de EHF y su designación métrica?',
    options: ['3 – 30 GHz, centimétricas', '30 – 300 GHz, milimétricas', '300 – 800 GHz, decimilimétricas', '0,3 – 3 GHz, decimétricas'],
    correctIndex: 1,
    explanation: 'EHF: 30–300 GHz, λ de 1 a 10 mm, sistemas de aterrizaje y MVDS.',
  },
];
