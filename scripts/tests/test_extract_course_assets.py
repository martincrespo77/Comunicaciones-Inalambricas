"""Tests unitarios del pipeline de curación (python -m unittest discover -s scripts/tests)."""

from __future__ import annotations

import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from PIL import Image  # noqa: E402

import extract_course_assets as eca  # noqa: E402

REQUIRED_IDS = {
    "u1-enacom-bandas", "u1-zona-lluvia", "u1-delta-n", "u1-ge-perfil", "u1-rm-perfil", "u1-rm-mapa",
    "u1-antena-city-bell", "u1-edificio-libertador", "u1-gases-atmosfericos", "u1-atenuacion-lluvia",
    "u1-zonas-fresnel", "u1-geometria-fresnel", "u2-orbita-eliptica", "u2-enlace-up-down",
    "u2-enlace-cruzado", "u2-lluvia-oblicua", "u2-desapuntamiento", "u2-temp-ruido-elevacion",
    "u2-backoff-intermod", "u2-ber-ebno", "u3-arquitectura-gsm", "u3-cluster-celdas", "u3-sectorizacion",
    "u3-handover-delta", "u3-mapa-corto-alcance", "u3-rfid-pasivo", "u3-zigbee-topologias",
}


class ManifestTests(unittest.TestCase):
    def test_manifest_contains_exactly_the_required_assets(self) -> None:
        self.assertEqual({a.id for a in eca.ASSETS}, REQUIRED_IDS)

    def test_manifest_is_valid(self) -> None:
        eca.validate_manifest(eca.ASSETS)

    def test_duplicate_ids_are_rejected(self) -> None:
        dup = (eca.ASSETS[0], eca.ASSETS[0])
        with self.assertRaises(eca.CurationError):
            eca.validate_manifest(dup)

    def test_ids_with_spaces_are_rejected(self) -> None:
        bad = eca.AssetSpec(id="u1 bad", unit="U1", title="t", caption="c", exam_tip="e", tags=(),
                            kind="copy", source="x.png")
        with self.assertRaises(eca.CurationError):
            eca.validate_manifest((bad,))

    def test_render_requires_page(self) -> None:
        bad = eca.AssetSpec(id="u1-x", unit="U1", title="t", caption="c", exam_tip="e", tags=(),
                            kind="render", source="x.pdf")
        with self.assertRaises(eca.CurationError):
            eca.validate_manifest((bad,))


class PathSafetyTests(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.TemporaryDirectory()
        self.base = Path(self.tmp.name).resolve()

    def tearDown(self) -> None:
        self.tmp.cleanup()

    def test_traversal_is_rejected(self) -> None:
        with self.assertRaises(eca.CurationError):
            eca.resolve_inside(self.base, "../secreto.pdf", "fuente")

    def test_absolute_path_is_rejected(self) -> None:
        with self.assertRaises(eca.CurationError):
            eca.resolve_inside(self.base, str(self.base / "a.pdf"), "fuente")

    def test_relative_path_resolves_inside(self) -> None:
        self.assertEqual(eca.resolve_inside(self.base, "a/b.pdf", "fuente"), self.base / "a" / "b.pdf")

    def test_output_outside_repo_is_rejected(self) -> None:
        with self.assertRaises(eca.CurationError):
            eca.ensure_output_path(self.base / "fuera.png")

    def test_missing_sources_fail_without_writing(self) -> None:
        with self.assertRaises(eca.CurationError) as ctx:
            eca.run(self.base, dry_run=True)
        self.assertIn("Faltan archivos fuente", str(ctx.exception))
        self.assertEqual(list(self.base.iterdir()), [])

    def test_nonexistent_root_fails(self) -> None:
        with self.assertRaises(eca.CurationError):
            eca.run(self.base / "no-existe", dry_run=True)


class ImageProcessingTests(unittest.TestCase):
    def test_trim_white_margins_keeps_padding(self) -> None:
        img = Image.new("RGB", (200, 100), "white")
        for x in range(50, 70):
            for y in range(30, 40):
                img.putpixel((x, y), (0, 0, 0))
        trimmed = eca.trim_white_margins(img, padding=5)
        self.assertEqual(trimmed.size, (20 + 10, 10 + 10))

    def test_trim_blank_image_raises(self) -> None:
        with self.assertRaises(eca.CurationError):
            eca.trim_white_margins(Image.new("RGB", (10, 10), "white"))


class TsGenerationTests(unittest.TestCase):
    def test_strings_are_escaped(self) -> None:
        self.assertEqual(eca.ts_string('a "b" \\ c'), '"a \\"b\\" \\\\ c"')

    def test_module_exports_type_and_list(self) -> None:
        module = eca.build_ts_module([
            {"id": "u1-x", "unit": "U1", "title": "T", "caption": "C", "examTip": "E",
             "sourceDoc": "d.pdf (pág. 1)", "publicPath": "/course-assets/u1-x.png", "tags": ["a"],
             "width": 10, "height": 20},
        ])
        self.assertIn("export interface CourseAsset", module)
        self.assertIn('id: "u1-x"', module)
        self.assertIn("export function findCourseAsset", module)


if __name__ == "__main__":
    unittest.main()
