# CLAUDE.md — Operación Espectro — FIE

Guía para agentes y desarrolladores que trabajen en este repositorio.

## Reglas de trabajo

- Trabajar solo dentro de este repo. La carpeta padre (`..`, apuntes/PDFs/TPs del curso) es **solo lectura**.
- Flujo por tarea: propuesta breve → implementación → tests reales → revisión en 2 pasadas
  (1: calidad, invariantes de dominio, exactitud física; 2: seguridad, validación de rutas/inputs, regresiones)
  → commit atómico.
- Nunca relajar assertions ni desactivar tests. Los valores de los parciales son la verdad de referencia.
- Antes de commitear: `npm run typecheck && npm run lint && npm test && npm run build`.

## Arquitectura (capas, dependencias solo hacia adentro)

```
features/  ──►  components/  ──►  data/  ──►  domain/models/
    │                                  ▲            ▲
    └──────────────►  domain/physics/ ─┴────────────┘
```

| Capa | Ruta | Puede importar | Prohibido |
|---|---|---|---|
| Dominio físico | `src/domain/physics/` | `src/domain/models/` | React, DOM, `data/`, `components/`, `features/` |
| Dominio regulatorio | `src/domain/regulation/` | `src/domain/` | idem que el dominio físico |
| Dominio del examen oral | `src/domain/exam/` | `src/domain/` | idem que el dominio físico |
| Modelos de dominio | `src/domain/models/` | nada (tipos y VO puros) | idem |
| Datos curados | `src/data/` | `domain/` | React, DOM |
| UI reutilizable | `src/components/` | `domain/`, `data/` | lógica física propia, importar `features/` (p. ej. `MissionPanel` es presentacional; el progreso llega por `useMissionProgress`) |
| Vistas | `src/features/` | todo lo anterior | fórmulas físicas inline (deben vivir en `domain/physics`) |

ESLint (`no-restricted-imports`) impide que `src/domain/**` importe React, `data/`, `components/` o `features/`.

### Principios

- **Funciones puras y validadas.** Toda función física valida su dominio y lanza `PhysicsDomainError`
  con un mensaje que nombra el parámetro y la unidad (`frequencyHz debe ser > 0 Hz (recibido: -1)`).
- **Tell, don't ask en UI.** Los componentes llaman al dominio; no recalculan física.
- **Sin `if` por tipo de antena/órbita en la UI** cuando haya comportamiento: el catálogo lleva los datos
  y el componente de diagrama se elige por mapa `kind → componente`.
- Las tablas de datos citan su fuente (`sourceDoc`) con el nombre del PDF del curso.

## Invariantes de unidades físicas

El **sufijo del identificador indica la unidad**. Nunca mezclar sin conversión explícita.

| Magnitud | Sufijos | Regla |
|---|---|---|
| Potencia absoluta | `Dbm`, `Dbw` | `dBW = dBm − 30`. Balances terrestres (U1) en dBm; satelitales (U2) en dBW. |
| Ganancia / pérdida | `Db`, `Dbi` | Relaciones logarítmicas; se **suman/restan**, nunca se multiplican. |
| Valores lineales | `Linear`, `W`, `K` | Convertir con `dbToLinear`/`linearToDb` antes de sumar inversos (p. ej. C/N₀ compuesto). |
| Frecuencia | `Hz`, `MHz`, `GHz` | Espacio libre usa `f` en **GHz** y `d` en **km** (constante 92.45). λ siempre desde **Hz**. |
| Distancia | `M`, `Km` | Alturas de antena y radios de Fresnel en **m**; trayectos en **km**; abultamiento `Z(K)` en m (×1000). |
| Ángulos | `Deg`, `Rad` | API pública en **grados**; conversión a radianes solo dentro de la función. |
| Temperatura de ruido | `K` | `T₀ = 290 K`; lluvia `T = 280 K`. G/T en dB/K. |
| Densidad de ruido | `DbHz` | `k = −228.6 dBW/K/Hz`. |
| Tiempo | `Sec`, `Ms`, `Hours` | RTT en ms; períodos orbitales en s. |

Constantes de cátedra (no "corregirlas" a valores CODATA): `μ = 3.986·10⁵ km³/s²`, `a₀ = 6370 km`
(radioenlaces: abultamiento Z(K)), `Rₑ = 6378 km` (geometría satelital: look angles y altitud ↔ radio orbital,
de modo que 35 786 + 6378 = 42 164 km), `r_GEO = 42164 km`, `c = 3·10⁵ km/s`.

## Decisiones físicas verificadas contra el material de cátedra

