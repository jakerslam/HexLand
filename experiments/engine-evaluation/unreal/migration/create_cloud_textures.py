"""Generate original soft cloud sprites for the optional native atmosphere."""
from pathlib import Path
import math, random, struct, zlib

out = Path(__file__).resolve().parents[1] / 'generated-fbx' / 'clouds'
out.mkdir(parents=True, exist_ok=True)

def chunk(kind, data):
    return struct.pack('!I', len(data)) + kind + data + struct.pack('!I', zlib.crc32(kind + data) & 0xffffffff)

def smooth(x):
    x = max(0, min(1, x))
    return x*x*(3-2*x)

for seed in (13, 47, 89):
    rng = random.Random(seed)
    lobes = [(-.62+i/6*1.24, (rng.random()-.5)*.48, .27+rng.random()*.20, .37+rng.random()*.36)
             for i in range(7)]
    w, h = 128, 96
    rows = bytearray()
    for y in range(h):
        rows.append(0)
        for x in range(w):
            u, v = x/(w-1)*2-1, y/(h-1)*2-1
            density = sum(math.exp(-(((u-a)/rx)**2+((v-b)/ry)**2)*2.1)*.65 for a,b,rx,ry in lobes)
            edge = smooth((1-abs(u))*7)*smooth((1-abs(v))*7)
            detail = .94 + .04*math.sin(u*19+seed)*math.cos(v*17-seed)
            alpha = smooth(density*1.25)*edge*detail
            light = max(0,min(1,.76+v*.18+min(density,1)*.12))
            rows.extend((round(220+35*light),round(228+27*light),round(232+23*light),round(255*alpha)))
    png = b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR',struct.pack('!2I5B',w,h,8,6,0,0,0))
    png += chunk(b'IDAT',zlib.compress(bytes(rows),9)) + chunk(b'IEND',b'')
    (out / f'cloud_{seed}.png').write_bytes(png)
