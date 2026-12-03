#!/usr/bin/env python3
"""Pipeline reproducible de curación de figuras reales del curso.

Lee SOLO EN LECTURA los apuntes/TPs de la cátedra (Sistemas de Comunicaciones
Inalámbricas, FIE) y genera:

* ``public/course-assets/<id>.png``: PNG optimizados, sin espacios en el nombre.
* ``src/data/courseAssets.ts``: catálogo tipado (``CourseAsset``) para la UI.

Fuente de los apuntes (en orden de prioridad):
  1. ``--source-root <ruta>``
  2. variable de entorno ``COURSE_SOURCE_ROOT``
  3. ``..`` (carpeta padre del repositorio)

Garantías de seguridad:
* Las rutas fuente se resuelven y deben quedar DENTRO de ``source_root``
  (se rechaza ``..`` o rutas absolutas en el manifiesto).
* Las rutas de salida se resuelven y deben quedar DENTRO del repositorio.
* Nunca se escribe en la carpeta de origen: los PDF se abren en lectura y las
  imágenes se leen y re-codifican en memoria.
* Si falta cualquier fuente o una página no existe, el script termina con
  código != 0 y un mensaje explícito (no se omite nada en silencio).
"""

from __future__ import annotations

import argparse
import io
import json
import os
import sys
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal, Sequence

try:
    import fitz  # PyMuPDF
    from PIL import Image, ImageChops
except ImportError as exc:  # pragma: no cover - depende del entorno
    sys.stderr.write(
        "ERROR: faltan dependencias de Python. Instalar con: pip install pymupdf pillow\n"
        f"Detalle: {exc}\n"
    )
    sys.exit(2)

REPO_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = REPO_ROOT / "public" / "course-assets"
TS_OUTPUT = REPO_ROOT / "src" / "data" / "courseAssets.ts"
PUBLIC_PREFIX = "/course-assets"

RENDER_DPI = 150
PDF_CLIP_PADDING_PT = 14.0  # margen alrededor de las figuras antes de recortar
TRIM_PADDING_PX = 10
WHITE_THRESHOLD = 236  # píxeles más claros que esto se consideran "papel"
MAX_COPY_WIDTH_PX = 1600

U1_PDF = "Sistemas de comunicaciones Inalambricas/unidad 1/2.Propagacion por ondas directa o espacial - Radionelaces C.pdf"
U2_NOCIONES = "Sistemas de comunicaciones Inalambricas/unidad 2/1. Enlaces satelitales nociones iniciales.pdf"
U2_BALANCE_1 = "Sistemas de comunicaciones Inalambricas/unidad 2/2. Enlaces satelitales balance de potencias 1.pdf"
U2_BALANCE_2 = "Sistemas de comunicaciones Inalambricas/unidad 2/3. Enlaces satelitales balance de potencias 2.pdf"
U3_CELULAR = "Sistemas de comunicaciones Inalambricas/unidad 3/Sistemas celulares conceptos basicos.pdf"
U3_CAMPO_CERCANO = "Sistemas de comunicaciones Inalambricas/unidad 3/Apunte comunicaciones en el campo cercano 2.pdf"
TP_IMAGES = "TP/TP Radio enlace/images"
TP_ROOT = "TP/TP Radio enlace"

Unit = Literal["U1", "U2", "U3", "TP"]


@dataclass(frozen=True)
class AssetSpec:
    id: str
    unit: Unit
    title: str
    caption: str
    exam_tip: str
    tags: tuple[str, ...]
    # Fuente: imagen a copiar (kind="copy") o página de PDF a renderizar (kind="render")
    kind: Literal["copy", "render"]
    source: str
    page: int | None = None  # 1-based, solo para "render"
    # Índices (0-based) de las imágenes embebidas a abarcar; None = todas las de la página
    figures: tuple[int, ...] | None = None
    extra: dict[str, str] = field(default_factory=dict)


