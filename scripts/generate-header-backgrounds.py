"""Generate lightweight gradient backdrops for the three journey header panels (Pillow)."""

from math import exp
from pathlib import Path
from random import Random

from PIL import Image


OUT = Path(__file__).resolve().parents[1] / "assets" / "images" / "headers"
WIDTH, HEIGHT = 480, 240
COLORS = {
    "review-light": ("#184741", "#25745f"),
    "review-dark": ("#102d30", "#1d5149"),
    "settings-light": ("#194a4d", "#276c71"),
    "settings-dark": ("#102d35", "#204d52"),
    "detail-light": ("#1b483b", "#336b54"),
    "detail-dark": ("#132e2b", "#254b3d"),
}


def rgb(hex_color):
    return tuple(bytes.fromhex(hex_color.lstrip("#")))


def render(start, end):
    image = Image.new("RGB", (WIDTH, HEIGHT))
    pixels = image.load()
    start, end = rgb(start), rgb(end)
    mint = (135, 211, 175)
    warmth = (247, 178, 105)
    noise = Random(21)
    for y in range(HEIGHT):
        fy = y / HEIGHT
        for x in range(WIDTH):
            fx = x / WIDTH
            t = min(1, 0.65 * fx + 0.35 * fy)
            glow = 0.22 * exp(-(((fx - 0.86) / 0.42) ** 2 + ((fy - 0.05) / 0.65) ** 2))
            amber = 0.095 * exp(-(((fx - 0.03) / 0.34) ** 2 + ((fy - 1) / 0.5) ** 2))
            grain = noise.randint(-2, 2)
            pixels[x, y] = tuple(
                max(
                    0,
                    min(
                        255,
                        round(
                            ((1 - t) * start[i] + t * end[i]) * (1 - glow - amber)
                            + mint[i] * glow
                            + warmth[i] * amber
                            + grain
                        ),
                    ),
                )
                for i in range(3)
            )
    return image


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    for name, colors in COLORS.items():
        render(*colors).save(OUT / f"{name}.png", optimize=True)
