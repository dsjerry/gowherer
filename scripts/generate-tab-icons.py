"""Generate GoWherer's tab, card and recording tool artwork (requires Pillow)."""

from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw


SIZE = 28
SCALE = 6
OUT = Path(__file__).resolve().parents[1] / "assets" / "images" / "tab-icons"
CARD_OUT = OUT.parent / "card-icons"
TOOL_OUT = OUT.parent / "tool-icons"

PALETTES = {
    "light-active": {
        "deep": "#0c6359",
        "light": "#38b894",
        "paper": "#ddf4e8",
        "warm": "#f1784d",
        "gold": "#ffc776",
    },
    "light-inactive": {
        "deep": "#657b79",
        "light": "#9ab8a5",
        "paper": "#e2eae4",
        "warm": "#c88d72",
        "gold": "#ddbb89",
    },
    "dark-active": {
        "deep": "#8ce0c4",
        "light": "#279e86",
        "paper": "#163d37",
        "warm": "#ff9065",
        "gold": "#ffcf83",
    },
    "dark-inactive": {
        "deep": "#94ada7",
        "light": "#577c77",
        "paper": "#223b3a",
        "warm": "#d4a084",
        "gold": "#cfb98e",
    },
}

TOOL_PALETTES = {
    "light": {
        "ink": "#1d6266", "teal": "#36a998", "orange": "#ed7952",
        "gold": "#f8c46c", "blue": "#4b9bb7", "paper": "#fff9e9",
    },
    "dark": {
        "ink": "#b7ede2", "teal": "#74c6b3", "orange": "#ff9973",
        "gold": "#ffd287", "blue": "#91c9df", "paper": "#203e3c",
    },
}


def xy(points):
    return [(round(x * SCALE), round(y * SCALE)) for x, y in points]


def box(coords):
    return tuple(round(v * SCALE) for v in coords)


def rgb(color):
    return tuple(bytes.fromhex(color.lstrip("#")))


def gradient(image, mask, top, bottom):
    start, end = rgb(top), rgb(bottom)
    paint = Image.new("RGBA", image.size)
    pixels = paint.load()
    for y in range(image.height):
        t = y / (image.height - 1)
        color = tuple(round(a * (1 - t) + b * t) for a, b in zip(start, end))
        for x in range(image.width):
            pixels[x, y] = (*color, 255)
    image.alpha_composite(Image.composite(paint, Image.new("RGBA", image.size), mask))


def path(draw, points, color, width=1, joint="curve"):
    draw.line(xy(points), fill=color, width=round(width * SCALE), joint=joint)


def circle(draw, cx, cy, r, color):
    draw.ellipse(box((cx - r, cy - r, cx + r, cy + r)), fill=color)


def journey(image, c):
    mask = Image.new("L", image.size)
    ImageDraw.Draw(mask).rounded_rectangle(box((2, 2, 26, 26)), radius=round(6 * SCALE), fill=255)
    gradient(image, mask, c["light"], c["deep"])
    d = ImageDraw.Draw(image)
    circle(d, 20, 8, 3.2, c["warm"])
    # A winding trail climbs from the foreground into the hills at sunrise.
    d.polygon(xy([(2, 18), (9.5, 9), (15, 16), (19, 12), (26, 20), (26, 26), (2, 26)]), fill=c["paper"])
    d.polygon(xy([(2, 22), (9, 17), (14, 20), (26, 16), (26, 26), (2, 26)]), fill=c["deep"])
    path(d, [(11, 27), (12, 23), (18, 20), (15.5, 17), (19, 14.5)], c["gold"], 2.2)
    circle(d, 19, 14.5, 1.2, c["warm"])
    # Keep the terrain and trail within the rounded silhouette.
    image.putalpha(Image.composite(image.getchannel("A"), Image.new("L", image.size), mask))


def review(image, c):
    d = ImageDraw.Draw(image)
    d.rounded_rectangle(box((4, 3, 23, 25)), radius=round(3.5 * SCALE), fill=c["deep"])
    d.rounded_rectangle(box((6, 5, 21, 23)), radius=round(2 * SCALE), fill=c["paper"])
    d.rounded_rectangle(box((6, 5, 21, 9)), radius=round(1.5 * SCALE), fill=c["light"])
    circle(d, 9, 7, 0.8, c["gold"])
    circle(d, 12, 7, 0.8, c["gold"])
    path(d, [(9, 13), (9, 19)], c["light"], 1)
    circle(d, 9, 13, 1.25, c["warm"])
    circle(d, 9, 19, 1.25, c["light"])
    path(d, [(12, 13), (17, 13)], c["deep"], 1.4)
    path(d, [(12, 19), (15, 19)], c["deep"], 1.4)
    # A small clock overlaps the diary to read as "looking back in time".
    circle(d, 21, 20, 5.2, c["gold"])
    circle(d, 21, 20, 3.9, c["deep"])
    circle(d, 21, 20, 2.85, c["paper"])
    path(d, [(21, 17.9), (21, 20), (23, 21.1)], c["deep"], 1.1)


