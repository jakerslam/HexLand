"""Generate the HexLand home-screen icons from the original geometric mark."""
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path

output = Path("apps/web/public/app-icons")
output.mkdir(parents=True, exist_ok=True)
for size, name in [(192, "icon-192.png"), (512, "icon-512.png"), (180, "apple-touch-icon.png")]:
    n = size * 3
    image = Image.new("RGB", (n, n), "#193238")
    draw = ImageDraw.Draw(image)
    def points(coords):
        return [(round(x*n), round(y*n)) for x, y in coords]
    draw.polygon(points([(0.5,.09),(.86,.295),(.86,.705),(.5,.91),(.14,.705),(.14,.295)]), fill="#bca36e")
    draw.polygon(points([(0.5,.115),(.835,.307),(.835,.693),(.5,.885),(.165,.693),(.165,.307)]), fill="#294a4b")
    draw.polygon(points([(.19,.59),(.36,.38),(.49,.51),(.62,.32),(.81,.59),(.81,.68),(.19,.68)]), fill="#557363")
    draw.polygon(points([(.29,.68),(.71,.68),(.5,.81)]), fill="#32616a")
    # The H is drawn as architectural strokes for consistent output on every host.
    for rect in [(.31,.33,.39,.65),(.61,.33,.69,.65),(.37,.47,.63,.53),
                 (.28,.32,.42,.36),(.58,.32,.72,.36),(.28,.63,.42,.67),(.58,.63,.72,.67)]:
        draw.rectangle([round(v*n) for v in rect],fill="#f4e3be")
    image.resize((size,size),Image.Resampling.LANCZOS).save(output/name,optimize=True)
