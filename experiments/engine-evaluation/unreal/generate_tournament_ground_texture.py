"""Generate a seamless, low-contrast brush grain for the tournament terrain."""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
import random
out=Path(__file__).parent/'tournament/ground-grain.png'
rng=random.Random(18)
n=1024
# Wrapped strokes keep the texture seamless at its edges.
im=Image.new('L',(n,n),195)
draw=ImageDraw.Draw(im)
for _ in range(65000):
    x=rng.randrange(n); y=rng.randrange(n)
    dx=rng.randint(-4,4); dy=rng.randint(3,11); c=rng.randint(158,228)
    for ox in (-n,0,n):
        for oy in (-n,0,n):
            if -12<x+ox<n+12 and -12<y+oy<n+12:
                draw.line((x+ox,y+oy,x+dx+ox,y+dy+oy),fill=c,width=rng.choice((1,1,2)))
im.save(out)
