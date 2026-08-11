"""Slide-ready QR assets for the CareBridge demo URL.

Run with segno + pillow installed (a throwaway venv is fine):
    python3 -m venv .venv && .venv/bin/pip install segno pillow
    .venv/bin/python scripts/make-qr.py
"""
import segno
from PIL import Image, ImageDraw, ImageFont

URL = "https://j2min.github.io/carebridge-console/"
NAVY = (8, 27, 42)
TEAL = (16, 130, 118)
MUTED = (85, 113, 125)
OUT = "/Users/jm/Documents/GitHub/CareBridge/docs"

# High error correction so it still scans from a projector or a printed handout.
qr = segno.make(URL, error="h")

# 1. Plain QR, navy on white, 4-module quiet zone.
qr.save(f"{OUT}/qr-plain.png", scale=40, border=4, dark="#081b2a", light="#ffffff")
qr.save(f"{OUT}/qr-plain.svg", scale=10, border=4, dark="#081b2a", light="#ffffff")

# 2. Slide card: white rounded panel on a transparent background, QR + URL.
qr_img = Image.open(f"{OUT}/qr-plain.png").convert("RGB")
QR = 900
qr_img = qr_img.resize((QR, QR), Image.LANCZOS)

W, H = 1200, 1385
card = Image.new("RGBA", (W, H), (0, 0, 0, 0))
d = ImageDraw.Draw(card)
d.rounded_rectangle([0, 0, W - 1, H - 1], radius=56, fill=(255, 255, 255, 255))

card.paste(qr_img, ((W - QR) // 2, 96))

bold = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 62)
mono = ImageFont.truetype("/System/Library/Fonts/SFNSMono.ttf", 34)
small = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 36)


def centered(text, font, y, fill):
    w = d.textbbox((0, 0), text, font=font)[2]
    d.text(((W - w) // 2, y), text, font=font, fill=fill)


centered("Scan to try the prototype", bold, 1055, NAVY)
centered("j2min.github.io/carebridge-console", mono, 1150, TEAL)
centered("CareBridge  ·  Group 05  ·  EN / KO / VI", small, 1240, MUTED)
card.save(f"{OUT}/qr-slide-card.png")

print("wrote qr-plain.png / qr-plain.svg / qr-slide-card.png")
print("qr version:", qr.version, "error:", qr.error, "modules:", qr.symbol_size(scale=1, border=0)[0])
