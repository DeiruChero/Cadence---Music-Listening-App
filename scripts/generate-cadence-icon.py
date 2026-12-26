"""Generate original Cadence launcher, adaptive, splash, and favicon assets."""

from __future__ import annotations

import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets" / "images"
PREVIEW = ROOT / "scripts" / ".icon-preview"

SIZE = 1024
SCALE = 4
CANVAS = SIZE * SCALE

BG_TOP = (22, 28, 34, 255)
BG_BOTTOM = (12, 15, 18, 255)
GOLD_HI = (244, 214, 154, 255)
GOLD = (226, 161, 74, 255)
GOLD_DEEP = (156, 98, 28, 255)
CREAM = (247, 243, 234, 255)


def lerp(a: tuple[int, ...], b: tuple[int, ...], t: float) -> tuple[int, ...]:
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(4))


def vertical_gradient(size: int, top: tuple[int, ...], bottom: tuple[int, ...]) -> Image.Image:
    image = Image.new("RGBA", (size, size))
    pixels = image.load()
    for y in range(size):
        color = lerp(top, bottom, y / max(size - 1, 1))
        for x in range(size):
            pixels[x, y] = color
    return image


def radial_glow(size: int, center: tuple[float, float], radius: float, color: tuple[int, int, int], strength: float) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    pixels = image.load()
    cx, cy = center
    for y in range(size):
        dy = y - cy
        for x in range(size):
            dist = math.hypot(x - cx, dy) / radius
            if dist >= 1:
                continue
            alpha = int(255 * strength * (1 - dist) ** 2)
            pixels[x, y] = (*color, alpha)
    return image


def point_on_circle(cx: float, cy: float, radius: float, degrees: float) -> tuple[float, float]:
    radians = math.radians(degrees)
    return cx + radius * math.cos(radians), cy + radius * math.sin(radians)


def arc_mask(size: int, center: tuple[float, float], radius: float, width: float, start: float, end: float) -> Image.Image:
    mask = Image.new("L", (size, size), 0)
    draw = ImageDraw.Draw(mask)
    cx, cy = center
    outer = radius + width / 2
    inner = max(radius - width / 2, 1)
    draw.pieslice([cx - outer, cy - outer, cx + outer, cy + outer], start, end, fill=255)
    draw.ellipse([cx - inner, cy - inner, cx + inner, cy + inner], fill=0)
    for angle in (start, end):
        x, y = point_on_circle(cx, cy, radius, angle)
        r = width / 2
        draw.ellipse([x - r, y - r, x + r, y + r], fill=255)
    return mask


def paint_masked(base: Image.Image, mask: Image.Image, fill: Image.Image | tuple[int, ...]) -> None:
    if isinstance(fill, tuple):
        layer = Image.new("RGBA", base.size, fill)
    else:
        layer = fill
    base.alpha_composite(Image.composite(layer, Image.new("RGBA", base.size, (0, 0, 0, 0)), mask))


def rounded_bar(draw: ImageDraw.ImageDraw, x: float, y: float, w: float, h: float, fill: tuple[int, ...]) -> None:
    draw.rounded_rectangle([x, y, x + w, y + h], radius=w / 2, fill=fill)


def render_mark(size: int, inset: float, monochrome: bool = False) -> Image.Image:
    """Draw the Cadence mark centered in a transparent square.

    inset is the fraction of the canvas reserved as padding on each side.
    """
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    usable = size * (1 - inset * 2)
    cx = size / 2
    cy = size / 2
    radius = usable * 0.345
    stroke = usable * 0.158
    start, end = 38, 322

    if monochrome:
        gold_fill = Image.new("RGBA", (size, size), (255, 255, 255, 255))
        cream = (255, 255, 255, 255)
        deep = (255, 255, 255, 255)
    else:
        gold_fill = vertical_gradient(size, GOLD_HI, GOLD_DEEP)
        cream = CREAM
        deep = GOLD_DEEP

    shadow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    shadow_mask = arc_mask(size, (cx, cy + size * 0.012), radius, stroke, start, end)
    paint_masked(shadow, shadow_mask, (0, 0, 0, 110) if not monochrome else (0, 0, 0, 0))
    if not monochrome:
        image.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(radius=size * 0.012)))

    mark_mask = arc_mask(size, (cx, cy), radius, stroke, start, end)
    paint_masked(image, mark_mask, gold_fill)

    draw = ImageDraw.Draw(image)
    bar_w = usable * 0.078
    gap = usable * 0.042
    heights = [usable * 0.175, usable * 0.285, usable * 0.215]
    total_w = bar_w * 3 + gap * 2
    left = cx - total_w / 2 - usable * 0.018
    baseline = cy + usable * 0.155
    colors = [cream, GOLD_HI if not monochrome else cream, cream]
    if monochrome:
        colors = [cream, cream, cream]
    for index, height in enumerate(heights):
        x = left + index * (bar_w + gap)
        rounded_bar(draw, x, baseline - height, bar_w, height, colors[index])

    tick_w = usable * 0.24
    tick_h = usable * 0.03
    rounded_bar(
        draw,
        cx - tick_w / 2 - usable * 0.018,
        baseline + usable * 0.048,
        tick_w,
        tick_h,
        deep if not monochrome else cream,
    )
    return image


