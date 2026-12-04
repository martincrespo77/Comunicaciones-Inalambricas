<p align="center">
  <img src="assets/logo.svg" alt="Operación Espectro — Sistemas de Comunicaciones Inalámbricas, FIE" width="760">
</p>

# 📡 Operación Espectro — Sistemas de Comunicaciones Inalámbricas (FIE)

> **Juego educativo y laboratorio visual para la materia Sistemas de Comunicaciones Inalámbricas (5.º año) de la Facultad de Ingeniería del Ejército: motor físico verificado contra los parciales de cátedra, laboratorios animados de propagación, satélites y redes celulares, arbitraje del espectro con el CABFRA y un simulador de examen oral final.**

---

## 📌 Contexto y Descripción Técnica

La materia combina cálculo (balances de enlace, Fresnel, G/T, C/I, capacidad CDMA) con criterio de ingeniería y regulación del espectro. Para el final oral no alcanza con recordar la fórmula: hay que **elegirla, justificarla, dibujar el esquema** y decir qué cambia cuando cambia la frecuencia, la lluvia o la atribución de la banda.

**Operación Espectro** convierte ese programa en una campaña de estudio que corre en el navegador:
- **Sin backend ni cuentas:** SPA 100 % cliente; el progreso se guarda en `localStorage` y se sanea al leerlo.
- **Dominio puro (`src/domain/`):** física, regulación y examen oral son funciones sin React ni DOM; las entradas físicas inválidas lanzan `PhysicsDomainError` nombrando el parámetro.
- **Valores de cátedra como referencia:** las constantes y procedimientos de los apuntes y las resoluciones de los parciales 2017 / 2022 / 2025 mandan sobre los valores de manual (decisiones documentadas en [`CLAUDE.md`](CLAUDE.md)).
- **Material real del curso:** figuras extraídas de los apuntes y del TP con un pipeline Python reproducible, y preguntas etiquetadas con su fuente.
- **Preparación del oral:** mesa de 2 bolillas, pizarrones mudos, banco de preguntas con rúbrica automática y voz opcional.

> ℹ️ **Estado del Proyecto:** **v1.0 con los Paquetes 1 a 6 completos.** **660 tests** de Vitest aprobados en **29 archivos** + **15 tests** Python del pipeline · **26 misiones** · **73 preguntas** en el Banco Real 2017–2025 · **8 bolillas** · **5 pizarrones mudos** · **24 casos** de criterio (rondas de 16) · **27 figuras** reales curadas · `tsc --noEmit` con **0 errores** · `eslint .` con **0 errores**.

---

## 🚀 Matriz de Módulos y Funcionalidades

