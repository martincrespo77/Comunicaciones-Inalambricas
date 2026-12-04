/**
 * Paquete 6 — Banco Real 2017–2025 del examen oral final, bolillas, pizarrones mudos y misiones.
 *
 * Las preguntas salen de los parciales 2017 / 2022 / 2025, la guía 2021, los parcialitos por clase,
 * los apuntes U1–U4 (incluido el cuadro del espectro), el informe del Telepuerto 602 y el CABFRA 2016. Los valores numéricos respetan
 * las decisiones físicas y regulatorias documentadas en `CLAUDE.md` (p. ej. G/T = 8,87 dB/K con el
 * procedimiento de cátedra, CDMA M = 260 / m = 1326, columna argentina de la H1).
 */
import {
  PASS_THRESHOLD_PERCENT,
  PROMOTION_THRESHOLD_PERCENT,
  type BlindBoardDiagram,
  type Bolilla,
  type ExamUnit,
  type OralQuestion,
  type OralQuestionType,
} from '../domain/exam/oralExam';
import { LAB_MISSION_POINTS, type Mission } from './missions';

export const ORAL_EXAM_SOURCE_DOC =
  'Parciales 2017/2022/2025, Guía 2021, Apuntes de clase U1–U4, Telepuerto 602 y CABFRA 2016 (parciales Inalambricas/parciales/preguntas-y-respuestas.md y Sistemas de comunicaciones Inalambricas/Unidad 1–4)';

// ─── Bolillas ───────────────────────────────────────────────────────────────

export const EXAM_BOLILLAS: readonly Bolilla[] = [
  {
    id: 1,
    unit: 1,
    title: 'Ionosfera, HF y Modos de Propagación',
    subtitle: 'Unidad 1 — Propagación',
    topics: ['Bandas VLF–EHF y mecanismos', 'Antenas por banda', 'Capas D, E, F1 y F2', 'MUF, FOT y LUF', 'Salto y zona de silencio', 'Onda de superficie y onda directa'],
  },
  {
    id: 2,
    unit: 1,
    title: 'Radioenlaces LOS, Fresnel, Factor K y Diversidad',
    subtitle: 'Unidad 1 — Radioenlaces',
    topics: ['Balance de potencia y A₀', 'Zonas de Fresnel y despejamiento', 'Factor K y gradiente de refractividad', 'Reflexión y multitrayecto', 'Diversidad de Vigants'],
  },
  {
    id: 3,
    unit: 2,
    title: 'Órbitas, Look Angles, Antenas y G/T Satelital',
    subtitle: 'Unidad 2 — Satélites',
    topics: ['LEO, MEO, GEO y HEO', 'Kepler y radio GEO', 'Ángulos de apuntamiento', 'Antenas parabólicas', 'PIRE, G/T y C/N₀'],
  },
  {
    id: 4,
    unit: 2,
    title: 'Lluvia, Telepuerto 602, FDMA/TDMA ACM y Back-off',
    subtitle: 'Unidad 2 — Enlace y acceso',
    topics: ['Lluvia oblicua CCIR', 'Ancho de banda digital', 'Métodos de acceso', 'Back-off e intermodulación', 'ACM iDirect del Telepuerto 602'],
  },
  {
    id: 5,
    unit: 3,
    title: 'Reuso Celular, Sectorización C/I, CDMA y Handover',
    subtitle: 'Unidad 3 — Celular',
    topics: ['Clúster N y Q = D/R', 'C/I con 6 interferentes', 'Sectorización 120° y 60°', 'Capacidad CDMA', 'Handover hard y soft'],
  },
  {
    id: 6,
    unit: 3,
    title: 'Arquitectura GSM y Campo Cercano (NFC/RFID/WPAN)',
    subtitle: 'Unidad 3 — Redes y corto alcance',
    topics: ['BSS y NSS de GSM', 'HLR, VLR, EIR y AUC', 'Generaciones 1G–5G', 'Campo cercano r₀ = λ/2π', 'NFC, RFID, ZigBee y Bluetooth'],
  },
  {
    id: 7,
    unit: 4,
    title: 'Organismos Internacionales y Marco Regulatorio Argentino',
    subtitle: 'Unidad 4 — Regulación',
    topics: ['UIT, ISO, IEC e IEEE', 'Historia regulatoria argentina', 'Decreto 764/2000 y sus 4 reglamentos', 'ENACOM (Dec. 267/2015)'],
  },
  {
    id: 8,
    unit: 4,
    title: 'CABFRA H1/H2 y Arbitraje Primario vs Secundario',
    subtitle: 'Unidad 4 — Espectro',
    topics: ['Lectura de la Hoja 1 y la Hoja 2', 'Columna República Argentina', 'Servicios primarios y secundarios', 'Bandas C25E, C26, C32, C35, C44, C45, C46 y C57'],
  },
];

// ─── Preguntas ──────────────────────────────────────────────────────────────

interface KeyPoint {
  readonly point: string;
  readonly terms: readonly string[];
}

const kp = (point: string, ...terms: string[]): KeyPoint => ({ point, terms });

interface QuestionSpec {
  readonly id: string;
  readonly unit: ExamUnit;
  readonly bolillaId: number;
  readonly sourceTag: string;
  readonly type: OralQuestionType;
  readonly prompt: string;
  readonly points: readonly KeyPoint[];
  readonly modelAnswer: string;
  readonly formulaLatex?: string;
  readonly relatedAssetId?: string;
}

/** Construye la pregunta garantizando por construcción un grupo de palabras clave por punto clave. */
function question({ points, ...rest }: QuestionSpec): OralQuestion {
  return { ...rest, keyPoints: points.map((p) => p.point), keywordGroups: points.map((p) => p.terms) };
}

const B1: readonly OralQuestion[] = [
  question({
    id: 'b1-hf-mecanismo',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Guía 2021',
    type: 'teoria',
    prompt: '¿Cuál es el mecanismo típico de propagación en la banda de HF y qué pasa por debajo y por encima de ella?',
    points: [
      kp('Refracción/reflexión en la ionosfera (onda ionosférica)', 'ionosfer', 'onda espacial', 'rebota'),
      kp('HF abarca 3–30 MHz', '3 a 30', '3 30 mhz', '3 y 30'),
      kp('Por debajo de 3 MHz domina la onda de superficie', 'onda de superficie', 'superficie', 'onda terrestre'),
      kp('Por encima de 30 MHz la ionosfera se atraviesa: onda directa (LOS)', 'atraviesa', 'perfora', 'onda directa', 'vision directa', 'line of sight'),
    ],
    modelAnswer:
      'En HF (3–30 MHz) la onda se refracta en las capas ionizadas (E, F1, F2) y vuelve a Tierra: es la onda ionosférica, que permite alcances de miles de km por saltos. Por debajo de 3 MHz (LF/MF) domina la onda de superficie, que sigue la curvatura terrestre; por encima de 30 MHz la ionosfera ya no alcanza a devolver la onda, la atraviesa y se trabaja con onda directa (radioenlaces y satélites).',
  }),
  question({
    id: 'b1-capas',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Guía 2021',
    type: 'teoria',
    prompt: 'Describí las capas de la ionosfera con sus alturas y su efecto sobre HF.',
    points: [
      kp('Capa D (50–90 km): absorbe, sobre todo de día', '50 a 90', '50 90', 'absorbe', 'absorcion'),
      kp('Capa E (90–140 km): refleja', '90 a 140', '90 140'),
      kp('Capa F1 (140–210 km): solo de día, de noche se fusiona con F2', '140 a 210', '140 210', 'solo de dia', 'fusiona'),
      kp('Capa F2 (210–500 km): la de mayor densidad, saltos largos y de noche', 'mayor densidad', '210 a 500', '210 500', 'larga distancia'),
    ],
    modelAnswer:
      'La capa D está a 50–90 km: no refleja sino que absorbe, sobre todo de día y en el extremo bajo de HF, y de noche casi desaparece. La E (90–140 km) refleja con moderada eficiencia. La F1 (140–210 km) existe solo de día y de noche se fusiona con la F2. La F2 (210–500 km) tiene la mayor densidad electrónica y es la responsable de los saltos largos, en especial de noche.',
  }),
  question({
    id: 'b1-muf',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Guía 2021',
    type: 'calculo',
    prompt: '¿Cómo se calcula la MUF y de qué depende? ¿Depende de la potencia transmitida?',
    points: [
      kp('Parte de la frecuencia crítica f_c (incidencia vertical, ionosonda)', 'frecuencia critica', 'ionosonda', 'fc'),
      kp('MUF = f_c / cos θᵢ (ley de la secante)', 'cos', 'coseno', 'secante'),
      kp('Depende de la hora del día y de la estación (ionización)', 'hora', 'estacion', 'dia y noche', 'verano', 'actividad solar'),
      kp('No depende de la potencia del transmisor', 'no depende de la potencia', 'independiente de la potencia', 'no de la potencia', 'no del transmisor'),
    ],
    modelAnswer:
      'La MUF es la máxima frecuencia que la capa devuelve para un ángulo dado: MUF = f_c / cos θᵢ, con f_c la frecuencia crítica medida con ionosonda a incidencia vertical y θᵢ el ángulo respecto de la vertical. Varía con la hora (día/noche) y la estación porque cambia la ionización; no depende de la potencia transmitida, que solo mejora el margen de señal. Respuesta del parcial: "todas las anteriores".',
    formulaLatex: '\\mathrm{MUF} = \\dfrac{f_c}{\\cos\\theta_i}',
  }),
  question({
    id: 'b1-fot-luf',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Parcialito Clase 1',
    type: 'criterio',
    prompt: '¿Qué diferencia hay entre MUF, FOT y LUF? ¿En qué frecuencia conviene operar?',
    points: [
      kp('MUF: máxima frecuencia reflejada para ese ángulo', 'maxima frecuencia', 'maxima utilizable'),
      kp('FOT = 0,85 · MUF', '85'),
      kp('Margen del 15 % frente a variaciones ionosféricas', '15', 'margen'),
      kp('LUF: debajo la capa D absorbe la señal', 'luf', 'minima', 'absor'),
    ],
    modelAnswer:
      'La MUF es la máxima frecuencia que vuelve para un ángulo dado: trabajar justo en ella es frágil, porque cualquier variación de la ionosfera hace que la señal perfore. Por eso se opera en la FOT = 0,85·MUF, con un 15 % de margen. Por debajo de la LUF la absorción de la capa D (de día) se come la señal. Se elige una frecuencia entre la LUF y la FOT.',
    formulaLatex: '\\mathrm{FOT} = 0{,}85\\cdot\\mathrm{MUF}',
  }),
  question({
    id: 'b1-salto',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Apunte U1',
    type: 'calculo',
    prompt: '¿Cómo se estima la distancia de salto en HF y qué es la zona de silencio?',
    points: [
      kp('Salto = 2 · h_v · tan θᵢ', 'tan', 'tangente'),
      kp('h_v es la altura virtual de reflexión (≈ 300 km en F2)', 'altura virtual', '300'),
      kp('Zona de silencio: entre el fin de la onda de superficie y el primer retorno', 'zona de silencio', 'silencio', 'skip'),
      kp('A mayor θᵢ (más rasante) el salto es más largo', 'mayor angulo', 'rasante', 'angulo de incidencia'),
    ],
    modelAnswer:
      'Con geometría plana el salto vale d = 2·h_v·tan θᵢ, con h_v la altura virtual de reflexión (por defecto 300 km para la F2) y θᵢ el ángulo de incidencia medido desde la vertical: cuanto más rasante, más largo el salto. Entre el punto donde muere la onda de superficie y donde vuelve el primer rayo reflejado queda la zona de silencio, donde no se recibe nada.',
    formulaLatex: 'd_{salto} = 2\\,h_v\\,\\tan\\theta_i',
  }),
  question({
    id: 'b1-lf',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Parcial 2022 #8 / Parcial 2025 #8',
    type: 'teoria',
    prompt: '¿Cuál es el mecanismo de propagación en LF y por qué no es ionosférico?',
    points: [
      kp('Onda de superficie que sigue la curvatura terrestre', 'superficie', 'ground wave', 'curvatura'),
      kp('LF: 30–300 kHz, λ kilométricas (1–10 km)', '30 a 300', '30 300 khz', 'kilometr'),
      kp('Usos: radiofaros, balizas y navegación', 'baliza', 'radiofaro', 'navegacion', 'loran'),
      kp('No hay reflexión útil: la capa D absorbe', 'capa d', 'absorbe', 'absorcion'),
    ],
    modelAnswer:
      'En LF (30–300 kHz, λ de 1 a 10 km) la onda viaja como onda de superficie, guiada por el suelo y siguiendo la curvatura terrestre, con alcances de cientos a miles de km: radiofaros, balizas y sistemas de navegación. No es ionosférica porque la capa D absorbe la energía antes de que haya una reflexión útil, ni LOS, que es propia de VHF en adelante.',
  }),
  question({
    id: 'b1-capa-f2',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Parcial 2025 #7',
    type: 'teoria',
    prompt: '¿Qué capa ionosférica tiene mayor injerencia en HF y por qué?',
    points: [
      kp('La F2, por tener la mayor densidad electrónica', 'f2', 'mayor densidad'),
      kp('Permite saltos de 3000–4000 km', '3000', '3 000', '4000', '4 000', 'larga distancia'),
      kp('De noche la F1 se fusiona con la F2 y esta domina', 'noche', 'fusiona'),
      kp('La D no refleja: atenúa de día', 'capa d', 'atenua', 'absorbe'),
    ],
    modelAnswer:
      'La F2 (210–500 km) tiene la mayor densidad electrónica de la ionosfera y es la responsable de los enlaces HF de larga distancia, con saltos de 3000–4000 km. De noche la F1 desaparece fusionándose con la F2, que domina la propagación. La D no refleja: absorbe de día; la E y la F1 cumplen un papel secundario.',
  }),
  question({
    id: 'b1-vhf-horizonte',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Guía 2021',
    type: 'calculo',
    prompt: '¿Cuál es el mecanismo en VHF y cómo se calcula el horizonte de radio?',
    points: [
      kp('Onda directa (visión directa, LOS)', 'onda directa', 'vision directa', 'line of sight', 'visual'),
      kp('La ionosfera no refleja VHF: la atraviesa', 'no refleja', 'atraviesa', 'perfora'),
      kp('d = 4,12 (√h_e + √h_r) km, alturas en m', '4 12', 'raiz'),
      kp('Mayor que el horizonte óptico por la refracción (K = 4/3)', '4/3', 'refraccion', 'optico'),
    ],
    modelAnswer:
      'En VHF (30–300 MHz) se propaga por onda directa: la ionosfera no la devuelve, la atraviesa. El alcance lo limita el horizonte de radio, d = 4,12·(√h_e + √h_r) km con alturas en metros, que es mayor que el óptico porque la refracción atmosférica estándar (K = 4/3) curva el haz hacia la Tierra.',
    formulaLatex: 'd_{hor} = 4{,}12\\,\\left(\\sqrt{h_e}+\\sqrt{h_r}\\right)\\ \\text{km}',
  }),
  question({
    id: 'b1-cuadro-bandas',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Cuadro 1.1 Espectro Electromagnético',
    type: 'teoria',
    prompt: 'Recitá el cuadro de frecuencias desde muy baja hasta extremadamente alta frecuencia, con rangos y designación métrica.',
    points: [
      kp('VLF, muy baja frecuencia: 3–30 kHz, ondas miriamétricas (SONAR)', 'miriametr', '3 a 30 khz', '3 30 khz', 'sonar'),
      kp('LF 30–300 kHz kilométricas y MF 0,3–3 MHz hectométricas', 'kilometr', 'hectometr'),
      kp('HF 3–30 MHz decamétricas y VHF 30–300 MHz métricas', 'decametr', 'ondas metricas'),
      kp('UHF decimétricas, SHF centimétricas y EHF 30–300 GHz milimétricas', 'decimetr', 'centimetr', 'milimetr'),
    ],
    modelAnswer:
      'VLF (muy baja frecuencia) 3–30 kHz, ondas miriamétricas, asociada al SONAR. LF 30–300 kHz, kilométricas; MF 0,3–3 MHz, hectométricas. HF 3–30 MHz, decamétricas; VHF 30–300 MHz, ondas métricas. UHF 0,3–3 GHz, decimétricas; SHF 3–30 GHz, centimétricas; EHF 30–300 GHz, milimétricas. El bloque de ondas de radio del cuadro va de LF a EHF; por debajo de VLF queda ELF (< 3 kHz).',
    formulaLatex: '\\lambda = \\dfrac{c}{f}',
  }),
  question({
    id: 'b1-antenas-banda',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Cuadro 1.1 + Apuntes U1',
    type: 'criterio',
    prompt: '¿Qué tipos de antenas se usan en cada banda del cuadro, de LF a EHF, y por qué?',
    points: [
      kp('LF/MF: mástil radiador vertical λ/4 (polarización vertical, onda de superficie)', 'mastil', 'torre', 'polarizacion vertical', 'antena vertical'),
      kp('HF: dipolo λ/2, Yagi y antenas NVIS', 'dipolo', 'nvis'),
      kp('VHF/UHF: Yagi, látigo λ/4, sectoriales y parches', 'yagi', 'latigo', 'sectorial', 'patch', 'parche'),
      kp('SHF/EHF: parabólicas, bocinas y arreglos MIMO', 'parabolic', 'bocina', 'mimo'),
    ],
    modelAnswer:
      'El tamaño de la antena sigue a λ = c/f. En LF y MF se usa el mástil radiador vertical (λ/4 en MF) con radiales y polarización vertical para la onda de superficie. En HF, dipolos de λ/2, Yagi y antenas NVIS bajas. En VHF, dipolos, Yagi-Uda y látigos de λ/4; en UHF, sectoriales, parches y helicoidales. En SHF, parabólicas (foco primario, offset, Gregoriana, STD y HP) y reflectores pasivos; en EHF, parabólicas de precisión, bocinas y arreglos MIMO masivos.',
  }),
  question({
    id: 'b1-lambda-antena',
    unit: 1,
    bolillaId: 1,
    sourceTag: 'Cuadro 1.1 Espectro Electromagnético',
    type: 'calculo',
    prompt: 'Compará el tamaño de la antena a 1 MHz (AM) y a 100 MHz (FM): ¿en qué banda está cada una y cuánto mide?',
    points: [
      kp('1 MHz es MF: λ = 300 m y λ/4 = 75 m', '300 m', '75 m'),
      kp('100 MHz es VHF: λ = 3 m y dipolo λ/2 = 1,5 m', '1 5 m', '3 m'),
      kp('λ = c/f: a mayor frecuencia, antena más chica', 'c/f', 'mayor frecuencia', 'inversamente'),
      kp('MF = frecuencia media; VHF = muy alta frecuencia', 'frecuencia media', 'muy alta frecuencia', 'mf', 'vhf'),
    ],
    modelAnswer:
      'Con λ = c/f: a 1 MHz (MF, frecuencia media) λ = 300 m, así que el mástil de λ/4 mide 75 m. A 100 MHz (VHF, muy alta frecuencia) λ = 3 m y el dipolo de λ/2 mide 1,5 m. El tamaño de la antena es inversamente proporcional a la frecuencia: por eso en las bandas bajas las antenas son torres enormes.',
    formulaLatex: '\\lambda = \\dfrac{c}{f}, \\quad L_{dipolo} = \\dfrac{\\lambda}{2}',
  }),
];