ASSETS: tuple[AssetSpec, ...] = (
    # ------------------------------------------------------------------ TP / U1 (copias)
    AssetSpec(
        id="u1-enacom-bandas", unit="U1", kind="copy", source=f"{TP_IMAGES}/enacom_bandas.png",
        title="Bandas de radioenlace: capacidad, frecuencia y alcance",
        caption="Tabla usada en el TP para elegir la banda del radioenlace: capacidad (2 Mbps a 155 Mbps SDH o superior) vs frecuencia de operación (1,5 a 15 GHz) y distancia típica de enlace (60 km a 10 km).",
        exam_tip="Leé la tendencia: a mayor frecuencia, más capacidad y más ganancia de antena para el mismo diámetro, pero la lluvia acorta el salto (15 GHz ≈ 10 km vs 6 GHz ≈ 50 km).",
        tags=("enacom", "regulacion", "bandas", "radioenlace", "tp"),
    ),
    AssetSpec(
        id="u1-zona-lluvia", unit="U1", kind="copy", source=f"{TP_IMAGES}/zona_lluvia.png",
        title="Zonas hidrometeorológicas UIT-R P.837",
        caption="Mapa de zonas climatológicas de lluvia de la UIT-R usado para obtener la intensidad R0,01 (mm/h) excedida el 0,01 % del tiempo.",
        exam_tip="Te piden de dónde sale la intensidad de lluvia: de la zona climática (UIT-R P.837) y el porcentaje de tiempo; con ella se obtiene la atenuación específica γR en dB/km.",
        tags=("lluvia", "uit-r p.837", "atenuacion", "disponibilidad", "tp"),
    ),
    AssetSpec(
        id="u1-delta-n", unit="U1", kind="copy", source=f"{TP_IMAGES}/delta_n.png",
        title="Mapa UIT-R de valores medios mensuales de ΔN (mayo)",
        caption="Mapa mundial UIT-R de la disminución media de la refractividad en el primer kilómetro (ΔN), mes de mayo, usado en el TP para estimar el factor K en la zona del enlace.",
        exam_tip="El mapa da la disminución de N (valor positivo ≈ 50 sobre el Río de la Plata ⇒ gradiente ≈ −50 N/km). Clasificá: subestándar (> 0, K < 1), estándar (0 a −79), superestándar (−79 a −157), ducting (< −157).",
        tags=("refraccion", "delta-n", "factor-k", "atmosfera", "tp"),
    ),
    AssetSpec(
        id="u1-ge-perfil", unit="TP", kind="copy", source=f"{TP_IMAGES}/ge_perfil.png",
        title="Perfil de elevación del trayecto (Google Earth)",
        caption="Perfil de elevación de 41,7 km entre City Bell y el Edificio Libertador obtenido con Google Earth: cotas de terreno entre 0 y 15,3 m (trayecto casi plano y costero).",
        exam_tip="Con terreno casi plano el obstáculo dominante es la propia curvatura terrestre: sumá abultamiento Z(K) en el centro + R1 y verificá que las alturas de antena lo despejen.",
        tags=("perfil", "google-earth", "despejamiento", "fresnel", "tp"),
    ),
    AssetSpec(
        id="u1-rm-perfil", unit="TP", kind="copy", source=f"{TP_IMAGES}/rm_perfil.png",
        title="Perfil del enlace en Radio Mobile",
        caption="Perfil del enlace en Radio Mobile: línea de vista entre la antena alta de un extremo y el otro extremo, con el terreno prácticamente plano debajo.",
        exam_tip="Comparalo con tu cálculo a mano: Radio Mobile incorpora la curvatura con el K configurado; tus valores de Z(K) y R1 deben ser coherentes con el despeje que muestra.",
        tags=("radio-mobile", "perfil", "fresnel", "simulacion", "tp"),
    ),
    AssetSpec(
        id="u1-rm-mapa", unit="TP", kind="copy", source=f"{TP_IMAGES}/rm_mapa.png",
        title="Mapa del enlace en Radio Mobile",
        caption="Ubicación geográfica de las estaciones del radioenlace del TP en Radio Mobile.",
        exam_tip="Usalo para explicar la elección de los sitios: línea de vista, accesibilidad, energía y altura disponible de torre/edificio.",
        tags=("radio-mobile", "mapa", "sitios", "tp"),
    ),
    AssetSpec(
        id="u1-antena-city-bell", unit="TP", kind="copy", source=f"{TP_ROOT}/Antena City Bell.png",
        title="Sitio de antena en City Bell",
        caption="Vista 3D (Google Earth) del extremo City Bell (34°52′17″ S, 58°02′25″ O; elevación del suelo 15,17 m) con el Edificio Libertador en el horizonte.",
        exam_tip="Distinguí cota del terreno (elevación del suelo) de altura de antena sobre el suelo: el despejamiento se calcula con la suma de ambas.",
        tags=("sitio", "city-bell", "torre", "tp"),
    ),
    AssetSpec(
        id="u1-edificio-libertador", unit="TP", kind="copy", source=f"{TP_ROOT}/Edificio Libertador.png",
        title="Sitio en Edificio Libertador",
        caption="Vista 3D (Google Earth) del extremo Edificio Libertador, CABA (34°36′36″ S, 58°22′05″ O; elevación del suelo 9,14 m, altitud del punto 86,74 m).",
        exam_tip="Un edificio alto aporta altura 'gratis' para despejar la primera zona de Fresnel; justificá por qué conviene frente a construir una torre.",
        tags=("sitio", "edificio-libertador", "caba", "tp"),
    ),
    # ------------------------------------------------------------------ U1 (render PDF)
    AssetSpec(
        id="u1-gases-atmosfericos", unit="U1", kind="render", source=U1_PDF, page=10,
        title="Atenuación por gases atmosféricos",
        caption="Atenuación específica total por gases (dB/km) vs frecuencia hasta 50 GHz para distintas temperaturas y humedades relativas: pico de absorción del vapor de agua en 23 GHz y crecimiento hacia la línea del oxígeno en 60 GHz.",
        exam_tip="Nombrá los picos: H2O ≈ 23 GHz (más alto cuanto más húmedo y cálido) y O2 ≈ 60 GHz. Por debajo de ~10 GHz los gases son despreciables frente a la lluvia.",
        tags=("gases", "oxigeno", "vapor-de-agua", "atenuacion", "60ghz"),
    ),
    AssetSpec(
        id="u1-atenuacion-lluvia", unit="U1", kind="render", source=U1_PDF, page=12,
        title="Atenuación específica por lluvia e intensidad vs % de tiempo",
        caption="Atenuación específica por lluvia (dB/km) en función de la frecuencia para distintas intensidades R (mm/h) y estadística anual de intensidad de lluvia vs porcentaje de tiempo, base del método UIT-R P.837.",
        exam_tip="La lluvia domina por encima de ~10 GHz. Explicá que se dimensiona para el 0,01 % del tiempo (disponibilidad 99,99 %).",
        tags=("lluvia", "uit-r p.837", "atenuacion", "disponibilidad"),
    ),
    AssetSpec(
        id="u1-zonas-fresnel", unit="U1", kind="render", source=U1_PDF, page=17,
        title="Zonas de Fresnel: vista frontal y lateral",
        caption="Distribución concéntrica de las zonas de Fresnel vista de frente y elipsoides de la 1.ª, 2.ª y 3.ª zona vistos lateralmente entre TX y RX.",
        exam_tip="La mayor parte de la energía viaja en la 1.ª zona de Fresnel; por eso el criterio de despejamiento se fija sobre R1.",
        tags=("fresnel", "elipsoide", "despejamiento", "propagacion"),
    ),
    AssetSpec(
        id="u1-geometria-fresnel", unit="U1", kind="render", source=U1_PDF, page=18,
        title="Geometría del radio de Fresnel R1",
        caption="Trayecto directo AC y reflejado ABC con diferencia de λ/2 que define el radio R1 de la primera zona de Fresnel en el punto B.",
        exam_tip="Deducí R1 = √(λ·d1·d2/(d1+d2)) a partir de ABC = AC + λ/2. Es máximo en el centro del trayecto.",
        tags=("fresnel", "r1", "geometria", "deduccion"),
    ),
    # ------------------------------------------------------------------ U2 (render PDF)
    AssetSpec(
        id="u2-orbita-eliptica", unit="U2", kind="render", source=U2_NOCIONES, page=3,
        title="Órbita elíptica de Kepler: apogeo y perigeo",
        caption="Elipse orbital con la Tierra en un foco, semiejes a y b, apogeo (máxima distancia, mínima velocidad) y perigeo (mínima distancia, máxima velocidad).",
        exam_tip="Segunda ley de Kepler: el satélite barre áreas iguales en tiempos iguales, por eso va lento en el apogeo (Molniya aprovecha eso para quedarse sobre el hemisferio norte).",
        tags=("kepler", "orbita", "apogeo", "perigeo", "molniya"),
    ),
    AssetSpec(
        id="u2-enlace-up-down", unit="U2", kind="render", source=U2_NOCIONES, page=7,
        title="Enlace ascendente y descendente",
        caption="Esquema de enlace satelital con trayecto ascendente (uplink) desde la estación terrena y descendente (downlink) hacia la estación receptora.",
        exam_tip="El uplink usa la frecuencia más alta del par (p. ej. Ku 14/12 GHz, C 6/4 GHz): la estación terrena tiene más potencia disponible para compensar la mayor atenuación.",
        tags=("uplink", "downlink", "enlace", "frecuencias"),
    ),
    AssetSpec(
        id="u2-enlace-cruzado", unit="U2", kind="render", source=U2_NOCIONES, page=10, figures=(1,),
        title="Enlace cruzado inter-satelital",
        caption="Enlace cruzado entre satélites para alcanzar corresponsales fuera de la línea de vista de un único satélite, como en la constelación IRIDIUM (LEO).",
        exam_tip="Los enlaces inter-satelitales evitan saltos por tierra: menor latencia y cobertura global sin telepuertos en cada región.",
        tags=("enlace-cruzado", "iridium", "leo", "isl"),
    ),
    AssetSpec(
        id="u2-lluvia-oblicua", unit="U2", kind="render", source=U2_BALANCE_1, page=4,
        title="Atenuación por lluvia en trayecto oblicuo",
        caption="Geometría del trayecto oblicuo estación–satélite a través de la lluvia: altura de la estación ho, altura de la isoterma de 0 °C hr, ángulo de elevación θ, longitud oblicua d y su proyección horizontal dh.",
        exam_tip="A menor elevación, más camino dentro de la lluvia y más atenuación. Por eso la cobertura útil de un GEO cae a altas latitudes.",
        tags=("lluvia", "trayecto-oblicuo", "elevacion", "satelital"),
    ),
    AssetSpec(
        id="u2-desapuntamiento", unit="U2", kind="render", source=U2_BALANCE_1, page=9,
        title="Pérdidas por desapuntamiento αT y αR",
        caption="Ángulos de desapuntamiento αT (antena transmisora) y αR (antena receptora) respecto de la dirección de máxima radiación del satélite.",
        exam_tip="L = 12·(α/θ−3dB)² dB. Con antenas grandes el haz es angosto y un pequeño error de apuntamiento cuesta muchos dB.",
        tags=("desapuntamiento", "lobulo", "antena", "perdidas"),
    ),
    AssetSpec(
        id="u2-temp-ruido-elevacion", unit="U2", kind="render", source=U2_BALANCE_1, page=12, figures=(0,),
        title="Temperatura de ruido de antena vs elevación (CCIR Rep. 868)",
        caption="Temperatura de ruido de la antena en función del ángulo de elevación para distintos diámetros (f ≈ 12 GHz), según CCIR Rep. 868.",
        exam_tip="A baja elevación la antena 've' tierra caliente (~290 K) y la TA sube; con lluvia se suma T = 280·(1 − 1/Lll).",
        tags=("temperatura-ruido", "elevacion", "ccir", "g/t"),
    ),
    AssetSpec(
        id="u2-backoff-intermod", unit="U2", kind="render", source=U2_BALANCE_2, page=3,
        title="Intermodulación y back-off del HPA/TWT",
        caption="Productos de intermodulación de tercer y quinto orden y curva de transferencia del amplificador con punto de saturación y back-off de entrada (a) y salida (b).",
        exam_tip="Con varias portadoras hay que bajar del punto de saturación (back-off 3–10 dB): se pierde PIRE pero se reduce el ruido de intermodulación.",
        tags=("intermodulacion", "back-off", "twt", "hpa", "pire"),
    ),
    AssetSpec(
        id="u2-ber-ebno", unit="U2", kind="render", source=U2_BALANCE_2, page=6, figures=(0,),
        title="BER vs Eb/N0 para BPSK/QPSK, 8-PSK y 16-PSK",
        caption="Curvas de probabilidad de error de bit en función de Eb/N0 para BPSK/QPSK, 8-PSK y 16-PSK.",
        exam_tip="A mayor orden de modulación, más Eb/N0 para la misma BER: ACM sube el orden con cielo despejado y lo baja con lluvia.",
        tags=("ber", "eb/n0", "psk", "modulacion", "acm"),
    ),
    # ------------------------------------------------------------------ U3 (render PDF)
    AssetSpec(
        id="u3-arquitectura-gsm", unit="U3", kind="render", source=U3_CELULAR, page=2,
        title="Arquitectura de red GSM",
        caption="Subsistemas BSS (BTS, BSC) y NSS (MSC, HLR, VLR, EIR, AUC) de una red GSM.",
        exam_tip="HLR = registro permanente del abonado; VLR = registro temporal de visitantes; AUC autentica; EIR valida el IMEI del equipo.",
        tags=("gsm", "bss", "nss", "hlr", "vlr", "arquitectura"),
    ),
    AssetSpec(
        id="u3-cluster-celdas", unit="U3", kind="render", source=U3_CELULAR, page=5,
        title="Clúster hexagonal de 7 celdas",
        caption="Segmentación en clústers de una red celular ideal: cada color representa un grupo de frecuencias que se reutiliza en otro clúster.",
        exam_tip="N = i² + ij + j²; con N = 7, Q = D/R = √(3N) ≈ 4,58 y C/I ≈ 18,66 dB omnidireccional.",
        tags=("cluster", "reuso", "celdas", "hexagonal", "n=7"),
    ),
    AssetSpec(
        id="u3-sectorizacion", unit="U3", kind="render", source=U3_CELULAR, page=11,
        title="Sectorización de celdas 120° / 60°",
        caption="Celda sectorizada con antenas directivas: solo los sectores co-canal que apuntan hacia la celda central (en color) interfieren; el resto queda fuera del lóbulo.",
        exam_tip="Sectorizar reduce interferentes de 6 a 2 (120°) o 1 (60°): C/I sube a ≈ 23,4 dB y ≈ 26,4 dB para N = 7, a costa de dividir los canales por sector.",
        tags=("sectorizacion", "c/i", "antena-sectorial", "interferencia"),
    ),
    AssetSpec(
        id="u3-handover-delta", unit="U3", kind="render", source=U3_CELULAR, page=16,
        title="Handover y margen Δ",
        caption="Nivel de señal recibida (RSSI) de dos estaciones base a lo largo del recorrido del móvil y margen Δ entre el umbral de handover y el umbral mínimo de recepción.",
        exam_tip="Δ chico → riesgo de corte de llamada; Δ grande → handovers innecesarios (ping-pong) y carga de señalización.",
        tags=("handover", "rssi", "delta", "umbral"),
    ),
    AssetSpec(
        id="u3-mapa-corto-alcance", unit="U3", kind="render", source=U3_CAMPO_CERCANO, page=3,
        title="Alcance vs tasa de datos de tecnologías inalámbricas",
        caption="Mapa comparativo de alcance y tasa de datos de NFC, ZigBee, Bluetooth, WiFi, GSM y 3G.",
        exam_tip="NFC: centímetros y baja tasa; ZigBee: bajo consumo y baja tasa; WiFi: alta tasa y decenas de metros; celular: kilómetros.",
        tags=("nfc", "zigbee", "bluetooth", "wifi", "corto-alcance"),
    ),
    AssetSpec(
        id="u3-rfid-pasivo", unit="U3", kind="render", source=U3_CAMPO_CERCANO, page=8,
        title="Esquema RFID pasivo half-duplex",
        caption="Secuencia RFID pasiva: (1) el lector emite, (2) la antena del tag recibe y energiza el chip, (3) el chip modula, (4) el tag responde y (5) el receptor del lector extrae la información.",
        exam_tip="El tag pasivo no tiene batería: toma energía del campo del lector (acoplamiento inductivo en campo cercano).",
        tags=("rfid", "pasivo", "campo-cercano", "half-duplex"),
    ),
    AssetSpec(
        id="u3-zigbee-topologias", unit="U3", kind="render", source=U3_CAMPO_CERCANO, page=13,
        title="Topologías IEEE 802.15.4 / ZigBee: FFD y RFD",
        caption="Topologías estrella, malla y árbol de IEEE 802.15.4 con dispositivos de función completa (FFD) y reducida (RFD).",
        exam_tip="Solo un FFD puede ser coordinador o enrutar; un RFD solo habla con un FFD (es un nodo hoja, más barato y de menor consumo).",
        tags=("zigbee", "802.15.4", "ffd", "rfd", "topologia"),
    ),
)


