"""Generates the favicon, PWA icons and social-preview image.

Run with pillow installed (a throwaway venv is fine):
    python3 -m venv .venv && .venv/bin/pip install pillow
    .venv/bin/python scripts/make-assets.py
"""
from PIL import Image, ImageDraw, ImageFont

OUT = "/Users/jm/Documents/GitHub/CareBridge/public"
NAVY = (8, 27, 42)
NAVY_DEEP = (4, 35, 31)
TEAL = (24, 182, 164)
TEAL_LIGHT = (41, 211, 191)
TEAL_SOFT = (189, 238, 231)
MUTED = (142, 169, 182)

BOLD = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
REG = "/System/Library/Fonts/Supplemental/Arial.ttf"
MONO = "/System/Library/Fonts/SFNSMono.ttf"


def cubic(p0, c0, c1, p1, steps=60):
    pts = []
    for i in range(steps + 1):
        t = i / steps
        u = 1 - t
        x = u**3 * p0[0] + 3 * u * u * t * c0[0] + 3 * u * t * t * c1[0] + t**3 * p1[0]
        y = u**3 * p0[1] + 3 * u * u * t * c0[1] + 3 * u * t * t * c1[1] + t**3 * p1[1]
        pts.append((x, y))
    return pts


def bridge_path(size, pad=0.0):
    """The brand arc, expressed in the 24x24 viewBox the app's SVG uses."""
    k = size / 24
    o = pad
    a = cubic((2, 17), (6.5, 17), (7.5, 7), (12, 7))
    b = cubic((12, 7), (16.5, 7), (17.5, 17), (22, 17))
    return [(x * k + o, y * k + o) for x, y in a + b[1:]], k


def icon(size, radius_ratio=0.22):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    # Teal plate, same gradient direction as the in-app mark.
    plate = Image.new("RGB", (size, size), TEAL)
    pd = ImageDraw.Draw(plate)
    for y in range(size):
        f = y / max(1, size - 1)
        pd.line(
            [(0, y), (size, y)],
            fill=tuple(round(TEAL_LIGHT[i] + (TEAL[i] - TEAL_LIGHT[i]) * f) for i in range(3)),
        )
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size - 1, size - 1], radius=int(size * radius_ratio), fill=255)
    img.paste(plate, (0, 0), mask)

    pts, k = bridge_path(size)
    # Shrink the mark inside the plate so it reads as an app icon, not a decal
    # printed to the edges.
    s, cx, cy = 0.78, 12 * k, 12 * k
    fit = lambda p: (cx + (p[0] - cx) * s, cy + (p[1] - cy) * s)
    d.line([fit(p) for p in pts], fill=NAVY_DEEP, width=max(2, round(2.1 * k * s)), joint="curve")
    dot = fit((12 * k, 7 * k))
    r = 2.2 * k * s
    d.ellipse([dot[0] - r, dot[1] - r, dot[0] + r, dot[1] + r], fill=NAVY_DEEP)
    return img


for size, name in [(180, "apple-touch-icon.png"), (192, "icon-192.png"), (512, "icon-512.png")]:
    icon(size).save(f"{OUT}/{name}")

# --- social preview -------------------------------------------------------
W, H = 1200, 630
og = Image.new("RGB", (W, H), NAVY)
d = ImageDraw.Draw(og)
# Soft teal glow in the upper right, mirroring the app background.
glow = Image.new("RGB", (W, H), NAVY)
gd = ImageDraw.Draw(glow)
for i in range(60, 0, -1):
    f = i / 60
    r = int(520 * f)
    gd.ellipse([W - 260 - r, -180 - r, W - 260 + r, -180 + r], fill=(
        round(NAVY[0] + (TEAL[0] - NAVY[0]) * 0.16 * (1 - f)),
        round(NAVY[1] + (TEAL[1] - NAVY[1]) * 0.16 * (1 - f)),
        round(NAVY[2] + (TEAL[2] - NAVY[2]) * 0.16 * (1 - f)),
    ))
og = Image.blend(og, glow, 0.9)
d = ImageDraw.Draw(og)

mark = icon(104, radius_ratio=0.26)
og.paste(mark, (88, 92), mark)

d.text((214, 108), "CAREBRIDGE", font=ImageFont.truetype(BOLD, 46), fill=(255, 255, 255))
d.text((216, 162), "AI HEALTH TECHNOLOGY", font=ImageFont.truetype(REG, 22), fill=MUTED)

d.text((88, 268), "Connect the data.", font=ImageFont.truetype(BOLD, 76), fill=(255, 255, 255))
d.text((88, 352), "Prioritize the right people.", font=ImageFont.truetype(BOLD, 76), fill=TEAL_SOFT)

d.text(
    (88, 476),
    "Decision support for community health stations — live prototype",
    font=ImageFont.truetype(REG, 30),
    fill=MUTED,
)
d.text((88, 528), "1,240 records  →  18 signals  →  12 decisions", font=ImageFont.truetype(MONO, 27), fill=TEAL)
d.line([(88, 448), (168, 448)], fill=TEAL, width=4)
og.save(f"{OUT}/og.png")

print("wrote icons + og.png")