const B2: readonly OralQuestion[] = [
  question({
    id: 'b2-factibilidad',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcial 2017 #1 / Parcial 2022 #1 / Parcial 2025 #1',
    type: 'calculo',
    prompt: 'Radioenlace de 2,5 GHz y 25 km con P_tx = 20 dBm, G_T = 10 dBi, G_R = 6 dBi y sensibilidad −70 dBm: ¿es factible?',
    points: [
      kp('A₀ = 92,45 + 20 log 25 + 20 log 2,5 = 128,37 dB', '128 37', '128'),
      kp('P_rx = 20 + 10 + 6 − 128,37 = −92,37 dBm', '92 37'),
      kp('No es factible: déficit ≈ 22,37 dB respecto de −70 dBm', 'no es factible', 'no factible', 'no cierra', 'deficit', '22'),
      kp('Soluciones: más ganancia, más potencia o menor distancia', 'ganancia', 'mas potencia', 'acortar', 'reducir la distancia'),
    ],
    modelAnswer:
      'A₀ = 92,45 + 20·log(25 km) + 20·log(2,5 GHz) = 92,45 + 27,96 + 7,96 = 128,37 dB. P_rx = 20 + 10 + 6 − 128,37 = −92,37 dBm, por debajo del umbral de −70 dBm: el enlace NO es factible, faltan ≈ 22,37 dB. Se resuelve con antenas de más ganancia, más potencia o acortando el salto.',
    formulaLatex: 'A_0 = 92{,}45 + 20\\log d_{km} + 20\\log f_{GHz} = 128{,}37\\ \\text{dB}',
  }),
  question({
    id: 'b2-fresnel',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcialito Clase 3 / Guía 2021',
    type: 'teoria',
    prompt: '¿Qué son las zonas de Fresnel, por qué la segunda anula y cuánto vale R₂/R₁?',
    points: [
      kp('Elipsoides concéntricos entre TX y RX por donde fluye la energía', 'elipsoid'),
      kp('La zona n llega desfasada n·λ/2 respecto del rayo directo', 'λ/2', 'nλ/2', 'lambda/2', 'lambda sobre 2', 'media longitud', 'desfas'),
      kp('La zona 2 llega en contrafase y resta', 'contrafase', 'anula', 'cancela', 'resta'),
      kp('R₂/R₁ = √2', 'raiz de 2', 'raiz cuadrada de 2', '1 41'),
    ],
    modelAnswer:
      'Son elipsoides concéntricos con focos en las antenas; el borde de la zona n corresponde a un trayecto nλ/2 más largo que el directo. La primera zona transporta la mayor parte de la energía en fase; la segunda llega en contrafase y resta. Como R_n = √(nλd₁d₂/(d₁+d₂)), R₂/R₁ = √2 (raíz de 2 ≈ 1,41).',
    formulaLatex: 'R_n = \\sqrt{\\dfrac{n\\,\\lambda\\,d_1\\,d_2}{d_1 + d_2}}',
    relatedAssetId: 'u1-zonas-fresnel',
  }),
  question({
    id: 'b2-despejamiento',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcial 2017 #2',
    type: 'calculo',
    prompt: 'Enlace de 50 km a 7,5 GHz con un obstáculo de 120 m a mitad de camino: ¿a qué altura debe pasar el haz?',
    points: [
      kp('Z(K) = d₁d₂/(2Ka₀): 36,8 m con K = 4/3 y 61,3 m con K = 4/5', '36 8', '61 3', 'abultamiento'),
      kp('R₁ = √(λd₁d₂/d) = 22,36 m (λ = 0,04 m)', '22 36', '22 4'),
      kp('Peor caso: K = 4/5 con 30 % de R₁ → 68,03 m', '68', '30 de r1', '30 por ciento', '4/5'),
      kp('Haz a 188 m: torres de 128 m (A) y 88 m (B)', '188', '128', '88'),
    ],
    modelAnswer:
      'Con a₀ = 6370 km, Z(4/3) = 625/(2·4/3·6370)·1000 = 36,8 m y Z(4/5) = 61,3 m. R₁ = √(0,04·25 000·25 000/50 000) = 22,36 m. Criterios UIT: 100 % de R₁ con K = 4/3 → 59,16 m; 30 % de R₁ con K = 4/5 → 68,03 m, que es el peor caso. El haz debe pasar a 120 + 68,03 = 188,03 m: torres de ≈ 128 m en A (60 m) y 88 m en B (100 m).',
    formulaLatex: 'Z(K) = \\dfrac{d_1 d_2}{2 K a_0},\\qquad R_1 = \\sqrt{\\dfrac{\\lambda\\,d_1 d_2}{d_1 + d_2}}',
    relatedAssetId: 'u1-geometria-fresnel',
  }),
  question({
    id: 'b2-factor-k',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcial 2017 #13 / Guía 2021',
    type: 'teoria',
    prompt: 'Definí el factor K y completá el cuadro gradiente de refractividad – tipo de atmósfera – comportamiento del haz.',
    points: [
      kp('K = a′/a₀ = 1/(1 + a₀·dn/dh): radio ficticio sobre el real', 'radio ficticio', 'radio equivalente', 'a0'),
      kp('Estándar (ΔN de 0 a −79): K = 4/3, llanura', '4/3', 'estandar'),
      kp('Subestándar (ΔN > 0): K < 1, desierto, el haz se aleja', 'subestandar', 'desiert', 'menor que 1'),
      kp('Ducting (ΔN < −157): K → ∞, costas, haz paralelo a la Tierra', 'ducting', 'conducto', 'infinito', 'costa'),
    ],
    modelAnswer:
      'K es el cociente entre el radio de la Tierra ficticia y el real (a₀ = 6370 km): K = 1/(1 + a₀·dn/dh), y permite dibujar el haz recto. Con ΔN de 0 a −79 N/km la atmósfera es estándar (K = 4/3, llanura); con ΔN > 0 es subestándar (K < 1, desiertos: el haz se aleja de la Tierra); de −79 a −157 es superestándar (selvas) y por debajo de −157 hay ducting (K → ∞, costas): el haz acompaña la Tierra y la Tierra ficticia es plana.',
    formulaLatex: 'K = \\dfrac{a\'}{a_0} = \\dfrac{1}{1 + a_0\\,\\frac{dn}{dh}}',
    relatedAssetId: 'u1-delta-n',
  }),
  question({
    id: 'b2-n-crece',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcial 2022 #10 / Parcial 2025 #11',
    type: 'criterio',
    prompt: 'Si el índice de refracción crece con la altura, ¿qué hace el haz y qué decidís en el diseño?',
    points: [
      kp('El haz se aleja de la superficie (se curva hacia arriba)', 'se aleja', 'hacia arriba'),
      kp('Es subrefracción: K < 1', 'subrefraccion', 'sub refraccion', 'k menor', 'menor que 1'),
      kp('Típico de zonas desérticas', 'desiert', 'arida', 'seca'),
      kp('Diseñar con K = 4/5 o menor: más despejamiento', '4/5', 'despejamiento', 'torres mas altas'),
    ],
    modelAnswer:
      'Si n crece con la altura (dn/dh > 0), por Snell el haz se curva hacia las capas de mayor índice: se aleja de la superficie terrestre. Es subrefracción (K < 1), típica de desiertos. En el diseño se toma un K crítico bajo (4/5 o menor) y se exige más despejamiento de Fresnel, es decir, torres más altas. En condiciones normales n decrece con la altura.',
  }),
  question({
    id: 'b2-diversidad-agua',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcial 2022 #2 / Parcial 2025 #2 / Parcial 2017 #3',
    type: 'calculo',
    prompt: 'Enlace de 50 km a 7,5 GHz sobre agua con antenas a 68 m: ¿a qué separación ponés la antena de diversidad?',
    points: [
      kp('λ = c/f = 0,04 m', '0 04', '4 cm'),
      kp('Δh = λ·d/(4·h) ≈ 7,35 m', '7 35'),
      kp('El agua refleja fuerte (Γ ≈ −1): desvanecimiento por multitrayecto', 'agua', 'multitrayecto', 'multicamino', 'reflej'),
      kp('El receptor selecciona o combina la mejor rama', 'selecciona', 'combina', 'mrc', 'mejor senal'),
    ],
    modelAnswer:
      'λ = 3·10⁸/7,5·10⁹ = 0,04 m. Con Vigants, Δh = λ·d/(4·h) = 0,04·50 000/(4·68) ≈ 7,35 m (h es la altura del extremo opuesto). Sobre agua Γ ≈ −1 y el rayo reflejado puede anular al directo; con la segunda antena 7,35 m más abajo, cuando una rama cae en un nulo la otra no, y el receptor selecciona o combina la mejor. En el TP, con su geometría, da 4,90 m.',
    formulaLatex: '\\Delta h = \\dfrac{\\lambda\\,d}{4\\,h} = \\dfrac{0{,}04\\cdot 50\\,000}{4\\cdot 68} \\approx 7{,}35\\ \\text{m}',
  }),
  question({
    id: 'b2-tipos-diversidad',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcialito Clase 5 / Parcial 2025 #10',
    type: 'teoria',
    prompt: 'Enumerá los tipos de diversidad. ¿Cuál agrupa antenas del mismo tipo separadas físicamente?',
    points: [
      kp('Espacial: antenas del mismo tipo separadas verticalmente (la respuesta)', 'espacial', 'espacio'),
      kp('De frecuencia: la misma información en dos frecuencias', 'frecuencia'),
      kp('De polarización: H y V en el mismo punto', 'polarizacion'),
      kp('Angular y temporal', 'temporal', 'angular', 'tiempo'),
    ],
    modelAnswer:
      'Contra los desvanecimientos se usa diversidad espacial (dos antenas iguales separadas verticalmente: es la que agrupa antenas del mismo tipo), de frecuencia (la misma información en dos portadoras), de polarización (H y V en el mismo punto), angular (distintos apuntamientos) y temporal (repetir la información en distintos instantes).',
  }),
  question({
    id: 'b2-valores-tipicos',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcial 2017 #7 / Parcial 2022 #6 / Parcial 2025 #5',
    type: 'teoria',
    prompt: 'Especificá los valores típicos de un radioenlace.',
    points: [
      kp('Potencia de recepción ≈ −40 dBm', '40'),
      kp('Potencia de transmisión ≈ +30 dBm', '30 dbm', '30'),
      kp('Umbral de recepción ≈ −90 dBm (BER 10⁻³)', '90'),
      kp('XPD ≈ 30 dB y relación frente/espalda de las antenas', 'polarizacion cruzada', 'xpd', 'frente espalda', 'frente/espalda'),
    ],
    modelAnswer:
      'Valores clásicos: potencia recibida ≈ −40 dBm, potencia transmitida ≈ +30 dBm, umbral ≈ −90 dBm (BER 10⁻³), rechazo de polarización cruzada ≈ 30 dB y relación frente/espalda de 36 dB (STD) y 62 dB (HP) según el parcial 2017; el banco 2022 cita 25 dB y 40–69 dB.',
  }),
  question({
    id: 'b2-reflexion',
    unit: 1,
    bolillaId: 2,
    sourceTag: 'Parcial 2022 #7 / Parcial 2025 #6',
    type: 'criterio',
    prompt: '¿Qué problema genera la reflexión del haz y cómo se resuelve?',
    points: [
      kp('Llegan dos o más copias con distinto retardo y fase (multitrayecto)', 'multitrayecto', 'multicamino', 'copias', 'dos caminos'),
      kp('En contrafase se cancelan: desvanecimiento profundo', 'contrafase', 'cancel', 'desvanecimiento', 'fading'),
      kp('Γ depende del ángulo, del terreno y de la polarización; el terreno liso refleja más', 'liso', 'terreno', 'polarizacion', 'coeficiente de reflexion'),
      kp('Solución: diversidad espacial o de frecuencia', 'diversidad'),
    ],
    modelAnswer:
      'El rayo reflejado recorre un camino más largo y llega con otra fase; si llega en contrafase cancela al directo y produce un desvanecimiento profundo. Su amplitud depende del coeficiente de reflexión Γ (ángulo de incidencia, tipo de terreno y polarización): un terreno liso o agua refleja mucho más que uno rugoso. Se combate con diversidad espacial o de frecuencia.',
  }),
];