- **G/T (Parcial 2017 Ej. 5 / 2022 Ej. 4):** la resolución manuscrita de cátedra usa
  `T_s = T_A/L + 290·(1 − 1/L) + T_e ≈ 578,6 K` y `G/T = 38 − 1 (desapunt.) − 0,5 (conect.) − 27,6 = 8,87 dB/K`
  → `C/N₀ ≈ 103,5 dB-Hz`. El motor reproduce exactamente ese procedimiento.
- **Vis-viva:** el apunte escribe `v = √(μ(2/r − 1/rₐ))`; se implementa la forma correcta con el semieje
  mayor `a` (`keplerOrbitalVelocityKmS(r, a)`), verificada con conservación del momento angular.
- **Sectorización 120°:** se usa la deducción del apunte U3 (`S/I = 1/(Q⁻⁴ + (Q+0,7)⁻⁴) ≈ 24,5 dB` con N = 7);
  60° usa el peor caso de un interferente a `D + 0,7R`.
- **Canales por celda:** se devuelven canales enteros (`⌊⌊B_t/B_c⌋/N⌋` = 59 para AMPS; el apunte redondea a 60).
- **Look angles:** fórmulas del apunte U2 con `Rₑ = 6378 km`, `h = 42164 km`, longitudes Este+ / Oeste−.
- **Diversidad de Vigants (Paquete 2):** `Δh = λ·d/(4·h)` usa la altura del extremo **opuesto** a la antena de
  diversidad (TX si la diversidad está en RX), porque `∂Δr/∂h_RX = 2·h_TX/d`: así Δh corre Δr exactamente λ/2.
  Coincide con el TP (`λ·D/(4·H_Tx)` = 4,90 m) y con el parcial (h₁ = 68 m ⇒ 7,35 m).
- **Multitrayecto sobre agua:** modelo de dos rayos en Tierra plana, `Δr = 2·h₁·h₂/d`, fase de Γ = π si Γ < 0 y
  piso de −40 dB (`TWO_RAY_FLOOR_DB`). El preset "agua" usa h_A = 68 m y h_B = 73,5 m (Δr ≈ 5λ, nulo) para que
  la diversidad tenga algo que rescatar.
- **Ionosfera:** régimen por frecuencia (< 3 MHz onda de superficie, > 30 MHz LOS) y, en HF, absorción D de día
  si f < LUF → perfora si f > MUF → óptima si f ≤ FOT → marginal. Salto `2·h_v·tan θᵢ` (h_v por defecto 300 km).
- **Ducting:** `kFactor === null` (K → ∞) ⇒ Tierra ficticia plana, `Z = 0`.
- **Lluvia oblicua (Paquete 3):** CCIR Rep. 564-4 del apunte U2 (`h_r` por latitud, `d` plano si θ ≥ 10° o con
  `Rₑ = 8500 km` si θ < 10°, `r₀,₀₁`, `γ = a·R^b`). Bajo 2,9 GHz se extrapolan los mismos coeficientes (γ ≈ 0,00x–0,0x
  dB/km). Si `h_r ≤ h₀` la atenuación es 0.
- **T_A vs elevación:** modelo suave ajustado a la curva CCIR Rep. 868 (`15 + 36·w + 200·e^(−(θ−1°)/5,75°)`,
  `w = 1/(1 + D/1,5 m)`) + suelo 50 K (θ < 10°) / 10 K. Con lluvia se usa `T_All = T_A/L + 280·(1 − 1/L) + T_suelo`.
- **HPA / intermodulación:** TDMA (un burst) o FDMA de una portadora ⇒ sin IM. FDMA n ≥ 2:
  `(C/N₀)_IM = 80 + 2,25·OBO − 10·log(n/2) − 2·max(0, 2 − OBO)` (curva de fabricante didáctica); regímenes
  saturado (< 3 dB), equilibrado (3–10 dB, rango del apunte) y sin potencia (> 10 dB). En FDMA la PIRE se reparte
  (−10·log n) en el HPA y en el satélite.
- **ACM iDirect:** tabla del informe del Telepuerto 602 (13,5 / 12 / 8,5 / 7,5 / 6 / 4,5 dB). ACM trabaja a **tasa de
  símbolos fija** (la dimensionada con el ModCod configurado): `Eb/N₀ = C/N₀ − 10·log(R_s·log₂M)`; la tasa útil cae
  con la robustez. BER en cascada `log₁₀ BER = −7 − 2,5·margen` (10⁻⁷ con margen 0), acotada a [10⁻¹², 0,5].
  16QAM 3/4 y 8PSK 3/4 (parciales) solo en modo manual, con Eb/N₀ interpolada por eficiencia (didáctica).