def settings(image, c):
    mask = Image.new("L", image.size)
    d = ImageDraw.Draw(mask)
    # Eight chunky teeth, with a soft circular hub rather than a stock glyph.
    points = []
    for tooth in range(8):
        center = tooth * pi / 4 - pi / 2
        for offset, radius in [(-0.34, 9.2), (-0.24, 12), (0.24, 12), (0.34, 9.2)]:
            angle = center + offset
            points.append((14 + radius * cos(angle), 14 + radius * sin(angle)))
    d.polygon(xy(points), fill=255)
    d.ellipse(box((7.8, 7.8, 20.2, 20.2)), fill=255)
    gradient(image, mask, c["light"], c["deep"])
    d = ImageDraw.Draw(image)
    circle(d, 14, 14, 6.4, c["paper"])
    circle(d, 14, 14, 4.8, c["deep"])
    # Compass needle: settings are where the traveller chooses their direction.
    d.polygon(xy([(14, 9.8), (16.2, 15), (14, 14.1), (11.8, 15)]), fill=c["warm"])
    d.polygon(xy([(11.8, 15), (14, 14.1), (16.2, 15), (14, 18.3)]), fill=c["gold"])
    circle(d, 14, 14, 0.85, c["paper"])


def city_walk(image, c):
    mask = Image.new("L", image.size)
    d = ImageDraw.Draw(mask)
    d.rounded_rectangle(box((3, 11, 13, 29)), radius=round(2 * SCALE), fill=255)
    d.rounded_rectangle(box((13, 4, 25, 29)), radius=round(2 * SCALE), fill=255)
    d.rounded_rectangle(box((25, 14, 33, 29)), radius=round(2 * SCALE), fill=255)
    gradient(image, mask, c["light"], c["deep"])
    d = ImageDraw.Draw(image)
    for x, y in [(6, 15), (10, 15), (6, 20), (10, 20), (17, 9), (21, 9), (17, 14), (21, 14), (17, 19), (21, 19), (28, 18), (28, 23)]:
        d.rounded_rectangle(box((x, y, x + 2, y + 2.5)), radius=round(0.5 * SCALE), fill=c["paper"])
    # The warm meandering footsteps turn a skyline into a walkable city.
    path(d, [(4, 32), (11, 28), (19, 29), (28, 26), (32, 28)], c["gold"], 2.4)
    for x, y in [(11, 27), (20, 26), (29, 23)]:
        d.ellipse(box((x - 1.4, y - 2, x + 1.4, y + 1)), fill=c["warm"])


def new_journey(image, c):
    d = ImageDraw.Draw(image)
    circle(d, 28, 7, 3.1, c["gold"])
    d.rounded_rectangle(box((15, 6, 19, 33)), radius=round(1.8 * SCALE), fill=c["deep"])
    d.polygon(xy([(4, 11), (24, 11), (30, 16.5), (24, 22), (4, 22)]), fill=c["light"])
    d.polygon(xy([(4, 11), (24, 11), (30, 16.5), (24, 22), (4, 22)]), outline=c["deep"], width=round(0.8 * SCALE))
    d.rounded_rectangle(box((7, 13, 14, 20)), radius=round(2 * SCALE), fill=c["warm"])
    path(d, [(10.5, 14.6), (10.5, 18.4)], c["paper"], 1.5)
    path(d, [(8.6, 16.5), (12.4, 16.5)], c["paper"], 1.5)
    path(d, [(17, 16.5), (25.5, 16.5)], c["paper"], 1.7)
    d.polygon(xy([(6, 25), (13, 25), (13, 30), (6, 30), (3, 27.5)]), fill=c["deep"])
    path(d, [(8, 27.5), (11, 27.5)], c["gold"], 1.2)


def tool_location(image, c):
    d = ImageDraw.Draw(image)
    path(d, [(3, 23), (8, 20), (13, 23), (19, 20), (25, 22)], c["gold"], 2.4)
    circle(d, 3.5, 23, 1.8, c["teal"])
    circle(d, 25, 22, 1.6, c["ink"])
    d.polygon(xy([(7, 13), (21, 13), (14, 22)]), fill=c["orange"])
    circle(d, 14, 10, 7, c["orange"])
    circle(d, 14, 10, 2.6, c["paper"])


