"""Tests for synth.py: the piece list and rendering (uses the font in ml/fonts/)."""
import tempfile
import unittest
from pathlib import Path

from PIL import ImageChops, features

from trainer import synth

FONT = synth.FONTS_DIR / "KantumruyPro.ttf"


class PiecesTest(unittest.TestCase):
    def test_counts_match_engine(self):
        # Same numbers as TestAlphabetCounts in engine/internal/content/content_test.go.
        counts = {k: len(v) for k, v in synth.alphabet().items()}
        self.assertEqual(counts, {"consonant": 33, "subscript": 32, "vowel": 23, "sign": 8})

    def test_words_json_pieces_included(self):
        with tempfile.TemporaryDirectory() as tmp:
            words = Path(tmp) / "words.json"
            words.write_text('{"words":[{"slots":[{"kind":"subscript","piece":"្ឡ"}]}]}', encoding="utf-8")
            self.assertIn("្ឡ", synth.pieces(words))
            self.assertEqual(len(synth.pieces(words)), 97)


@unittest.skipUnless(features.check("raqm") and FONT.exists(), "needs Pillow with raqm and the font")
class RenderTest(unittest.TestCase):
    def setUp(self):
        self.font = synth.load_font(FONT, 96, weight=400)

    def test_every_piece_renders(self):
        for kind in synth.alphabet().values():
            for piece in kind:
                img = synth.render(piece, self.font)
                self.assertIsNotNone(ImageChops.invert(img).getbbox(), piece)

    def test_base_letter_is_removed(self):
        # ោ is written around the consonant (េ left, ា right). Where ក stood, the middle must be white.
        def middle_has_ink(img):
            box = ImageChops.invert(img).getbbox()
            w = box[2] - box[0]
            mid = img.crop((box[0] + w * 2 // 5, box[1], box[0] + w * 3 // 5, box[3]))
            return ImageChops.invert(mid).getbbox() is not None

        self.assertTrue(middle_has_ink(synth._ink("កោ", self.font)))  # the check sees ក when it's there
        self.assertFalse(middle_has_ink(synth.render("ោ", self.font)))

    def test_same_seed_same_images(self):
        with tempfile.TemporaryDirectory() as a, tempfile.TemporaryDirectory() as b:
            synth.main(["--per-font", "1", "--out", a])
            synth.main(["--per-font", "1", "--out", b])
            for f in Path(a).rglob("*.png"):
                self.assertEqual(f.read_bytes(), (Path(b) / f.relative_to(a)).read_bytes(), f)


if __name__ == "__main__":
    unittest.main()