- **CDMA (Paquete 4, apunte U3 págs. 13–15):** `G_p = B_ss/B_d`, `(C/I)_req = (E_b/I_0)/(1,5·G_p)`,
  `M = ⌊(1/(C/I))/1,5⌋ + 1` y `m = ⌊M·2·2,55⌋`. Con 12,5 MHz / 9600 bps / 7 dB da M = 260 y m = 1326 (el apunte
  informa ≈ 1310 por redondeos intermedios). Los `floor` llevan ε = 10⁻⁹ para no perder un canal por binario.
- **Sectorización con N = 3:** con el modelo del apunte, 120° da 17,52 dB (< 18 dB) y solo 60° (22,73 dB) rescata
  el requisito AMPS; la misión `u3-cel-sector-rescue` lo refleja. D-AMPS N = 4 da 13,80 dB: la UI lo marca "al límite"
  (margen ≥ −0,5 dB) porque el apunte lo redondea a 14 dB.
- **Handover (perfil didáctico):** `RSSI(x) = −55 − 55·log₂(1 + x/D)` (log-distancia con d₀ = D): BS1 −55 → −110 dBm,
  BS2 simétrica, cruce en D/2 ≈ −87,2 dBm. D = √3·R (centros de celdas adyacentes). El disparo es la inversa analítica
  del perfil; la zona de doble canal (soft) va del disparo hasta que BS1 cae bajo el umbral RX.
- **Campo cercano:** `r₀ = λ/2π`, `kr = r/r₀`; región cercana kr < 0,5, transición 0,5–2, lejana > 2.
  `Z_lazo = Z₀·kr/√(1+kr²)` y `Z_dipolo = Z₀·√(1+kr²)/kr` (Z₀ = 377 Ω, producto = Z₀²). En transición se informa la
  ley 1/r² (término de inducción) para E y H. Tipos de celda del apunte (pág. 5): pico < 250 m, micro < 0,5 km,
  mini < 1,5 km, macro ≤ 20 km.
- **Telepuerto (Lab U2-B):** la lluvia del slider es la de 14 GHz; el descendente de 12 GHz se escala con
  `γ(12)/γ(14)` (R = 50 mm/h) y además degrada el G/T de la VSAT por `T_All`.

## Decisiones regulatorias (Paquete 5)

- **La columna "República Argentina" de la H1 manda** y difiere de la columna UIT Región 2 (CABFRA 2016):
  698–806 MHz solo MÓVIL TERRESTRE; 2400–2450 FIJO + aficionados por satélite (secundario) y 2450–2483,5 solo FIJO;
  3700–4200 y 5925–6425 FIJO POR SATÉLITE + fijo; 13,75–14 GHz radiolocalización **secundaria**; 14–14,5 GHz solo
  FIJO POR SATÉLITE; 905–915 MHz MÓVIL primario (secundario en 902–905 y 915–928); 55,78–57 y 64–66 GHz NO ATRIBUIDA.
- **Arbitraje** (`domain/regulation`): matriz `solicitante × incumbente` (RR UIT 5.28–5.31). Una sub-banda sin
  atribución argentina prohíbe todo; la interferencia de un secundario a un primario prevalece sobre la falta de T10.
- AFSCA / AFTIC (Leyes 26.522 y 27.078), la numeración de anexos y el alcance del Servicio Universal del Dec. 764/2000,
  los estándares IEEE 802.x y la fundación de ISO (1947) no figuran en el PDF de antecedentes: provienen del pliego
  del Paquete 5.

## Decisiones del Simulador Oral (Paquete 6)

- **Sorteo:** `drawExamBolillas` con `random` inyectable; con `count = 2` y ≥ 2 unidades la segunda bolilla se sortea
  solo entre las de otra unidad. Mesa = 2 preguntas por bolilla (`QUESTIONS_PER_BOLILLA`).
- **Rúbrica:** `normalizeOralText` (minúsculas `es-AR`, NFD sin diacríticos, todo lo que no es letra/dígito/`/` a
  espacio). Un término cuya última palabra tiene ≥ 5 caracteres coincide como prefijo de palabra (`difraccion` cubre
  `difracciones`); si es más corta exige palabra completa (`capa d` no cubre `capa dominante`). Coma y punto decimal
  normalizan igual (`128,37` ≡ `128.37`). Umbrales: ≥ 80 % PROMOCIONADO, ≥ 60 % APROBADO.
- **Banco:** las preguntas se construyen con `kp(punto, ...términos)`, así `keywordGroups` y `keyPoints` tienen el mismo
  largo por construcción; un test exige que cada respuesta modelo apruebe su propia rúbrica. Valores alineados con este
  archivo (G/T 8,87 dB/K por el procedimiento de cátedra, CDMA M = 260 / m = 1326, 59 canales AMPS, columna argentina).
