# Comunicaciones-Inalambricas

## Operación Espectro — FIE

Juego educativo y laboratorio visual para la materia **Sistemas de Comunicaciones Inalámbricas** (FIE, 5.º año).
Combina un motor físico verificado contra los parciales 2017 / 2022 / 2025, un explorador animado de
satélites y antenas, una galería con las figuras reales de los apuntes de cátedra y un desafío de criterio
técnico estilo examen oral. Cierra con un **Simulador de Examen Oral Final** (Módulo 8): mesa de 2 bolillas,
pizarrones mudos y el Banco Real 2017–2025.

### Stack

| Capa | Tecnología |
|---|---|
| Build / dev server | Vite 8 |
| UI | React 19 + TypeScript (`strict: true`) |
| Estilos | Tailwind CSS v4 (`@tailwindcss/vite`) |
| Fórmulas | KaTeX (componente `<MathFormula tex="..." />`) |
| Íconos | lucide-react |
| Tests | Vitest + Testing Library (`react`, `jest-dom`, `user-event`) + jsdom |
| Lint | ESLint 9 (flat config) + typescript-eslint + react-hooks |
| Curación de figuras | Python 3.11 + PyMuPDF (`fitz`) + Pillow |

### Comandos

```bash
npm install            # instala dependencias
npm run dev            # servidor de desarrollo (http://localhost:5173)
npm run build          # typecheck + build de producción en dist/
npm run lint           # ESLint sobre todo el repo
npm run typecheck      # tsc --noEmit (strict)
npm test               # vitest run (dominio + UI)
npm run extract-assets # regenera public/course-assets/ y src/data/courseAssets.ts
npm run test:py        # tests unitarios del pipeline Python
```

`extract-assets` lee **solo en lectura** los apuntes del curso. Por defecto busca la carpeta padre del repo
(`..`); se puede cambiar con `--source-root <ruta>` o la variable de entorno `COURSE_SOURCE_ROOT`.

### Estructura

```
scripts/extract_course_assets.py   Pipeline reproducible de curación de figuras reales
public/course-assets/              PNG optimizados generados (sin espacios en el nombre)
src/
  domain/physics/                  Motor físico puro (sin React ni DOM) + __tests__/
  domain/models/                   Tipos de dominio compartidos (órbitas, bandas, unidades...)
  domain/regulation/               Atribución CABFRA y arbitraje espectral puro + __tests__/
  domain/exam/                     Sorteo de bolillas, rúbrica oral y pizarrones mudos (puro) + __tests__/
  data/                            Catálogos curados: assets, satélites, antenas, desafíos
  components/                      Componentes UI reutilizables (MathFormula, Lightbox, ...)
  features/                        Vistas: dashboard, satélites, antenas, desafío, labs U1, U2 y U3, regulación U4, examen oral, galería + __tests__/
```

### Módulos del Paquete 1

1. **Explorador Visual de Satélites** — órbitas LEO/MEO/GEO/HEO animadas, Cinturón de Clarke con
   ARSAT-1/ARSAT-2, Molniya con apogeo/perigeo, calculadora Kepler/vis-viva/RTT en vivo.
2. **Catálogo y Comparador de Antenas** — diagramas SVG (Prime Focus, Offset, Gregoriana, sectoriales,
   lazo NFC), comparador lado a lado y calculadora de $G(\eta, D, f)$ y $\theta_{-3dB}$. Ficha del
   Telepuerto del Batallón de Comunicaciones 602.
3. **Desafío de Reconocimiento y Criterio Oral** — casos con feedback estilo tribunal.
4. **Galería Visual del Curso** — filtros por unidad, búsqueda por tag y lightbox con tips de examen.

### Módulos del Paquete 2 — Labs de la Unidad 1

