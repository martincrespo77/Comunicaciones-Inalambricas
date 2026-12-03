# Comunicaciones-Inalambricas

## Operación Espectro — FIE

Juego educativo y laboratorio visual para la materia **Sistemas de Comunicaciones Inalámbricas** (FIE, 5.º año).
Combina un motor físico verificado contra los parciales 2017 / 2022 / 2025, un explorador animado de
satélites y antenas, una galería con las figuras reales de los apuntes de cátedra y un desafío de criterio
técnico estilo examen oral.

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
  data/                            Catálogos curados: assets, satélites, antenas, desafíos
  components/                      Componentes UI reutilizables (MathFormula, Lightbox, ...)
  features/                        Vistas: dashboard, satélites, antenas, desafío, galería + __tests__/
```

### Módulos del Paquete 1

1. **Explorador Visual de Satélites** — órbitas LEO/MEO/GEO/HEO animadas, Cinturón de Clarke con
   ARSAT-1/ARSAT-2, Molniya con apogeo/perigeo, calculadora Kepler/vis-viva/RTT en vivo.
2. **Catálogo y Comparador de Antenas** — diagramas SVG (Prime Focus, Offset, Gregoriana, sectoriales,
   lazo NFC), comparador lado a lado y calculadora de $G(\eta, D, f)$ y $\theta_{-3dB}$. Ficha del
   Telepuerto del Batallón de Comunicaciones 602.
3. **Desafío de Reconocimiento y Criterio Oral** — casos con feedback estilo tribunal.
4. **Galería Visual del Curso** — filtros por unidad, búsqueda por tag y lightbox con tips de examen.

Ver `CLAUDE.md` para arquitectura, invariantes de unidades y hoja de ruta.

### Calidad y verificación

- **Motor físico** (`src/domain/physics/__tests__/`): valores exactos de los parciales 2017 / 2022 / 2025
  (balance de radioenlace, despejamiento UIT, Vigants, ancho de banda RF, C/N₀ con G/T, diámetro de antena,
  PIRE, C/I celular) + invariantes de dominio (errores descriptivos ante entradas inválidas).
- **Datos** (`src/data/__tests__/`): cada PNG curado existe y pesa > 0 bytes; catálogos consistentes y
  valores citados en los desafíos verificados contra el motor físico.
- **UI** (`src/features/__tests__/`): navegación, sliders/selectores de órbitas y antenas, comparador,
  galería con filtros y lightbox, y el flujo completo de una ronda del desafío con persistencia.
- **Pipeline Python** (`scripts/tests/`): manifiesto, seguridad de rutas y recorte de márgenes.