class CurationError(RuntimeError):
    """Error explícito del pipeline (fuente faltante, ruta insegura, etc.)."""


def resolve_inside(base: Path, relative: str, what: str) -> Path:
    """Resuelve ``relative`` dentro de ``base`` rechazando traversal o rutas absolutas."""
    rel = Path(relative)
    if rel.is_absolute() or ".." in rel.parts:
        raise CurationError(f"Ruta de {what} insegura en el manifiesto: {relative!r}")
    candidate = (base / rel).resolve()
    if not candidate.is_relative_to(base):
        raise CurationError(f"La ruta de {what} escapa de {base}: {candidate}")
    return candidate


def ensure_output_path(path: Path) -> Path:
    resolved = path.resolve()
    if not resolved.is_relative_to(REPO_ROOT):
        raise CurationError(f"Ruta de salida fuera del repositorio: {resolved}")
    return resolved


def trim_white_margins(img: Image.Image, padding: int = TRIM_PADDING_PX) -> Image.Image:
    """Recorta márgenes blancos (papel) conservando ``padding`` píxeles alrededor."""
    rgb = img.convert("RGB")
    gray = rgb.convert("L")
    # Máscara de "tinta": todo lo más oscuro que el umbral de papel
    mask = gray.point(lambda v: 255 if v < WHITE_THRESHOLD else 0)
    bbox = mask.getbbox()
    if bbox is None:
        raise CurationError("La región renderizada está completamente en blanco")
    left, top, right, bottom = bbox
    left = max(0, left - padding)
    top = max(0, top - padding)
    right = min(rgb.width, right + padding)
    bottom = min(rgb.height, bottom + padding)
    return rgb.crop((left, top, right, bottom))