def tool_album(image, c):
    d = ImageDraw.Draw(image)
    d.rounded_rectangle(box((3, 3, 21, 22)), radius=round(2.4 * SCALE), fill=c["gold"])
    d.rounded_rectangle(box((6, 6, 25, 26)), radius=round(3 * SCALE), fill=c["ink"])
    d.rounded_rectangle(box((8, 8, 23, 24)), radius=round(1.5 * SCALE), fill=c["paper"])
    circle(d, 18.5, 12, 2.4, c["orange"])
    d.polygon(xy([(8, 22), (13, 15), (17, 19), (20, 16), (23, 20), (23, 24), (8, 24)]), fill=c["teal"])
    d.polygon(xy([(9, 2), (14, 2), (14, 7), (11.5, 5.5), (9, 7)]), fill=c["orange"])


def tool_photo(image, c):
    d = ImageDraw.Draw(image)
    d.rounded_rectangle(box((3, 8, 25, 24)), radius=round(3.6 * SCALE), fill=c["ink"])
    d.rounded_rectangle(box((7, 5, 16, 11)), radius=round(1.5 * SCALE), fill=c["teal"])
    d.rounded_rectangle(box((5, 10, 23, 22)), radius=round(2 * SCALE), fill=c["blue"])
    circle(d, 14, 16, 6, c["paper"])
    circle(d, 14, 16, 4.2, c["orange"])
    circle(d, 14, 16, 2.4, c["ink"])
    circle(d, 21, 12, 1.2, c["gold"])


def tool_video(image, c):
    d = ImageDraw.Draw(image)
    d.rounded_rectangle(box((3, 8, 25, 25)), radius=round(3 * SCALE), fill=c["ink"])
    d.rounded_rectangle(box((5, 13, 23, 23)), radius=round(1 * SCALE), fill=c["blue"])
    d.polygon(xy([(11, 15), (11, 21), (18, 18)]), fill=c["paper"])
    d.rounded_rectangle(box((3, 4, 25, 11)), radius=round(1.4 * SCALE), fill=c["teal"])
    for x in (5, 12, 19):
        d.polygon(xy([(x, 4), (x + 3, 4), (x, 11), (x - 3, 11)]), fill=c["gold"])
    circle(d, 22, 18, 1.2, c["orange"])


def tool_audio(image, c):
    d = ImageDraw.Draw(image)
    d.rounded_rectangle(box((10, 3, 18, 18)), radius=round(4 * SCALE), fill=c["orange"])
    path(d, [(11.5, 8), (16.5, 8)], c["gold"], 1)
    path(d, [(11.5, 11), (16.5, 11)], c["gold"], 1)
    d.arc(box((7, 8, 21, 23)), start=0, end=180, fill=c["ink"], width=round(2.4 * SCALE))
    path(d, [(14, 23), (14, 26)], c["ink"], 2)
    path(d, [(9, 26), (19, 26)], c["teal"], 2.2)
    circle(d, 22, 7, 1.5, c["gold"])


def tool_recording(image, c):
    d = ImageDraw.Draw(image)
    circle(d, 14, 14, 11, "#ffffff")
    d.rounded_rectangle(box((9, 9, 19, 19)), radius=round(2 * SCALE), fill="#a93937")
    circle(d, 22.5, 5.5, 2.3, c["gold"])


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    CARD_OUT.mkdir(exist_ok=True)
    TOOL_OUT.mkdir(exist_ok=True)
    for state, colors in PALETTES.items():
        for name, draw_icon in [("journey", journey), ("review", review), ("settings", settings)]:
            canvas = Image.new("RGBA", (SIZE * SCALE, SIZE * SCALE))
            draw_icon(canvas, colors)
            canvas.resize((SIZE * 3, SIZE * 3), Image.Resampling.LANCZOS).save(
                OUT / f"{name}-{state}.png"
            )
        if state.endswith("-active"):
            for name, draw_icon in [("city-walk", city_walk), ("new-journey", new_journey)]:
                canvas = Image.new("RGBA", (36 * SCALE, 36 * SCALE))
                draw_icon(canvas, colors)
                canvas.resize((36 * 3, 36 * 3), Image.Resampling.LANCZOS).save(
                    CARD_OUT / f"{name}-{state.removesuffix('-active')}.png"
                )
            for name, draw_icon in [
                ("location", tool_location), ("album", tool_album), ("photo", tool_photo),
                ("video", tool_video), ("audio", tool_audio), ("recording", tool_recording),
            ]:
                canvas = Image.new("RGBA", (28 * SCALE, 28 * SCALE))
                draw_icon(canvas, TOOL_PALETTES[state.removesuffix("-active")])
                canvas.resize((28 * 3, 28 * 3), Image.Resampling.LANCZOS).save(
                    TOOL_OUT / f"{name}-{state.removesuffix('-active')}.png"
                )