const B3: readonly OralQuestion[] = [
  question({
    id: 'b3-orbitas',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Guía 2021 / Parcial 2025 #14',
    type: 'teoria',
    prompt: 'Clasificá los satélites por altura con ejemplos de constelaciones.',
    points: [
      kp('LEO: 400–2000 km, 90–130 min (Starlink, Iridium)', 'leo', 'starlink', 'iridium'),
      kp('MEO: GPS, Galileo, GLONASS', 'meo', 'gps', 'galileo', 'glonass'),
      kp('GEO: 35 786 km, 24 h, fijo en el cielo (ARSAT)', 'geo', '35786', '35 786', 'arsat'),
      kp('HEO: órbita elíptica, Molniya, cubre altas latitudes', 'heo', 'molniya', 'eliptica', 'tundra'),
    ],
    modelAnswer:
      'LEO (≈ 400–2000 km, período de 90–130 min): Starlink, Iridium, OneWeb; latencia baja pero hace falta una constelación. MEO (≈ 10 000–25 000 km): GPS, Galileo, GLONASS. GEO (35 786 km sobre el ecuador, 24 h): aparece fijo, como ARSAT o Intelsat. HEO (elíptica, apogeo ≈ 40 000 km): Molniya o Tundra, para cubrir latitudes altas.',
    relatedAssetId: 'u2-orbita-eliptica',
  }),
  question({
    id: 'b3-geo-polos',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Guía 2021 / Parcial 2025 #17',
    type: 'criterio',
    prompt: '¿Qué afirmación es correcta sobre un satélite GEO? Justificá sus ventajas y limitaciones.',
    points: [
      kp('Órbita ecuatorial', 'ecuador', 'ecuatorial'),
      kp('Baja cobertura de los polos (elevación ≈ 0 por encima de ≈ 75°)', 'polos', '75', 'baja elevacion', 'elevacion baja'),
      kp('No requiere seguimiento: la antena se apunta una vez', 'seguimiento', 'tracking', 'una sola vez'),
      kp('Retardo elevado (≈ 240 ms ida y vuelta)', 'retardo', 'latencia', '240', '480'),
    ],
    modelAnswer:
      'Correcta: "posee baja cobertura sobre los polos". El GEO está sobre el ecuador a 35 786 km; por encima de ≈ 75° de latitud la elevación cae a cero. Como gira con la Tierra no requiere seguimiento (se apunta una vez). Su contra es el retardo: ≈ 120 ms por tramo, ≈ 240 ms de ida y vuelta de la señal y ≈ 480 ms de ping. Para los polos se usan LEO o HEO (Molniya).',
  }),
  question({
    id: 'b3-kepler',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Parcialito Clase 6 / Apunte U2',
    type: 'calculo',
    prompt: 'Deducí el radio de la órbita geoestacionaria y su altura.',
    points: [
      kp('Igualar la atracción gravitatoria con la fuerza centrípeta', 'centripeta', 'gravit', 'kepler'),
      kp('T = 86 164 s (día sidéreo)', '86164', '86 164', 'sidereo'),
      kp('r = ∛(μT²/4π²) ≈ 42 164 km', '42164', '42 164'),
      kp('h = r − Rₑ = 42 164 − 6378 = 35 786 km', '35786', '35 786', '6378'),
    ],
    modelAnswer:
      'Se iguala la gravitación con la fuerza centrípeta: μ/r² = ω²r ⇒ r = ∛(μT²/4π²). Con μ = 3,986·10⁵ km³/s² y T = 86 164 s (día sidéreo), r ≈ 42 164 km. Restando Rₑ = 6378 km (constante de cátedra para geometría satelital) la altura es 35 786 km.',
    formulaLatex: 'r = \\sqrt[3]{\\dfrac{\\mu\\,T^2}{4\\pi^2}} \\approx 42\\,164\\ \\text{km}',
  }),
  question({
    id: 'b3-look-angles',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Apunte U2',
    type: 'calculo',
    prompt: '¿Qué datos necesitás y cómo calculás los ángulos de apuntamiento a un GEO?',
    points: [
      kp('Latitud de la estación y diferencia de longitud con el satélite', 'latitud', 'diferencia de longitud', 'longitud'),
      kp('Ángulo central: cos γ = cos La · cos ΔL', 'cos γ', 'angulo central', 'coseno'),
      kp('Elevación: tan θ = (cos γ − Rₑ/r)/sen γ con Rₑ = 6378 y r = 42 164 km', 'elevacion', '6378', '42164', '42 164'),
      kp('Azimut desde el norte, longitudes Este + / Oeste −', 'azimut', 'norte', 'oeste'),
    ],
    modelAnswer:
      'Se necesitan la latitud La de la estación y la diferencia de longitud ΔL entre estación y satélite (Este positivo, Oeste negativo). El ángulo central cumple cos γ = cos La·cos ΔL; la elevación sale de tan θ = (cos γ − Rₑ/r)/sen γ con Rₑ = 6378 km y r = 42 164 km, y el azimut de tan φ′ = tan ΔL/sen La, referido luego al norte según el cuadrante.',
    formulaLatex: '\\cos\\gamma = \\cos L_a\\cos\\Delta L,\\qquad \\tan\\theta = \\dfrac{\\cos\\gamma - R_e/r}{\\sin\\gamma}',
    relatedAssetId: 'u2-desapuntamiento',
  }),
  question({
    id: 'b3-pire-gt',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Parcial 2017 #10 / Parcial 2022 #9 / Parcial 2025 #16',
    type: 'teoria',
    prompt: 'Definí PIRE y G/T de un satélite.',
    points: [
      kp('PIRE = P_T · G_T (en dB: dBW + dBi)', 'dbw', 'dbi', 'potencia mas ganancia', 'potencia por la ganancia'),
      kp('Potencia que radiaría una antena isotrópica para igual densidad en la dirección de máxima', 'isotrop'),
      kp('G/T = G − 10 log T_s [dB/K]', '10 log', 'temperatura', 'db/k'),
      kp('Figura de mérito: a mayor G/T, mejor recepción', 'figura de merito', 'mejor recep', 'sensibilidad', 'mayor g/t'),
    ],
    modelAnswer:
      'La PIRE es la potencia que tendría que radiar una antena isotrópica para producir la misma densidad de potencia que la antena real en su dirección de máxima ganancia: PIRE = P_T·G_T, o en dB, P_T[dBW] + G_T[dBi]. El G/T es la figura de mérito del receptor: G_R − 10·log T_s en dB/K; a mayor G/T, mejor C/N₀ para la misma PIRE.',
    formulaLatex: '\\mathrm{PIRE} = P_T + G_T\\ [\\text{dBW}],\\qquad \\tfrac{G}{T} = G_R - 10\\log T_s\\ [\\text{dB/K}]',
  }),
  question({
    id: 'b3-cno-subida',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Parcial 2017 #5 / Parcial 2022 Ej. 4',
    type: 'calculo',
    prompt: 'HPA de 100 W, guía de 0,5 dB, antena de 53 dBi; satélite con 38 dBi, F = 3 dB y guía de 1 dB, a 14 GHz y 36 000 km: calculá C/N₀ del ascendente.',
    points: [
      kp('PIRE = 20 − 0,5 + 53 = 72,5 dBW', '72 5'),
      kp('A₀ = 92,45 + 20 log 36 000 + 20 log 14 ≈ 206,5 dB', '206 5', '206'),
      kp('G/T ≈ 8,87 dB/K (T_s ≈ 578,6 K, desapuntamiento y conectores)', '8 87', '8 9', '578'),
      kp('C/N₀ = PIRE − A₀ + G/T + 228,6 ≈ 103,5 dB-Hz', '103 5', '103'),
    ],
    modelAnswer:
      'PIRE = 20 dBW − 0,5 + 53 = 72,5 dBW. A₀ = 92,45 + 91,13 + 22,92 ≈ 206,5 dB. La resolución de cátedra usa T_s = T_A/L + 290·(1 − 1/L) + T_e ≈ 578,6 K y G/T = 38 − 1 (desapuntamiento) − 0,5 (conectores) − 27,6 = 8,87 dB/K. C/N₀ = 72,5 − 206,5 + 8,87 + 228,6 ≈ 103,5 dB-Hz (el banco resuelto con T_s ≈ 640 K llega a 8,9 dB/K y al mismo resultado).',
    formulaLatex: '\\dfrac{C}{N_0} = \\mathrm{PIRE} - A_0 + \\dfrac{G}{T} - 10\\log k \\approx 103{,}5\\ \\text{dB-Hz}',
    relatedAssetId: 'u2-enlace-up-down',
  }),
  question({
    id: 'b3-diametro',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Parcial 2022 Ej. 5',
    type: 'calculo',
    prompt: 'Satélite con PIRE 52 dBW a 12 GHz y 36 000 km; se requieren −84,6 dBm en tierra con η = 0,7: ¿qué diámetro de antena?',
    points: [
      kp('A₀ a 12 GHz y 36 000 km ≈ 205,2 dB', '205 2', '205'),
      kp('G_R = −114,6 − 52 + 205,2 = 38,6 dBi', '38 6'),
      kp('G = η(πD/λ)² ⇒ D = (λ/π)·√(G/η)', 'eficiencia', 'eta', 'πd', 'pi d'),
      kp('D ≈ 0,81 m', '0 81', '81 cm'),
    ],
    modelAnswer:
      'Pasando a dBW, −84,6 dBm = −114,6 dBW. A₀ = 92,45 + 91,13 + 21,58 = 205,2 dB. G_R = P_rx − PIRE + A₀ = −114,6 − 52 + 205,2 = 38,6 dBi ≈ 7244 veces. Con λ = 0,025 m, D = (λ/π)·√(G/η) = (0,025/π)·√(7244/0,7) ≈ 0,81 m.',
    formulaLatex: 'D = \\dfrac{\\lambda}{\\pi}\\sqrt{\\dfrac{G_R}{\\eta}} \\approx 0{,}81\\ \\text{m}',
  }),
  question({
    id: 'b3-ta-elevacion',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Guía 2021',
    type: 'teoria',
    prompt: '¿De qué depende la temperatura equivalente de ruido de la antena?',
    points: [
      kp('Del ángulo de elevación: a baja elevación ve suelo caliente (≈ 290 K)', 'suelo', 'tierra caliente', '290', 'elevacion'),
      kp('A alta elevación apunta al cielo frío', 'cielo frio', 'espacio frio', 'cosmic', '3 k'),
      kp('Más T_A empeora el G/T', 'g/t'),
      kp('La lluvia agrega ruido (T = 280 K en el término de pérdida)', 'lluvia', '280'),
    ],
    modelAnswer:
      'Depende del ángulo de elevación: a baja elevación los lóbulos ven más suelo (≈ 290 K) y atmósfera; a alta elevación apuntan al cielo frío. Por eso T_A crece al bajar la elevación y empeora el G/T. No depende directamente de la frecuencia de trabajo, del diámetro ni del FEC. Con lluvia, T_All = T_A/L + 280·(1 − 1/L) + T_suelo.',
    relatedAssetId: 'u2-temp-ruido-elevacion',
  }),
  question({
    id: 'b3-offset',
    unit: 2,
    bolillaId: 3,
    sourceTag: 'Apunte U2 / Telepuerto 602',
    type: 'criterio',
    prompt: '¿Por qué una antena offset rinde más que una de foco centrado? Escribí la ganancia de una parábola.',
    points: [
      kp('G = η·4πA/λ² con A = πD²/4', '4 pi', 'area', 'ganancia'),
      kp('Foco centrado: η ≈ 0,55', '0 55', '55'),
      kp('Offset: η ≈ 0,85', '0 85', '85'),
      kp('El alimentador no bloquea la apertura', 'bloque', 'sombra', 'alimentador'),
    ],
    modelAnswer:
      'La ganancia de una parábola es G = η·4πA/λ², con A = πD²/4. En la antena de foco centrado el alimentador y sus soportes tapan parte de la apertura y η ≈ 0,55; en la offset el alimentador queda fuera del haz, no hay bloqueo y η ≈ 0,85. Para el mismo diámetro, la offset gana ≈ 1,9 dB.',
    formulaLatex: 'G = \\eta\\,\\dfrac{4\\pi A}{\\lambda^2},\\qquad A = \\dfrac{\\pi D^2}{4}',
  }),
];

