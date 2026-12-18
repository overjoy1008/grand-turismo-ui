"""Rebuild the tabular HUD numerals with fontTools and Brotli."""

from pathlib import Path

from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.svgLib.path import parse_path


# Original geometric figures. Coordinates run down from the cap line.
# A 32px em gives a 24px cap, a 32px face and a 39px tabular advance.
EM, CAP, WIDTH, ADVANCE = 320, 240, 320, 390
BEARING = (ADVANCE - WIDTH) // 2
OUTPUT = Path(__file__).resolve().parents[1] / "components/fonts/HudWide.woff2"


def counter(top, bottom):
    """A counter with tighter corners than the outside of the bowl."""
    return (f"M48 {top} q-12 0 -12 12 V{bottom - 12} q0 12 12 12 "
            f"H272 q12 0 12 -12 V{top + 12} q0 -12 -12 -12 Z")


figures = {
    "zero": (
        "M46 0 H274 Q320 0 320 46 V194 Q320 240 274 240 H46 "
        "Q0 240 0 194 V46 Q0 0 46 0 Z" + counter(35, 205)
    ),
    "one": "M234 0 H274 Q320 0 320 46 V240 H284 V49 Q284 35 270 35 H234 Z",
    "two": (
        "M0 68 V46 Q0 0 46 0 H274 Q320 0 320 46 V75 Q320 110 282 117 "
        "L51 159 Q36 162 36 175 V205 H320 V240 H0 V171 Q0 132 41 125 "
        "L270 83 Q284 80 284 69 V47 Q284 35 272 35 H48 Q36 35 36 47 V68 Z"
    ),
    "three": (
        "M0 66 V46 Q0 0 46 0 H274 Q320 0 320 46 V88 Q320 111 301 120 "
        "Q320 130 320 152 V194 Q320 240 274 240 H46 Q0 240 0 194 V174 "
        "H36 V193 Q36 205 48 205 H272 Q284 205 284 193 V150 Q284 137 271 137 "
        "H51 V103 H271 Q284 103 284 90 V47 Q284 35 272 35 H48 Q36 35 36 47 V66 Z"
    ),
    "four": "M146 0 H197 L74 112 H284 V0 H320 V240 H284 V147 H20 V115 Z",
    "five": (
        "M0 0 H309 V35 H36 V88 Q36 100 48 100 H274 Q320 100 320 146 V194 "
        "Q320 240 274 240 H46 Q0 240 0 194 V174 H36 V193 Q36 205 48 205 "
        "H272 Q284 205 284 193 V147 Q284 135 272 135 H46 Q0 135 0 89 Z"
    ),
    "six": (
        "M0 46 Q0 0 46 0 H274 Q320 0 320 46 V64 H284 V47 Q284 35 272 35 "
        "H48 Q36 35 36 47 V107 Q43 101 61 101 H274 Q320 101 320 147 V194 "
        "Q320 240 274 240 H46 Q0 240 0 194 Z" + counter(136, 205)
    ),
    "seven": "M0 0 H320 V37 L142 240 H94 L274 35 H36 V68 H0 Z",
    "eight": (
        "M46 0 H274 Q320 0 320 46 V88 Q320 111 301 120 Q320 130 320 152 "
        "V194 Q320 240 274 240 H46 Q0 240 0 194 V152 Q0 130 19 120 "
        "Q0 111 0 88 V46 Q0 0 46 0 Z" + counter(35, 103) + counter(137, 205)
    ),
}
figures["nine"] = figures["six"]


def build():
    paths = {".notdef": "M0 0 H320 V240 H0 Z" + counter(35, 205), "space": "", **figures}
    # The timer uses an open top bar without the speedometer's short hook.
    paths["seven.timer"] = "M0 0 H320 V37 L100 240 H47 L269 35 H0 Z"
    glyphs, metrics = {}, {}
    for name, path in paths.items():
        pen = TTGlyphPen(None)
        # Convert SVG coordinates to font coordinates. Turn six around for nine.
        transform = (-1, 0, 0, 1, WIDTH + BEARING, 0) if name == "nine" else (1, 0, 0, -1, BEARING, CAP)
        parse_path(path, TransformPen(pen, transform))
        glyphs[name] = pen.glyph()
        metrics[name] = (ADVANCE, min((x for x, _ in glyphs[name].coordinates), default=0))

    font = FontBuilder(EM, isTTF=True)
    font.setupGlyphOrder(list(paths))
    font.setupCharacterMap({32: "space", **dict(enumerate(figures, start=48))})
    font.setupGlyf(glyphs)
    font.setupHorizontalMetrics(metrics)
    font.setupHorizontalHeader(ascent=280, descent=-40)
    font.setupNameTable({
        "familyName": "HUD Wide", "styleName": "Regular",
        "fullName": "HUD Wide Regular", "psName": "HUDWide-Regular",
        "uniqueFontIdentifier": "HUDWide-Regular-1.0", "version": "Version 1.0",
    })
    font.setupOS2(sTypoAscender=280, sTypoDescender=-40, usWinAscent=280,
                  usWinDescent=40, sCapHeight=CAP, fsType=0)
    font.setupPost(isFixedPitch=1)
    addOpenTypeFeaturesFromString(font.font, "feature ss01 { sub seven by seven.timer; } ss01;")
    font.font.flavor = "woff2"
    font.save(OUTPUT)


if __name__ == "__main__":
    build()
