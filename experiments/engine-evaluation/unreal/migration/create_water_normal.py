"""Generate an original, seamless wave normal texture. Requires NumPy."""
from pathlib import Path
import math, random, struct, zlib
import numpy as np

size=256
rng=random.Random(314159)
y,x=np.mgrid[0:size,0:size].astype(np.float64)/size
dx=np.zeros_like(x);dy=np.zeros_like(y)
for _ in range(42):
    frequency=rng.uniform(3,23)
    angle=rng.gauss(.45,.85)
    kx,ky=round(frequency*math.cos(angle)),round(frequency*math.sin(angle))
    phase=rng.uniform(0,2*math.pi)
    wave=np.cos(2*math.pi*(kx*x+ky*y)+phase)
    amplitude=rng.uniform(.6,1.2)/max(1,math.hypot(kx,ky))
    dx+=wave*kx*amplitude
    dy+=wave*ky*amplitude
scale=.20/max(float(np.std(dx)),float(np.std(dy)))
nx,ny=-dx*scale,-dy*scale
length=np.sqrt(nx*nx+ny*ny+1)
pixels=np.stack(((nx/length*.5+.5)*255,(ny/length*.5+.5)*255,
                 (1/length*.5+.5)*255),axis=-1).round().astype(np.uint8)
def chunk(kind,data):
    return struct.pack('!I',len(data))+kind+data+struct.pack('!I',zlib.crc32(kind+data)&0xffffffff)
raw=b''.join(b'\0'+row.tobytes() for row in pixels)
png=b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',struct.pack('!2I5B',size,size,8,2,0,0,0))
png+=chunk(b'IDAT',zlib.compress(raw,9))+chunk(b'IEND',b'')
out=Path(__file__).resolve().parents[1]/'generated-fbx/water/T_wave_normal.png'
out.parent.mkdir(parents=True,exist_ok=True)
out.write_bytes(png)