const B4: readonly OralQuestion[] = [
  question({
    id: 'b4-lluvia-factores',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Parcial 2025 #13',
    type: 'teoria',
    prompt: '¿De qué dependen las pérdidas por lluvia en un enlace GEO?',
    points: [
      kp('De la frecuencia: crece fuerte en Ku y Ka', 'frecuencia', 'ku', 'ka'),
      kp('De la región climática: R₀,₀₁ (UIT-R P.837)', 'region climatica', 'zona', 'p 837', 'r0 01', 'intensidad'),
      kp('Atenuación específica γ = a·R^b [dB/km]', 'atenuacion especifica', 'db/km', 'γ', 'gamma'),
      kp('Del trayecto dentro de la lluvia (elevación)', 'elevacion', 'trayecto', 'longitud efectiva', 'altura de lluvia'),
    ],
    modelAnswer:
      'La respuesta correcta es "la frecuencia y la región climática". La atenuación específica γ = a·R^b (dB/km) crece fuerte por encima de 10 GHz, y R₀,₀₁ es la intensidad excedida el 0,01 % del tiempo según la zona UIT-R P.837. Multiplicada por la longitud efectiva del trayecto en lluvia (que depende de la elevación) da la atenuación. La potencia del HPA o el diámetro de la antena solo dan margen, no cambian la atenuación.',
    relatedAssetId: 'u1-zona-lluvia',
  }),
  question({
    id: 'b4-lluvia-oblicua',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Apunte U2 (CCIR Rep. 564-4)',
    type: 'calculo',
    prompt: 'Explicá el procedimiento CCIR para la atenuación por lluvia en un trayecto oblicuo.',
    points: [
      kp('Altura de lluvia h_r según la latitud', 'altura de lluvia', 'latitud', 'isoterma'),
      kp('Longitud oblicua L_s = (h_r − h₀)/sen θ (θ ≥ 10°)', 'seno', 'sen', 'oblicu'),
      kp('Factor de reducción r₀,₀₁', 'reduccion', 'r0 01'),
      kp('A = γ·L_s·r con γ = a·R^b; si h_r ≤ h₀ no hay atenuación', 'γ', 'gamma', 'atenuacion especifica'),
    ],
    modelAnswer:
      'Se obtiene la altura de lluvia h_r por latitud; la longitud oblicua es L_s = (h_r − h₀)/sen θ para θ ≥ 10° (por debajo se corrige con Rₑ = 8500 km); su proyección horizontal da el factor de reducción r₀,₀₁. Con γ = a·R₀,₀₁^b, A₀,₀₁ = γ·L_s·r₀,₀₁. Si la estación está por encima de la altura de lluvia (h_r ≤ h₀) la atenuación es cero.',
    formulaLatex: 'L_s = \\dfrac{h_r - h_0}{\\sin\\theta},\\qquad A_{0,01} = \\gamma_R\\,L_s\\,r_{0,01}',
    relatedAssetId: 'u2-lluvia-oblicua',
  }),
  question({
    id: 'b4-accion-lluvia',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Guía 2021',
    type: 'criterio',
    prompt: 'Llueve sobre la estación y se pierden paquetes: ¿qué acción tomás primero?',
    points: [
      kp('Bajar a una modulación/FEC más robusta (ACM)', 'acm', 'menor orden', 'mas robust', 'qpsk'),
      kp('Gana margen a costa de throughput', 'throughput', 'tasa util', 'velocidad', 'capacidad'),
      kp('Subir el HPA lleva a la zona no lineal (intermodulación)', 'intermodulacion', 'no lineal', 'saturacion'),
      kp('El ancho de banda del transpondedor es fijo', 'fijo', 'transpond'),
    ],
    modelAnswer:
      'Se cambia a una modulación de menor orden o un FEC más robusto (ACM): baja el Eb/N₀ requerido y se recupera margen, a costa de menos throughput. Subir el HPA no es la primera opción porque suele estar cerca de saturación y genera intermodulación; el ancho de banda del transpondedor es un recurso fijo y cambiar de portadora exige reconfigurar hardware.',
  }),
  question({
    id: 'b4-bw-scpc',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Parcial 2017 #4',
    type: 'calculo',
    prompt: 'Calculá el ancho de banda de una portadora SCPC de 64 kbps, QPSK, FEC 3/4 y roll-off 0,35.',
    points: [
      kp('R_b = 64/(3/4) = 85,33 kbps', '85 33', '85 3'),
      kp('QPSK: 2 bits/símbolo ⇒ R_s = 42,67 kbaudios', '42 67', '42 7', '2 bits'),
      kp('B_w = R_s·(1 + α) = 42,67·1,35', '1 35', 'roll off'),
      kp('B_w ≈ 57,6 kHz', '57 6'),
    ],
    modelAnswer:
      'Con FEC 3/4, R_b = 64/0,75 = 85,33 kbps. QPSK lleva log₂4 = 2 bits por símbolo: R_s = 42,67 kbaudios. Con roll-off 0,35, B_w = 42,67·1,35 ≈ 57,6 kHz.',
    formulaLatex: 'B_w = \\dfrac{R_{info}}{\\mathrm{FEC}\\cdot\\log_2 M}\\,(1+\\alpha) = 57{,}6\\ \\text{kHz}',
  }),
  question({
    id: 'b4-bw-dvb',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Parcial 2022 Ej. 3 / Parcial 2025 Ej. 3',
    type: 'calculo',
    prompt: '6 Mbps con FEC 3/4: compará 16QAM (α = 0,35) con 8PSK (α = 0,20).',
    points: [
      kp('R_b = 6/(3/4) = 8 Mbps', '8 mbps', '8 mb'),
      kp('16QAM: 4 bits ⇒ 2 Mbaudios ⇒ B_w = 2,7 MHz', '2 7'),
      kp('8PSK: 3 bits ⇒ 2,67 Mbaudios ⇒ B_w ≈ 3,2 MHz', '3 2'),
      kp('8PSK es más robusto pero ocupa más ancho de banda', 'robust', 'menos bits', 'mas ancho'),
    ],
    modelAnswer:
      'En ambos casos R_b = 6/0,75 = 8 Mbps. Con 16QAM (4 bits/símbolo) R_s = 2 Mbaudios y B_w = 2·1,35 = 2,7 MHz (2022). Con 8PSK (3 bits/símbolo) R_s = 2,67 Mbaudios y B_w = 2,67·1,2 ≈ 3,2 MHz (2025). El 8PSK es más robusto al ruido pero, al llevar menos bits por símbolo, ocupa más espectro.',
    formulaLatex: 'R_s = \\dfrac{R_b}{\\log_2 M},\\qquad B_w = R_s\\,(1+\\alpha)',
  }),
  question({
    id: 'b4-acceso',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Parcial 2017 #11 / Parcial 2022 #11',
    type: 'teoria',
    prompt: 'Describí los métodos de acceso al satélite y ordenalos por eficiencia espectral.',
    points: [
      kp('FDMA: una banda por portadora, guardas e intermodulación', 'fdma'),
      kp('TDMA: ranuras de tiempo, todo el ancho de banda y máxima PIRE sin IM', 'tdma'),
      kp('CDMA: códigos ortogonales en todo el ancho de banda', 'cdma'),
      kp('SDMA (haces) y ALOHA (aleatorio, el menos eficiente)', 'sdma', 'aloha'),
    ],
    modelAnswer:
      'FDMA asigna una banda a cada portadora (SCPC/MCPC): necesita guardas y sufre intermodulación en el transpondedor. TDMA da a cada estación una ranura de tiempo con todo el ancho de banda y permite operar el HPA a máxima potencia sin IM, pero exige sincronía. CDMA transmite todos a la vez con códigos ortogonales. SDMA reutiliza frecuencias con haces puntuales. Orden de menor a mayor eficiencia: ALOHA, SCPC-FDMA, MCPC-FDMA, TDMA y CDMA/SDMA.',
  }),
  question({
    id: 'b4-backoff',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Telepuerto 602 / Apunte U2',
    type: 'criterio',
    prompt: '¿Por qué se trabaja con back-off en el HPA y cuándo no hace falta?',
    points: [
      kp('Cerca de saturación el HPA es no lineal', 'saturacion', 'no lineal'),
      kp('Con varias portadoras (FDMA) aparecen productos de intermodulación', 'intermodulacion', 'productos'),
      kp('El back-off (≈ 3–10 dB) reduce la IM pero resta potencia', 'back off', 'backoff', 'obo', 'retroceso'),
      kp('En TDMA (un burst) o con una sola portadora no hay IM', 'tdma', 'una portadora', 'un burst', 'una sola portadora'),
    ],
    modelAnswer:
      'El HPA es no lineal cerca de saturación: con FDMA de n ≥ 2 portadoras genera productos de intermodulación que caen dentro de la banda. Se trabaja con back-off de salida, en el rango equilibrado de ≈ 3–10 dB: menos IM a cambio de menos potencia (por debajo de 3 dB domina la IM, por encima de 10 dB falta potencia). Con TDMA (un solo burst a la vez) o una sola portadora no hay IM y se puede operar cerca de saturación. Además, en FDMA la PIRE se reparte: −10·log n.',
    relatedAssetId: 'u2-backoff-intermod',
  }),
  question({
    id: 'b4-acm-telepuerto',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Telepuerto 602',
    type: 'teoria',
    prompt: '¿Cómo funciona el ACM iDirect del Telepuerto 602?',
    points: [
      kp('Trabaja a tasa de símbolos fija', 'tasa de simbolos fija', 'simbolos fija', 'misma tasa de simbolos'),
      kp('Elige el ModCod según umbrales (13,5 / 12 / 8,5 / 7,5 / 6 / 4,5 dB)', '13 5', '4 5', 'umbral', 'modcod'),
      kp('E_b/N₀ = C/N₀ − 10·log(R_s·log₂M)', 'eb/n0', 'eb n0', 'energia por bit'),
      kp('Con lluvia baja a un ModCod robusto y cae la tasa útil', 'robust', 'tasa util', 'throughput', 'qpsk'),
    ],
    modelAnswer:
      'El módem iDirect mantiene la tasa de símbolos fija (la dimensionada con el ModCod configurado) y cambia modulación y FEC según el Eb/N₀ disponible, comparando con la tabla de umbrales del informe (13,5 / 12 / 8,5 / 7,5 / 6 / 4,5 dB). E_b/N₀ = C/N₀ − 10·log(R_s·log₂M). Con lluvia el Eb/N₀ cae, el sistema baja a un ModCod más robusto y la tasa útil disminuye, pero el enlace no se corta.',
    formulaLatex: '\\dfrac{E_b}{N_0} = \\dfrac{C}{N_0} - 10\\log\\left(R_s\\log_2 M\\right)',
    relatedAssetId: 'u2-ber-ebno',
  }),
  question({
    id: 'b4-fuentes-ruido',
    unit: 2,
    bolillaId: 4,
    sourceTag: 'Parcial 2017 #12 / Guía 2021',
    type: 'teoria',
    prompt: 'Enumerá las fuentes de ruido de un enlace satelital y cómo se combinan los tramos.',
    points: [
      kp('Ruido de LNA/LNB y HPA', 'lnb', 'lna', 'hpa'),
      kp('Guías de onda y conectores (pérdidas que suman ruido térmico)', 'guia', 'conector'),
      kp('Captado por las antenas: sol, suelo, atmósfera, lluvia, cósmico', 'sol', 'suelo', 'cosmic', 'galactic', 'atmosfer'),
      kp('Los C/N₀ de subida, bajada e IM se suman como inversos lineales', 'inverso', 'lineal', 'compuesto'),
    ],
    modelAnswer:
      'Fuentes: el ruido propio de LNA/LNB y HPA; el de guías y conectores (toda pérdida a 290 K agrega ruido térmico); el captado por los lóbulos (sol, suelo, atmósfera, otros enlaces, lluvia) y el ruido cósmico o galáctico. El total se arma con los C/N₀ de cada tramo pasados a lineal: (C/N₀)⁻¹_tot = (C/N₀)⁻¹_up + (C/N₀)⁻¹_dn + (C/N₀)⁻¹_IM.',
    formulaLatex: '\\left(\\tfrac{C}{N_0}\\right)^{-1}_{tot} = \\left(\\tfrac{C}{N_0}\\right)^{-1}_{up} + \\left(\\tfrac{C}{N_0}\\right)^{-1}_{dn} + \\left(\\tfrac{C}{N_0}\\right)^{-1}_{IM}',
  }),
];