def figure_clip(page: "fitz.Page", figures: Sequence[int] | None) -> "fitz.Rect":
    infos = page.get_image_info()
    if not infos:
        raise CurationError(f"La página {page.number + 1} no contiene figuras embebidas")
    indices = range(len(infos)) if figures is None else figures
    rect: fitz.Rect | None = None
    for idx in indices:
        if idx < 0 or idx >= len(infos):
            raise CurationError(
                f"Figura #{idx} inexistente en la página {page.number + 1} (hay {len(infos)})"
            )
        r = fitz.Rect(infos[idx]["bbox"])
        rect = r if rect is None else rect | r
    assert rect is not None
    padded = fitz.Rect(
        rect.x0 - PDF_CLIP_PADDING_PT,
        rect.y0 - PDF_CLIP_PADDING_PT,
        rect.x1 + PDF_CLIP_PADDING_PT,
        rect.y1 + PDF_CLIP_PADDING_PT,
    )
    return padded & page.rect


def render_pdf_figure(pdf_path: Path, page_number: int, figures: Sequence[int] | None) -> Image.Image:
    with fitz.open(pdf_path) as doc:  # apertura de solo lectura
        if page_number < 1 or page_number > doc.page_count:
            raise CurationError(
                f"{pdf_path.name}: página {page_number} fuera de rango (1..{doc.page_count})"
            )
        page = doc[page_number - 1]
        clip = figure_clip(page, figures)
        pix = page.get_pixmap(dpi=RENDER_DPI, clip=clip, alpha=False)
        img = Image.open(io.BytesIO(pix.tobytes("png")))
        img.load()
    return trim_white_margins(img)