| Módulo / Feature | Descripción Técnica | Estado |
|---|---|:---:|
| **Mapa de Campaña** | Centro de control con puntaje, racha y progreso repartido en tercios: 9 vistas visitadas, 24 casos de criterio dominados y 26 misiones. | `✅ Operativo` |
| **M1 · Explorador de Satélites** | Órbitas LEO / MEO / GEO / HEO animadas, Cinturón de Clarke con ARSAT-1 y ARSAT-2, Molniya (apogeo / perigeo), servicios y bandas, y calculadora Kepler / vis-viva / RTT en vivo. Catálogo de 8 satélites y constelaciones. | `✅ Operativo` |
| **M2 · Catálogo y Comparador de Antenas** | 8 fichas con diagramas SVG (Prime Focus, offset, Gregoriana, terrestres STD/HP, reflector pasivo, diversidad vertical, sectoriales, lazo NFC), comparador lado a lado, cálculo de `G(η, D, f)` y `θ₋₃dB`, y ficha del Telepuerto del Batallón de Comunicaciones 602. | `✅ Operativo` |
| **M3 · Desafío de Criterio Oral** | Rondas de 16 casos sobre un banco de 24 (órbitas, satélites, bandas, antenas, Telepuerto 602, radioenlaces, celular y campo cercano) con explicación por opción y cierre estilo tribunal. | `✅ Operativo` |
| **M4 · Labs U1 (Propagación)** | **U1-A Ionosfera HF:** capas D/E/F1/F2, MUF/FOT, absorción y zona de silencio, 3 presets. **U1-B Radioenlace LOS:** Tierra ficticia según ΔN/K, Fresnel, criterio UIT, multitrayecto sobre agua y diversidad de Vigants, 6 escenarios. **U1-C Cuadro del Espectro y Antenas:** sonda f → banda / λ / dipolo λ/2 / antenas, cuadro completo de 14 bandas (ELF a Rayos X) con fichas y quiz rápido de 10 preguntas con puntaje y racha propios. 6 misiones. | `✅ Operativo` |
| **M5 · Labs U2 (Satélites y Telepuerto)** | **U2-A:** azimut / elevación a un GEO, lluvia oblicua, temperatura de ruido y G/T, 6 presets. **U2-B Telepuerto 602:** cadena RF animada, TDMA iDirect con ACM vs FDMA, back-off del HPA, intermodulación, espectro y curva BER vs Eb/N₀, 6 presets. 6 misiones. | `✅ Operativo` |
| **M6 · Labs U3 (Celular y Campo Cercano)** | **U3-A:** clúster hexagonal N ∈ {3, 4, 7, 12, 19, 21}, C/I y sectorización, CDMA, handover hard / soft animado e inspector GSM. **U3-B:** regiones de campo según `r₀ = λ/2π`, impedancia de onda y comparador NFC / RFID / ZigBee / Bluetooth. 6 misiones. | `✅ Operativo` |
| **M7 · Regulación y CABFRA (U4)** | Explorador de las Hojas 1 y 2 (UIT Región 2 vs República Argentina), búsqueda por frecuencia y conector, arbitraje primario vs secundario con 6 casos, línea de tiempo argentina, auditoría del Decreto 764/2000 y emparejamiento UIT / ISO / IEC / IEEE. 4 misiones. | `✅ Operativo` |
| **M8 · Simulador de Examen Oral Final** | **Mesa Oral:** 2 bolillas de unidades distintas, 4 preguntas, rúbrica por puntos clave + autoevaluación y Acta del Tribunal (promociona ≥ 80 %, aprueba ≥ 60 %). **Pizarrón Mudo:** 5 esquemas sin rótulos. **Banco Real 2017–2025:** 73 preguntas filtrables. Lectura y dictado por voz opcionales (Web Speech API, `es-AR`) con alternativa por texto. 4 misiones. | `✅ Operativo` |
| **Galería Visual del Curso** | 27 figuras reales con filtro por unidad, búsqueda por tag y lightbox con tips de examen. | `✅ Operativo` |
| **Motor Físico, Regulatorio y de Examen** | Funciones puras en `src/domain/`: propagación (U1), satélites (U2), celular y campo cercano (U3), arbitraje CABFRA (U4), sorteo, rúbrica y corrección de pizarrones. | `✅ Operativo` |
| **PWA + Tailscale** | Instalable en tablet y celular y 100 % offline (con HTTPS); lanzadores `Iniciar-Juego.bat` e `Iniciar-Tailscale.bat`. | `✅ Operativo` |
| **Pipeline Python de Figuras** | `scripts/extract_course_assets.py` lee los apuntes en solo lectura, renderiza y recorta con PyMuPDF + Pillow, valida rutas y regenera `public/course-assets/` y `src/data/courseAssets.ts`. | `✅ Operativo` |

---

## 🖼️ Vista Previa de la Aplicación

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/preview-labs.png" alt="Laboratorio del Telepuerto 602 con telemetría del enlace" width="440"><br>
      <sub><b>Lab U2-B · Telepuerto 602</b> — operación normal sobre ARSAT-1 en TDMA iDirect: ACM en 8PSK 5/6, cadena RF, espectro, curva BER vs Eb/N₀ y telemetría del enlace.</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/preview-oral.png" alt="Mesa oral del tribunal con dos bolillas sorteadas" width="440"><br>
      <sub><b>Módulo 8 · Mesa Oral</b> — dos bolillas de unidades distintas ya sorteadas y la primera pregunta con su fuente, lectura y dictado por voz y respuesta por texto.</sub>
    </td>
  </tr>
</table>

---

## 🏛️ Arquitectura del Sistema

Aplicación 100 % cliente organizada en capas con dependencias **solo hacia adentro**: las vistas componen componentes presentacionales, leen catálogos curados y delegan todo cálculo en el dominio puro.

<p align="center">
  <img src="assets/architecture.svg" alt="Arquitectura por capas de Operación Espectro" width="880">
