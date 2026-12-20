"""Generate a tileable, original packed terrain study texture (NumPy and Pillow)."""
from pathlib import Path
import numpy as np
from PIL import Image

size = 512
rng = np.random.default_rng(47291)
frequencies = np.fft.fftfreq(size)
radius = np.sqrt(frequencies[:, None]**2 + frequencies[None, :]**2)

def field(scale):
    # Periodic Fourier filtering keeps opposite edges continuous.
    raw = rng.standard_normal((size, size))
    filtered = np.fft.ifft2(np.fft.fft2(raw) * np.exp(-2 * (np.pi * scale * radius)**2)).real
    return np.clip(.5 + filtered / (max(filtered.std(), 1e-9) * 6), 0, 1)

macro = .55 * field(25) + .30 * field(9) + .15 * field(3)
fine = .55 * field(2.2) + .30 * field(1) + .15 * rng.random((size, size))
height = .65 * field(2.4) + .35 * field(1.1)
dx = (np.roll(height, 1, axis=1) - np.roll(height, -1, axis=1))
dy = (np.roll(height, 1, axis=0) - np.roll(height, -1, axis=0))
packed = np.stack([macro, fine, np.clip(.5 + dx * .8, 0, 1),
                   np.clip(.5 + dy * .8, 0, 1)], axis=-1)
out = Path(__file__).parent / 'textures' / 'ground-study.png'
out.parent.mkdir(exist_ok=True)
Image.fromarray(np.round(packed * 255).astype('uint8'), 'RGBA').save(out)
print(out)