const B5: readonly OralQuestion[] = [
  question({
    id: 'b5-cluster',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Parcialito Clase 7',
    type: 'teoria',
    prompt: '¿Qué es un clúster y cómo se relaciona N con la distancia de reuso?',
    points: [
      kp('Grupo de N celdas que se reparten todos los canales', 'paquete', 'grupo de celdas', 'conjunto de celdas', 'reparten'),
      kp('El clúster se repite y reutiliza frecuencias a distancia D', 'reutiliz', 'reuso'),
      kp('Q = D/R = √(3N)', '3n', 'd/r'),
      kp('N = i² + ij + j²: 3, 4, 7, 12, 21', 'i2', 'ij', '7 12', '3 4 7'),
    ],
    modelAnswer:
      'Un clúster es un grupo de N celdas que se reparten todos los canales disponibles; el patrón se repite en el espacio y cada canal se reutiliza a una distancia D. El factor de reducción de interferencia cocanal es Q = D/R = √(3N), con N = i² + ij + j² (3, 4, 7, 12, 21). N chico da más capacidad pero menos C/I.',
    formulaLatex: 'Q = \\dfrac{D}{R} = \\sqrt{3N}',
    relatedAssetId: 'u3-cluster-celdas',
  }),
  question({
    id: 'b5-ci-amps',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Guía 2021 / Apunte U3',
    type: 'calculo',
    prompt: '¿Cuál es la relación C/I típica de un sistema celular FDMA y qué da con N = 7?',
    points: [
      kp('Seis interferentes cocanal en la primera corona', 'seis', '6 interferentes', 'primera corona'),
      kp('C/I = (1/6)(D/R)⁴ = (3N)²/6 (exponente 4)', 'cuarta', 'exponente 4', '3n'),
      kp('N = 7 ⇒ 73,5 ⇒ ≈ 18,7 dB', '18 7', '18 6', '73 5'),
      kp('Requisitos: AMPS 18 dB, D-AMPS 14 dB, CDMA 7 dB', '18 db', 'amps', '14 db'),
    ],
    modelAnswer:
      'Con 6 interferentes cocanal en la primera corona y exponente de propagación 4, C/I = (1/6)·(D/R)⁴ = (3N)²/6. Con N = 7: 441/6 = 73,5 ⇒ 18,66 dB, que cumple los 18 dB de AMPS (FDMA). D-AMPS pide 14 dB y CDMA ≈ 7 dB.',
    formulaLatex: '\\dfrac{C}{I} = \\dfrac{1}{6}\\left(\\dfrac{D}{R}\\right)^4 = \\dfrac{(3N)^2}{6}',
  }),
  question({
    id: 'b5-sectorizacion',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Apunte U3',
    type: 'calculo',
    prompt: '¿Cómo mejora la C/I la sectorización a 120° y a 60° con N = 7? ¿Qué se paga?',
    points: [
      kp('120°: quedan 2 interferentes', '2 interferentes', 'dos interferentes'),
      kp('S/I = 1/(Q⁻⁴ + (Q + 0,7)⁻⁴) ≈ 24,5 dB', '24 5'),
      kp('60°: queda 1 interferente (peor caso a D + 0,7R)', '60', 'un interferente', '1 interferente'),
      kp('Costo: menos eficiencia de trunking y más handovers', 'trunking', 'handover', 'eficiencia'),
    ],
    modelAnswer:
      'Con antenas de 120° cada sector ve solo 2 de los 6 interferentes: S/I = 1/(Q⁻⁴ + (Q + 0,7)⁻⁴) ≈ 24,5 dB con N = 7 (Q = 4,58). Con 60° queda uno solo, en el peor caso a D + 0,7R. Se paga con canales repartidos entre sectores (menor eficiencia de trunking) y más handovers entre sectores.',
    formulaLatex: '\\left.\\dfrac{S}{I}\\right|_{120^\\circ} = \\dfrac{1}{Q^{-4} + (Q+0{,}7)^{-4}}',
    relatedAssetId: 'u3-sectorizacion',
  }),
  question({
    id: 'b5-sector-n3',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Apunte U3',
    type: 'criterio',
    prompt: 'Querés AMPS con N = 3 para ganar capacidad: ¿qué sectorización necesitás?',
    points: [
      kp('N = 3 sin sectorizar no llega a 18 dB', 'n 3', 'no llega', 'no alcanza'),
      kp('Con 120° da 17,52 dB: todavía insuficiente', '17 5'),
      kp('Con 60° da 22,73 dB: cumple', '22 7', '60'),
      kp('Se gana capacidad (más canales por celda)', 'capacidad', 'mas canales'),
    ],
    modelAnswer:
      'Con N = 3 (Q = 3) la C/I omnidireccional queda muy por debajo de 18 dB. Sectorizando a 120° se llega a 17,52 dB, todavía por debajo del requisito AMPS; recién con 60° se obtienen 22,73 dB. Así se gana capacidad (cada celda tiene un tercio de los canales en vez de un séptimo) a cambio de más sectores y handovers.',
    relatedAssetId: 'u3-sectorizacion',
  }),
  question({
    id: 'b5-cdma',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Apunte U3 (págs. 13–15)',
    type: 'calculo',
    prompt: 'CDMA con B_ss = 12,5 MHz, 9600 bps y E_b/I₀ = 7 dB: ¿cuántos usuarios por celda?',
    points: [
      kp('G_p = B_ss/B_d ≈ 1302 (31,1 dB)', '1302', '31 1', 'ganancia de procesamiento'),
      kp('(C/I)_req = (E_b/I₀)/(1,5·G_p)', '1 5', 'eb/i0', 'eb i0'),
      kp('M = ⌊(1/(C/I))/1,5⌋ + 1 = 260 usuarios por celda', '260'),
      kp('Con sectores y actividad de voz: m = ⌊M·2·2,55⌋ ≈ 1326 (el apunte informa ≈ 1310)', '1326', '1310', '2 55'),
    ],
    modelAnswer:
      'G_p = 12,5·10⁶/9600 ≈ 1302 (31,1 dB). E_b/I₀ = 7 dB ≈ 5,01, así (C/I)_req = 5,01/(1,5·1302) ≈ 2,57·10⁻³. M = ⌊(1/(C/I))/1,5⌋ + 1 = 260 usuarios por celda. Con el factor 2·2,55 (sectorización y actividad de voz), m = ⌊260·5,1⌋ = 1326; el apunte informa ≈ 1310 por redondeos intermedios.',
    formulaLatex: 'G_p = \\dfrac{B_{ss}}{B_d},\\qquad M = \\left\\lfloor \\dfrac{1}{1{,}5\\,(C/I)} \\right\\rfloor + 1 = 260',
  }),
  question({
    id: 'b5-handover',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Apunte U3',
    type: 'teoria',
    prompt: 'Explicá el handover hard y soft y el margen Δ.',
    points: [
      kp('Hard: corta con la BS vieja y luego conecta a la nueva (FDMA/TDMA, GSM)', 'hard', 'duro', 'corta'),
      kp('Soft: conectado a dos BS a la vez (CDMA)', 'soft', 'suave', 'simultane', 'dos estaciones', 'dos bases'),
      kp('Δ = umbral de handover − umbral mínimo de recepción', 'δ', 'delta', 'histeresis', 'margen'),
      kp('Δ chico: ping-pong; Δ grande: llamada caída', 'ping pong', 'caida', 'se cae'),
    ],
    modelAnswer:
      'En el hard handover (FDMA/TDMA, GSM) el móvil libera el canal de la BS servidora y luego toma el de la vecina: "break before make". En el soft (CDMA) queda conectado a dos BS a la vez hasta que la primera cae bajo el umbral. El margen Δ = P_HO − P_mín define cuándo se dispara: si es chico hay handovers innecesarios (ping-pong); si es grande la señal cae antes de completar el traspaso y se pierde la llamada.',
    formulaLatex: '\\Delta = P_{r,HO} - P_{r,\\min}',
    relatedAssetId: 'u3-handover-delta',
  }),
  question({
    id: 'b5-interferencia',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Parcialito Clase 7',
    type: 'teoria',
    prompt: '¿Qué tipos de interferencia hay en telefonía celular y cómo se mitigan?',
    points: [
      kp('Cocanal: celdas de otros clústeres con el mismo canal', 'cocanal', 'co canal', 'mismo canal'),
      kp('Canal adyacente: canales contiguos mal filtrados', 'adyacente', 'contigu'),
      kp('Cocanal se mitiga con más D/R (mayor N) o sectorización', 'sectoriz', 'mayor n', 'mayor distancia', 'aumentar n'),
      kp('Adyacente se mitiga con filtrado, asignación no contigua y control de potencia', 'filtr', 'control de potencia', 'no contigu'),
    ],
    modelAnswer:
      'La interferencia cocanal la provocan celdas de otros clústeres que usan el mismo paquete de frecuencias; se reduce aumentando D/R (N mayor) o sectorizando. La de canal adyacente proviene de canales contiguos (intermodulación y filtrado imperfecto); se combate con buen filtrado, evitando asignar canales contiguos en la misma celda y con control de potencia.',
  }),
  question({
    id: 'b5-amps-usuarios',
    unit: 3,
    bolillaId: 5,
    sourceTag: 'Parcial 2022 #15',
    type: 'calculo',
    prompt: '¿Cómo calculás los usuarios por celda de un sistema AMPS?',
    points: [
      kp('Canales totales = B_t/B_c con canales de 30 kHz', '30 khz', '833', '416'),
      kp('Canales por celda = canales/N (N = 7)', 'n 7', 'por 7', 'entre 7', '59', '113'),
      kp('Tráfico ofrecido con Erlang B para el GoS', 'erlang', 'gos', 'grado de servicio'),
      kp('Usuarios = tráfico / tráfico por usuario (≈ 25 mErl)', '25 merl', 'trafico por usuario', '0 025', 'mili'),
    ],
    modelAnswer:
      'Se divide la banda por el canal de 30 kHz: con 25 MHz salen 833 canales (≈ 790 de tráfico) y con N = 7 ≈ 113 por celda; el motor, con 12,5 MHz por operador, da ⌊⌊12,5 MHz/30 kHz⌋/7⌋ = 59 canales enteros (el apunte redondea a 60). Con Erlang B al GoS de 1 % se obtiene el tráfico (≈ 106 Erl para 113 canales) y se divide por el tráfico por usuario (25 mErl): ≈ 4200 usuarios por celda.',
  }),
];

const B6: readonly OralQuestion[] = [
  question({
    id: 'b6-arquitectura-gsm',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Parcial 2017 #14 / Parcial 2022 #13 / Parcial 2025 #19',
    type: 'teoria',
    prompt: 'Dibujá y explicá el esquema modular de una red GSM.',
    points: [
      kp('MS + SIM y BTS (interfaz Um): parte radio', 'bts', 'estacion base'),
      kp('BSC: controla las BTS, handover y potencia (Abis)', 'bsc'),
      kp('MSC: conmutación y salida a la PSTN (interfaz A)', 'msc'),
      kp('Bases HLR, VLR, EIR y AUC', 'hlr', 'vlr', 'eir', 'auc'),
    ],
    modelAnswer:
      'El BSS tiene la MS (terminal + SIM), que habla por la interfaz Um con la BTS (transceptor de radio); varias BTS cuelgan por Abis de una BSC, que gestiona recursos de radio, handover y control de potencia. El NSS tiene la MSC, que conmuta las llamadas y sale a PSTN/Internet (interfaz A con la BSC), y las bases HLR, VLR, EIR y AUC.',
    relatedAssetId: 'u3-arquitectura-gsm',
  }),
  question({
    id: 'b6-bases-msc',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Parcial 2022 #12 / Parcial 2025 #18',
    type: 'teoria',
    prompt: '¿Qué bases de datos usa el MSC en GSM y qué guarda cada una?',
    points: [
      kp('HLR: abonados propios (datos permanentes, IMSI, ubicación)', 'hlr', 'abonados propios', 'locales', 'origen'),
      kp('VLR: visitantes en el área del MSC', 'vlr', 'visitante', 'roaming'),
      kp('EIR: identidad de equipos (IMEI, listas)', 'eir', 'imei'),
      kp('AUC: autenticación y cifrado (RAND, SRES, Kc)', 'auc', 'autentic'),
    ],
    modelAnswer:
      'HLR: registro de abonados propios con sus datos permanentes (IMSI, servicios, ubicación). VLR: copia temporal de los abonados que están visitando el área del MSC. EIR: lista blanca, gris y negra de IMEI para bloquear equipos robados. AUC: genera los tripletes RAND, SRES y Kc para autenticar y cifrar.',
  }),
  question({
    id: 'b6-gsm-acceso',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Guía 2021 / Parcial 2022 #14',
    type: 'criterio',
    prompt: 'En GSM, ¿usa solo TDMA, solo FDMA o TDD? ¿Quién mide el nivel de señal?',
    points: [
      kp('FDMA: portadoras de 200 kHz', '200 khz', '200'),
      kp('TDMA: 8 ranuras por portadora', '8 ranuras', '8 slots', 'ocho', '8 time'),
      kp('Dúplex FDD: 890–915 / 935–960 MHz, separados 45 MHz', 'fdd', '45 mhz', '890', '935'),
      kp('Las BTS miden y la BSC decide (no el MSC): "ninguna de las anteriores"', 'ninguna', 'bsc', 'bts'),
    ],
    modelAnswer:
      'GSM combina FDMA (portadoras de 200 kHz) con TDMA (8 ranuras por portadora) y duplexa por frecuencia (FDD): 890–915 MHz de subida y 935–960 MHz de bajada en GSM-900, con 45 MHz de separación. Por eso en el parcial la respuesta es "ninguna de las anteriores". El nivel lo miden las BTS y el móvil; la BSC decide handover y potencia; el MSC conmuta.',
  }),
  question({
    id: 'b6-generaciones',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Parcial 2017 #15 / Guía 2021 / Parcial 2025 #20',
    type: 'teoria',
    prompt: 'Armá el cuadro de generaciones de telefonía celular.',
    points: [
      kp('1G: AMPS analógico, FDMA, voz', 'amps', 'analog'),
      kp('2G: GSM / D-AMPS, TDMA + FDMA, voz digital y SMS (9,6 kbps)', 'gsm', 'sms', '9 6'),
      kp('3G: UMTS (WCDMA), datos e internet móvil', 'umts', 'wcdma', 'cdma'),
      kp('4G LTE (OFDMA + MIMO) y 5G NR (MIMO masivo, IoT)', 'lte', 'ofdma', 'mimo', '5g'),
    ],
    modelAnswer:
      '1G (70–80): AMPS analógico en FDMA, solo voz. 2G (90): GSM y D-AMPS en TDMA + FDMA, voz digital y SMS a 9,6 kbps; GPRS (2,5G, 115 kbps) y EDGE (2,75G, 384 kbps). 3G: UMTS con WCDMA, ≈ 2 Mbps, y HSPA. 4G: LTE con OFDMA + MIMO, 100 Mbps–1 Gbps. 5G: NR con MIMO masivo, 1–10 Gbps, IoT y baja latencia.',
  }),
  question({
    id: 'b6-lte',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Guía 2021',
    type: 'criterio',
    prompt: '¿Cuál afirmación es INCORRECTA sobre LTE?',
    points: [
      kp('OFDMA en el descendente y SC-FDMA en el ascendente (verdadera)', 'ofdma', 'sc fdma'),
      kp('Soporta MIMO (verdadera)', 'mimo'),
      kp('Arquitectura plana: eNodeB + EPC, sin BSC/RNC (verdadera)', 'plana', 'enodeb', 'epc', 'sin rnc', 'sin bsc'),
      kp('La falsa: handover < 2 ms; en realidad tarda decenas de ms', 'decenas', '2 ms', '30', '50 ms'),
    ],
    modelAnswer:
      'Son verdaderas: LTE usa OFDMA en el descendente (SC-FDMA en el ascendente), soporta MIMO y tiene arquitectura plana, donde desaparecen BSC/RNC y sus funciones pasan al eNodeB y al EPC. La incorrecta es "tiempos de handoff inferiores a 2 ms": el handover completo, con mediciones, decisión y ejecución, lleva del orden de decenas de ms (30–50 ms).',
  }),
  question({
    id: 'b6-campo-cercano',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Apunte U3 (Campo cercano)',
    type: 'calculo',
    prompt: '¿Dónde termina el campo cercano y por qué NFC funciona por acoplamiento inductivo?',
    points: [
      kp('r₀ = λ/(2π)', '2π', '2 pi', 'dos pi'),
      kp('kr = r/r₀: cercano < 0,5; transición 0,5–2; lejano > 2', 'transicion', 'campo lejano', 'lejana', '0 5'),
      kp('Un lazo genera campo H dominante con impedancia baja (< 377 Ω)', '377', 'impedancia', 'magnetic', 'lazo'),
      kp('NFC a 13,56 MHz: λ ≈ 22 m, r₀ ≈ 3,5 m: opera en campo cercano inductivo', '13 56', '3 5', 'inductiv'),
    ],
    modelAnswer:
      'El radio de transición es r₀ = λ/2π. Con kr = r/r₀, la región cercana es kr < 0,5, la transición 0,5–2 y la lejana kr > 2. En la cercana un lazo produce campo predominantemente magnético con impedancia de onda Z = Z₀·kr/√(1 + kr²) < 377 Ω (el dipolo, al revés, Z > 377 Ω). NFC trabaja a 13,56 MHz: λ ≈ 22,1 m y r₀ ≈ 3,5 m, así que a pocos cm está en pleno campo cercano y se acopla como un transformador.',
    formulaLatex: 'r_0 = \\dfrac{\\lambda}{2\\pi},\\qquad Z_{lazo} = Z_0\\,\\dfrac{kr}{\\sqrt{1+(kr)^2}}',
    relatedAssetId: 'u3-mapa-corto-alcance',
  }),
  question({
    id: 'b6-rfid',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Apunte U3 (Campo cercano)',
    type: 'teoria',
    prompt: '¿Cómo funciona un tag RFID pasivo y qué cambia entre LF/HF y UHF?',
    points: [
      kp('No tiene batería: se energiza con el campo del lector', 'sin bateria', 'pasivo', 'energiza', 'energia del lector'),
      kp('LF/HF: acoplamiento inductivo en campo cercano (cm)', 'inductiv', 'campo cercano', 'bobina'),
      kp('UHF: retrodispersión en campo lejano, varios metros', 'backscatter', 'retrodispers', 'campo lejano'),
      kp('Bandas: 125 kHz, 13,56 MHz y 860–960 MHz', '125 khz', '13 56', '860', '900', 'uhf'),
    ],
    modelAnswer:
      'El tag pasivo no tiene batería: el lector emite, el campo energiza el chip, el tag modula su carga y responde, y el lector extrae el dato (esquema half-duplex). En LF (125 kHz) y HF (13,56 MHz) el acoplamiento es inductivo, de campo cercano y alcance de cm; en UHF (860–960 MHz; en Argentina 915–928 MHz como secundario) responde por retrodispersión en campo lejano, a varios metros, ideal para portales de inventario.',
    relatedAssetId: 'u3-rfid-pasivo',
  }),
  question({
    id: 'b6-wpan',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Apunte U3 / IEEE 802.15',
    type: 'criterio',
    prompt: 'Compará Bluetooth y ZigBee: ¿cuál elegís para sensores con años de batería?',
    points: [
      kp('Ambos en 2,4 GHz ISM (WPAN IEEE 802.15)', '2 4 ghz', 'ism', '2400', '802 15'),
      kp('Bluetooth: piconet de 1 maestro + 7 esclavos, salto de frecuencia', 'piconet', 'maestro', 'master', 'esclav', 'salto de frecuencia', 'fhss'),
      kp('ZigBee: estrella, árbol y malla con coordinador/routers', 'malla', 'mesh', 'estrella', 'arbol', 'coordinador'),
      kp('ZigBee: bajo consumo y baja tasa (≤ 250 kbps): años de batería', 'bajo consumo', '250 kbps', 'anos'),
    ],
    modelAnswer:
      'Ambos son WPAN en la banda ISM de 2,4 GHz (en Argentina, a título secundario). Bluetooth (802.15.1) arma piconets de 1 maestro y 7 esclavos activos con salto de frecuencia en 79 canales de 1 MHz, 1–3 Mbps. ZigBee (802.15.4) admite estrella, árbol y malla con coordinador, routers FFD y hojas RFD, a ≤ 250 kbps y muy bajo consumo: es la elección para sensores que deben durar años con baterías.',
    relatedAssetId: 'u3-zigbee-topologias',
  }),
  question({
    id: 'b6-tipos-celda',
    unit: 3,
    bolillaId: 6,
    sourceTag: 'Apunte U3 / Parcialito Clase 7',
    type: 'teoria',
    prompt: 'Clasificá las celdas por tamaño y decí dónde usarías cada una.',
    points: [
      kp('Macro: hasta 20 km, zonas rurales y rutas', 'macro', '20 km'),
      kp('Mini: hasta 1,5 km, suburbano', 'mini', '1 5 km'),
      kp('Micro: hasta 0,5 km, centros urbanos', 'micro', '0 5 km', '500 m'),
      kp('Pico: menos de 250 m, interiores y alta densidad', 'pico', '250 m', 'interior'),
    ],
    modelAnswer:
      'Según el apunte: pico < 250 m (interiores, estadios, shoppings), micro < 0,5 km (centros urbanos densos), mini < 1,5 km (suburbios) y macro hasta 20 km (rural y rutas). Celdas más chicas permiten más reuso y capacidad por km², a costa de más estaciones base y más handovers.',
  }),
];