5. **Módulo 4 — Labs Unidad 1 (Propagación)** (`src/features/unit1/`), con dos pestañas:
   - **Lab U1-A · Ionosfera HF:** escena SVG animada (Play/Pausa, respeta `prefers-reduced-motion`) con capas
     D/E/F1/F2, Sol/Luna, zona de silencio y trayectoria según régimen (onda de superficie, absorción en D,
     reflexión óptima/marginal, perforación). Presets *mediodía de verano*, *noche de invierno* y *tormenta solar*;
     sliders de f (0,5–100 MHz con banda), θᵢ (0–75°) y f_c; MUF, FOT y horizonte en KaTeX en vivo.
   - **Lab U1-B · Radioenlace LOS:** perfil con Tierra ficticia según ΔN/K, obstáculo, 1.ª y 2.ª zona de Fresnel,
     rayo reflejado en agua y antena de diversidad. Escenarios Parcial 2017 Ej. 2, agua (2022/25), desierto
     (K < 1), llanura (K = 4/3), ducting costero y TP Libertador–City Bell. Semáforo UIT C₁/C₂, despeje con el K
     del instante, A₀ y P_r vs −90 dBm, medidor de multitrayecto y botón "Aplicar Δh óptima Vigants".
   - **6 misiones** (3 HF + 3 LOS) con evaluadores puros (`src/data/unit1Scenarios.ts`); cada una suma puntos
     una sola vez y queda persistida en `completedMissionIds` (retrocompatible con el progreso v1).
6. El **Mapa de campaña** reparte el progreso en tercios: módulos visitados, casos dominados y misiones de laboratorio.

### Módulos del Paquete 3 — Labs de la Unidad 2

7. **Módulo 5 — Labs Unidad 2 (Satélites y Telepuerto)** (`src/features/unit2/`), con dos pestañas:
   - **Lab U2-A · Apuntamiento y G/T:** brújula de azimut φ (N/E/S/O, cuadrante, visible/bajo el horizonte) y perfil
     de elevación θ con la antena girando, cono θ₋₃dB, desapuntamiento α, capa de lluvia h_r con el trayecto oblicuo d
     y la zona de suelo de 50 K bajo 10°. Presets Campo de Mayo → ARSAT-1/ARSAT-2, Ushuaia, Base Marambio, meseta
     polar 79° S (GEO invisible) y el caso del Parcial 2017 Ej. 5 / 2022 Ej. 4. Telemetría de G, L_α, L_ll, T_A/T_All,
     T_s, G/T, desglose porcentual del ruido (antena, guía, LNA) y KaTeX en vivo.
   - **Lab U2-B · Telepuerto 602:** cadena RF IP/MPLS → HUB → Modem → BUC/HPA → Antena → ARSAT-1 → VSAT → LNB → Modem
     animada (bursts TDMA o portadoras FDMA continuas, color según el estado), analizador espectral con productos
     2f₁ − f₂ / 2f₂ − f₁ y curva BER vs Eb/N₀ con el punto operativo. TDMA iDirect con ACM vs FDMA manual, potencia
     del HPA, OBO, lluvia, portadoras, ModCod manual, R_info y roll-off; presets normal, tormenta Ku, saturación FDMA,
     desapuntamiento 602 y portadoras DVB de los parciales 2022 (2,7 MHz) y 2025 (3,2 MHz).
   - **6 misiones U2** (3 + 3) con evaluadores puros (`src/data/unit2Scenarios.ts`) que no se pueden ganar subiendo
     la potencia ni quitando la lluvia. `MissionPanel` y `RelatedFigures` ahora viven en `src/components/` y los
     comparten U1 y U2.
8. El tercio de misiones cuenta las misiones U1 + U2 (`ALL_MISSION_IDS`); el progreso v1 guardado sigue siendo válido.

### Módulos del Paquete 4 — Labs de la Unidad 3