</p>

### Diagrama de Flujo de Capas

```text
 ┌──────────────────────────────────────────────────────────────────────────────┐
 │ NAVEGADOR                                                                    │
 │                                                                              │
 │  [ src/features/ · React 19 + Tailwind v4 ]                                  │
 │   ├── Campaña · M1–M3 · Labs U1–U3 · Regulación U4 · Examen Oral · Galería   │
 │   ├── oral/speechAdapter ──► Web Speech API (opcional)                       │
 │   └── progress/ProgressStore ──► localStorage (progreso v1 saneado)          │
 │        │ compone                    │ lee                  │ calcula         │
 │        ▼                            ▼                      │                 │
 │  [ src/components/ ] ─────────► [ src/data/ ]              │                 │
 │   MathFormula · Lightbox        courseAssets · escenarios  │                 │
 │   MissionPanel · RelatedFigures oralExamBank · catálogos   │                 │
 │                                     │ consulta             │                 │
 │                                     ▼                      ▼                 │
 │  [ src/domain/ · puro: sin React, DOM, data/, components/ ni features/ ]     │
 │   physics/ · regulation/ · exam/ · models/                                   │
 └──────────────────────────────────────────────────────────────────────────────┘
          ▲
          │ genera en tiempo de desarrollo
 [ scripts/extract_course_assets.py ]  ◄── apuntes de cátedra (solo lectura)
      └──► public/course-assets/*.png + src/data/courseAssets.ts
```

### Invariantes del Dominio y Verificación

1. **La unidad va en el nombre:** los sufijos `Dbm`, `Dbw`, `Db`, `Hz`, `GHz`, `M`, `Km`, `Deg`, `K`, etc. indican la unidad; `dBW = dBm − 30` y los valores lineales se convierten antes de sumar inversos.
2. **Constantes de cátedra, no CODATA:** `μ = 3,986·10⁵ km³/s²`, `a₀ = 6370 km` (radioenlaces), `Rₑ = 6378 km` (geometría satelital), `r_GEO = 42 164 km`, `c = 3·10⁵ km/s`, `k = −228,6 dBW/K/Hz`.
3. **Funciones físicas validadas:** una entrada fuera de dominio lanza `PhysicsDomainError` con parámetro y unidad.
4. **Dominio aislado:** ESLint (`no-restricted-imports`) impide que `src/domain/**` importe React, `data/`, `components/` o `features/`.
5. **Parciales como verdad de referencia:** por ejemplo, G/T = **8,87 dB/K** y C/N₀ ≈ **103,5 dB-Hz** (Parcial 2017 Ej. 5 / 2022 Ej. 4) reproduciendo el procedimiento de cátedra.
6. **Misiones idempotentes y honestas:** cada una de las 26 puntúa una sola vez; sus evaluadores son funciones sobre el estado del módulo.
7. **Progreso no confiable por defecto:** al leer `localStorage` se exige versión `1`, se filtran los IDs contra listas blancas y se acotan los contadores.
8. **Banco autoconsistente:** cada punto clave tiene su grupo de palabras clave por construcción y los tests exigen que cada respuesta modelo apruebe su propia rúbrica.
9. **Fórmulas seguras:** `<MathFormula />` renderiza KaTeX con `trust: false`.

---

## 📚 Cobertura Curricular (Unidades 1 a 4 + Examen Oral)