def render_background(size: int) -> Image.Image:
    image = vertical_gradient(size, BG_TOP, BG_BOTTOM)
    glow = radial_glow(size, (size * 0.5, size * 0.46), size * 0.48, (226, 161, 74), 0.22)
    image.alpha_composite(glow)
    vignette = radial_glow(size, (size * 0.5, size * 0.5), size * 0.78, (0, 0, 0), 0.0)
    # Darken corners with an inverse radial overlay.
    overlay = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    pixels = overlay.load()
    cx = cy = size / 2
    max_dist = math.hypot(cx, cy)
    for y in range(size):
        for x in range(size):
            dist = math.hypot(x - cx, y - cy) / max_dist
            alpha = int(90 * max(0.0, dist - 0.45) / 0.55)
            if alpha:
                pixels[x, y] = (0, 0, 0, alpha)
    image.alpha_composite(overlay)
    return image


def downscale(image: Image.Image, size: int) -> Image.Image:
    return image.resize((size, size), Image.Resampling.LANCZOS)


def save_png(image: Image.Image, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG", optimize=True)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    PREVIEW.mkdir(parents=True, exist_ok=True)

    background = render_background(SIZE).convert("RGBA")
    mark = downscale(render_mark(CANVAS, inset=0.18), SIZE)
    icon = background.copy()
    icon.alpha_composite(mark)
    icon_rgb = Image.new("RGB", (SIZE, SIZE), (16, 20, 24))
    icon_rgb.paste(icon, mask=icon.split()[-1])

    foreground = downscale(render_mark(CANVAS, inset=0.27), SIZE)
    monochrome = downscale(render_mark(CANVAS, inset=0.27, monochrome=True), SIZE)
    splash = downscale(render_mark(CANVAS, inset=0.16), SIZE)
    favicon = icon_rgb.resize((48, 48), Image.Resampling.LANCZOS)

    dark = background.copy()
    dark.alpha_composite(mark)
    dark_rgb = Image.new("RGB", (SIZE, SIZE), (8, 10, 12))
    darker = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 40))
    dark.alpha_composite(darker)
    dark_rgb.paste(dark, mask=dark.split()[-1])

    tinted = Image.new("RGB", (SIZE, SIZE), (0, 0, 0))
    tint_mark = downscale(render_mark(CANVAS, inset=0.18, monochrome=True), SIZE)
    tinted.paste(tint_mark, mask=tint_mark.split()[-1])

    save_png(icon_rgb, OUT / "icon.png")
    save_png(foreground, OUT / "android-icon-foreground.png")
    save_png(background.convert("RGB"), OUT / "android-icon-background.png")
    save_png(monochrome, OUT / "android-icon-monochrome.png")
    save_png(splash, OUT / "splash-icon.png")
    save_png(favicon, OUT / "favicon.png")
    save_png(dark_rgb, OUT / "ios-icon-dark.png")
    save_png(tinted, OUT / "ios-icon-tinted.png")

    save_png(icon_rgb.resize((192, 192), Image.Resampling.LANCZOS), PREVIEW / "icon-192.png")
    save_png(icon_rgb.resize((96, 96), Image.Resampling.LANCZOS), PREVIEW / "icon-96.png")
    adaptive = background.copy()
    adaptive.alpha_composite(foreground)
    save_png(adaptive.resize((192, 192), Image.Resampling.LANCZOS), PREVIEW / "adaptive-192.png")
    print("Wrote Cadence icon assets")


if __name__ == "__main__":
    main()