def load_copy_image(path: Path) -> Image.Image:
    with Image.open(path) as src:
        src.load()
        img = src.convert("RGBA") if src.mode in ("RGBA", "LA", "P") else src.convert("RGB")
    if img.width > MAX_COPY_WIDTH_PX:
        ratio = MAX_COPY_WIDTH_PX / img.width
        img = img.resize((MAX_COPY_WIDTH_PX, round(img.height * ratio)), Image.Resampling.LANCZOS)
    return img


def save_png(img: Image.Image, dest: Path) -> int:
    dest = ensure_output_path(dest)
    buf = io.BytesIO()
    # Re-codificación limpia: sin metadatos EXIF/texto, compresión máxima
    img.save(buf, format="PNG", optimize=True)
    data = buf.getvalue()
    if not data:
        raise CurationError(f"PNG vacío para {dest.name}")
    dest.write_bytes(data)
    return len(data)


def ts_string(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


def build_ts_module(records: list[dict[str, object]]) -> str:
    lines = [
        "// AUTO-GENERADO por scripts/extract_course_assets.py — NO editar a mano.",
        "// Regenerar con: npm run extract-assets",
        "",
        "export type CourseAssetUnit = 'U1' | 'U2' | 'U3' | 'TP';",
        "",
        "export interface CourseAsset {",
        "  readonly id: string;",
        "  readonly unit: CourseAssetUnit;",
        "  readonly title: string;",
        "  readonly caption: string;",
        "  readonly examTip: string;",
        "  /** Documento del curso de donde proviene la figura (y página si es PDF). */",
        "  readonly sourceDoc: string;",
        "  readonly publicPath: string;",
        "  readonly tags: readonly string[];",
        "  readonly width: number;",
        "  readonly height: number;",
        "}",
        "",
        "export const COURSE_ASSETS: readonly CourseAsset[] = [",
    ]
    for r in records:
        tags = ", ".join(ts_string(t) for t in r["tags"])  # type: ignore[union-attr]
        lines += [
            "  {",
            f"    id: {ts_string(str(r['id']))},",
            f"    unit: {ts_string(str(r['unit']))},",
            f"    title: {ts_string(str(r['title']))},",
            f"    caption: {ts_string(str(r['caption']))},",
            f"    examTip: {ts_string(str(r['examTip']))},",
            f"    sourceDoc: {ts_string(str(r['sourceDoc']))},",
            f"    publicPath: {ts_string(str(r['publicPath']))},",
            f"    tags: [{tags}],",
            f"    width: {int(r['width'])},",  # type: ignore[call-overload]
            f"    height: {int(r['height'])},",  # type: ignore[call-overload]
            "  },",
        ]
    lines += [
        "];",
        "",
        "const ASSET_INDEX: ReadonlyMap<string, CourseAsset> = new Map(COURSE_ASSETS.map((a) => [a.id, a]));",
        "",
        "export function findCourseAsset(id: string): CourseAsset | undefined {",
        "  return ASSET_INDEX.get(id);",
        "}",
        "",
    ]
    return "\n".join(lines)


def validate_manifest(specs: Sequence[AssetSpec]) -> None:
    seen: set[str] = set()
    for spec in specs:
        if spec.id in seen:
            raise CurationError(f"id duplicado en el manifiesto: {spec.id}")
        seen.add(spec.id)
        if not spec.id.replace("-", "").isalnum() or spec.id != spec.id.lower():
            raise CurationError(f"id inválido (usar kebab-case ASCII sin espacios): {spec.id!r}")
        if spec.kind == "render" and spec.page is None:
            raise CurationError(f"{spec.id}: kind='render' requiere 'page'")


def run(source_root: Path, dry_run: bool = False) -> list[dict[str, object]]:
    source_root = source_root.resolve()
    if not source_root.is_dir():
        raise CurationError(f"--source-root no existe o no es carpeta: {source_root}")
    validate_manifest(ASSETS)

    # Primero verificar TODAS las fuentes (fallo temprano y completo)
    missing: list[str] = []
    resolved_sources: dict[str, Path] = {}
    for spec in ASSETS:
        src = resolve_inside(source_root, spec.source, "fuente")
        if not src.is_file():
            missing.append(f"  - {spec.id}: {src}")
        resolved_sources[spec.id] = src
    if missing:
        raise CurationError("Faltan archivos fuente:\n" + "\n".join(missing))

    out_dir = ensure_output_path(OUTPUT_DIR)
    for spec_id, src in resolved_sources.items():
        if src.is_relative_to(out_dir):
            raise CurationError(f"{spec_id}: la fuente no puede estar dentro de la carpeta de salida ({src})")

    records: list[dict[str, object]] = []
    if not dry_run:
        out_dir.mkdir(parents=True, exist_ok=True)
    for spec in ASSETS:
        src = resolved_sources[spec.id]
        if spec.kind == "copy":
            img = load_copy_image(src)
            source_doc = spec.source
        else:
            assert spec.page is not None
            img = render_pdf_figure(src, spec.page, spec.figures)
            source_doc = f"{spec.source} (pág. {spec.page})"
        filename = f"{spec.id}.png"
        size = 0 if dry_run else save_png(img, out_dir / filename)
        print(f"[ok] {filename:34s} {img.width:5d}x{img.height:<5d} {size/1024:8.1f} KiB  <- {source_doc}")
        records.append(
            {
                "id": spec.id,
                "unit": spec.unit,
                "title": spec.title,
                "caption": spec.caption,
                "examTip": spec.exam_tip,
                "sourceDoc": source_doc,
                "publicPath": f"{PUBLIC_PREFIX}/{filename}",
                "tags": list(spec.tags),
                "width": img.width,
                "height": img.height,
            }
        )

    if not dry_run:
        ts_path = ensure_output_path(TS_OUTPUT)
        ts_path.parent.mkdir(parents=True, exist_ok=True)
        ts_path.write_text(build_ts_module(records), encoding="utf-8", newline="\n")
        # Limpieza: eliminar PNG huérfanos que ya no están en el manifiesto
        expected = {f"{s.id}.png" for s in ASSETS}
        for stale in out_dir.glob("*.png"):
            if stale.name not in expected:
                stale.unlink()
                print(f"[rm] huérfano eliminado: {stale.name}")
    return records


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument(
        "--source-root",
        default=os.environ.get("COURSE_SOURCE_ROOT", str(REPO_ROOT / "..")),
        help="Carpeta raíz de los apuntes del curso (solo lectura). Default: COURSE_SOURCE_ROOT o '..'",
    )
    parser.add_argument("--dry-run", action="store_true", help="Verifica fuentes y renderiza sin escribir")
    return parser.parse_args(argv)


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        records = run(Path(args.source_root), dry_run=args.dry_run)
    except CurationError as exc:
        sys.stderr.write(f"ERROR: {exc}\n")
        return 1
    print(f"\n{len(records)} activos curados -> {OUTPUT_DIR.relative_to(REPO_ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