const B7: readonly OralQuestion[] = [
  question({
    id: 'b7-uit',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Antecedentes U4',
    type: 'regulacion',
    prompt: '¿Qué es la UIT, cuándo nace y cómo se organiza?',
    points: [
      kp('Nace en 1865 en París como Unión Telegráfica Internacional', '1865', 'telegrafica'),
      kp('Organismo especializado de la ONU con sede en Ginebra', 'onu', 'naciones unidas', 'ginebra'),
      kp('Sectores UIT-R (espectro y órbitas), UIT-T (normalización) y UIT-D (desarrollo)', 'uit r', 'uit t', 'uit d', 'radiocomunicaciones', 'normalizacion'),
      kp('Argentina pertenece a la Región 2 (Américas)', 'region 2', 'americas'),
    ],
    modelAnswer:
      'La UIT nació en 1865 en París como Unión Telegráfica Internacional, adoptó su nombre actual en 1932 y desde 1947 es organismo especializado de la ONU, con sede en Ginebra. Tiene tres sectores: UIT-R gestiona el espectro y las órbitas geoestacionarias con el Reglamento de Radiocomunicaciones; UIT-T normaliza las telecomunicaciones; UIT-D asiste al desarrollo. Argentina está en la Región 2 (Américas).',
  }),
  question({
    id: 'b7-iso-iec-ieee',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Antecedentes U4 / Pliego Paquete 5',
    type: 'regulacion',
    prompt: '¿Qué hacen ISO, IEC e IEEE y qué aporte clave tiene cada uno?',
    points: [
      kp('ISO (1947): federación de organismos nacionales de normalización', '1947', 'iso'),
      kp('ISO: modelo de referencia OSI de 7 capas', 'osi', '7 capas', 'siete capas'),
      kp('IEC (1906): normas eléctricas, Lord Kelvin, sistema Giorgi', 'iec', 'kelvin', 'giorgi', '1906'),
      kp('IEEE: familia 802 (802.3, 802.11, 802.15, 802.16)', 'ieee', '802'),
    ],
    modelAnswer:
      'ISO (1947, Ginebra) federa a los organismos nacionales de normalización y publicó en 1980 el modelo de referencia OSI de 7 capas. La IEC/CEI (1906, primer presidente Lord Kelvin) normaliza lo eléctrico y electrónico e impulsó el sistema Giorgi, antecedente del SI; con ISO publica normas conjuntas. El IEEE (1963, fusión de AIEE e IRE) es la asociación profesional que define la familia 802: Ethernet (802.3), Wi-Fi (802.11), WPAN (802.15) y WiMAX (802.16).',
  }),
  question({
    id: 'b7-dec764',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Decreto 764/2000',
    type: 'regulacion',
    prompt: '¿Qué aprueba el Decreto 764/2000?',
    points: [
      kp('Reglamento de Licencias (Anexo I)', 'licencia'),
      kp('Reglamento Nacional de Interconexión (Anexo II)', 'interconexion'),
      kp('Reglamento General del Servicio Universal (Anexo III)', 'servicio universal'),
      kp('Reglamento de Administración, Gestión y Control del Espectro (Anexo IV)', 'espectro'),
    ],
    modelAnswer:
      'El Decreto 764/2000 desregula integralmente las telecomunicaciones y aprueba cuatro reglamentos: Licencias para Servicios de Telecomunicaciones (Anexo I), Nacional de Interconexión (Anexo II), General del Servicio Universal (Anexo III) y sobre Administración, Gestión y Control del Espectro Radioeléctrico (Anexo IV). Sus ejes: competencia sin distorsiones, protección del usuario e interconexión obligatoria.',
  }),
  question({
    id: 'b7-enacom',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Decreto 267/2015',
    type: 'regulacion',
    prompt: '¿Qué es ENACOM y qué norma lo crea?',
    points: [
      kp('Lo crea el Decreto 267/2015 (diciembre 2015)', '267', '2015'),
      kp('Fusiona AFSCA (Ley 26.522) y AFTIC (Ley 27.078)', 'afsca', 'aftic'),
      kp('Es un ente autárquico y descentralizado', 'autarquic', 'descentraliz'),
      kp('Autoridad de aplicación convergente: espectro, licencias y control', 'autoridad de aplicacion', 'convergen', 'control'),
    ],
    modelAnswer:
      'El Ente Nacional de Comunicaciones lo crea el Decreto 267/2015 en diciembre de 2015, fusionando la AFSCA (Ley 26.522, audiovisual) y la AFTIC (Ley 27.078, Argentina Digital). Es un ente autárquico y descentralizado, autoridad de aplicación convergente: administra el espectro, otorga licencias y controla a los prestadores y los medios.',
  }),
  question({
    id: 'b7-reglamento-espectro',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Decreto 764/2000 (Anexo IV)',
    type: 'regulacion',
    prompt: '¿Qué principios establece el Reglamento de Administración del Espectro?',
    points: [
      kp('Recurso escaso, de dominio público y gestión indelegable del Estado', 'escaso', 'dominio publico', 'indelegable'),
      kp('Las autorizaciones son a título precario', 'precari'),
      kp('Se asigna según el cuadro de atribución argentino (art. 7)', 'cuadro de atribucion', 'cabfra', 'art 7', 'articulo 7'),
      kp('Vigencia de 5 años (art. 10) y poder de policía contra interferencias (art. 4.2)', '5 anos', 'cinco anos', 'poder de policia', 'interferencias perjudiciales'),
    ],
    modelAnswer:
      'El espectro es un recurso escaso y limitado de dominio público, cuya administración es indelegable del Estado; las autorizaciones se otorgan a título precario. Art. 4.1: planificación y autorizaciones; art. 4.2: poder de policía y control de interferencias perjudiciales; art. 7: las frecuencias se asignan según el cuadro de atribución vigente de la República Argentina; art. 10: la asignación dura cinco años, renovable; art. 18: registro y homologación de equipos.',
  }),
  question({
    id: 'b7-licencias',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Decreto 764/2000 (Anexo I)',
    type: 'regulacion',
    prompt: '¿Qué establece el Reglamento de Licencias?',
    points: [
      kp('Licencia Única de Servicios de Telecomunicaciones (art. 5)', 'licencia unica'),
      kp('Sin límite de tiempo, a demanda y en forma reglada', 'sin limite', 'a demanda', 'reglada'),
      kp('Obligaciones (art. 10): interconexión, privacidad y emergencias gratuitas', 'emergencia', 'privacidad', 'interconect'),
      kp('Libre elección de tecnología', 'tecnologia'),
    ],
    modelAnswer:
      'Crea la Licencia Única de Servicios de Telecomunicaciones (art. 5): habilita a prestar cualquier servicio, fijo o móvil, alámbrico o inalámbrico, en todo el país (excluye radiodifusión). Se otorga sin límite de tiempo, a demanda y en forma reglada. El art. 10 fija obligaciones: interconectarse, respetar la privacidad y dar acceso gratuito a las llamadas de emergencia. El prestador elige libremente la tecnología.',
  }),
  question({
    id: 'b7-interconexion',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Decreto 764/2000 (Anexo II)',
    type: 'regulacion',
    prompt: '¿Qué principios rigen la interconexión entre prestadores?',
    points: [
      kp('Precios orientados a costos', 'costo'),
      kp('Transparencia, igualdad, reciprocidad y no discriminación (art. 5)', 'no discrimin', 'transparen', 'reciproc', 'igualdad'),
      kp('Facilidades esenciales (art. 18.2): la negativa se somete a la autoridad', 'facilidades esenciales', '18 2'),
      kp('Interconexión obligatoria, interoperabilidad y coubicación', 'obligatori', 'interoperab', 'coubicacion'),
    ],
    modelAnswer:
      'El Reglamento Nacional de Interconexión fija como objetivos (art. 5) la orientación a costos, la transparencia, la igualdad, la reciprocidad y la no discriminación. La interconexión es obligatoria, con arquitecturas abiertas e interoperabilidad; el art. 18.2 define las facilidades esenciales y permite someter una negativa a la autoridad. También regula la coubicación y limita al prestador dominante.',
  }),
  question({
    id: 'b7-historia',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Antecedentes U4',
    type: 'regulacion',
    prompt: 'Resumí la evolución regulatoria argentina hasta el Decreto 764/2000.',
    points: [
      kp('Ley 19.798 (1972) y monopolio estatal de ENTel', '19798', '19 798', 'entel'),
      kp('Privatización: Decretos 731/89 y 62/90 (Telecom y Telefónica)', 'privatiz', '731', 'telecom', 'telefonica'),
      kp('Decreto 264/98: plan de liberalización', '264', 'liberaliz'),
      kp('Apertura total en noviembre de 2000 con el Decreto 764/2000', '764', 'apertura', 'noviembre'),
    ],
    modelAnswer:
      'La Ley 19.798 (1972) dio el marco con ENTel como prestador estatal monopólico. El Decreto 1842/87 inició la desregulación; los Decretos 731/89 y 62/90 privatizaron ENTel en dos licenciatarias regionales (Telecom al norte, Telefónica al sur) con exclusividad temporal. El Decreto 264/98 fijó la liberalización con competencia limitada, y en noviembre de 2000 llegó la apertura plena con el Decreto 764/2000.',
  }),
  question({
    id: 'b7-servicio-universal',
    unit: 4,
    bolillaId: 7,
    sourceTag: 'Decreto 764/2000 (Anexo III)',
    type: 'regulacion',
    prompt: '¿Qué garantiza el Reglamento General del Servicio Universal?',
    points: [
      kp('Acceso equitativo a los servicios', 'equitativ', 'acceso'),
      kp('Independiente de la ubicación geográfica', 'ubicacion', 'geografic'),
      kp('Atiende zonas no rentables', 'no rentable', 'rentab'),
      kp('Atiende a grupos vulnerables (condición socioeconómica)', 'vulnerable', 'socioeconomic'),
    ],
    modelAnswer:
      'Garantiza el acceso equitativo a los servicios de telecomunicaciones con independencia de la ubicación geográfica y de la condición socioeconómica: cubre zonas no rentables (parajes rurales o de frontera) y grupos vulnerables, es decir, lo que el mercado por sí solo no atiende.',
  }),
];

