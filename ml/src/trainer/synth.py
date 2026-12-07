"""Render every letter piece from the Khmer fonts in ml/fonts/ as training/test images.

Output (same layout evaluate.py reads, folder name = the piece's text):
    data/synthetic/ក/KantumruyPro_000.png
    data/synthetic/្រ/KantumruyPro_000.png
Black ink on white, cropped to the piece. Each image varies weight, slant, size and stretch.
Same seed → same images on every machine.

    python -m trainer.synth                     # 20 images per piece per font
    python -m trainer.synth --per-font 50 --out data/synthetic

Needs Pillow with raqm (Khmer text shaping): python -c "from PIL import features; print(features.check('raqm'))"
"""
from __future__ import annotations

import argparse
import json
import random
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont, features

ML_DIR = Path(__file__).resolve().parents[2]
FONTS_DIR = ML_DIR / "fonts"
WORDS_JSON = ML_DIR.parent / "api" / "content" / "words.json"

COENG = "្"
# A lone vowel/subscript/sign is drawn on this base, then the base is removed
# (fonts would otherwise add a dotted circle ◌ as a stand-in base).
BASE = "ក"


def alphabet() -> dict[str, list[str]]:
    """Every piece by kind. Keep in step with engine/internal/content/alphabet.go."""
    consonants = [chr(c) for c in range(0x1780, 0x17A3) if c not in (0x179D, 0x179E)]  # no archaic ឝ ឞ
    return {
        "consonant": consonants,
        "subscript": [COENG + c for c in consonants if c != "ឡ"],  # ឡ has no subscript form
        "vowel": [
            "ា", "ិ", "ី", "ឹ", "ឺ", "ុ", "ូ", "ួ", "ើ", "ឿ", "ៀ", "េ", "ែ", "ៃ", "ោ", "ៅ",
            "ុំ", "ាំ", "ាះ", "ិះ", "ុះ", "េះ", "ោះ",
        ],
        "sign": ["ំ", "ះ", "ៈ", "់", "៉", "៊", "៍", "័"],
    }


def pieces(words_json: Path = WORDS_JSON) -> list[str]:
    """The alphabet plus any piece used in words.json, sorted, no duplicates."""
    out = {p for kind in alphabet().values() for p in kind}
    if words_json.exists():
        for w in json.loads(words_json.read_text(encoding="utf-8"))["words"]:
            out.update(s["piece"] for s in w["slots"])
    return sorted(out)


def _ink(text: str, font: ImageFont.FreeTypeFont) -> Image.Image:
    """Text drawn black on white, on a canvas big enough for any piece."""
    size = font.size * 4
    img = Image.new("L", (size, size), 255)
    ImageDraw.Draw(img).text((size // 3, size // 3), text, font=font, fill=0)
    return img


def _remove_base(with_base: Image.Image, base: Image.Image) -> Image.Image:
    """Erase the base letter from with_base. Vowels written before the consonant push the
    base to the right, so first find where the base is (shift with the most base pixels inked)."""
    import numpy as np

    a = (np.asarray(with_base) < 128).astype(np.float32)
    b = (np.asarray(base) < 128).astype(np.float32)
    # Circular cross-correlation via FFT: overlap[dy, dx] = base pixels inked when shifted by (dy, dx).
    overlap = np.fft.irfft2(np.fft.rfft2(a) * np.conj(np.fft.rfft2(b)), s=a.shape)
    best = overlap.max()
    ys, xs = np.nonzero(overlap >= best - 0.5)
    h, w = a.shape
    dys, dxs = (ys + h // 2) % h - h // 2, (xs + w // 2) % w - w // 2  # wrap to signed shifts
    i = int(np.argmin(dys**2 + dxs**2))  # several equally good: the smallest shift
    shifted = ImageChops.offset(base, int(dxs[i]), int(dys[i]))
    # Grow the base by 2 px so its anti-aliased edge goes too.
    mask = ImageChops.invert(shifted).filter(ImageFilter.MaxFilter(5))
    return ImageChops.lighter(with_base, mask)


def render(piece: str, font: ImageFont.FreeTypeFont) -> Image.Image:
    """One piece, black on white, cropped (plus a small margin)."""
    if len(piece) == 1 and 0x1780 <= ord(piece) <= 0x17A2:  # a consonant stands on its own
        img = _ink(piece, font)
    else:
        img = _remove_base(_ink(BASE + piece, font), _ink(BASE, font))
    box = ImageChops.invert(img).getbbox()
    if box is None:
        raise ValueError(f"{piece!r} rendered empty")
    m = font.size // 8
    return img.crop((box[0] - m, box[1] - m, box[2] + m, box[3] + m))


def vary(img: Image.Image, rng: random.Random) -> Image.Image:
    """Small changes so no two images of a piece are the same: slant, rotation, stretch."""
    w, h = img.size
    shear = rng.uniform(-0.25, 0.25)
    img = img.transform(
        (w + int(abs(shear) * h), h), Image.Transform.AFFINE,
        (1, shear, -abs(shear) * h if shear > 0 else 0, 0, 1, 0), fillcolor=255,
    )
    img = img.rotate(rng.uniform(-8, 8), expand=True, fillcolor=255, resample=Image.Resampling.BICUBIC)
    sx, sy = rng.uniform(0.8, 1.2), rng.uniform(0.8, 1.2)
    return img.resize((max(1, int(img.width * sx)), max(1, int(img.height * sy))), Image.Resampling.LANCZOS)


def load_font(path: Path, size: int, weight: float | None = None) -> ImageFont.FreeTypeFont:
    font = ImageFont.truetype(str(path), size, layout_engine=ImageFont.Layout.RAQM)
    if weight is not None:
        try:
            font.set_variation_by_axes([weight])
        except OSError:  # not a variable font: one weight only
            pass
    return font


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", type=Path, default=ML_DIR / "data" / "synthetic")
    ap.add_argument("--per-font", type=int, default=20, help="images per piece per font")
    ap.add_argument("--size", type=int, default=96, help="font size in px")
    ap.add_argument("--seed", type=int, default=0)
    args = ap.parse_args(argv)

    if not features.check("raqm"):
        print("Pillow has no raqm: Khmer can't be shaped correctly. Install libraqm, then reinstall Pillow.", file=sys.stderr)
        return 1
    fonts = sorted(FONTS_DIR.glob("*.ttf"))
    if not fonts:
        print(f"no fonts in {FONTS_DIR}", file=sys.stderr)
        return 1

    all_pieces = pieces()
    rng = random.Random(args.seed)
    for path in fonts:
        for i in range(args.per_font):
            font = load_font(path, args.size, weight=rng.uniform(150, 700))
            for piece in all_pieces:
                folder = args.out / piece
                folder.mkdir(parents=True, exist_ok=True)
                vary(render(piece, font), rng).save(folder / f"{path.stem}_{i:03d}.png")
    total = len(fonts) * args.per_font * len(all_pieces)
    print(f"{total} images ({len(all_pieces)} pieces × {len(fonts)} fonts × {args.per_font}) → {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