| Unidad | Temas | Ecuaciones, constantes y criterios clave | Figuras | Misiones | Preguntas | Bolillas | Pizarrones mudos |
|---|---|---|:---:|:---:|:---:|:---:|---|
| **U1 · Propagación y radioenlaces** | Cuadro del espectro y antenas por banda, ionosfera y HF, balance LOS, Fresnel, factor K, reflexión, diversidad | `λ = c/f` y dipolo λ/2, MUF / FOT, FSPL con constante `92,45` (km, GHz), `Z(K)` con a₀ = 6370 km, criterio UIT C₁/C₂, `Δh = λ·d/(4·h)` (Vigants) | 12 (7 de apuntes + 5 del TP) | 6 | 20 | 1 y 2 | Ionosfera HF · Perfil LOS con Fresnel |
| **U2 · Satélites y Telepuerto** | Órbitas, look angles, antenas, G/T, lluvia, acceso, HPA, ACM | Kepler y vis-viva, r_GEO = 42 164 km, lluvia oblicua CCIR Rep. 564-4, `T_s = T_A/L + 290·(1 − 1/L) + T_e`, back-off / IM, tabla ACM iDirect | 8 | 6 | 18 | 3 y 4 | Cadena satelital y G/T |
| **U3 · Celular y corto alcance** | Reuso, C/I, sectorización, CDMA, handover, GSM, campo cercano | `D = R·√(3N)`, sectorización 120° / 60°, `G_p = B_ss/B_d` (M = 260, m = 1326), 59 canales AMPS, `r₀ = λ/2π`, Z₀ = 377 Ω | 7 | 6 | 17 | 5 y 6 | Clúster N = 7, sectorización y handover |
| **U4 · Regulación del espectro** | UIT, ISO, IEC, IEEE, marco argentino, Decreto 764/2000, ENACOM, CABFRA | Columna República Argentina de la H1, MAYÚSCULAS = primario / minúsculas = secundario, arbitraje RR UIT 5.28–5.31 | 2 reutilizadas de U1 | 4 | 18 | 7 y 8 | Hojas 1 y 2 del CABFRA |
| **Examen Oral Final** | Mesa del tribunal, pizarrón mudo y entrenamiento con el banco | Rúbrica normalizada sin tildes; promoción ≥ 80 %, aprobación ≥ 60 % | — | 4 | — | 2 por mesa | — |
| **Total** | | | **27** | **26** | **73** | **8** | **5** |

Distribución del Banco Real por tipo: **24** de teoría · **19** de cálculo · **13** de criterio · **17** de regulación. Cada pregunta declara su fuente (parciales 2017 / 2022 / 2025, guía 2021, parcialitos, el cuadro del espectro, apuntes U1–U4, Telepuerto 602, decretos, CABFRA 2016 o antecedentes de U4).

---

## 📂 Estructura del Repositorio

```text
juego-inalambricas/
├── assets/                        # Recursos del README (fuera de public/: no entran al build)
│   ├── logo.svg                   # Banner hero
│   ├── architecture.svg           # Diagrama de arquitectura por capas
│   ├── preview-labs.png           # Captura: Lab U2-B Telepuerto 602
│   └── preview-oral.png           # Captura: Mesa Oral del Módulo 8
├── public/
│   ├── course-assets/             # 27 PNG generados desde el material de cátedra
│   └── icons/                     # Íconos de la PWA (SVG + PNG)
├── scripts/
│   ├── extract_course_assets.py   # Pipeline reproducible de curación de figuras
│   ├── generate_pwa_icons.py      # Íconos PNG de la PWA
│   ├── start-tailscale.ps1        # Modo tablet / celular
│   └── tests/                     # Tests unitarios del pipeline (unittest)
├── src/
│   ├── components/                # MathFormula, Lightbox, MissionPanel, RelatedFigures, ui…
│   ├── data/                      # Catálogos curados + __tests__/
│   │   ├── courseAssets.ts        # Generado por el pipeline
│   │   ├── satellitesCatalog.ts · antennasCatalog.ts · recognitionChallenges.ts
│   │   ├── unit1Scenarios.ts … unit4Scenarios.ts
│   │   ├── spectrumTableData.ts   # Cuadro VLF–EHF, antenas por banda y quiz
│   │   ├── oralExamBank.ts        # Bolillas, preguntas, pizarrones y misiones orales
│   │   └── missions.ts            # Contrato común de las misiones
│   ├── domain/                    # Dominio puro
│   │   ├── physics/               # Constantes, unidades, errores, espectro y motor U1–U3
│   │   ├── regulation/            # CABFRA y arbitraje espectral
│   │   ├── exam/                  # Sorteo, rúbrica y pizarrones
│   │   └── models/                # Tipos de los catálogos
│   ├── features/                  # Vistas + __tests__/
│   │   ├── dashboard/ · satellites/ · antennas/ · challenge/ · gallery/
│   │   ├── unit1/ · unit2/ · unit3/ · unit4/ · oral/
│   │   ├── progress/              # Store, persistencia y catálogo de misiones
│   │   ├── pwa/                   # useInstallPrompt (botón "Instalar app")
│   │   └── navigation.ts
│   ├── test/setup.ts              # Setup de Vitest
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── CLAUDE.md                      # Arquitectura, invariantes de unidades y decisiones verificadas
├── Iniciar-Juego.bat              # Doble clic: jugar en la PC
├── Iniciar-Tailscale.bat          # Doble clic: servir a tablet / celular
├── eslint.config.js
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts                 # Vite 8 + React + Tailwind v4 + PWA + Vitest
```