const B8: readonly OralQuestion[] = [
  question({
    id: 'b8-lectura-cabfra',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016',
    type: 'regulacion',
    prompt: '¿Cómo se lee el CABFRA? Explicá la Hoja 1 y la Hoja 2.',
    points: [
      kp('H1: columna UIT Región 2 y columna República Argentina; manda la argentina', 'republica argentina', 'columna argentina', 'columna derecha'),
      kp('MAYÚSCULAS: servicio primario', 'mayuscula', 'primari'),
      kp('minúsculas: servicio secundario', 'minuscula', 'secundari'),
      kp('El conector C# lleva a la H2 con el detalle normativo (resoluciones, sistemas)', 'hoja 2', 'h2', 'conector', 'resolucion'),
    ],
    modelAnswer:
      'La Hoja 1 tiene dos columnas: la atribución de la UIT para la Región 2 y la de la República Argentina, que es la que manda. Los servicios en MAYÚSCULAS son primarios y los en minúsculas, secundarios; "(NO ATRIBUIDA)" significa que no se puede operar. Cada fila tiene un conector (C25E, C32, C57…) que remite a la Hoja 2, con el detalle nacional: sistemas habilitados (SBP, SEE, SCMA…), resoluciones SC/CNC/ENACOM y notas.',
  }),
  question({
    id: 'b8-primario-secundario',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 / RR UIT 5.28–5.31',
    type: 'regulacion',
    prompt: '¿Qué derechos y obligaciones tiene un servicio secundario frente a uno primario?',
    points: [
      kp('No debe causar interferencia perjudicial a los primarios', 'no causar', 'no debe causar', 'no interferir', 'no puede interferir'),
      kp('No puede reclamar protección frente a los primarios', 'proteccion'),
      kp('Vale también para primarios asignados en el futuro', 'futur', 'posterior'),
      kp('Sí puede reclamar frente a otros secundarios asignados después', 'otros secundarios', 'entre secundarios'),
    ],
    modelAnswer:
      'Según el RR (5.28–5.31), un servicio secundario no debe causar interferencia perjudicial a estaciones de servicios primarios, ya asignadas o que se asignen en el futuro, y no puede reclamar protección contra ellas. Sí puede reclamar protección frente a estaciones del mismo u otro servicio secundario asignadas después. Si interfiere, debe cesar o mitigar.',
  }),
  question({
    id: 'b8-c25e',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 (C25E)',
    type: 'regulacion',
    prompt: 'Banda 698–806 MHz (C25E): compará la columna UIT con la argentina.',
    points: [
      kp('La UIT Región 2 incluye radiodifusión (y móvil) como primarios', 'radiodifusion'),
      kp('Argentina atribuye solo MÓVIL TERRESTRE primario', 'movil terrestre'),
      kp('Uso: SCMA / 4G LTE (banda 28, plan APT 700)', 'scma', 'lte', '4g', 'apt'),
      kp('Es el dividendo digital liberado por la TV', 'dividendo digital'),
    ],
    modelAnswer:
      'En la columna UIT Región 2, 698–806 MHz tiene MÓVIL y RADIODIFUSIÓN primarios (y fijo secundario), pero la columna argentina solo atribuye MÓVIL TERRESTRE. La H2 la destina al Servicio de Comunicaciones Móviles Avanzadas (SCMA): 4G LTE en la banda 28 del plan APT 700, el dividendo digital que liberó la televisión. Dos operadores SCMA son coprimarios y deben coordinar.',
  }),
  question({
    id: 'b8-c32',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 (C32)',
    type: 'regulacion',
    prompt: 'Un equipo Wi-Fi en 2,4 GHz interfiere un radioenlace fijo: ¿qué dice el CABFRA?',
    points: [
      kp('En Argentina 2400–2483,5 MHz es FIJO primario', 'fijo'),
      kp('Wi-Fi/Bluetooth operan como sistemas de baja potencia secundarios (H2)', 'baja potencia', 'sbp', 'wi fi', 'wifi', 'bluetooth'),
      kp('Debe cesar la interferencia y no tiene derecho a protección', 'cese', 'cesar', 'sin proteccion', 'no reclam'),
      kp('La UIT agrega móvil y radiolocalización, que Argentina no atribuye', 'radiolocalizacion', 'movil'),
    ],
    modelAnswer:
      'En la columna argentina, 2400–2450 MHz es FIJO primario con aficionados por satélite secundario, y 2450–2483,5 MHz solo FIJO; la UIT agrega MÓVIL y RADIOLOCALIZACIÓN que el país no atribuye. Wi-Fi, Bluetooth y ZigBee operan como Sistemas de Baja Potencia (SBP) secundarios según la H2: si interfieren al radioenlace FIJO deben cesar o mitigar, y no pueden reclamar protección.',
  }),
  question({
    id: 'b8-banda-c',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 (C35 / C38)',
    type: 'regulacion',
    prompt: '¿Cómo atribuye Argentina la banda C satelital?',
    points: [
      kp('Descendente 3700–4200 MHz', '3700', '4200', '4 ghz'),
      kp('Ascendente 5925–6425 MHz', '5925', '6425', '6 ghz'),
      kp('FIJO POR SATÉLITE primario', 'fijo por satelite'),
      kp('El fijo terrestre queda secundario para proteger las estaciones terrenas', 'secundari', 'proteger', 'estaciones terrenas'),
    ],
    modelAnswer:
      'La banda C baja en 3700–4200 MHz (C35, espacio-Tierra) y sube en 5925–6425 MHz (C38, Tierra-espacio): el ascendente usa la frecuencia más alta. En ambas la columna argentina pone FIJO POR SATÉLITE como primario y el fijo terrestre en minúsculas (secundario), para proteger a las estaciones terrenas, mientras que la UIT los tiene coprimarios.',
  }),
  question({
    id: 'b8-ku',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 (C44 / C46) / Telepuerto 602',
    type: 'regulacion',
    prompt: '¿En qué bandas Ku trabaja el Telepuerto 602 y qué atribuye Argentina?',
    points: [
      kp('Descendente 11,7–12,2 GHz', '11 7', '12 2'),
      kp('Ascendente 14–14,5 GHz', '14 5'),
      kp('Ambas solo FIJO POR SATÉLITE en la columna argentina', 'fijo por satelite', 'solo', 'unicamente'),
      kp('VSAT hacia ARSAT', 'vsat', 'arsat'),
    ],
    modelAnswer:
      'El Telepuerto sube en 14–14,5 GHz (C46, Tierra-espacio) y baja en 11,7–12,2 GHz (C44, espacio-Tierra), con VSAT apuntadas a ARSAT. En ambas sub-bandas la columna argentina atribuye únicamente el FIJO POR SATÉLITE; la UIT agrega radionavegación, fijo y móvil en parte de la banda, que en Argentina no están atribuidos. Por la lluvia en Ku se usa ACM.',
  }),
  question({
    id: 'b8-c45',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 (C45)',
    type: 'criterio',
    prompt: 'Un radar en 13,75–14 GHz interfiere el ascendente satelital y alega ser primario: ¿qué resolvés?',
    points: [
      kp('En la UIT la radiolocalización es primaria', 'uit'),
      kp('En Argentina la radiolocalización es secundaria (minúsculas)', 'secundari', 'minuscula'),
      kp('El FIJO POR SATÉLITE (Tierra-espacio) es primario', 'fijo por satelite', 'tierra espacio'),
      kp('Veredicto: cese inmediato y reclamo improcedente', 'cese', 'cesar', 'mitig', 'improcedente'),
    ],
    modelAnswer:
      'Es la trampa clásica: en la columna UIT la RADIOLOCALIZACIÓN es primaria, pero en la columna argentina figura en minúsculas, secundaria frente al FIJO POR SATÉLITE (Tierra-espacio), que es primario. Manda la columna argentina: el radar debe cesar o mitigar la interferencia de inmediato y su reclamo de protección es improcedente.',
  }),
  question({
    id: 'b8-c57',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 (C57)',
    type: 'regulacion',
    prompt: '¿Qué pasa en Argentina entre 55,78 y 66 GHz?',
    points: [
      kp('55,78–57 y 64–66 GHz: NO ATRIBUIDAS (operar está prohibido)', 'no atribuida', 'sin atribucion', 'prohibid'),
      kp('57–64 GHz: FIJO y MÓVIL', '57', '64'),
      kp('Uso: WiGig (IEEE 802.11ad) / SIALBA compartido', 'wigig', '802 11ad', 'sialba'),
      kp('La absorción del oxígeno a 60 GHz limita el alcance y favorece el reuso', 'oxigeno', 'absorcion'),
    ],
    modelAnswer:
      'La columna argentina deja NO ATRIBUIDAS las sub-bandas 55,78–57 GHz y 64–66 GHz, aunque la UIT les atribuya servicios: ahí no se puede operar (art. 7 del Reglamento de Espectro). Entre 57 y 64 GHz atribuye FIJO y MÓVIL, con SIALBA compartido (WiGig, 802.11ad). A 60 GHz la absorción del oxígeno acorta el alcance, lo que favorece el reuso de frecuencias.',
  }),
  question({
    id: 'b8-ism-900',
    unit: 4,
    bolillaId: 8,
    sourceTag: 'CABFRA 2016 (C26)',
    type: 'regulacion',
    prompt: 'Banda 902–928 MHz (C26): ¿qué categoría tiene el móvil en cada sub-banda?',
    points: [
      kp('FIJO primario en toda la banda', 'fijo'),
      kp('MÓVIL primario solo en 905–915 MHz', '905', '915'),
      kp('MÓVIL secundario en 902–905 y 915–928 MHz', '902', '928', 'secundari'),
      kp('SEE, SIALBA y SBP (LoRa, RFID UHF) son secundarios: ser ISM no da protección', 'see', 'sialba', 'sbp', 'lora', 'rfid', 'ism'),
    ],
    modelAnswer:
      'En la columna argentina el FIJO es primario en 902–928 MHz; el MÓVIL es primario solo en 905–915 MHz y secundario en 902–905 y 915–928 MHz (en la UIT el móvil es siempre secundario). La H2 habilita SEE, SIALBA y Sistemas de Baja Potencia (LoRa, RFID UHF) como secundarios: que sea banda ISM no les da derecho a protección frente al FIJO.',
  }),
];

export const ORAL_EXAM_QUESTIONS: readonly OralQuestion[] = [...B1, ...B2, ...B3, ...B4, ...B5, ...B6, ...B7, ...B8];

export function findOralQuestion(id: string): OralQuestion | undefined {
  return ORAL_EXAM_QUESTIONS.find((q) => q.id === id);
}

export function findBolilla(id: number): Bolilla | undefined {
  return EXAM_BOLILLAS.find((b) => b.id === id);
}

export const ORAL_QUESTION_TYPE_LABELS: Readonly<Record<OralQuestionType, string>> = {
  teoria: 'Teoría',
  calculo: 'Cálculo',
  criterio: 'Criterio',
  regulacion: 'Regulación',
};

/** Cantidad de preguntas por bolilla en una mesa (2 bolillas × 2 = 4 preguntas). */
export const QUESTIONS_PER_BOLILLA = 2;

// ─── Pizarrones mudos (viewBox 0 0 640 360) ─────────────────────────────────

export const BLIND_BOARD_VIEWBOX = { width: 640, height: 360 } as const;