9. **Módulo 6 — Labs Unidad 3 (Celular y Campo Cercano)** (`src/features/unit3/`), con dos pestañas:
   - **Lab U3-A · Redes celulares:** mapa hexagonal SVG del patrón de reuso para N ∈ {3, 4, 7, 12, 19, 21} (colores
     por paquete, celda central, 6 co-canal del primer anillo a D = R·√(3N)) con el lóbulo sectorial omni/120°/60° que
     deja 6/2/1 interferentes activos. Presets AMPS (N = 7), alta capacidad N = 3, D-AMPS/GSM (N = 4, 312 canales) y
     CDMA IS-95/UMTS (reuso 1, G_p, M y m del apunte). Radio con categoría pico/micro/mini/macro, exponente n,
     B_ss, B_d y E_b/I_0. Simulador animado de handover (Play/Pausa, `prefers-reduced-motion`) con curvas RSSI de BS1 y
     BS2, banda Δ, semáforo riesgo de corte / óptimo / ping-pong, hard vs soft (zona de doble enlace) y clasificación
     intra-celda / inter-celda / inter-BSC / inter-MSC. Inspector GSM (MS+SIM, BTS, BSC, MSC, HLR, VLR, EIR, AUC) y
     cuadro de generaciones 1G → 5G.
   - **Lab U3-B · Campo cercano y corto alcance:** emisor (lazo magnético o dipolo eléctrico) con las regiones cercana,
     de transición y lejana delimitadas por r₀ = λ/2π en eje logarítmico, líneas de campo reactivo vs frentes de onda
     plana, y gráfica Z(r) = E/H frente a 377 Ω. Frecuencias 125 kHz, 13,56 MHz, 915 MHz y 2,4 GHz; distancia de 1 cm
     a 100 m en pasos progresivos. Comparador NFC / RFID / ZigBee / Bluetooth y desafío de selección tecnológica con
     3 casos reales.
   - **6 misiones U3** (3 + 3) con evaluadores puros (`src/data/unit3Scenarios.ts`) que no se ganan subiendo el
     exponente n, bajando el requisito de C/I ni la E_b/I_0. Con el Paquete 4 el tercio de misiones sumaba 18 (U1–U3).

### Módulos del Paquete 5 — Unidad 4

10. **Módulo 7 — Regulación y CABFRA** (`src/features/unit4/`), con tres pestañas:
    - **CABFRA y arbitraje:** buscador por frecuencia (kHz/MHz/GHz) y conectores C5–C57, Hoja 1 (UIT Región 2 vs
      República Argentina, MAYÚSCULAS primaria / minúsculas secundaria) y Hoja 2 (servicios y normativa), simulador
      de arbitraje en vivo y 6 casos de examen oral.
    - **Marco argentino:** línea de tiempo Ley 19.798 → ENACOM (Dec. 267/2015), los 4 Reglamentos del Dec. 764/2000
      y su auditoría.
    - **Organismos:** UIT (R/T/D, Región 2), ISO, IEC/CEI e IEEE con juego de emparejamiento.
    - **4 misiones U4**; con el Paquete 5 la campaña sumaba 22 misiones.

### Módulos del Paquete 6 — Simulador de Examen Oral Final

11. **Módulo 8 — Simulador de Examen Oral Final** (`src/features/oral/`), con tres pestañas accesibles:
    - **Mesa Oral (2 bolillas):** sorteo de 2 de las 8 bolillas garantizando unidades distintas, 4 preguntas (2 por
      bolilla) con fuente real, lectura y dictado por voz opcionales (Web Speech API, `es-AR`) con fallback completo por
      texto, rúbrica automática por puntos clave (PROMOCIONADO ≥ 80 %, APROBADO ≥ 60 %), autoevaluación de matices,
      respuesta modelo con KaTeX y figura del curso, y **Acta del Tribunal** con desglose por bolilla.
    - **Pizarrón Mudo:** 5 esquemas SVG sin rótulos (ionosfera HF, perfil LOS con Fresnel, cadena satelital y G/T,
      clúster N = 7 con sectorización y handover, Hojas 1 y 2 del CABFRA) con marcadores numerados y selectores
      accesibles; la devolución incluye "Qué decirle al tribunal".
    - **Banco Real 2017–2025:** 70 preguntas (parciales 2017/2022/2025, guía 2021, parcialitos, apuntes U1–U4,
      Telepuerto 602 y CABFRA 2016) filtrables por unidad y tipo, con búsqueda sin tildes y tarjeta de práctica.
    - **4 misiones oral-***; la campaña suma **26 misiones** y **9 vistas** con seguimiento. La hoja de ruta queda completa.