---

## 🛠️ Puesta en Marcha (Quickstart)

### Requisitos Previos
- **Node.js** y **npm**. Vite 8 pide `^20.19.0` o `>=22.12.0`; para la suite de tests, `jsdom` declara `^22.22.2`, `^24.15.0` o `>=26`.
- Opcional, solo para el pipeline y sus tests: **Python 3.11** con **PyMuPDF** y **Pillow** (`pip install pymupdf pillow`).

### Ejecutar

```bash
npm install          # dependencias
npm run dev          # servidor de desarrollo (http://localhost:5173)
npm run build        # tsc --noEmit + vite build → dist/
npm run preview      # sirve la compilación de producción
```

### Regenerar las figuras (opcional)

Las 27 figuras ya están versionadas; solo hace falta si cambian los apuntes.

```bash
npm run extract-assets
```

El script lee **solo en lectura** el material del curso. Por defecto lo busca en la carpeta padre del repositorio; se puede indicar otra con `--source-root <ruta>` (`npm run extract-assets -- --source-root <ruta>`) o con la variable `COURSE_SOURCE_ROOT`. Si falta una fuente, termina con error.

---

## 📱 Tablet / Celular con Tailscale + PWA Offline

La compilación de producción es una **PWA**: manifest, íconos y un Service Worker que precachea todo (incluidas las 27 figuras y las fuentes de KaTeX), así que una vez instalada funciona **sin conexión**.

| Lanzador (doble clic) | Qué hace |
|---|---|
| `Iniciar-Juego.bat` | En la PC: instala dependencias si faltan, levanta `npm run dev` y abre el navegador. |
| `Iniciar-Tailscale.bat` | Compila (`npm run build`), muestra la IP de Tailscale y las de la red local, consulta el Firewall (solo lectura) y sirve el juego en el puerto `4173` (`scripts/start-tailscale.ps1`). |

### Jugar desde la tablet