export const BLIND_BOARDS: readonly BlindBoardDiagram[] = [
  {
    id: 'board-ionosfera',
    unit: 1,
    title: 'Capas ionosféricas y salto HF',
    subtitle: 'Unidad 1 — Bolilla 1',
    kind: 'ionosphere-hf',
    hotspots: [
      { id: 'iono-d', markerNumber: 1, label: 'Capa D (50–90 km)', x: 40, y: 262, description: 'Capa más baja: no refleja, absorbe HF de día (sobre todo bajo 10 MHz) y casi desaparece de noche.', examCue: '"La D me fija la LUF: de día absorbe y por eso subo de frecuencia."' },
      { id: 'iono-e', markerNumber: 2, label: 'Capa E (90–140 km)', x: 40, y: 212, description: 'Refleja con eficiencia moderada, de día y de noche; saltos de hasta ≈ 2000 km.', examCue: '"La E refleja, pero con menos densidad que la F2: saltos más cortos."' },
      { id: 'iono-f1', markerNumber: 3, label: 'Capa F1 (140–210 km)', x: 40, y: 162, description: 'Existe solo de día; de noche se fusiona con la F2.', examCue: '"De noche la F1 se une a la F2: por eso cambia la MUF entre día y noche."' },
      { id: 'iono-f2', markerNumber: 4, label: 'Capa F2 (210–500 km)', x: 40, y: 92, description: 'Máxima densidad electrónica: responsable de los saltos largos (3000–4000 km).', examCue: '"La F2 es la capa con mayor injerencia en HF: MUF = f_c / cos θᵢ."' },
      { id: 'iono-salto', markerNumber: 5, label: 'Ángulo θᵢ y distancia de salto', x: 150, y: 300, description: 'El rayo sale con ángulo θᵢ respecto de la vertical y vuelve a 2·h_v·tan θᵢ; entre la onda de superficie y el retorno queda la zona de silencio.', examCue: '"Salto = 2·h_v·tan θᵢ con h_v ≈ 300 km; más rasante, más lejos."' },
      { id: 'iono-perfora', markerNumber: 6, label: 'Perforación (f > MUF)', x: 318, y: 26, description: 'Si la frecuencia supera la MUF para ese ángulo, el rayo atraviesa la ionosfera y se pierde.', examCue: '"Por encima de la MUF perfora: por eso opero en la FOT = 0,85·MUF."' },
    ],
  },
  {
    id: 'board-fresnel',
    unit: 1,
    title: 'Perfil de radioenlace LOS con abultamiento y Fresnel',
    subtitle: 'Unidad 1 — Bolilla 2',
    kind: 'fresnel-link',
    hotspots: [
      { id: 'fr-tx', markerNumber: 1, label: 'Antena TX (altura h₁)', x: 36, y: 140, description: 'Antena transmisora sobre su torre; su altura se dimensiona para despejar el punto crítico.', examCue: '"La altura de torre sale de h_obs + Z(K) + fracción de R₁, más 50 % de margen."' },
      { id: 'fr-rx', markerNumber: 2, label: 'Antena RX (altura h₂)', x: 604, y: 160, description: 'Antena receptora; en diversidad se agrega otra a Δh = λd/(4h) de distancia vertical.', examCue: '"En RX pongo la diversidad: Δh = λ·d/(4·h), 7,35 m en el parcial."' },
      { id: 'fr-r1', markerNumber: 3, label: 'Primera zona de Fresnel (R₁)', x: 320, y: 84, description: 'Elipsoide donde viaja la mayor parte de la energía; R₁ = √(λd₁d₂/d), máximo a mitad del trayecto.', examCue: '"R₁ = √(λ·d₁·d₂/d): 22,36 m a 7,5 GHz y 50 km."' },
      { id: 'fr-abultamiento', markerNumber: 4, label: 'Abultamiento terrestre Z(K)', x: 178, y: 292, description: 'Elevación de la Tierra ficticia bajo el haz: Z(K) = d₁d₂/(2Ka₀), con a₀ = 6370 km.', examCue: '"Z(4/3) = 36,8 m y Z(4/5) = 61,3 m a mitad de 50 km."' },
      { id: 'fr-obstaculo', markerNumber: 5, label: 'Obstáculo crítico', x: 320, y: 236, description: 'Punto del perfil más cercano al haz: allí se verifica el despejamiento.', examCue: '"Verifico en el obstáculo crítico, sumando su altura al abultamiento."' },
      { id: 'fr-despejamiento', markerNumber: 6, label: 'Despejamiento: 100 % R₁ (K = 4/3) / 30 % R₁ (K = 4/5)', x: 372, y: 178, description: 'Criterio UIT: liberar el 100 % de R₁ con K = 4/3 y al menos el 30 % con K = 4/5; manda el peor caso.', examCue: '"Peor caso K = 4/5 con 30 % de R₁: 68,03 m sobre el obstáculo."' },
    ],
  },
  {
    id: 'board-satelite',
    unit: 2,
    title: 'Cadena de enlace satelital y G/T',
    subtitle: 'Unidad 2 — Bolillas 3 y 4',
    kind: 'sat-link-gt',
    hotspots: [
      { id: 'sat-hpa', markerNumber: 1, label: 'HPA con back-off (OBO)', x: 64, y: 318, description: 'Amplificador de potencia de la estación terrena; en FDMA multiportadora se lo opera con back-off para limitar la intermodulación.', examCue: '"PIRE = P_HPA − L_guía + G_T; con FDMA bajo el HPA 3–10 dB por la IM."' },
      { id: 'sat-antena', markerNumber: 2, label: 'Antena offset (η ≈ 0,85) apuntada en Az/El', x: 150, y: 236, description: 'Reflector offset sin bloqueo del alimentador, apuntado con los look angles al GEO.', examCue: '"Offset η ≈ 0,85 contra 0,55 del foco centrado; G = η·4πA/λ²."' },
      { id: 'sat-lluvia', markerNumber: 3, label: 'Atenuación atmosférica y por lluvia (h_r)', x: 214, y: 150, description: 'Gases y lluvia hasta la altura de lluvia h_r: A = γ·L_s·r₀,₀₁, crece mucho en Ku/Ka.', examCue: '"La lluvia atenúa y además sube la temperatura de ruido: doble castigo en bajada."' },
      { id: 'sat-transpondedor', markerNumber: 4, label: 'Transpondedor GEO (35 786 km)', x: 320, y: 46, description: 'Recibe el ascendente, traslada la frecuencia y amplifica hacia el descendente (por ejemplo 14 → 12 GHz en Ku).', examCue: '"GEO a 35 786 km: A₀ ≈ 206,5 dB a 14 GHz y RTT = 4h/c ≈ 477 ms."' },
      { id: 'sat-lna', markerNumber: 5, label: 'LNA/LNB con T_e en el receptor', x: 580, y: 318, description: 'Primer amplificador de bajo ruido: su temperatura equivalente T_e = 290·(F − 1) pesa en T_s.', examCue: '"El LNA va pegado a la antena: cada dB de guía antes del LNA suma ruido."' },
      { id: 'sat-gt', markerNumber: 6, label: 'Cascada T_s y figura de mérito G/T', x: 470, y: 330, description: 'T_s = T_A/L + 290·(1 − 1/L) + T_e; G/T = G − pérdidas − 10·log T_s.', examCue: '"Cátedra: T_s ≈ 578,6 K y G/T = 8,87 dB/K ⇒ C/N₀ ≈ 103,5 dB-Hz."' },
    ],
  },
  {
    id: 'board-celular',
    unit: 3,
    title: 'Clúster N = 7, sectorización 120° y handover',
    subtitle: 'Unidad 3 — Bolilla 5',
    kind: 'cellular-cluster',
    hotspots: [
      { id: 'cel-servidora', markerNumber: 1, label: 'Celda servidora (radio R)', x: 210, y: 198, description: 'Celda central del clúster: su radio R y el N del clúster fijan la distancia de reuso.', examCue: '"Q = D/R = √(3N): con N = 7, Q ≈ 4,58."' },
      { id: 'cel-interferente', markerNumber: 2, label: 'Primera corona: 6 interferentes cocanal', x: 300, y: 76, description: 'Seis celdas de clústeres vecinos usan el mismo canal: C/I = (1/6)(D/R)⁴.', examCue: '"Con 6 interferentes y exponente 4, N = 7 da 18,7 dB ≥ 18 dB de AMPS."' },
      { id: 'cel-distancia', markerNumber: 3, label: 'Distancia de reuso D = √(3N)·R', x: 277, y: 193, description: 'Separación entre centros de celdas cocanal.', examCue: '"D crece con √N: más N, menos interferencia y menos capacidad."' },
      { id: 'cel-sector', markerNumber: 4, label: 'Sector de 120° (2 interferentes)', x: 210, y: 164, description: 'Con antenas sectoriales de 120° el sector solo ve 2 de los 6 interferentes.', examCue: '"120°: S/I ≈ 24,5 dB con N = 7; con N = 3 hace falta 60°."' },
      { id: 'cel-handover', markerNumber: 5, label: 'Frontera de handover con histéresis Δ', x: 520, y: 92, description: 'Zona donde se dispara el traspaso: el margen Δ entre umbral de handover y umbral mínimo evita el ping-pong.', examCue: '"Δ chico: ping-pong; Δ grande: se cae la llamada."' },
      { id: 'cel-vecina', markerNumber: 6, label: 'BS vecina (destino del handover)', x: 600, y: 238, description: 'Estación base adyacente, a D = √3·R de la servidora: recibe la llamada.', examCue: '"En soft handover (CDMA) el móvil habla con ambas BS a la vez."' },
    ],
  },
  {
    id: 'board-cabfra',
    unit: 4,
    title: 'Anatomía de la Hoja 1 y la Hoja 2 del CABFRA',
    subtitle: 'Unidad 4 — Bolilla 8',
    kind: 'cabfra-sheets',
    hotspots: [
      { id: 'cab-uit', markerNumber: 1, label: 'Columna UIT Región 2', x: 104, y: 56, description: 'Atribución internacional del Reglamento de Radiocomunicaciones para las Américas: es referencia, no habilita.', examCue: '"Que la UIT atribuya un servicio no me habilita a operar en Argentina."' },
      { id: 'cab-argentina', markerNumber: 2, label: 'Columna República Argentina', x: 246, y: 56, description: 'Atribución nacional: es la que manda para asignar frecuencias (art. 7 del Reglamento de Espectro).', examCue: '"Siempre leo la columna derecha: 698–806 MHz es solo MÓVIL TERRESTRE."' },
      { id: 'cab-primario', markerNumber: 3, label: 'Servicio en MAYÚSCULAS = primario', x: 300, y: 118, description: 'Servicio primario: tiene derecho a protección frente a los secundarios.', examCue: '"MAYÚSCULAS = primario: como el FIJO en 2,4 GHz."' },
      { id: 'cab-secundario', markerNumber: 4, label: 'Servicio en minúsculas = secundario', x: 300, y: 170, description: 'Servicio secundario: no causa interferencia ni reclama protección frente a primarios.', examCue: '"minúsculas = secundario: la radiolocalización en 13,75–14 GHz debe cesar."' },
      { id: 'cab-conector', markerNumber: 5, label: 'Conector de hoja C#', x: 340, y: 302, description: 'Identificador (C25E, C32, C57…) que vincula la fila de la H1 con su detalle en la H2.', examCue: '"El conector me lleva de la H1 a la H2: C32 es la banda de 2,4 GHz."' },
      { id: 'cab-h2', markerNumber: 6, label: 'Detalle H2: sistemas, T10 y resoluciones ENACOM', x: 500, y: 196, description: 'La Hoja 2 lista los sistemas habilitados (SBP, SEE, SCMA…), notas nacionales y resoluciones SC/CNC/ENACOM.', examCue: '"En la H2 encuentro que Wi-Fi es SBP secundario (15ENACOM16)."' },
    ],
  },
];

export function findBlindBoard(id: string): BlindBoardDiagram | undefined {
  return BLIND_BOARDS.find((b) => b.id === id);
}

// ─── Misiones ───────────────────────────────────────────────────────────────

export type OralSection = 'tribunal' | 'board' | 'bank';

/** Defensa de una pregunta evaluada (en la mesa o en el banco). */
export interface OralDefenseAttempt {
  readonly questionId: string;
  /** La respuesta tenía texto (escrito o dictado). */
  readonly hasResponse: boolean;
  /** Parte de la respuesta llegó por dictado de voz. */
  readonly usedVoice: boolean;
  readonly selfCheckedCount: number;
  readonly coveragePercent: number;
}

export interface OralSimulatorState {
  /** Pestaña que enfoca el escenario cargado desde una misión. */
  readonly focus: OralSection;
  /** Promedio (%) de cada mesa completada. */
  readonly tribunalAverages: readonly number[];
  /** Pizarrones resueltos al 100 % en un intento. */
  readonly clearedBoardIds: readonly string[];
  /** Preguntas del banco practicadas y evaluadas. */
  readonly drilledQuestionIds: readonly string[];
  readonly defenses: readonly OralDefenseAttempt[];
}

export function initialOralState(focus: OralSection = 'tribunal'): OralSimulatorState {
  return { focus, tribunalAverages: [], clearedBoardIds: [], drilledQuestionIds: [], defenses: [] };
}

const SECTION_RESET: Readonly<Record<OralSection, Partial<OralSimulatorState>>> = {
  tribunal: { tribunalAverages: [] },
  board: { clearedBoardIds: [] },
  bank: { drilledQuestionIds: [], defenses: [] },
};

export function resetOralSection(state: OralSimulatorState, section: OralSection): OralSimulatorState {
  return { ...state, ...SECTION_RESET[section], focus: section };
}

export const ORAL_MISSION_MIN_BOARDS = 2;
export const ORAL_MISSION_MIN_DRILLS = 4;
export const ORAL_MISSION_MIN_DRILL_UNITS = 2;

/** Unidades distintas cubiertas por las preguntas practicadas en el banco. */
export function drilledUnits(state: OralSimulatorState): readonly ExamUnit[] {
  const units = new Set<ExamUnit>();
  for (const id of state.drilledQuestionIds) {
    const q = findOralQuestion(id);
    if (q) units.add(q.unit);
  }
  return [...units];
}

/** Defensa sólida: respuesta propia + autoevaluación de puntos clave, o cobertura ≥ 80 %. */
export function isStrongDefense(attempt: OralDefenseAttempt): boolean {
  return (attempt.hasResponse && attempt.selfCheckedCount > 0) || attempt.coveragePercent >= PROMOTION_THRESHOLD_PERCENT;
}

export const ORAL_MISSIONS: readonly Mission<OralSimulatorState>[] = [
  {
    id: 'oral-tribunal-pass',
    title: 'Aprobar la mesa del tribunal',
    briefing: `Sorteá 2 bolillas y completá una mesa oral de 4 preguntas con promedio ≥ ${PASS_THRESHOLD_PERCENT} % (APROBADO o PROMOCIONADO).`,
    hint: 'Nombrá cada punto clave con sus palabras técnicas y marcá en la autoevaluación los matices que dijiste con otras palabras.',
    points: LAB_MISSION_POINTS,
    startState: () => initialOralState('tribunal'),
    isAccomplished: (s) => s.tribunalAverages.some((p) => p >= PASS_THRESHOLD_PERCENT),
  },
  {
    id: 'oral-blind-board-clear',
    title: 'Pizarrón mudo sin errores',
    briefing: `Resolvé correctamente todos los marcadores de al menos ${ORAL_MISSION_MIN_BOARDS} pizarrones mudos distintos.`,
    hint: 'Empezá por lo que se ve: antenas y torres, después las capas o zonas y al final los criterios.',
    points: LAB_MISSION_POINTS,
    startState: () => initialOralState('board'),
    isAccomplished: (s) => s.clearedBoardIds.length >= ORAL_MISSION_MIN_BOARDS,
  },
  {
    id: 'oral-bank-drill',
    title: 'Entrenamiento con el Banco Real',
    briefing: `Practicá y evaluá al menos ${ORAL_MISSION_MIN_DRILLS} preguntas del Banco Real 2017–2025 de al menos ${ORAL_MISSION_MIN_DRILL_UNITS} unidades distintas.`,
    hint: 'Filtrá por unidad y alterná: por ejemplo dos de U1 y dos de U4.',
    points: LAB_MISSION_POINTS,
    startState: () => initialOralState('bank'),
    isAccomplished: (s) => s.drilledQuestionIds.length >= ORAL_MISSION_MIN_DRILLS && drilledUnits(s).length >= ORAL_MISSION_MIN_DRILL_UNITS,
  },
  {
    id: 'oral-voice-or-defense',
    title: 'Defensa oral completa',
    briefing: `Defendé una pregunta combinando una respuesta redactada o dictada por voz con la autoevaluación de sus puntos clave, o alcanzá ≥ ${PROMOTION_THRESHOLD_PERCENT} % en una defensa.`,
    hint: 'Después de evaluar, tildá en la autoevaluación los puntos que defendiste con otras palabras.',
    points: LAB_MISSION_POINTS,
    startState: () => initialOralState('bank'),
    isAccomplished: (s) => s.defenses.some(isStrongDefense),
  },
];

export const ORAL_MISSION_IDS: readonly string[] = ORAL_MISSIONS.map((m) => m.id);
