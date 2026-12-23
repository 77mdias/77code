"""Gera as imagens da abertura, os ícones e a prévia de link a partir das fontes em design/ e public/static/frames2/.

Uso: python3 -I scripts/make-images.py  (Pillow; mesma entrada, mesma saída)
"""
import re
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
BG = ROOT / 'design/fundo-hero/delegacia-noir-gemini.jpeg'
HUMANE = ROOT / 'design/fonts/HUMANE Typeface/HUMANE Typeface/Web-TT/Humane-Bold.ttf'
FRAMES = ROOT / 'public/static/frames2'
OPENING = ROOT / 'public/static/opening'
LOGO = (ROOT / 'design/logo/77code.svg').read_text()
INK, PAPER = (13, 13, 13), (243, 240, 232)


def resize_width(img, width):
    return img.resize((width, round(img.height * width / img.width)), Image.LANCZOS)


def background():
    OPENING.mkdir(exist_ok=True)
    bg = Image.open(BG).convert('RGB')
    # 960 é o do celular (<picture> na abertura); a cena é noturna e escura, então qualidade menor não aparece.
    for width, quality in ((960, 70), (1920, 25), (2752, 70)):
        resize_width(bg, width).save(OPENING / f'bg-{width}.webp', quality=quality, method=6)


def mobile_frames():
    (FRAMES / 'm').mkdir(exist_ok=True)
    for n in range(1, 41):
        frame = Image.open(FRAMES / f'Image{n}.webp')
        resize_width(frame, 960).save(FRAMES / 'm' / f'Image{n}.webp', quality=82, method=6)


def mark(size):
    """Máscara (L) da logo num quadrado de `size` px. O SVG só tem polígonos, então o Pillow basta."""
    x, y, side, _ = map(float, re.search(r'viewBox="([^"]+)"', LOGO)[1].split())
    k = size * 8 / side
    big = Image.new('L', (size * 8, size * 8))
    draw = ImageDraw.Draw(big)
    for points in re.findall(r'points="([^"]+)"', LOGO):
        pairs = (p.split(',') for p in points.split())
        draw.polygon([((float(px) - x) * k, (float(py) - y) * k) for px, py in pairs], fill=255)
    return big.resize((size, size), Image.LANCZOS)


def icon(size, margin):
    """Logo papel sobre nanquim: legível em aba clara ou escura."""
    tile = Image.new('RGB', (size, size), INK)
    m = round(size * margin)
    tile.paste(PAPER, (m, m), mark(size - 2 * m))
    return tile


def icons():
    # O SVG não tem fundo: a cor acompanha o tema do navegador.
    style = '<style>svg{fill:#0d0d0d}@media (prefers-color-scheme: dark){svg{fill:#f3f0e8}}</style>'
    svg = LOGO.replace(' fill="currentColor">', '>' + style)
    (ROOT / 'public/favicon.svg').write_text(svg)
    small = [icon(size, 0.06) for size in (16, 32, 48)]
    small[-1].save(ROOT / 'public/favicon.ico', sizes=[i.size for i in small], append_images=small[:-1])
    icon(180, 0.17).save(ROOT / 'public/apple-touch-icon.png', optimize=True)


def og():
    w, h = 1200, 630
    bg = resize_width(Image.open(BG).convert('RGB'), w)
    card = bg.crop((0, (bg.height - h) // 2, w, (bg.height - h) // 2 + h))
    # Quadro 40: o Jean já virado para a câmera, à direita como na abertura.
    jean = Image.open(FRAMES / 'Image40.webp').convert('RGBA')
    jean = jean.resize((round(jean.width * h / jean.height), h), Image.LANCZOS)
    card.paste(jean, (w - jean.width + 260, 0), jean)
    draw = ImageDraw.Draw(card)
    font = ImageFont.truetype(str(HUMANE), 270)
    logo = mark(190)
    # Logo e título da abertura: papel, com contorno e sombra chapada de nanquim.
    outline = logo.filter(ImageFilter.MaxFilter(5))
    for dx, dy, fill in ((5, 5, INK), (0, 0, INK)):
        card.paste(fill, (70 + dx, 60 + dy), outline)
    card.paste(PAPER, (70, 60), logo)
    draw.text((300, 65), 'DIAS77', font=font, fill=INK, stroke_width=2, stroke_fill=INK, anchor='lt')
    draw.text((295, 60), 'DIAS77', font=font, fill=PAPER, stroke_width=2, stroke_fill=INK, anchor='lt')
    card.save(ROOT / 'public/og.jpg', quality=85, optimize=True)


if __name__ == '__main__':
    background()
    mobile_frames()
    icons()
    og()