1. Instalá [Tailscale](https://tailscale.com/download) en la PC y en la tablet, con la misma cuenta.
2. En la PC, doble clic en `Iniciar-Tailscale.bat` y dejá la ventana abierta.
3. En la tablet abrí la URL **Tablet / Celular (Tailscale)** que imprime (`http://<IP-TAILSCALE>:4173/`). En la misma red Wi-Fi sirven también las URLs LAN.

### Instalarla como app (como en el celular)

Instalar y usar sin conexión **exige HTTPS**. Con MagicDNS y certificados HTTPS habilitados en el panel de Tailscale (DNS), en otra consola:

```bash
tailscale serve --bg 4173      # publica https://<equipo>.<tailnet>.ts.net/ solo dentro de tu tailnet
tailscale serve reset          # deja de publicarlo
```

- **Tablet o celular Android:** abrí la URL `https://…ts.net/` en Chrome → botón **Instalar app** (en el encabezado o en el menú).
- **iPad / iPhone:** abrila en Safari → **Compartir** → **Agregar a inicio**.

Después de instalada, abrila una vez con conexión para que termine de guardar los archivos; luego no necesita la PC. El progreso se guarda por dispositivo y por dirección: la versión `http://IP:4173` y la instalada desde `https://…ts.net` no comparten puntaje.

Los íconos se regeneran con `python scripts/generate_pwa_icons.py` (Pillow).

---

## 🧪 Pruebas Automatizadas y Calidad

```bash
npm run typecheck    # tsc --noEmit (strict)
npm run lint         # eslint .
npm test             # vitest run (dominio, datos y UI)
npm run test:py      # unittest del pipeline Python
npm run build        # tsc --noEmit && vite build
```

### Métricas de Calidad Consolidadas

| Suite (Vitest) | Alcance | Tests |
|---|---|:---:|
| `src/domain/physics/__tests__/unit1Propagation.test.ts` | Motor U1: ionosfera, balance, Fresnel, factor K, Vigants | 129 |
| `src/domain/physics/__tests__/unit2Satellites.test.ts` | Motor U2: Kepler, apuntamiento, ruido, G/T, lluvia, back-off y ACM | 92 |
| `src/domain/physics/__tests__/unit3CellularNearField.test.ts` | Motor U3: reuso, C/I, CDMA, handover y campo cercano | 56 |
| `src/data/__tests__/courseAssets.test.ts` | Integración del catálogo con `public/course-assets` | 30 |
| `src/data/__tests__/unit3Scenarios.test.ts` | Presets, GSM, campo cercano y misiones U3 | 25 |
| `src/domain/exam/__tests__/oralExam.test.ts` | Sorteo, normalización, rúbrica, nota y pizarrones | 25 |
| `src/data/__tests__/unit2Scenarios.test.ts` | Presets de apuntamiento y Telepuerto, misiones y figuras U2 | 24 |
| `src/domain/physics/__tests__/parciales.test.ts` | Valores de los parciales y guías de cátedra | 24 |
| `src/data/__tests__/oralExamBank.test.ts` | Banco Real, bolillas, pizarrones y misiones orales | 21 |
| `src/data/__tests__/spectrumTableData.test.ts` | Cuadro del espectro: 14 bandas, erratas y quiz | 22 |
| `src/domain/physics/__tests__/spectrumTable.test.ts` | λ = c/f, dipolo λ/2, búsqueda de banda y formato | 18 |
| `src/data/__tests__/unit1Scenarios.test.ts` | Presets ionosféricos, escenarios LOS y misiones U1 | 19 |
| `src/features/__tests__/progressStore.test.ts` | Persistencia, saneo y misiones sin doble puntaje | 19 |
| `src/domain/regulation/__tests__/unit4Regulation.test.ts` | Etiquetas CABFRA, búsqueda por frecuencia y arbitraje | 19 |
| `src/features/__tests__/hexGeometry.test.ts` | Geometría del patrón de reuso hexagonal | 15 |
| `src/data/__tests__/unit4Scenarios.test.ts` | CABFRA curado, casos y misiones U4 | 12 |
| `src/data/__tests__/catalogs.test.ts` | Catálogos de satélites, antenas y desafíos | 11 |
| `src/features/__tests__/unit4Lab.test.tsx` | UI del Módulo 7 | 11 |
| `src/features/__tests__/oralExam.test.tsx` | UI del Módulo 8 y adaptador de voz | 10 |
| `src/features/__tests__/unit1Lab.test.tsx` | UI del Módulo 4 (incluye Lab U1-C) | 21 |
| `src/features/__tests__/installPrompt.test.tsx` | Botón "Instalar app" de la PWA | 3 |
| `src/features/__tests__/unit2Lab.test.tsx` | UI del Módulo 5 | 10 |
| `src/features/__tests__/unit3Lab.test.tsx` | UI del Módulo 6 | 10 |
| `src/features/__tests__/antennaLab.test.tsx` | UI del Módulo 2 | 7 |
| `src/features/__tests__/satelliteExplorer.test.tsx` | UI del Módulo 1 | 7 |
| `src/features/__tests__/gallery.test.tsx` | UI de la Galería | 6 |
| `src/features/__tests__/navigation.test.tsx` | Navegación de la aplicación | 5 |
| `src/features/__tests__/recognitionGame.test.tsx` | UI del Módulo 3 | 5 |
| `src/features/__tests__/roundBuilder.test.ts` | Armado de rondas del desafío | 4 |
| **Total Vitest** | **29 archivos** | **660** |

| Suite (Python `unittest`) | Alcance | Tests |
|---|---|:---:|
| `scripts/tests/test_extract_course_assets.py` | Seguridad de rutas (6), manifiesto (5), procesamiento de imagen (2) y generación TypeScript (2) | 15 |

- **Tipos:** `tsc --noEmit` (strict) con **0 errores**.
- **Lint:** `eslint .` con **0 errores**.
- **Build:** `npm run build` genera `dist/` con chunks separados para KaTeX, React e íconos, más `sw.js` y `manifest.webmanifest`.

---

<p align="center">
  <sub>Desarrollado para la cátedra de Sistemas de Comunicaciones Inalámbricas · Facultad de Ingeniería del Ejército (FIE) · 5.º año</sub>
</p>