- **Pizarrones mudos:** los dibujos (`boardCanvases.tsx`) no tienen `<text>`; solo los marcadores numerados llevan
  dígitos. `BOARD_RENDERERS` (mapa `kind → dibujo`) vive en `boardRenderers.tsx` para respetar `react-refresh`.
- **Voz:** `createBrowserSpeechAdapter` detecta la Web Speech API sin lanzar; `interimResults = true`,
  `continuous = false`, `lang = 'es-AR'`. El dictado devuelve una función de liberación idempotente que la tarjeta
  llama al desmontar (además de `stopSpeaking`).

## Cuadro del espectro y antenas (Lab U1-C)

- **Fuente:** `1.1 espesctro electromagnetico.pdf` (14 filas, ELF → Rayos X); el recuadro de **ondas de radio** es LF–EHF
  (`isRadioWave`). El cuadro no tiene columna de antenas: los tipos por banda son una ampliación con el criterio de los
  apuntes U1 y el catálogo de antenas.
- **Fe de erratas:** el cuadro imprime λ `< 100 km` en ELF (se muestra `> 100 km` con nota). En UV (12 nm) y Rayos X
  (0,6–12 nm) se conserva lo impreso y se anota lo que da `c/f`.
- **VLF y SONAR:** la cátedra aclara que el SONAR es una onda mecánica que ocupa ese rango; la onda electromagnética VLF
  se usa para enlazar submarinos.
- **Límites:** `lookupSpectrumBandByHz` usa `[minHz, maxHz)`; un límite compartido pertenece a la banda superior.
- El quiz del cuadro tiene puntaje y racha **locales** (no persiste ni suma misiones: siguen siendo 26).

## PWA y modo tablet (Tailscale)

- `vite-plugin-pwa` con `base: './'`; el SW se registra a mano en `main.tsx` solo en producción y contexto seguro.
- `preview.allowedHosts: ['.ts.net']` es necesario para `tailscale serve --bg 4173`.
- `scripts/start-tailscale.ps1` debe quedar **en ASCII** (Windows PowerShell 5.1); `.bat`/`.ps1` con CRLF (`.gitattributes`).

## Pipeline de figuras

`scripts/extract_course_assets.py` copia/renderiza figuras de los PDFs del curso (PyMuPDF 150 DPI + recorte
de márgenes con Pillow) a `public/course-assets/` y regenera `src/data/courseAssets.ts`. Es idempotente,
verifica que cada fuente exista, valida que las rutas de salida queden dentro del repo y nunca escribe en la
carpeta de origen. Si falta una fuente, termina con error explícito (no omite en silencio).

## Hoja de ruta (6 paquetes)

| Paquete | Contenido | Estado |
|---|---|---|
| 1 | Fundación + motor físico verificado + Explorador de Satélites y Antenas + Galería + Desafío oral | Completado |
| 2 | Labs U1: Ionosfera (MUF/FOT), Fresnel, factor K, diversidad Vigants (`src/features/unit1/`, `src/data/unit1Scenarios.ts`) | Completado |
| 3 | Labs U2: apuntamiento, lluvia oblicua y G/T; Telepuerto 602 con TDMA/ACM vs FDMA, back-off e IM (`src/features/unit2/`, `src/data/unit2Scenarios.ts`) | Completado |
| 4 | Labs U3: Celular (clúster, C/I, CDMA, handover, GSM) y Campo Cercano (NFC/RFID/ZigBee/Bluetooth) (`src/features/unit3/`, `src/data/unit3Scenarios.ts`) | Completado |
| 5 | U4: Regulación, UIT, ENACOM y CABFRA: explorador H1/H2, arbitraje, Dec. 764/2000 y organismos (`src/features/unit4/`, `src/data/unit4Scenarios.ts`, `src/domain/regulation/`); 4 misiones (22 en total) | Completado |
| 6 | Módulo 8 — Simulador de Examen Oral Final: mesa de 2 bolillas (unidades distintas), 5 pizarrones mudos, Banco Real 2017–2025 (70 preguntas; 73 desde la ampliación del cuadro) y voz opcional (`src/features/oral/`, `src/data/oralExamBank.ts`, `src/domain/exam/`); 4 misiones (26 en total), 9 vistas con seguimiento | Completado |

Ampliación posterior (v1.1): PWA offline + lanzadores Tailscale (`src/features/pwa/`) y Lab U1-C · Cuadro del Espectro y
Antenas (`src/domain/physics/spectrumTable.ts`, `src/data/spectrumTableData.ts`, `src/features/unit1/SpectrumTableTab.tsx`).
