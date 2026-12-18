"""Compose the rendered Cities & Knights improvement thumbnails for review."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[1]
source = root / 'apps/web/public/assets/cities-knights/thumbnails'
output = root / 'docs/visuals/cities-knights/improvement-contact-sheet.png'
labels = [
    ('trade', ['Market', 'Trading House', 'Merchant Guild', 'Bank', 'Commercial Center']),
    ('politics', ['Town Hall', 'Church', 'Fortress', 'Cathedral', 'Council of Catan']),
    ('science', ['Abbey', 'Library', 'Aqueduct', 'Theater', 'University']),
]
font = ImageFont.load_default(size=20)
cell_w, cell_h = 220, 248
sheet = Image.new('RGB', (cell_w * 5, cell_h * 3), '#273837')
draw = ImageDraw.Draw(sheet)
for row, (track, names) in enumerate(labels):
    for col, name in enumerate(names):
        x, y = col * cell_w, row * cell_h
        draw.rounded_rectangle((x + 4, y + 4, x + cell_w - 4, y + cell_h - 4), 10, fill='#3a5049')
        image = Image.open(source / f'{track}-{col + 1}.png').convert('RGBA')
        image.thumbnail((210, 208), Image.Resampling.LANCZOS)
        sheet.paste(image, (x + (cell_w - image.width) // 2, y + 5), image)
        draw.text((x + cell_w / 2, y + 226), name, font=font, fill='#f3e6c9', anchor='mm')
output.parent.mkdir(parents=True, exist_ok=True)
sheet.save(output)
