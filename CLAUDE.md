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
| Modelos de dominio | `src/domain/models/` | nada (tipos y VO puros) | idem |
| Datos curados | `src/data/` | `domain/` | React, DOM |
| UI reutilizable | `src/components/` | `domain/`, `data/` | lógica física propia |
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
| 3 | Labs U2: Kepler, G/T, balance completo Telepuerto 602 con ACM | Pendiente |
| 4 | Labs U3: Celular (clúster, C/I, handover) y Campo Cercano (RFID/NFC/ZigBee) | Pendiente |
| 5 | Juego U4: Regulación, UIT, CABFRA, atribución de bandas | Pendiente |
| 6 | Simulador de Examen Oral: 2 bolillas + pizarrón mudo + voz | Pendiente |
