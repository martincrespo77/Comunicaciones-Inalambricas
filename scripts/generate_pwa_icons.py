#!/usr/bin/env python3
"""Genera los PNG de la PWA en ``public/icons/`` con la misma geometría que ``icon.svg``.

Uso: ``python scripts/generate_pwa_icons.py``. Se dibuja con supermuestreo (4x) y se reduce
con Lanczos para obtener bordes nítidos. El ícono ``maskable`` y el de Apple usan fondo a
sangre; el ``maskable`` además encoge el dibujo para respetar la zona segura (80 % central).
"""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw

BACKGROUND = (11, 17, 32, 255)
CYAN = (34, 211, 238, 255)
CYAN_SOFT = (34, 211, 238, 140)
AMBER = (245, 158, 11, 255)
LIGHT = (226, 232, 240, 255)

CANVAS = 512
SUPERSAMPLE = 4
OUTPUT_DIR = Path(__file__).resolve().parent.parent / "public" / "icons"


def _draw_glyph() -> Image.Image:
    """Dibuja ondas, estación y satélite sobre fondo transparente (lienzo supermuestreado)."""
    s = SUPERSAMPLE
    layer = Image.new("RGBA", (CANVAS * s, CANVAS * s), (0, 0, 0, 0))

    # Arcos de cuarto de círculo centrados en (110, 450 - r) como en el SVG.
    for radius, center_y, color in ((102, 402, AMBER), (170, 402, CYAN), (238, 402, CYAN_SOFT)):
        wave = Image.new("RGBA", layer.size, (0, 0, 0, 0))
        draw = ImageDraw.Draw(wave)
        cx, width = 110, 22
        outer = radius + width / 2
        box = [(cx - outer) * s, (center_y - outer) * s, (cx + outer) * s, (center_y + outer) * s]
        draw.arc(box, start=270, end=360, fill=color, width=width * s)
        for x, y in ((cx, center_y - radius), (cx + radius, center_y)):
            draw.ellipse([(x - width / 2) * s, (y - width / 2) * s, (x + width / 2) * s, (y + width / 2) * s], fill=color)
        layer.alpha_composite(wave)

    draw = ImageDraw.Draw(layer)
    draw.ellipse([86 * s, 366 * s, 146 * s, 426 * s], fill=AMBER)

    # Satélite: se dibuja centrado en un lienzo propio y se rota 45° en sentido horario.
    sat = Image.new("RGBA", (260 * s, 260 * s), (0, 0, 0, 0))
    pen = ImageDraw.Draw(sat)
    mid = 130

    def rect(x: float, y: float, w: float, h: float, r: float, color: tuple[int, int, int, int]) -> None:
        pen.rounded_rectangle([(mid + x) * s, (mid + y) * s, (mid + x + w) * s, (mid + y + h) * s], radius=r * s, fill=color)

    rect(-102, -24, 62, 48, 6, CYAN)
    rect(40, -24, 62, 48, 6, CYAN)
    rect(-40, -6, 80, 12, 0, LIGHT)
    rect(-28, -34, 56, 68, 10, LIGHT)
    pen.ellipse([(mid - 14) * s, (mid + 38) * s, (mid + 14) * s, (mid + 66) * s], fill=AMBER)
    sat = sat.rotate(-math.degrees(math.pi / 4), resample=Image.Resampling.BICUBIC)
    layer.alpha_composite(sat, ((360 - mid) * s, (150 - mid) * s))
    return layer


def render(size: int, *, corner_radius: int, glyph_scale: float = 1.0) -> Image.Image:
    s = SUPERSAMPLE
    full = CANVAS * s
    image = Image.new("RGBA", (full, full), (0, 0, 0, 0))
    ImageDraw.Draw(image).rounded_rectangle([0, 0, full - 1, full - 1], radius=corner_radius * s, fill=BACKGROUND)
    glyph = _draw_glyph()
    if glyph_scale != 1.0:
        side = round(full * glyph_scale)
        glyph = glyph.resize((side, side), Image.Resampling.LANCZOS)
    offset = (full - glyph.width) // 2
    image.alpha_composite(glyph, (offset, offset))
    return image.resize((size, size), Image.Resampling.LANCZOS)


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    outputs = {
        "icon-192.png": render(192, corner_radius=96),
        "icon-512.png": render(512, corner_radius=96),
        "icon-maskable-512.png": render(512, corner_radius=0, glyph_scale=0.78),
        "apple-touch-icon.png": render(180, corner_radius=0, glyph_scale=0.9).convert("RGB"),
    }
    for name, image in outputs.items():
        image.save(OUTPUT_DIR / name, optimize=True)
        print(f"{name}: {image.width}x{image.height}")


if __name__ == "__main__":
    main()