Ver `CLAUDE.md` para arquitectura, invariantes de unidades y hoja de ruta.

### Calidad y verificación

- **Motor físico** (`src/domain/physics/__tests__/`): valores exactos de los parciales 2017 / 2022 / 2025
  (balance de radioenlace, despejamiento UIT, Vigants, ancho de banda RF, C/N₀ con G/T, diámetro de antena,
  PIRE, C/I celular) + invariantes de dominio (errores descriptivos ante entradas inválidas).
- **Datos** (`src/data/__tests__/`): cada PNG curado existe y pesa > 0 bytes; catálogos consistentes y
  valores citados en los desafíos verificados contra el motor físico.
- **UI** (`src/features/__tests__/`): navegación, sliders/selectores de órbitas y antenas, comparador,
  galería con filtros y lightbox, el flujo completo de una ronda del desafío con persistencia, los labs U1
  (pestañas, MUF/FOT y régimen en vivo, Parcial 2017 obstruido → despejado, rescate Vigants sobre agua y
  misiones sin doble conteo de puntos) y los labs U2 (apuntamiento visible vs polar, G/T bajo lluvia y
  desapuntamiento, tormenta Ku rescatada por ACM, back-off FDMA, portadora DVB de 3,2 MHz y misiones persistidas).
- **Motor U2** (`unit2Satellites.test.ts`): lluvia oblicua CCIR 564-4 (sube con f y R, baja con θ, Rₑ = 8500 km bajo
  10°), T_A y G/T vs elevación y lluvia, compromiso back-off/IM en FDMA vs TDMA, ModCods, BER y selección ACM.
- **Motor U3** (`unit3CellularNearField.test.ts`): D = R·√(3N), categorías de celda, capacidad CDMA (12,5 MHz /
  9600 bps / 7 dB ⇒ G_p ≈ 31,15 dB y 1326 canales), perfil de handover hard/soft con sus veredictos, r₀ ≈ 3,52 m a
  13,56 MHz e impedancias de lazo (< 377 Ω) y dipolo (> 377 Ω) convergiendo a 377 Ω en campo lejano.
- **Labs U3** (`unit3Lab.test.tsx`, `hexGeometry.test.ts`): pestañas con estado, N = 3 rescatado solo con 60°,
  Δ = 1 / 6 / 15 dB, soft handover con doble enlace, inspector GSM, NFC inductiva vs onda plana, misiones persistidas
  sin doble puntaje, Lightbox y geometría del patrón de reuso (N colores, 6/2/1 interferentes para todo N).
- **Unidad 4** (`unit4Regulation.test.ts`, `unit4Scenarios.test.ts`, `unit4Lab.test.tsx`): tipografía y búsqueda
  CABFRA, combinaciones de arbitraje, casos coherentes con el motor, auditoría, emparejamiento y misiones.
- **Examen oral** (`oralExam.test.ts`, `oralExamBank.test.ts`, `oralExam.test.tsx`): sorteo determinista con unidades
  distintas, normalización sin tildes, rúbrica por palabras clave + autoevaluación, nota del tribunal, invariantes del
  banco (≥ 64 preguntas, ≥ 16 por unidad, ≥ 8 por bolilla, figuras válidas, la respuesta modelo aprueba su propia
  rúbrica), pizarrones sin texto revelador, voz simulada con cleanup y misiones persistidas sin doble puntaje.
- **Pipeline Python** (`scripts/tests/`): manifiesto, seguridad de rutas y recorte de márgenes.
